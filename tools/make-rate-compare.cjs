// 语速对比样音：取某篇第 N 段，按多档 rate 用 Ava 合成，输出 mp3 + 对比页
// 用法: node make-rate-compare.cjs <data.cjs> <段落序号 1基> <输出目录> [rate ...]
const fs = require('fs');
const path = require('path');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');

const dataPath = path.resolve(process.argv[2]);
const paraNo = Number(process.argv[3] || 1);
const outDir = path.resolve(process.argv[4]);
const rates = process.argv.slice(5).length ? process.argv.slice(5) : ['-6%', '-10%', '-14%', '-18%', '-22%'];
const d = require(dataPath);
fs.mkdirSync(outDir, { recursive: true });

const FMT = OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3;
const VOICE = 'en-US-AvaMultilingualNeural';
// 和 build-tts.cjs 的 clean() 保持一致，保证和线上音色处理相同
const clean = (s) => String(s).replace(/[\u201c\u201d"]/g, '').replace(/[\u2014\u2013]/g, ', ').replace(/\s+/g, ' ').trim();
const text = clean(d.paragraphs[paraNo - 1]);
const dur = (f) => (fs.statSync(f).size * 8) / 48000;

async function speak(txt, file, rate) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const t = new MsEdgeTTS({ connectionTimeoutMs: 20000, synthesisTimeoutMs: 120000 });
      await t.setMetadata(VOICE, FMT);
      const { audioStream } = await t.toStream(txt, { rate });
      const ws = fs.createWriteStream(file);
      audioStream.pipe(ws);
      await new Promise((res, rej) => { audioStream.on('error', rej); ws.on('error', rej); ws.on('close', res); });
      try { t.close(); } catch (e) { /* ignore */ }
      const size = fs.statSync(file).size;
      if (size < 3000) throw new Error('文件过小 ' + size);
      return size;
    } catch (e) {
      if (attempt === 4) throw e;
      await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
}

(async () => {
  console.log(`第 ${paraNo} 段 · ${text.split(/\s+/).length} 词 · 音色 Ava`);
  const rows = [];
  for (const rate of rates) {
    const file = path.join(outDir, `p${paraNo}-rate${String(rate).replace('%', '')}.mp3`);
    const size = await speak(text, file, rate);
    rows.push({ rate, file, size, secs: Math.round(dur(file) * 10) / 10 });
    console.log(`  ${rate.padStart(5)} -> ${path.basename(file)} ${size} bytes ~${Math.round(dur(file) * 10) / 10}s`);
  }
  // 对比页
  const cards = rows.map((r) => `
    <div class="row${r.rate === '-6%' ? ' now' : ''}">
      <div class="lbl">${r.rate}${r.rate === '-6%' ? '<small>（当前线上）</small>' : ''}</div>
      <audio controls preload="metadata" src="./${path.basename(r.file)}"></audio>
      <div class="meta">${r.secs} 秒</div>
    </div>`).join('');
  const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>语速对比 · ${d.titleEn} 第 ${paraNo} 段</title>
<style>
  body{margin:0;padding:28px 20px 60px;background:#fff;color:#10151b;
       font-family:"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif}
  .wrap{max-width:760px;margin:0 auto}
  h1{font-size:20px;margin:0 0 6px}
  p.sub{margin:0 0 18px;color:#4f5b68;font-size:14px;line-height:1.7}
  .en{font-family:Georgia,serif;font-size:16px;line-height:1.75;background:#f6f8fa;
      border-left:3px solid #123c60;padding:12px 14px;border-radius:8px;margin:0 0 22px}
  .row{display:flex;align-items:center;gap:14px;padding:12px 4px;border-top:1px solid #e6eaee}
  .row.now{background:#fffdf3}
  .lbl{width:132px;font-weight:600;font-size:16px;color:#123c60;flex:none}
  .lbl small{display:block;font-weight:400;font-size:12px;color:#9c6a10}
  audio{flex:1;min-width:0;height:38px}
  .meta{width:64px;text-align:right;color:#4f5b68;font-size:13px;flex:none}
</style></head><body><div class="wrap">
<h1>语速对比 · ${d.titleEn}</h1>
<p class="sub">第 ${paraNo} 段 · 音色 Ava Multilingual · 数值表示比正常语速慢多少。当前线上用的是 -6%（黄色这一行）。</p>
<div class="en">${d.paragraphs[paraNo - 1].replace(/&/g, '&amp;').replace(/</g, '&lt;')}</div>
${cards}
</div></body></html>`;
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
  console.log('对比页 ' + path.join(outDir, 'index.html'));
})();
