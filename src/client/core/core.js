// 岩屿 Stonisle — 纯逻辑核心（不依赖 Three.js / DOM，浏览器与 node 通用）
(function (root) {
  const Ancient=typeof module!=='undefined'?require('../world/ancient-forests.js'):root.AncientForests;
  const Trees=typeof module!=='undefined'?require('../world/tree-species.js'):root.TreeSpecies;
  const Cereals=typeof module!=='undefined'?require('../world/cereal-crops.js'):root.CerealCrops;
  const HerbGrades=typeof module!=='undefined'?require('../world/herb-varieties.js'):root.HerbVarieties;
  const Railgun=typeof module!=='undefined'?require('../machines/quantum-railgun-core.js'):root.QuantumRailgunCore;
  const Transit=typeof module!=='undefined'?require('../machines/transit-core.js'):root.TransitCore;
  // Shared visual budgets: never change block identities, growth or collision by quality.
  const RENDER_PROFILES=Object.freeze([
    Object.freeze({name:'low',roundLogs:false,framedGlass:false,grassSteps:2,cactusBranches:false,cactusNeedles:1,cactusRows:.22,cactusSides:16,petalSteps:3,petalSides:3,petalVeins:false,flowerStalks:4,flowerLeaves:5,flowerLODStalks:4,flowerNear:24,flowerMid:48}),
    Object.freeze({name:'medium',roundLogs:false,framedGlass:false,grassSteps:6,cactusBranches:false,cactusNeedles:1,cactusRows:.22,cactusSides:16,petalSteps:6,petalSides:5,petalVeins:false,flowerStalks:6,flowerLeaves:7,flowerLODStalks:4,flowerNear:24,flowerMid:48}),
    Object.freeze({name:'high',roundLogs:true,framedGlass:true,grassSteps:6,cactusBranches:true,cactusNeedles:3,cactusRows:.12,cactusSides:24,petalSteps:8,petalSides:5,petalVeins:true,flowerStalks:8,flowerLeaves:8,flowerLODStalks:6,flowerNear:24,flowerMid:48})
  ]);
  const CH = 16, H = 224, SEA = 22;
  const AIR = 0, MOSS = 1, DIRT = 2, STONE = 3, SAND = 4, WATER = 5, LOG = 6, LEAF = 7;
  const MINERALS=Object.freeze(Object.fromEntries([
    [11,840,'煤炭','coal','#303139'],[12,841,'粗铁矿','raw iron','#b58769'],[13,842,'粗金矿','raw gold','#e4b843'],[14,843,'水晶','crystal','#8bd5e7'],
    [82,844,'紫水晶碎片','amethyst shard','#aa70d1'],[83,845,'钻石','diamond','#b1e9ef'],[84,846,'红宝石','ruby','#cc3b61'],[85,847,'绿宝石','emerald','#40bb79'],[86,848,'蓝宝石','sapphire','#4a78d7']
  ].map(([block,id,name,en,color])=>[block,Object.freeze({block,id,name,en,color})])));
  const mineralDrop=id=>MINERALS[id]?.id||id;
  const COAL = 11, IRON = 12, GOLD = 13, CRYSTAL = 14, SNOW = 15;
  const GLASS = 50, LAMP = 59;                    // 第一批建筑方块（PRD FR-019）用 50–59；20–49 留给工具和物品
  const SHAPED = id => (id>=834&&id<=838)|| (id>=620&&id<=622)||(id>=670&&id<=673)|| Transit.relay(id)||id===Transit.RAIL||Railgun.isBlock(id) || id === 299 || id === 55 || id === 179 || PLANTS[id] !== undefined || (id >= 160 && id <= 175) || (id >= 60 && id <= 75) || (id >= 184 && id <= 195) || (id >= 200 && id <= 243) || (id >= 248 && id <= 255) || (id >= 680 && id <= 687) || (id >= 690 && id <= 739);      // 680–687：另外几种床，690–739：染了色的床。不是整格的方块：门、窗、床、花、浆果丛、树苗、告示牌（PRD FR-18/19），外形见 meshChunk 里的 shape()
  // 新植物（farm.js 管种植和生长）：贴图 61、62 两格各切成四小块（qx、qy：第几列、第几行），一小块是一种花或一截茎叶。
  // stem：下面绿茎的高度（借用花那一格贴图的下半截）；top：整株的高度，可以超过一格（向日葵）。
  const PLANTS = {
    849:{name:'远古蕨',tile:31,full:true,stem:0,top:1.2,ancient:true},
    850:{name:'苏铁',tile:31,full:true,stem:0,top:1.9,ancient:true},
    851:{name:'木贼',tile:31,full:true,stem:0,top:1.6,ancient:true},
    310:{name:'赤灵芝',tile:87,full:true,stem:0,top:.55},
    311:{name:'霜雪莲',tile:88,full:true,stem:0,top:.65},
    312:{name:'紫露草',tile:89,full:true,stem:0,top:.8},
    77: { name: '玫瑰', tile: 61, qx: 0, qy: 0, stem: 0.45, top: 0.9 },
    78: { name: '向日葵', tile: 61, qx: 1, qy: 0, stem: 0.8, top: 1.4 },
    79: { name: '百合', tile: 61, qx: 0, qy: 1, stem: 0.45, top: 0.95 },
    87: { name: '水仙', tile: 61, qx: 1, qy: 1, stem: 0.4, top: 0.85 },
    88: { name: '油菜花', tile: 62, qx: 0, qy: 0, stem: 0, top: 0.95 },
    89: { name: '竹子', tile: 62, qx: 1, qy: 0, stem: 0, top: 1 },
    99: { name: '幼苗', tile: 62, qx: 0, qy: 1, stem: 0, top: 0.45 },
    116: { name: '红蘑菇', tile: 69, qx: 0, qy: 0, stem: 0, top: 0.5 }, 117: { name: '棕蘑菇', tile: 69, qx: 1, qy: 0, stem: 0, top: 0.5 },
    118: { name: '白蘑菇', tile: 69, qx: 0, qy: 1, stem: 0, top: 0.5 }, // 原来还有黄蘑菇（179），编号让给了篝火
  };
  for(let i=0;i<6;i++){
    if(i>=3)PLANTS[310+i]={name:['月华花','金线参','碧心草'][i-3],tile:87+i,full:true,stem:0,top:[.85,.65,.7][i-3]};
    for(let j=0;j<2;j++)PLANTS[330+i*2+j]={...PLANTS[310+i],name:PLANTS[310+i].name+(j?'·生长期':'·幼苗'),tile:93+Math.floor(i/2),quadrant:[j,i%2],top:PLANTS[310+i].top*(j?.65:.3)};
  }
  for(const d of HerbGrades.list){PLANTS[d.id]={name:d.name,tile:d.tile,full:true,stem:0,top:d.top};for(const [phase,id] of [d.young,d.growing].entries())PLANTS[id]={...PLANTS[d.id],name:d.name+(phase?'·生长期':'·幼苗'),tile:106,quadrant:[phase,d.family],top:d.top*(phase?.65:.3)};}
  const FLOWER_BUDS = { 68: 650, 69: 651, 70: 652, 77: 653, 78: 654, 79: 655, 87: 656, 88: 657 }; // 种下的花：幼苗(99) → 花苞 → 盛开；花苞贴图在 125、126 格（flower-art.js）
  Object.values(FLOWER_BUDS).forEach((id, i) => { PLANTS[id] = { name: ['红花', '黄花', '蓝花', '玫瑰', '向日葵', '百合', '水仙', '油菜花'][i] + '·花苞', tile: 125 + (i >> 2), qx: i & 1, qy: i >> 1 & 1, stem: .32, top: .64 }; });
  const GRANITE = 154, MARBLE = 155, QUARTZ = 156, SLATE = 157, COBBLE = 158; // 更多天然岩石（贴图 64–68）
  const PUMPKIN = 119, MELON = 143, CHERRY_LEAF = 144, APPLE_LEAF = 145, MANGO_LEAF = 152, MUSHROOMS = [116, 117, 118], CAMPFIRE = 179; // 南瓜、西瓜（整格方块）；樱花、苹果、芒果树的树冠
  const BANANA_LEAF = 159, GRAPE_VINE = 176, LYCHEE_LEAF = 199; // 香蕉树、荔枝树的树冠，和长在草地上的葡萄藤
  const SLIME = 183; // 粘液方块：史莱姆掉落，踩上去会弹起来（game.js）
  const FARMLAND = 98, WILD_FLOWERS = [68, 69, 70, 77, 78, 79, 87, 88];
  for(const d of Cereals.list)for(const [id,tile,label,top] of [[d.id,d.tile,'',d.id===432?1.3:d.id===433?1.15:d.top],[d.young,d.youngTile,'·幼苗',.3],[d.growing,d.tallTile,'·高苗',.56],[d.bud,d.growingTile,'·青穗',d.id===432?1.1:d.id===433?1:.85]])PLANTS[id]={name:d.name+label,tile,full:true,stem:0,top};
  for(let i=0;i<6;i++)PLANTS[740+i]={...PLANTS[310+i],name:PLANTS[310+i].name+"·花苞",top:PLANTS[310+i].top*.8};
  for(const d of HerbGrades.list)PLANTS[d.bud]={...PLANTS[d.id],name:d.name+"·花苞",top:d.top*.8};
  PLANTS[760]={...PLANTS[99],name:"高苗",top:.65};
  const FRUIT_BUDS={119:761,143:762};
  for(const [id,name] of [[761,"南瓜·幼果"],[762,"西瓜·幼果"]])PLANTS[id]={...PLANTS[99],name};
  for(let i=0;i<3;i++)PLANTS[763+i]={...PLANTS[89],name:["竹笋","幼竹","青竹"][i],stem:0,top:[.22,.55,1.25][i]};
  const FLOWER_STAGES=Object.fromEntries(Object.entries(FLOWER_BUDS).map(([id,bud],i)=>{
    const single=766+i;PLANTS[single]={...PLANTS[id],name:(PLANTS[id]?.name||({68:'红花',69:'黄花',70:'蓝花'})[id])+'·初花',top:PLANTS[id]?.top||.7};
    return [id,[760,bud,single,+id]];
  }));
  for(const d of Trees.list)d.stages.forEach((id,i)=>{PLANTS[id]={name:d.name+["树苗","·幼树","·生长中"][i],tile:31,full:true,top:[2.05,3.1,d.shape==='cone'?8:d.shape==='vine'?3:6][i]};});
  const PASS = new Set([849,850,851,...Trees.list.flatMap(d=>d.stages),...Object.values(FLOWER_STAGES).map(s=>s[2]),761,762,763,764,765,760,...Array.from({length:20},(_,i)=>740+i),610,650,651,652,653,654,655,656,657,...Cereals.list.flatMap(d=>[d.id,d.young,d.growing]),...HerbGrades.list.flatMap(d=>[d.id,d.young,d.growing]),313,314,315,...Array.from({length:12},(_,i)=>330+i),310,311,312,62, 63, 68, 69, 70, 71, 72, 73, 74, 75, 77, 78, 79, 87, 88, 89, 99, 116, 117, 118, 179]); // 可以走过去的：打开的门、植物、告示牌
  const FRUIT_TREES = { // 结果的树冠：叶子和普通树一样画成镂空的叶丛，果子是挂在下面的立体果实（贴图 140 是果皮，颜色在顶点上）
    145: { n: [1, 2], r: [.075, .075, .075], top: [.55, .62, .18], mid: [.82, .14, .1], blush: [.62, .06, .06], leaf: [.95, 1, .9] },     // 苹果：圆、红，顶上带点黄绿
    152: { n: [1, 3], r: [.07, .115, .06], top: [.42, .58, .16], mid: [.98, .7, .14], blush: [.93, .38, .12], leaf: [.78, .9, .74] },  // 芒果：长圆、一头尖，青黄到橙、向阳面一抹红
    176: { n: [1, 2], bunch: true, r: [.027, .03, .027], top: [.44, .22, .5], mid: [.32, .12, .42], blush: [.22, .1, .34], leaf: [.88, 1, .78] }, // 葡萄：一串串紫葡萄（一颗颗小圆珠堆成倒锥形），中间一根木质藤
    199: { n: [2, 4], r: [.04, .045, .04], top: [.72, .16, .14], mid: [.86, .2, .17], blush: [.6, .08, .1], leaf: [.82, .95, .8] },   // 荔枝：小、红、一串几颗
  };
  const seeRaw = id => id === 53 || id === LEAF || id === CHERRY_LEAF || !!FRUIT_TREES[id] || id === BANANA_LEAF || id === PUMPKIN || id === MELON || id === GLASS || !!GLASS_TINT[id] || SHAPED(id); // 看得穿的方块：不挡后面的面，也不算“头顶有遮挡”
  const SEE = new Int8Array(2048).fill(-1); // 建网格时每个面都要问好几次，结果按方块编号记下来（第一次问到时才算，那时所有方块都已经登记好了）
  const see = id => { if (!(id >= 0 && id < 2048)) return seeRaw(id); let v = SEE[id]; if (v < 0) v = SEE[id] = seeRaw(id) ? 1 : 0; return v === 1; };
  // id -> [顶面, 侧面, 底面] 在贴图集里的格子号
  const BLOCKS = [
    null,
    { name: '草地', tiles: [0, 1, 2] },
    { name: '泥土', tiles: [2, 2, 2] },
    { name: '岩石', tiles: [3, 3, 3] },
    { name: '沙子', tiles: [4, 4, 4] },
    { name: '水', tiles: [5, 5, 5] },
    { name: '树干', tiles: [7, 6, 7] },
    { name: '树叶', tiles: [8, 8, 8] },
    { name: '木板', tiles: [9, 9, 9] },
    { name: '红砖', tiles: [10, 10, 10] },
    { name: '石砖', tiles: [11, 11, 11] },
    { name: '煤矿', tiles: [12, 12, 12] },
    { name: '铁矿', tiles: [13, 13, 13] },
    { name: '金矿', tiles: [14, 14, 14] },
    { name: '晶矿', tiles: [15, 15, 15] },
    { name: '雪块', tiles: [16, 16, 16] },
  ];
  [['玻璃', 17], ['砂岩', 18], ['磨光石', 19], ['茅草', 20], ['雪砖', 21], ['屋瓦', 22], ['铁块', 23], ['金块', 24], ['晶块', 25], ['灯', 26]]
    .forEach(([name, t], i) => { BLOCKS[50 + i] = { name, tiles: [t, t, t] }; });
  // 60–73 家居与植物：门（关·横/关·竖/开·横/开·竖）、窗（横/竖）、床（东西向/南北向）、红黄蓝花、浆果丛（有果/摘过）、树苗
  [['门', 27], ['门', 27], ['门', 27], ['门', 27], ['窗', 17], ['窗', 17], ['床', 28], ['床', 28], ['红花', 29], ['黄花', 29], ['蓝花', 29], ['浆果丛', 30], ['浆果丛', 128], ['树苗', 31]]
    .forEach(([name, t], i) => { BLOCKS[60 + i] = { name, tiles: [t, t, t] }; });
  BLOCKS[74] = BLOCKS[75] = { name: '告示牌', tiles: [46, 46, 46] };   // 74 牌面朝南北，75 朝东西
  BLOCKS[76] = { name: '箱子', tiles: [45, 45, 45] };
  for (const id in PLANTS) BLOCKS[id] = { name: PLANTS[id].name, tiles: [PLANTS[id].tile, PLANTS[id].tile, PLANTS[id].tile] };
  [['花岗岩', 64], ['大理石', 65], ['石英石', 66], ['石板岩', 67], ['鹅卵石', 68]].forEach(([name, t], i) => { BLOCKS[GRANITE + i] = { name, tiles: [t, t, t] }; });
  BLOCKS[CAMPFIRE] = { name: '篝火', tiles: [6, 6, 6] }; // 一圈石头围着两根交叉的木柴；点着以后的火苗是 farm.js 另外画的
  BLOCKS[PUMPKIN] = { name: '南瓜', tiles: [71, 70, 71] }; BLOCKS[MELON] = { name: '西瓜', tiles: [73, 72, 73] };
  BLOCKS[CHERRY_LEAF] = { name: '樱花', tiles: [74, 74, 74] }; BLOCKS[APPLE_LEAF] = { name: '苹果树叶', tiles: [75, 75, 75] }; BLOCKS[MANGO_LEAF] = { name: '芒果树叶', tiles: [76, 76, 76] };
  BLOCKS[SLIME] = { name: '粘液方块', tiles: [77, 77, 77] };
  BLOCKS[BANANA_LEAF] = { name: '香蕉树叶', tiles: [78, 78, 78] }; BLOCKS[GRAPE_VINE] = { name: '葡萄藤', tiles: [79, 79, 79] }; BLOCKS[LYCHEE_LEAF] = { name: '荔枝树叶', tiles: [80, 80, 80] };
  BLOCKS[833]={name:'香蕉茎干',tiles:[164,163,164]};
  BLOCKS[FARMLAND] = { name: '耕地', tiles: [63, 2, 2] }; // 顶面是翻过的土，侧面和底面是泥土
  BLOCKS[96] = { name: '荧光玻璃', tiles: [47, 47, 47] }; BLOCKS[97] = { name: '冰灯', tiles: [48, 48, 48] }; // 怪物掉落做的两种发亮的装饰方块（自己亮，不照亮周围）
  // 280–286 无框彩色玻璃：共用一张近白的贴图（81），颜色乘在顶点色上，画进单独的半透明网格（meshChunk 的 glass）。
  // 287 岩浆（不挡路，像水一样流，碰到会烫伤，见 blast.js）、288 炸药、289 熔炉。0–255 已经用满，区块数据改成 Uint16Array。
  const GLASS_TINT = { 280: [1, 1, 1], 281: [.78, .52, .3], 282: [.55, .78, 1], 283: [1, .62, .78], 284: [.58, .95, .66], 285: [1, .86, .38], 286: [.74, .58, 1] };
  const LAVA = 287, TNT = 288, FURNACE = 289;
  ['无框玻璃', '茶色玻璃', '天蓝玻璃', '粉色玻璃', '薄荷玻璃', '琥珀玻璃', '紫色玻璃'].forEach((name, i) => { BLOCKS[280 + i] = { name, tiles: [81, 81, 81] }; });
  BLOCKS[LAVA] = { name: '岩浆', tiles: [82, 82, 82] }; BLOCKS[TNT] = { name: '炸药', tiles: [83, 84, 83] }; BLOCKS[FURNACE] = { name: '熔炉', tiles: [85, 86, 85] };
  for(let i=0;i<6;i++)BLOCKS[600+i]={name:'量子中继器',tiles:[65,48,65]};BLOCKS[610]={name:'铁轨',tiles:[65,8,65]};BLOCKS[611]={name:'货运车厢',tiles:[8,45,65]};for(const [id,name] of [[620,'执行器'],[621,'触发器'],[622,'侦测器']])BLOCKS[id]={name,tiles:[123,123,123]};BLOCKS[612]={name:'发动机',tiles:[67,65,67]};
  for(const t of Railgun.tiers)for(let i=0;i<6;i++)BLOCKS[Railgun.secondaryId(t.base+i)]=BLOCKS[t.base+i]={name:t.name+'量子轨道炮',tiles:[65,67,65]};
  BLOCKS[299]={name:'铸币机',tiles:[23,24,23]};
  PASS.add(LAVA);
  // 80–86 矿物与宝石（地下生成），90–95 不同颜色的建材（合成）
  const OBSIDIAN = 80, CALCITE = 81, AMETHYST = 82, DIAMOND = 83, RUBY = 84, EMERALD = 85, SAPPHIRE = 86;
  [['黑曜石', 32], ['方解石', 33], ['紫水晶', 34], ['钻石矿', 35], ['红宝石矿', 36], ['绿宝石矿', 37], ['蓝宝石矿', 38]]
    .forEach(([name, t], i) => { BLOCKS[80 + i] = { name, tiles: [t, t, t] }; });
  [['水泥块', 39], ['黄砖', 40], ['深色砖', 41], ['浅色木板', 42], ['深色木板', 43], ['红木板', 44]]
    .forEach(([name, t], i) => { BLOCKS[90 + i] = { name, tiles: [t, t, t] }; });
  const WOODS=[
    {name:'oak',cn:'橡木',log:6,plank:8,door:60,chest:76,bark:6,end:7,doorTile:27,chestTile:45},
    {name:'birch',cn:'白桦',log:180,plank:93,door:184,chest:196,bark:49,end:50,doorTile:51,chestTile:52},
    {name:'walnut',cn:'胡桃',log:181,plank:94,door:188,chest:197,bark:53,end:54,doorTile:55,chestTile:56},
    {name:'cedar',cn:'雪松',log:182,plank:95,door:192,chest:198,bark:57,end:58,doorTile:59,chestTile:60}
  ];
  // 门：base+0 / +1 是关着的两个朝向，+2 / +3 是开着、门板靠低的一侧；248–255 是开着、门板靠高的一侧（每种木材两个，见 doorR）
  const doorBase=id=>id>=60&&id<=63?60:id>=184&&id<=195?id-(id-184)%4:id>=248&&id<=255?WOODS[(id-248)>>1].door:0;
  const isChest=id=>WOODS.some(w=>w.chest===id);
  WOODS.forEach((w,i)=>{
    BLOCKS[w.log]={name:w.cn+'原木',tiles:[w.end,w.bark,w.end]};
    for(let k=0;k<4;k++)BLOCKS[w.door+k]={name:w.cn+'门',tiles:[w.doorTile,w.doorTile,w.doorTile]};
    PASS.add(w.door+2);PASS.add(w.door+3);
    w.doorR=248+i*2;for(let k=0;k<2;k++){BLOCKS[w.doorR+k]={name:w.cn+'门',tiles:[w.doorTile,w.doorTile,w.doorTile]};PASS.add(w.doorR+k);}
    w.chestSide=132+i*2;w.chestTop=133+i*2; // 侧面（没有锁扣）和顶面：chest-art.js 从正面派生
    BLOCKS[w.chest]={name:w.cn+'箱子',tiles:[w.chestTop,w.chestTile,BLOCKS[w.plank].tiles[0]]};
    w.ladder=160+i*4;for(let k=0;k<4;k++){BLOCKS[w.ladder+k]={name:w.cn+'爬梯',tiles:[...BLOCKS[w.plank].tiles]};PASS.add(w.ladder+k);}
    w.stairs=200+i*4;w.slab=216+i;w.fence=220+i;w.inverted=224+i*4;w.upperSlab=240+i;w.doubleSlab=244+i;
    for(const id of [w.stairs,w.stairs+1,w.stairs+2,w.stairs+3,w.slab,w.fence,w.inverted,w.inverted+1,w.inverted+2,w.inverted+3,w.upperSlab,w.doubleSlab])BLOCKS[id]={name:w.cn+(id<216?'楼梯':id<220?'台阶':'栅栏'),tiles:[...BLOCKS[w.plank].tiles]};
  });
  // Broad, softly warped forest patches; occasional compatible companion trees.
  function forestAt(x,z){
    const zone=climateAt(x,z),h=heightAt(x,z),patch=hash(Math.floor((x+18*vnoise(x/100,z/100,451))/64),Math.floor((z+18*vnoise(x/100,z/100,452))/64),449);
    const pool=zone===0?[[180,7],[182,7],[6,145]]:zone===2?(h<SEA+7?[[833,159],[6,152],[6,199]]:[[6,152],[6,199],[6,7]]):h>32?[[181,7],[6,7],[180,7]]:[[6,7],[6,144],[6,145],[181,7]];
    let i=Math.min(pool.length-1,Math.floor(patch*pool.length));
    if(hash(x,z,450)<.09)i=(i+1)%pool.length;
    const [log,leaf]=pool[i];return {log,leaf};
  }
  const woodLogAt=(x,z)=>forestAt(x,z).log;
  for(const [id,name,tile] of [[834,'仙人掌',163],[835,'龙舌兰',163],[836,'枯灌木',6],[837,'仙人掌群',163],[838,'仙人球',163]]){BLOCKS[id]={name,tiles:[tile,tile,tile]};PASS.add(id);}
  const LOGS=new Set([6,833,...WOODS.map(w=>w.log)]);
  // 床：每种一对 id（东西向、南北向），床架用那种木头的木板贴图；被褥：普通床是亚麻床单+被子（142–144），羊毛床是厚羊毛毯（145–146，bed-materials.js）
  // 被子染色：床 + 一朵花 合成同款床、被子换成花的颜色。5 种床 × 5 种颜色，编号 690–739（每张一对）；被子贴图 147–151（亚麻）、152–156（羊毛）
  const BED_KINDS=[{id:66,ns:67,wood:0,en:'bed'},{id:680,ns:681,wood:1,en:'birch bed'},{id:682,ns:683,wood:2,en:'walnut bed'},{id:684,ns:685,wood:3,en:'cedar bed'},{id:686,ns:687,wood:0,wool:true,en:'wool bed'}];
  const BED_COLORS=[{flower:68,cn:'红色',en:'red'},{flower:69,cn:'黄色',en:'yellow'},{flower:70,cn:'蓝色',en:'blue'},{flower:77,cn:'粉色',en:'pink'},{flower:79,cn:'白色',en:'white'}];
  const BEDS=BED_KINDS.map(k=>({...k,color:-1}));
  BED_KINDS.forEach((k,ki)=>BED_COLORS.forEach((c,ci)=>{const id=690+(ki*5+ci)*2;BEDS.push({id,ns:id+1,wood:k.wood,wool:k.wool,color:ci,base:k.id,flower:c.flower,en:c.en+' '+k.en,cn:c.cn});}));
  for(const e of BEDS){const w=WOODS[e.wood];e.frame=BLOCKS[w.plank].tiles[0];e.linen=e.wool?145:142;e.quilt=e.color<0?(e.wool?146:143):(e.wool?152:147)+e.color;e.piping=e.wool?145:144;
    if(e.id!==66){const name=(e.cn||'')+(e.wool?'羊毛床':e.wood?w.cn+'床':'床');BLOCKS[e.id]={name,tiles:[28,28,28]};BLOCKS[e.ns]={name,tiles:[28,28,28]};}}
  const bedOf=id=>BEDS.find(e=>e.id===id||e.ns===id),isBed=id=>!!bedOf(id);
  const VINE=670,VINE_DIRS=[[0,0,1],[-1,0,0],[0,0,-1],[1,0,0]],vineInfo=id=>id>=VINE&&id<VINE+4?{dir:id-VINE,normal:VINE_DIRS[id-VINE]}:null; // 花藤：贴在墙外面的一片开花的藤，四个朝向和梯子一样
  for(let k=0;k<4;k++){BLOCKS[VINE+k]={name:'花藤',tiles:[127,127,127]};PASS.add(VINE+k);}
  function vineSupported(get,x,y,z,info=vineInfo(get(x,y,z))){if(!info)return false;const n=info.normal,b=get(x-n[0],y,z-n[2]);return !!b&&b!==5&&!SHAPED(b);}
  const ladderInfo=id=>id>=160&&id<=175?{wood:Math.floor((id-160)/4),dir:(id-160)%4,normal:[[0,0,1],[-1,0,0],[0,0,-1],[1,0,0]][(id-160)%4]}:null;
  function ladderSupported(get,x,y,z,info=ladderInfo(get(x,y,z))){if(!info)return false;const n=info.normal,b=get(x-n[0],y,z-n[2]);return !!b&&b!==5&&!SHAPED(b);}
  const stairInfo=id=>id>=200&&id<=215?{wood:Math.floor((id-200)/4),dir:(id-200)%4,up:false}:id>=224&&id<=239?{wood:Math.floor((id-224)/4),dir:(id-224)%4,up:true}:null;
  const slabInfo=id=>id>=216&&id<=219?{wood:id-216,half:0}:id>=240&&id<=243?{wood:id-240,half:1}:id>=244&&id<=247?{wood:id-244,half:2}:null;
  // Local collision boxes are also used for mesh construction and targeting.
  // Roof tiles share a height profile for rendering, collision and selection.
  function roofHeight(get,x,y,z,u,v){
    if(get(x,y+1,z)===55)return 1;
    const high=[];
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])if(get(x+dx,y+1,z+dz)===55)high.push(dx===1?u:dx===-1?1-u:dz===1?v:1-v);
    if(high.length)return Math.max(.04,Math.min(...high));
    for(const [dx,dz] of [[1,1],[1,-1],[-1,1],[-1,-1]])if(get(x+dx,y+1,z+dz)===55)return Math.max(.04,Math.min(dx===1?u:1-u,dz===1?v:1-v));
    return 1;
  }
  function shapeBoxes(id,get=()=>0,x=0,y=0,z=0){
    if(Transit.relay(id)||id===610)return Transit.parts(id,get,x,y,z).map(q=>{if(!q[8]&&!q[9])return q;const cx=(q[0]+q[3])/2,cy=(q[1]+q[4])/2,cz=(q[2]+q[5])/2,c=Math.cos(q[8]||0),s=Math.sin(q[8]||0),cp=Math.cos(q[9]||0),sp=Math.sin(q[9]||0),points=[];for(const xx of [q[0],q[3]])for(const yy of [q[1],q[4]])for(const zz of [q[2],q[5]]){const dx=xx-cx,dy=yy-cy,dz=(zz-cz)*cp-dy*sp;points.push([cx+dx*c+dz*s,cy+dy*cp+(zz-cz)*sp,cz-dx*s+dz*c]);}return [0,1,2].map(a=>Math.min(...points.map(p=>p[a]))).concat([0,1,2].map(a=>Math.max(...points.map(p=>p[a]))));});
    if(Railgun.isBlock(id))return Railgun.parts(id);
    if(id===299)return [[.08,0,.08,.92,.18,.92],[.15,.18,.15,.3,.9,.85],[.7,.18,.15,.85,.9,.85],[.12,.82,.12,.88,1,.88],[.42,.48,.35,.58,.84,.65],[.3,.33,.25,.7,.48,.75],[.25,.18,.25,.75,.28,.75]];
    if(id===55){const out=[];for(let a=0;a<8;a++)for(let b=0;b<8;b++)out.push([a/8,0,b/8,(a+1)/8,Math.max(roofHeight(get,x,y,z,a/8,b/8),roofHeight(get,x,y,z,(a+1)/8,(b+1)/8)),(b+1)/8]);return out;}

    const vine=vineInfo(id);if(vine){let q=[0,0,0,1,1,.06];for(let i=0;i<vine.dir;i++)q=[1-q[5],q[1],q[0],1-q[2],q[4],q[3]];return [q];}
    const ladder=ladderInfo(id);
    if(ladder){const boxes=[[.18,0,.04,.26,1,.14],[.74,0,.04,.82,1,.14]];for(const h of [.12,.37,.62,.87])boxes.push([.22,h,.06,.78,h+.075,.16]);
      return boxes.map(q=>{for(let i=0;i<ladder.dir;i++)q=[1-q[5],q[1],q[0],1-q[2],q[4],q[3]];return q;});}
    const stair=stairInfo(id);
    if(stair){
      const dirs=[[0,-1],[1,0],[0,1],[-1,0]],d=dirs[stair.dir];
      const front=stairInfo(get(x+d[0],y,z+d[1])),back=stairInfo(get(x-d[0],y,z-d[1]));
      const compatible=n=>n&&n.up===stair.up&&(n.dir%2!==stair.dir%2);
      const half=dir=>[[0,0,1,.5],[.5,0,1,1],[0,.5,1,1],[0,0,.5,1]][dir];
      const sideClear=n=>{const v=dirs[n.dir],other=stairInfo(get(x-v[0],y,z-v[1]));return !other||other.dir!==stair.dir||other.up!==stair.up;};
      let parts=[half(stair.dir)];
      if(compatible(front)&&sideClear(front)){
        const a=half(stair.dir),b=half(front.dir);parts=[[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])]];
      }else if(compatible(back)){
        const a=half(stair.dir),b=half(back.dir);parts=[];
        for(const qx of [0,.5])for(const qz of [0,.5])if((qx>=a[0]&&qx<a[2]&&qz>=a[1]&&qz<a[3])||(qx>=b[0]&&qx<b[2]&&qz>=b[1]&&qz<b[3]))parts.push([qx,qz,qx+.5,qz+.5]);
      }
      const boxes=[[0,0,0,1,.5,1],...parts.map(q=>[q[0],.5,q[1],q[2],1,q[3]])];
      return stair.up?boxes.map(q=>[q[0],1-q[4],q[2],q[3],1-q[1],q[5]]):boxes;
    }
    const slab=slabInfo(id);
    if(slab)return [[0,slab.half===1?.5:0,0,1,slab.half===0?.5:1,1]];
    if(id>=220&&id<=223){const boxes=[[.375,0,.375,.625,1,.625]];
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const b=get(x+dx,y,z+dz);if(!b||b===5||PASS.has(b)||SHAPED(b)&&!(b>=220&&b<=223))continue;
        for(const h of [.3,.7])boxes.push(dx?[dx>0?.5:0,h,.43,dx>0?1:.5,h+.14,.57]:[.43,h,dz>0?.5:0,.57,h+.14,dz>0?1:.5]);}
      return boxes;
    }
    return [[0,0,0,1,1,1]];
  }
  // Player-only vegetation volumes: keep PASS unchanged for farming and world generation.
  function plantCollisionBox(id){
    const plant=PLANTS[id];
    if(plant)return [.22,0,.22,.78,Math.max(.18,plant.top||1),.78];
    if(id>=68&&id<=75)return [.2,0,.2,.8,id>=73?1.4:.8,.8];
    if(id>=834&&id<=838)return [.15,0,.15,.85,id===837?3:id===834?1.5:.65,.85];
    return null;
  }
  const CAVE = 0.075;       // 洞穴粗细
  // Bed half boxes: length runs along +x; the head half includes a small raised pillow.
  function bedParts(head,ns=false,e=BEDS[0]){ // e：哪种床（床架和被褥的贴图）
    const lo=head?0:.081,hi=head?.919:1;
    const q=[[lo,.20,.06,hi,.31,.94,9],[lo,.31,.07,hi,.45,.93,87],
      [lo,.30,.04,hi,.34,.07,89],[lo,.30,.93,hi,.34,.96,89]];
    const end=head?.90:.02;
    for(const z of [.08,.80])q.push([end,0,z,end+.08,.25,z+.12,9]);
    q.push([head?.92:0,.25,.04,head?1:.08,head?.73:.43,.96,9]);
    if(head){
      q.push([0,.45,.06,.45,.50,.94,88],[.32,.49,.06,.46,.525,.94,87]);
      q.push([.52,.45,.18,.88,.49,.82,87],[.54,.49,.20,.86,.56,.80,87],[.57,.56,.23,.83,.575,.77,87]);
    }else q.push([.07,.45,.06,1,.50,.94,88]);
    const tile=t=>t===9?e.frame:t===87?e.linen:t===88?e.quilt:t===89?e.piping:t;
    return (ns?q.map(([a,b,c,d,e2,f,t])=>[c,b,a,f,e2,d,t]):q).map(r=>[...r.slice(0,6),tile(r[6])]);
  }
  const ATLAS_TILES = 165; // 147–156：染色的被子； 142–144：床单、被子、滚边，145–146：羊毛床的毯子（bed-materials.js，以前用 87–89 和药材贴图撞了）； 140：果皮、141：芭蕉叶（fruit-skin.js）； 132–139：四种箱子的侧面和顶面（chest-art.js）； // 127：花藤（flower-vine.js）；128：摘过的浆果丛；129–130：浆果丛俯视；131：花底下一圈叶子（berry-bush.js） // 124–126：程序画的花朵和花苞（flower-art.js） // 贴图集 108 格，96–106 为年份药材及幼苗

  // ---- 噪声 / 地形 ----
  function hash(x, z, s) {
    let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(s, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, z, s) {
    const xi = Math.floor(x), zi = Math.floor(z);
    let fx = x - xi, fz = z - zi;
    fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
    const a = hash(xi, zi, s), b = hash(xi + 1, zi, s), c = hash(xi, zi + 1, s), d = hash(xi + 1, zi + 1, s);
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  }
  function vnoise3(x, y, z, s) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), h = (a, b, c) => hash(a + b * 8191, c, s);
    let fx = x - xi, fy = y - yi, fz = z - zi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), fx), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), fx), fy),
      l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), fx), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), fx), fy), fz);
  }
  // v1–5 terrain is immutable; v6 keeps the same deep noise network but
  // protects the surface with an unbroken roof. Entrances are rare hillside adits.
  function caveAt(x,y,z,v=GEN,h,passages){
    if(v<6){
      if(y<2||Math.abs(vnoise3(x/14,y/9,z/14,31)-.5)>=CAVE)return false;
      return Math.abs(vnoise3(x/14,y/9,z/14,32)-.5)<CAVE;
    }
    if(y<2)return false;
    h=h??heightAt(x,z,v);
    // Keep a two-block floor beneath access passages, including intersections
    // with the noise caves, so the route does not become an unexpected shaft.
    const corridors=passages||cavePassages(x,z);
    for(const py of corridors){const floor=Math.floor(py-2.15);if(y>=floor-1&&y<=floor)return false;}
    if(corridors.some(py=>Math.abs(y+.5-py)<1.65))return true;
    return deepCaveAt(x,y,z,h);
  }
  function cavePassages(x,z){
    const rx=Math.floor(x/96),rz=Math.floor(z/96),passages=[];
    for(let a=rx-1;a<=rx+1;a++)for(let b=rz-1;b<=rz+1;b++){
      const e=caveEntrance(a,b);if(!e)continue;
      const dx=e.end[0]-e.start[0],dz=e.end[2]-e.start[2],t=((x+.5-e.start[0])*dx+(z+.5-e.start[2])*dz)/(dx*dx+dz*dz);
      if(t<0||t>1.04)continue;
      const px=e.start[0]+dx*t,pz=e.start[2]+dz*t;
      if((x+.5-px)**2+(z+.5-pz)**2<1.65**2)passages.push(e.start[1]+(e.end[1]-e.start[1])*t);
    }
    return passages;
  }
  function deepCaveAt(x,y,z,h){
    const depth=h-y;if(y<2||depth<11)return false;
    const width=.062*Math.min(1,(depth-10)/4);
    return Math.abs(vnoise3(x/14,y/9,z/14,31)-.5)<width&&Math.abs(vnoise3(x/14,y/9,z/14,32)-.5)<width;
  }
  const caveEntranceCache=new Map();
  function caveEntrance(rx,rz){
    const key=rx+','+rz;if(caveEntranceCache.has(key))return caveEntranceCache.get(key);
    caveEntranceCache.set(key,null);
    if(hash(rx,rz,17101)>.22)return null;
    // Select a genuinely steep slope. Flat grassland, beaches and snow plains
    // never become shafts; the floor at the mouth meets the lower hillside.
    let best=null;
    for(let dz=16;dz<80;dz+=8)for(let dx=16;dx<80;dx+=8){
      const x=rx*96+dx,z=rz*96+dz,h=heightAt(x,z,6);
      if(h<SEA+8||h>H-24||inVillage(x,z))continue;
      for(const [ux,uz]of [[1,0],[-1,0],[0,1],[0,-1]]){
        const rise=heightAt(x+ux*4,z+uz*4,6)-h;
        if(rise>=4&&(!best||rise>best.rise))best={x,z,h,ux,uz,rise};
      }
    }
    if(!best)return null;
    const {x,z,h,ux,uz}=best,start=[x+.5,h+2.5,z+.5];let end=null,score=Infinity;
    // End the gently descending passage inside an existing deep cave, never
    // in a disconnected blind pit. At most one block down per three forward.
    for(let forward=22;forward<=30;forward+=2)for(let side=-4;side<=4;side+=2)for(let down=5;down<=8;down++){
      const ex=x+ux*forward-uz*side,ez=z+uz*forward+ux*side,ey=h+2-down,eh=heightAt(ex,ez,6);
      if(eh-ey<15||!deepCaveAt(ex,ey,ez,eh))continue;
      // Beyond the mouth the roof must rise above the passage. Reject
      // routes that reopen as trenches on the far side of a ridge.
      let roofed=true;for(let t=.25;t<=1;t+=.125){const px=x+(ex-x)*t,pz=z+(ez-z)*t,py=start[1]+(ey+.5-start[1])*t;if(heightAt(px,pz,6)<py+3){roofed=false;break;}}
      if(!roofed)continue;
      const cost=forward+Math.abs(side)*2+down;if(cost<score){end=[ex+.5,ey+.5,ez+.5];score=cost;}
    }
    const entry=end?{start,end}:null;caveEntranceCache.set(key,entry);return entry;
  }
  function alpineRise(x,z){
    if(z>-640)return 0;
    const rx=Math.floor(x/384),rz=Math.floor(z/384);let rise=0;
    for(let a=rx-1;a<=rx+1;a++)for(let b=rz-1;b<=rz+1;b++){
      const px=a*384+96+hash(a,b,12001)*192,pz=b*384+96+hash(a,b,12002)*192;
      if(pz>-760)continue;
      const dx=x-px,dz=z-pz,angle=Math.atan2(dz,dx),radius=105+hash(a,b,12003)*40;
      const distance=Math.hypot(dx,dz)*(1+.14*Math.sin(angle*3+hash(a,b,12004)*6));
      const t=Math.max(0,1-Math.max(0,distance-7)/radius);
      rise=Math.max(rise,(145+hash(a,b,12005)*35)*Math.pow(t,1.35));
    }
    return rise;
  }
  function heightAt(x, z, version = GEN) {
    const n = vnoise(x / 48, z / 48, 1) * 0.6 + vnoise(x / 20, z / 20, 2) * 0.3 + vnoise(x / 8, z / 8, 3) * 0.1;
    const r = Math.max(0, vnoise(x / 90, z / 90, 13) - 0.55);          // 山脉：低频噪声超过阈值的地方隆起
    const base=Math.min(58, Math.floor(10 + n * 34 + r * r * 260));
    const natural=version>=4?Math.min(H-14,Math.floor(base+alpineRise(x,z))):base;
    const w=version>=5&&Ancient.at(x,z)&&!inVillage(x,z)?Ancient.weight(x,z):0;
    return Math.floor(natural*(1-w)+(32+vnoise(x/80,z/80,16000)*6)*w);
  }
  // 群系：0 草原 / 1 沙漠 / 2 雪原
  // ---- 生成规则的版本 ----
  // 以后每次升级都可能加新物种，但不能让新长出来的树、花、石头钻进玩家已经盖好的房子里。三条规矩：
  //   1. 旧版本保留原地形；第 4 版在远北新增高山，新手村地形继续固定。
  //   2. 新手村周围（HOME_R 格内）地表高度、植被和建筑布局固定第 1 版；第 6 版起仅未编辑区块地下采用安全覆土/新矿层，已编辑旧区块完全保留。
  //   3. 别处的区块，玩家第一次动它的时候把当时的版本记下来（World.set），以后一直按那个版本生成；没动过的区块用最新版。
  //      版本记在这个区块的改动表里：edits[区块].g = 'v2'（带个 v，免得被当成方块编号）。存档和联机都带着改动表走，不用另外传。
  // 加新物种时 GEN 加 1，生态用 v 分支、地下用 geologyVersion 分支；旧分支保持原样。
  const GEN = 8, HOME = [36, 8], HOME_R = 128; // 第 7、8 版：雪莲变稀有，一座雪山只有几株
  const homeChunk = (cx, cz) => Math.hypot(cx * 16 + 8 - HOME[0], cz * 16 + 8 - HOME[1]) < HOME_R;
  // ---- 南北气候（第 2 版起）----
  // z 是“纬度”：z 越小越靠北、越冷，z 越大越靠南、越热。出生点（z≈8）在中部。分界线大约在 z = ±160（最近 ±110、最远 ±215），被噪声弄得弯弯曲曲，不是一条直线。
  //   北方（0）：苹果树、樱花树；水仙、百合、蓝花；蘑菇多；南瓜
  //   中部（1）：草原为主；玫瑰、油菜花、红花黄花、向日葵；葡萄藤；南瓜和西瓜；少量果树和竹子
  //   南方（2）：芒果树、香蕉树、荔枝树；海滩上的大王椰子；成片的竹林（熊猫跟着竹子走）；向日葵；西瓜
  function climateAt(x, z) { const t = z / 360 + (vnoise(x / 90, z / 90, 12) - 0.5) * 0.3; return t < -0.45 ? 0 : t > 0.45 ? 2 : 1; }
  function biomeAt(x, z) { const t = vnoise(x / 140, z / 140, 11); return t > 0.62 ? 1 : t < 0.38 ? 2 : 0; } // 群系不跟气候带走：地形和村庄的位置永远不随版本变
  const ZONE_FLOWERS = [[87, 79, 70, 69], [77, 88, 68, 69, 78], [78, 78, 68, 79]];                     // 各带的野花
  const ZONE_CROWNS = [[[0.08, 145], [0.14, 144]], [[0.03, 145], [0.07, 144], [0.09, 152]], [[0.09, 152], [0.17, 159], [0.23, 199]]]; // 各带的果树：[累计比例, 树冠方块]。145 苹果 144 樱花 152 芒果 159 香蕉 199 荔枝
  function surfaceAt(x, z, h) {
    if (h <= SEA + 1) return SAND;       // 海滩
    if (h > 52) return SNOW;             // 雪线
    if (h > 44) return STONE;            // 裸岩山体
    return [MOSS, SAND, SNOW][biomeAt(x, z)];
  }
  // 岩层本身也分种类：大片的花岗岩和石板岩，窄一些的大理石带，深处偶尔有石英脉；其余是普通岩石。裸露的山体表面也照这个来
  function rockAt(x, y, z) {
    const a = vnoise3(x / 15, y / 7, z / 15, 51);
    if (a > 0.78) return GRANITE;
    if (a < 0.22) return SLATE;
    if (vnoise3(x / 11, y / 6, z / 11, 52) > 0.84) return MARBLE;
    if (y < 36 && vnoise3(x / 7, y / 4, z / 7, 53) > 0.88) return QUARTZ;
    return STONE;
  }
  function oreAt(x, y, z, v = GEN, geology) {
    if(v>=6)return layeredOreAt(x,y,z,geology||geologyAt(x,z,heightAt(x,z,v))); // 岩层里的矿：2×2×2 的小团，越稀有埋得越深
    const rock = v >= 2 ? rockAt(x, y, z) : STONE; // 第 1 版只有普通岩石
    if (y <= 4 && vnoise3(x / 6, y / 3, z / 6, 41) > 0.74) return OBSIDIAN;       // 最深处成片的黑曜石
    // 晶洞：每个 16³ 的格子里最多一个，球心在格子中部。外壳方解石、内层紫水晶、中间空心
    const gx = x >> 4, gy = y >> 4, gz = z >> 4;
    if (hash(gx + gy * 8191, gz, 43) < 0.12) {
      const cx = gx * 16 + 5 + hash(gx, gz, 44) * 6, cy = gy * 16 + 5 + hash(gx, gy, 45) * 6, cz = gz * 16 + 5 + hash(gz, gy, 46) * 6;
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy, z + 0.5 - cz);
      if (cy > 8 && cy < 34 && d < 3.7) return d < 1.6 ? AIR : d < 2.7 ? AMETHYST : CALCITE;
    }
    if (y < 44 && vnoise3(x / 9, y / 5, z / 9, 47) > 0.86) return CALCITE;       // 方解石矿脉：白色的岩带
    if (hash(x + y * 8191, z, 22) < 0.25) return rock;               // 啃掉一些边角，矿团不那么方
    const c = hash((x >> 1) + (y >> 1) * 8191, z >> 1, 21);
    if (c < 0.03) return COAL;
    if (c < 0.05) return y < 30 ? IRON : rock;
    if (c < 0.058) return y < 18 ? GOLD : rock;
    if (c < 0.063) return y < 12 ? CRYSTAL : rock;
    if (c < 0.066) return y < 10 ? DIAMOND : rock;                   // 钻石最深
    if (c < 0.074) return y < 24 ? [EMERALD, RUBY, SAPPHIRE][biomeAt(x, z)] : rock; // 宝石跟着群系：草原绿宝石、沙漠红宝石、雪原蓝宝石
    return rock;
  }
  // Depth is measured below this column's ground, never from sea level.
  const ORE_LAYERS=Object.freeze([
    {id:COAL,min:4,max:48,environment:'all',cell:6,chance:.16,radius:1.7},
    {id:IRON,min:8,max:80,environment:'all',cell:6,chance:.13,radius:1.65},
    {id:GOLD,min:14,max:96,environment:'hotMountain',cell:8,chance:.08,radius:1.45},
    {id:CRYSTAL,min:20,max:128,environment:'coldMountain',cell:8,chance:.10,radius:1.45},
    {id:DIAMOND,min:26,max:H-2,environment:'all',cell:8,chance:.065,radius:1.35},
    {id:RUBY,min:18,max:96,environment:'hot',cell:8,chance:.07,radius:1.35},
    {id:EMERALD,min:14,max:80,environment:'forest',cell:8,chance:.08,radius:1.4},
    {id:SAPPHIRE,min:20,max:128,environment:'cold',cell:8,chance:.08,radius:1.4}
  ].map(Object.freeze));
  function geologyAt(x,z,h=heightAt(x,z,6)){
    const biome=biomeAt(x,z),zone=climateAt(x,z),mountain=h>=44,cold=zone===0||biome===2,hot=zone===2||biome===1;
    return {h,all:true,mountain,cold,hot,coldMountain:cold||mountain,hotMountain:hot||mountain,forest:(biome===0&&h>SEA+1&&h<75)||!!Ancient.at(x,z)};
  }
  function layeredOreAt(x,y,z,g){
    const rock=rockAt(x,y,z),depth=g.h-y;
    if(y<2)return rock;
    if(y<=4&&depth>=20&&vnoise3(x/6,y/3,z/6,41)>.82)return OBSIDIAN;
    const gx=x>>4,gy=y>>4,gz=z>>4;
    if(depth>=20&&depth<=124&&(g.forest||g.mountain)&&hash(gx+gy*8191,gz,43)<.035){
      const cx=gx*16+5+hash(gx,gz,44)*6,cy=gy*16+5+hash(gx,gy,45)*6,cz=gz*16+5+hash(gz,gy,46)*6;
      const buried=heightAt(cx,cz,6)-cy,d=Math.hypot(x+.5-cx,y+.5-cy,z+.5-cz);
      if(cy>=5&&buried>=24&&buried<=120&&d<3)return d<1.3?AIR:d<2.25?AMETHYST:CALCITE;
    }
    if(depth>=10&&vnoise3(x/9,y/5,z/9,47)>.92)return CALCITE;
    for(const rule of ORE_LAYERS){
      if(depth<rule.min||depth>rule.max||!g[rule.environment])continue;
      const cell=rule.cell,cx=Math.floor(x/cell),cy=Math.floor(y/cell),cz=Math.floor(z/cell),seed=17200+rule.id*11;
      const chance=rule.chance*(rule.id===IRON&&g.mountain?1.2:1);
      if(hash(cx+cy*8191,cz,seed)>=chance)continue;
      const margin=cell/2-rule.radius-.4,px=cx*cell+cell/2+(hash(cx+cy*8191,cz,seed+1)-.5)*margin*2,
        py=cy*cell+cell/2+(hash(cx,cz+cy*8191,seed+2)-.5)*margin*2,pz=cz*cell+cell/2+(hash(cx-cy*8191,cz,seed+3)-.5)*margin*2;
      const d=(x+.5-px)**2+((y+.5-py)/.85)**2+(z+.5-pz)**2;
      if(d<rule.radius**2*(.82+hash(x+y*8191,z,seed+4)*.3))return rule.id;
    }
    return rock;
  }
  // 0 无 / 1 阔叶树（草原）/ 2 松树（雪原）/ 3 枯木桩（沙漠）
  function treeCandidateAt(x, z) {
    const r = hash(x, z, 9); if (r >= 0.012) return 0;
    const top = surfaceAt(x, z, heightAt(x, z)), b = biomeAt(x, z);
    return top === MOSS ? 1 : top === SNOW && b === 2 && r < 0.008 ? 2 : top === SAND && b === 1 && r < 0.004 ? 3 : top === SAND && b !== 1 && r < 0.009 && climateAt(x, z) === 2 && heightAt(x, z) <= SEA + 3 && heightAt(x, z) > SEA ? 4 : 0; // 4：南方海滩上的大王椰子
  }

  // Local priority is independent of chunk generation order, including borders.
  function treeAt(x,z){
    const kind=treeCandidateAt(x,z);if(!kind)return 0;
    const priority=hash(x,z,453);
    for(let dz=-7;dz<=7;dz++)for(let dx=-7;dx<=7;dx++){
      if((!dx&&!dz)||dx*dx+dz*dz>=64)continue;
      const q=hash(x+dx,z+dz,453);
      if((q<priority||(q===priority&&(dx<0||dx===0&&dz<0)))&&treeCandidateAt(x+dx,z+dz))return 0;
    }return kind;
  }

  // ---- 村庄和城镇：稀少的现成建筑 ----
  // 世界按 192×192 格分成大格，每个大格最多一个聚落（约四成的大格有），所以相邻两个通常隔两三百格。
  // 只建在草原、离水面 3 格以上的地方。村庄 5–7 间房；四分之一是城镇：10–12 间房，外加一座两层的大屋和一座瞭望塔。
  // 中心是一口井和小广场，每间房有一条小路通到中心。房子顺着各自脚下的地势起建，下面垫地基。
  const REGION = 192, villages = new Map();
  function villageIn(rx, rz) {
    const key = rx + ',' + rz; if (villages.has(key)) return villages.get(key);
    let v = null;
    if (hash(rx, rz, 301) < 0.4) {
      const cx = rx * REGION + 48 + Math.floor(hash(rx, rz, 302) * (REGION - 96)), cz = rz * REGION + 48 + Math.floor(hash(rx, rz, 303) * (REGION - 96)), ch = heightAt(cx, cz,4);
      if (biomeAt(cx, cz) === 0 && ch > SEA + 3 && surfaceAt(cx, cz, ch) === MOSS) {
        const town = hash(rx, rz, 304) < 0.25, n = town ? 10 + Math.floor(hash(rx, rz, 305) * 3) : 5 + Math.floor(hash(rx, rz, 305) * 3), houses = [];
        const WALLS = [8, 10, 9, 93, 94, 91], ROOFS = [55, 53, 55, 92];
        for (let i = 0; i < n + (town ? 2 : 0); i++) {
          const r = k => hash(cx + i * 7, cz - i * 13, k), special = i >= n ? i - n + 1 : 0; // special 1 = 大屋，2 = 瞭望塔
          const ang = (i + r(310) * 0.7) / (n + (town ? 2 : 0)) * 6.283, dist = (i % 2 ? 10 : 17) + r(311) * (town ? 9 : 4) + (town && i % 3 === 0 ? 8 : 0);
          const w = special === 1 ? 9 : special === 2 ? 5 : 5 + 2 * Math.floor(r(312) * 2), dp = special === 1 ? 7 : special === 2 ? 5 : 5 + 2 * Math.floor(r(313) * 2);
          const hx = Math.round(cx + Math.cos(ang) * dist), hz = Math.round(cz + Math.sin(ang) * dist), gy = heightAt(hx, hz,4);
          if (gy <= SEA + 2 || biomeAt(hx, hz) !== 0 || Math.abs(gy - ch) > 7) continue;                 // 落在水边、别的群系或落差太大的位置：这间不建
          const ax = hx - (w >> 1), az = hz - (dp >> 1);
          if (houses.some(h => ax < h.ax + h.w + 2 && ax + w + 2 > h.ax && az < h.az + h.d + 2 && az + dp + 2 > h.az)) continue; // 和已有的房子挨得太近：不建
          const side = Math.abs(cx - hx) > Math.abs(cz - hz) ? (cx > hx ? 0 : 1) : (cz > hz ? 2 : 3); // 门朝向村子中心：0 +x 墙、1 -x 墙、2 +z 墙、3 -z 墙
          houses.push({ ax, az, w, d: dp, gy, side, special, wall: special ? 10 : WALLS[Math.floor(r(314) * WALLS.length)], roof: special === 2 ? 92 : ROOFS[Math.floor(r(315) * ROOFS.length)], chest: r(316) < 0.5 });
        }
        if (houses.length >= 3) v = { cx, cz, ch, town, houses };
      }
    }
    villages.set(key, v); return v;
  }
  function inVillage(wx, wz) {
    const v = villageIn(Math.floor(wx / REGION), Math.floor(wz / REGION));
    return !!v && (Math.max(Math.abs(wx - v.cx), Math.abs(wz - v.cz)) <= 7 || v.houses.some(h => wx >= h.ax - 3 && wx < h.ax + h.w + 3 && wz >= h.az - 3 && wz < h.az + h.d + 3));
  }
  function buildVillages(put, x0, z0) {
    const R = 40; // 聚落离中心最远的方块不超过 40 格
    for (let rx = Math.floor((x0 - R) / REGION); rx <= Math.floor((x0 + CH + R) / REGION); rx++) for (let rz = Math.floor((z0 - R) / REGION); rz <= Math.floor((z0 + CH + R) / REGION); rz++) {
      const v = villageIn(rx, rz);
      if (!v || v.cx + R < x0 || v.cx - R >= x0 + CH || v.cz + R < z0 || v.cz - R >= z0 + CH) continue;
      const P = (wx, wy, wz, id) => put(wx - x0, wy, wz - z0, id), inChunk = (ax, az, w, dp, m) => ax - m < x0 + CH && ax + w + m > x0 && az - m < z0 + CH && az + dp + m > z0;
      const path = (wx, wz) => { const h = heightAt(wx, wz); if (h > SEA && surfaceAt(wx, wz, h) !== STONE) { P(wx, h, wz, 51); P(wx, h + 1, wz, AIR); P(wx, h + 2, wz, AIR); } }; // 小路：把地表那一格换成砂岩
      for (const h of v.houses) { // 先铺路：从门口直通中心
        const dx0 = h.ax + (h.w >> 1) + (h.side === 0 ? (h.w >> 1) + 1 : h.side === 1 ? -(h.w >> 1) - 1 : 0), dz0 = h.az + (h.d >> 1) + (h.side === 2 ? (h.d >> 1) + 1 : h.side === 3 ? -(h.d >> 1) - 1 : 0);
        const steps = Math.max(Math.abs(v.cx - dx0), Math.abs(v.cz - dz0));
        for (let i = 0; i <= steps; i++) { const wx = Math.round(dx0 + (v.cx - dx0) * i / steps), wz = Math.round(dz0 + (v.cz - dz0) * i / steps); if (wx >= x0 - 1 && wx <= x0 + CH && wz >= z0 - 1 && wz <= z0 + CH) { path(wx, wz); path(wx + 1, wz); } }
      }
      if (inChunk(v.cx - 4, v.cz - 4, 9, 9, 0)) { // 中心：小广场、井、四角的灯柱
        for (let dx = -4; dx <= 4; dx++) for (let dz = -4; dz <= 4; dz++) {
          const wx = v.cx + dx, wz = v.cz + dz;
          for (let y = Math.min(heightAt(wx, wz), v.ch); y < v.ch; y++) P(wx, y, wz, STONE);
          P(wx, v.ch, wz, Math.abs(dx) === 4 || Math.abs(dz) === 4 ? 51 : 52); for (let y = v.ch + 1; y <= v.ch + 7; y++) P(wx, y, wz, AIR);
        }
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const rim = dx || dz; P(v.cx + dx, v.ch + 1, v.cz + dz, rim ? 10 : WATER); if (!rim) { P(v.cx, v.ch, v.cz, WATER); P(v.cx, v.ch - 1, v.cz, 10); } }
        for (const [dx, dz] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) { P(v.cx + dx, v.ch + 2, v.cz + dz, 6); P(v.cx + dx, v.ch + 3, v.cz + dz, 6); }
        for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) P(v.cx + dx, v.ch + 4, v.cz + dz, 55); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) P(v.cx + dx, v.ch + 5, v.cz + dz, 55);
        for (const [dx, dz] of [[-4, -4], [4, 4], [-4, 4], [4, -4]]) { P(v.cx + dx, v.ch + 1, v.cz + dz, 10); P(v.cx + dx, v.ch + 2, v.cz + dz, 10); P(v.cx + dx, v.ch + 3, v.cz + dz, LAMP); }
      }
      for (const h of v.houses) { // 再盖房子
        if (!inChunk(h.ax, h.az, h.w, h.d, 2)) continue;
        const { ax, az, w, d: dp, gy } = h, walls = h.special === 2 ? 9 : h.special === 1 ? 7 : 3, mx = ax + (w >> 1), mz = az + (dp >> 1);
        for (let x = -1; x <= w; x++) for (let z = -1; z <= dp; z++) {
          const wx = ax + x, wz = az + z, inside = x >= 0 && x < w && z >= 0 && z < dp, edge = x === 0 || x === w - 1 || z === 0 || z === dp - 1, corner = (x === 0 || x === w - 1) && (z === 0 || z === dp - 1);
          for (let y = gy + 1; y <= gy + walls + 6; y++) P(wx, y, wz, AIR);                                      // 清掉地面以上（树、花、山坡）
          if (!inside) continue;
          for (let y = Math.min(heightAt(wx, wz), gy); y < gy; y++) P(wx, y, wz, 10);                              // 地基垫到同一高度
          P(wx, gy, wz, 8);
          if (edge) for (let y = 1; y <= walls; y++) P(wx, gy + y, wz, corner ? 6 : h.wall);
          if (h.special && !edge && walls > 4) P(wx, gy + 4, wz, x === 1 && z === 1 ? AIR : 8);                    // 大屋和塔：二层楼板，角上留一个上下的口
        }
        const door = h.side === 0 ? [ax + w - 1, mz] : h.side === 1 ? [ax, mz] : h.side === 2 ? [mx, az + dp - 1] : [mx, az];
        P(door[0], gy + 1, door[1], AIR); P(door[0], gy + 2, door[1], AIR);
        for (const [wx, wz, sd] of [[ax + w - 1, mz, 0], [ax, mz, 1], [mx, az + dp - 1, 2], [mx, az, 3]]) for (let y = 2; y <= walls; y += 4) if (sd !== h.side || y > 2) P(wx, gy + y, wz, GLASS); // 其余三面墙（和楼上每一面）开窗
        for (let k = 0; ; k++) { // 屋顶：一层层往里收的四坡顶，第一层挑出一格屋檐
          const x1 = ax - 1 + k, x2 = ax + w - k, z1 = az - 1 + k, z2 = az + dp - k; if (x1 > x2 || z1 > z2) break;
          for (let x = x1; x <= x2; x++) for (let z = z1; z <= z2; z++) P(x, gy + walls + 1 + k, z, h.roof);
        }
        P(mx, gy + walls, mz, LAMP);                                                                               // 屋里吊一盏灯
        if (h.special && walls > 4) P(mx, gy + 3, mz, LAMP);
        if (h.chest) P(h.side === 1 ? ax + w - 2 : ax + 1, gy + 1, h.side === 3 ? az + dp - 2 : az + 1, 76);       // 一半的房子里有个空箱子
        const out = h.side === 0 ? [ax + w, mz + 1] : h.side === 1 ? [ax - 1, mz + 1] : h.side === 2 ? [mx + 1, az + dp] : [mx + 1, az - 1]; // 门外的灯柱
        const oh = heightAt(out[0], out[1]); if (oh >= gy - 2 && oh <= gy + 1) { for (let y = oh + 1; y <= gy + 2; y++) P(out[0], y, out[1], 10); P(out[0], gy + 3, out[1], LAMP); }
      }
    }
  }

  function rareHerbAt(x,z,h,ground,version=GEN){
    const r=hash(x,z,9317),special=hash(x,z,19427);
    if(ground===SNOW&&h>=40&&special<(version>=8?(h>=150?.00024:.000045):h>=150?.012:version>=7?.0015:.004)){ // 第 8 版：一座大雪山（三四万格雪地）合计 5–8 株，山顶略多
      const rank=HerbGrades.tier(hash(x,z,19428));
      const summit=h>=150&&[-12,12].every(d=>heightAt(x+d,z)<=h+6&&heightAt(x,z+d)<=h+6);
      return 350+(version>=4&&!summit?Math.min(1,rank):rank);
    }
    if(ground===MOSS&&h>SEA+3&&h<44&&special<.002)return 355+HerbGrades.tier(hash(x,z,19428));
    if(ground===SNOW&&h>=40&&r<(version>=8?.00008:version>=7?.002:.009))return 311;
    if(ground===MOSS&&h>SEA+1&&h<40&&climateAt(x,z)!==0&&r<.003)return 310;
    if(ground===MOSS&&h>SEA&&h<=SEA+7&&r>.994)return 312;
    if(ground===MOSS&&h>SEA+4&&r>.989&&r<.992)return 313;
    if(ground===MOSS&&h>=30&&r>.985&&r<.987)return 314;
    if(ground===MOSS&&h>SEA&&h<SEA+5&&r>.981&&r<.984)return 315;
    if(ground===MOSS&&h>SEA&&h<38&&r>.974&&r<.98)return 430+Math.min(3,Math.floor(hash(x,z,99112)*4));
    return 0;
  }
  function genChunk(cx, cz, gen = GEN) {
    const v = homeChunk(cx, cz) ? 1 : gen, geologyVersion=gen>=6?6:v; // 这个区块按哪一版规则生成
    const heightAt=(x,z)=>Core.heightAt(x,z,v),ceiling=v>=4?H:64;
    const d = new Uint16Array(CH * CH * ceiling), x0 = cx * CH, z0 = cz * CH;
    const put = (x, y, z, id, onlyAir) => {
      if (x < 0 || x >= CH || z < 0 || z >= CH || y < 0 || y >= ceiling) return;
      const i = x + z * CH + y * CH * CH;
      if (!onlyAir || d[i] === AIR) d[i] = id;
    };
    let flowers = 0, bushes = 0;
    for (let z = 0; z < CH; z++) for (let x = 0; x < CH; x++) {
      const wx = x0 + x, wz = z0 + z, h = heightAt(wx, wz), top = v>=5&&Ancient.at(wx,wz)&&h>SEA+1?MOSS:surfaceAt(wx, wz, h);
      const sub = top === SAND ? SAND : top === STONE ? STONE : DIRT;
      const geology=geologyVersion>=6?geologyAt(wx,wz,h):null,passages=geologyVersion>=6?cavePassages(wx,wz):null;
      const roof = h <= SEA + 4 ? h - 5 : h; // 洞可以开口到地表，但水边/水下留 5 格厚的壳，免得洞壁贴着不会流动的水
      for (let y = 0; y <= h; y++) {
        if (y <= roof && caveAt(wx, y, wz,geologyVersion,h,passages)) continue;
        put(x, y, z, y < h - 3 || top === STONE ? oreAt(wx, y, wz,geologyVersion,geology) : y < h ? sub : v >= 2 && top === SAND && h <= SEA + 1 && vnoise3(wx / 7, 0, wz / 7, 90) > 0.7 ? COBBLE : top); // 水边和浅水底的沙地上，成片的鹅卵石滩（一片大约 5–10 格宽） // 裸岩山体表面也露矿
      }
      for (let y = h + 1; y <= SEA; y++) put(x, y, z, WATER);
      if (!(v>=5&&Ancient.at(wx,wz)) && top === MOSS && d[x + z * CH + h * CH * CH] === MOSS) { // 草原的草地上：每个区块花不超过 6 朵、浆果丛不超过 2 丛
        const r = hash(wx, wz, 77), zone = climateAt(wx, wz);
        if (r < 0.006 && bushes < 2) { bushes++; put(x, h + 1, z, 71); }
        else if (v < 2) { if (r > 0.97 && flowers < 6) { flowers++; put(x, h + 1, z, 68 + Math.floor(hash(wx, wz, 78) * 3)); } } // 第 1 版：只有红黄蓝三种花
        else if (r > 0.97 && flowers < 6) { flowers++; const F = ZONE_FLOWERS[zone]; put(x, h + 1, z, F[Math.floor(hash(wx, wz, 78) * F.length)]); }
        else if (r > 0.02 && r < (zone === 0 ? 0.03 : zone === 1 ? 0.024 : 0.02)) put(x, h + 1, z, MUSHROOMS[Math.floor(hash(wx, wz, 82) * MUSHROOMS.length)]); // 蘑菇：北方多，中部少，南方没有
        else if (r > 0.03 && r < 0.033) { const melon = zone === 2 || (zone === 1 && r > 0.0315); put(x, h + 1, z, melon ? MELON : PUMPKIN); }      // 南瓜在北方和中部，西瓜在中部和南方
        else if (zone === 1 && r > 0.035 && r < 0.038) { put(x, h + 1, z, GRAPE_VINE); if (hash(wx, wz, 83) < 0.5) put(x, h + 2, z, GRAPE_VINE); } // 葡萄藤：中部草地上一两格高的一丛
        else if (zone && r > 0.9 && hash(wx >> 3, wz >> 3, 79) < (zone === 2 ? 0.14 : 0.02)) { const n = 3 + Math.floor(hash(wx, wz, 80) * 4); for (let k = 1; k <= n; k++) put(x, h + k, z, 89); } // 竹丛：南方成片，中部偶尔有，北方没有
      }
    }
    for(let z=0;z<CH;z++)for(let x=0;x<CH;x++){
      const wx=x0+x,wz=z0+z,h=heightAt(wx,wz),r=hash(wx,wz,855);
      if(biomeAt(wx,wz)===1&&h>SEA&&d[x+z*CH+h*CH*CH]===SAND&&!d[x+z*CH+(h+1)*CH*CH]&&!inVillage(wx,wz)&&r<.012)
        put(x,h+1,z,r<.002?837:r<.004?834:r<.006?838:r<.009?835:836);
    }
    // Sparse medicinal plants: coordinate hashing keeps generation stable across reloads.
    if(v>=3)for(let z=0;z<CH;z++)for(let x=0;x<CH;x++){ // 第 3 版才有药草
      const wx=x0+x,wz=z0+z,h=heightAt(wx,wz),base=d[x+z*CH+h*CH*CH],at=x+z*CH+(h+1)*CH*CH;
      const herb=rareHerbAt(wx,wz,h,base,v);if(herb&&h<H-2&&!d[at]&&!inVillage(wx,wz))put(x,h+1,z,herb);
    }
    // 树可能跨区块：扫描外扩 6 格内的树（枝最远伸出 4 格，枝头的树冠再 2 格），只写落在本区块的部分
    for (let z = -6; z < CH + 6; z++) for (let x = -6; x < CH + 6; x++) {
      const wx = x0 + x, wz = z0 + z, kind = treeAt(wx, wz);
      if(v>=5&&Ancient.at(wx,wz))continue;
      if ((v>=4&&heightAt(wx,wz)>110)||!kind || (kind === 4 && v < 2)) continue; // 大王椰子是第 2 版加的
      if (inVillage(wx, wz)) continue; // 村子的广场上、房子周围 3 格内不长树
      const hh = heightAt(wx, wz);
      if (hh > SEA + 4 && caveAt(wx, hh, wz,geologyVersion,hh)) continue; // 脚下正好是洞口就不长树
      const base = hh + 1, log = kind === 2 ? 182 : woodLogAt(wx, wz), rnd = k => hash(wx, wz, k);
      const crown = v >= 2 && kind === 1 ? forestAt(wx,wz).leaf : LEAF;
      // 一团树冠：以 (cx, cy, cz) 为中心，下两层半径 r、上两层半径 r-1，四角随机缺一些
      const blob = (cx, cy, cz, r) => {
        for (let dy = -1; dy <= 2; dy++) {
          const rr = dy <= 0 ? r : r - 1; if (rr < 0) continue;
          for (let dz = -rr; dz <= rr; dz++) for (let dx = -rr; dx <= rr; dx++) {
            if (rr && Math.abs(dx) === rr && Math.abs(dz) === rr && hash(wx + cx + dx, wz + cz + dz, cy + dy) < 0.6) continue;
            put(x + cx + dx, base + cy + dy, z + cz + dz, crown, true);
          }
        }
      };
      if(kind===1&&log===833){
        const th=4+Math.floor(rnd(10)*2);
        for(let dy=0;dy<th;dy++)put(x,base+dy,z,833);
        put(x,base+th,z,BANANA_LEAF,true);continue;
      }
      if (kind === 1) { // 阔叶树：按一套生长规则长出来——树干上向四面八方抽枝，枝斜着往上长，枝上还能再分叉，枝头各顶一团叶子
        let seed = Math.floor(rnd(21) * 4294967296) >>> 0;
        const r = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; // 每棵树自己的随机数，位置定了长相就定了
        const D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
        const limb = (px, py, pz, dir, len, depth) => { // 从 (px, py, pz) 朝 dir 方向长 len 段：每段先横着伸一步，多半再往上接一格（拐角）；中途可能再分出一根小枝
          let lx = px, ly = py, lz = pz;
          for (let i = 0; i < len; i++) {
            const nx = lx + D8[dir][0], nz = lz + D8[dir][1];
            if (Math.abs(nx) > 4 || Math.abs(nz) > 4) break;                       // 枝最远伸出 4 格，加上树冠不超过扫描范围
            // 每一格都和上一格面对面连着，不留只碰到棱角的“悬空台阶”：斜向分成先横一步再纵一步，抬高时在转弯处直接往上接一格，形成拐角
            if (nx !== lx) { lx = nx; put(x + lx, base + ly, z + lz, log); }
            if (nz !== lz) { lz = nz; put(x + lx, base + ly, z + lz, log); }
            if (i % 2 || r() < 0.65) { ly++; put(x + lx, base + ly, z + lz, log); }
            if (depth < 2 && i >= 1 && r() < 0.4) limb(lx, ly, lz, (dir + (r() < 0.5 ? 1 : 7) + (r() < 0.3 ? (r() < 0.5 ? 1 : 7) : 0)) % 8, 1 + Math.floor(r() * 2), depth + 1); // 往旁边偏 45° 或 90° 再分叉
            if (r() < 0.25) dir = (dir + (r() < 0.5 ? 1 : 7)) % 8;                 // 枝自己也会拐一点弯
          }
          blob(lx, ly + 1, lz, depth === 0 && len >= 3 ? 2 : 1); // 只有长的主枝顶大团叶子，其余小团：树叶总量控制在原来的一倍半左右，免得画面变重
        };
        const size = r(), th = size < 0.35 ? 3 + Math.floor(r() * 2) : size < 0.75 ? 5 + Math.floor(r() * 2) : 7 + Math.floor(r() * 3); // 矮 3–4、中 5–6、高 7–9
        const limbs = size < 0.35 ? Math.floor(r() * 2) : size < 0.75 ? 2 + Math.floor(r() * 2) : 3 + Math.floor(r() * 3);                // 侧枝：矮树 0–1 根、中等 2–3 根、大树 3–5 根
        let dir = Math.floor(r() * 8);
        for (let k = 0; k < limbs; k++) {
          dir = (dir + 2 + Math.floor(r() * 3)) % 8;                                // 每根枝换一个方向，绕着树干错开
          limb(0, Math.min(th - 1, 2 + Math.floor(r() * Math.max(1, th - 3))), 0, dir, 2 + Math.floor(r() * (size < 0.75 ? 2 : 3)), 0);
        }
        if (th >= 5 && r() < 0.4) { // 有些树到顶不再直着长，主干分成两三股各奔一方
          const forks = 2 + Math.floor(r() * 2); let fd = Math.floor(r() * 8);
          for (let k = 0; k < forks; k++) { fd = (fd + 2 + Math.floor(r() * 2)) % 8; limb(0, th - 1, 0, fd, 2 + Math.floor(r() * 2), 0); }
        } else blob(0, th - 1, 0, 2);
        for (let dy = 0; dy < th; dy++) put(x, base + dy, z, log);
        continue;
      }
      if (kind === 4) {
        const th=7+Math.floor(rnd(10)*3);
        for(let dy=0;dy<th;dy++)put(x,base+dy,z,182);
        put(x,base+th,z,BANANA_LEAF,true);
        continue;
      }
      const th = kind === 3 ? 1 + Math.floor(rnd(10) * 2) : 5 + Math.floor(rnd(10) * 5); // 松树 5–9 格高，枯木桩 1–2 格
      for (let dy = 2; kind === 2 && dy <= th + 1; dy++) { // 松树：塔形，半径 2/1 交替收到尖
        const r = dy > th ? 0 : th - dy >= 2 && dy % 2 ? 2 : 1;
        for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
          if (r && Math.abs(dx) === r && Math.abs(dz) === r) continue;
          put(x + dx, base + dy, z + dz, LEAF, true);
        }
      }
      for (let dy = 0; dy < th; dy++) put(x, base + dy, z, log);
    }
    if(v>=5)Ancient.decorate(put,x0,z0,heightAt,hash,inVillage);
    buildVillages(put, x0, z0);
    return d;
  }

  // A complete connected component must be a two-wide row or a two-wide,
  // two-high wall. Never silently select a pair out of an L or a longer row.
  function chestGroup(get,x,y,z){
    const id=get(x,y,z),single={keys:[[x,y,z].join(',')],cells:[[x,y,z]],min:[x,y,z],size:[1,1,1],axis:0};
    if(!isChest(id))return single;
    const cells=[[x,y,z]],seen=new Set(single.keys),dirs=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
    for(let i=0;i<cells.length;i++)for(const d of dirs){const q=cells[i].map((v,a)=>v+d[a]),k=q.join(',');if(!seen.has(k)&&get(...q)===id){seen.add(k);cells.push(q);if(cells.length>4)return single;}}
    if(cells.length!==2&&cells.length!==4)return single;
    const min=[0,1,2].map(a=>Math.min(...cells.map(q=>q[a]))),size=min.map((v,a)=>Math.max(...cells.map(q=>q[a]))-v+1);
    const axis=size[0]===2&&size[2]===1?0:size[2]===2&&size[0]===1?2:-1;
    if(axis<0||size[1]!==cells.length/2)return single;
    cells.sort((a,b)=>a[1]-b[1]||a[axis]-b[axis]);
    return {keys:cells.map(q=>q.join(',')),cells,min,size,axis};
  }

  // ---- 世界：区块数据 + 玩家改动 ----
  class World {
    constructor(gen = genChunk, edits = {}) { this.gen = gen; this.edits = edits; this.chunks = new Map(); }
    chunk(cx, cz) {
      // ponytail: 区块数据只增不删（16KB/块），走得极远才会成问题，到时加 LRU
      const k = cx + ',' + cz;
      let d = this.chunks.get(k);
      if (!d) {
        const e = this.edits[k];
        d = this.gen(cx, cz, e ? (e.g ? +String(e.g).slice(1) : 1) : GEN); // 动过的区块按当时记下的版本生成（旧存档没记，就是第 1 版）；没动过的用最新版
        if(d.length<CH*CH*H){const taller=new Uint16Array(CH*CH*H);taller.set(d);d=taller;}
        if (e) for (const i in e) if (i !== 'g') d[i] = e[i];
        this.chunks.set(k, d);
      }
      return d;
    }
    get(x, y, z) {
      if (y < 0) return STONE;
      if (y >= H) return AIR;
      return this.chunk(x >> 4, z >> 4)[(x & 15) + (z & 15) * CH + y * CH * CH];
    }
    set(x, y, z, id) {
      if (y < 0 || y >= H) return;
      const k = (x >> 4) + ',' + (z >> 4), i = (x & 15) + (z & 15) * CH + y * CH * CH;
      this.chunk(x >> 4, z >> 4)[i] = id;
      (this.edits[k] || (this.edits[k] = { g: 'v' + GEN }))[i] = id; // 第一次动这个区块：记下它现在是按哪一版生成的
    }
  }

  // ---- 区块网格：只生成暴露的面 ----
  // 每个面：方向、4 个角（外侧看逆时针）、明暗、用哪个贴图槽（0 顶 1 侧 2 底）
  const FACES = [
    { d: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], s: 0.88, t: 1 },
    { d: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], s: 0.62, t: 1 },
    { d: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], s: 1, t: 0 },
    { d: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], s: 0.45, t: 2 },
    { d: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], s: 0.78, t: 1 },
    { d: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], s: 0.55, t: 1 },
  ];
  // 环境光遮蔽：每个角预先算好要查的 3 个邻格（两条边 + 对角）
  for (const f of FACES) {
    const a = f.d.findIndex(v => v), u = (a + 1) % 3, w = (a + 2) % 3;
    f.ao = f.c.map(c => {
      const s1 = [...f.d], s2 = [...f.d], cr = [...f.d], du = c[u] ? 1 : -1, dw = c[w] ? 1 : -1;
      s1[u] += du; s2[w] += dw; cr[u] += du; cr[w] += dw;
      return [s1, s2, cr];
    });
  }
  const CHEST_FRONT = [4, 0, 5, 1].map(i => FACES[i]); // +z、+x、-z、-x
  const BRANCH_LINKS = [[1, -1, 0], [-1, -1, 0], [0, -1, 1], [0, -1, -1], [1, -1, 1], [1, -1, -1], [-1, -1, 1], [-1, -1, -1], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1], [1, 1, 0], [-1, 1, 0], [0, 1, 1], [0, 1, -1], [1, 1, 1], [1, 1, -1], [-1, 1, 1], [-1, 1, -1]]; // 树枝往哪接：先斜下方，再同一层，最后斜上方（垂下来的枝）
  const UV = [[0.01, 0.01], [0.99, 0.01], [0.99, 0.99], [0.01, 0.99]];

  // Low relief made of real rounded stones, only on exposed cobblestone faces.
  const COBBLE_PALETTE=[[.92,.98,1.06],[.79,.88,.98],[1.08,1.10,1.12],[.67,.71,.77],[1.02,.94,.83],[.88,.92,.94]];
  function cobbleFace(target,x,y,z,f,wx,wy,wz,light=1,edges=[1,1,1,1]){ // edges：a=0、a=1、b=0、b=1 四条边是不是转角（外面不再接着同一面鹅卵石墙）
    const o=f.c[0],c1=f.c[1],c3=f.c[3],d0=f.d[0],d1=f.d[1],d2=f.d[2],EDGE=.14;
    const u0=c1[0]-o[0],u1=c1[1]-o[1],u2=c1[2]-o[2],v0=c3[0]-o[0],v1=c3[1]-o[1],v2=c3[2]-o[2];
    const gx0=wx+o[0],gy0=wy+o[1],gz0=wz+o[2];
    const U=gx0*u0+gy0*u1+gz0*u2,V=gx0*v0+gy0*v1+gz0*v2;
    const seed=(gx0*d0+gy0*d1+gz0*d2)*131+FACES.indexOf(f)*977;
    // 先把这一面的顶点和三角形攒在临时数组里（每个顶点 13 个数：a、b、位置、法线、贴图坐标、颜色），最后裁到这一格里再交出去
    const T=[],I=[];let sr=.85,sg=.88,sb=.91;
    const e0=edges[0],e1=edges[1],e2=edges[2],e3=edges[3];
    const vertex=(a,b,h,nu,nv,nn,tone,tu,tv)=>{
      // 转角那几条边：石头越靠近边越低，到边上落回石床，转角处是圆润的边，不会露出被切开的半块石头；平墙上相邻两块之间不压低，石头照样连成一片
      let k=1,ga=0,gb=0,t,s,ds;
      if(e0){t=a/EDGE;if(t<=0){s=0;ds=0;}else if(t>=1){s=1;ds=0;}else{s=t*t*(3-2*t);ds=6*t*(1-t)/EDGE;}if(s<k){k=s;ga=ds;gb=0;}}
      if(e1){t=(1-a)/EDGE;if(t<=0){s=0;ds=0;}else if(t>=1){s=1;ds=0;}else{s=t*t*(3-2*t);ds=6*t*(1-t)/EDGE;}if(s<k){k=s;ga=-ds;gb=0;}}
      if(e2){t=b/EDGE;if(t<=0){s=0;ds=0;}else if(t>=1){s=1;ds=0;}else{s=t*t*(3-2*t);ds=6*t*(1-t)/EDGE;}if(s<k){k=s;ga=0;gb=ds;}}
      if(e3){t=(1-b)/EDGE;if(t<=0){s=0;ds=0;}else if(t>=1){s=1;ds=0;}else{s=t*t*(3-2*t);ds=6*t*(1-t)/EDGE;}if(s<k){k=s;ga=0;gb=-ds;}}
      if(k<1){nu-=h*ga*nn;nv-=h*gb*nn;h*=k;}
      const n0=u0*nu+v0*nv+d0*nn,n1=u1*nu+v1*nv+d1*nn,n2=u2*nu+v2*nv+d2*nn,len=Math.hypot(n0,n1,n2);
      const shade=light*tone*(.73+.27*nn/len);
      T.push(a,b,x+o[0]+u0*a+v0*b+d0*h,y+o[1]+u1*a+v1*b+d1*h,z+o[2]+u2*a+v2*b+d2*h,n0/len,n1/len,n2/len,(3+tu)/ATLAS_TILES,tv,shade*sr,shade*sg,shade*sb);
    };
    // Recessed mineral bed closes all gaps and keeps the block watertight.
    vertex(0,0,0,0,0,1,.62,.01,.01);vertex(1,0,0,0,0,1,.62,.01+.98,.01);vertex(1,1,0,0,0,1,.62,.01+.98,.01+.98);vertex(0,1,0,0,0,1,.62,.01,.01+.98);
    I.push(0,1,2,0,2,3);
    // Random sites partition the face into closely fitted stones, with no rows.
    // Half-plane clipping keeps them non-overlapping and inside the block.
    const SX=[],SY=[],SG=[],spacing=.35;
    for(let gy=Math.floor(V/spacing)-2;gy<=Math.floor((V+1)/spacing)+2;gy++)for(let gx=Math.floor(U/spacing)-2;gx<=Math.floor((U+1)/spacing)+2;gx++){
      SX.push((gx+.12+hash(gx,gy,seed+41)*.76)*spacing-U);SY.push((gy+.12+hash(gx,gy,seed+42)*.76)*spacing-V);SG.push(gx*7919+gy*104729);
    }
    const S=SX.length,W=Math.floor((U+1)/spacing)-Math.floor(U/spacing)+5;let P=[],Q=[];const rim=[]; // W：一行有几个点
    for(let k=0;k<S;k++){
      const px=SX[k],py=SY[k];if(px<-.5||px>1.5||py<-.5||py>1.5)continue;
      const stoneSeed=SG[k],own=px**2+py**2;
      P.length=0;P.push(px-.8,py-.8,px+.8,py-.8,px+.8,py+.8,px-.8,py+.8);
      let far=1.28; // 多边形离石头中心最远的顶点（距离平方）：中垂线比它还远的邻居切不到，直接跳过，结果和逐个去切一样
      // 先切紧挨着的 8 个邻居，多边形一下就缩到差不多了，剩下五十来个点大多一次距离比较就跳过
      const kc=k%W,kr=(k-kc)/W;
      for(let pass=0;pass<2;pass++)for(let j=0;j<S&&P.length;j++){
        if(j===k)continue;
        const jc=j%W,near=Math.abs(jc-kc)<=1&&Math.abs((j-jc)/W-kr)<=1;
        if(near===(pass===1))continue;
        const nx=SX[j]-px,ny=SY[j]-py;
        if(nx*nx+ny*ny>far*4.001+1e-9)continue;
        const limit=(SX[j]**2+SY[j]**2-px**2-py**2)/2,L=P.length;Q.length=0;
        for(let i=0;i<L;i+=2){
          const ax=P[i],ay=P[i+1],n=(i+2)%L,bx=P[n],by=P[n+1],da=ax*nx+ay*ny-limit,db=bx*nx+by*ny-limit;
          if(da<=1e-10)Q.push(ax,ay);
          if((da<0)!==(db<0)){const t=da/(da-db);Q.push(ax+(bx-ax)*t,ay+(by-ay)*t);}
        }
        const swap=P;P=Q;Q=swap;far=0;
        for(let i=0;i<P.length;i+=2){const q=(P[i]-px)**2+(P[i+1]-py)**2;if(q>far)far=q;}
      }
      const L=P.length,C=L/2;if(C<3)continue;
      let lo=1,hi=1,lo2=1,hi2=1,cx=0,cy=0;
      for(let i=0;i<L;i+=2){if(!(P[i]<0))lo=0;if(!(P[i]>1))hi=0;if(!(P[i+1]<0))lo2=0;if(!(P[i+1]>1))hi2=0;cx+=P[i];cy+=P[i+1];}
      if(lo||hi||lo2||hi2)continue;
      cx/=C;cy/=C;
      // Quadratic corner arcs and a curved dome mimic water-worn edges.
      rim.length=0;
      for(let i=0;i<L;i+=2){
        const ax=P[i],ay=P[i+1],p=(i+L-2)%L,n=(i+2)%L;
        const ex=ax*.66+P[p]*.34,ey=ay*.66+P[p+1]*.34,fx=ax*.66+P[n]*.34,fy=ay*.66+P[n+1]*.34;
        for(let step=0;step<=3;step++){const t=step/3;rim.push((1-t)**2*ex+2*t*(1-t)*ax+t*t*fx,(1-t)**2*ey+2*t*(1-t)*ay+t*t*fy);}
      }
      const tint=COBBLE_PALETTE[Math.floor(hash(seed,stoneSeed,49)*COBBLE_PALETTE.length)];sr=tint[0];sg=tint[1];sb=tint[2];
      const height=.025+hash(seed,stoneSeed,44)*.04,tone=.9+hash(seed,stoneSeed,45)*.20,N=rim.length/2,base=T.length/13;
      for(let ring=0;ring<3;ring++){
        const r=ring===0?.98:ring===1?.88:.53,h=ring===0?.002:ring===1?height*.49:height*.86;
        for(let i=0;i<rim.length;i+=2){
          const dx=rim[i]-cx,dy=rim[i+1]-cy,d=Math.hypot(dx,dy)||1;
          const slope=height*r/(d*Math.sqrt(1-r*r));
          vertex(cx+dx*r,cy+dy*r,h,dx/d*slope,dy/d*slope,1,tone,.48+dx*r*.3,.52+dy*r*.3);
        }
      }
      vertex(cx,cy,height,0,0,1,tone,.48,.52);
      for(let j=0;j<N;j++){const n=(j+1)%N;
        for(let r=0;r<2;r++){const a=base+r*N,b=a+N;I.push(a+j,a+n,b+n,a+j,b+n,b+j);}
        I.push(base+3*N,base+2*N+j,base+2*N+n);
      }
    }
    // 交出去：整个落在这一格里的三角形共用顶点（一块石头的顶点不再每个三角形各抄一份）；整个在格子外的丢掉；只有压着格子边的才去裁
    const map=new Int32Array(T.length/13).fill(-1),tp=target.pos,tn=target.nor,tu=target.uv,tc=target.col,ti=target.idx;
    const emit=i=>{let m=map[i];if(m<0){const q=i*13;m=map[i]=tp.length/3;tp.push(T[q+2],T[q+3],T[q+4]);tn.push(T[q+5],T[q+6],T[q+7]);tu.push(T[q+8],T[q+9]);tc.push(T[q+10],T[q+11],T[q+12]);}return m;};
    for(let t=0;t<I.length;t+=3){
      const i0=I[t],i1=I[t+1],i2=I[t+2],a0=T[i0*13],a1=T[i1*13],a2=T[i2*13],b0=T[i0*13+1],b1=T[i1*13+1],b2=T[i2*13+1];
      if(a0>=0&&a0<=1&&a1>=0&&a1<=1&&a2>=0&&a2<=1&&b0>=0&&b0<=1&&b1>=0&&b1<=1&&b2>=0&&b2<=1){ti.push(emit(i0),emit(i1),emit(i2));continue;}
      if((a0<0&&a1<0&&a2<0)||(a0>1&&a1>1&&a2>1)||(b0<0&&b1<0&&b2<0)||(b0>1&&b1>1&&b2>1))continue;
      let poly=[T.slice(i0*13,i0*13+13),T.slice(i1*13,i1*13+13),T.slice(i2*13,i2*13+13)];
      for(let plane=0;plane<4&&poly.length;plane++){
        const axis=plane>>1,bound=plane&1,sign=bound?1:-1,next=[];
        for(let j=0;j<poly.length;j++){
          const a=poly[j],b=poly[(j+1)%poly.length],da=(a[axis]-bound)*sign,db=(b[axis]-bound)*sign;
          if(da<=0)next.push(a);
          if((da<0)!==(db<0)){const k=da/(da-db);next.push(a.map((q,i)=>q+(b[i]-q)*k));}
        }poly=next;
      }
      if(poly.length<3)continue;
      const base=tp.length/3;
      for(const p of poly){tp.push(p[2],p[3],p[4]);tn.push(p[5],p[6],p[7]);tu.push(p[8],p[9]);tc.push(p[10],p[11],p[12]);}
      for(let j=1;j<poly.length-1;j++)ti.push(base,base+j,base+j+1);
    }
  }

  function meshChunk(world, cx, cz) {
    const data = world.chunk(cx, cz), x0 = cx * CH, z0 = cz * CH;
    const mk = () => ({ pos: [], nor: [], uv: [], col: [], idx: [], flow: [], foam: [], wind: [] });
    const railgunRanges = [];
    const solid = mk(), water = mk(), leaves=mk(), grass=mk(), glass=mk(),cherry=mk(),cobble=mk(),flora=mk(),pane=mk(); // flora：花草、浆果丛、树苗、花藤的贴片，极致画质换会透光的植物材质（game.js MATS[*][7]） // cobble：鹅卵石单独一组，高画质可以换写实皮肤（game.js MATS[*][6]）
    const at = (x, y, z) => {
      if (y < 0) return STONE;
      if (y >= H) return AIR;
      if (x >= 0 && x < CH && z >= 0 && z < CH) return data[x + z * CH + y * CH * CH];
      return world.get(x0 + x, y, z0 + z);
    };
    at.railEnds=p=>world.railRoutes?.[[x0+p.x,p.y,z0+p.z].join(',')]?.map(q=>({...q,x:q.x-x0,z:q.z-z0}));
    const occ = (x, y, z) => { const n = at(x, y, z); return n !== AIR && n !== WATER && !see(n) ? 1 : 0; };
    const vegetationLOD=world.vegetationLOD||0,baseProfile=RENDER_PROFILES[world.hqShapes?2:world.paperPlants?0:1],profile=vegetationLOD?{...baseProfile,cactusNeedles:vegetationLOD===2?1:2,cactusRows:vegetationLOD===2?.25:.18,cactusSides:16}:baseProfile;
    const paper = !!world.paperPlants, STEPS = profile.grassSteps, FULL_BLADE = [[-1,0],[1,0],[-1,.57],[1,.57],[0,1]], PAPER_BLADE = [[-1,0],[1,0],[0,1]]; // 低画质：草叶画成剪纸（game.js 在 build 前设 world.paperPlants），垂下来的草边从 6 段减到 2 段
    const roundLogs = profile.roundLogs, logRing = []; // High 档：树干画成圆角的柱子（game.js 在 build 前设 world.hqShapes）
    { // 截面：四段圆弧（半径 LR）中间用直边连起来，每个象限从一条边的中点走到下一条边的中点，贴图在每个象限里铺一遍
      const LR = .5, c = .5 - LR; // 半径 .5：截面是整圆（以前 .36 只是圆角方柱）
      for (let q = 0; q < 4; q++) {
        const a0 = q * Math.PI / 2, sx = Math.cos(a0 + Math.PI / 4) > 0 ? 1 : -1, sz = Math.sin(a0 + Math.PI / 4) > 0 ? 1 : -1, pts = [];
        pts.push([.5 * Math.cos(a0), .5 * Math.sin(a0), Math.cos(a0), Math.sin(a0)]);
        for (let i = 1; i < 4; i++) { const a = a0 + i / 4 * Math.PI / 2; pts.push([sx * c + LR * Math.cos(a), sz * c + LR * Math.sin(a), Math.cos(a), Math.sin(a)]); }
        pts.push([.5 * Math.cos(a0 + Math.PI / 2), .5 * Math.sin(a0 + Math.PI / 2), Math.cos(a0 + Math.PI / 2), Math.sin(a0 + Math.PI / 2)]);
        let len = 0; const sl = pts.map((p, i) => i ? (len += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])) : 0);
        logRing.push(pts.map((p, i) => [...p, sl[i] / len]));
      }
    }
    const roundLog = (b, x, y, z, sample = at, thickness = 1) => {
      const [top, side] = BLOCKS[b].tiles, out = solid;
      // 往上变细：从树根往上先有一段一样粗（整棵树高的四成，至少一格），再往上到树冠收到六成。只对顶上长着树冠的树；房子的木柱上下一样粗
      let below = 0, above = 0; while (below < 16 && sample(x, y - below - 1, z) === b) below++; while (above < 16 && sample(x, y + above + 1, z) === b) above++;
      const leafy = id => id === LEAF || id === CHERRY_LEAF || id === BANANA_LEAF || !!FRUIT_TREES[id];
      let tree = false; for (let dy = 0; dy <= 1 && !tree; dy++) for (let dx = -1; dx <= 1 && !tree; dx++) for (let dz = -1; dz <= 1 && !tree; dz++) tree = leafy(sample(x + dx, y + above + dy, z + dz)); // 这一列顶上一圈（3×3、两层）有树叶 = 树；房子的木柱、城里的木梁旁边没有树叶
      const under = sample(x, y - below - 1, z), hanging = under === AIR || see(under), link = hanging ? BRANCH_LINKS.find(([dx, dy, dz]) => sample(x + dx, y - below + dy, z + dz) === b) : null; // 只有悬空的才去找母枝（长在地上的树干不用查这 26 个邻居）
      const branch = hanging && (tree || !!link), floating = branch && below === 0; // 树枝：这一列最下面悬在空中或树叶里（不是长在地上），并且挨着树叶或别的原木（低处离树冠远的枝也算）
      const k = thickness * (branch ? .3 + hash(x0 + x, z0 + z, 516) * .12 : .64 + hash(x0 + x, z0 + z, 515) * .36); // 粗细：按这一列随机。树干半径 .32–.5，树枝细得多（.15–.21）
      const Ht = below + above + 1, straight = Math.max(1, Math.round(Ht * .4)), R = t => !tree || t <= straight ? k : k * (1 - .4 * (t - straight) / Math.max(1, Ht - straight));
      let glow = 1; for (const [lx, ly, lz] of lamps) { const q = (x + .5 - lx) ** 2 + (y + .5 - ly) ** 2 + (z + .5 - lz) ** 2; if (q <= 36) glow = Math.max(glow, 1.25 - q / 144); }
      let cov = 1; if (!world.lighting) for (let k = 1; k <= 6; k++) { const u = sample(x, y + k, z); if (u !== AIR && u !== WATER && !see(u) && !LOGS.has(u)) { cov = .42 + .06 * k; break; } }
      const col = l => { l *= cov * glow; out.col.push(l, l * .98, l * (1.14 - .22 * l)); };
      const shadeOf = n => n[0] * n[0] * (n[0] > 0 ? .88 : .62) + n[2] * n[2] * (n[2] > 0 ? .78 : .55) + n[1] * n[1] * (n[1] > 0 ? 1 : .45);
      const knot = (cx, cy, cz, r) => { // 树皮包着的圆球：枝杈拐弯处、枝头、树干顶
        const v0 = out.pos.length / 3, S = vegetationLOD?6:8, RG = vegetationLOD?3:5;
        for (let j = 0; j <= RG; j++) for (let i = 0; i <= S; i++) {
          const ph = Math.PI * j / RG, th = 6.283 * i / S, n = [Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)];
          out.pos.push(cx + n[0] * r, cy + n[1] * r, cz + n[2] * r); out.nor.push(...n); out.uv.push((side + .01 + i / S * .98) / ATLAS_TILES, .01 + j / RG * .98); col(shadeOf(n));
        }
        for (let j = 0; j < RG; j++) for (let i = 0; i < S; i++) { const a = v0 + j * (S + 1) + i, b2 = a + S + 1; out.idx.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
      };
      const y0 = floating ? .5 : 0; // 树枝最下面那一节：只从中心往上画（有上一节才画），往下改成斜着接到母枝的那段
      const step = branch || vegetationLOD ? 2 : 1; // 树干一圈 16 面，细树枝 8 面就够
      if (!floating || above) for (const ring of logRing) for (let i = 0; i + step < ring.length; i += step) { // 侧面
        const v = out.pos.length / 3;
        for (const [p, yy] of [[ring[i], y0], [ring[i + step], y0], [ring[i + step], 1], [ring[i], 1]]) {
          const kk = R(below + yy); out.pos.push(x + .5 + p[0] * kk, y + yy, z + .5 + p[1] * kk); out.nor.push(p[2], 0, p[3]);
          out.uv.push((side + .01 + p[4] * .98) / ATLAS_TILES, .01 + yy * .98);
          col(shadeOf([p[2], 0, p[3]]));
        }
        out.idx.push(v, v + 2, v + 1, v, v + 3, v + 2);
      }
      if (floating) { // 树枝的一节：从中心朝相邻的原木（先找斜下方，再找同一层）长一段斜的细枝接过去，拐弯处一个圆疙瘩，接口看不到缝
        if (link) {
          const A = [x + .5, y + .5, z + .5], B = [A[0] + link[0], A[1] + link[1], A[2] + link[2]], ax = [link[0], link[1], link[2]], L = Math.hypot(...ax), d = ax.map(q => q / L);
          const ref = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], e1 = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]], n1 = Math.hypot(...e1); for (let i = 0; i < 3; i++) e1[i] /= n1;
          const e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]], rad = .5 * R(0), v0 = out.pos.length / 3, SEG = 8;
          for (const [P, vv] of [[A, 0], [B, 1]]) for (let i = 0; i <= SEG; i++) {
            const t = i / SEG * 6.283, n = [0, 1, 2].map(q => e1[q] * Math.cos(t) + e2[q] * Math.sin(t));
            out.pos.push(...[0, 1, 2].map(q => P[q] + n[q] * rad)); out.nor.push(...n); out.uv.push((side + .01 + (i / SEG) * .98) / ATLAS_TILES, .01 + vv * .98);
            col(shadeOf(n));
          }
          for (let i = 0; i < SEG; i++) { const a = v0 + i, c = a + SEG + 1; out.idx.push(a, a + 1, c + 1, a, c + 1, c); }
        }
        knot(x + .5, y + .5, z + .5, .5 * R(0) * 1.04); // 拐弯处的圆疙瘩（也是没有下一节的枝头）
      }
      if (!floating) for (const [dy, l] of [[1, 1], [0, .45]]) { // 上下两头：上面或下面接着的不是树干才画（树枝的节点不画平头）
        const n = sample(x, y + (dy ? 1 : -1), z); if (LOGS.has(n) || (n !== AIR && n !== WATER && !see(n))) continue;
        if (tree && dy) { knot(x + .5, y + 1, z + .5, .5 * R(below + 1)); continue; } // 树干、树枝的顶端：圆头，不露切面
        const c = out.pos.length / 3; out.pos.push(x + .5, y + dy, z + .5); out.nor.push(0, dy ? 1 : -1, 0); out.uv.push((top + .5) / ATLAS_TILES, .5); col(l);
        const rim = logRing.flatMap(r => r.slice(0, -1));
        const kc = R(below + dy); for (const p of rim) { out.pos.push(x + .5 + p[0] * kc, y + dy, z + .5 + p[1] * kc); out.nor.push(0, dy ? 1 : -1, 0); out.uv.push((top + .5 + p[0] * .98) / ATLAS_TILES, .5 + p[1] * .98); col(l); }
        for (let i = 0; i < rim.length; i++) { const a = c + 1 + i, b2 = c + 1 + (i + 1) % rim.length; if (dy) out.idx.push(c, b2, a); else out.idx.push(c, a, b2); }
      }
    };
    const blob = (cx, cy, cz, rx, ry, rz, tilt, spin, colorAt, bend = 0, SEG = 8, RING = 5) => { // SEG×RING：分段数。果子在屏幕上很小，8×5 就够圆；一串串的小果（葡萄、香蕉）用 6×4 // 椭球（12×8 段）：先绕 z 歪 tilt（顶端朝 +x 倒），再绕竖轴转 spin；bend：下端往一边歪（芒果的腰果形）。colorAt(py, th) 给颜色
      if (paper || vegetationLOD===2) { SEG = 4; RING = 2; } else if(vegetationLOD===1){SEG=6;RING=3;} // 低画质：果子折成纸灯笼一样的八面体（8 个三角形）
      const v0 = solid.pos.length / 3, U = (140 + .5) / ATLAS_TILES, ca = Math.cos(tilt), sa = Math.sin(tilt), cs = Math.cos(spin), ss = Math.sin(spin);
      const rot = (a, b, c) => { const x1 = a * ca + b * sa, y1 = b * ca - a * sa; return [x1 * cs - c * ss, y1, x1 * ss + c * cs]; };
      for (let j = 0; j <= RING; j++) for (let i = 0; i <= SEG; i++) {
        const t = j / RING, phi = Math.PI * t, th = i / SEG * 6.283;
        let px = Math.sin(phi) * Math.cos(th), py = Math.cos(phi), pz = Math.sin(phi) * Math.sin(th);
        const taper = 1 - .18 * Math.max(0, py); px *= taper; pz *= taper; // 果蒂那头略收
        if (bend) px += Math.max(0, -py) ** 2 * bend;
        let nx = px / rx * ry, ny = py, nz = pz / rz * ry; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
        const [X, Y, Z] = rot(px * rx, py * ry, pz * rz), [NX, NY, NZ] = rot(nx, ny, nz), c = colorAt(py, th);
        solid.pos.push(cx + X, cy + Y, cz + Z); solid.nor.push(NX, NY, NZ); solid.uv.push(U + (i / SEG - .5) * .9 / ATLAS_TILES, .05 + t * .9);
        const l = .58 + .42 * Math.max(0, NY * .55 + NX * .25 + NZ * .2 + .35); solid.col.push(c[0] * l, c[1] * l, c[2] * l);
      }
      for (let j = 0; j < RING; j++) for (let i = 0; i < SEG; i++) { const a = v0 + j * (SEG + 1) + i, b2 = a + SEG + 1; solid.idx.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
    };
    const stalk = (cx, cz, y0, y1, r, col) => { // 细方柱（果柄、香蕉串的轴）
      const sv = solid.pos.length / 3, sq = [[-r, -r], [r, -r], [r, r], [-r, r]];
      for (const yy of [y0, y1]) for (const [dx, dz] of sq) { solid.pos.push(cx + dx, yy, cz + dz); solid.nor.push(Math.sign(dx), 0, Math.sign(dz)); solid.uv.push((140 + .5) / ATLAS_TILES, .5); solid.col.push(...col); }
      for (let i = 0; i < 4; i++) { const a = sv + i, b2 = sv + (i + 1) % 4; solid.idx.push(a, b2 + 4, b2, a, a + 4, b2 + 4); }
    };
    const fruits = (ft, x, y, z, wx, wz) => { // 果子：顶上细、下面圆，稍微歪一点；颜色从果蒂往下由青到熟，向阳一侧带红晕；再加一小截果柄
      const count = ft.n[0] + Math.floor(hash(wx, wz, y + 301) * (ft.n[1] - ft.n[0] + 1));
      if (ft.bunch) { // 葡萄：木质藤从地上长到顶，每串五层小圆珠，越往下越少、越收拢；颜色每颗略有深浅，有一层白霜似的灰紫
        if (at(x, y - 1, z) !== WATER && !FRUIT_TREES[at(x, y - 1, z)]) stalk(x + .5, z + .5, y, y + .85, .028, [.3, .22, .12]);
        for (let k = 0; k < count; k++) {
          const h = j => hash(wx, wz, y * 13 + k * 7 + j), cx = x + .25 + h(2) * .5, cz = z + .25 + h(3) * .5, ty = y + .5 + h(4) * .2;
          stalk(cx, cz, ty, ty + .1, .008, [.3, .26, .1]);
          [4, 4, 3, 2, 1].forEach((n, L) => { for (let i = 0; i < n; i++) {
            const a = i / n * 6.283 + L * .7 + h(5), rr = n > 1 ? .05 * (1 - L / 6) : 0, tone = .85 + hash(wx + i, wz + L, y + k) * .3;
            blob(cx + Math.cos(a) * rr, ty - .025 - L * .045, cz + Math.sin(a) * rr, ...ft.r, 0, 0, (py, th) => [0, 1, 2].map(c => (ft.mid[c] + (ft.top[c] - ft.mid[c]) * Math.max(0, py) * .6) * tone), 0, 6, 4);
          } });
        }
        return;
      }
      for (let k = 0; k < count; k++) {
        const h = j => hash(wx, wz, y * 13 + k * 7 + j), [rx, ry, rz] = ft.r.map(r => r * (.85 + h(1) * .3));
        const cx = x + .2 + h(2) * .6, cz = z + .2 + h(3) * .6, cy = y + .02 + ry + h(4) * .12, blushDir = h(7) * 6.283;
        blob(cx, cy, cz, rx, ry, rz, (h(5) - .5) * .5, h(6) * 6.283, (py, th) => {
          const ripe = Math.min(1, (1 - py) * .8), sunSide = Math.max(0, Math.cos(th - blushDir)) * Math.max(0, 1 - Math.abs(py)) * .8;
          return [0, 1, 2].map(a => (ft.top[a] + (ft.mid[a] - ft.top[a]) * ripe) * (1 - sunSide) + ft.blush[a] * sunSide);
        }, ft === FRUIT_TREES[152] ? .35 : 0);
        const top = cy + ry * .95; stalk(cx, cz, top, top + .09, .008, [.17, .12, .05]);
      }
    };
    const gourd = (b, x, y, z, wx, wz) => { // 南瓜、西瓜：圆的，坐在这一格的地上。南瓜扁圆、一瓣瓣的棱、顶上凹进去一个瓜蒂；西瓜是横躺的长椭球，条纹顺着长的方向
      const pk = b === PUMPKIN, s = .9 + hash(wx, wz, y + 811) * .15, side = BLOCKS[b].tiles[1], S = 20, RG = 8, v0 = solid.pos.length / 3, turn = hash(wx, wz, y + 812) * 6.283;
      const R = pk ? [.45 * s, .33 * s] : [.46 * s, .34 * s]; // 南瓜：[半径, 半高]；西瓜：[半长, 半径]
      const P = (th, ph) => { // th：绕轴一圈，ph：从一头到另一头
        if (pk) { const lobe = .93 + .07 * Math.abs(Math.sin(5 * th)), sp = Math.sin(ph), cp = Math.cos(ph), dimple = 1 - .22 * Math.exp(-((ph / .35) ** 2)); // 顶上（ph≈0）凹下去一点
          return [x + .5 + R[0] * lobe * sp * Math.cos(th + turn), y + R[1] + R[1] * cp * dimple, z + .5 + R[0] * lobe * sp * Math.sin(th + turn)]; }
        const a = R[0] * Math.cos(ph), r = R[1] * Math.sin(ph), ct = Math.cos(turn), st = Math.sin(turn), u = a, w = r * Math.cos(th);
        return [x + .5 + u * ct - w * st, y + R[1] + r * Math.sin(th), z + .5 + u * st + w * ct];
      };
      for (let j = 0; j <= RG; j++) for (let i = 0; i <= S; i++) {
        const th = i / S * 6.283, ph = Math.max(1e-3, Math.min(Math.PI - 1e-3, j / RG * Math.PI)), e = 1e-3, p = P(th, ph);
        const dp = P(th, ph + e).map((q, k) => q - p[k]), dt = P(th + e, ph).map((q, k) => q - p[k]);
        let n = [dt[1] * dp[2] - dt[2] * dp[1], dt[2] * dp[0] - dt[0] * dp[2], dt[0] * dp[1] - dt[1] * dp[0]]; const nl = Math.hypot(...n) || 1; n = n.map(q => q / nl);
        const out = [p[0] - x - .5, p[1] - y - R[1], p[2] - z - .5]; if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map(q => -q); // 法线朝外
        solid.pos.push(...p); solid.nor.push(...n); solid.uv.push((side + .01 + i / S * .98) / ATLAS_TILES, .01 + (1 - j / RG) * .98);
        const l = (.58 + .42 * Math.max(0, n[1] * .55 + n[0] * .25 + n[2] * .2 + .35)) * (pk ? 1 : .95); solid.col.push(l, l, l);
      }
      for (let j = 0; j < RG; j++) for (let i = 0; i < S; i++) { const a = v0 + j * (S + 1) + i, c = a + S + 1; solid.idx.push(a, a + 1, c, a + 1, c + 1, c); }
      if (pk) stalk(x + .5, z + .5, y + R[1] * 1.62, y + R[1] * 2 + .07, .028, [.36, .42, .18]); // 瓜蒂
    };
    const bananaCrown = (x, y, z, wx, wz) => { // 香蕉树：每格三四片长长的芭蕉叶，从中间往外拱起再垂下（两段，叶子贴图 141 自己带撕裂的边）；树冠最下层偶尔挂一串香蕉
      const seed = hash(wx, wz, y + 61), n = 3 + (seed > .5 ? 1 : 0), T = 141;
      for (let k = 0; k < n; k++) {
        const a = seed * 6.283 + k * 6.283 / n + (hash(wx, wz, y + k) - .5) * .6, d = [Math.cos(a), Math.sin(a)], w = [-d[1] * .2, d[0] * .2], len = 1 + hash(wx, wz, y + k + 9) * .35;
        const rise = .2 + hash(wx, wz, y + k + 19) * .15, sec = [[0, .1, 0], [.5 * len, .1 + rise, .45], [len, -.08, 1]].map(([r, h, v]) => [x + .5 + d[0] * r, y + .45 + h, z + .5 + d[1] * r, v]);
        const shade = .8 + hash(wx, wz, y + k + 29) * .2;
        for (let s = 0; s < 2; s++) for (const back of [0, 1]) {
          const A = sec[s], B = sec[s + 1], P = [[A, -1], [A, 1], [B, 1], [B, -1]], vv = flora.pos.length / 3;
          for (const [S, sg] of P) { flora.pos.push(S[0] + w[0] * sg, S[1], S[2] + w[1] * sg); flora.uv.push((T + .5 + sg * .49) / ATLAS_TILES, .01 + S[3] * .98); flora.nor.push(0, 1, 0); flora.col.push(shade, shade, shade * .95); }
          if (back) flora.idx.push(vv, vv + 2, vv + 1, vv, vv + 3, vv + 2); else flora.idx.push(vv, vv + 1, vv + 2, vv, vv + 2, vv + 3);
        }
      }
      if (at(x, y - 1, z) === BANANA_LEAF || hash(wx, wz, y + 71) > .3) return;
      const cx = x + .5, cz = z + .5, green = hash(wx, wz, y + 73);
      stalk(cx, cz, y - .5, y + .1, .016, [.25, .33, .12]);
      for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 6; i++) { // 三把香蕉，每把六根：一根根朝上翘，顶端发黑
        const ang = i / 6 * 6.283 + ring * .5, yy = y - .06 - ring * .13;
        blob(cx + Math.cos(ang) * .05, yy, cz + Math.sin(ang) * .05, .019, .07, .019, .55, ang, py => Math.abs(py) > .7 ? [.22, .2, .1] : [.5 + .45 * green * (1 - ring * .15), .62 + .22 * green, .17 + .05 * green], .25, 6, 4);
      }
      blob(cx, y - .55, cz, .04, .075, .04, 0, 0, py => [.42 + py * .08, .1, .22]); // 香蕉花苞：紫红色
    };
    const framedGlass = (x, y, z) => { // High 档有框玻璃：每个露出来的面上一圈立体的铝条（凸出面外 4 厘），中间一层玻璃面；铝条的 UV 指向贴图第 17 格的边框带，realism.js 给它上铝合金材质
      const FW = .04, FD = .04, ALU = (17 + .03) / ATLAS_TILES;
      let glow = 1; for (const [lx, ly, lz] of lamps) { const q = (x + .5 - lx) ** 2 + (y + .5 - ly) ** 2 + (z + .5 - lz) ** 2; if (q <= 36) glow = Math.max(glow, 1.25 - q / 144); }
      const box = (lo, hi) => { for (const ff of FACES) {
        const v = solid.pos.length / 3, l = ff.s * glow;
        for (const c of ff.c) { solid.pos.push(...c.map((k, a) => k ? hi[a] : lo[a])); solid.nor.push(...ff.d); solid.uv.push(ALU, .5); solid.col.push(l, l * .99, l * 1.02); }
        solid.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
      } };
      for (const f of FACES) {
        const n = at(x + f.d[0], y + f.d[1], z + f.d[2]);
        if (!(n === AIR || n === WATER || (see(n) && n !== GLASS))) continue;
        const P = f.c.map(c => [x + c[0], y + c[1], z + c[2]]), mid = [0, 1, 2].map(a => (P[0][a] + P[2][a]) / 2);
        for (let i = 0; i < 4; i++) { // 四条边各一根铝条：沿边整长，往面中心方向宽 FW，往外凸 FD（相邻两块的铝条并排成一根完整的竖框）
          const A = P[i], B = P[(i + 1) % 4], pts = [A, B];
          const inward = [0, 1, 2].map(a => Math.sign(mid[a] - (A[a] + B[a]) / 2) * FW);
          for (const p of [A, B]) { pts.push(p.map((k, a) => k + inward[a])); pts.push(p.map((k, a) => k + f.d[a] * FD)); pts.push(p.map((k, a) => k + inward[a] + f.d[a] * FD)); }
          box([0, 1, 2].map(a => Math.min(...pts.map(p => p[a]))), [0, 1, 2].map(a => Math.max(...pts.map(p => p[a]))));
        }
        const q = pane.pos.length / 3;
        for (const p of P) { pane.pos.push(...p.map((k, a) => k + f.d[a] * .003)); pane.nor.push(...f.d); pane.uv.push(0, 0); pane.col.push(1, 1, 1); }
        pane.idx.push(q, q + 1, q + 2, q, q + 2, q + 3);
      }
    };
    // Subdivided, gently inset silhouette; shared world coordinates keep edges joined.
    const strawSurface=(x,y,z,f)=>{
      const steps=paper?2:6,origin=[x,y,z];
      const point=(u,v)=>{
        const local=f.c[0].map((c,a)=>c+(f.c[1][a]-c)*u+(f.c[3][a]-c)*v);
        const jitter=hash(Math.round((x0+x+local[0])*12),Math.round((y+local[1])*12)*997+Math.round((z0+z+local[2])*12),1921);
        return local.map((q,a)=>{
          if(q!==0&&q!==1)return origin[a]+q;
          const d=[0,0,0];d[a]=q===0?-1:1;
          if(at(x+d[0],y+d[1],z+d[2])===53)return origin[a]+q;
          return origin[a]+q+(q===0?1:-1)*(.012+jitter*.028);
        });
      };
      for(let j=0;j<steps;j++)for(let i=0;i<steps;i++){
        const corners=[[i/steps,j/steps],[(i+1)/steps,j/steps],[(i+1)/steps,(j+1)/steps],[i/steps,(j+1)/steps]],base=solid.pos.length/3;
        for(const [u,v] of corners){solid.pos.push(...point(u,v));solid.nor.push(...f.d);
          const uv=UV[0].map((c,a)=>c+(UV[1][a]-c)*u+(UV[3][a]-c)*v);solid.uv.push((20+uv[0])/ATLAS_TILES,uv[1]);solid.col.push(f.s,f.s*.98,f.s*(1.14-.22*f.s));}
        solid.idx.push(base,base+1,base+2,base,base+2,base+3);
      }
    };
    // Small bent straw bundles share the block mesh: no objects or per-frame work.
    const strawFace=(x,y,z,f)=>{
      if(paper)return;
      const N=f.d,U=N[1]?[1,0,0]:[N[2],0,-N[0]],V=N[1]?[0,0,-N[1]]:[0,1,0];
      const count=profile.roundLogs?12:5;
      for(let j=0;j<count;j++){
        const seed=k=>hash(x0+x+j*19,y*131+z0+z,k),u=.035+seed(1911)*.93,v=.04+seed(1912)*.78;
        const len=.16+seed(1913)*.28,lean=(seed(1914)-.5)*.12,r=.006+seed(1915)*.007;
        const centers=[0,.55,1].map(t=>[0,1,2].map(a=>[x,y,z][a]+.5+N[a]*(.475+Math.sin(t*Math.PI*.8)*(.035+seed(1916)*.045))+U[a]*(u-.5+lean*t*t)+V[a]*(v-.5+len*t)));
        for(let k=0;k<2;k++)for(let side=0;side<3;side++){
          const ring=(station,corner)=>{const angle=corner*Math.PI*2/3,rad=r*(station===2?.18:1);return centers[station].map((c,a)=>c+U[a]*Math.cos(angle)*rad+N[a]*Math.sin(angle)*rad);};
          const P=[ring(k,side),ring(k,side+1),ring(k+1,side+1),ring(k+1,side)],a=P[1].map((q,i)=>q-P[0][i]),b=P[3].map((q,i)=>q-P[0][i]);
          const normal=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mag=Math.hypot(...normal)||1,base=solid.pos.length/3,tone=.88+seed(1917)*.12;
          for(let q=0;q<4;q++){solid.pos.push(...P[q]);solid.nor.push(...normal.map(n=>n/mag));solid.uv.push((20+.08+seed(1918)*.8+UV[q][0]*.025)/ATLAS_TILES,.1+UV[q][1]*.65);solid.col.push(tone,tone*.98,tone*.93);}
          solid.idx.push(base,base+1,base+2,base,base+2,base+3);
        }
      }
    };
    const lamps = []; // 本区块和周围八个区块里的灯（换算成本区块的局部坐标）：灯光只在建网格时算，不做逐帧光照
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const d = world.chunk(cx + dx, cz + dz);
      for (let i = d.indexOf(LAMP); i >= 0; i = d.indexOf(LAMP, i + 1)) lamps.push([(i & 15) + dx * CH, i >> 8, ((i >> 4) & 15) + dz * CH]);
    }
    // —— 不是整格的方块：用长方体或两片交叉的面拼出来，都画进实心网格（贴图带镂空）——
    const slab = (x0, y0, z0, x1, y1, z1, tile, v0=0, v1=1) => { // 一个长方体的六个面
      for (const f of FACES) {
        const v = solid.pos.length / 3, l = f.s * 0.95;
        for (let i = 0; i < 4; i++) {
          const k = f.c[i];
          solid.pos.push(k[0] ? x1 : x0, k[1] ? y1 : y0, k[2] ? z1 : z0);
          solid.nor.push(f.d[0], f.d[1], f.d[2]);
          solid.uv.push((tile + UV[i][0]) / ATLAS_TILES, v0+UV[i][1]*(v1-v0));
          solid.col.push(l, l * 0.98, l * (1.14 - 0.22 * l));
        }
        solid.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
      }
    };
    const cross = (x, y, z, tile, v0, v1, h0, h1, tint, ua = 0.01, ub = 0.99, width = 1) => { // ua、ub：只用这一格贴图横向的一段 // 两片交叉的竖面，正反都画：花草用
      for (const [ax, az, bx, bz] of [[0.12, 0.12, 0.88, 0.88], [0.12, 0.88, 0.88, 0.12]]) for (const flip of [0, 1]) {
        const v = flora.pos.length / 3, A = (flip ? [bx, bz] : [ax, az]).map(v=>.5+(v-.5)*width), B = (flip ? [ax, az] : [bx, bz]).map(v=>.5+(v-.5)*width);
        flora.pos.push(x + A[0], y + h0, z + A[1], x + B[0], y + h0, z + B[1], x + B[0], y + h1, z + B[1], x + A[0], y + h1, z + A[1]);
        const u0 = (tile + (flip ? ub : ua)) / ATLAS_TILES, u1 = (tile + (flip ? ua : ub)) / ATLAS_TILES;
        flora.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
        for (let i = 0; i < 4; i++) { flora.nor.push(0, 1, 0); flora.col.push(tint[0], tint[1], tint[2]); }
        flora.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
      }
    };
    const clump = (x, y, z, tile, cx, cz, h, R, rot, dir, tilt, shade = 1) => { // 一小团叶子的贴片：中心 (cx,h,cz)、半边长 R，先绕竖轴转 rot，再朝 dir 方向往外倾 tilt；正反都画。几团高低、朝向不同的叠在一起，从上往下看有层次，不像一张贴图
      const kx = Math.sin(dir), kz = -Math.cos(dir), c = Math.cos(tilt), sn = Math.sin(tilt); // 绕水平轴 k 转 tilt（Rodrigues），k 取成让朝上的法线往 dir 方向倒
      const tiltV = ([vx, vy, vz]) => { const d = kx * vx + kz * vz; return [vx * c - kz * vy * sn + kx * d * (1 - c), vy * c + (kz * vx - kx * vz) * sn, vz * c + kx * vy * sn + kz * d * (1 - c)]; };
      const A = [Math.cos(rot) * R, 0, Math.sin(rot) * R], B = [-Math.sin(rot) * R, 0, Math.cos(rot) * R], a = tiltV(A), b = tiltV(B);
      const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + cx + a[0] * i + b[0] * j, y + h + a[1] * i + b[1] * j, z + cz + a[2] * i + b[2] * j]), U = [.01, .99, .99, .01], V = [.01, .01, .99, .99];
      for (const order of [[0, 1, 2, 3], [3, 2, 1, 0]]) { const v = flora.pos.length / 3; for (const i of order) { flora.pos.push(...P[i]); flora.uv.push((tile + U[i]) / ATLAS_TILES, V[i]); flora.nor.push(0, 1, 0); flora.col.push(PLAIN[0] * shade, PLAIN[1] * shade, PLAIN[2] * shade); } flora.idx.push(v, v + 1, v + 2, v, v + 2, v + 3); }
    };
    const PETAL = { 68: [0, 0], 69: [1, 0], 70: [0, 1] }, PLAIN = [0.95, 0.95, 0.95]; // 红黄蓝花：花头在第 124 格的哪个角（flower-art.js 画的）
    const head = (x, y, z, tile, qx, qy, hc, size, e, yaw) => { // 花头：一片斜朝上的面，正反都画；e 是面朝向离水平面的仰角，yaw 是朝哪边
      const s = Math.sin(yaw), c = Math.cos(yaw), se = Math.sin(e), ce = Math.cos(e), h = size / 2;
      const r = [c * h, 0, -s * h], u = [-s * se * h, ce * h, -c * se * h], C = [x + .5 + s * ce * .06, y + hc, z + .5 + c * ce * .06]; // 花头往朝向那边探出一点，茎看起来是弯过去的
      const P = (a, b) => [C[0] + r[0] * a + u[0] * b, C[1] + r[1] * a + u[1] * b, C[2] + r[2] * a + u[2] * b];
      const u0 = (tile + qx * .5 + .01) / ATLAS_TILES, u1 = (tile + qx * .5 + .49) / ATLAS_TILES, v0 = qy ? .01 : .51, v1 = qy ? .49 : .99;
      for (const flip of [0, 1]) {
        const v = flora.pos.length / 3, L = flip ? 1 : -1;
        flora.pos.push(...P(L, -1), ...P(-L, -1), ...P(-L, 1), ...P(L, 1));
        flora.uv.push(flip ? u1 : u0, v0, flip ? u0 : u1, v0, flip ? u0 : u1, v1, flip ? u1 : u0, v1);
        for (let i = 0; i < 4; i++) { flora.nor.push(0, 1, 0); flora.col.push(PLAIN[0], PLAIN[1], PLAIN[2]); }
        flora.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
      }
    };
    function twig(A,B,r,tile=6){
     const d=B.map((v,i)=>v-A[i]),length=Math.hypot(...d);if(length<.001)return;for(let i=0;i<3;i++)d[i]/=length;
     const u=Math.abs(d[1])>.9?[1,0,0]:[d[2],0,-d[0]],ul=Math.hypot(...u);for(let i=0;i<3;i++)u[i]/=ul;
     const v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]],base=solid.pos.length/3;
     for(let end=0;end<2;end++)for(let n=0;n<=5;n++){const a=n*Math.PI*2/5,normal=u.map((q,i)=>q*Math.cos(a)+v[i]*Math.sin(a)),P=end?B:A;
      solid.pos.push(...P.map((q,i)=>q+normal[i]*r*(end?.7:1)));solid.nor.push(...normal);solid.uv.push((tile+.01+n/5*.98)/ATLAS_TILES,.01+end*.98);solid.col.push(.65,.59,.48);}
     for(let n=0;n<5;n++){const a=base+n;solid.idx.push(a,a+1,a+7,a,a+7,a+6);}
    }
    const leafSpeciesCache=new Map();
    function leafSpecies(b,x,y,z){
     if(b!==LEAF&&b!==BANANA_LEAF)return Trees.list.findIndex(d=>d.leaf===b);
     const key=[b,x,y,z].join(',');if(leafSpeciesCache.has(key))return leafSpeciesCache.get(key);
     let index=b===BANANA_LEAF?7:0,best=Infinity;
     for(let dx=-4;dx<=4;dx++)for(let dz=-4;dz<=4;dz++)for(let dy=-7;dy<=2;dy++){
      const id=at(x+dx,y+dy,z+dz),i=Trees.list.findIndex(d=>d.leaf===b&&d.log===id),dist=dx*dx+dz*dz+dy*dy*.3;
      if(i>=0&&dist<best){index=i;best=dist;}
     }leafSpeciesCache.set(key,index);return index;
    }
    function leafCluster(b,x,y,z,species=leafSpecies(b,x,y,z),frondLength=3,sample=at){
      if(species===10){
       // Leaf sheaths overlap the trunk tip; the crown is rooted, never suspended above it.
       const crownScale=Math.min(1,frondLength/2.2),cx=x+.5,cz=z+.5;
       twig([cx,y-.80*crownScale,cz],[cx,y+.16*crownScale,cz],.22*crownScale,163);
       for(let tier=0;tier<3;tier++){
        const count=tier===2?4:6,origin=y+[-.52,-.18,.06][tier]*crownScale;
        for(let n=0;n<count;n++){
         const angle=n*Math.PI*2/count+tier*.47+.17,length=frondLength*[.94,1,.65][tier]*(.93+.08*Math.sin(n*2.3+tier)),base=leaves.pos.length/3,
          point=t=>[cx+Math.cos(angle)*(.10*crownScale+t*length),origin+Math.sin(t*Math.PI)*[.25,.60,.85][tier]*crownScale-t*t*[1.18,.68,.12][tier]*crownScale,cz+Math.sin(angle)*(.10*crownScale+t*length)];
         const frondSteps=vegetationLOD===2?4:vegetationLOD===1?6:8;
         for(let j=0;j<=frondSteps;j++){const t=j/frondSteps,P=point(t),width=.44*crownScale;
          for(const side of [-1,1]){leaves.pos.push(P[0]-Math.sin(angle)*side*width,P[1],P[2]+Math.cos(angle)*side*width);leaves.nor.push(0,1,0);leaves.uv.push((10+.003+(side+1)*.497)/11,.003+t*.994);leaves.col.push(.80+tier*.04,.91+tier*.04,.72+tier*.04);leaves.wind.push(t*t,.5+n+tier*2);}
          if(j<frondSteps){const q=base+j*2;leaves.idx.push(q,q+1,q+2,q+1,q+3,q+2);}
          // A visible rachis joins each feather leaf all the way back to its sheath.
          if(j>0)twig(point((j-1)/frondSteps),P,(.024-.014*t)*crownScale,163);
         }
         twig([cx,origin-.09*crownScale,cz],point(.08),.038*crownScale,163);
        }
       }return;
      }
        const blossom=b===CHERRY_LEAF,cluster=blossom?cherry:leaves,ft=FRUIT_TREES[b],lt=ft?ft.leaf:[1,1,1];
        const wx=x0+x,wz=z0+z,seed=hash(wx,wz,y+87);
        const dense=FACES.filter(f=>at(x+f.d[0],y+f.d[1],z+f.d[2])===b).length;
        const hub=[x+.5,y+.18,z+.5];
        if(species!==8&&vegetationLOD<2){let anchor=null,best=Infinity;
         for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)for(let dy=-3;dy<=1;dy++){const id=sample(x+dx,y+dy,z+dz),dist=dx*dx+dy*dy+dz*dz;if(id===(Trees.list[species]?.log||6)&&dist<best){best=dist;anchor=[x+dx+.5,y+dy+.65,z+dz+.5];}}
         if(anchor)twig(anchor,hub,.025,BLOCKS[Trees.list[species]?.log||6].tiles[1]);
        }
        // Four independently oriented branch cards give depth from above and from the side.
        for(let card=0;card<(paper?4:6);card++){
          if(paper&&card===2)continue; // 低画质：每格树叶 3 张纸片（少一张竖的，俯视那张留着）
          const angle=seed*6.283+card*2.05,pitch=card===3?1.08:(hash(wx,wz,y+card+99)-.5)*.8;
          const u=[Math.cos(angle),0,Math.sin(angle)],v=[-Math.sin(angle)*Math.sin(pitch),Math.cos(pitch),Math.cos(angle)*Math.sin(pitch)];
          const normal=[-Math.sin(angle)*Math.cos(pitch),-Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)];
          const center=[x+.5+Math.cos(angle)*.20,y+.42+hash(wx,wz,y+card+113)*.28,z+.5+Math.sin(angle)*.20];
          const width=1.18+hash(wx,wz,y+card+111)*.27,height=1.08+hash(wx,wz,y+card+112)*.18;
          const stemBase=center.map((q,i)=>q-v[i]*height*.44);
          if(vegetationLOD<2)twig(hub,stemBase,.012,BLOCKS[Trees.list[species]?.log||6].tiles[1]);
          const base=cluster.pos.length/3,shade=(dense>=5?.72:.9)*(0.85+hash(wx,wz,y+card+114)*.15);
          for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
            for(let axis=0;axis<3;axis++)cluster.pos.push(center[axis]+(a-.5)*width*u[axis]+(b-.5)*height*v[axis]);
            cluster.nor.push(...normal);cluster.uv.push(blossom?a:(Math.max(0,species)+.003+a*.994)/11,b);cluster.col.push(shade*lt[0],shade*(blossom?.96:1)*lt[1],shade*(blossom?.98:.88)*lt[2]);
            cluster.wind.push(b,seed*6.283);
          }
          cluster.idx.push(base,base+1,base+2,base,base+2,base+3);
        }
        if(ft&&(ft.bunch?at(x,y-1,z)!==b:at(x,y-1,z)===AIR))fruits(ft,x,y,z,wx,wz); // 只在底下是空的那些格子挂果（压在别的方块上的看不见，不画）。果子挂在树冠最下面一层
    }
    function grapeFrame(x,y,z,sample=at){
     const left=sample(x-1,y,z)===GRAPE_VINE,right=sample(x+1,y,z)===GRAPE_VINE,above=sample(x,y+1,z)===GRAPE_VINE;
     // Slender trellis posts and rails support the climbing vine; never a log trunk.
     if(!left)slab(x+.12,y,z+.44,x+.20,y+1,z+.52,6);
     if(!right)slab(x+.80,y,z+.44,x+.88,y+1,z+.52,6);
     for(const h of [.30,.82])slab(x+.14,y+h,z+.46,x+.86,y+h+.035,z+.50,6);
     if(!above)slab(x+.12,y+.96,z+.42,x+.88,y+1.03,z+.54,6);
     twig([x+.42,y,z+.50],[x+.55,y+.55,z+.52],.018);twig([x+.55,y+.55,z+.52],[x+.42,y+1,z+.50],.015);
     leafCluster(GRAPE_VINE,x,y,z,8,1,sample);
    }
    const shape = (b, x, y, z) => {
      if(b>=834&&b<=838){
        const A=[x+.5,y,z+.5],end=(angle,r,h)=>[x+.5+Math.cos(angle)*r,y+h,z+.5+Math.sin(angle)*r];
        // Closed surfaces with geometric normals: waxy ridges catch light as the camera moves.
        const face=(P,Q,R,tint,center)=>{
          let ab=Q.map((v,i)=>v-P[i]),ac=R.map((v,i)=>v-P[i]),n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
          const len=Math.hypot(...n);if(len<1e-9)return;n=n.map(v=>v/len);
          if(center&&n.reduce((v,q,i)=>v+q*((P[i]+Q[i]+R[i])/3-center[i]),0)<0){[Q,R]=[R,Q];n=n.map(v=>-v);}
          const v=solid.pos.length/3,light=.73+.22*Math.max(0,n[1])+.05*n[0];
          for(const p of [P,Q,R]){solid.pos.push(...p);solid.nor.push(...n);solid.uv.push(163.5/ATLAS_TILES,.5);solid.col.push(...tint.map(c=>c*light));}solid.idx.push(v,v+1,v+2);
        };
        if(b===834||b===837||b===838){
          // Fine pointed needles use three faces rather than thick branch cylinders.
          const spines=(P,N,seed)=>{
            const L=Math.hypot(...N);N=N.map(v=>v/L);const U=Math.abs(N[1])<.9?[-N[2],0,N[0]]:[1,0,0],ul=Math.hypot(...U);for(let k=0;k<3;k++)U[k]/=ul;
            const V=[N[1]*U[2]-N[2]*U[1],N[2]*U[0]-N[0]*U[2],N[0]*U[1]-N[1]*U[0]],count=profile.cactusNeedles;
            for(let n=0;n<count;n++){const a=n*2.399+seed,spread=n?.48:0,len=.025+.014*(.5+.5*Math.sin(seed+n*3)),D=N.map((q,k)=>q+spread*(Math.cos(a)*U[k]+Math.sin(a)*V[k])),T=P.map((q,k)=>q+D[k]*len),r=.0013;
              const base=Array.from({length:3},(_,j)=>P.map((q,k)=>q+r*(Math.cos(j*2*Math.PI/3)*U[k]+Math.sin(j*2*Math.PI/3)*V[k])));
              for(let j=0;j<3;j++){const start=solid.pos.length/3;for(const p of [base[j],base[(j+1)%3],T]){solid.pos.push(...p);solid.nor.push(...N);solid.uv.push(164.5/ATLAS_TILES,.5);solid.col.push(.94,.91,.76);}solid.idx.push(start,start+1,start+2);}
            }
          };
          const ribbed=(cx,cy,cz,h,r)=>{
            const N=profile.cactusSides,levels=[0,.12,.82,.95,1],rings=levels.map(t=>Array.from({length:N},(_,i)=>{const a=i*2*Math.PI/N,rr=r*(.85+.15*Math.cos(a*8))*(t>.82?Math.sqrt(Math.max(.015,1-((t-.82)/.18)**2)):1);return [cx+Math.cos(a)*rr,cy+t*h,cz+Math.sin(a)*rr];}));
            for(let j=0;j<rings.length-1;j++)for(let i=0;i<N;i++){const k=(i+1)%N,C=[cx,cy+(levels[j]+levels[j+1])*h/2,cz],tint=i%4===0?[.67,.91,.58]:[.51,.76,.43];face(rings[j][i],rings[j+1][i],rings[j+1][k],tint,C);face(rings[j][i],rings[j+1][k],rings[j][k],tint,C);}
            for(let i=0;i<N;i++)face(rings[4][i],[cx,cy+h,cz],rings[4][(i+1)%N],[.68,.88,.52],[cx,cy+h-.01,cz]);
            const rows=Math.max(3,Math.ceil(h/profile.cactusRows));
            for(let i=0;i<8;i++)for(let j=1;j<=rows;j++){const a=i*Math.PI/4,t=.06+(j-.5+(i%2)*.24)/rows*.80,P=[cx+Math.cos(a)*r,cy+t*h,cz+Math.sin(a)*r];spines(P,[Math.cos(a),.12,Math.sin(a)],i*2.1+j*.73);}

          };
          if(b===838){
            const N=32,R=10,radius=.25,C=[x+.5,y+.23,z+.5],rings=[];
            for(let j=0;j<=R;j++){const ph=j*Math.PI/R;rings.push(Array.from({length:N},(_,i)=>{const a=i*2*Math.PI/N,r=radius*Math.sin(ph)*(.88+.12*Math.cos(a*8));return [C[0]+Math.cos(a)*r,C[1]+Math.cos(ph)*.24,C[2]+Math.sin(a)*r];}));}
            for(let j=0;j<R;j++)for(let i=0;i<N;i++){const k=(i+1)%N,tint=i%4===0?[.77,.97,.58]:[.51,.75,.39];face(rings[j][i],rings[j+1][i],rings[j+1][k],tint,C);face(rings[j][i],rings[j+1][k],rings[j][k],tint,C);}
            for(let j=roundLogs?1:2;j<9;j+=roundLogs?1:2)for(let i=0;i<8;i++){const P=rings[j][i*4],D=P.map((v,k)=>v-C[k]);spines(P,D,i*1.7+j*.8);}

          }else{
            const giant=b===837,rand=k=>hash(x+x0,z+z0,870+k),count=giant?5+Math.floor(rand(0)*4):1;
            for(let i=0;i<count;i++){
              const a=i*2.399+rand(1)*6.283,spread=i? .20+rand(i+2)*.18:0,cx=x+.5+Math.cos(a)*spread,cz=z+.5+Math.sin(a)*spread;
              const h=giant?(i===0?2.45+rand(20)*.5:.65+rand(i+30)*1.5):.96,r=giant?(i===0?.18:.085+rand(i+40)*.045):.18;
              ribbed(cx,y,cz,h,r);
              // Upright forks grow from the parent stem through a short angled elbow.
              const arms=profile.cactusBranches?(i===0?(giant?3:2):(giant&&rand(i+50)>.45?1:0)):0;
              for(let j=0;j<arms;j++){const angle=a+j*2.65+rand(i+j+60),baseH=h*(.32+j*.16),reach=giant?.22+rand(i+j+70)*.17:.28;
                const P=[cx,y+baseH,cz],B=[cx+Math.cos(angle)*reach,y+baseH+.10,cz+Math.sin(angle)*reach],ar=r*.52;
                twig(P,B,ar,163);ribbed(B[0],B[1]-.025,B[2],giant?.35+rand(i+j+80)*.55:.27,ar);
              }
            }

          }
        }else if(b===836){
          twig(A,end(0,.03,.43),.035,6);for(let i=0;i<7;i++){const a=i*2.4,B=end(a,.28,.35+(i%3)*.09);twig([x+.5,y+.18,z+.5],B,.018,6);twig(B,end(a+.2,.4,.57),.009,6);}
        }else{
          for(let i=0;i<15;i++){
            const a=i*2.4,r=i<9?.44+.035*Math.sin(i*3):.22,h=i<9?.25+.06*Math.sin(i):.62,segments=vegetationLOD===2?3:6;
            const center=t=>end(a+.13*t*t,r*t,.035+h*t+.20*Math.sin(Math.PI*t)*(i<9?1:.5));
            const rings=[];
            for(let j=0;j<=segments;j++){const t=j/segments,C=center(t),width=.085*(.25+.75*Math.sin(Math.PI*Math.pow(t,.8)))*(1-t*.88),thick=.026*(1-t)+.001;
              const W=[-Math.sin(a)*width,0,Math.cos(a)*width];
              rings.push([C.map((v,k)=>v+W[k]),[C[0],C[1]+thick,C[2]],C.map((v,k)=>v-W[k]),[C[0],C[1]-thick*.65,C[2]]]);
            }
            for(let j=0;j<segments;j++)for(let k=0;k<4;k++){const q=(k+1)%4,C=center((j+.5)/segments),tint=k<2?[.58+.05*Math.sin(i),.86,.73]:[.36,.59,.47];face(rings[j][k],rings[j+1][k],rings[j+1][q],tint,C);face(rings[j][k],rings[j+1][q],rings[j][q],tint,C);}
            const tip=center(1.025);for(let k=0;k<4;k++)face(rings[segments][k],tip,rings[segments][(k+1)%4],[.64,.84,.65],center(1));
          }
        }return;
      }
      if(b===55){
        const h=(u,v)=>roofHeight(at,x,y,z,u,v),tile=BLOCKS[55].tiles[1];
        function tri(A,B,C){const ab=B.map((n,i)=>n-A[i]),ac=C.map((n,i)=>n-A[i]);let n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]],len=Math.hypot(...n);if(len<1e-8)return;n=n.map(v=>v/len);const base=solid.pos.length/3,l=.75+.2*Math.max(0,n[1]);for(const p of [A,B,C]){solid.pos.push(x+p[0],y+p[1],z+p[2]);solid.nor.push(...n);solid.uv.push((tile+.01+p[0]*.98)/ATLAS_TILES,.01+(Math.abs(n[1])>.1?p[2]:p[1])*.98);solid.col.push(l,l*.98,l*.94);}solid.idx.push(base,base+1,base+2);}
        if(at(x,y+1,z)!==55)for(let a=0;a<2;a++)for(let c=0;c<2;c++){const u=a/2,v=c/2,U=u+.5,V=v+.5,A=[u,h(u,v),v],B=[u,h(u,V),V],C=[U,h(U,V),V],D=[U,h(U,v),v];tri(A,B,C);tri(A,C,D);}
        for(const [u,v,U,V,dx,dz] of [[0,0,1,0,0,-1],[1,0,1,1,1,0],[1,1,0,1,0,1],[0,1,0,0,-1,0]]){if(at(x+dx,y,z+dz)===55)continue;const A=[u,0,v],B=[u,h(u,v),v],C=[U,h(U,V),V],D=[U,0,V];tri(A,B,C);tri(A,C,D);}
        if(at(x,y-1,z)===0){tri([0,0,0],[1,0,0],[1,0,1]);tri([0,0,0],[1,0,1],[0,0,1]);}return;
      }

      if(b>=620&&b<=622)return;
      if(Transit.relay(b)||b===610){for(const q of Transit.parts(b,at,x,y,z)){const start=solid.pos.length;slab(x+q[0],y+q[1],z+q[2],x+q[3],y+q[4],z+q[5],q[6]);const angle=q[8]||0,c=Math.cos(angle),s=Math.sin(angle),cx=x+(q[0]+q[3])/2,cz=z+(q[2]+q[5])/2,cy=y+(q[1]+q[4])/2,cp=Math.cos(q[9]||0),sp=Math.sin(q[9]||0);for(let i=start;i<solid.pos.length;i+=3){const dx=solid.pos[i]-cx,dy=solid.pos[i+1]-cy,oz=solid.pos[i+2]-cz,dz=oz*cp-dy*sp,nx=solid.nor[i],ny=solid.nor[i+1],nz=solid.nor[i+2]*cp-ny*sp;solid.pos[i+1]=cy+dy*cp+oz*sp;solid.nor[i+1]=ny*cp+solid.nor[i+2]*sp;solid.pos[i]=cx+dx*c+dz*s;solid.pos[i+2]=cz-dx*s+dz*c;solid.nor[i]=nx*c+nz*s;solid.nor[i+2]=-nx*s+nz*c;if(q[7]!==undefined){solid.col[i]*=(q[7]>>16&255)/255;solid.col[i+1]*=(q[7]>>8&255)/255;solid.col[i+2]*=(q[7]&255)/255;}}}return;}
      if(Railgun.isBlock(b)){const vertexStart=solid.pos.length;for(const q of Railgun.parts(b)){const start=solid.col.length;slab(x+q[0],y+q[1],z+q[2],x+q[3],y+q[4],z+q[5],q[6]);if(q[7]!==undefined){const tint=[(q[7]>>16&255)/255,(q[7]>>8&255)/255,(q[7]&255)/255];for(let i=start;i<solid.col.length;i++)solid.col[i]*=tint[(i-start)%3];}}railgunRanges.push({x:x+x0,y,z:z+z0,start:vertexStart,end:solid.pos.length});return;}
      const vine=vineInfo(b);if(vine){ // 花藤：离墙 0.03 的一片，正反都画；每格深浅差一点，一面墙上不会一模一样
        let P=[[0,0,.03],[1,0,.03],[1,1,.03],[0,1,.03]];for(let i=0;i<vine.dir;i++)P=P.map(p=>[1-p[2],p[1],p[0]]);
        const k=.82+.18*hash(x0+x,y,z0+z,671),U=[0,1,1,0],V=[0,0,1,1],flipU=hash(x0+x,y,z0+z,672)<.5;
        for(const order of [[0,1,2,3],[1,0,3,2]]){const v=flora.pos.length/3;for(const i of order){const p=P[i];flora.pos.push(x+p[0],y+p[1],z+p[2]);flora.uv.push((127+.01+(flipU?1-U[i]:U[i])*.98)/ATLAS_TILES,.01+V[i]*.98);flora.nor.push(0,1,0);flora.col.push(.95*k,.95*k,.93*k);}flora.idx.push(v,v+1,v+2,v,v+2,v+3);}
        return;
      }
      if(b===299||b>=200&&b<=243||ladderInfo(b)){for(const q of shapeBoxes(b,at,x,y,z))slab(x+q[0],y+q[1],z+q[2],x+q[3],y+q[4],z+q[5],BLOCKS[b].tiles[1]);return;}
      if(b===CAMPFIRE){ // 篝火：四角四块石头，中间两根交叉的木柴
        for(const [sx,sz] of [[.06,.06],[.72,.06],[.06,.72],[.72,.72]])slab(x+sx,y,z+sz,x+sx+.22,y+.16,z+sz+.22,3);
        slab(x+.16,y,z+.4,x+.84,y+.2,z+.6,6);slab(x+.4,y+.04,z+.16,x+.6,y+.24,z+.84,6);return;
      }
      if(Cereals.list.some(d=>[d.id,d.young,d.growing,d.bud].includes(b)))return; // wheat is rendered as batched 3D stems and grains
      if(b===761||b===762){
        const k=hash(x0+x,y,z0+z,518);clump(x,y,z,131,.5,.5,.06,.36,k*9,k*7,.15,.85);
        const start=solid.col.length;slab(x+.34,y+.03,z+.34,x+.66,y+.3,z+.66,BLOCKS[143].tiles[1]);
        for(let i=start;i<solid.col.length;i+=3){solid.col[i]*=.65;solid.col[i+1]*=.9;solid.col[i+2]*=.55;}return;
      }
      if([68,69,70,77,78,79,87,88,99,760,...Object.values(FLOWER_BUDS),...Object.values(FLOWER_STAGES).map(s=>s[2])].includes(b))return; // Batched curved 3D flowers.
      if(b>=763&&b<=765)return; // Solid young bamboo is batched with the plant models.
      const tree=Trees.byId(b);
      if(tree&&b!==73){const phase=tree.stages.indexOf(b);
       if(phase===2){
        // The old mature silhouette becomes the third, still-growing stage.
        const plan=Trees.juvenileBlueprint(tree,x,y,z),cells=new Map(plan.map(q=>[q.slice(0,3).join(','),q[3]])),sample=(a,h,c)=>h<y?STONE:(cells.get([a,h,c].join(','))||AIR);
        for(const [px,py,pz,id] of plan){
         const dx=px-x,dy=py-y,dz=pz-z;
         if(id===tree.log)roundLog(id,px,py,pz,sample,.62);
         else if(tree.shape==='vine')grapeFrame(px,py,pz,sample);
         else leafCluster(id,x+dx,y+dy,z+dz,Trees.list.indexOf(tree),2.2,sample);
        }return;
       }
       if(tree.shape==='vine'){grapeFrame(x,y,z,()=>AIR);if(phase===1)grapeFrame(x,y+1,z,()=>GRAPE_VINE);return;}
       const h=phase===0?2.05:3.1,r=phase===0?.27:.43;
       slab(x+.47,y,z+.47,x+.53,y+h*.8,z+.53,BLOCKS[tree.log].tiles[1]);
       const out=tree.leaf===CHERRY_LEAF?cherry:leaves,start=out.pos.length,cy=y+h*.63;
       leafCluster(tree.leaf,x,cy-.5,z,Trees.list.indexOf(tree),1);
       const scale=phase===0?.65:1.05;for(let n=start;n<out.pos.length;n+=3){out.pos[n]=x+.5+(out.pos[n]-x-.5)*scale;out.pos[n+1]=cy+(out.pos[n+1]-cy)*scale;out.pos[n+2]=z+.5+(out.pos[n+2]-z-.5)*scale;}return;
      }
      if([330,331,332,333,740,741].includes(b)||b>=746&&b<=750)return; // Solid medicinal buds are batched by FlowerModel.
      const plant=PLANTS[b];
      const lotusGrade=HerbGrades.list.find(d=>d.family===0&&[d.id,d.young,d.growing,d.bud].includes(b));
      if([310,330,331,740].includes(b)){
        const phase=b===330?0:b===331?1:b===740?2:3,r=[.08,.13,.18,.23][phase];
        for(const [cx,cz,h] of [[.35,.45,.72],[.62,.59,.92],[.65,.32,.53]])clump(x,y,z,162,cx,cz,plant.top*h,r,h*3,cx, .12,.95);
      }
      if([311,332,333,741].includes(b)||lotusGrade){
        const phase=lotusGrade?(b===lotusGrade.young?0:b===lotusGrade.growing?1:b===lotusGrade.bud?2:3):b===332?0:b===333?1:b===741?2:3;
        clump(x,y,z,131,.5,.5,.06,[.12,.22,.29,.34][phase],.4,.2,.12,.9);
        if(phase>=2){const r=phase===2?.13:.29;clump(x,y,z,161,.5,.5,plant.top*.65,r,.1,.4,.08,1);clump(x,y,z,161,.5,.5,plant.top*.72,r*.64,.6,.8,.12,1);}
      }
      if(plant?.ancient){
        const h=plant.top,stem=b===850?.9:b===851?1.4:.12;
        slab(x+.47,y,z+.47,x+.53,y+stem,z+.53,9);
        const count=b===851?6:8;
        for(let i=0;i<count;i++){const a=i*Math.PI*2/count+hash(x0+x,z0+z,16050),dx=Math.cos(a),dz=Math.sin(a);
          for(let j=1;j<=5;j++){const t=j/5,r=(b===851?.3:.78)*t,yy=stem+Math.sin(t*Math.PI)*h*.32-t*.15;
            const spread=(1-t)*.23+.025;
            for(const side of [-1,1])clump(x,y,z,31,.5+dx*r-dz*spread*side,.5+dz*r+dx*spread*side,yy,.12+(1-t)*.12,a,a,.3,.78);
          }
        }return;
      }
      if(plant?.full){const q=plant.quadrant;cross(x,y,z,plant.tile,q?(q[1]? .01:.51):.01,q?(q[1]? .49:.99):.99,0,plant.top,PLAIN,q?q[0]*.5+.01:.01,q?q[0]*.5+.49:.99,.72);return;}
      if(plant){ // 新植物：下面一截绿茎，上面是贴图里的那一小块
        if(plant.stem)cross(x,y,z,29,0.01,0.5,0,plant.stem,PLAIN);
        cross(x,y,z,plant.tile,plant.qy?0.01:0.51,plant.qy?0.49:0.99,plant.stem,plant.top,PLAIN,plant.qx?0.51:0.01,plant.qx?0.99:0.49,plant.stem?(b===78?.85:.65):1);
        if(b===99||b in FLOWER_BUDS||Object.values(FLOWER_BUDS).includes(b)){const k=hash(x0+x,y,z0+z,518);clump(x,y,z,131,.5,.5,.06,b===99?.2:.3,k*9,k*7,.15,.85);} // 花、花苞、幼苗：根部一圈贴地的叶子，从上往下看不只是几道竖线
        return;
      }
      const doorTile=BLOCKS[b].tiles[1],base=doorBase(b),doorV=base&&doorBase(at(x,y-1,z))===base?.5:0;
      if(b>=248&&b<=255){if(b&1)slab(x, y, z + 0.84, x + 1, y + 1, z + 1, doorTile,doorV,doorV+.5);else slab(x + 0.84, y, z, x + 1, y + 1, z + 1, doorTile,doorV,doorV+.5);return;} // 门·开，门板靠另一侧
      if(base)b=60+b-base;
      if (b === 60) slab(x, y, z + 0.42, x + 1, y + 1, z + 0.58, doorTile,doorV,doorV+.5);        // 门·关：门板在格子正中
      else if (b === 61) slab(x + 0.42, y, z, x + 0.58, y + 1, z + 1, doorTile,doorV,doorV+.5);
      else if (b === 62) slab(x, y, z, x + 0.16, y + 1, z + 1, doorTile,doorV,doorV+.5);          // 门·开：门板转到格子一侧
      else if (b === 63) slab(x, y, z, x + 1, y + 1, z + 0.16, doorTile,doorV,doorV+.5);
      else if (b === 64) slab(x, y, z + 0.45, x + 1, y + 1, z + 0.55, 17);   // 窗：一片薄玻璃
      else if (b === 65) slab(x + 0.45, y, z, x + 0.55, y + 1, z + 1, 17);
      else if (isBed(b)) { // 床：木床架上铺被子；另一头没有同伴的那半是枕头
        const e = bedOf(b), ns = b === e.ns, head = !ns ? at(x + 1, y, z) !== b : at(x, y, z + 1) !== b;
        for(const q of bedParts(head,ns,e))slab(x+q[0],y+q[1],z+q[2],x+q[3],y+q[4],z+q[5],q[6]);
      } else if (PETAL[b]) { const k = hash(x0 + x, y, z0 + z, 517); cross(x, y, z, 29, 0.01, 0.5, 0, 0.5, PLAIN, 0.01, 0.99, 0.8); head(x, y, z, 124, PETAL[b][0], PETAL[b][1], 0.52 + k * 0.08, 0.46, 0.65 + k * 0.3, k * Math.PI * 2); clump(x, y, z, 131, .5, .5, .06, .3, k * 9, k * 7, .15, .85); } // 绿茎 + 一朵斜朝上的花头，每朵朝向、高低不一样
      else if (b === 74 || b === 75) { // 告示牌：一根木桩顶着一块牌子
        slab(x + 0.45, y, z + 0.45, x + 0.55, y + 0.5, z + 0.55, 9);
        if (b === 74) slab(x + 0.08, y + 0.5, z + 0.44, x + 0.92, y + 1, z + 0.56, 46); else slab(x + 0.44, y + 0.5, z + 0.08, x + 0.56, y + 1, z + 0.92, 46);
      } else if (b === 71 || b === 72) { // 浆果丛：三片竖面绕中心每 60° 一片（比两片交叉的更像一团），每丛转个随机角度，正反都画
        const t = b === 71 ? 30 : 128, turn = hash(x0 + x, y, z0 + z, 733) * Math.PI, k = .88 + .12 * hash(x0 + x, y, z0 + z, 734);
        for (let i = 0; i < 3; i++) { const a = turn + i * Math.PI / 3, c = Math.cos(a) * .48, s = Math.sin(a) * .48;
          for (const [A, B, ua, ub] of [[[.5 - c, .5 - s], [.5 + c, .5 + s], .01, .99], [[.5 + c, .5 + s], [.5 - c, .5 - s], .99, .01]]) {
            const v = flora.pos.length / 3; flora.pos.push(x + A[0], y, z + A[1], x + B[0], y, z + B[1], x + B[0], y + .9, z + B[1], x + A[0], y + .9, z + A[1]);
            flora.uv.push((t + ua) / ATLAS_TILES, .01, (t + ub) / ATLAS_TILES, .01, (t + ub) / ATLAS_TILES, .99, (t + ua) / ATLAS_TILES, .99);
            for (let n = 0; n < 4; n++) { flora.nor.push(0, 1, 0); flora.col.push(PLAIN[0] * k, PLAIN[1] * k, PLAIN[2] * k); } flora.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
          } }
        const tt = b === 71 ? 129 : 130; // 俯视：顶上一团，周围六团高低不一、往外倾，彼此错开叠着，从上往下看有前后层次
        clump(x, y, z, tt, .5, .5, .84, .3, turn, 0, 0);
        if (!paper) for (let i = 0; i < 6; i++) { const a = turn + i * Math.PI / 3 + .3, q = hash(x0 + x + i, y, z0 + z, 735); clump(x, y, z, tt, .5 + Math.cos(a) * .25, .5 + Math.sin(a) * .25, .5 + q * .24, .25 + q * .07, a * 1.7, a, .5, .8 + q * .15); }
      } else { cross(x, y, z, 31, 0.01, 0.99, 0, 0.9, PLAIN); // 树苗：交叉的两片 + 顶上几小团叶子（俯视是一小簇树冠）
        if (b === 73) { const k = hash(x0 + x, y, z0 + z, 736); clump(x, y, z, 130, .5, .5, .86, .2, k * 9, 0, 0); for (let i = 0; i < 3; i++) { const a = k * 6.28 + i * 2.09; clump(x, y, z, 130, .5 + Math.cos(a) * .14, .5 + Math.sin(a) * .14, .62 + i * .06, .17, a * 2, a, .55, .85); } } }
    };
    for (let y = 0; y < H; y++) for (let z = 0; z < CH; z++) for (let x = 0; x < CH; x++) {
      const b = data[x + z * CH + y * CH * CH];
      if (b === AIR) continue;
      if(b===MOSS&&at(x,y+1,z)===AIR){
        // World-space density patches cross chunk/block borders without a visible grid.
        const wx=x0+x,wz=z0+z,density=vnoise(wx*.23,wz*.23,913);
        for(let tuft=0;tuft<9;tuft++){
          if(hash(wx,wz,y+tuft*17+301)>.38+density*.59)continue;
          const tx=(tuft%3+.18+hash(wx,wz,y+tuft*17+302)*.64)/3;
          const tz=(Math.floor(tuft/3)+.18+hash(wx,wz,y+tuft*17+303)*.64)/3;
          const phase=hash(wx,wz,y+tuft*17+304)*6.283;
          const size=.75+hash(wx,wz,y+tuft*17+305)*.5;
          const patch=vnoise((wx+tx)*.16,(wz+tz)*.16,927);
          const tone=.72+patch*.42+hash(wx,wz,y+tuft*17+306)*.18;
          for(let blade=0;blade<(paper?4:9);blade++){ // 低画质：每丛 4 片剪纸一样的三角叶（1 片矮的 + 3 片高的），每片 1 个三角形
            const seed=hash(wx,wz,y+tuft*127+blade*13+401),angle=phase+blade*2.399;
            const dry=hash(wx,wz,y+tuft*127+blade*13+409)<.045+patch*.045;
            const variation=.9+hash(wx,wz,y+tuft*127+blade*13+410)*.2;
            const ux=Math.cos(angle),uz=Math.sin(angle),outer=blade<(paper?1:4);
            const height=(outer?.065+seed*.065:.16+seed*.13)*size;
            const width=((outer?.024:.014)+seed*.009)*(paper?1.8:1),bend=(outer?.15:.075)+seed*.09;
            const bx=x+tx-uz*.025,bz=z+tz+ux*.025,base=grass.pos.length/3;
            for(const [side,t]of paper?PAPER_BLADE:FULL_BLADE){
              const taper=1-t*.72;
              grass.pos.push(bx+side*width*taper*ux-uz*bend*t*t,y+.99+t*height,bz+side*width*taper*uz+ux*bend*t*t);
              grass.nor.push(-uz*.6,.8,ux*.6);
              // A tuft shares its ground color; short spreading leaves blend its roots into the turf.
              grass.uv.push((.01+tx*.98)/ATLAS_TILES,.01+tz*.98);
              // Roots retain the turf tint. Color variation grows towards the tips,
              // with sparse straw-colored blades rather than uniformly yellow tufts.
              const blend=Math.min(1,t*1.5),light=tone*variation*(.98+t*.12);
              const tip=dry?[1.75*light,.94*light,.72*light]:[light*(.9+patch*.15),light,light*(.8+patch*.12)];
              grass.col.push(.96+(tip[0]-.96)*blend,.94+(tip[1]-.94)*blend,.88+(tip[2]-.88)*blend);
              grass.wind.push(t*t*(outer?.65:1),phase);
            }
            if(paper)grass.idx.push(base,base+1,base+2);else grass.idx.push(base,base+1,base+2,base+1,base+3,base+2,base+2,base+3,base+4);
          }
        }
        // Overhanging fringe only on exposed sides, never between adjoining blocks.
        for(const [edge,[dx,dz]]of [[1,0],[-1,0],[0,1],[0,-1]].entries()){
          if(at(x+dx,y,z+dz)!==AIR)continue;
          const ux=-dz,uz=dx;
          for(let tuft=0;tuft<5;tuft++){
            if(hash(wx,wz,y+edge*157+tuft*23+700)<.25)continue;
            const phase=hash(wx,wz,y+edge*157+tuft*23+701)*6.283;
            const along=-.44+hash(wx,wz,y+edge*157+tuft*23+702)*.88;
            const count=1+Math.floor(hash(wx,wz,y+edge*157+tuft*23+703)*4);
            for(let blade=0;blade<count;blade++){
              const seed=hash(wx,wz,y+edge*157+tuft*23+blade+710);
              const curl=hash(wx,wz,y+edge*157+tuft*23+blade+720);
              const reach=.09+seed*.2,drop=.035+seed*seed*.29,width=.009+curl*.009;
              const base=grass.pos.length/3,splay=(curl-.5)*.32;
              // Six segments follow an arching cubic curve, with a sideways curl.
              // Independent reach/drop/curl keeps the tips from lining up like a fringe.
              for(let step=0;step<=STEPS;step++){
                const t=step/STEPS,q=1-t;
                const outward=.44+3*q*q*t*reach+3*q*t*t*(reach*.9)+t*t*t*reach*(.25+curl*.55);
                const elevation=3*q*q*t*(.07+curl*.07)-3*q*t*t*drop*.75-t*t*t*drop;
                const lateral=along+splay*(t*t)+Math.sin(t*Math.PI)*(curl-.5)*.12;
                const sides=step===STEPS?[0]:[-1,1];
                for(const side of sides){
                  const half=side*width*Math.pow(1-t,.7),twist=(curl-.5)*t*.9;
                  grass.pos.push(x+.5+dx*(outward+half*Math.sin(twist))+ux*(lateral+half*Math.cos(twist)),y+.995+elevation,z+.5+dz*(outward+half*Math.sin(twist))+uz*(lateral+half*Math.cos(twist)));
                  grass.nor.push(dx*.8,.6,dz*.8);
                  grass.uv.push((.1+seed*.8)/ATLAS_TILES,.2+seed*.6);
                  const shade=.94-t*(.1+seed*.12),dry=seed>.94;
                  grass.col.push(shade*(dry?1+t*.65:1),shade*.98,shade*.85);
                  grass.wind.push(t*t*.8,phase);
                }
                if(step<STEPS-1){const v=base+step*2;grass.idx.push(v,v+1,v+2,v+1,v+3,v+2);}
                else if(step===STEPS-1){const v=base+step*2;grass.idx.push(v,v+1,v+2);}
              }
            }
          }
        }
      }
      if(b===GRAPE_VINE){grapeFrame(x,y,z);continue;}
      if(b===BANANA_LEAF){if(leafSpecies(b,x,y,z)===10)leafCluster(b,x,y,z,10);else bananaCrown(x,y,z,x0+x,z0+z);continue;}
      if(b===PUMPKIN||b===MELON){gourd(b,x,y,z,x0+x,z0+z);continue;}
      if(b===LEAF||b===CHERRY_LEAF||FRUIT_TREES[b]){leafCluster(b,x,y,z);continue;}
      if (SHAPED(b)) { shape(b, x, y, z); continue; }
      if ((roundLogs || b===833) && LOGS.has(b)) { roundLog(b, x, y, z); continue; }
      if (profile.framedGlass && b === GLASS) { framedGlass(x, y, z); continue; }
      const out = b === WATER ? water : GLASS_TINT[b] ? glass : solid, tint = GLASS_TINT[b] || [1, 1, 1];
      const chestWood = isChest(b) ? WOODS.find(w => w.chest === b) : null;
      const chest = chestWood && chestGroup(at,x,y,z), merged = chest?.keys.length>1;
      const frontFaces = merged ? CHEST_FRONT.filter(f=>!f.d[chest.axis]) : CHEST_FRONT;
      const chestFront = chestWood && (frontFaces.find(f=>chest.cells.some(q=>{const n=at(...q.map((v,a)=>v+f.d[a]));return n===AIR||n===WATER||see(n);})) || frontFaces[0]);
      const waterVisual = b === WATER && world.water ? world.water.visual(x0+x,y,z0+z) : null;
      for (const f of FACES) {
        const n = at(x + f.d[0], y + f.d[1], z + f.d[2]);
        // 液体不占满整格：岸壁/上方方块的面必须保留，否则低液面旁会露出世界背面。
        if (!(n === AIR || ((n === WATER || n === LAVA) && n !== b) || (see(n) && n !== b) || (roundLogs && LOGS.has(n) && !LOGS.has(b)))) continue; // 圆木旁边：四个角露出空隙，邻居的面也要画
        if(b===53){strawSurface(x,y,z,f);strawFace(x,y,z,f);continue;}
        const v = out.pos.length / 3, tile = chestWood && f.t === 1 && f !== chestFront ? chestWood.chestSide : BLOCKS[b].tiles[f.t], ao = [3, 3, 3, 3]; // 箱子只有正面有锁扣
        // 头顶 6 格内有实心方块（树叶不算）= 照不到天光：洞里、屋檐下变暗，越深越暗
        let cov = 1;
        if (b !== WATER) for (let k = 1; k <= 6; k++) {
          const u = at(x + f.d[0], y + f.d[1] + k, z + f.d[2]);
          if (u !== AIR && u !== WATER && !see(u)) { cov = 0.42 + 0.06 * k; break; }
        }
        let glow = 1; // 灯周围 6 格：不再因照不到天光变暗，并且越近越亮
        if (lamps.length && b !== WATER) for (const [lx, ly, lz] of lamps) {
          const q = (x + f.d[0] - lx) ** 2 + (y + f.d[1] - ly) ** 2 + (z + f.d[2] - lz) ** 2;
          if (q <= 36) { cov = 1; glow = Math.max(glow, 1.25 - q / 144); }
        }
        if(b===COBBLE){
          const exposed=m=>m===AIR||m===WATER||see(m),edges=[[-1,0],[1,0],[0,-1],[0,1]].map(([su,sv])=>{const d=f.c[1].map((q,i)=>(q-f.c[0][i])*su+(f.c[3][i]-f.c[0][i])*sv);return at(x+d[0],y+d[1],z+d[2])===COBBLE&&exposed(at(x+d[0]+f.d[0],y+d[1]+f.d[1],z+d[2]+f.d[2]))?0:1;});
          cobbleFace(cobble,x,y,z,f,x0+x,y,z0+z,f.s*(world.lighting?1:cov)*glow,edges);
          continue;
        }
        const top = b === WATER && at(x, y + 1, z) !== WATER ? 0.88 : 1; // 水面略低于方块顶
        for (let i = 0; i < 4; i++) {
          if (b !== WATER && !merged) {
            const [s1, s2, cr] = f.ao[i];
            const A = occ(x + s1[0], y + s1[1], z + s1[2]), B = occ(x + s2[0], y + s2[1], z + s2[2]);
            ao[i] = A && B ? 0 : 3 - A - B - occ(x + cr[0], y + cr[1], z + cr[2]);
          }
          const l = b === LAMP || b === 96 || b === 97 || b === LAVA ? 1.3 : f.s * (0.5 + ao[i] / 6) * (world.lighting ? 1 : cov) * glow; // 天空遮挡由光照模块单独处理，不压暗局部光源
          const surface=b===WATER&&world.water?world.water.corner(x0+x+f.c[i][0],y,z0+z+f.c[i][2]):b===LAVA&&world.lava?world.lava.corner(x0+x+f.c[i][0],y,z0+z+f.c[i][2]):top; // 岩浆和水一样：流出去的越远越低
          out.pos.push(x + f.c[i][0], y + f.c[i][1] * surface, z + f.c[i][2]);
          out.nor.push(f.d[0], f.d[1], f.d[2]);
          // World-coordinate seed: unchanged by chunk rebuilds or save/load.
          let tu=UV[i][0],tv=UV[i][1],tone=1,warm=0;
          if(merged){
            // Map each exterior face to its fraction of one continuous chest skin.
            const ua=f.c[1].findIndex((v,a)=>v!==f.c[0][a]),va=f.c[3].findIndex((v,a)=>v!==f.c[0][a]);
            const uvAt=a=>{const q=[x,y,z][a]+f.c[i][a]-chest.min[a];return q/chest.size[a];};
            tu=f.c[1][ua]>f.c[0][ua]?uvAt(ua):1-uvAt(ua);
            tv=f.c[3][va]>f.c[0][va]?uvAt(va):1-uvAt(va);
            tu=.01+.98*tu;tv=.01+.98*tv;
          }
          if(b===COBBLE){
            const seed=Math.floor(hash(x0+x,y*97+z0+z,1681)*8);
            if(seed&4)tu=1-tu;
            for(let r=0;r<(seed&3);r++)[tu,tv]=[tv,1-tu];
            tone=.91+hash(x0+x,y*131+z0+z,1682)*.16;
            warm=(hash(x0+x,y*173+z0+z,1683)-.5)*.07;
          }
          out.uv.push((tile + tu) / ATLAS_TILES, tv);
          out.col.push(l*tone*(1+warm)*tint[0], l*.98*tone*tint[1], l*(1.14-.22*l)*tone*(1-warm)*tint[2]); // 亮面偏暖、暗面偏冷
          if(b===WATER){out.flow.push(...(waterVisual?waterVisual.flow:[0,0,0,1]));out.foam.push(waterVisual?waterVisual.foam:0);}
        }
        // 沿 AO 更平滑的对角线切分
        if (b !== WATER && b !== LAVA && ao[0] + ao[2] < ao[1] + ao[3]) out.idx.push(v + 1, v + 2, v + 3, v + 1, v + 3, v);
        else out.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
        if (b === GLASS) { // High 档的玻璃面：同一个面再铺一层（稍微往外一点，不和框打架），game.js 用会反光的半透明材质画，其余档不显示
          const q = pane.pos.length / 3;
          for (let i = 0; i < 4; i++) { for (let a = 0; a < 3; a++) pane.pos.push(out.pos[(v + i) * 3 + a] + f.d[a] * .003); pane.nor.push(f.d[0], f.d[1], f.d[2]); pane.uv.push(0, 0); pane.col.push(1, 1, 1); }
          pane.idx.push(q, q + 1, q + 2, q, q + 2, q + 3);
        }
      }
    }
    const pack = m => ({ pos: new Float32Array(m.pos), nor: new Float32Array(m.nor), uv: new Float32Array(m.uv), col: new Float32Array(m.col), idx: new Uint32Array(m.idx), flow: new Float32Array(m.flow), foam: new Float32Array(m.foam), wind:new Float32Array(m.wind) });
    return { vegetationLOD, railgunRanges, solid: pack(solid), water: pack(water), leaves:pack(leaves), grass:pack(grass), glass:pack(glass),cherry:pack(cherry),cobble:pack(cobble),flora:pack(flora),pane:pack(pane) };
  }

  // ---- 射线选方块（体素 DDA），忽略空气和水 ----
  function raycast(get, o, d, max) {
    const p = o.map(Math.floor), step = d.map(Math.sign);
    const tDelta = d.map(v => Math.abs(1 / v));
    const tMax = d.map((v, i) => v > 0 ? (p[i] + 1 - o[i]) / v : v < 0 ? (o[i] - p[i]) / -v : Infinity);
    let n = [0, 0, 0], t = 0;
    while (t <= max) {
      const b = get(p[0], p[1], p[2]);
      if (b !== AIR && b !== WATER && b !== LAVA) {
        if(b!==610&&b!==55&&(b<200||b>243)&&!ladderInfo(b)&&!vineInfo(b))return { x:p[0],y:p[1],z:p[2],n,t,point:o.map((v,i)=>v+d[i]*t) };
        let best=null;
        for(const q of shapeBoxes(b,get,...p)){
          let enter=0,leave=max,normal=[0,0,0],valid=true;
          for(let axis=0;axis<3;axis++){
            const low=p[axis]+q[axis],high=p[axis]+q[axis+3];
            if(Math.abs(d[axis])<1e-9){if(o[axis]<low||o[axis]>high)valid=false;continue;}
            let a=(low-o[axis])/d[axis],c=(high-o[axis])/d[axis];if(a>c)[a,c]=[c,a];
            if(a>enter){enter=a;normal=[0,0,0];normal[axis]=-Math.sign(d[axis]);}leave=Math.min(leave,c);
          }
          if(valid&&enter<=leave&&enter>=t-1e-6&&(!best||enter<best.t))best={x:p[0],y:p[1],z:p[2],n:normal,t:enter,point:o.map((v,i)=>v+d[i]*enter)};
        }
        if(best)return best;
      }
      const a = tMax[0] < tMax[1] ? (tMax[0] < tMax[2] ? 0 : 2) : (tMax[1] < tMax[2] ? 1 : 2);
      t = tMax[a]; tMax[a] += tDelta[a]; p[a] += step[a];
      n = [0, 0, 0]; n[a] = -step[a];
    }
    return null;
  }

  const cobbleModel=()=>{const out={pos:[],nor:[],uv:[],col:[],idx:[]};for(const f of FACES)cobbleFace(out,0,0,0,f,0,0,0,f.s);return out;};
  const Core = { ORE_LAYERS, oreAt, geologyAt, caveEntrance, AncientForests:Ancient, inVillage, MINERALS, mineralDrop, plantCollisionBox, RENDER_PROFILES, forestAt, treeAt, BEDS, bedOf, isBed, VINE, vineInfo, vineSupported, FLOWER_STAGES, FLOWER_BUDS, FRUIT_BUDS, rareHerbAt, roofHeight, bedParts, GLASS_TINT, LAVA, TNT, FURNACE, CAMPFIRE, cobbleModel, GEN, climateAt, SLIME, PLANTS, FARMLAND, villageIn, REGION, CH, H, SEA, AIR, WATER, STONE, GLASS, LAMP, PASS, see, WOODS, doorBase, isChest, chestGroup, woodLogAt, shapeBoxes, stairInfo, slabInfo, ladderInfo, ladderSupported, hash, biomeAt, caveAt, BLOCKS, ATLAS_TILES, heightAt, genChunk, World, meshChunk, raycast };
  if (typeof module !== 'undefined') module.exports = Core; else root.Core = Core;
})(this);
