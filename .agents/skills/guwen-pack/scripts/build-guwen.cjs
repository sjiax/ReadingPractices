// 生成古文朗读页（单篇 index.html + assets/practice.json）
// 用法: node build-guwen.cjs <data.cjs> <webDir>
//
// 页面只有一个内容区块「原文解析」：每句一行，原文在上、译文在下，
// 行内词条用两行行间注（沿用 style.css 里 .tx-flowp .gl 那套）。
const path = require('path');
const fs = require('fs');

const dataPath = process.argv[2];
const webDir = process.argv[3];
if (!dataPath || !webDir) {
  console.error('usage: node build-guwen.cjs <data.cjs> <webDir>');
  process.exit(1);
}
const d = require(path.resolve(dataPath));

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pad2 = (n) => String(n).padStart(2, '0');

// 两套音色：原文（男声 云健）+ 讲解（女声 晓晓，读词条和译文）
const SET0 = (d.audios && d.audios[0]) || {};
const EXPL = SET0.explain || {};
const SET = SET0.key || 'yunjian';
const EXPL_SET = EXPL.key || 'xiaoxiao';
const VOICE_LABEL = SET0.label || '男声 云健';
const EXPL_LABEL = EXPL.label || '女声 晓晓';
// 重录音频后改数据里的 audioVersion，给所有音频 URL 加 ?v=… 破缓存
const VER = d.audioVersion ? '?v=' + encodeURIComponent(d.audioVersion) : '';
const A = 'assets/audio/' + SET + '/';
const E = 'assets/audio/' + EXPL_SET + '/';
const sAudio = (i) => A + 's/' + pad2(i + 1) + '.mp3' + VER;
const zAudio = (i) => E + 'z/' + pad2(i + 1) + '.mp3' + VER;
const cAudio = (i, k) => E + 'c/' + pad2(i + 1) + '-' + (k + 1) + '.mp3' + VER;

// ---------- 校验 ----------
const norm = (s) => String(s).replace(/\s+/g, '');
const errors = [];
d.paragraphs.forEach((p, i) => {
  const joined = norm(d.lines.filter((l) => l.p === i + 1).map((l) => l.text).join(''));
  if (joined !== norm(p)) errors.push(`第 ${i + 1} 段与逐句拼接不一致`);
});
d.notes.forEach((n) => {
  const l = d.lines[n.at];
  if (!l) errors.push(`词条「${n.w}」at=${n.at} 越界`);
  else if (!l.text.includes(n.w)) errors.push(`词条「${n.w}」不在第 ${n.at + 1} 句原文里`);
});
if (errors.length) {
  console.error('数据校验失败：\n' + errors.join('\n'));
  process.exit(2);
}

// ---------- 行内词条 ----------
const TYPE = { gu: '古今异义', tong: '通假字', huo: '词类活用' };
const notesOf = (li) => d.notes.map((n, i) => ({ n, i })).filter((x) => x.n.at === li);

