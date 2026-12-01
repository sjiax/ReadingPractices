// 打印核对：给 body 加 print-text 后导出 PDF，再用 office_render 看页面
// 用法: node print-check.cjs <篇目目录> <输出pdf>
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const web = path.resolve(process.argv[2]);
const outPdf = path.resolve(process.argv[3]);
const src = path.join(web, 'index.html');
const tmp = path.join(web, '_print.html');
const html = fs.readFileSync(src, 'utf8');
fs.writeFileSync(tmp, html.replace('<body>', '<body class="print-text">'), 'utf8');

const chrome = ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe']
  .find((p) => fs.existsSync(p));
const ud = path.join(process.env.TEMP, 'cprint-' + Date.now());
execFileSync(chrome, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
  '--user-data-dir=' + ud, '--virtual-time-budget=6000', '--no-pdf-header-footer',
  '--print-to-pdf=' + outPdf,
  'file:///' + tmp.replace(/\\/g, '/')
], { stdio: 'ignore' });
fs.unlinkSync(tmp);
const buf = fs.readFileSync(outPdf);
console.log(`${path.basename(outPdf)} ${buf.length} bytes, head=${buf.slice(0, 5).toString()}`);
