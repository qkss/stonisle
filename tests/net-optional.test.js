// 用静态服务（GitHub Pages）打开时 net.js 不定义 Net：裸写 Net?.x 会直接报 ReferenceError，整个游戏停在菜单。要写 window.Net?.x
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
for (const f of walk('src/client')) if (!f.endsWith('net.js')) {
  const bad = fs.readFileSync(f, 'utf8').split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => /(^|[^.\w$])Net\?\./.test(l));
  assert.deepEqual(bad.map(([n]) => n), [], f + ': use window.Net?. — Net is undefined on a static server');
}