function renderLine(text, li) {
  const ns = notesOf(li)
    .map((x) => ({ ...x, at: text.indexOf(x.n.w) }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at || b.n.w.length - a.n.w.length);
  let out = '';
  let pos = 0;
  ns.forEach(({ n, i, at }) => {
    if (at < pos) return; // 与上一个词条重叠，跳过
    out += esc(text.slice(pos, at));
    const cls = 'gw-w' + (n.type === 'tong' ? ' tong' : n.type === 'huo' ? ' huo' : n.type === 'ci' ? ' ci' : '');
    const nudge = n.nudge ? ` style="--nudge:${n.nudge}px"` : '';
    const align = n.align ? ' ' + n.align : '';
    out += `<span class="${cls}" data-n="${i}" tabindex="0">`
      + `<span class="gl${align}"${nudge}><span class="gz">${esc(n.gloss)}</span>`
      + `<span class="gi">${esc(n.w)}</span></span>`
      + esc(n.w) + '</span>';
    pos = at + n.w.length;
  });
  return out + esc(text.slice(pos));
}

// ---------- 组装 ----------
const H = [];
const hanCount = (s) => (String(s).match(/[\u4e00-\u9fff]/g) || []).length;
const totalChars = d.lines.reduce((n, l) => n + hanCount(l.text), 0);

H.push('<!doctype html>');
H.push('<html lang="zh-CN">');
H.push('<head>');
H.push('<meta charset="utf-8">');
H.push('<meta name="viewport" content="width=device-width, initial-scale=1">');
H.push('<title>' + esc(d.title) + ' · 古诗文朗读</title>');
H.push('<link rel="stylesheet" href="../assets/style.css">');
H.push('</head>');
H.push('<body class="gwpage">');
H.push('<div class="wrap">');
H.push('<a class="back" href="../index.html#guwen">← 所有篇目</a>');

H.push('<header class="top">');
H.push(`<p class="kicker">古诗文 · ${esc(d.gradeZh || '八年级')} · ${esc(d.unitLabel || '')} · ${esc(d.book || '')} ${esc(d.chapter || '')}</p>`);
H.push(`<h1>${esc(d.title)}</h1>`);
H.push(`<p class="sub">［${esc(d.dynasty)}］${esc(d.author)}</p>`);
H.push('<p class="chips">');
H.push(`<span class="chip">${d.paragraphs.length} 段 · ${d.lines.length} 句</span>`);
H.push(`<span class="chip">${d.notes.length} 条词注</span>`);
H.push(`<span class="chip">原文 ${totalChars} 字</span>`);
H.push(`<span class="chip">朗读 原文 ${esc(VOICE_LABEL)} · 讲解 ${esc(EXPL_LABEL)}</span>`);
H.push('</p>');
H.push(`<p class="lead">${esc(d.lead || '')}</p>`);
H.push('</header>');

H.push('<nav class="pagenav" id="pagenav" aria-label="本页导航">');
H.push('<div class="pn-rail">');
H.push('<a class="pn-btn pn-home" href="../index.html#guwen" title="返回所有篇目"><span class="pn-ico" aria-hidden="true">←</span>所有篇目</a>');
H.push('<div class="pn-menu">');
H.push('<button class="pn-btn pn-toggle" type="button" aria-expanded="false" aria-controls="pn-list"><span class="pn-bars" aria-hidden="true">≡</span>目录</button>');
H.push('<ul class="pn-list" id="pn-list">');
H.push('<li><a href="#text" data-sec="text">原文解析</a></li>');
H.push('</ul>');
H.push('</div>');
H.push('<button class="pn-btn pn-top" id="pnTop" type="button" title="返回顶部"><span class="pn-ico" aria-hidden="true">↑</span>返回顶部</button>');
H.push('</div>');
H.push('</nav>');

H.push('<div class="bar">');
H.push('<div class="bar-row">');
H.push('<button class="btn" id="autoRead" type="button" title="按“原句 → 词条 → 译文”逐句朗读；空格暂停 / 继续"><span class="alabel">▶ 自动朗读</span></button>');
H.push('<button class="btn ghost readstep" id="readPrev" type="button" title="上一句（←）">◀ 上一句</button>');
H.push('<button class="btn ghost readstep" id="readNext" type="button" title="下一句（→）">下一句 ▶</button>');
H.push('<div class="rate"><span>语速</span>');
H.push('<button type="button" data-rate="0.8">0.8×</button>');
H.push('<button type="button" data-rate="0.9">0.9×</button>');
H.push('<button type="button" data-rate="1" class="on">1×</button>');
H.push('</div>');
H.push('<label class="switch"><input type="checkbox" id="showZh" checked> 显示译文</label>');
H.push('<label class="switch"><input type="checkbox" id="plainMode"> 只读原文</label>');
H.push(`<span class="gwstat" id="gwstat">第 1 / ${d.lines.length} 句</span>`);
H.push('</div>');
H.push('<audio id="main" controls preload="none"></audio>');
H.push('</div>');

// 一、原文解析
H.push('<section id="text">');
H.push('<h2><span class="no">一</span>原文解析<small>点句子听这一句；自动朗读按“原句 → 词条解析 → 译文”往下走</small></h2>');
const usedTypes = new Set(d.notes.map((n) => n.type));
const legend = [];
if (usedTypes.has('gu')) legend.push('<b>金色下划线</b> = 古今异义');
if (usedTypes.has('tong')) legend.push('<b class="p">绿色下划线</b> = 通假字');
if (usedTypes.has('huo')) legend.push('<b class="b">蓝色下划线</b> = 词类活用');
if (usedTypes.has('ci')) legend.push('<b class="c">青色下划线</b> = 词义');
legend.push('点词看释义');
H.push('<div class="txbar">'
  + '<span class="txhint">' + legend.join(' · ') + '</span>'
  + '<button class="printbtn" type="button" id="printText" title="只打印这一节">打印原文</button>'
  + '</div>');
H.push(`<div class="txtitle"><h3><span class="titletext" data-say="${A}title.mp3${VER}">${esc(d.title)}</span></h3><p>［${esc(d.dynasty)}］${esc(d.author)}</p></div>`);
H.push('<div class="tx tx-flowp gw" id="gw">');
d.lines.forEach((l, li) => {
  const cls = 'gw-line' + (notesOf(li).length ? ' has-note' : '');
  H.push(`<p class="${cls}" data-li="${li}">`);
  H.push(`<span class="gw-body"><span class="gw-sent" data-say="${sAudio(li)}">${renderLine(l.text, li)}</span>`);
  H.push(`<span class="gw-zh">${esc(l.zh)}</span></span>`);
  H.push('</p>');
});
H.push('</div>');
H.push('</section>');

H.push('<footer>');
H.push(`<span>原文来源：${esc(d.source)}</span>`);
H.push(`<span>朗读：原文 ${esc(VOICE_LABEL)}（正常语速），词条与译文 ${esc(EXPL_LABEL)}</span>`);
H.push('<span>本页可直接打印 / 存为 PDF</span>');
H.push(`<span class="build">更新于 ${new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 16).replace('T', ' ')}</span>`);
H.push('</footer>');
H.push('</div>');

H.push('<div class="gwc" id="gwc" role="dialog" aria-live="polite" aria-hidden="true">');
H.push('<button class="x" type="button" id="gwcClose" aria-label="关闭">×</button>');
H.push('<div id="gwcBody"></div>');
H.push('</div>');

const DOC = {
  title: A + 'title.mp3',
  lines: d.lines.map((l, i) => ({
    s: sAudio(i),
    z: zAudio(i),
    c: notesOf(i).map((x, k) => cAudio(i, k))
  })),
  notes: d.notes.map((n, i) => ({
    w: n.w, pinyin: n.pinyin, type: n.type, gloss: n.gloss,
    use: n.use || '', read: n.read || '',
    audio: cAudio(n.at, notesOf(n.at).findIndex((x) => x.i === i))
  })),
  gap: 0.45
};
H.push('<script>window.GWDOC = ' + JSON.stringify(DOC).replace(/</g, '\\u003c') + ';</script>');
H.push('<script src="../assets/guwen.js"></script>');
H.push('</body>');
H.push('</html>');

fs.mkdirSync(webDir, { recursive: true });
fs.writeFileSync(path.join(webDir, 'index.html'), H.join('\n'), 'utf8');

// 目录首页用的元数据
// clips：目录页“循环播放”的完整顺序——标题 → 每句（原句 → 该句词条… → 译文）
const dirName = path.basename(path.resolve(webDir));
const clipDir = './' + encodeURIComponent(dirName) + '/';
// subs：与 clips 一一对应的字幕文本（目录页循环播放时随音频时间轴显示）
const clips = [clipDir + A + 'title.mp3' + VER];
const subs = [{ k: 'title', t: `${d.title}　［${d.dynasty}］${d.author}` }];
d.lines.forEach((l, li) => {
  clips.push(clipDir + sAudio(li));
  subs.push({ k: 's', t: l.text });
  notesOf(li).forEach((x, k) => {
    clips.push(clipDir + cAudio(li, k));
    subs.push({ k: 'c', t: x.n.say || x.n.read || x.n.w });
  });
  clips.push(clipDir + zAudio(li));
  subs.push({ k: 'z', t: l.zh });
});

const meta = {
  no: d.no,
  titleEn: `［${d.dynasty}］${d.author}` + (d.book && !String(d.author).includes('《') ? ' · ' + d.book : '') + (d.chapter ? ' · ' + d.chapter : ''),
  titleZh: d.title,
  lead: d.lead || '',
  student: d.student || 'guwen',
  studentZh: d.studentZh || '古诗文',
  gradeZh: d.gradeZh || '八年级',
  unit: d.unit || 0,
  unitLabel: d.unitName || d.unitLabel || '',
  lesson: d.lesson || '',
  lessonOrder: d.lessonOrder || 0,
  part: d.lessonOrder || d.no || 0,
  sectionLabel: [d.lesson, d.book && (d.book + (d.chapter ? ' ' + d.chapter : ''))].filter(Boolean).join(' · '),
  chips: [`${d.paragraphs.length} 段 · ${d.lines.length} 句`, `${d.notes.length} 条词注`, `朗读 原文 ${VOICE_LABEL} · 讲解 ${EXPL_LABEL}`],
  stats: { words: totalChars, paragraphs: d.paragraphs.length, sentences: d.lines.length, vocab: d.notes.length, phrases: 0, questions: 0 },
  single: clipDir + A + 'single.mp3' + VER,
  audioVersion: d.audioVersion || '',
  clips,
  subs
};
fs.mkdirSync(path.join(webDir, 'assets'), { recursive: true });
fs.writeFileSync(path.join(webDir, 'assets', 'practice.json'), JSON.stringify(meta, null, 1), 'utf8');

// 共享样式与脚本（站点根 assets/，各篇共用一份）
const SITE = path.join(path.resolve(webDir), '..', 'assets');
fs.mkdirSync(SITE, { recursive: true });
['style.css', 'guwen.js'].forEach((f) => {
  const src = path.join(__dirname, 'assets', f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(SITE, f));
  else console.warn('缺少模板 ' + f);
});

// 资源检查（音频可能还在生成，缺了就提示，不算失败）
const html = H.join('\n');
const refs = Array.from(new Set(html.match(/(?:\.\.\/)?assets\/[a-z0-9./-]+\.(mp3|css|js)/g) || []));
const missing = refs.filter((r) => !fs.existsSync(path.resolve(webDir, r)));
console.log(`OK ${path.join(webDir, 'index.html')} | 引用 ${refs.length} 个 | 缺失 ${missing.length}`);
if (missing.length) console.log('缺少（音频可能还在生成）：\n' + missing.slice(0, 12).join('\n'));
