// 箱子的另外两张贴图，从当前贴图集里那张"正面"（带锁扣）派生出来，换材质包也自动跟着变：
//   侧面/背面：同一张图把中间的锁扣盖掉（用锁扣右边、铁条以内的木纹补上，盖子缝那条横线照样接得上）；
//   顶面：取正面下半截（木板 + 两根竖铁条、没有锁扣）铺两遍，铁条从侧面翻过盖子顶，颜色木纹都和侧面一致。
// 贴图格：每种木头两格，132+2i 是侧面，133+2i 是顶面（core.js 的 WOODS.chestSide / chestTop）。
(() => {
  function derive(ctx, TS) {
    const cv = ctx.canvas;
    for (const w of Core.WOODS) {
      const src = w.chestTile * TS, side = w.chestSide * TS, top = w.chestTop * TS, R = f => Math.round(f * TS);
      ctx.clearRect(side, 0, TS, TS); ctx.drawImage(cv, src, 0, TS, TS, side, 0, TS, TS);
      for (const dx of [.38, .5]) ctx.drawImage(cv, src + R(.63), R(.2), R(.12), R(.32), side + R(dx), R(.2), R(.12), R(.32)); // 锁扣在 .42–.58、.25–.5 一带
      ctx.clearRect(top, 0, TS, TS);
      for (const dy of [0, .5]) ctx.drawImage(cv, src, R(.55), TS, R(.42), top, R(dy), TS, R(.5));
    }
  }
  window.ChestArt = { derive };
})();
