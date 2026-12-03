// 数据自检：段落/逐句还原、短语 m 定位、生词 forms 是否真在原文出现、题目 evidence 是否是原句
const path = require('path');
const fs = require('fs');
const dataPath = path.resolve(process.argv[2]);
delete require.cache[dataPath];
const d = require(dataPath);
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const problems = [];

// 1. 段落与逐句
d.paragraphs.forEach((p, i) => {
  const joined = norm(d.lines.filter((l) => l.p === i + 1).map((l) => l.en).join(' '));
  if (joined !== norm(p)) {
    let k = 0;
    while (k < joined.length && joined[k] === norm(p)[k]) k += 1;
    problems.push(`段落 ${i + 1} 拼接不一致，第 ${k} 字符附近：\n  段落: ${norm(p).slice(Math.max(0, k - 40), k + 60)}\n  逐句: ${joined.slice(Math.max(0, k - 40), k + 60)}`);
  }
});
const pIdx = [...new Set(d.lines.map((l) => l.p))];
if (pIdx.length !== d.paragraphs.length) problems.push(`段落编号不连续：${pIdx.join(',')}`);

// 2. 短语 m 必须在 at 句子里
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
d.phrases.forEach((p, i) => {
  if (typeof p.at !== 'number' || p.at < 0 || p.at >= d.lines.length) {
    problems.push(`短语 #${i} ${p.p} 的 at 越界：${p.at}`);
    return;
  }
  const line = d.lines[p.at].en;
  const needle = p.m || p.p;
  if (!new RegExp('\\b' + escRe(needle) + '\\b', 'i').test(line)) {
    problems.push(`短语 #${i} ${p.p} 的 m“${needle}”在第 ${p.at + 1} 句里找不到：${line}`);
  }
  if (!p.zh) problems.push(`短语 #${i} ${p.p} 缺 zh`);
});

// 3. 生词 forms 是否真的出现（统计没找到的）
// 五选五 / 七选五的句子都印在选项里，这些词也应该算“出现过”
const fullText = d.paragraphs.join(' ');
const optionText = (d.questions || []).map((q) => (q.options || []).map((o) => o.t).join(' ')).join(' ');
const vocabText = fullText + ' ' + optionText;
d.vocab.forEach((v, i) => {
  const forms = (d.forms && d.forms[v.w]) || [v.w];
  const hit = forms.some((f) => new RegExp('\\b' + escRe(f) + '\\b', 'i').test(vocabText));
  if (!hit) problems.push(`生词 #${i} ${v.w} 的 forms ${JSON.stringify(forms)} 在原文里都没出现`);
  if (!v.ipa || !v.pos || !v.zh) problems.push(`生词 ${v.w} 缺 ipa/pos/zh`);
  if (!v.form || !v.form.length) problems.push(`生词 ${v.w} 缺 form 拆解`);
  if (!v.note) problems.push(`生词 ${v.w} 缺 note`);
  if (!v.ex || !v.exZh) problems.push(`生词 ${v.w} 缺例句`);
  if (v.form && v.form.some((f) => !Array.isArray(f) || f.length !== 2)) problems.push(`生词 ${v.w} 的 form 结构不对`);
});

// 4. 顺序：生词在原文中首次出现的位置应递增
// 位置要和 build-html 的标注算法一致：长词优先、被吃掉的位置不再算（single 不能算进 single-grade）
const surfaces = [];
d.vocab.forEach((v, i) => ((d.forms && d.forms[v.w]) || [v.w]).forEach((f) => surfaces.push({ surface: f, i })));
surfaces.sort((a, b) => b.surface.length - a.surface.length);
const posOfVocab = new Array(d.vocab.length).fill(Infinity);
{
  let out = fullText;
  surfaces.forEach((s) => {
    const re = new RegExp('\\b' + escRe(s.surface) + '\\b', 'gi');
    let m;
    while ((m = re.exec(out))) {
      posOfVocab[s.i] = Math.min(posOfVocab[s.i], m.index);
      out = out.slice(0, m.index) + '\uE000'.repeat(m[0].length) + out.slice(m.index + m[0].length);
      re.lastIndex = 0;
      // 用等长替换占位，继续找下一个（占位里不含字母，不会误匹配）
    }
  });
}
const firstPos = (v) => posOfVocab[d.vocab.indexOf(v)];
let last = -1;
d.vocab.forEach((v) => {
  const pos = firstPos(v);
  if (pos < last) problems.push(`生词顺序：${v.w}（位置 ${pos}）排在前一个（${last}）之后，但出现更早`);
  last = Math.max(last, pos);
});

// 5. 题目（四选一；五选五 / 七选五也走这里，选项按 A、B、C… 顺序排）
const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
d.questions.forEach((q, i) => {
  if (!q.qZh) problems.push(`题目 ${i + 1} 缺 qZh`);
  if (q.options.length < 4 || q.options.length > 7) problems.push(`题目 ${i + 1} 选项数 ${q.options.length} 不是 4–7`);
  q.options.forEach((o, j) => {
    if (o.k !== letters[j]) problems.push(`题目 ${i + 1} 选项字母顺序错：${o.k}`);
    if (!o.tZh) problems.push(`题目 ${i + 1} 选项 ${o.k} 缺中文`);
  });
  if (!letters.slice(0, q.options.length).includes(q.answer)) problems.push(`题目 ${i + 1} answer 非法：${q.answer}`);
  if (!q.evidence) problems.push(`题目 ${i + 1} 缺 evidence`);
  if (q.evidence) {
    q.evidence.split(' / ').forEach((e) => {
      if (norm(fullText).indexOf(norm(e)) < 0) problems.push(`题目 ${i + 1} 的 evidence 不是原句：${e}`);
    });
  }
  if (!q.evidenceZh) problems.push(`题目 ${i + 1} 缺 evidenceZh`);
});

// 6. 行内注重叠粗估：同一句里短语之间不能互相包含（会丢注）
d.phrases.forEach((p, i) => {
  d.phrases.forEach((q, j) => {
    if (i >= j || p.at !== q.at) return;
    const line = d.lines[p.at].en;
    const a = line.toLowerCase().indexOf((p.m || p.p).toLowerCase());
    const b = line.toLowerCase().indexOf((q.m || q.p).toLowerCase());
    if (a < 0 || b < 0) return;
    const a2 = a + (p.m || p.p).length;
    const b2 = b + (q.m || q.p).length;
    if (a === b && a2 === b2) problems.push(`短语：“${p.p}”与“${q.p}”在第 ${p.at + 1} 句完全重合`);
    else if (a < b2 && b < a2) problems.push(`短语：“${p.p}”与“${q.p}”在第 ${p.at + 1} 句交叉重叠`);
  });
});

const stars = d.vocab.filter((v) => v.core).length;
console.log(`句数 ${d.lines.length} · 段数 ${d.paragraphs.length} · 生词 ${d.vocab.length}（★${stars}）· 短语 ${d.phrases.length} · 题 ${d.questions.length}`);
console.log(`字数 ${norm(fullText).split(' ').length}`);
if (problems.length) {
  console.log('问题 ' + problems.length + ' 处：');
  problems.forEach((p) => console.log(' - ' + p));
  process.exitCode = 1;
} else {
  console.log('自检通过：0 个问题');
}
