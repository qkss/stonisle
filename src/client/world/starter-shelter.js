// 新手庇护所：新世界第一次进入时，在出生点附近的山坡上建一座鲜花玻璃小屋，第一晚有地方躲。
// 只写成世界改动（world.set → edits），不改地形生成规则：出生点一带固定用第 1 版生成，老存档也不受影响。
// 小屋 7×7：橡木原木四角、玻璃墙、浅木地板、三层收顶的玻璃屋顶（顶上一盏灯，夜里远远看得见）；
// 屋里两排花圃、一张床、一个空箱子；门朝出生点，门外一条石阶通到地面，路边种花。
(function(root){
  const Core = root.Core || require('../core/core.js');
  const AIR = 0, GRASS = 1, LOG = 6, GLASS = Core.GLASS, LAMP = Core.LAMP, ROOF = 280, FLOOR = 93, RIM = 93, STONE = 158, BED = 66, CHEST = 76;
  const FLOWERS = [68, 69, 70, 77, 79, 87];
  const BUILT = new Set([GLASS, LAMP, ROOF, CHEST, 10, 59, 60, 61, 74, 75, 76, 91, 92, 93, 94, 95]); // 已经有建筑的地方不盖

  function site(world, spawn) { // 出生点 10–40 格内找一块 9×9 的坡地：高差 2–6，不挨水、不压着别的房子；坡度越接近 3、离得越近越好
    let best = null;
    for (let r = 10; r <= 40; r += 2) for (let a = 0; a < 32; a++) {
      const t = a / 32 * Math.PI * 2, cx = Math.round(spawn.x + Math.cos(t) * r), cz = Math.round(spawn.z + Math.sin(t) * r);
      let lo = 99, hi = 0, ok = true;
      for (let x = cx - 4; x <= cx + 4 && ok; x++) for (let z = cz - 4; z <= cz + 4 && ok; z++) {
        const h = Core.heightAt(x, z); if (h <= Core.SEA + 1) ok = false; lo = Math.min(lo, h); hi = Math.max(hi, h);
        for (let y = h + 1; y <= h + 6 && ok; y++) if (BUILT.has(world.get(x, y, z))) ok = false;
      }
      if (!ok || hi - lo < 2 || hi - lo > 6) continue;
      const score = Math.abs(hi - lo - 3) + r * 0.08;
      if (!best || score < best.score) best = { x: cx, z: cz, floor: Math.round((lo + hi) / 2), score };
    }
    return best;
  }

  function build(world, spawn) {
    const s = site(world, spawn); if (!s) return null;
    const { x: cx, z: cz, floor: f } = s, put = (x, y, z, id) => { if (world.get(x, y, z) !== id) world.set(x, y, z, id); };
    // 门朝出生点那一面：d 是门外的方向
    const dx = spawn.x - cx, dz = spawn.z - cz, d = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz) || 1];
    // 清场：屋子外扩一圈，地板以上全部挖空（山坡、树都清掉）；地板以下填实成地基
    for (let x = cx - 4; x <= cx + 4; x++) for (let z = cz - 4; z <= cz + 4; z++) {
      for (let y = f + 1; y <= f + 14; y++) put(x, y, z, AIR);
      const h = Core.heightAt(x, z), edge = Math.max(Math.abs(x - cx), Math.abs(z - cz)) === 4;
      for (let y = Math.min(h, f) - 1; y < f; y++) put(x, y, z, STONE);
      put(x, f, z, edge ? GRASS : FLOOR);
    }
    // 墙：四角原木，其余玻璃；高 4 格
    for (let x = cx - 3; x <= cx + 3; x++) for (let z = cz - 3; z <= cz + 3; z++) {
      const ex = Math.abs(x - cx) === 3, ez = Math.abs(z - cz) === 3; if (!ex && !ez) continue;
      for (let y = f + 1; y <= f + 4; y++) put(x, y, z, ex && ez ? LOG : GLASS);
    }
    // 屋顶：一圈木边，往上三层玻璃一层层收，最顶上一盏灯
    for (let k = 0; k <= 2; k++) for (let x = cx - 3 + k; x <= cx + 3 - k; x++) for (let z = cz - 3 + k; z <= cz + 3 - k; z++) {
      const rim = k === 0 && (Math.abs(x - cx) === 3 || Math.abs(z - cz) === 3); put(x, f + 5 + k, z, rim ? RIM : ROOF);
    }
    put(cx, f + 8, cz, LAMP); put(cx, f + 4, cz, LAMP); // 屋顶上的灯给远处看，屋里吊一盏照亮
    // 门：两格高，开在朝出生点那面墙的正中
    const door = [cx + d[0] * 3, cz + d[1] * 3], dId = d[0] ? 61 : 60; put(door[0], f + 1, door[1], dId); put(door[0], f + 2, door[1], dId);
    // 屋里：背对门的那排和一侧是花圃（草地上种花），另一侧放床和箱子
    const across = [-d[1], d[0]]; // 和门垂直的方向
    let n = 0;
    for (let i = -2; i <= 2; i++) {
      const bx = cx - d[0] * 2 + across[0] * i, bz = cz - d[1] * 2 + across[1] * i; put(bx, f, bz, GRASS); put(bx, f + 1, bz, FLOWERS[n++ % FLOWERS.length]);
    }
    for (let j = -1; j <= 1; j++) {
      const bx = cx + across[0] * 2 + d[0] * j, bz = cz + across[1] * 2 + d[1] * j; put(bx, f, bz, GRASS); put(bx, f + 1, bz, FLOWERS[n++ % FLOWERS.length]);
    }
    const side = [cx - across[0] * 2, cz - across[1] * 2], bed = d[0] ? BED : BED + 1; // 另一侧：床顺着进门方向摆两格（66 东西向、67 南北向），箱子靠门
    put(side[0] - d[0], f + 1, side[1] - d[1], bed); put(side[0], f + 1, side[1], bed);
    put(side[0] + d[0] * 2, f + 1, side[1] + d[1] * 2, CHEST);
    // 外墙挂花藤：从屋檐往下垂，每一列长短不一；门所在那面墙中间三列留空
    if (Core.VINE) for (const [nx, nz] of [[0, 1], [-1, 0], [0, -1], [1, 0]]) for (let i = -3; i <= 3; i++) {
      if (nx === d[0] && nz === d[1] && Math.abs(i) <= 1) continue;
      const wx = cx + nx * 3 + (nz ? i : 0), wz = cz + nz * 3 + (nx ? i : 0), len = Math.floor(Core.hash(wx, f, wz) * 5), dir = [[0, 0, 1], [-1, 0, 0], [0, 0, -1], [1, 0, 0]].findIndex(n => n[0] === nx && n[2] === nz);
      for (let k = 0; k < len; k++) if (world.get(wx + nx, f + 4 - k, wz + nz) === AIR) put(wx + nx, f + 4 - k, wz + nz, Core.VINE + dir);
    }
    // 门外的路：一级级往外接到地面，路两边种花
    for (let k = 1; k <= 10; k++) {
      const px = door[0] + d[0] * k, pz = door[1] + d[1] * k, g = Core.heightAt(px, pz), top = Math.max(f - Math.max(0, k - 2), Math.min(g, f));
      for (let y = g + 1; y <= top; y++) put(px, y, pz, STONE);
      put(px, top, pz, STONE); for (let y = top + 1; y <= top + 3; y++) put(px, y, pz, AIR);
      for (const sgn of [-1, 1]) { const sx = px + across[0] * sgn, sz = pz + across[1] * sgn, sg = Core.heightAt(sx, sz); if (k % 2 && world.get(sx, sg, sz) === GRASS && world.get(sx, sg + 1, sz) === AIR) put(sx, sg + 1, sz, FLOWERS[(k + sgn + 6) % FLOWERS.length]); }
      if (top <= g && k > 2) break;
    }
    return { x: cx, y: f, z: cz, door };
  }

  const api = { site, build };
  if (typeof module !== 'undefined') module.exports = api; else root.StarterShelter = api;
})(typeof window !== 'undefined' ? window : globalThis);
