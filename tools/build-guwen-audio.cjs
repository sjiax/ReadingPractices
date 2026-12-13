// 生成古文朗读音频（原文：男声 云健；词条解析与译文：女声 晓晓）
// 用法: node build-guwen-audio.cjs <data.cjs> <webDir>
//
// 输出：<webDir>/assets/audio/<set.key>/      原文这一套
//   title.mp3        篇名 + 作者
//   full.mp3         全文原文连读
//   single.mp3       整篇连续版：标题 →（每句原句 → 该句词条 → 译文），由各小段 mp3 顺序拼接（男声 + 女声混排）
//   s/NN.mp3         每句原文
//       <webDir>/assets/audio/<set.explain.key>/   讲解这一套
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
const expl = set.explain || {};

// 原文音色（男声 云健）
const VOICE = set.voice || 'zh-CN-YunjianNeural';
const RATE = set.rate || '0%';
const PITCH = set.pitch || '';
const SET = set.key || 'yunjian';

// 讲解音色（女声 晓晓）：词条解析 + 译文
const VOICE2 = expl.voice || 'zh-CN-XiaoxiaoNeural';
const RATE2 = expl.rate || RATE;
const PITCH2 = expl.pitch || PITCH;
const SET2 = expl.key || 'xiaoxiao';

const A = path.join(webDir, 'assets', 'audio', SET);
const E = path.join(webDir, 'assets', 'audio', SET2);
const S = path.join(A, 's');
const Z = path.join(E, 'z');
const C = path.join(E, 'c');
[S, Z, C].forEach((p) => fs.mkdirSync(p, { recursive: true }));

const FMT = OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3;
const pad2 = (n) => String(n).padStart(2, '0');
const clean = (s) => String(s).replace(/[“”‘’"]/g, '').replace(/[ \t]+/g, ' ').trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function synthOnce(text, file, rate, pitch, voice) {
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 30000, synthesisTimeoutMs: 90000 });
  await tts.setMetadata(voice, FMT);
  const { audioStream } = await tts.toStream(text, pitch ? { rate, pitch } : { rate });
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

async function synth(text, file, rate, pitch, voice) {
  if (fs.existsSync(file) && fs.statSync(file).size > 2000) return 0;
  let lastErr;
  for (let attempt = 1; attempt <= 10; attempt++) {
    try {
      return await synthOnce(clean(text), file, rate, pitch, voice);
    } catch (e) {
      lastErr = e;
      try { fs.unlinkSync(file); } catch (e2) { /* ignore */ }
      await sleep(250 * attempt);
    }
  }
  throw lastErr;
}

// 整篇连续版：把已经生成好的小段 mp3 顺序拼成一个文件（同一格式的 MP3 帧直接相接即可）
// 顺序 = 标题 →（每句原句 → 该句词条逐个 → 译文）；和 build-guwen.cjs 写进 practice.json 的 clips 完全一致
function concatSingle(files, file) {
  const bufs = [];
  for (const f of files) {
    if (!fs.existsSync(f) || fs.statSync(f).size < 2000) throw new Error('缺小段，无法拼整篇：' + path.basename(f));
    bufs.push(fs.readFileSync(f));
  }
  const buf = Buffer.concat(bufs);
  if (buf.length < 2000) throw new Error('single too small: ' + buf.length);
  fs.writeFileSync(file, buf);
  return buf.length;
}

(async () => {
  let bytes = 0;
  const fails = [];

  const titleText = `${d.title}。${d.dynasty}，${d.author}。`;
  try { bytes += await synth(titleText, path.join(A, 'title.mp3'), RATE, PITCH, VOICE); } catch (e) { fails.push('title ' + e.message); }
  const fullText = [titleText].concat(d.lines.map((l) => l.say || l.text)).join('\n');
  try { bytes += await synth(fullText, path.join(A, 'full.mp3'), RATE, PITCH, VOICE); } catch (e) { fails.push('full ' + e.message); }
  process.stdout.write('title/full ');

  let sd = 0;
  for (let i = 0; i < d.lines.length; i++) {
    const n = pad2(i + 1);
    try {
      bytes += await synth(d.lines[i].say || d.lines[i].text, path.join(S, `${n}.mp3`), RATE, PITCH, VOICE);
      sd++;
      process.stdout.write(`s${n} `);
    } catch (e) {
      fails.push(`s${n} ${e.message}`);
      console.log(`\nFAIL s${n}: ${e.message}`);
    }
  }

  // 讲解音色：译文 + 词条
  let zd = 0;
  for (let i = 0; i < d.lines.length; i++) {
    const n = pad2(i + 1);
    try {
      bytes += await synth(d.lines[i].zh, path.join(Z, `${n}.mp3`), RATE2, PITCH2, VOICE2);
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
        bytes += await synth(ns[k].say || ns[k].read, path.join(C, `${n}.mp3`), RATE2, PITCH2, VOICE2);
        cd++;
        process.stdout.write(`c${n} `);
      } catch (e) {
        fails.push(`c${n} ${e.message}`);
        console.log(`\nFAIL c${n}: ${e.message}`);
      }
    }
  }

  // 整篇连续版（目录页「⬇ 音频」/循环播放）：顺序拼接，男声原文 + 女声讲解
  let singleKB = 0;
  try {
    const files = [path.join(A, 'title.mp3')];
    d.lines.forEach((l, i) => {
      files.push(path.join(S, `${pad2(i + 1)}.mp3`));
      d.notes.filter((x) => x.at === i).forEach((x, k) => files.push(path.join(C, `${pad2(i + 1)}-${k + 1}.mp3`)));
      files.push(path.join(Z, `${pad2(i + 1)}.mp3`));
    });
    singleKB = Math.round(concatSingle(files, path.join(A, 'single.mp3')) / 1024);
  } catch (e) {
    fails.push('single ' + e.message);
  }

  console.log(`\n原文 ${set.label || SET} / 讲解 ${expl.label || SET2}  句 ${sd}/${d.lines.length} · 译文 ${zd}/${d.lines.length} · 词条 ${cd}/${d.notes.length} · single(${singleKB}KB) · 新增 ${(bytes / 1024).toFixed(0)} KB`);
  if (fails.length) {
    console.log('失败：\n' + fails.join('\n'));
    process.exit(2);
  }
  process.exit(0);
})().catch((e) => {
  console.error('FAIL', e && e.message ? e.message : e);
  process.exit(1);
});
