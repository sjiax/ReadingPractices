// 自动微调行间注的 nudge：量到重叠就把左右两条各推开一点，反复几轮
// 用法: node auto-nudge.cjs [轮数]
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROUNDS = Number(process.argv[2] || 4);
const ROOT = path.resolve(__dirname, '..');
const PIECES = ['01','02','03','04','05','06','07','08','09','10','11','12','13','14','15','16','17','18','19','20','21','22','23'];
const WIDTHS = [820, 1280];

const probe = `
<script>
(function () {
  function go() {
    setTimeout(function () {
      var gls = [].slice.call(document.querySelectorAll('.gl'));
      var res = [];
      for (var i = 0; i < gls.length; i++) {
        var a = gls[i].getBoundingClientRect();
        for (var j = i + 1; j < gls.length; j++) {
          var b = gls[j].getBoundingClientRect();
          var ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          var oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ox > 0 && oy > 0) res.push([i, j, Math.round(ox)]);
        }
      }
      document.title = 'M ' + JSON.stringify(res);
    }, 500);
  }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
</script>`;

function buildPage(no) {
  execFileSync('node', [path.join(__dirname, 'build-guwen.cjs'),
    path.join(__dirname, 'data', `guwen${no}.cjs`), path.join(ROOT, `guwen${no}`)], { stdio: 'ignore' });
}

function measure(no, width) {
  const dir = path.join(ROOT, `guwen${no}`);
  const src = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const tmp = path.join(dir, '_auto.html');
  fs.writeFileSync(tmp, src.replace('</body>', probe + '</body>'), 'utf8');
  const url = 'file:///' + tmp.replace(/\\/g, '/').replace(/^([A-Za-z]):/, '$1:');
  const dom = execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--no-sandbox',
    '--user-data-dir=' + path.join(os.tmpdir(), `chr_auto_${no}_${width}`),
    '--window-size=' + width + ',1180', '--virtual-time-budget=3000', '--dump-dom', url
  ], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  fs.unlinkSync(tmp);
  const m = dom.match(/M (\[.*?\])<\/title>/);
  return m ? JSON.parse(m[1]) : null;
}

function load(no) { return require(path.join(__dirname, 'data', `guwen${no}.cjs`)); }
function save(no, d) {
  const header = `// 古诗文朗读 · 第 ${no} 篇（统编版八年级上册 第六单元）\n` +
    '// 音色：晓晓（zh-CN-XiaoxiaoNeural）低沉化（pitch -12%）；古今异义只读古义，通假/活用带类型。\n';
  fs.writeFileSync(path.join(__dirname, 'data', `guwen${no}.cjs`), header + 'module.exports = ' + JSON.stringify(d, null, 2) + ';\n', 'utf8');
}

for (let round = 1; round <= ROUNDS; round++) {
  let total = 0;
  for (const no of PIECES) {
    buildPage(no);
    const merged = new Map();
    for (const w of WIDTHS) {
      (measure(no, w) || []).forEach(([i, j, ox]) => {
        const k = i + '-' + j;
        merged.set(k, Math.max(merged.get(k) || 0, ox));
      });
    }
    const ov = Array.from(merged.entries()).map(([k, ox]) => {
      const [i, j] = k.split('-').map(Number);
      return [i, j, ox];
    });
    total += ov.length;
    if (!ov.length) continue;
    const d = load(no);
    ov.forEach(([i, j, ox]) => {
      const a = d.notes[i], b = d.notes[j];
      if (!a || !b || a.at !== b.at) return;
      const push = Math.ceil(ox / 2) + 3;
      a.nudge = Math.max(-70, Math.min(70, (a.nudge || 0) - push));
      b.nudge = Math.max(-70, Math.min(70, (b.nudge || 0) + push));
    });
    save(no, d);
    console.log(`round ${round} guwen${no} 重叠 ${ov.length} 条，已调整`);
  }
  if (!total) { console.log(`round ${round} 全部无重叠`); break; }
}
for (const no of PIECES) buildPage(no);
