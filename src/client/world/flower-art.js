// 花的贴图：程序画在贴图集第 124–126 格（game.js 的 drawAtlas 最后调用，标准材质和自然材质包都会画）。
// 124 格四个角：红花(68) 黄花(69) 蓝花(70) 的盛开花头，俯视的一朵花，花瓣一片片分开（空隙是透明的，镂空），
//   花瓣根部深、尖端浅，带几道花脉和深一点的边，花心是金色的，周围一圈花药点。
// 125、126 格：八种花的花苞（红黄蓝花、玫瑰、向日葵、百合、水仙、油菜花），合拢的花瓣 + 绿色花萼 + 一截茎，茎接到格子底边。
// 每个角在画布上的位置：(格子 * TS + qx * TS / 2, qy * TS / 2)，和 Core.PLANTS 的 qx/qy 一致。
(() => {
  const BLOOM_TILE = 124, BUD_TILES = [125, 126];
  const BLOOMS = { // 花瓣数、花瓣宽窄、根部/中段/尖端颜色、花心颜色
    68: { qx: 0, qy: 0, n: 6, w: .62, base: '#8e1424', mid: '#e0303e', tip: '#ff8f86', core: ['#5a2a08', '#e89a1c'] },
    69: { qx: 1, qy: 0, n: 9, w: .42, base: '#b8720a', mid: '#f6c628', tip: '#fff2a0', core: ['#6a3a06', '#c8781a'] },
    70: { qx: 0, qy: 1, n: 5, w: .74, base: '#1e2e8a', mid: '#4c72de', tip: '#b4ccff', core: ['#6a5208', '#f2d44a'] },
  };
  const BUDS = [ // 按 650–657 的顺序：颜色、花苞形状（宽、高）
    ['#d8323e', '#ff8a86', .3, .46], ['#f2c22a', '#fff0a0', .26, .44], ['#4a6ee0', '#b8ccff', .3, .44], ['#b0142e', '#f05068', .32, .5],
    ['#e8a810', '#ffd850', .36, .4], ['#e8e2d6', '#ffffff', .24, .56], ['#f0c020', '#fff2a0', .26, .5], ['#e8d020', '#fff480', .22, .34],
  ];
  const rand = (a, b) => Core.hash(a, b, 7731);
  function bloom(g, ox, oy, q, f, seed) {
    const cx = ox + q / 2, cy = oy + q / 2, R = q * .47;
    for (let i = 0; i < f.n; i++) {
      const a = (i + rand(seed, i) * .25) / f.n * Math.PI * 2, len = R * (.86 + rand(seed + 1, i) * .14), half = Math.PI / f.n * f.w; // 每片花瓣长短、角度都差一点
      const p = (t, s) => [cx + Math.cos(a + s) * t, cy + Math.sin(a + s) * t];
      g.beginPath(); g.moveTo(...p(R * .1, 0));
      g.bezierCurveTo(...p(len * .45, -half * 1.5), ...p(len * .95, -half * .9), ...p(len, 0));
      g.bezierCurveTo(...p(len * .95, half * .9), ...p(len * .45, half * 1.5), ...p(R * .1, 0)); g.closePath();
      const grad = g.createRadialGradient(cx, cy, 0, cx, cy, len);
      grad.addColorStop(0, f.base); grad.addColorStop(.45, f.mid); grad.addColorStop(1, f.tip);
      g.fillStyle = grad; g.fill();
      g.save(); g.clip(); g.globalAlpha = .28; g.strokeStyle = f.base; g.lineWidth = Math.max(.6, q / 90); // 花脉：从根部往尖端几道细线
      for (const s of [-.45, 0, .45]) { g.beginPath(); g.moveTo(...p(R * .18, 0)); g.quadraticCurveTo(...p(len * .5, half * s * .8), ...p(len * .85, half * s)); g.stroke(); }
      g.restore(); // 下面再描一遍整片花瓣的边：边缘深一点，花瓣之间分得清
      g.beginPath(); g.moveTo(...p(R * .1, 0)); g.bezierCurveTo(...p(len * .45, -half * 1.5), ...p(len * .95, -half * .9), ...p(len, 0)); g.bezierCurveTo(...p(len * .95, half * .9), ...p(len * .45, half * 1.5), ...p(R * .1, 0));
      g.globalAlpha = .35; g.strokeStyle = f.base; g.lineWidth = Math.max(.6, q / 70); g.stroke(); g.globalAlpha = 1;
    }
    const cr = R * .22, cg = g.createRadialGradient(cx - cr * .3, cy - cr * .3, 0, cx, cy, cr); // 花心：左上受光的小圆盘
    cg.addColorStop(0, f.core[1]); cg.addColorStop(1, f.core[0]);
    g.fillStyle = cg; g.beginPath(); g.arc(cx, cy, cr, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe27a'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + rand(seed, 40 + i), r = cr * (1.05 + rand(seed, 60 + i) * .25); g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.max(.7, q / 64), 0, Math.PI * 2); g.fill(); } // 花药
  }
  function bud(g, ox, oy, q, [deep, light, w, h], seed) {
    const cx = ox + q / 2, bottom = oy + q, top = oy + q * (1 - h - .38), bw = q * w, by = top + q * h; // by：花苞底部（花萼的位置）
    g.strokeStyle = '#3f7a2a'; g.lineWidth = Math.max(1.5, q / 18); g.beginPath(); g.moveTo(cx, bottom); g.quadraticCurveTo(cx + q * .04, (by + bottom) / 2, cx, by); g.stroke(); // 茎，一直接到格子底边
    g.fillStyle = '#4f8f34'; g.beginPath(); g.moveTo(cx, bottom - q * .12); g.quadraticCurveTo(cx + q * .3, bottom - q * .22, cx + q * .36, bottom - q * .36); g.quadraticCurveTo(cx + q * .12, bottom - q * .2, cx, bottom - q * .12); g.fill(); // 一片小叶子
    const grad = g.createLinearGradient(0, by, 0, top); grad.addColorStop(0, deep); grad.addColorStop(1, light);
    g.fillStyle = grad; g.beginPath(); g.moveTo(cx, top); g.bezierCurveTo(cx + bw * .75, top + q * h * .35, cx + bw * .55, by, cx, by); g.bezierCurveTo(cx - bw * .55, by, cx - bw * .75, top + q * h * .35, cx, top); g.fill(); // 合拢的花苞：上尖下圆
    g.globalAlpha = .35; g.strokeStyle = deep; g.lineWidth = Math.max(.6, q / 70); g.beginPath(); g.moveTo(cx, top + q * .04); g.quadraticCurveTo(cx + bw * .18, (top + by) / 2, cx + bw * .1, by); g.stroke(); g.globalAlpha = 1; // 花瓣交叠的一道缝
    g.fillStyle = '#3d7a28'; for (const s of [-1, 0, 1]) { g.beginPath(); g.moveTo(cx + s * bw * .2, by + q * .03); g.quadraticCurveTo(cx + s * bw * .7, by - q * h * .25, cx + s * bw * .35 + rand(seed, s) * 2, by - q * h * (s ? .45 : .3)); g.quadraticCurveTo(cx + s * bw * .15, by - q * h * .1, cx + s * bw * .2, by + q * .03); g.fill(); } // 三片花萼包住花苞底部
  }
  window.FlowerArt = { BLOOM_TILE, BLOOMS, BUD_TILES,
    draw(g, TS) {
      const q = TS / 2;
      g.clearRect(BLOOM_TILE * TS, 0, TS * 3, TS);
      for (const id in BLOOMS) { const f = BLOOMS[id]; bloom(g, BLOOM_TILE * TS + f.qx * q, f.qy * q, q, f, +id); }
      BUDS.forEach((b, i) => bud(g, BUD_TILES[i >> 2] * TS + (i & 1) * q, (i >> 1 & 1) * q, q, b, 650 + i));
    },
  };
})();
