// 安琪专用 · 只生成“原文注释”单板块页面
// 用法: node build-anqi-html.cjs <data.cjs> <webDir>
// 页面结构：页头 → 播放条 → 原文注释（一句一行 + 句下译文）→ 页脚
const path = require('path');
const fs = require('fs');

const dataPath = process.argv[2];
const webDir = process.argv[3];
if (!dataPath || !webDir) {
  console.error('usage: node build-anqi-html.cjs <data.cjs> <webDir>');
  process.exit(1);
}
const d = require(path.resolve(dataPath));
const WEB = path.resolve(webDir);
const SITE = path.resolve(WEB, '..');
const SITE_ASSETS = path.join(SITE, 'assets');
const SKILL_ASSETS = fs.existsSync(path.join(SITE, '.agents', 'skills', 'anqi-reading', 'assets', 'anqi.css'))
  ? path.join(SITE, '.agents', 'skills', 'anqi-reading', 'assets')
  : path.join(__dirname, '..', 'assets');

const pad2 = (n) => String(n).padStart(2, '0');
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

if (!Array.isArray(d.lines) || !d.lines.length) {
  console.error('数据缺少 lines'); process.exit(2);
}
if (!d.mode || !['monologue', 'dialogue'].includes(d.mode)) {
  console.error("mode 必须是 'monologue' 或 'dialogue'"); process.exit(2);
}
if (!d.voices || !d.voices.female) {
  console.error('数据缺少 voices.female'); process.exit(2);
}

// ---------- 音频路径（安琪版是平铺的 assets/audio/{title,full}.mp3 + s/w/p） ----------
const audioBase = 'assets/audio';
const AUDIO_V = d.audioVersion ? '?v=' + encodeURIComponent(d.audioVersion) : '';
const sentFile = (i) => `${audioBase}/s/${pad2(i + 1)}.mp3`;
const titleFile = `${audioBase}/title.mp3`;
const sentAudio = (i) => sentFile(i) + AUDIO_V;
const titleAudio = titleFile + AUDIO_V;
const wordAudio = (i) => `${audioBase}/w/${pad2(i + 1)}-${slug(d.vocab[i].w)}.mp3${AUDIO_V}`;
const phraseAudio = (i) => `${audioBase}/p/${pad2(i + 1)}-${slug(d.phrases[i].p)}.mp3${AUDIO_V}`;

function dur(file) {
  if (!fs.existsSync(file)) return 0;
  return Math.round((fs.statSync(file).size * 8) / 48000);
}

