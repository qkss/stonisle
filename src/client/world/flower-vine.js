// 花藤的贴图：程序画在贴图集第 127 格（game.js 的 drawAtlas 最后调用，标准材质和自然材质包都会画）。
// 几根弯弯曲曲的藤从上爬到下，挂满深浅不一的常春藤叶子，点缀一簇簇粉紫色小花；空隙透明，能看见后面的墙（镂空）。
// 上下左右都能接上：越过格子边的部分在对边再画一次，一整面墙铺满时看不出接缝。
(() => {
  const TILE = 127, r = (a, b) => Core.hash(a, b, 9127);
  function leaf(g, x, y, s, a, shade) { // 三裂的常春藤叶：叶柄朝藤，叶尖朝外
    g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
    g.beginPath(); g.moveTo(0, 0);
    g.bezierCurveTo(-.55, -.15, -.95, -.55, -.6, -.85); g.bezierCurveTo(-.45, -.7, -.3, -.75, -.25, -.95);
    g.bezierCurveTo(-.15, -1.25, .15, -1.25, .25, -.95); g.bezierCurveTo(.3, -.75, .45, -.7, .6, -.85);
    g.bezierCurveTo(.95, -.55, .55, -.15, 0, 0); g.closePath();
    const grad = g.createLinearGradient(0, 0, 0, -1.1);
    grad.addColorStop(0, `hsl(${100 + shade * 30},${38 + shade * 18}%,${18 + shade * 10}%)`);
    grad.addColorStop(1, `hsl(${92 + shade * 34},${42 + shade * 20}%,${30 + shade * 16}%)`);
    g.fillStyle = grad; g.fill();
    g.strokeStyle = 'rgba(210,235,170,.35)'; g.lineWidth = .045; // 叶脉
    g.beginPath(); g.moveTo(0, -.05); g.lineTo(0, -1.05); g.moveTo(0, -.35); g.lineTo(-.55, -.75); g.moveTo(0, -.35); g.lineTo(.55, -.75); g.stroke();
    g.restore();
  }
  function blossom(g, x, y, s, hue, light) { // 五瓣小花，花心一点黄
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + hue;
      g.beginPath(); g.ellipse(x + Math.cos(a) * s * .55, y + Math.sin(a) * s * .55, s * .5, s * .34, a, 0, Math.PI * 2);
      g.fillStyle = `hsl(${312 + (hue * 40 % 40)},${62 + light * 10}%,${52 + light * 22}%)`; g.fill();
    }
    g.beginPath(); g.arc(x, y, s * .22, 0, Math.PI * 2); g.fillStyle = '#f2d24a'; g.fill();
  }
  function paint(g, S) { // 在 0..S 的方格里画一遍（调用方负责平移和裁剪）
    const stems = [[.18, 0], [.52, 1], [.82, 2]];
    for (const [sx, k] of stems) { // 藤：竖着往下爬，左右摆
      g.beginPath();
      for (let t = 0; t <= 1.0001; t += .02) { const x = (sx + Math.sin(t * Math.PI * 2 + k * 2.1) * .07) * S, y = t * S; t ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.strokeStyle = '#4a3a22'; g.lineWidth = S * .022; g.stroke();
      g.strokeStyle = 'rgba(120,150,70,.6)'; g.lineWidth = S * .008; g.stroke();
    }
    for (let i = 0; i < 34; i++) { // 叶子挨着藤长
      const [sx, k] = stems[i % 3], t = (i / 34 + r(i, 1) * .06) % 1, x = (sx + Math.sin(t * Math.PI * 2 + k * 2.1) * .07) * S, side = i % 2 ? 1 : -1;
      leaf(g, x + side * S * .03, t * S, S * (.09 + r(i, 2) * .05), side * (.9 + r(i, 3) * .7) + (r(i, 4) - .5) * .4, r(i, 5));
    }
    for (let i = 0; i < 12; i++) { // 一簇簇小花
      const [sx, k] = stems[(i + 1) % 3], t = (i / 12 + r(i, 6) * .08) % 1, x = (sx + Math.sin(t * Math.PI * 2 + k * 2.1) * .07 + (r(i, 7) - .5) * .12) * S, y = t * S;
      for (let j = 0; j < 3 + Math.floor(r(i, 8) * 3); j++) blossom(g, x + (r(i, 9 + j) - .5) * S * .09, y + (r(i, 14 + j) - .5) * S * .09, S * (.022 + r(i, 20 + j) * .012), r(i, 25 + j) * 6, r(i, 30 + j));
    }
  }
  function draw(ctx, TS) {
    ctx.save(); ctx.beginPath(); ctx.rect(TILE * TS, 0, TS, TS); ctx.clip(); ctx.clearRect(TILE * TS, 0, TS, TS);
    for (const ox of [-TS, 0, TS]) for (const oy of [-TS, 0, TS]) { ctx.save(); ctx.translate(TILE * TS + ox, oy); paint(ctx, TS); ctx.restore(); } // 九宫格各画一遍，跨边的部分正好补到对边
    ctx.restore();
  }
  window.FlowerVine = { TILE, draw };
})();
