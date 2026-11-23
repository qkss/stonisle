// 果皮贴图（贴图集第 140 格）：近白的底，颜色由 core.js 的果实顶点色给。
// 上面一层密密的小鼓包（荔枝那种疙瘩皮、芒果苹果表面的细点），每个包亮在左上、暗在右下，再撒一些深色小斑点。
(() => {
  const TILE = 140;
  function draw(ctx, TS) {
    const x0 = TILE * TS, h = (a, b) => Core.hash(a, b, 1407), n = 9; // n×n 个鼓包
    ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, TS, TS); ctx.clip();
    ctx.fillStyle = '#e8e4dc'; ctx.fillRect(x0, 0, TS, TS);
    const c = TS / n;
    for (let j = -1; j <= n; j++) for (let i = -1; i <= n; i++) {
      const cx = x0 + (i + .5 + (h(i, j) - .5) * .5) * c, cy = (j + .5 + (h(j, i + 50) - .5) * .5) * c, r = c * (.42 + h(i + 9, j) * .15);
      const g = ctx.createRadialGradient(cx - r * .35, cy - r * .35, r * .1, cx, cy, r);
      g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.6, 'rgba(235,230,222,0)'); g.addColorStop(1, 'rgba(120,110,100,.35)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
    for (let k = 0; k < TS * 1.5; k++) { ctx.fillStyle = `rgba(90,70,50,${.15 + h(k, 7) * .2})`; ctx.fillRect(x0 + h(k, 1) * TS, h(k, 2) * TS, Math.max(1, TS / 128), Math.max(1, TS / 128)); }
    ctx.restore();
  }
  // 芭蕉叶（第 141 格）：叶柄在下、叶尖在上，长椭圆；中间一条浅色粗中脉，两边密密的平行侧脉斜着往外；
  // 边缘几道顺着侧脉撕开的口子（芭蕉叶被风撕成一条条），叶缘有些发黄发干；背景透明（镂空）。
  function bananaLeaf(ctx, TS) {
    const x0 = 141 * TS, h = (a, b) => Core.hash(a, b, 2203), W = t => Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05)), .55) * TS * .47 * (t < .06 ? t / .06 : 1);
    ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, TS, TS); ctx.clip(); ctx.clearRect(x0, 0, TS, TS);
    const cx = x0 + TS / 2, Y = t => TS * (1 - t); // t：0 叶柄 → 1 叶尖
    ctx.beginPath(); ctx.moveTo(cx, Y(0)); for (let k = 0; k <= 40; k++) { const t = k / 40; ctx.lineTo(cx + W(t), Y(t)); } for (let k = 40; k >= 0; k--) { const t = k / 40; ctx.lineTo(cx - W(t), Y(t)); } ctx.closePath();
    const g = ctx.createLinearGradient(cx - TS * .47, 0, cx + TS * .47, 0);
    g.addColorStop(0, '#3d6e22'); g.addColorStop(.45, '#6aa83a'); g.addColorStop(.5, '#7cb94a'); g.addColorStop(.55, '#62a036'); g.addColorStop(1, '#386a20');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(1, TS / 160);
    for (let k = 0; k < 70; k++) { // 侧脉：从中脉斜着往外
      const t = .04 + k / 70 * .92, y = Y(t);
      for (const sg of [-1, 1]) { ctx.strokeStyle = `rgba(190,225,140,${.18 + h(k, sg) * .12})`; ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx + sg * W(t), y - W(t) * .35); ctx.stroke(); }
    }
    ctx.strokeStyle = '#c8dc8c'; ctx.lineWidth = TS * .022; ctx.beginPath(); ctx.moveTo(cx, Y(0)); ctx.lineTo(cx, Y(.97)); ctx.stroke(); // 中脉
    ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = Math.max(1.5, TS / 70); // 撕裂：顺着侧脉从叶缘往里裂
    for (let k = 0; k < 9; k++) {
      const t = .15 + h(k, 31) * .75, sg = h(k, 32) > .5 ? 1 : -1, depth = .35 + h(k, 33) * .55, y = Y(t);
      ctx.beginPath(); ctx.moveTo(cx + sg * W(t) * 1.05, y - W(t) * .37); ctx.lineTo(cx + sg * W(t) * (1 - depth), y - W(t) * .35 * (1 - depth)); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-atop'; // 叶缘发黄发干
    for (let k = 0; k <= 40; k++) { const t = k / 40; for (const sg of [-1, 1]) { ctx.fillStyle = `rgba(190,170,70,${.25 + h(k, sg + 5) * .3})`; ctx.beginPath(); ctx.arc(cx + sg * W(t), Y(t), TS * .018, 0, 6.283); ctx.fill(); } }
    ctx.restore();
  }
  window.FruitSkin = { TILE, draw(ctx, TS) { draw(ctx, TS); bananaLeaf(ctx, TS); } };
})();
