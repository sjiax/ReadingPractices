// 量原文行间注：.gl / .pnh 两两是否重叠、是否压到别的行的文字
// 用法: node measure-notes.cjs <篇目目录> [视口宽] [视口高]
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const web = path.resolve(process.argv[2] || '.');
const W = Number(process.argv[3] || 1440);
const H = Number(process.argv[4] || 1200);
const PRINT = process.argv[5] === 'print';
const src = path.join(web, 'index.html');
const out = path.join(web, '_measure_notes.html');

const probe = `
<script>
(function () {
  function waitNotes() {
    return document.querySelectorAll('#text .gl, #text .pnh').length;
  }
  function run() {
    var notes = [].slice.call(document.querySelectorAll('#text .gl, #text .pnh'));
    if (!notes.length) { document.title = 'RESULT 没有找到注'; return; }
    // 先全部显示
    var cb = document.getElementById('showNotes');
    if (cb && !cb.checked) { cb.checked = true; cb.dispatchEvent(new Event('change', {bubbles:true})); }
    setTimeout(function () {
      notes = [].slice.call(document.querySelectorAll('#text .gl, #text .pnh'));
      var rects = notes.map(function (n) {
        var r = n.getBoundingClientRect();
        var owner = n.closest('.w, .ph');
        return { r: r, el: n, owner: owner, txt: (n.textContent || '').slice(0, 14) };
      });
      function ix(a, b) {
        var w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        var h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        return (w > 1.5 && h > 1.5) ? Math.round(w) + 'x' + Math.round(h) : '';
      }
      var overlaps = [];
      for (var i = 0; i < rects.length; i++) {
        for (var j = i + 1; j < rects.length; j++) {
          var k = ix(rects[i].r, rects[j].r);
          if (k) overlaps.push(rects[i].txt + ' | ' + rects[j].txt + ' @' + k);
        }
      }
      // 注压到其它文字（range rect）检查
      var textRects = [];
      var walker = document.createTreeWalker(document.getElementById('text'), NodeFilter.SHOW_TEXT, null);
      var t;
      while ((t = walker.nextNode())) {
        if (!t.nodeValue || !t.nodeValue.trim()) continue;
        var rg = document.createRange();
        rg.selectNodeContents(t);
        [].slice.call(rg.getClientRects()).forEach(function (r) {
          if (r.width > 1 && r.height > 1) textRects.push({ r: r, owner: t.parentElement });
        });
      }
      var hitting = [];
      rects.forEach(function (n) {
        textRects.forEach(function (tr) {
          if (n.owner && (n.owner === tr.owner || n.owner.contains(tr.owner))) return;
          var w = Math.min(n.r.right, tr.r.right) - Math.max(n.r.left, tr.r.left);
          var h = Math.min(n.r.bottom, tr.r.bottom) - Math.max(n.r.top, tr.r.top);
          if (w > 2 && h > 2) {
            hitting.push(n.txt + ' 压住 ' + (tr.owner.textContent || '').trim().slice(0, 12) + ' @' + Math.round(w) + 'x' + Math.round(h));
          }
        });
      });
      document.title = 'RESULT ' + JSON.stringify({
        notes: rects.length, viewport: innerWidth + 'x' + innerHeight,
        paraHeight: Math.round(document.querySelector('#text').getBoundingClientRect().height),
        overlaps: overlaps, hitting: hitting
      });
    }, 400);
  }
  setTimeout(run, 500);
})();
</script>
`;

fs.writeFileSync(out, fs.readFileSync(src, 'utf8')
  .replace('<body>', PRINT ? '<body class="print-text">' : '<body>')
  .replace('</body>', probe + '</body>'), 'utf8');

const chrome = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe']
  .find((p) => fs.existsSync(p));
const dom = execFileSync(chrome, [
  '--headless=new', '--disable-gpu', '--no-sandbox', `--window-size=${W},${H}`,
  '--virtual-time-budget=6000', '--dump-dom', 'file:///' + out.replace(/\\/g, '/')
], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const m = dom.match(/<title>([\s\S]*?)<\/title>/);
const raw = m ? m[1].replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&') : '(no title)';
console.log(path.basename(web) + ' @' + W + 'x' + H);
try {
  const r = JSON.parse(raw.replace(/^RESULT /, ''));
  console.log(`  注 ${r.notes} 个 · 视口 ${r.viewport} · 原文高 ${r.paraHeight}px`);
  if (r.overlaps.length) {
    console.log('  注与注重叠 ' + r.overlaps.length + ' 处：');
    r.overlaps.forEach((o) => console.log('    - ' + o));
  } else console.log('  注与注：无重叠 ✓');
  if (r.hitting.length) {
    console.log('  注压到文字 ' + r.hitting.length + ' 处：');
    r.hitting.slice(0, 20).forEach((o) => console.log('    - ' + o));
  } else console.log('  注压文字：无 ✓');
} catch (e) {
  console.log('  ' + raw);
}
fs.unlinkSync(out);