function stamp() {
  const t = new Date(Date.now() + 8 * 3600 * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())} ${p(t.getUTCHours())}:${p(t.getUTCMinutes())}`;
}

// ---------- 数据校验 ----------
const lineIndex = new Map();
d.lines.forEach((l, i) => {
  if (!l.en || !l.zh) {
    console.error(`第 ${i + 1} 句缺少 en 或 zh`); process.exit(2);
  }
  if (!d.voices[l.voice]) {
    console.error(`第 ${i + 1} 句 voice=${l.voice} 未在 voices 中声明`); process.exit(2);
  }
  lineIndex.set(norm(l.en), i);
});
d.phrases.forEach((p, i) => {
  if (!Number.isInteger(p.at) || p.at < 0 || p.at >= d.lines.length) {
    console.error(`短语 ${p.p} 的 at=${p.at} 超出句子范围`); process.exit(2);
  }
  if (!p.m) {
    console.error(`短语 ${p.p} 缺少 m（原文实际文字）`); process.exit(2);
  }
  if (norm(d.lines[p.at].en).toLowerCase().indexOf(norm(p.m).toLowerCase()) < 0) {
    console.error(`短语 ${p.p} 的 m="${p.m}" 不在第 ${p.at + 1} 句里：${d.lines[p.at].en}`);
    process.exit(2);
  }
});

// ---------- 行内标注 ----------
const surfaces = [];
d.vocab.forEach((v, i) => {
  const forms = (d.forms && d.forms[v.w]) || [v.w];
  forms.forEach((f) => surfaces.push({ surface: f, i, w: v.w }));
});
surfaces.sort((a, b) => b.surface.length - a.surface.length);
// 同一文字只能对应一个词条，否则 span 会重复
const seenSurface = new Map();
surfaces.forEach((s) => {
  const key = s.surface.toLowerCase();
  if (seenSurface.has(key) && seenSurface.get(key) !== s.i) {
    console.error(`词形 "${s.surface}" 同时属于 ${seenSurface.get(key)} 和 ${s.i}，请合并词条`);
    process.exit(2);
  }
  seenSurface.set(key, s.i);
});

const glossOf = (v) => v.gloss || String(v.zh)
  .split(/[，,；;、]/)[0]
  .replace(/（[^）]*）/g, '')
  .replace(/\([^)]*\)/g, '')
  .trim() || String(v.zh);

function annotateText(raw, li) {
  const titleMode = li == null;
  const spans = [];
  surfaces.forEach((s) => {
    const re = new RegExp('\\b' + escRe(s.surface) + '\\b', 'gi');
    let m;
    while ((m = re.exec(raw))) {
      spans.push({ start: m.index, end: m.index + m[0].length, kind: 'w', i: s.i });
      if (m.index === re.lastIndex) re.lastIndex += 1;
    }
  });
  d.phrases.forEach((p, pi) => {
    if (!titleMode && p.at !== li) return;
    let needle = p.m || (titleMode ? p.p : '');
    if (!needle) return;
    needle = titleMode ? p.p : p.m;
    if (!needle) return;
    if (titleMode && /(^|\s)(sb|sth)($|\s)|…|\+|adj\.|n\./.test(needle)) return;
    const m = new RegExp('\\b' + escRe(needle) + '\\b', 'i').exec(raw);
    if (m) spans.push({ start: m.index, end: m.index + m[0].length, kind: 'p', pi });
  });

  // 完全重合：只保留一张卡，卡片里同时给单词和短语
  spans.forEach((ph) => {
    if (ph.kind !== 'p') return;
    const w = spans.find((s) => s.kind === 'w' && s.start === ph.start && s.end === ph.end);
    if (w) { ph.wi = w.i; w.drop = true; }
  });
  const list = spans.filter((s) => !s.drop);
  list.sort((a, b) => a.start - b.start || (b.end - a.end));

  // 短语可包住生词；部分交叠的按短语优先，丢掉零碎项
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
  });

  function wordSpan(node, full, pi, noGloss) {
    const v = d.vocab[node.i];
    const skip = noGloss || (v && v.noInline);
    const gl = skip ? '' : `<span class="gl"><span class="gz">${esc(glossOf(v))}</span><span class="gi">${esc(v.ipa)}</span></span>`;
    const attrs = `class="w${pi != null ? ' wp' : ''}" data-w="${node.i}" data-audio="${wordAudio(node.i)}" tabindex="0"`;
    return `<span ${attrs}>${gl}${full}</span>`;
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
    if (node.wi != null) return wordSpan({ i: node.wi }, inner(node), node.pi, noGloss);
    const ph = d.phrases[node.pi];
    const shift = ph.shift ? ` style="--shift:${ph.shift}px"` : '';
    const pn = `<span class="pnh${ph.lift ? ' lift' : ''}"${shift}><span class="pz">${esc(ph.gloss || ph.zh)}</span><span class="pe">${esc(ph.p)}</span></span>`;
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

// ---------- 分组：对话按“轮”分组，独白按“段”分组 ----------
const groups = [];
d.lines.forEach((line, i) => {
  let g = groups.find((x) => x.p === line.p);
  if (!g) {
    g = { p: line.p, speaker: line.speaker || '', voice: line.voice, items: [] };
    groups.push(g);
  }
  g.items.push({ line, i });
});
if (d.mode === 'dialogue') {
  const hasF = d.lines.some((l) => l.voice === 'female');
  const hasM = d.lines.some((l) => l.voice === 'male');
  if (!hasF || !hasM) {
    console.error('dialogue 模式必须同时使用 female 和 male 两种人声');
    process.exit(2);
  }
}

const fullDur = dur(path.join(WEB, 'assets', 'audio', 'full.mp3')) ||
  (dur(path.join(WEB, titleFile)) + d.lines.reduce((n, _, i) => n + dur(path.join(WEB, sentFile(i))), 0));
const totalSent = d.lines.length;
const wordCount = norm(d.lines.map((l) => l.en).join(' ')).split(' ').filter(Boolean).length;
const speakerCount = new Set(d.lines.map((l) => l.speaker || '')).size;
const voiceLabel = (k) => (d.voices[k] && d.voices[k].label) || k;
const rateLabel = (d.rate && d.rate.sent) || '-18%';

const H = [];
H.push('<!doctype html>');
H.push('<html lang="zh-CN">');
H.push('<head>');
H.push('<meta charset="utf-8">');
H.push('<meta name="viewport" content="width=device-width, initial-scale=1">');
H.push(`<title>${esc(d.titleEn)} · 原文注释</title>`);
H.push('<link rel="stylesheet" href="../assets/style.css">');
H.push('<link rel="stylesheet" href="../assets/anqi.css">');
H.push('</head>');
H.push('<body class="anqi-page">');
H.push('<div class="wrap">');
H.push('<a class="back" href="../index.html#anqi">← 所有篇目</a>');

// 页头
H.push('<header class="top">');
H.push(`<p class="kicker">${esc(d.studentZh || '安琪')} · ${esc(d.gradeZh || '八年级')} · 英语阅读注释 · 第 ${pad2(d.no)} 篇</p>`);
H.push(`<h1>${esc(d.titleEn)}</h1>`);
H.push(`<p class="sub">${esc(d.titleZh)}</p>`);
H.push('<p class="chips">');
if (d.unitLabel) H.push(`<span class="chip unit">${esc(d.unitLabel)}${d.sectionLabel ? ' · ' + esc(d.sectionLabel) : ''}</span>`);
[
  `原文 ${wordCount} 词`,
  `${groups.length} ${d.mode === 'dialogue' ? '轮对话' : '段'} · ${totalSent} 句`,
  `${d.vocab.length} 个生词`,
  `${d.phrases.length} 个短语`,
  `语速 ${esc(rateLabel)}`
].forEach((t) => H.push(`<span class="chip">${esc(t)}</span>`));
if (d.mode === 'dialogue') H.push(`<span class="chip">${speakerCount} 位说话人 · 男女双声</span>`);
H.push('</p>');
H.push(`<p class="lead">${esc(d.leadZh)}</p>`);
if (d.mode === 'dialogue') {
  const female = [...new Set(d.lines.filter((l) => l.voice === 'female').map((l) => l.speaker))].join('、');
  const male = [...new Set(d.lines.filter((l) => l.voice === 'male').map((l) => l.speaker))].join('、');
  H.push(`<p class="voice-legend"><span class="vdot f"></span><b>${esc(voiceLabel('female'))}</b> · ${esc(female)}<span class="vdot m"></span><b>${esc(voiceLabel('male'))}</b> · ${esc(male)}</p>`);
} else {
  const spk = [...new Set(d.lines.map((l) => l.speaker).filter(Boolean))].join('、') || '旁白';
  H.push(`<p class="voice-legend"><span class="vdot f"></span><b>${esc(voiceLabel(d.lines[0].voice))}</b> · ${esc(spk)}</p>`);
}
H.push('</header>');

// 右侧悬浮导航：三个同级按钮（所有篇目 / 目录 / 返回顶部），目录展开站内锚点列表
H.push('<nav class="pagenav" id="pagenav" aria-label="本页导航">');
H.push('<div class="pn-rail">');
H.push('<a class="pn-btn pn-home" href="../index.html#anqi" title="返回所有篇目"><span class="pn-ico" aria-hidden="true">←</span>所有篇目</a>');
H.push('<div class="pn-menu">');
H.push('<button class="pn-btn pn-toggle" type="button" aria-expanded="false" aria-controls="pn-list"><span class="pn-bars" aria-hidden="true">≡</span>目录</button>');
H.push('<ul class="pn-list" id="pn-list">');
H.push('<li><a href="#text" data-sec="text">原文注释</a></li>');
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
H.push('<label class="switch"><input type="checkbox" id="autoSound" checked> 点词自动发音</label>');
H.push('</div>');
H.push('<audio id="main" controls preload="none"></audio>');
H.push('</div>');

// 唯一板块：原文注释
H.push('<section id="text">');
H.push(`<h2><span class="no">原文</span>原文注释<small>${d.mode === 'dialogue' ? '点每句的 ▶ 听该说话人的声音；点词或短语看详细解释' : '点每句的 ▶ 听整句；点词或短语看详细解释'}</small></h2>`);
H.push('<div class="txbar">');
H.push('<span class="txhint"><b>金色下划线</b> = 生词 · <b class="p">绿色下划线</b> = 重点短语 · 点开看音标、构词、例句</span>');
H.push('<button class="printbtn" type="button" id="printText" title="只打印这一节的原文与译文">打印原文</button>');
H.push('<label class="switch"><input type="checkbox" id="anqiZh" checked> 显示译文</label>');
H.push('<label class="switch"><input type="checkbox" id="anqiNotes" checked> 显示词注</label>');
H.push('</div>');
H.push('<div class="txtitle tx-flowp">');
H.push(`<h3><span class="titletext" data-say="${titleAudio}">${annotateText(d.titleEn, null)}</span></h3>`);
H.push(`<p>${esc(d.titleZh)}</p>`);
H.push('</div>');

H.push('<div class="tx anqi" id="tx">');
groups.forEach((g) => {
  const first = g.items[0].line;
  H.push(`<div class="turn ${d.mode === 'dialogue' ? 'turn-dialogue' : 'turn-mono'} voice-${esc(first.voice)}" data-spk="${esc(first.speaker || '')}">`);
  if (d.mode === 'dialogue') {
    const v = first.voice;
    H.push('<div class="turn-head">');
    H.push(`<span class="spk ${esc(v)}">${esc(first.speaker || voiceLabel(v))}</span>`);
    H.push(`<span class="vtag ${esc(v)}">${esc(voiceLabel(v))}</span>`);
    H.push('</div>');
  } else {
    H.push(`<div class="para-head">第 ${g.p} 段</div>`);
  }
  g.items.forEach(({ line, i }) => {
    H.push(`<div class="tx-row sent" data-li="${i}" data-say="${sentAudio(i)}" data-voice="${esc(line.voice)}">`);
    H.push(`<button class="lineplay" type="button" data-play="${sentAudio(i)}" aria-label="播放第 ${i + 1} 句">▶</button>`);
    H.push(`<div class="en">${annotateText(line.en, i)}</div>`);
    H.push(`<div class="zh">${esc(line.zh)}</div>`);
    H.push('</div>');
  });
  H.push('</div>');
});
H.push('</div>');
H.push('</section>');

// 页脚
H.push('<footer>');
H.push(`<span>原文来源：${esc(d.source)}</span>`);
H.push('<span>原文注释版 · 一句一行 · 句下译文</span>');
H.push(`<span>词汇标准：初中一年级，本篇扩到 ${d.vocab.length} 个</span>`);
H.push(`<span>朗读：${d.mode === 'dialogue'
  ? `${esc(voiceLabel('female'))} + ${esc(voiceLabel('male'))}`
  : esc(voiceLabel(d.lines[0].voice))} · ${esc(rateLabel)}</span>`);
H.push(`<span class="build" title="生成这一版网页的时间">更新于 ${stamp()}</span>`);
H.push('</footer>');
H.push('</div>');
H.push('<div id="card" role="tooltip"></div>');

const DOC = {
  words: d.vocab.map((v, i) => ({
    w: v.w, ipa: v.ipa, pos: v.pos, zh: v.zh, ex: v.ex, exZh: v.exZh,
    form: v.form || null, infl: v.infl || '', note: v.note || '', audio: wordAudio(i)
  })),
  phrases: d.phrases.map((p, i) => ({
    p: p.p, zh: p.zh, note: p.note || '', ex: p.ex, exZh: p.exZh, audio: phraseAudio(i)
  })),
  readGap: typeof d.readGap === 'number' ? d.readGap : 0.12
};
H.push('<script>window.DOC = ' + JSON.stringify(DOC).replace(/</g, '\\u003c') + ';</script>');
H.push('<script src="../assets/app.js"></script>');
H.push('<script src="../assets/anqi.js"></script>');
H.push('</body>');
H.push('</html>');

fs.mkdirSync(WEB, { recursive: true });
const out = path.join(WEB, 'index.html');
fs.writeFileSync(out, H.join('\n'), 'utf8');

// ---------- 目录首页用的 practice.json ----------
const meta = {
  no: d.no,
  titleEn: d.titleEn,
  titleZh: d.titleZh,
  lead: d.leadZh,
  student: d.student || 'anqi',
  studentZh: d.studentZh || '安琪',
  gradeZh: d.gradeZh || '八年级',
  unit: d.unit || 0,
  unitLabel: d.unitLabel || '',
  part: d.part || 0,
  sectionLabel: d.sectionLabel || '',
  layout: 'notes-only',
  audioVersion: d.audioVersion || '',
  chips: [
    `原文 ${wordCount} 词`,
    `${groups.length} ${d.mode === 'dialogue' ? '轮对话' : '段'} · ${totalSent} 句`,
    `${d.vocab.length} 个生词`,
    `${d.phrases.length} 个短语`,
    `语速 ${rateLabel}`
  ],
  stats: {
    words: wordCount,
    paragraphs: groups.length,
    sentences: totalSent,
    vocab: d.vocab.length,
    phrases: d.phrases.length,
    questions: 0
  }
};
fs.mkdirSync(path.join(WEB, 'assets'), { recursive: true });
fs.writeFileSync(path.join(WEB, 'assets', 'practice.json'), JSON.stringify(meta, null, 1), 'utf8');

// ---------- 共享静态资源 ----------
fs.mkdirSync(SITE_ASSETS, { recursive: true });
if (!fs.existsSync(SKILL_ASSETS)) {
  console.error('找不到 anqi-reading 的 assets 目录：' + SKILL_ASSETS);
  process.exit(3);
}
['anqi.css', 'anqi.js'].forEach((f) => {
  const src = path.join(SKILL_ASSETS, f);
  if (!fs.existsSync(src)) { console.error('缺少技能资源 ' + src); process.exit(3); }
  fs.copyFileSync(src, path.join(SITE_ASSETS, f));
});
// style.css / app.js 由 reading-pack 维护；缺了就从工具模板或 reading-pack 技能补
const baseCandidates = [
  path.join(SITE, 'tools', 'assets'),
  path.join(SKILL_ASSETS, '..', '..', 'reading-pack', 'assets'),
  path.join(SITE, '.agents', 'skills', 'reading-pack', 'assets')
];
['style.css', 'app.js'].forEach((f) => {
  const dst = path.join(SITE_ASSETS, f);
  if (fs.existsSync(dst)) return;
  const from = baseCandidates.map((p) => path.join(p, f)).find((p) => fs.existsSync(p));
  if (!from) { console.error('缺少共享资源 ' + f); process.exit(3); }
  fs.copyFileSync(from, dst);
});

// ---------- 引用检查 ----------
const html = H.join('\n');
const refs = Array.from(new Set(html.match(/(?:\.\.\/)?assets\/[a-z0-9./-]+\.(mp3|css|js)/g) || []));
const missing = refs.filter((r) => !fs.existsSync(path.resolve(WEB, r.split('/').join(path.sep))));
console.log(`OK ${out} ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB | 引用资源 ${refs.length} 个 | 缺失 ${missing.length}`);
if (missing.length) {
  console.error('缺失资源:\n' + missing.join('\n'));
  process.exit(4);
}
console.log(`   ${d.mode === 'dialogue' ? groups.length + ' 轮' : groups.length + ' 段'} · ${totalSent} 句 · ${wordCount} 词 · ${d.vocab.length} 生词 · ${d.phrases.length} 短语 · 全文约 ${fullDur}s`);
