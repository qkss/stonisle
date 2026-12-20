// 后台线程建区块网格：主线程把这个区块和周围 8 个区块的方块数据（加上附近的水流、岩浆、铁轨记录）发过来，
// 这里跑 Core.meshChunk，把顶点数组原样传回去（转移所有权，不拷贝）。走进新地方时主线程不再被建网格卡住。
// 玩家自己挖、放方块还是主线程当场重建（要立刻看到），见 game.js 的 build / request。
importScripts(...['../machines/transit-core.js', '../machines/quantum-railgun-core.js', '../world/herb-varieties.js', '../world/cereal-crops.js', '../world/ancient-forests.js', '../world/tree-species.js', 'core.js', '../world/water-flow.js'].map(f => f + location.search));
const { CH, H, STONE, AIR, LAVA } = Core, EMPTY = new Uint16Array(CH * CH * H);
onmessage = e => {
  const j = e.data, chunks = new Map(j.chunks);
  const world = {
    vegetationLOD:j.lod||0, hqShapes: j.hq, paperPlants: j.paper, lighting: j.lighting, railRoutes: j.rails,
    chunk: (cx, cz) => chunks.get(cx + ',' + cz) || EMPTY,
    get(x, y, z) { return y < 0 ? STONE : y >= H ? AIR : this.chunk(x >> 4, z >> 4)[(x & 15) + (z & 15) * CH + y * CH * CH]; },
  };
  new WaterFlow(world, j.water); new WaterFlow(world, j.lava, undefined, undefined, { id: LAVA, max: 3 }); // 挂到 world.water / world.lava 上，水面高低和流向照常算
  const parts = Core.meshChunk(world, j.cx, j.cz), buffers = [];
  for (const k in parts) if (parts[k] && parts[k].pos) for (const a of Object.values(parts[k])) buffers.push(a.buffer);
  postMessage({ k: j.k, ticket: j.ticket, parts }, buffers);
};
