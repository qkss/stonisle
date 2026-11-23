// 几种床：木床架用各自木头的木板，被褥不再借用药材的贴图格（87–92），羊毛床用羊毛毯贴图
const assert = require('node:assert/strict');
const Core = require('../src/client/core/core');
const tilesOf = (id, ns) => {
  const w = new Core.World(() => new Uint16Array(Core.CH * Core.CH * Core.H));
  const b = ns ? Core.bedOf(id).ns : id;
  w.set(5, 40, 5, b); w.set(ns ? 5 : 6, 40, ns ? 6 : 5, b);
  const g = Core.meshChunk(w, 0, 0).solid, t = new Set();
  for (let i = 0; i < g.uv.length; i += 2) t.add(Math.floor(g.uv[i] * Core.ATLAS_TILES));
  return t;
};
for (const e of Core.BEDS) for (const ns of [false, true]) {
  const t = tilesOf(e.id, ns);
  assert(t.has(Core.BLOCKS[Core.WOODS[e.wood].plank].tiles[0]), e.id + ': frame uses its own plank');
  for (let k = 87; k <= 92; k++) assert(!t.has(k), e.id + ': bedding no longer borrows herb tile ' + k);
  assert(t.has(e.quilt), e.id + ': quilt tile');
  assert([...t].every(k => k < Core.ATLAS_TILES));
  assert(Core.isBed(e.id) && Core.isBed(e.ns) && Core.bedOf(e.ns) === e);
}
assert.equal(new Set(Core.BEDS.map(e => e.frame)).size, 4, 'four woods give four different frames');

// 染色：每种床 × 5 种花色各一张，配方原料是原来那张床 + 一朵花；被子贴图各不相同
const dyed = Core.BEDS.filter(e => e.base);
assert.equal(dyed.length, 25);
assert.equal(new Set(Core.BEDS.map(e => e.quilt)).size, 12, 'two default quilts plus five colours for linen and for wool');
for (const e of dyed) { assert(Core.BEDS.some(k => k.id === e.base && k.color < 0)); assert([68, 69, 70, 77, 79].includes(e.flower)); assert(Core.BLOCKS[e.id] && Core.BLOCKS[e.ns]); }
