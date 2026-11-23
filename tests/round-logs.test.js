// High 档圆木：三角形朝外、点不出方块、两节树干之间不画顶盖、旁边的草地面要补上（圆角空隙里露出来）
const assert = require('node:assert/strict');
const Core = require('../src/client/core/core');
const empty = () => new Uint8Array(Core.CH * Core.CH * Core.H);
const world = new Core.World(empty);
world.set(5, 29, 5, 1); world.set(6, 30, 5, 1); world.set(5, 30, 5, 6); world.set(5, 31, 5, 6);
const square = Core.meshChunk(world, 0, 0).solid;
world.hqShapes = true;
const g = Core.meshChunk(world, 0, 0).solid;
for (const key of ['pos', 'nor', 'uv', 'col']) assert([...g[key]].every(Number.isFinite));
let inward = 0;
for (let t = 0; t < g.idx.length; t += 3) {
  const p = [0, 1, 2].map(j => [0, 1, 2].map(a => g.pos[g.idx[t + j] * 3 + a])), n = [0, 1, 2].map(a => g.nor[g.idx[t] * 3 + a]);
  const u = p[1].map((v, a) => v - p[0][a]), w = p[2].map((v, a) => v - p[0][a]);
  const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  if (c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < -1e-9) inward++;
}
assert.equal(inward, 0, 'every triangle faces outward');
const logPts = []; for (let i = 0; i < g.pos.length; i += 3) if (g.pos[i + 1] >= 30 && g.pos[i + 1] <= 32 && g.pos[i] >= 5 && g.pos[i] <= 6 && g.pos[i + 2] >= 5 && g.pos[i + 2] <= 6) logPts.push(g.pos[i + 1]);
assert(logPts.length > 50, 'log is meshed as a rounded column');
const capsAt31 = []; for (let i = 0; i < g.nor.length; i += 3) if (g.nor[i + 1] !== 0 && g.pos[i + 1] === 31 && g.pos[i] > 5 && g.pos[i] < 6) capsAt31.push(i);
assert.equal(capsAt31.length, 0, 'no cap between two stacked logs');
const faceUp = m => { let n = 0; for (let i = 0; i < m.nor.length; i += 3) if (m.nor[i + 1] === 1 && m.pos[i + 1] === 30 && m.pos[i] >= 5 && m.pos[i] <= 6) n++; return n; };
assert(faceUp(g) > faceUp(square), 'grass under the trunk is drawn (it shows in the rounded corners)');
const side = []; for (let i = 0; i < g.nor.length; i += 3) if (g.nor[i] === -1 && g.pos[i] === 6 && g.pos[i + 1] >= 30 && g.pos[i + 1] <= 31) side.push(i);
assert(side.length >= 4, 'neighbour block face next to the trunk is drawn');

// High 档有框玻璃：立体铝条凸出面外、中间有玻璃面；普通档没有铝条
{
  const w = new Core.World(empty); w.set(3, 40, 3, Core.GLASS);
  const flat = Core.meshChunk(w, 0, 0); w.hqShapes = true; const hq = Core.meshChunk(w, 0, 0);
  const xs = [...hq.solid.pos].filter((_, i) => i % 3 === 0);
  assert(Math.max(...xs) > 4.02 && Math.min(...xs) < 2.98, 'aluminium bars stick out of the block faces');
  assert.equal(hq.pane.idx.length / 6, 6, 'one glass pane per exposed face');
  assert(hq.solid.idx.length > flat.solid.idx.length * 10, 'bars are real geometry');
}

// 往上变细：一棵 6 节高、顶上有树冠的树，下面一段一样粗，最上面一节明显细；没有树冠的木柱上下一样粗
{
  const radiusAt = (m, y, cx, cz) => { let r = 0; for (let i = 0; i < m.pos.length; i += 3) if (Math.abs(m.pos[i + 1] - y) < 1e-6 && m.nor[i + 1] === 0) { const d = Math.hypot(m.pos[i] - cx, m.pos[i + 2] - cz); if (d < .55) r = Math.max(r, d); } return r; };
  const w = new Core.World(empty);
  for (let y = 30; y < 36; y++) { w.set(8, y, 8, 6); w.set(11, y, 8, 6); } w.set(8, 29, 8, 1); w.set(11, 29, 8, 1); // 长在地上
  w.set(8, 36, 8, 7); w.hqShapes = true;
  const m = Core.meshChunk(w, 0, 0).solid;
  const tree = [30, 31, 32, 36].map(y => radiusAt(m, y, 8.5, 8.5)), post = [30, 36].map(y => radiusAt(m, y, 11.5, 8.5));
  assert(Math.abs(tree[0] - tree[1]) < 1e-6 && Math.abs(tree[1] - tree[2]) < 1e-6, 'straight lower part');
  assert(tree[3] < tree[0] * .7, 'tapers toward the crown');
  assert(Math.abs(post[0] - post[1]) < 1e-6, 'posts without a crown do not taper');
}

