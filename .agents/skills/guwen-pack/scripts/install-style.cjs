// 把古文页样式追加到站点的 style.css（已有则跳过）
// 用法：在技能目录里运行，站点根作为参数
//   node scripts\install-style.cjs ..\..\Practices
// 只追加、不改原有样式；重复运行不会加两遍。
const fs = require('fs');
const path = require('path');

const siteRoot = path.resolve(process.argv[2] || '.');
const cssFile = path.join(siteRoot, 'assets', 'style.css');

const candidates = [
  path.join(__dirname, '..', 'assets', 'guwen.css'),   // 技能目录：scripts/ ../assets
  path.join(__dirname, 'assets', 'guwen.css'),         // 被拷到工具目录时：tools/assets
  path.join(siteRoot, 'assets', 'guwen.css')           // 站点根也放了一份
];
const src = candidates.find((p) => fs.existsSync(p));
if (!src) {
  console.error('找不到 guwen.css，试过：\n' + candidates.join('\n'));
  process.exit(1);
}
if (!fs.existsSync(cssFile)) {
  console.error('找不到 ' + cssFile + '（先确认站点根和 assets/ 目录）');
  process.exit(1);
}
const cur = fs.readFileSync(cssFile, 'utf8');
if (cur.includes('古文页（古诗文朗读）')) {
  console.log('已包含古文样式，跳过：' + cssFile);
  process.exit(0);
}
const block = fs.readFileSync(src, 'utf8');
fs.writeFileSync(cssFile, cur.replace(/\s*$/, '\n\n') + block + '\n', 'utf8');
console.log('已追加古文样式 → ' + cssFile);
