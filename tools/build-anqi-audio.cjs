// 安琪专用 · 逐句 / 逐词 / 逐短语音频（支持对话男女双声，默认 -6%）
// 用法: node build-anqi-audio.cjs <data.cjs> <webDir> [--force]
// 输出: <webDir>/assets/audio/{title,full}.mp3 + s/ + w/ + p/ + manifest.json
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

const dataPath = process.argv[2];
const webDir = process.argv[3];
const FORCE = process.argv.includes('--force');
if (!dataPath || !webDir) {
  console.error('usage: node build-anqi-audio.cjs <data.cjs> <webDir> [--force]');
  process.exit(1);
}
const d = require(path.resolve(dataPath));
const WEB = path.resolve(webDir);
const A = path.join(WEB, 'assets', 'audio');
const S = path.join(A, 's');
const W = path.join(A, 'w');
const P = path.join(A, 'p');
[S, W, P].forEach((p) => fs.mkdirSync(p, { recursive: true }));

const FMT = OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3;
const RATE_SENT = (d.rate && d.rate.sent) || '-6%';
const RATE_WORD = (d.rate && d.rate.word) || RATE_SENT;
const RATE_PHRASE = (d.rate && d.rate.phrase) || RATE_SENT;
const VOICE_F = (d.voices && d.voices.female && d.voices.female.tts) || 'en-US-AvaMultilingualNeural';
const VOICE_M = (d.voices && d.voices.male && d.voices.male.tts) || 'en-US-AndrewMultilingualNeural';
const pad2 = (n) => String(n).padStart(2, '0');
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (s) => crypto.createHash('sha1').update(String(s)).digest('hex');

function clean(s) {
  return String(s)
    .replace(/[\u201c\u201d"]/g, '')
    .replace(/[\u2014\u2013]/g, ', ')
    .replace(/\bDr\.?\b/g, 'Doctor')
    .replace(/\bAI\b/g, 'A I')
    .replace(/\s+/g, ' ')
    .trim();
}

function phraseSpeech(p) {
  return clean(p)
    .replace(/\u2026/g, ' ')
    .replace(/\bsb\b/gi, 'somebody')
    .replace(/\bsth\b/gi, 'something')
    .replace(/\badj\.?/gi, 'adjective')
    .replace(/\bn\./g, 'noun')
    .replace(/\+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function voiceFor(line) {
  return line.voice === 'male' ? VOICE_M : VOICE_F;
}

async function synthOnce(text, file, voice, rate) {
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 30000, synthesisTimeoutMs: 90000 });
  await tts.setMetadata(voice, FMT);
  const { audioStream } = await tts.toStream(text, { rate });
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

async function synth(job) {
  const file = path.join(A, job.rel);
  if (!FORCE && fs.existsSync(file) && fs.statSync(file).size > 2000) {
    const old = manifest[job.rel];
    if (old && old.hash === job.hash) return 'skip';
  }
  let lastErr;
  for (let attempt = 1; attempt <= 8; attempt++) {
    try {
      await synthOnce(job.text, file, job.voice, job.rate);
      return 'ok';
    } catch (e) {
      lastErr = e;
      try { fs.unlinkSync(file); } catch (e2) { /* ignore */ }
      await sleep(350 * attempt);
    }
  }
  throw lastErr;
}

// ---------- 任务清单 ----------
const jobs = [];
jobs.push({
  rel: 'title.mp3',
  text: clean(d.titleEn),
  voice: VOICE_F,
  rate: RATE_SENT,
  hash: hash(clean(d.titleEn) + '|' + VOICE_F + '|' + RATE_SENT)
});
d.lines.forEach((line, i) => {
  const rel = `s/${pad2(i + 1)}.mp3`;
  const text = clean(line.en);
  jobs.push({ rel, text, voice: voiceFor(line), rate: RATE_SENT, hash: hash(text + '|' + voiceFor(line) + '|' + RATE_SENT) });
});
d.vocab.forEach((v, i) => {
  const rel = `w/${pad2(i + 1)}-${slug(v.w)}.mp3`;
  const text = clean(v.w).replace(/-/g, ' ');
  jobs.push({ rel, text, voice: VOICE_F, rate: RATE_WORD, hash: hash(text + '|' + VOICE_F + '|' + RATE_WORD) });
});
d.phrases.forEach((p, i) => {
  const rel = `p/${pad2(i + 1)}-${slug(p.p)}.mp3`;
  const text = phraseSpeech(p.p);
  jobs.push({ rel, text, voice: VOICE_F, rate: RATE_PHRASE, hash: hash(text + '|' + VOICE_F + '|' + RATE_PHRASE) });
});

const manifestFile = path.join(A, 'manifest.json');
let manifest = {};
try { manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8')); } catch (e) { manifest = {}; }

(async () => {
  let ok = 0, skip = 0, fail = 0;
  for (const job of jobs) {
    try {
      const r = await synth(job);
      if (r === 'skip') skip += 1; else ok += 1;
      manifest[job.rel] = { hash: job.hash, voice: job.voice, rate: job.rate, text: job.text };
      // 每完成一个就落盘：中途断网/关窗口后重跑能接着续，不会把已生成的又重录一遍
      fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 1), 'utf8');
      process.stdout.write(`${r === 'skip' ? '·' : '✓'} ${job.rel}  `);
    } catch (e) {
      fail += 1;
      console.log(`\nFAIL ${job.rel}: ${e.message}`);
    }
  }
  console.log(`\n音频：新生成 ${ok}，跳过 ${skip}，失败 ${fail}`);

  // 整篇 = 标题 + 全部句子（同格式 mp3 直接拼接，播放器可连续播放）
  const parts = ['title.mp3', ...d.lines.map((_, i) => `s/${pad2(i + 1)}.mp3`)];
  const missing = parts.filter((r) => !fs.existsSync(path.join(A, r)) || fs.statSync(path.join(A, r)).size < 2000);
  if (!missing.length) {
    const sig = hash(parts.map((r) => (manifest[r] && manifest[r].hash) || '').join('|'));
    const fullFile = path.join(A, 'full.mp3');
    const old = manifest['full.mp3'];
    if (FORCE || !fs.existsSync(fullFile) || !old || old.sig !== sig) {
      fs.writeFileSync(fullFile, Buffer.concat(parts.map((r) => fs.readFileSync(path.join(A, r)))));
      console.log(`OK full.mp3 ${(fs.statSync(fullFile).size / 1024).toFixed(0)} KB`);
    } else {
      console.log('· full.mp3 已是最新');
    }
    manifest['full.mp3'] = { sig, parts };
    fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 1), 'utf8');
  } else {
    console.log('full.mp3 未生成，缺：' + missing.join('、'));
  }

  if (fail) process.exit(1);
  process.exit(0);
})().catch((e) => {
  console.error('FAIL', e && e.message ? e.message : e);
  process.exit(1);
});
