// 生成单文件 HTML 学习包（音频与脚本按相对路径引用 assets/）
// 用法: node build-html.cjs <data.cjs> <webDir>
const path = require('path');
const fs = require('fs');

const dataPath = process.argv[2];
const webDir = process.argv[3];
if (!dataPath || !webDir) {
  console.error('usage: node build-html.cjs <data.cjs> <webDir>');
  process.exit(1);
}
const d = require(path.resolve(dataPath));

// 返回目录页时落到对应的 Tab（首页用 #wenwen / #anqi / #guwen 深链切换）
const homeTab = d.student === 'anqi' ? 'anqi' : 'wenwen';

// ---------- 音色套 ----------
// audios: [{ key, label, sent, word, phrase }]，每套音频放 assets/audio/<key>/{full,words,s,w,p}。
// 没写 audios 的旧数据按单套处理（音频直接放 assets/audio/ 下，页面不显示切换器）。
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const pad2 = (n) => String(n).padStart(2, '0');
const FALLBACK_VOICES = { sent: 'AndrewNeural', word: 'AndrewNeural', phrase: 'AndrewNeural' };
const declaredSets = (Array.isArray(d.audios) && d.audios.length)
  ? d.audios
  : [Object.assign({ key: '', label: '' }, d.voices || FALLBACK_VOICES)];
const baseOf = (s) => 'assets/audio/' + (s.key ? s.key + '/' : '');
// 一套音频算“齐”的标准：full/words + 全部 s/w/p。半套（正在生成）不进下拉，免得切过去没声音。
const expectedFiles = () => [
  'full.mp3',
  ...d.lines.map((_, i) => `s/${pad2(i + 1)}.mp3`),
  ...d.vocab.map((v, i) => `w/${pad2(i + 1)}-${slug(v.w)}.mp3`),
  ...d.phrases.map((p, i) => `p/${pad2(i + 1)}-${slug(p.p)}.mp3`)
];
const allExpected = expectedFiles();
const setReady = (s) => allExpected.every((f) => fs.existsSync(path.join(webDir, baseOf(s), f)));
const sets = declaredSets.filter(setReady);
if (!sets.length) {
  console.error('没有可用的音色套（缺 full.mp3）：' + declaredSets.map((s) => baseOf(s)).join('、'));
  process.exit(4);
}
// 默认女声（ava）；数据里写了 defaultVoice 就用它。新篇一般只生成 ava 一套。
const DEFAULT_VOICE = d.defaultVoice || 'ava';
sets.sort((a, b) => (b.key === DEFAULT_VOICE ? 1 : 0) - (a.key === DEFAULT_VOICE ? 1 : 0));
const skipped = declaredSets.filter((s) => !setReady(s));
if (skipped.length) console.warn('警告：以下音色套音频不全，已跳过：' + skipped.map((s) => s.key || '(默认)').join('、'));

const cur = sets[0];
const AUD = path.join(webDir, baseOf(cur));
// 重录过音频要破缓存：数据里写 audioVersion（如 '2'），页面上所有音频 URL 带 ?v=…；
// 文件系统检查/时长统计走不带参数的 *Path 版本，别拿带 ?v= 的字符串去 existsSync。
const AUDIO_V = d.audioVersion ? '?v=' + encodeURIComponent(d.audioVersion) : '';
const wordPath = (i) => `${baseOf(cur)}w/${pad2(i + 1)}-${slug(d.vocab[i].w)}.mp3`;
const phrasePath = (i) => `${baseOf(cur)}p/${pad2(i + 1)}-${slug(d.phrases[i].p)}.mp3`;
const sentPath = (i) => `${baseOf(cur)}s/${pad2(i + 1)}.mp3`;
const titlePath = `${baseOf(cur)}title.mp3`;
const wordAudio = (i) => wordPath(i) + AUDIO_V;
const phraseAudio = (i) => phrasePath(i) + AUDIO_V;
const sentAudio = (i) => sentPath(i) + AUDIO_V;
const titleAudio = titlePath + AUDIO_V;

function dur(file) {
  if (!fs.existsSync(file)) return 0;
  // 固定 24kHz / 48kbps 单声道 MP3：1 秒 = 6000 字节。
  // （别按帧长度算：这个格式每帧 144 字节 / 24ms，按 288 字节会算成一半）
  return Math.round((fs.statSync(file).size * 8) / 48000);
}

