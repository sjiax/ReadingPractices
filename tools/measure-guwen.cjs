// 量古文页的行间注：是否互相压、是否压到译文、是否出界
// 用法: node measure-guwen.cjs <webDir>   然后无头浏览器打开生成的 _measure.html 读 title
const fs = require('fs');
const path = require('path');

const web = path.resolve(process.argv[2] || '.');
const src = path.join(web, 'index.html');
const out = path.join(web, '_measure.html');
if (!fs.existsSync(src)) { console.error('找不到 ' + src); process.exit(1); }

const probe = `
<script>
(function () {
  function go() {
    setTimeout(function () {
      var gls = [].slice.call(document.querySelectorAll('.gl'));
      var zhs = [].slice.call(document.querySelectorAll('.gw-zh'));
      function R(el) { var b = el.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; }
      var res = { n: gls.length, overlaps: [], hitZh: [], off: [], colors: {}, hitsPrev: [] };
      gls.forEach(function (g, i) {
        var line = g.closest('.gw-line');
        var prev = line && line.previousElementSibling;
        if (!prev) return;
        var pb = prev.getBoundingClientRect().bottom;
        var gt = g.getBoundingClientRect().top;
        if (gt < pb - 1) res.hitsPrev.push([i, Math.round(pb - gt)]);
      });
      ['gu', 'tong', 'huo'].forEach(function (t) {
        var el = document.querySelector('.gw-w' + (t === 'gu' ? '' : '.' + t));
        if (!el) { res.colors[t] = 'none'; return; }
        var cs = getComputedStyle(el);
        var gz = el.querySelector('.gz');
        res.colors[t] = { s: el.textContent.slice(0, 2), border: cs.borderBottomColor, gz: gz ? getComputedStyle(gz).color : '' };
      });
      for (var i = 0; i < gls.length; i++) {
        var a = R(gls[i]);
        if (a[0] < 0 || a[2] > document.documentElement.clientWidth) res.off.push(i);
        for (var j = i + 1; j < gls.length; j++) {
          var b = R(gls[j]);
          var ox = Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
          var oy = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
          if (ox > 0 && oy > 0) res.overlaps.push([i, j, ox, oy]);
        }
        for (var k = 0; k < zhs.length; k++) {
          var c = R(zhs[k]);
          var ox2 = Math.min(a[2], c[2]) - Math.max(a[0], c[0]);
          var oy2 = Math.min(a[3], c[3]) - Math.max(a[1], c[1]);
          if (ox2 > 0 && oy2 > 0) res.hitZh.push([i, k, ox2, oy2]);
        }
      }
      document.title = 'MEASURE ' + JSON.stringify(res);
    }, 700);
  }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
})();
</script>
`;

fs.writeFileSync(out, fs.readFileSync(src, 'utf8').replace('</body>', probe + '</body>'), 'utf8');
console.log(out);
