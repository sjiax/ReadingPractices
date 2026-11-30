// 生成整篇朗读与生词连读音频（Edge 神经语音，需联网）
// 输出：<audioDir>/title.mp3、<audioDir>/full.mp3、<audioDir>/words.mp3
// 用法: node build-tts.cjs <data.cjs> <audioDir> [voice] [rate] [wordVoice]
const path = require('path');
const fs = require('fs');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

const dataPath = process.argv[2];
const outDir = process.argv[3];
const VOICE = process.argv[4] || 'en-US-AndrewNeural';
const RATE = process.argv[5] || '-6%';
// 全篇统一男声 en-US-AndrewNeural（2026-11 用户试听后定稿：句子、短语、单词不再分音色）。
// 想换人声/口音时，把同一个音色名作为第 4 和第 6 个参数一起传进来即可。
const WORD_VOICE = process.argv[6] || 'en-US-AndrewNeural';
if (!dataPath || !outDir) {
  console.error('usage: node build-tts.cjs <data.cjs> <audioDir> [voice] [rate] [wordVoice]');
  process.exit(1);
}
const d = require(path.resolve(dataPath));
fs.mkdirSync(outDir, { recursive: true });

const FMT = OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3;

function clean(s) {
  return String(s)
    .replace(/[\u201c\u201d"]/g, '')
    .replace(/[\u2014\u2013]/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function speak(text, file, rate, voice) {
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 20000, synthesisTimeoutMs: 120000 });
  await tts.setMetadata(voice || VOICE, FMT);
  const { audioStream } = await tts.toStream(text, { rate });
  const ws = fs.createWriteStream(file);
  audioStream.pipe(ws);
  await new Promise((res, rej) => {
    audioStream.on('error', rej);
    ws.on('error', rej);
    ws.on('close', res);
  });
  try { tts.close(); } catch (e) { /* ignore */ }
  return fs.statSync(file).size;
}

// 粗算时长：固定 24kHz / 48kbps 单声道 MP3，1 秒 = 6000 字节
// （别按帧长度算：这个格式每帧 144 字节 / 24ms，按 288 字节算会只剩一半）
function duration(file) {
  return ((fs.statSync(file).size * 8) / 48000).toFixed(1);
}

(async () => {
  const full = clean([d.titleEn + '.', ...d.paragraphs].join('\n\n'));
  const words = d.vocab.map((v) => {
    const w = clean(v.w).replace(/-/g, ' ');
    return `${w}, ${w}`;
  }).join('. ') + '.';

  const jobs = [
    { file: path.join(outDir, 'full.mp3'), text: full, rate: RATE },
    { file: path.join(outDir, 'title.mp3'), text: clean(d.titleEn + '.'), rate: RATE },
    { file: path.join(outDir, 'words.mp3'), text: words, rate: '-8%', voice: WORD_VOICE }
  ];

  for (const j of jobs) {
    const size = await speak(j.text, j.file, j.rate, j.voice);
    console.log(`OK ${path.basename(j.file)} ${size} bytes ~${duration(j.file)}s [${j.voice || VOICE} ${j.rate}]`);
  }
  // 同上：确保进程退出，别让残留 socket 把外层脚本卡住
  process.exit(0);
})().catch((e) => {
  console.error('FAIL', e && e.message ? e.message : e);
  process.exit(1);
});
