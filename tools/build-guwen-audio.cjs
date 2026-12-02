// 生成古文朗读音频（晓晓，中文）
// 用法: node build-guwen-audio.cjs <data.cjs> <webDir>
//
// 输出：<webDir>/assets/audio/<key>/
//   title.mp3        篇名 + 作者
//   full.mp3         全文原文连读
//   single.mp3       整篇连续版：标题 →（每句原句 → 该句词条 → 译文），一次合成，供目录下载/循环播放
//   s/NN.mp3         每句原文
//   z/NN.mp3         每句译文
//   c/NN-K.mp3       每句的第 K 条词条解析
//
// 每请求新建实例 + 失败重试 + 已存在跳过（和 build-audio-assets.cjs 同一套做法）。
const path = require('path');
const fs = require('fs');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

const dataPath = process.argv[2];
const webDir = process.argv[3];
if (!dataPath || !webDir) {
  console.error('usage: node build-guwen-audio.cjs <data.cjs> <webDir>');
  process.exit(1);
}
const d = require(path.resolve(dataPath));
const set = (d.audios && d.audios[0]) || {};
const VOICE = set.voice || 'zh-CN-XiaoxiaoNeural';
const RATE = set.rate || '-10%';
const PITCH = set.pitch || '';
const SET = set.key || 'xiaoxiao';

const A = path.join(webDir, 'assets', 'audio', SET);
const S = path.join(A, 's');
const Z = path.join(A, 'z');
const C = path.join(A, 'c');
[S, Z, C].forEach((p) => fs.mkdirSync(p, { recursive: true }));

const FMT = OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3;
const pad2 = (n) => String(n).padStart(2, '0');
const clean = (s) => String(s).replace(/[“”‘’"]/g, '').replace(/[ \t]+/g, ' ').trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function synthOnce(text, file, rate) {
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 30000, synthesisTimeoutMs: 90000 });
  await tts.setMetadata(VOICE, FMT);
  const { audioStream } = await tts.toStream(text, PITCH ? { rate, pitch: PITCH } : { rate });
  const ws = fs.createWriteStream(file);
  audioStream.pipe(ws);
  await new Promise((res, rej) => {
    audioStream.on('error', rej);
    ws.on('error', rej);
    ws.on('close', res);
  });
  try { tts.close(); } catch (e) { /* ignore */ }
  const size = fs.statSync(file).size;
  if (size < 2000) throw new Error('audio too small: ' + size);
  return size;
}

async function synth(text, file, rate) {
  if (fs.existsSync(file) && fs.statSync(file).size > 2000) return 0;
  let lastErr;
  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      return await synthOnce(clean(text), file, rate);
    } catch (e) {
      lastErr = e;
      try { fs.unlinkSync(file); } catch (e2) { /* ignore */ }
      await sleep(250 * attempt);
    }
  }
  throw lastErr;
}

(async () => {
  let bytes = 0;
  const fails = [];

  const titleText = `${d.title}。${d.dynasty}，${d.author}。`;
  try { bytes += await synth(titleText, path.join(A, 'title.mp3'), RATE); } catch (e) { fails.push('title ' + e.message); }
  const fullText = [titleText].concat(d.lines.map((l) => l.say || l.text)).join('\n');
  try { bytes += await synth(fullText, path.join(A, 'full.mp3'), RATE); } catch (e) { fails.push('full ' + e.message); }

  // 整篇连续版：把「标题 → 原句 → 词条 → 译文」拼成一整段文本，一次合成（不是拼接已有 mp3）
  const singleParts = [titleText];
  d.lines.forEach((l, i) => {
    singleParts.push(l.say || l.text);
    d.notes.filter((x) => x.at === i).forEach((x) => singleParts.push(x.say || x.read));
    if (l.zh) singleParts.push(l.zh);
  });
  let singleKB = 0;
  try {
    const sz = await synth(singleParts.join(''), path.join(A, 'single.mp3'), RATE);
    bytes += sz;
    singleKB = Math.round(sz / 1024);
  } catch (e) { fails.push('single ' + e.message); }
  process.stdout.write('title/full ' + (singleKB ? `single(${singleKB}KB) ` : 'single '));

  let sd = 0;
  for (let i = 0; i < d.lines.length; i++) {
    const n = pad2(i + 1);
    try {
      bytes += await synth(d.lines[i].say || d.lines[i].text, path.join(S, `${n}.mp3`), RATE);
      sd++;
      process.stdout.write(`s${n} `);
    } catch (e) {
      fails.push(`s${n} ${e.message}`);
      console.log(`\nFAIL s${n}: ${e.message}`);
    }
  }

  let zd = 0;
  for (let i = 0; i < d.lines.length; i++) {
    const n = pad2(i + 1);
    try {
      bytes += await synth(d.lines[i].zh, path.join(Z, `${n}.mp3`), RATE);
      zd++;
      process.stdout.write(`z${n} `);
    } catch (e) {
      fails.push(`z${n} ${e.message}`);
      console.log(`\nFAIL z${n}: ${e.message}`);
    }
  }

  let cd = 0;
  for (let i = 0; i < d.lines.length; i++) {
    const ns = d.notes.filter((x) => x.at === i);
    for (let k = 0; k < ns.length; k++) {
      const n = `${pad2(i + 1)}-${k + 1}`;
      try {
        bytes += await synth(ns[k].say || ns[k].read, path.join(C, `${n}.mp3`), RATE);
        cd++;
        process.stdout.write(`c${n} `);
      } catch (e) {
        fails.push(`c${n} ${e.message}`);
        console.log(`\nFAIL c${n}: ${e.message}`);
      }
    }
  }

  console.log(`\n${set.label || SET}  句 ${sd}/${d.lines.length} · 译文 ${zd}/${d.lines.length} · 词条 ${cd}/${d.notes.length} · 新增 ${(bytes / 1024).toFixed(0)} KB`);
  if (fails.length) {
    console.log('失败：\n' + fails.join('\n'));
    process.exit(2);
  }
  process.exit(0);
})().catch((e) => {
  console.error('FAIL', e && e.message ? e.message : e);
  process.exit(1);
});
