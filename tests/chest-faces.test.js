// 箱子只有正面带锁扣，正面朝着空着的那一边；顶面用派生的箱盖贴图
const assert = require('node:assert/strict');
const Core = require('../src/client/core/core');
const world = new Core.World(() => new Uint8Array(Core.CH * Core.CH * Core.H));
const oak = Core.WOODS[0];
world.set(5, 40, 5, oak.chest); world.set(5, 40, 6, 3); // +z 那边靠着石头
const g = Core.meshChunk(world, 0, 0).solid, faces = {};
for (let i = 0; i < g.uv.length / 2; i += 4) {
  const tile = Math.floor(g.uv[i * 2] * Core.ATLAS_TILES), n = [0, 1, 2].map(a => g.nor[i * 3 + a]).join(',');
  const c = [0, 1, 2].map(a => [0, 1, 2, 3].reduce((m, k) => m + g.pos[(i + k) * 3 + a], 0) / 4); // 面的中心落在箱子里才算
  if (c[0] >= 5 && c[0] <= 6 && c[2] >= 5 && c[2] <= 6 && c[1] >= 40 && c[1] <= 41) faces[n] = tile;
}
assert.equal(faces['1,0,0'], oak.chestTile, 'latch faces the first open side (+x, since +z is blocked)');
for (const n of ['-1,0,0', '0,0,-1']) assert.equal(faces[n], oak.chestSide);
assert.equal(faces['0,1,0'], oak.chestTop);
assert(oak.chestTop < Core.ATLAS_TILES && oak.chestSide < Core.ATLAS_TILES);
