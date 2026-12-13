// 生成古文朗读脚本（只读数据、只写一个 md，不产生音频）
// 用法: node build-guwen-script.cjs <data.cjs> <out.md>
//
// 输出内容就是后面 TTS 要读的文本：每句 = 原句 → 词条逐个 → 译文。
// 先给用户审，审过再用 build-guwen-audio.cjs 转音频。
const path = require('path');
const fs = require('fs');

const dataPath = process.argv[2];
const outPath = process.argv[3];
if (!dataPath || !outPath) {
  console.error('usage: node build-guwen-script.cjs <data.cjs> <out.md>');
  process.exit(1);
}
const d = require(path.resolve(dataPath));

const norm = (s) => String(s).replace(/\s+/g, '');
const pad2 = (n) => String(n).padStart(2, '0');

// ---------- 校验 ----------
const errors = [];
d.paragraphs.forEach((p, i) => {
  const joined = norm(d.lines.filter((l) => l.p === i + 1).map((l) => l.text).join(''));
  if (joined !== norm(p)) {
    errors.push(`第 ${i + 1} 段与逐句拼接不一致：\n  段：${norm(p)}\n  句：${joined}`);
  }
});
const seenNote = new Set();
d.notes.forEach((n, i) => {
  const line = d.lines[n.at];
  if (!line) { errors.push(`第 ${i + 1} 条词条 at=${n.at} 超出句数`); return; }
  if (!line.text.includes(n.w)) errors.push(`词条「${n.w}」不在第 ${n.at + 1} 句原文里：${line.text}`);
  const key = n.at + '|' + n.w;
  if (seenNote.has(key)) errors.push(`第 ${n.at + 1} 句词条「${n.w}」重复`);
  seenNote.add(key);
  ['w', 'pinyin', 'type', 'gloss', 'read'].forEach((f) => {
    if (!n[f]) errors.push(`词条「${n.w || i}」缺少 ${f}`);
  });
  if (!['gu', 'tong', 'huo', 'ci'].includes(n.type)) errors.push(`词条「${n.w}」type 非法：${n.type}`);
});
if (errors.length) {
  console.error('数据校验失败：\n' + errors.join('\n'));
  process.exit(2);
}

// ---------- 统计 ----------
const TYPE = { gu: '古今异义', tong: '通假字', huo: '词类活用', ci: '词义' };
const hanzi = (s) => (String(s).match(/[\u4e00-\u9fff]/g) || []).length;
const spoken = [];
const titleText = `${d.title}。${d.dynasty}，${d.author}。`;
spoken.push(titleText);
d.lines.forEach((l) => spoken.push(l.say || l.text));
d.notes.forEach((n) => spoken.push(n.read));
d.lines.forEach((l) => spoken.push(l.zh));
const totalChars = spoken.reduce((n, s) => n + hanzi(s), 0);
const estMin = Math.floor(totalChars / 4.2 / 60);
const estSec = Math.round((totalChars / 4.2) % 60);

const notesAt = new Map();
d.notes.forEach((n, i) => {
  if (!notesAt.has(n.at)) notesAt.set(n.at, []);
  notesAt.get(n.at).push({ n, i });
});

