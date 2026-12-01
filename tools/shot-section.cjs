// 截图指定区块：复制 index.html，隐藏其它区块（不滚动，避免无头截图全白）
// 用法: node shot-section.cjs <篇目目录> <sectionId|top> <输出png> [宽] [高] [open]
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const web = path.resolve(process.argv[2]);
const id = process.argv[3] || 'top';
const outPng = path.resolve(process.argv[4]);
const W = Number(process.argv[5] || 1440);
const H = Number(process.argv[6] || 1250);
const openAns = process.argv[7] === 'open';

const src = path.join(web, 'index.html');
const tmp = path.join(web, '_shot.html');
const html = fs.readFileSync(src, 'utf8');
const css = id === 'top' ? '' : `<style>section:not(#${id}){display:none}.top,header,footer,.sidenav{display:none}</style>`;
const js = openAns ? '<script>document.querySelectorAll("details").forEach(function(d){d.open=true});</script>' : '';
fs.writeFileSync(tmp, html.replace('</body>', css + js + '</body>'), 'utf8');

const chrome = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe']
  .find((p) => fs.existsSync(p));
const ud = path.join(process.env.TEMP, 'cshot-' + Date.now());
execFileSync(chrome, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-sandbox', '--no-first-run',
  '--user-data-dir=' + ud, '--virtual-time-budget=6000',
  `--window-size=${W},${H}`, '--screenshot=' + outPng,
  'file:///' + tmp.replace(/\\/g, '/')
], { stdio: 'ignore' });
fs.unlinkSync(tmp);
console.log(`${path.basename(outPng)} ${fs.statSync(outPng).size} bytes  ${W}x${H}  #${id}${openAns ? ' +answers' : ''}`);
