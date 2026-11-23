// 果树树冠：叶子画成镂空叶丛（leaves），树冠最下面一层挂立体果子（solid 里的椭球），三角形朝外、不跑出这一格
const assert = require('node:assert/strict');
const Core = require('../src/client/core/core');
for (const id of [145, 152, 199]) {
  const world = new Core.World(() => new Uint8Array(Core.CH * Core.CH * Core.H));
  world.set(5, 40, 5, id);
  const m = Core.meshChunk(world, 0, 0), g = m.solid;
  assert(m.leaves.idx.length > 0, id + ': leaves are cluster cards');
  assert(g.idx.length > 0, id + ': fruit geometry exists');
  for (const k of ['pos', 'nor', 'col', 'uv']) assert([...g[k]].every(Number.isFinite));
  let inward = 0, center = [0, 0, 0];
  for (let i = 0; i < g.pos.length; i += 3) { assert(g.pos[i] > 5 && g.pos[i] < 6 && g.pos[i + 2] > 5 && g.pos[i + 2] < 6 && g.pos[i + 1] > 40 && g.pos[i + 1] < 41.2, id + ': fruit stays in its block'); }
  for (let t = 0; t < g.idx.length; t += 3) {
    const p = [0, 1, 2].map(j => [0, 1, 2].map(a => g.pos[g.idx[t + j] * 3 + a])), n = [0, 1, 2].map(a => (g.nor[g.idx[t] * 3 + a] + g.nor[g.idx[t + 1] * 3 + a] + g.nor[g.idx[t + 2] * 3 + a]));
    const u = p[1].map((v, a) => v - p[0][a]), w = p[2].map((v, a) => v - p[0][a]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...c) > 1e-9 && c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0) inward++;
  }
  assert.equal(inward, 0, id + ': fruit triangles face outward');
}
// 上面一格还是树冠时不挂果（果子只在最下面一层）
const w2 = new Core.World(() => new Uint8Array(Core.CH * Core.CH * Core.H));
w2.set(5, 40, 5, 152); w2.set(5, 41, 5, 152);
const top = [...Core.meshChunk(w2, 0, 0).solid.pos].filter((_, i) => i % 3 === 1);
assert(top.every(y => y < 41.2), 'only the lowest crown layer bears fruit');

// 香蕉树：芭蕉叶画在 flora 里（两段、正反面），最下层可能挂一串香蕉；不出现 NaN
{
  let leaves = 0, bunches = 0;
  for (let i = 0; i < 12; i++) {
    const w = new Core.World(() => new Uint8Array(Core.CH * Core.CH * Core.H)); w.set(3 + i, 40, 5, 159);
    const m = Core.meshChunk(w, 0, 0);
    for (const k of ['pos', 'nor', 'col', 'uv']) assert([...m.flora[k]].every(Number.isFinite) && [...m.solid[k]].every(Number.isFinite));
    leaves += m.flora.idx.length / 6; if (m.solid.idx.length) bunches++;
  }
  assert(leaves >= 12 * 3 * 4, 'three or four two-segment double-sided leaves per block');
  assert(bunches > 0 && bunches < 12, 'some, not all, lowest crown blocks carry a bunch');
}

// 葡萄藤：叶丛 + 一串串小圆珠（每串 14 颗）+ 藤条，三角形朝外
{
  const w = new Core.World(() => new Uint16Array(Core.CH * Core.CH * Core.H));
  w.set(5, 39, 5, 1); w.set(5, 40, 5, 176);
  const m = Core.meshChunk(w, 0, 0);
  assert(m.leaves.idx.length > 0, 'grape leaves are cluster cards');
  const berryVerts = 5 * 7, berries = (m.solid.pos.length / 3 - 6 * 4) / berryVerts; // 去掉草地那一格的面（大约）
  assert(berries >= 14, 'at least one bunch of berries, got ' + berries);
  for (const k of ['pos', 'nor', 'col', 'uv']) assert([...m.solid[k]].every(Number.isFinite));
}

// 南瓜、西瓜：圆的（不再是方块），坐在这一格的地上、不出这一格；三角形朝外；旁边的草地面要补上
for (const id of [119, 143]) {
  const w = new Core.World(() => new Uint16Array(Core.CH * Core.CH * Core.H));
  w.set(5, 39, 5, 1); w.set(5, 40, 5, id);
  const g = Core.meshChunk(w, 0, 0).solid;
  let inward = 0, minY = 99, maxR = 0;
  for (let t = 0; t < g.idx.length; t += 3) {
    const p = [0, 1, 2].map(j => [0, 1, 2].map(a => g.pos[g.idx[t + j] * 3 + a])), n = [0, 1, 2].map(a => g.nor[g.idx[t] * 3 + a] + g.nor[g.idx[t + 1] * 3 + a] + g.nor[g.idx[t + 2] * 3 + a]);
    const u = p[1].map((v, a) => v - p[0][a]), q = p[2].map((v, a) => v - p[0][a]), c = [u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]];
    if (Math.hypot(...c) > 1e-9 && c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0) inward++;
  }
  for (let i = 0; i < g.pos.length; i += 3) if (g.pos[i + 1] > 40.001) { minY = Math.min(minY, g.pos[i + 1]); maxR = Math.max(maxR, Math.hypot(g.pos[i] - 5.5, g.pos[i + 2] - 5.5)); }
  assert.equal(inward, 0, id + ': faces outward');
  assert(maxR < .5, id + ': stays inside its block');
  const grassTop = [...g.nor].filter((v, i) => i % 3 === 1 && v === 1).length;
  assert(grassTop >= 4, id + ': grass under it is drawn');
}

// 低画质：草画成剪纸（world.paperPlants），每片草叶 1 个三角形，三角形少得多；顶点、索引都合法
{
  const grass = paper => { const w = new Core.World(() => new Uint16Array(Core.CH * Core.CH * Core.H)); w.paperPlants = paper; for (let x = 2; x < 9; x++) for (let z = 2; z < 9; z++) w.set(x, 40, z, 1); return Core.meshChunk(w, 0, 0).grass; };
  const full = grass(false), flat = grass(true);
  assert(flat.idx.length > 0 && flat.idx.length < full.idx.length / 4, 'paper grass is far lighter');
  assert([...flat.pos].every(Number.isFinite) && [...flat.idx].every(i => i < flat.pos.length / 3));
  assert.equal(flat.wind.length / 2, flat.pos.length / 3);
}

// 低画质：果子折成八面体、每格树叶 3 张纸片、浆果丛不画外圈六团；都比原来轻，数值合法
for (const [id, bucket] of [[152, 'solid'], [152, 'leaves'], [176, 'solid'], [71, 'flora']]) {
  const mesh = paper => { const w = new Core.World(() => new Uint16Array(Core.CH * Core.CH * Core.H)); w.paperPlants = paper; if (id !== 152) w.set(5, 39, 5, 3); w.set(5, 40, 5, id); return Core.meshChunk(w, 0, 0)[bucket]; };
  const full = mesh(false), flat = mesh(true);
  assert(flat.idx.length > 0 && flat.idx.length < full.idx.length, id + ' ' + bucket + ': paper version is lighter');
  assert([...flat.pos].every(Number.isFinite) && [...flat.nor].every(Number.isFinite) && [...flat.idx].every(i => i < flat.pos.length / 3));
}