// 树枝：悬空的原木（底下没有树干）朝斜下方的树干长一段连接木，三角形朝外
{
  const w = new Core.World(empty);
  for (let y = 30; y < 35; y++) w.set(8, y, 8, 6); w.set(8, 29, 8, 1);
  w.set(9, 35, 8, 6); w.set(9, 36, 8, 7); w.set(8, 35, 8, 7); w.hqShapes = true;
  const m = Core.meshChunk(w, 0, 0).solid;
  let tube = 0, inward = 0;
  for (let i = 0; i < m.nor.length; i += 3) { const nx = m.nor[i], ny = m.nor[i + 1]; if (Math.abs(ny) > .2 && Math.abs(ny) < .9 && Math.abs(nx) > .2) tube++; }
  assert(tube > 10, 'a slanted connector joins the branch to the trunk');
  const capsAtBranch = []; for (let i = 0; i < m.nor.length; i += 3) if (m.nor[i + 1] === -1 && m.pos[i] > 9 && m.pos[i] < 10 && Math.abs(m.pos[i + 1] - 35) < 1e-6) capsAtBranch.push(i);
  assert.equal(capsAtBranch.length, 0, 'branch node has no flat cap hanging in the air');
  for (let t = 0; t < m.idx.length; t += 3) {
    const p = [0, 1, 2].map(j => [0, 1, 2].map(a => m.pos[m.idx[t + j] * 3 + a])), n = [0, 1, 2].map(a => m.nor[m.idx[t] * 3 + a] + m.nor[m.idx[t + 1] * 3 + a] + m.nor[m.idx[t + 2] * 3 + a]);
    const u = p[1].map((v, a) => v - p[0][a]), q = p[2].map((v, a) => v - p[0][a]), c = [u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]];
    if (Math.hypot(...c) > 1e-9 && c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0) inward++;
  }
  assert.equal(inward, 0, 'every triangle faces outward');
}

// 树枝顶上是空气、树叶长在旁边：也认成树枝（细、不露底下的切面）
{
  const w = new Core.World(empty);
  w.set(8, 29, 8, 1); for (let y = 30; y < 34; y++) w.set(8, y, 8, 6);
  w.set(9, 34, 8, 6); w.set(9, 35, 8, 6); w.set(10, 35, 8, 7); w.set(10, 36, 9, 7); w.hqShapes = true;
  const m = Core.meshChunk(w, 0, 0).solid;
  let widest = 0, bottomCaps = 0;
  for (let i = 0; i < m.pos.length; i += 3) {
    if (m.pos[i] > 9 && m.pos[i] < 10 && m.pos[i + 1] > 34.6 && m.pos[i + 1] < 35.99) widest = Math.max(widest, Math.hypot(m.pos[i] - 9.5, m.pos[i + 2] - 8.5));
    if (m.nor[i + 1] === -1 && m.pos[i] > 9 && m.pos[i] < 10 && Math.abs(m.pos[i + 1] - 34) < 1e-6) bottomCaps++;
  }
  assert(widest > 0 && widest < .25, 'branch with air above is thin, got ' + widest);
  assert.equal(bottomCaps, 0, 'no flat cut on the underside of the branch');
}

// 低处的枝：离树冠远（周围没有树叶）也认成树枝；母枝在斜上方也能接上
{
  const w = new Core.World(empty);
  w.set(8, 29, 8, 1); for (let y = 30; y < 40; y++) w.set(8, y, 8, 6); w.set(8, 40, 8, 7);
  w.set(9, 33, 8, 6);            // 低处挨着树干的一节，周围没有树叶
  w.set(10, 32, 8, 6);           // 再往外、往下垂的一节：母枝在它斜上方
  w.hqShapes = true;
  const m = Core.meshChunk(w, 0, 0).solid;
  for (const [cx, cy] of [[9.5, 33.5], [10.5, 32.5]]) {
    let widest = 0, caps = 0;
    for (let i = 0; i < m.pos.length; i += 3) {
      if (Math.abs(m.pos[i] - cx) < .5 && Math.abs(m.pos[i + 1] - cy) < .45) widest = Math.max(widest, Math.hypot(m.pos[i] - cx, m.pos[i + 2] - 8.5));
      if (m.nor[i + 1] !== 0 && Math.abs(m.nor[i + 1]) === 1 && Math.abs(m.pos[i] - cx) < .5 && (Math.abs(m.pos[i + 1] - (cy - .5)) < 1e-6 || Math.abs(m.pos[i + 1] - (cy + .5)) < 1e-6)) caps++;
    }
    assert(widest > 0 && widest < .3, cx + ': low branch is thin, got ' + widest);
    assert.equal(caps, 0, cx + ': no flat cut faces');
  }
}