// 构建时间戳（固定按北京时间，与机器时区无关），写在页脚，方便判断线上是不是最新一版
function stamp() {
  const t = new Date(Date.now() + 8 * 3600 * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())} ${p(t.getUTCHours())}:${p(t.getUTCMinutes())}`;
}

const setMeta = sets.map((s) => ({
  key: s.key,
  label: s.label || s.sent || '默认',
  base: baseOf(s),
  durFull: dur(path.join(webDir, baseOf(s), 'full.mp3')),
  voiceLine: `全文/逐句 ${s.sent} · 单词 ${s.word} · 短语 ${s.phrase}`
}));

// ---------- 一致性校验：逐句拼接应还原段落 ----------
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
d.paragraphs.forEach((p, i) => {
  const joined = norm(d.lines.filter((l) => l.p === i + 1).map((l) => l.en).join(' '));
  if (joined !== norm(p)) {
    console.error(`段落 ${i + 1} 与逐句文本不一致：\n  段落: ${norm(p)}\n  逐句: ${joined}`);
    process.exit(2);
  }
});

// ---------- 行内标注 ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function buildSurfaces() {
  const words = [];
  d.vocab.forEach((v, i) => {
    const forms = (d.forms && d.forms[v.w]) || [v.w];
    forms.forEach((f) => words.push({ surface: f, i }));
  });
  return words.sort((a, b) => b.surface.length - a.surface.length);
}

const WORD_SURFACES = buildSurfaces();

// 逐句里只标生词（长词优先，同一形态多次出现都标）；短语不涂色、不发音，朗读走句下注解的 ▶
// opts.gloss：原文里在生词上方加一行「中文短义 + 音标」（短义取释义的第一个义项，去掉括号补充；
// 数据里写了 v.gloss 就用它，比如 sheet 在“纸页”语境下不能只写“一张”）
const glossOf = (v) => v.gloss || String(v.zh)
  .split(/[，,；;、]/)[0]
  .replace(/（[^）]*）/g, '')
  .replace(/\([^)]*\)/g, '')
  .trim() || String(v.zh);

function annotate(raw) {
  let out = esc(raw);
  const toks = [];
  WORD_SURFACES.forEach((s) => {
    const re = new RegExp('\\b' + escRe(esc(s.surface)) + '\\b', 'gi');
    out = out.replace(re, (m) => {
      const id = toks.length;
      toks.push({ m, s });
      return '\uE000' + id + '\uE001';
    });
  });
  return out.replace(/\uE000(\d+)\uE001/g, (_, i) => {
    const t = toks[Number(i)];
    return `<span class="w" data-w="${t.s.i}" data-audio="${wordAudio(t.s.i)}" tabindex="0">${t.m}</span>`;
  });
}

// ---------- 原文的标注：生词 + 重点短语 ----------
// 短语在数据里用 m 指明实际出现的文字（如 turn sth into sth → turn）；
// 短语范围里如果还有生词，就把生词套在短语里面；范围完全重合时合成一个 span，卡片里两块都显示。
function annotateText(raw, li) {
  const titleMode = li == null;
  const spans = [];
  WORD_SURFACES.forEach((s) => {
    const re = new RegExp('\\b' + escRe(s.surface) + '\\b', 'gi');
    let m;
    while ((m = re.exec(raw))) {
      spans.push({ start: m.index, end: m.index + m[0].length, kind: 'w', i: s.i });
      if (m.index === re.lastIndex) re.lastIndex += 1;
    }
  });
  d.phrases.forEach((p, pi) => {
    if (!titleMode && p.at !== li) return;
    const needle = p.m || (titleMode ? p.p : '');
    if (!needle) return;
    // 标题里只匹配字面短语，模板（sb/sth/…/+）跳过
    if (titleMode && /(^|\s)(sb|sth)($|\s)|…|\+|adj\.|n\./.test(needle)) return;
    const re = new RegExp('\\b' + escRe(needle) + '\\b', 'gi');
    const m = re.exec(raw);
    if (m) spans.push({ start: m.index, end: m.index + m[0].length, kind: 'p', pi });
  });

  // 同一段文字既是短语又是生词：合并
  spans.forEach((ph) => {
    if (ph.kind !== 'p') return;
    const w = spans.find((s) => s.kind === 'w' && s.start === ph.start && s.end === ph.end);
    if (w) { ph.wi = w.i; w.drop = true; }
  });
  const list = spans.filter((s) => !s.drop);
  list.sort((a, b) => a.start - b.start || (b.end - a.end));

  // 建成树：短语可以包住生词；部分交叠的（理论上不该有）丢掉
  const roots = [];
  const stack = [];
  list.forEach((s) => {
    while (stack.length && s.start >= stack[stack.length - 1].end) stack.pop();
    const top = stack[stack.length - 1];
    if (!top) { roots.push(s); stack.push(s); return; }
    if (s.end <= top.end && top.kind === 'p') {
      (top.children = top.children || []).push(s);
      stack.push(s);
    }
    // 剩下的（部分交叠）丢掉：正常数据里不会出现
  });

  function wordSpan(node, full, pi, noGloss) {
    const v = d.vocab[node.i];
    // 生词小注两行：中文在上、音标在下（NOTE_CORE=1 时只给 core 词加注，用于测注密度）
    const skipGloss = noGloss || process.env.NOTE_PHRASE === '1' || (process.env.NOTE_CORE === '1' && !v.core);
    const nudge = v.nudge ? ` style="--nudge:${v.nudge}px"` : '';
    const gl = skipGloss
      ? ''
      : `<span class="gl"${nudge}><span class="gz">${esc(glossOf(v))}</span><span class="gi">${esc(v.ipa)}</span></span>`;
    if (pi != null) {
      return `<span class="w wp" data-w="${node.i}" data-p="${pi}" data-audio="${wordAudio(node.i)}" tabindex="0">${gl}${full}</span>`;
    }
    return `<span class="w" data-w="${node.i}" data-audio="${wordAudio(node.i)}" tabindex="0">${gl}${full}</span>`;
  }

  function inner(node, noGloss) {
    if (!node.children || !node.children.length) return esc(raw.slice(node.start, node.end));
    let out = '';
    let pos = node.start;
    node.children.slice().sort((a, b) => a.start - b.start).forEach((ch) => {
      out += esc(raw.slice(pos, ch.start)) + render(ch, noGloss);
      pos = ch.end;
    });
    return out + esc(raw.slice(pos, node.end));
  }

  function render(node, noGloss) {
    if (node.kind === 'w') return wordSpan(node, inner(node), null, noGloss);
    if (node.wi != null) return wordSpan({ start: node.start, end: node.end, i: node.wi }, inner(node), node.pi, noGloss);
    const ph = d.phrases[node.pi];
    const shift = ph.shift ? ` style="--shift:${ph.shift}px"` : '';
    // 短语里如果是重点生词（core），把它的短义/音标并进短语注第二行，避免两层注互相压
    const innerWords = (node.children || [])
      .filter((ch) => ch.kind === 'w' && d.vocab[ch.i] && d.vocab[ch.i].phraseNote)
      .map((ch) => {
        const v = d.vocab[ch.i];
        return `${v.w} ${glossOf(v)} ${v.ipa}`;
      });
    const pe = innerWords.length ? `${ph.p} · ${innerWords.join(' · ')}` : ph.p;
    const pn = `<span class="pnh${ph.lift ? ' lift' : ''}"${shift}><span class="pz">${esc(ph.gloss || ph.zh)}</span><span class="pe">${esc(pe)}</span></span>`;
    // 短语注已经解释了这一段，短语内部的生词不再单独顶着一条小注
    return `<span class="ph" data-p="${node.pi}" tabindex="0">${pn}${inner(node, true)}</span>`;
  }

  let out = '';
  let pos = 0;
  roots.forEach((r) => {
    out += esc(raw.slice(pos, r.start)) + render(r);
    pos = r.end;
  });
  return out + esc(raw.slice(pos));
}

// ---------- 组装 ----------
const H = [];
const fullDur = setMeta[0].durFull;
const totalSent = d.lines.length;
// 五选五 / 七选五：数据里给某句写了 gap（题号），就把它当“补进空里的答案句”，用另一种颜色标出来
const hasGap = d.lines.some((l) => l.gap);
const wordCount = d.paragraphs.join(' ').split(/\s+/).filter(Boolean).length;

H.push('<!doctype html>');
H.push('<html lang="zh-CN">');
H.push('<head>');
H.push('<meta charset="utf-8">');
H.push('<meta name="viewport" content="width=device-width, initial-scale=1">');
H.push(`<title>${esc(d.titleEn)} · 学习包</title>`);
H.push('<link rel="stylesheet" href="../assets/style.css">');
H.push('</head>');
H.push('<body>');
H.push('<div class="wrap">');
H.push(`<a class="back" href="../index.html#${homeTab}">← 所有篇目</a>`);

// 头部
H.push('<header class="top">');
H.push(`<p class="kicker">${esc(d.studentZh || '文文')} · ${esc(d.gradeZh || '中职三年级')} · 英语阅读精读 · 第 ${pad2(d.no)} 篇</p>`);
H.push(`<h1>${esc(d.titleEn)}</h1>`);
H.push(`<p class="sub">${esc(d.titleZh)}</p>`);
H.push('<p class="chips">');
const chipList = [
  `原文 ${wordCount} 词`,
  `${d.paragraphs.length} 段 · ${totalSent} 句`,
  `${d.vocab.length} 个生词`,
  `${d.phrases.length} 个短语`,
  `${d.questions.length} 道题`
];
// 课本篇目先亮出单元/板块（列表页也用这两个字段）
if (d.unitLabel) {
  H.push(`<span class="chip unit">${esc(d.unitLabel)}${d.sectionLabel ? ' · ' + esc(d.sectionLabel) : ''}</span>`);
}
chipList.forEach((t) => H.push(`<span class="chip">${t}</span>`));
H.push('</p>');
H.push(`<p class="lead">${esc(d.leadZh)}</p>`);
H.push('</header>');

// 右侧悬浮导航：三个同级按钮（所有篇目 / 目录 / 返回顶部），目录展开站内锚点列表
H.push('<nav class="pagenav" id="pagenav" aria-label="本页导航">');
H.push('<div class="pn-rail">');
H.push(`<a class="pn-btn pn-home" href="../index.html#${homeTab}" title="返回所有篇目"><span class="pn-ico" aria-hidden="true">←</span>所有篇目</a>`);
H.push('<div class="pn-menu">');
H.push('<button class="pn-btn pn-toggle" type="button" aria-expanded="false" aria-controls="pn-list">'
  + '<span class="pn-bars" aria-hidden="true">≡</span>目录</button>');
H.push('<ul class="pn-list" id="pn-list">');
[['text', '原文'], ['quiz', '阅读理解题'], ['read', '逐句对照'], ['words', '重点生词'], ['how', '学习顺序']]
  .forEach(([id, label]) => H.push(`<li><a href="#${id}" data-sec="${id}">${label}</a></li>`));
H.push('</ul>');
H.push('</div>');
H.push('<button class="pn-btn pn-top" id="pnTop" type="button" title="返回顶部"><span class="pn-ico" aria-hidden="true">↑</span>返回顶部</button>');
H.push('</div>');
H.push('</nav>');

// 播放条
H.push('<div class="bar">');
H.push('<div class="bar-row">');
H.push(`<button class="btn" id="autoRead" type="button" data-dur="full" title="自动逐句朗读；按空格暂停 / 继续"><span class="alabel">▶ 自动朗读</span><small>${fullDur}s</small></button>`);
H.push('<button class="btn ghost readstep" id="readPrev" type="button" title="上一句（←）">◀ 上一句</button>');
H.push('<button class="btn ghost readstep" id="readNext" type="button" title="下一句（→）">下一句 ▶</button>');
H.push('<div class="rate"><span>语速</span>');
H.push('<button type="button" data-rate="0.8">0.8×</button>');
H.push('<button type="button" data-rate="0.9">0.9×</button>');
H.push('<button type="button" data-rate="1" class="on">1×</button>');
H.push('</div>');
if (setMeta.length >= 1) {
  H.push('<label class="vsel"><span>音色</span><select id="voiceSel" aria-label="选择朗读音色">');
  setMeta.forEach((s) => H.push(`<option value="${esc(s.key)}">${esc(s.label)}</option>`));
  H.push('</select></label>');
}
H.push('<label class="switch"><input type="checkbox" id="autoSound" checked> 点词自动发音</label>');
H.push('</div>');
H.push('<audio id="main" controls preload="none"></audio>');
H.push('</div>');

// 短语按“出现在第几句”归组，跟着句子走
const phByLine = new Map();
d.phrases.forEach((p, i) => {
  const at = typeof p.at === 'number' ? p.at : -1;
  if (!phByLine.has(at)) phByLine.set(at, []);
  phByLine.get(at).push({ p, i });
});

// 一、原文（句下译文 + 生词上方短义/音标；双击句子或生词播放）
H.push('<section id="text">');
H.push('<h2><span class="no">一</span>原文<small>双击句子听整句，双击生词或短语听发音；空格暂停 / 继续自动朗读</small></h2>');
// 文章标题：屏幕上给这一节一个“文档头”，打印原文时它就是卷首标题
H.push('<div class="txbar"><span class="txhint"><b>金色下划线</b> = 生词 · <b class="p">绿色下划线</b> = 重点短语 · 上方小字是中文+音标 / 短语原型 · 点开看卡片'
  + (hasGap ? ' · <b class="fillhint">青色句子</b> = 补进空里的答案句' : '') + '</span>'
  + '<button class="printbtn" type="button" id="printText" title="只打印这一节的原文">打印原文</button>'
  + '<label class="switch"><input type="checkbox" id="txZh" checked> 显示生词注</label></div>');
H.push('<div class="txtitle tx-flowp">');
const titleReady = fs.existsSync(path.join(webDir, titlePath));
H.push(`<h3><span class="titletext"${titleReady ? ` data-say="${titleAudio}"` : ''}>${annotateText(d.titleEn, null)}</span></h3>`);
H.push(`<p>${esc(d.titleZh)}</p>`);
H.push('</div>');
H.push('<div class="tx tx-flowp" id="tx">');
d.paragraphs.forEach((p, pi) => {
  H.push('<p class="tx-para">');
  d.lines.forEach((l, li) => {
    if (l.p !== pi + 1) return;
    const en = annotateText(l.en, li);
    H.push(`<span class="sent${l.gap ? ' fill' : ''}" data-say="${sentAudio(li)}">${en}</span> `);
  });
  H.push('</p>');
});
H.push('</div>');
H.push('</section>');

// 二、阅读理解题
H.push('<section id="quiz">');
H.push('<h2><span class="no">二</span>阅读理解题<small>先自己做，再展开答案</small></h2>');
d.questions.forEach((q, qi) => {
  H.push('<div class="q">');
  H.push(`<h3><span class="qn">${qi + 1}.</span>${esc(q.q)}</h3>`);
  H.push(`<p class="qzh">${esc(q.qZh)}</p>`);
  H.push('<ul class="opts">');
  q.options.forEach((o) => {
    const ok = o.k === q.answer ? ' class="ok"' : '';
    H.push(`<li${ok}><b>${o.k}.</b>${esc(o.t)}<span class="ozh">（${esc(o.tZh)}）</span></li>`);
  });
  H.push('</ul>');
  H.push('<details><summary>看答案与依据</summary>');
  H.push(`<p class="ans">答案：${q.answer}</p>`);
  H.push(`<p class="ev">依据句：<i>${esc(q.evidence)}</i></p>`);
  H.push(`<p class="ana">解析：${esc(q.evidenceZh)}</p>`);
  H.push('</details>');
  H.push('</div>');
});
H.push('</section>');

// 三、逐句对照
H.push('<section id="read">');
H.push('<h2><span class="no">三</span>逐句对照<small>点左边的 ▶ 朗读，点生词看释义</small></h2>');
H.push('<div class="legend">');
H.push('<span class="k-w"><i></i>生词 · 点一下看音标与例句</span>');
H.push('<label class="switch inline"><input type="checkbox" id="showNotes" checked> 显示译文与注解</label>');
H.push('</div>');

d.paragraphs.forEach((p, pi) => {
  H.push('<div class="para">');
  H.push(`<div class="ptag">第 ${pi + 1} 段</div>`);
  d.lines.forEach((l, li) => {
    if (l.p !== pi + 1) return;
    H.push(`<div class="s${l.gap ? ' fill' : ''} row-hide">`);
    H.push(`<button class="play" type="button" data-play="${sentAudio(li)}" aria-label="播放这句">▶</button>`);
    H.push('<button class="snote off" type="button" aria-pressed="false" aria-label="显示或隐藏这句的译文与注解" title="显示 / 隐藏这句的译文与注解">译</button>');
    H.push(`<div class="en">${annotate(l.en)}</div>`);
    H.push(`<div class="zh">${esc(l.zh)}</div>`);
    const notes = phByLine.get(li);
    if (notes && notes.length) {
      H.push('<div class="pnotes">');
      notes.forEach(({ p: ph, i: pidx }) => {
        H.push('<div class="pnote">');
        H.push(`<button class="pmini" type="button" data-play="${phraseAudio(pidx)}" aria-label="播放短语">▶</button>`);
        H.push(`<b>${esc(ph.p)}</b>`);
        H.push(`<span class="pz">${esc(ph.zh)}</span>`);
        H.push('<span class="psep">·</span>');
        H.push(`<span class="px">${esc(ph.ex)}</span>`);
        H.push(`<span class="pz2">（${esc(ph.exZh)}）</span>`);
        if (ph.note) H.push(`<span class="puse">用法：${esc(ph.note)}</span>`);
        H.push('</div>');
      });
      H.push('</div>');
    }
    H.push('</div>');
  });
  H.push('</div>');
});
H.push('</section>');

// 四、生词
H.push('<section id="words">');
H.push('<h2><span class="no">四</span>重点生词<small>点 ▶ 听发音</small></h2>');
H.push('<p class="hint">音标为美式音标（IPA）；<span class="star">★</span> 为初中一年级高频、必须会拼写和使用的核心词。</p>');
H.push('<div class="tablewrap"><table>');
H.push('<thead><tr><th>#</th><th>单词</th><th>音标</th><th>词性</th><th>释义</th><th>例句 / 译文</th></tr></thead>');
H.push('<tbody>');
d.vocab.forEach((v, i) => {
  H.push('<tr>');
  H.push(`<td class="num">${i + 1}</td>`);
  H.push(`<td class="word"><b>${esc(v.w)}</b>${v.core ? ' <span class="star">★</span>' : ''}` +
    `<button class="mini" type="button" data-play="${wordAudio(i)}" aria-label="播放 ${esc(v.w)}">▶</button></td>`);
  H.push(`<td class="ipa">${esc(v.ipa)}</td>`);
  H.push(`<td class="pos">${esc(v.pos)}</td>`);
  const formLine = (v.form && v.form.length)
    ? '<div class="tform">' + v.form.map((f) => `<b>${esc(f[0])}</b><i>${esc(f[1])}</i>`).join('<span class="tplus">+</span>') + '</div>'
    : '';
  const inflLine = v.infl ? `<div class="tinf"><b>变形</b> ${esc(v.infl)}</div>` : '';
  H.push(`<td class="zh">${esc(v.zh)}${formLine}${inflLine}</td>`);
  H.push(`<td class="ex"><span class="en">${esc(v.ex)}</span><span class="zh">${esc(v.exZh)}</span></td>`);
  H.push('</tr>');
});
H.push('</tbody></table></div>');
H.push('</section>');

// 五、学习顺序
H.push('<section id="how">');
H.push('<h2><span class="no">五</span>建议学习顺序</h2>');
H.push('<ol class="steps">');
[
  '先听全文音频 1—2 遍，不看书，抓大意（谁、做了什么、为什么）。',
  '切到“逐句对照”，点每句左边的 ▶ 一句一句跟读；橙黄色的是生词，点一下看音标和例句，再点一下关掉。',
  '句子下方的浅绿注解是重点短语：释义、例句、译文都在里面，点小 ▶ 可以单独听。',
  '默认只显示英文，最适合跟读；想看中文，就打开右上“显示译文与注解”（一键全开），或者点某句右边的“译”只放这一行。',
  '只看中文译文，尝试口头把每一段“译回”英文，再与原文比对。',
  '做题，用“依据句”核对答案出处；错题标出是细节题、猜词题还是主旨题。',
  '睡前再听一遍全文，不看文字，检验理解是否顺。'
].forEach((t) => H.push(`<li>${esc(t)}</li>`));
H.push('</ol>');
H.push('</section>');

// 页脚音色说明：跟着顶部「音色」选择器走（切换时 app.js 改这一行的文字）
H.push('<footer>');
H.push(`<span>原文来源：${esc(d.source)}</span>`);
H.push('<span>词汇标准：初中一年级</span>');
H.push(`<span id="voiceLine">朗读：${esc(setMeta[0].voiceLine)}</span>`);
H.push('<span>本页可直接打印 / 存为 PDF</span>');
H.push(`<span class="build" title="生成这一版网页的时间">更新于 ${stamp()}</span>`);
H.push('</footer>');

H.push('</div>');
H.push('<div id="card" role="tooltip"></div>');

// 数据（生词卡 + 短语卡共用一张卡片；短语只在原文里标，逐句里仍是句下注解）
// sets：可切换的音色套（含每套的音频前缀与时长），app.js 据此换路径
const DOC = {
  words: d.vocab.map((v, i) => ({
    w: v.w, ipa: v.ipa, pos: v.pos, zh: v.zh, ex: v.ex, exZh: v.exZh,
    form: v.form || null, infl: v.infl || '', note: v.note || '', audio: wordAudio(i)
  })),
  phrases: d.phrases.map((p, i) => ({
    p: p.p, zh: p.zh, note: p.note || '', ex: p.ex, exZh: p.exZh, audio: phraseAudio(i)
  })),
  sets: setMeta,
  voiceDefault: setMeta[0].key,
  readGap: typeof d.readGap === 'number' ? d.readGap : 0.05
};
H.push('<script>window.DOC = ' + JSON.stringify(DOC).replace(/</g, '\\u003c') + ';</script>');
H.push('<script src="../assets/app.js"></script>');
H.push('</body>');
H.push('</html>');

const out = path.join(webDir, 'index.html');
fs.writeFileSync(out, H.join('\n'), 'utf8');

// ---------- 结构化元数据（目录首页用：原文 + 选择题） ----------
const meta = {
  no: d.no,
  titleEn: d.titleEn,
  titleZh: d.titleZh,
  lead: d.leadZh,
  student: d.student || 'wenwen',
  studentZh: d.studentZh || '文文',
  gradeZh: d.gradeZh || '中职三年级',
  unit: d.unit || 0,
  unitLabel: d.unitLabel || '',
  part: d.part || 0,
  sectionLabel: d.sectionLabel || '',
  chips: chipList,
  stats: {
    words: wordCount,
    paragraphs: d.paragraphs.length,
    sentences: totalSent,
    vocab: d.vocab.length,
    phrases: d.phrases.length,
    questions: d.questions.length
  },
  paragraphs: d.paragraphs,
  questions: d.questions.map((q) => ({
    q: q.q, qZh: q.qZh, options: q.options,
    answer: q.answer, evidence: q.evidence, evidenceZh: q.evidenceZh
  }))
};
fs.mkdirSync(path.join(webDir, 'assets'), { recursive: true });
fs.writeFileSync(path.join(webDir, 'assets', 'practice.json'), JSON.stringify(meta, null, 1), 'utf8');

// ---------- 刷新共享静态模板（站点根 assets/，各篇共用一份，页面用 ../assets/ 引用） ----------
// 模板可能和脚本同目录（tools/），也可能在上一级（技能包的 scripts/ 与 assets/）
const TPL = [
  path.join(__dirname, 'assets'),
  path.join(__dirname, '..', 'assets')
].find((p) => fs.existsSync(path.join(p, 'style.css')));

const SITE_ASSETS = path.join(path.resolve(webDir), '..', 'assets');

if (!TPL) {
  console.warn('警告：找不到 assets/style.css 模板，页面将缺少样式');
} else {
  fs.mkdirSync(SITE_ASSETS, { recursive: true });
  ['style.css', 'app.js'].forEach((f) => {
    const src = path.join(TPL, f);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(SITE_ASSETS, f));
  });
  console.log(`OK 共享静态资源 → ${path.relative(process.cwd(), SITE_ASSETS)}`);
}

// ---------- 引用文件存在性检查 ----------
const html = H.join('\n');
const refs = Array.from(new Set(html.match(/(?:\.\.\/)?assets\/[a-z0-9./-]+\.(mp3|css|js)/g) || []));
const missing = refs.filter((r) => !fs.existsSync(path.resolve(webDir, r.split('/').join(path.sep))));
console.log(`OK ${out} ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB | 引用资源 ${refs.length} 个 | 缺失 ${missing.length}`);
if (missing.length) {
  console.error('缺失资源:\n' + missing.join('\n'));
  process.exit(3);
}

