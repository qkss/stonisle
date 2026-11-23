// 新手庇护所：新世界在出生点附近坡地上盖出鲜花玻璃小屋；能进门、有床有花有灯，结果固定（同一个世界每次一样）。
const assert = require('assert'), C = require('../src/client/core/core.js'), S = require('../src/client/world/starter-shelter.js');
const spawn = () => { let x = 8.5; while (C.heightAt(Math.floor(x), 8) <= C.SEA) x++; return { x, z: 8.5 }; }; // 同 game.js 的 spawnPos
const w = new C.World(), sp = spawn(), h = S.build(w, sp);
assert.ok(h, '出生点附近找得到坡地');
const dist = Math.hypot(h.x - sp.x, h.z - sp.z); assert.ok(dist >= 9 && dist <= 41, '离出生点不远不近：' + dist);
const count = id => { let n = 0; for (let x = h.x - 4; x <= h.x + 4; x++) for (let z = h.z - 4; z <= h.z + 4; z++) for (let y = h.y; y <= h.y + 9; y++) if (w.get(x, y, z) === id) n++; return n; };
assert.ok(count(C.GLASS) >= 60, '玻璃墙'); assert.ok(count(280) >= 30, '玻璃屋顶');
assert.strictEqual(count(C.LAMP), 2, '屋顶和屋里各一盏灯'); assert.strictEqual(count(66) + count(67), 2, '一张床'); assert.strictEqual(count(76), 1, '一个箱子');
assert.ok([68, 69, 70, 77, 79, 87].reduce((n, id) => n + count(id), 0) >= 8, '屋里种满花');
assert.ok([670, 671, 672, 673].reduce((n, id) => n + count(id), 0) >= 15, '外墙挂着花藤');
for (let x = h.x - 4; x <= h.x + 4; x++) for (let z = h.z - 4; z <= h.z + 4; z++) for (let y = h.y; y <= h.y + 5; y++) if (C.vineInfo(w.get(x, y, z))) assert.ok(C.vineSupported((a, b, c) => w.get(a, b, c), x, y, z), '每片花藤都贴着墙');
const [dx, dz] = h.door; assert.ok([60, 61].includes(w.get(dx, h.y + 1, dz)) && w.get(dx, h.y + 1, dz) === w.get(dx, h.y + 2, dz), '两格高的门');
for (let x = h.x - 2; x <= h.x + 2; x++) for (let z = h.z - 2; z <= h.z + 2; z++) for (let y = h.y + 2; y <= h.y + 3; y++) if (!(x === h.x && z === h.z && y === h.y + 4)) assert.ok([0, 66, 67, 76].includes(w.get(x, y, z)) || C.PASS.has(w.get(x, y, z)), '屋里站得开');
const out = [h.door[0] + Math.sign(h.door[0] - h.x), h.door[1] + Math.sign(h.door[1] - h.z)];
assert.strictEqual(w.get(out[0], h.y + 1, out[1]), 0, '门外有路走得出去');
const again = S.build(new C.World(), sp); assert.deepStrictEqual([again.x, again.y, again.z], [h.x, h.y, h.z], '同一个世界位置固定');
if (process.argv.includes('--show')) for (let y = h.y; y <= h.y + 8; y++) { // node tests/starter-shelter.test.js --show：逐层打印俯视图
  console.log('y=' + y); for (let z = h.z - 5; z <= h.z + 5; z++) { let row = ''; for (let x = h.x - 5; x <= h.x + 5; x++) { const b = w.get(x, y, z); row += b === 0 ? '.' : b === C.GLASS ? 'g' : b === 280 ? 'r' : b === 6 ? 'L' : b === 93 ? '=' : b === C.LAMP ? '*' : b === 158 ? 's' : b === 1 ? '"' : [60, 61].includes(b) ? 'D' : C.vineInfo(b) ? 'v' : [66, 67].includes(b) ? 'B' : b === 76 ? 'C' : [68, 69, 70, 77, 79, 87].includes(b) ? 'f' : '#'; } console.log(row); }
}
console.log('新手庇护所：坡地选址、玻璃墙顶、门、床、箱子、灯、花圃和出门的路测试通过');
