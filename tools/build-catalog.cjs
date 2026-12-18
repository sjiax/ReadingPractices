// 生成站点目录首页（卡片列表）：扫描站点根下每篇目录的 index.html + assets/practice.json
// 篇目目录名形如 wenwenNN / anqiNN；卡片序号用数据里的 no（每个学生各自从 01 数）。
// 用法: node build-catalog.cjs <站点根>
const fs = require('fs');
const path = require('path');

const root = path.resolve(process.argv[2] || '.');
if (!fs.existsSync(root)) {
  console.error('目录不存在: ' + root);
  process.exit(1);
}

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const strip = (s) => String(s).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

// 找这一篇的整篇朗读音频：英文篇在 assets/audio/ava/full.mp3，古文篇在 assets/audio/yunjian/full.mp3
function findFullAudio(dir) {
  const base = path.join(dir, 'assets', 'audio');
  if (!fs.existsSync(base)) return '';
  // 安琪 03 起：原文注释版把音频平铺在 assets/audio/ 下
  if (fs.existsSync(path.join(base, 'full.mp3'))) {
    return './' + encodeURIComponent(path.basename(dir)) + '/assets/audio/full.mp3';
  }
  const keys = fs.readdirSync(base, { withFileTypes: true })
    .filter((e) => e.isDirectory()).map((e) => e.name);
  const rank = (k) => (k === 'ava' ? 0 : k === 'yunjian' ? 1 : 9);
  keys.sort((a, b) => rank(a) - rank(b));
  for (const k of keys) {
    if (fs.existsSync(path.join(base, k, 'full.mp3'))) {
      return './' + encodeURIComponent(path.basename(dir)) + '/assets/audio/' + k + '/full.mp3';
    }
  }
  return '';
}

// 读 MP3 时长（按帧头逐帧累加；音频是 msedge-tts 输出的 MPEG2 Layer III CBR）
function mp3Duration(buf) {
  const BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0];
  const SR2 = [22050, 24000, 16000];
  let i = 0;
  if (buf.length > 10 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    const sz = ((buf[6] & 127) << 21) | ((buf[7] & 127) << 14) | ((buf[8] & 127) << 7) | (buf[9] & 127);
    i = 10 + sz;
  }
  let samples = 0, sr = 0;
  while (i + 4 <= buf.length) {
    if (!(buf[i] === 0xFF && (buf[i + 1] & 0xE0) === 0xE0)) { i++; continue; }
    const h = (buf[i] << 24) | (buf[i + 1] << 16) | (buf[i + 2] << 8) | buf[i + 3];
    const ver = (h >> 19) & 3, layer = (h >> 17) & 3;
    const brIdx = (h >> 12) & 15, srIdx = (h >> 10) & 3, pad = (h >> 9) & 1;
    if (layer !== 1 || brIdx === 0 || brIdx === 15 || srIdx === 3) { i++; continue; }
    const mpeg1 = ver === 3;
    const bitrate = (mpeg1 ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0][brIdx] : BR2[brIdx]) * 1000;
    const rate = mpeg1 ? [44100, 48000, 32000][srIdx] : SR2[srIdx] * (ver === 2 ? 1 : 0.5);
    const spf = mpeg1 ? 1152 : 576;
    const flen = Math.floor((spf / 8) * bitrate / rate) + pad;
    if (flen < 24) { i++; continue; }
    samples += spf; sr = rate; i += flen;
  }
  return sr ? samples / sr : 0;
}

