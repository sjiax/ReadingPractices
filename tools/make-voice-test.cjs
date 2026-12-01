// 生成音色对比页：同一句古文，用所有可用的中文男/女声各读一遍
// 用法: node make-voice-test.cjs
const fs = require('fs');
const path = require('path');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

const OUT = path.join(__dirname, 'shots', 'voice-test');
const SENT = '天时不如地利，地利不如人和。';
const RATE = '-10%';

const VARI = [
  { key: 'xiaoxiao', name: '晓晓', gender: '女声', desc: 'Edge 默认中文女声，偏年轻', voice: 'zh-CN-XiaoxiaoNeural', pitch: '' },
  { key: 'xiaoxiao-low', name: '晓晓·低沉', gender: '女声', desc: '当前页面用的：降 12% 音高，听感成熟一些', voice: 'zh-CN-XiaoxiaoNeural', pitch: '-12%' },
  { key: 'xiaoxiao-lower', name: '晓晓·更低', gender: '女声', desc: '降 20% 音高，接近中年女声', voice: 'zh-CN-XiaoxiaoNeural', pitch: '-20%' },
  { key: 'xiaoyi', name: '晓伊', gender: '女声', desc: '少女音，偏轻快', voice: 'zh-CN-XiaoyiNeural', pitch: '' },
  { key: 'xiaobei', name: '小北', gender: '女声', desc: '东北口音', voice: 'zh-CN-liaoning-XiaobeiNeural', pitch: '' },
  { key: 'xiaoni', name: '小妮', gender: '女声', desc: '陕西口音', voice: 'zh-CN-shaanxi-XiaoniNeural', pitch: '' },
  { key: 'yunjian', name: '云健', gender: '男声', desc: '浑厚有力，适合诵读', voice: 'zh-CN-YunjianNeural', pitch: '' },
  { key: 'yunxi', name: '云希', gender: '男声', desc: '年轻男声，偏讲解', voice: 'zh-CN-YunxiNeural', pitch: '' },
  { key: 'yunxia', name: '云夏', gender: '男声', desc: '少年音', voice: 'zh-CN-YunxiaNeural', pitch: '' },
  { key: 'yunyang', name: '云扬', gender: '男声', desc: '新闻播报腔，字正腔圆', voice: 'zh-CN-YunyangNeural', pitch: '' }
];

const FMT = OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function speak(text, file, voice, pitch) {
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 30000, synthesisTimeoutMs: 90000 });
  await tts.setMetadata(voice, FMT);
  const opts = pitch ? { rate: RATE, pitch } : { rate: RATE };
  const { audioStream } = await tts.toStream(text, opts);
  const ws = fs.createWriteStream(file);
  audioStream.pipe(ws);
  await new Promise((res, rej) => {
    audioStream.on('error', rej);
    ws.on('error', rej);
    ws.on('close', res);
  });
  try { tts.close(); } catch (e) { /* ignore */ }
  if (fs.statSync(file).size < 2000) throw new Error('too small');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const v of VARI) {
    const file = path.join(OUT, v.key + '.mp3');
    if (fs.existsSync(file) && fs.statSync(file).size > 2000) { console.log('skip', v.key); continue; }
    for (let i = 1; i <= 6; i++) {
      try { await speak(SENT, file, v.voice, v.pitch); console.log('ok', v.key); break; }
      catch (e) { if (i === 6) console.log('FAIL', v.key, e.message); await sleep(300); }
    }
  }

  const rows = VARI.map((v) => `
    <div class="row">
      <div class="who">
        <b>${v.name}</b><span class="tag">${v.gender}</span>
        <i>${v.desc}</i>
      </div>
      <audio controls preload="none" src="${v.key}.mp3"></audio>
    </div>`).join('');

  const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>古文音色对比 · ${SENT}</title>
<style>
  body { margin: 0 auto; max-width: 860px; padding: 36px 22px 60px; background: #fff; color: #10151b;
         font-family: "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; }
  h1 { font-size: 24px; margin: 0 0 6px; }
  .sub { color: #5b6673; font-size: 15px; margin: 0 0 22px; }
  .sent { font-family: "Songti SC", SimSun, serif; font-weight: 800; font-size: 26px; margin: 0 0 26px; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 18px;
         padding: 12px 0; border-top: 1px solid #e6ebf1; }
  .who { flex: 1 1 260px; display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
  .who b { font-size: 17px; }
  .who i { color: #5b6673; font-size: 13.5px; font-style: normal; flex-basis: 100%; }
  .tag { font-size: 12px; padding: 1px 8px; border-radius: 999px; background: #eef4fa; color: #123c60; }
  audio { width: 300px; max-width: 100%; }
  .note { margin-top: 26px; padding: 12px 14px; background: #f6f9fc; border-radius: 10px; color: #4f5b68; font-size: 14px; line-height: 1.7; }
</style></head>
<body>
  <h1>古文音色对比</h1>
  <p class="sub">同一句、同一语速（-10%），只换音色。页面当前用的是「晓晓·低沉」。</p>
  <p class="sent">${SENT}</p>
  ${rows}
  <div class="note">
    晓晓、晓伊、小北、小妮是女声；云健、云希、云夏、云扬是男声。Edge 没有原生的“中年女声”，
    「晓晓·低沉」「晓晓·更低」是靠降音高（pitch -12% / -20%）模拟的，字正腔圆但略有一点电子味。
  </div>
</body></html>`;
  fs.writeFileSync(path.join(OUT, 'index.html'), html, 'utf8');
  console.log('OK', path.join(OUT, 'index.html'));
})();
