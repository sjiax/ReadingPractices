// 古文页交互冒烟：点词弹卡、点句子播放、自动朗读、只读原文
// 用法: node test-guwen.cjs <webDir>  然后无头浏览器打开 _test_gw.html 读 title
const fs = require('fs');
const path = require('path');

const web = path.resolve(process.argv[2] || '.');
const src = path.join(web, 'index.html');
const out = path.join(web, '_test_gw.html');
if (!fs.existsSync(src)) { console.error('找不到 ' + src); process.exit(1); }

const probe = `
<script>
(function () {
  var log = [];
  function audioSrc() {
    var a = document.getElementById('main');
    var s = a ? (a.getAttribute('src') || '') : '';
    return s ? s.split('/').slice(-2).join('/') : 'none';
  }
  function cardOn() {
    var c = document.getElementById('gwc');
    return c && c.classList.contains('on') ? 'card=on' : 'card=off';
  }
  function lineOn() {
    var l = document.querySelector('.gw-line.playing');
    return l ? 'line=' + l.getAttribute('data-li') : 'line=none';
  }
  function fire(el) {
    if (!el) { log.push('MISSING'); return; }
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
  }
  function snap(label) { log.push(label + ' => ' + audioSrc() + ' · ' + cardOn() + ' · ' + lineOn()); }
  var steps = [
    ['初始', function () {}],
    ['点第1个词', function () { fire(document.querySelector('.gw-w')); }],
    ['点第2句', function () { fire(document.querySelectorAll('.gw-line')[1]); }],
    ['点自动朗读', function () { fire(document.getElementById('autoRead')); }],
    ['点关闭卡片', function () { fire(document.getElementById('gwcClose')); }],
    ['勾选只读原文', function () {
      var p = document.getElementById('plainMode');
      p.checked = true;
      p.dispatchEvent(new Event('change', { bubbles: true }));
    }]
  ];
  var i = 0;
  function next() {
    if (i >= steps.length) { document.title = 'RESULT ' + JSON.stringify(log); return; }
    var s = steps[i++];
    s[1]();
    setTimeout(function () { snap(s[0]); next(); }, 260);
  }
  setTimeout(next, 400);
})();
</script>
`;

fs.writeFileSync(out, fs.readFileSync(src, 'utf8').replace('</body>', probe + '</body>'), 'utf8');
console.log(out);