// 把 practice.json 里与 clips 一一对应的字幕文本，按各小段 mp3 时长换算成 single.mp3 时间轴
function buildTimedSubs(meta) {
  if (!Array.isArray(meta.subs) || !Array.isArray(meta.clips) || meta.subs.length !== meta.clips.length) return null;
  let t = 0;
  const out = [];
  for (let i = 0; i < meta.clips.length; i++) {
    const rel = decodeURIComponent(String(meta.clips[i]).replace(/^\.\//, '').split('?')[0]);
    const file = path.join(root, rel);
    if (!fs.existsSync(file)) return null;
    const d = mp3Duration(fs.readFileSync(file));
    if (!(d > 0)) return null;
    out.push({
      s: Math.round(t * 100) / 100,
      e: Math.round((t + d) * 100) / 100,
      k: meta.subs[i].k,
      t: meta.subs[i].t
    });
    t += d;
  }
  return out;
}

// 构建时间戳（固定按北京时间），写在页脚，方便判断线上是不是最新一版
function stamp() {
  const t = new Date(Date.now() + 8 * 3600 * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())} ${p(t.getUTCHours())}:${p(t.getUTCMinutes())}`;
}

function loadPractice(dir) {
  const index = path.join(dir, 'index.html');
  if (!fs.existsSync(index)) return null;
  const metaFile = path.join(dir, 'assets', 'practice.json');

  let meta = null;
  if (fs.existsSync(metaFile)) {
    try { meta = JSON.parse(fs.readFileSync(metaFile, 'utf8')); } catch (e) { meta = null; }
  }

  if (!meta) {
    const html = fs.readFileSync(index, 'utf8');
    const h1 = /<h1>([\s\S]*?)<\/h1>/.exec(html);
    const sub = /<p class="sub">([\s\S]*?)<\/p>/.exec(html);
    if (!h1) return null;
    meta = {
      titleEn: strip(h1[1]),
      titleZh: sub ? strip(sub[1]) : '',
      chips: Array.from(html.matchAll(/<span class="chip">([\s\S]*?)<\/span>/g)).map((m) => strip(m[1])),
      stats: {}
    };
  }
  meta.dir = path.basename(dir);
  // 音频文件名固定时，重录后用 ?v=… 破缓存（页面 practice.json 里写 audioVersion）
  const ver = meta.audioVersion ? '?v=' + encodeURIComponent(meta.audioVersion) : '';
  meta.audio = findFullAudio(dir) + ver;
  meta.timedSubs = buildTimedSubs(meta);
  return meta;
}

const items = fs.readdirSync(root, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => loadPractice(path.join(root, e.name)))
  .filter(Boolean)
  .sort((a, b) => a.dir.localeCompare(b.dir, 'en'));

const subsMap = {};
items.forEach((it) => { if (it.timedSubs && it.timedSubs.length) subsMap[it.dir] = it.timedSubs; });
const subsJson = JSON.stringify(subsMap).replace(/</g, '\\u003c');

const totalWords = items.reduce((n, it) => n + (it.stats && it.stats.words ? it.stats.words : 0), 0);
const totalQuestions = items.reduce((n, it) => n + (it.stats && it.stats.questions ? it.stats.questions : 0), 0);

// 按学生分组（数据里有 student / studentZh / gradeZh；老篇目默认归到文文）
const groups = [];
items.forEach((it) => {
  const key = it.student || 'wenwen';
  let g = groups.find((x) => x.key === key);
  if (!g) {
    g = { key, name: it.studentZh || '文文', grade: it.gradeZh || '中职三年级', items: [] };
    groups.push(g);
  }
  g.items.push(it);
});

// 默认 Tab 固定是文文（即使以后有别的目录排序）
groups.sort((a, b) => (a.key === 'wenwen' ? -1 : b.key === 'wenwen' ? 1 : 0));

function cardHtml(it) {
  const no = String(it.no || 0).padStart(2, '0');
  const unit = it.unitLabel
    ? `<span class="unit">${esc(it.unitLabel)}${it.sectionLabel ? ' · ' + esc(it.sectionLabel) : ''}</span>`
    : '';
  const chips = (it.chips || []).map((c) => `<span class="tag">${esc(c)}</span>`).join('');
  return `
      <div class="cardwrap">
      <a class="card" href="./${encodeURIComponent(it.dir)}/index.html"
        data-dir="${esc(it.dir)}" data-audio="${esc(it.audio || '')}"
        data-single="${esc(it.single || '')}"
        data-clips="${esc(JSON.stringify(it.clips || (it.audio ? [it.audio] : [])))}"
        data-unitname="${esc(it.unitLabel || '')}"
        data-lesson="${Number(it.lessonOrder) || 0}"
        data-no="${Number(it.no) || 0}" data-unit="${Number(it.unit) || 0}" data-part="${Number(it.part) || 0}">
        <span class="no">${no}</span>
        <span class="body">
          <span class="zh">${esc(it.titleZh || it.titleEn)}</span>
          <span class="en">${esc(it.titleEn)}</span>
          <span class="metas">${unit}${chips}</span>
        </span>
        <span class="acts">${it.single ? '<span class="dl" role="link" tabindex="0" title="下载整篇 mp3">⬇ 音频</span>' : ''}<span class="go" aria-hidden="true">开始学习 →</span></span>
      </a>
      <button class="pick" type="button" data-dir="${esc(it.dir)}" aria-pressed="false"
        aria-label="加入循环播放：${esc(it.titleZh || it.titleEn)}" title="加入循环播放"><span class="pick-ico">＋</span></button>
      </div>`;
}

const tabId = (g) => 'tab-' + g.key;
const panelId = (g) => 'panel-' + g.key;

const tabsHtml = groups.map((g, i) => `
    <button class="tab${i === 0 ? ' on' : ''}" type="button" role="tab" id="${tabId(g)}"
      aria-selected="${i === 0 ? 'true' : 'false'}" aria-controls="${panelId(g)}" data-key="${esc(g.key)}">
      ${esc(g.name)}<small>${esc(g.grade)} · ${g.items.length} 篇</small>
    </button>`).join('');

const panelsHtml = groups.map((g, i) => `
  <section class="panel" id="${panelId(g)}" role="tabpanel" aria-labelledby="${tabId(g)}"${i === 0 ? '' : ' hidden'}>
    <div class="list">
${g.items.map(cardHtml).join('\n')}
    </div>
  </section>`).join('\n');

const tabsOnly = `
  <div class="tabs" role="tablist" aria-label="选择学生">
${tabsHtml}
  </div>`;

// Tab 下面那一行：单元筛选 + 排序 + 播放提示
const filtersHtml = `
  <div class="filters">
    <label class="sort">单元
      <select id="unitFilter">
        <option value="">全部单元</option>
      </select>
    </label>
    <label class="sort">排序
      <select id="sortMode">
        <option value="unit">按单元</option>
        <option value="no">按编号</option>
      </select>
    </label>
    <span class="fhint">点卡片右侧的 ＋ 加入循环播放（古诗文连原句、词条、译文一起播）</span>
  </div>`;

const tabsMarkup = tabsOnly + filtersHtml + panelsHtml;

const page = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>阅读精读 · 古诗文朗读</title>
<meta name="description" content="文文和安琪的学习包：英语阅读（原文注释、选择题、逐句对照、生词构词）与八年级古诗文朗读（原文、译文、三色词条、逐句讲解音频）。">
<style>
  :root {
    --ink: #15191f; --ink-2: #26303b; --muted: #4f5b68;
    --line: #d9dee6; --line-soft: #e8ecf2;
    --navy: #1667d2; --gold: #8a5600;
    --f-en: Georgia, "Iowan Old Style", "Times New Roman", serif;
    --f-zh: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Source Han Sans SC", system-ui, sans-serif;
    --f-ui: -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", "Microsoft YaHei", sans-serif;
  }
  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
  body {
    margin: 0; padding: 0 20px 72px; background: #fff; color: var(--ink);
    font-family: var(--f-en); font-size: 20px; line-height: 1.72;
    -webkit-tap-highlight-color: transparent;
  }
  .wrap { max-width: 940px; margin: 0 auto; }
  header { padding: 48px 0 10px; }
  .kicker {
    margin: 0 0 14px; font-family: var(--f-ui); font-size: 14px; font-weight: 600;
    letter-spacing: .18em; text-transform: uppercase; color: var(--gold);
  }
  h1 { margin: 0 0 12px; font-size: clamp(33px, 4.6vw, 50px); line-height: 1.14; letter-spacing: -.01em; color: #0d1219; }
  .sub { margin: 0 0 18px; font-family: var(--f-zh); font-size: 22px; font-weight: 600; color: var(--navy); }
  .lead {
    margin: 0; padding: 15px 18px; background: #f7f9fc; border: 1px solid var(--line-soft);
    border-left: 4px solid var(--navy); border-radius: 0 10px 10px 0;
    font-family: var(--f-zh); font-size: 18px; line-height: 1.75; color: #2b3742;
  }
  .stats { margin: 18px 0 6px; font-family: var(--f-ui); font-size: 14.5px; color: var(--muted); }
  .metaRow {
    display: flex; align-items: center; justify-content: space-between;
    gap: 10px 16px; flex-wrap: wrap; margin: 18px 0 6px;
  }
  .metaRow .stats { margin: 0; }
  .sort { display: flex; align-items: center; gap: 6px; font-family: var(--f-ui); font-size: 13.5px; color: var(--muted); }
  .sort select {
    font-family: var(--f-ui); font-size: 13.5px; padding: 4px 8px;
    border: 1px solid var(--line); border-radius: 8px; background: #fff; color: var(--ink-2); cursor: pointer;
  }
  .filters { display: flex; align-items: center; gap: 10px 20px; flex-wrap: wrap; margin: 0 0 16px; }
  .fhint { margin-left: auto; font-family: var(--f-ui); font-size: 12.5px; color: #7d8794; }
  @media (max-width: 720px) { .fhint { margin-left: 0; } }
  .tabs {
    display: flex; gap: 4px; margin: 26px 0 20px;
    border-bottom: 2px solid var(--line);
  }
  .tab {
    appearance: none; -webkit-appearance: none; background: none; border: 0;
    border-bottom: 3px solid transparent; margin-bottom: -2px; padding: 10px 14px 12px;
    display: flex; align-items: baseline; gap: 9px; cursor: pointer;
    font-family: var(--f-ui); font-size: 19px; font-weight: 700; color: var(--muted);
    border-radius: 8px 8px 0 0;
    transition: color .15s, border-color .15s, background .15s;
  }
  .tab small { font-size: 12.5px; font-weight: 400; color: var(--muted); }
  .tab:hover { color: var(--navy); background: #f6f9fc; }
  .tab.on { color: var(--navy); border-bottom-color: var(--navy); }
  .tab:focus-visible { outline: 2px solid var(--navy); outline-offset: 2px; }
  .panel[hidden] { display: none; }
  @media (max-width: 720px) {
    .tabs { gap: 0; }
    .tab { font-size: 17px; padding: 9px 10px 11px; gap: 6px; }
  }
  h2.section {
    margin: 34px 0 16px; padding-bottom: 10px; border-bottom: 2px solid var(--line);
    font-family: var(--f-ui); font-size: 22px; font-weight: 700; color: #0d1219;
    display: flex; align-items: baseline; gap: 10px;
  }
  h2.section small { margin-left: auto; font-weight: 400; font-size: 14px; color: var(--muted); }
  .list { display: grid; gap: 14px; }
  .card {
    display: grid; grid-template-columns: 52px 1fr auto; align-items: center; gap: 16px;
    padding: 18px 20px; background: #fff; border: 1px solid var(--line); border-radius: 14px;
    text-decoration: none; color: inherit; transition: border-color .15s, box-shadow .15s, transform .1s;
  }
  .card:hover { border-color: #b9c6d6; box-shadow: 0 6px 18px rgba(20, 38, 58, .08); transform: translateY(-1px); }
  .card:active { transform: translateY(0); }
  .no {
    display: grid; place-items: center; width: 44px; height: 44px; border-radius: 10px;
    background: var(--navy); color: #fff; font-family: var(--f-ui); font-size: 16px; font-weight: 700;
  }
  .body { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .zh { font-family: var(--f-zh); font-size: 20px; font-weight: 700; color: #10151b; }
  .en { font-size: 17px; color: #3d4a57; }
  .metas { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px; }
  .tag {
    font-family: var(--f-ui); font-size: 12.5px; color: var(--ink-2);
    background: #f4f6fa; border: 1px solid var(--line); border-radius: 999px; padding: 2px 9px;
  }
  .unit {
    font-family: var(--f-ui); font-size: 12.5px; font-weight: 700; color: #7a4b00;
    background: #fff8e8; border: 1px solid #e6cd9c; border-radius: 999px; padding: 2px 9px;
  }
  .go { font-family: var(--f-ui); font-size: 14.5px; font-weight: 600; color: var(--navy); white-space: nowrap; }
  .card:hover .go { text-decoration: underline; }
  .acts { display: flex; align-items: center; gap: 12px; }
  .dl {
    font-family: var(--f-ui); font-size: 13px; font-weight: 600; color: #c4471f;
    background: #fff8f4; border: 1px solid #f0c9b8; border-radius: 999px; padding: 3px 10px;
    white-space: nowrap; cursor: pointer;
  }
  .dl:hover { background: #ffece3; border-color: #e2a48c; }
  /* 卡片右上角：加入循环播放 */
  .cardwrap { position: relative; }
  .card { padding-right: 66px; }
  .pick {
    position: absolute; right: 16px; top: 50%; transform: translateY(-50%);
    width: 38px; height: 38px; padding: 0; border-radius: 50%;
    border: 1.5px solid #c9d4e2; background: #fff; color: var(--navy);
    font-family: var(--f-ui); font-size: 15px; font-weight: 700; line-height: 1;
    display: grid; place-items: center; cursor: pointer;
    transition: background .15s, color .15s, border-color .15s;
  }
  .pick:hover { border-color: #e2522c; background: #fff2ec; }
  .pick[aria-pressed="true"] { background: #e2522c; border-color: #e2522c; color: #fff; }
  /* 底部循环播放条（橙色系，内容居中） */
  .pl {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 80;
    display: flex; flex-direction: column; align-items: stretch; justify-content: center; gap: 8px;
    max-width: 940px; margin: 0 auto; padding: 10px 14px;
    background: #fff8f4; border: 1px solid #f0c9b8; border-bottom: 0;
    border-radius: 14px 14px 0 0; box-shadow: 0 -8px 28px rgba(190, 70, 30, .16);
    font-family: var(--f-ui);
  }
  .pl[hidden] { display: none; }
  .pl-btn {
    width: 40px; height: 40px; padding: 0; border-radius: 50%;
    border: 1px solid #f0c9b8; background: #fff; color: #c4471f;
    font-size: 15px; cursor: pointer; display: grid; place-items: center; flex: none;
  }
  .pl-btn:hover { background: #ffece3; border-color: #e2a48c; }
  .pl-main { width: 46px; height: 46px; background: #e2522c; border-color: #e2522c; color: #fff; font-size: 16px; }
  .pl-main:hover { background: #c9451f; border-color: #c9451f; }
  .pl-info { flex: 0 1 auto; min-width: 0; max-width: 60%; display: flex; flex-direction: column; line-height: 1.3; text-align: center; }
  .pl-info b { font-size: 15px; color: #5a2410; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pl-info span { font-size: 12.5px; color: #a2604a; }
  /* 播放条上方的字幕条（古诗文循环播放时显示当前原句 / 词条 / 译文） */
  .pl-row { display: flex; align-items: center; justify-content: center; gap: 10px; }
  .pl-sub { display: flex; align-items: flex-start; justify-content: center; gap: 8px; padding: 7px 4px 8px; border-bottom: 1px dashed #f0c9b8; }
  .pl-sub[hidden] { display: none; }
  .pl-sub-k { flex: none; font-family: var(--f-ui); font-size: 11.5px; font-weight: 700; color: #fff; background: var(--navy); border-radius: 999px; padding: 2px 8px; line-height: 1.6; margin-top: 1px; }
  .pl-sub-k[hidden] { display: none; }
  .pl-sub-k[data-k="c"] { background: #8a5600; }
  .pl-sub-k[data-k="z"] { background: #1c6047; }
  .pl-sub-t { font-family: var(--f-zh); font-size: 17px; line-height: 1.55; color: #3a1a0c; text-align: center; }
  .pl-btn[hidden] { display: none; }
  .pl-cc { font-family: var(--f-ui); font-size: 12px; font-weight: 700; }
  .pl-cc[aria-pressed="true"] { background: #e2522c; border-color: #e2522c; color: #fff; }
  body.pl-open { padding-bottom: 96px; }
  body.pl-sub-open { padding-bottom: 212px; }
  footer {
    margin-top: 48px; padding-top: 18px; border-top: 1px solid var(--line);
    font-family: var(--f-ui); font-size: 13.5px; color: #5c6875; display: flex; flex-wrap: wrap; gap: 6px 16px;
  }
  .empty { padding: 28px; text-align: center; color: var(--muted); font-family: var(--f-ui); }
  @media (max-width: 720px) {
    body { padding: 0 14px 56px; font-size: 19px; }
    .tabs { flex-wrap: wrap; }
    .tab { font-size: 16px; padding: 8px 9px 10px; gap: 5px; }
    .tab small { display: none; }
    .card { grid-template-columns: 44px 1fr; gap: 12px; padding: 15px 56px 15px 15px; }
    .acts { grid-column: 2; }
    .pick { right: 12px; width: 34px; height: 34px; font-size: 14px; }
    .pl { gap: 7px; padding: 8px 10px; border-radius: 12px 12px 0 0; }
    .pl-row { gap: 8px; }
    .pl-btn { width: 36px; height: 36px; }
    .pl-main { width: 42px; height: 42px; }
    .pl-sub { gap: 6px; padding: 6px 2px 7px; }
    .pl-sub-t { font-size: 15.5px; }
    body.pl-open { padding-bottom: 88px; }
    body.pl-sub-open { padding-bottom: 214px; }
    h1 { font-size: 31px; }
  }
  /* 宽屏：与篇目页一致，整页放大 1.75 倍（等于把“缩放 175%”固化） */
  @media (min-width: 1500px) {
    body { zoom: 1.75; }
  }
  @media print {
    @page { size: A4; margin: 16mm 14mm; }
    body { padding: 0; font-size: 11pt; }
    .card { break-inside: avoid; }
    .go { display: none; }
  }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <p class="kicker">阅读精读 · 古诗文朗读</p>
    <h1>Reading Practices</h1>
    <p class="sub">阅读精读与古诗文朗读学习包</p>
    <p class="lead">英语阅读分两种：文文篇是“原文 → 选择题 → 逐句对照 → 生词表”的完整学习包；安琪篇从第 03 篇起只保留“原文注释”，一句英文一行、句下译文，生词和短语尽量多收，点击可看音标、构词、变形、例句。古诗文每篇一句一行，原文下面跟译文，行内三色词条，点一下听“原句 → 词条解析 → 译文”。所有音频都是本地文件，断网也能用。</p>
  </header>

${items.length ? tabsMarkup : '<p class="empty">还没有篇目：把生成的 wenwenNN / anqiNN 文件夹放进站点根后重新生成目录。</p>'}

  <footer>
    <span>共 ${items.length} 篇</span>
    <span>朗读：英语篇默认 Ava（wenwen08 另有 Sonia 英式版）；安琪对话篇用 Ava + Andrew 双人声；古诗文篇原文用男声云健、词条与译文用女声晓晓（均正常语速）</span>
    <span>纯静态页面，无外部依赖</span>
    <span style="color:#7d8794">更新于 ${stamp()}</span>
  </footer>
</div>
<div class="pl" id="pl" hidden>
  <div class="pl-sub" id="plSub" hidden>
    <span class="pl-sub-k" id="plSubKind"></span>
    <span class="pl-sub-t" id="plSubText"></span>
  </div>
  <div class="pl-row">
    <button class="pl-btn" id="plPrev" type="button" aria-label="上一首">⏮</button>
    <button class="pl-btn pl-main" id="plToggle" type="button" aria-label="播放 / 暂停"><span id="plIcon">▶</span></button>
    <button class="pl-btn" id="plNext" type="button" aria-label="下一首">⏭</button>
    <div class="pl-info"><b id="plTitle">—</b><span id="plMeta"></span></div>
    <button class="pl-btn pl-cc" id="plCc" type="button" aria-pressed="true" title="显示 / 隐藏字幕" aria-label="字幕">字幕</button>
    <button class="pl-btn" id="plClear" type="button" aria-label="清空播放列表">✕</button>
  </div>
</div>
<audio id="plAudio" preload="none"></audio>
<script>window.RP_SUBS = ${subsJson};</script>
<script>
(function () {
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  var unitSel = document.getElementById('unitFilter');
  function activePanel() {
    var on = tabs.filter(function (t) { return t.classList.contains('on'); })[0];
    return on ? document.getElementById('panel-' + on.getAttribute('data-key')) : null;
  }
  // 单元筛选：选项按当前 Tab 的篇目动态生成（英文篇没有单元信息，只有“全部单元”）
  function rebuildUnitFilter() {
    if (!unitSel) return;
    var panel = activePanel();
    if (!panel) return;
    var keep = unitSel.value;
    var seen = {}, list = [];
    Array.prototype.forEach.call(panel.querySelectorAll('.card'), function (c) {
      var u = c.getAttribute('data-unit');
      if (!u || u === '0' || seen[u]) return;
      seen[u] = 1;
      list.push({ v: u, label: c.getAttribute('data-unitname') || ('第 ' + u + ' 单元') });
    });
    list.sort(function (a, b) { return Number(a.v) - Number(b.v); });
    unitSel.innerHTML = '';
    var all = document.createElement('option');
    all.value = '';
    all.textContent = '全部单元';
    unitSel.appendChild(all);
    list.forEach(function (u) {
      var o = document.createElement('option');
      o.value = u.v;
      o.textContent = u.label;
      unitSel.appendChild(o);
    });
    unitSel.value = seen[keep] ? keep : '';
  }
  function applyUnitFilter() {
    var v = unitSel ? unitSel.value : '';
    Array.prototype.forEach.call(document.querySelectorAll('.panel'), function (p) {
      Array.prototype.forEach.call(p.querySelectorAll('.cardwrap'), function (w) {
        var c = w.querySelector('.card');
        var u = c ? c.getAttribute('data-unit') : '';
        w.style.display = (!v || u === v) ? '' : 'none';
      });
    });
  }
  function show(key) {
    tabs.forEach(function (t) {
      var on = t.getAttribute('data-key') === key;
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    panels.forEach(function (p) {
      p.hidden = p.id !== 'panel-' + key;
    });
    if (history.replaceState) history.replaceState(null, '', '#' + key);
    rebuildUnitFilter();
    applyUnitFilter();
  }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () { show(t.getAttribute('data-key')); });
    t.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      var i = tabs.indexOf(t);
      var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus();
      show(next.getAttribute('data-key'));
    });
  });
  var hash = (location.hash || '').replace('#', '');
  if (hash && tabs.some(function (t) { return t.getAttribute('data-key') === hash; })) show(hash);

  // 排序：按单元（默认）或按编号；无单元的篇目排在后面，组内按编号
  var sortSel = document.getElementById('sortMode');
  function sortCards(mode) {
    document.querySelectorAll('.panel .list').forEach(function (list) {
      var wraps = Array.prototype.slice.call(list.querySelectorAll('.cardwrap'));
      function cardOf(w) { return w.querySelector('.card'); }
      wraps.sort(function (wa, wb) {
        var a = cardOf(wa), b = cardOf(wb);
        if (mode === 'unit') {
          var ua = Number(a.getAttribute('data-unit')) || 9999;
          var ub = Number(b.getAttribute('data-unit')) || 9999;
          if (ua !== ub) return ua - ub;
          var la = Number(a.getAttribute('data-lesson')) || 0;
          var lb = Number(b.getAttribute('data-lesson')) || 0;
          if (la !== lb) return la - lb;
          var pa = Number(a.getAttribute('data-part')) || 999;
          var pb = Number(b.getAttribute('data-part')) || 999;
          if (pa !== pb) return pa - pb;
        }
        return (Number(a.getAttribute('data-no')) || 0) - (Number(b.getAttribute('data-no')) || 0);
      });
      wraps.forEach(function (w) { list.appendChild(w); });
    });
  }
  if (sortSel) {
    var savedSort = null;
    try { savedSort = localStorage.getItem('rp.catalogSort'); } catch (err) { savedSort = null; }
    var mode = savedSort === 'no' ? 'no' : 'unit';
    sortSel.value = mode;
    sortCards(mode);
    sortSel.addEventListener('change', function () {
      sortCards(sortSel.value);
      try { localStorage.setItem('rp.catalogSort', sortSel.value); } catch (err) { /* ignore */ }
    });
  }

  if (unitSel) unitSel.addEventListener('change', applyUnitFilter);
  rebuildUnitFilter();
  applyUnitFilter();

  // 点卡片里的「⬇ 音频」：下载整篇 mp3（卡片本身是链接，要拦住跳转）
  document.addEventListener('click', function (ev) {
    var dl = ev.target.closest ? ev.target.closest('.dl') : null;
    if (!dl) return;
    ev.preventDefault();
    ev.stopPropagation();
    var card = dl.closest('.card');
    var src = card ? card.getAttribute('data-single') : '';
    if (!src) return;
    var zhEl = card.querySelector('.zh');
    var a = document.createElement('a');
    a.href = src;
    a.download = (zhEl ? zhEl.textContent.trim() : 'audio') + '.mp3';
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    if (!ev.target || !ev.target.classList || !ev.target.classList.contains('dl')) return;
    ev.preventDefault();
    ev.target.click();
  });

  // ---------- 循环播放（只放整篇音频，不显示原文） ----------
  var PL_KEY = 'rp.playlist.v1';
  var plMap = {};
  var plItems = [];
  var plIdx = 0;
  var plClip = 0;
  var plAudio = document.getElementById('plAudio');
  var plBar = document.getElementById('pl');
  var plTitleEl = document.getElementById('plTitle');
  var plMetaEl = document.getElementById('plMeta');
  var plIconEl = document.getElementById('plIcon');
  var plSub = document.getElementById('plSub');
  var plSubKind = document.getElementById('plSubKind');
  var plSubText = document.getElementById('plSubText');
  var plCc = document.getElementById('plCc');
  var SUB_LABEL = { title: '标题', s: '原文', c: '词条', z: '译文' };
  var CC_KEY = 'rp.playlist.cc.v1';
  var ccOn = true;
  try { ccOn = localStorage.getItem(CC_KEY) !== '0'; } catch (e) { ccOn = true; }
  var plCueIdx = -1;
  var subRaf = 0;
  var pickBtns = Array.prototype.slice.call(document.querySelectorAll('.pick'));

  Array.prototype.forEach.call(document.querySelectorAll('.card'), function (c) {
    var dir = c.getAttribute('data-dir');
    if (!dir) return;
    var zh = c.querySelector('.zh');
    var clips = [];
    try { clips = JSON.parse(c.getAttribute('data-clips') || '[]'); } catch (e) { clips = []; }
    if (!clips.length && c.getAttribute('data-audio')) clips = [c.getAttribute('data-audio')];
    var single = c.getAttribute('data-single') || '';
    if (single) clips = [single];   // 有整篇 mp3 就整篇播（古诗文）
    var subs = (window.RP_SUBS && window.RP_SUBS[dir]) || null;
    plMap[dir] = { clips: clips, title: zh ? zh.textContent : dir, subs: subs };
  });

  function plSave() {
    try { localStorage.setItem(PL_KEY, JSON.stringify({ items: plItems, idx: plIdx })); } catch (e) { /* ignore */ }
  }
  function plLoad() {
    try {
      var o = JSON.parse(localStorage.getItem(PL_KEY) || '{}');
      if (!o || !Array.isArray(o.items)) return;
      plItems = o.items.filter(function (d) { return plMap[d] && plMap[d].clips.length; });
      plIdx = Math.max(0, Math.min(Number(o.idx) || 0, Math.max(0, plItems.length - 1)));
    } catch (e) { /* ignore */ }
  }
  function plCues() {
    if (!plItems.length) return null;
    var it = plMap[plItems[plIdx]];
    if (!it || !it.subs || !it.subs.length) return null;
    return it.subs;
  }
  function plFindCue(cues, t) {
    if (!cues.length || t < cues[0].s) return -1;
    var lo = 0, hi = cues.length - 1, ans = 0;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (cues[mid].s <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
    }
    return t < cues[ans].e ? ans : -1;
  }
  function plUpdateSub(force) {
    var cues = plCues();
    var started = !!plAudio.getAttribute('src');
    var show = !!(ccOn && cues && cues.length && started);
    plSub.hidden = !show;
    document.body.classList.toggle('pl-sub-open', show);
    if (!show) { plCueIdx = -1; return; }
    var idx = plFindCue(cues, plAudio.currentTime || 0);
    if (!force && idx === plCueIdx) return;
    plCueIdx = idx;
    if (idx < 0) { plSubKind.hidden = true; plSubText.textContent = ''; return; }
    var cue = cues[idx];
    plSubKind.hidden = false;
    plSubKind.textContent = SUB_LABEL[cue.k] || '';
    plSubKind.setAttribute('data-k', cue.k || '');
    plSubText.textContent = cue.t || '';
  }
  function plSubTick() {
    subRaf = 0;
    if (plAudio.paused) return;
    plUpdateSub(false);
    subRaf = requestAnimationFrame(plSubTick);
  }
  function plRender() {
    pickBtns.forEach(function (b) {
      var i = plItems.indexOf(b.getAttribute('data-dir'));
      b.setAttribute('aria-pressed', i >= 0 ? 'true' : 'false');
      b.querySelector('.pick-ico').textContent = i >= 0 ? String(i + 1) : '＋';
    });
    var has = plItems.length > 0;
    plBar.hidden = !has;
    document.body.classList.toggle('pl-open', has);
    if (!has) {
      plSub.hidden = true;
      plCc.hidden = true;
      document.body.classList.remove('pl-sub-open');
      return;
    }
    var cur = plMap[plItems[plIdx]] || {};
    plTitleEl.textContent = cur.title || '';
    var total = cur.clips ? cur.clips.length : 0;
    plMetaEl.textContent = (plIdx + 1) + ' / ' + plItems.length + ' 篇 · ' + (Math.min(plClip + 1, total)) + '/' + total + ' 段';
    plIconEl.textContent = plAudio.paused ? '▶' : '❚❚';
    var cues = plCues();
    plCc.hidden = !(cues && cues.length);
    plCc.setAttribute('aria-pressed', ccOn ? 'true' : 'false');
    plUpdateSub(true);
  }
  function plPlay(i) {
    if (!plItems.length) return;
    plIdx = ((i % plItems.length) + plItems.length) % plItems.length;
    plClip = 0;
    plPlayClip();
  }
  function plPlayClip() {
    if (!plItems.length) return;
    var it = plMap[plItems[plIdx]];
    if (!it || !it.clips.length) return;
    if (plClip >= it.clips.length) { plPlay(plIdx + 1); return; }
    plCueIdx = -1;
    plAudio.src = it.clips[plClip];
    plAudio.play().catch(function () { /* 用户手势之外可能被拦，忽略 */ });
    plSave();
    plRender();
  }
  pickBtns.forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var dir = b.getAttribute('data-dir');
      var i = plItems.indexOf(dir);
      if (i >= 0) {
        plItems.splice(i, 1);
        if (plIdx > i) plIdx -= 1;
        if (plIdx >= plItems.length) plIdx = 0;
      } else {
        plItems.push(dir);
      }
      plSave();
      plRender();
    });
  });
  document.getElementById('plToggle').addEventListener('click', function () {
    if (!plItems.length) return;
    if (!plAudio.src) { plPlayClip(); return; }
    if (plAudio.paused) plAudio.play().catch(function () { /* ignore */ });
    else plAudio.pause();
    plRender();
  });
  document.getElementById('plPrev').addEventListener('click', function () { plPlay(plIdx - 1); });
  document.getElementById('plNext').addEventListener('click', function () { plPlay(plIdx + 1); });
  document.getElementById('plClear').addEventListener('click', function () {
    plItems = [];
    plIdx = 0;
    plClip = 0;
    plCueIdx = -1;
    plAudio.pause();
    plAudio.removeAttribute('src');
    plSave();
    plRender();
  });
  plCc.addEventListener('click', function () {
    ccOn = !ccOn;
    try { localStorage.setItem(CC_KEY, ccOn ? '1' : '0'); } catch (e) { /* ignore */ }
    plCc.setAttribute('aria-pressed', ccOn ? 'true' : 'false');
    plUpdateSub(true);
  });
  plAudio.addEventListener('ended', function () {
    var it = plMap[plItems[plIdx]];
    plClip += 1;
    if (!it || plClip >= it.clips.length) { plPlay(plIdx + 1); return; }
    plPlayClip();
  });
  plAudio.addEventListener('play', function () {
    plRender();
    if (!subRaf) subRaf = requestAnimationFrame(plSubTick);
  });
  plAudio.addEventListener('pause', function () {
    if (subRaf) { cancelAnimationFrame(subRaf); subRaf = 0; }
    plRender();
  });
  plAudio.addEventListener('seeked', function () { plUpdateSub(true); });
  plLoad();
  plRender();
})();
</script>
</body>
</html>
`;

const out = path.join(root, 'index.html');
fs.writeFileSync(out, page, 'utf8');
console.log(`OK ${out}  ${items.length} 篇  ${(Buffer.byteLength(page) / 1024).toFixed(1)} KB`);
items.forEach((it) => console.log('   - ' + it.dir + '  ' + (it.titleZh || it.titleEn)));