// ---------- 输出 ----------
const L = [];
L.push(`# 《${d.title}》朗读脚本（试用稿）`);
L.push('');
L.push(`> ${d.source}${d.book ? ' · ' + d.book : ''}${d.chapter ? ' · ' + d.chapter : ''}  `);
const A0 = (d.audios && d.audios[0]) || {};
const A1 = A0.explain || {};
L.push(`> 音色：原文 ${A0.label || '男声 云健'}（${A0.voice || 'zh-CN-YunjianNeural'}、语速 ${A0.rate || '0%'}）；词条与译文 ${A1.label || '女声 晓晓'}（${A1.voice || 'zh-CN-XiaoxiaoNeural'}、语速 ${A1.rate || A0.rate || '0%'}）  `);
L.push(`> ${d.paragraphs.length} 段 · ${d.lines.length} 句 · ${d.notes.length} 条词注　｜　朗读总字数 ${totalChars} 字，估算 ${estMin} 分 ${estSec} 秒`);
L.push('');
L.push('## 一、朗读顺序');
L.push('');
L.push('每一句播三段，再进入下一句：');
L.push('');
L.push('1. **原句**　`s/NN.mp3`');
L.push('2. **词条解析**　`c/NN-1.mp3`、`c/NN-2.mp3`……（该句有几个词条就几条）');
L.push('3. **整句译文**　`z/NN.mp3`');
L.push('');
L.push(`另有 \`title.mp3\`（读「${titleText}」）和 \`full.mp3\`（全文原文连读，不含解析和译文）。`);
L.push('');
L.push('## 二、逐句脚本');
L.push('');

d.lines.forEach((l, i) => {
  L.push(`### 第 ${i + 1} 句（第 ${l.p} 段）`);
  L.push('');
  L.push(`**原文**：${l.text}`);
  L.push('');
  if (l.say && l.say !== l.text) {
    const subs = [];
    if (l.say.length === l.text.length) {
      for (let k = 0; k < l.text.length; k++) {
        if (l.text[k] !== l.say[k]) subs.push(`「${l.text[k]}」→「${l.say[k]}」`);
      }
    }
    L.push(`**朗读**：${l.say}`);
    L.push('');
    L.push(`（读音替换：${subs.length ? subs.join('、') : '整句改写'}，只为让 TTS 读对，页面仍显示原文）`);
    L.push('');
  }
  const ns = notesAt.get(i) || [];
  if (!ns.length) {
    L.push('**词条**：无');
  } else {
    L.push(`**词条**（${ns.length} 条）：`);
    L.push('');
    ns.forEach(({ n }, k) => {
      L.push(`${k + 1}. \`c/${pad2(i + 1)}-${k + 1}\`　**${n.w}** ${n.pinyin}｜${TYPE[n.type]}｜注：${n.gloss}｜朗读：${n.say || n.read}${n.say && n.say !== n.read ? '（含读音替换）' : ''}`);
      if (n.now) L.push(`   - 今义：${n.now}`);
      if (n.use) L.push(`   - 用法：${n.use}`);
    });
  }
  L.push('');
  L.push(`**译文**：${l.zh}`);
  L.push('');
});

L.push('## 三、全文连读（full.mp3）');
L.push('');
L.push('```');
L.push(titleText);
d.lines.forEach((l) => L.push(l.say || l.text));
L.push('```');
L.push('');
if (d.lines.some((l) => l.say && l.say !== l.text)) {
  L.push('> 上面这个代码块是 `full.mp3` 的实际朗读文本，里面换掉的同音字只给 TTS 用，页面上仍显示原文。');
  L.push('');
}
L.push('## 四、词条总表');
L.push('');
L.push('| # | 句 | 词 | 拼音 | 类型 | 行间注 | 朗读文本 |');
L.push('|---:|---:|---|---|---|---|---|');
d.notes.forEach((n, i) => {
  L.push(`| ${i + 1} | ${n.at + 1} | ${n.w} | ${n.pinyin} | ${TYPE[n.type]} | ${n.gloss} | ${n.say || n.read} |`);
});
L.push('');

if (Array.isArray(d.scriptNotes) && d.scriptNotes.length) {
  L.push('## 五、请你重点确认的几处');
  L.push('');
  d.scriptNotes.forEach((s) => L.push(`- ${s}`));
  L.push('');
}

fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
fs.writeFileSync(path.resolve(outPath), L.join('\n'), 'utf8');
console.log(`OK ${outPath} | ${d.lines.length} 句 / ${d.notes.length} 条词注 / 朗读 ${totalChars} 字 ≈ ${estMin} 分 ${estSec} 秒`);
