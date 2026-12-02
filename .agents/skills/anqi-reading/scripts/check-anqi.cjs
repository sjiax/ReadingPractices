// 安琪原文注释页自检：音频数量、首字节、单板块、逐句行数
// 用法: node check-anqi.cjs <data.cjs> <webDir>
const fs = require('fs');
const path = require('path');

const dataPath = process.argv[2];
const webDir = process.argv[3];
if (!dataPath || !webDir) {
  console.error('usage: node check-anqi.cjs <data.cjs> <webDir>');
  process.exit(1);
}
const d = require(path.resolve(dataPath));
const WEB = path.resolve(webDir);
const A = path.join(WEB, 'assets', 'audio');
const pad2 = (n) => String(n).padStart(2, '0');
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
let bad = 0;

function checkFile(rel) {
  const f = path.join(A, rel);
  if (!fs.existsSync(f)) { console.log('缺失 ' + rel); bad += 1; return; }
  const b = fs.readFileSync(f);
  if (b.length < 3000) { console.log('过小 ' + rel + ' ' + b.length); bad += 1; }
  if (b[0] !== 0xff) { console.log('不是 mp3 帧头 ' + rel + ' ' + b[0].toString(16)); bad += 1; }
}

checkFile('title.mp3');
checkFile('full.mp3');
d.lines.forEach((_, i) => checkFile(`s/${pad2(i + 1)}.mp3`));
d.vocab.forEach((v, i) => checkFile(`w/${pad2(i + 1)}-${slug(v.w)}.mp3`));
d.phrases.forEach((p, i) => checkFile(`p/${pad2(i + 1)}-${slug(p.p)}.mp3`));

const htmlFile = path.join(WEB, 'index.html');
if (!fs.existsSync(htmlFile)) {
  console.log('缺少 index.html'); bad += 1;
} else {
  const html = fs.readFileSync(htmlFile, 'utf8');
  const sections = (html.match(/<section\b/g) || []).length;
  if (sections !== 1) { console.log('板块数不是 1：' + sections); bad += 1; }
  ['id="quiz"', 'id="read"', 'id="words"', 'id="how"'].forEach((s) => {
    if (html.includes(s)) { console.log('仍含旧板块：' + s); bad += 1; }
  });
  const rows = (html.match(/class="tx-row sent"/g) || []).length;
  if (rows !== d.lines.length) { console.log(`逐句行数 ${rows} ≠ ${d.lines.length}`); bad += 1; }
  if (!html.includes('id="anqiZh"') || !html.includes('id="anqiNotes"')) {
    console.log('缺少译文/词注开关'); bad += 1;
  }
  if (d.mode === 'dialogue') {
    if (!html.includes('spk male')) { console.log('对话缺少 male 说话人样式/标记'); bad += 1; }
    if (!html.includes('spk female')) { console.log('对话缺少 female 说话人样式/标记'); bad += 1; }
  }
}

const metaFile = path.join(WEB, 'assets', 'practice.json');
if (fs.existsSync(metaFile)) {
  const m = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
  if (m.layout !== 'notes-only') { console.log('practice.json layout 不是 notes-only'); bad += 1; }
  if (m.stats && m.stats.questions !== 0) { console.log('questions 统计不是 0'); bad += 1; }
} else {
  console.log('缺少 assets/practice.json'); bad += 1;
}

console.log(`检查完成：${d.lines.length} 句 · ${d.vocab.length} 生词 · ${d.phrases.length} 短语 · 缺失/异常 ${bad}`);
process.exit(bad ? 1 : 0);
