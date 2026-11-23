// 浆果丛的贴图：程序画在贴图集第 30 格（结果的浆果丛 71）和第 128 格（摘过的 72），game.js 的 drawAtlas 最后调用。
// 一丛圆顶的灌木：七八十片大小、角度、深浅都不一样的叶子，从根部往外散开，下面和里面暗、上面亮；
// 叶子之间留空隙（透明，镂空）；结果的那丛挂着一串串亮晶晶的红浆果，有高光，有的半藏在叶子后面。
// 131 格是花底下贴地的一圈叶子。129、130 格是同一丛从上往下看的样子（圆形一团），铺在丛里两层水平面上，俯视时不再只看到几道竖线。
(() => {
  const BERRY_TILE = 30, BARE_TILE = 128, TOP_BERRY = 129, TOP_BARE = 130, ROSETTE = 131, r = (a, b) => Core.hash(a, b, 4417);
  function leaf(g, x, y, len, a, light) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * .45, -len * .32, len, 0); g.quadraticCurveTo(len * .45, len * .32, 0, 0); g.closePath();
    const grad = g.createLinearGradient(0, -len * .3, 0, len * .3);
    grad.addColorStop(0, `hsl(${104 + light * 18},${40 + light * 20}%,${20 + light * 24}%)`);
    grad.addColorStop(1, `hsl(${112 + light * 14},${44 + light * 16}%,${12 + light * 16}%)`);
    g.fillStyle = grad; g.fill();
    g.strokeStyle = `rgba(200,230,160,${.15 + light * .25})`; g.lineWidth = Math.max(1, len * .04); g.beginPath(); g.moveTo(len * .08, 0); g.lineTo(len * .9, 0); g.stroke(); // 叶脉
    g.restore();
  }
  function berry(g, x, y, s) {
    const grad = g.createRadialGradient(x - s * .35, y - s * .35, s * .1, x, y, s);
    grad.addColorStop(0, '#ff8a92'); grad.addColorStop(.35, '#d81c34'); grad.addColorStop(1, '#5c0614');
    g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fillStyle = grad; g.fill();
    g.beginPath(); g.arc(x - s * .35, y - s * .38, s * .22, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(); // 高光
  }
  function bush(g, S, berries) {
    g.strokeStyle = '#4b3420'; g.lineWidth = S * .025; g.lineCap = 'round'; // 根部几根枝条
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .38; g.beginPath(); g.moveTo(S * .5, S); g.quadraticCurveTo(S * (.5 + Math.cos(a) * .12), S * .8, S * (.5 + Math.cos(a) * .3), S * (1 + Math.sin(a) * .55)); g.stroke(); }
    const spots = [];
    for (let i = 0; i < 80; i++) { // 叶子落在一个圆顶里：从后往前、从下往上画，前面和上面的盖住后面的
      const a = r(i, 1) * Math.PI * 2, d = Math.sqrt(r(i, 2)), x = .5 + Math.cos(a) * d * .42, y = .6 + Math.sin(a) * d * .36;
      spots.push([x, y, i]);
    }
    spots.sort((p, q) => q[1] - p[1]);
    const clusters = berries ? Array.from({ length: 11 }, (_, i) => [.5 + (r(i, 40) - .5) * .7, .5 + (r(i, 41) - .3) * .5, i]) : [];
    spots.forEach(([x, y, i], n) => {
      const light = Math.max(0, Math.min(1, 1.15 - y * 1.1 - Math.hypot(x - .5, y - .55) * .5 + r(i, 3) * .3)), out = Math.atan2(y - .95, x - .5);
      leaf(g, x * S, y * S, S * (.11 + r(i, 4) * .07), out + (r(i, 5) - .5) * 1.4, light);
      if (berries && n % 8 === 7) { const c = clusters[(n >> 3) % clusters.length]; for (let j = 0; j < 2 + (c[2] % 3); j++) berry(g, (c[0] + (r(c[2], 50 + j) - .5) * .08) * S, (c[1] + (r(c[2], 60 + j) - .5) * .08) * S, S * (.026 + r(c[2], 70 + j) * .01)); }
    });
    if (berries) for (const c of clusters.slice(0, 5)) berry(g, (c[0] + .03) * S, (c[1] - .02) * S, S * .03); // 最前面露出来的几颗
  }
  function top(g, S, berries) { // 从上往下看的一团：叶子从中心往外放射，外圈低、暗，中心高、亮（后画，盖在上面）
    const spots = [];
    for (let i = 0; i < 95; i++) { const a = r(i, 81) * Math.PI * 2, d = Math.sqrt(r(i, 82)) * .44; spots.push([.5 + Math.cos(a) * d, .5 + Math.sin(a) * d, d, a, i]); }
    spots.sort((p, q) => q[2] - p[2]);
    for (const [x, y, d, a, i] of spots) leaf(g, x * S, y * S, S * (.1 + r(i, 83) * .07), a + (r(i, 84) - .5) * .9, Math.min(1, .25 + (1 - d / .44) * .6 + r(i, 85) * .25));
    if (berries) for (let i = 0; i < 9; i++) { const a = r(i, 90) * Math.PI * 2, d = .08 + r(i, 91) * .28; for (let j = 0; j < 2 + i % 3; j++) berry(g, (.5 + Math.cos(a) * d + (r(i, 92 + j) - .5) * .07) * S, (.5 + Math.sin(a) * d + (r(i, 96 + j) - .5) * .07) * S, S * (.026 + r(i, 99 + j) * .01)); }
  }
  function rosette(g, S) { // 花底下贴地的一圈叶子（131 格）：十来片细长叶子从中心往外伸，长短、角度、深浅都不一样
    for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2 + (r(i, 110) - .5) * .5; leaf(g, S / 2, S / 2, S * (.3 + r(i, 111) * .17), a, .25 + r(i, 112) * .55); }
  }
  function draw(ctx, TS) {
    for (const [tile, berries, view] of [[BERRY_TILE, true, bush], [BARE_TILE, false, bush], [TOP_BERRY, true, top], [TOP_BARE, false, top], [ROSETTE, false, rosette]]) {
      ctx.save(); ctx.beginPath(); ctx.rect(tile * TS, 0, TS, TS); ctx.clip(); ctx.clearRect(tile * TS, 0, TS, TS);
      ctx.translate(tile * TS, 0); view(ctx, TS, berries); ctx.restore();
    }
  }
  window.BerryBush = { BERRY_TILE, BARE_TILE, TOP_BERRY, TOP_BARE, draw };
})();
