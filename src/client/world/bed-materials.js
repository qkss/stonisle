// Dedicated linen, quilt and piping tiles; shared by world, hand and inventory.
(() => {
  // 被子的颜色：143/146 是原色，147–151、152–156 依次是 红 黄 蓝 粉 白（和 core.js 的 BED_COLORS 一致）
  const QUILT={147:[168,52,48],148:[214,170,56],149:[58,92,160],150:[222,140,160],151:[232,228,220]};
  const WOOL={146:[214,196,160],152:[190,80,70],153:[226,196,110],154:[110,140,190],155:[232,170,182],156:[240,236,228]};
  function draw(ctx,size){
    for(const [tile,kind] of [[142,87],[143,88],[144,89],...[147,148,149,150,151].map(t=>[t,88])]){ // 床单、被子、滚边（以前画在 87–89，和药材贴图撞了）
      const data=ctx.createImageData(size,size);
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const u=x/size,v=y/size,thread=((x+y)%2?1:-1)*1.1;
        const fold=Math.sin(u*19+Math.sin(v*7)) * 2 + Math.cos(v*14)*1.5;
        const edge=Math.min(u,v,1-u,1-v),seam=edge<.025?-12:edge<.045?4:0;
        let base=kind===88?(QUILT[tile]||[68,113,112]):kind===89?[195,170,122]:[231,220,200];
        let stitch=0;if(kind===88){const d=Math.min(Math.abs((u+v)*4%1-.5),Math.abs((u-v+2)*4%1-.5));stitch=d<.018?-9:d<.035?3:0;}
        const k=(y*size+x)*4;for(let c=0;c<3;c++)data.data[k+c]=base[c]+thread+fold+seam+stitch;data.data[k+3]=255;
      }
      ctx.putImageData(data,tile*size,0);
    }
    for(const tile of [145,146,152,153,154,155,156]){ // 羊毛床：145 是本白的粗针织（床垫、包边），146 是燕麦色的麻花针羊毛毯——一列列拧着的麻花，毛茸茸的
      const data=ctx.createImageData(size,size);
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const u=x/size,v=y/size,col=u*6%1,row=v*12%1;
        const quilt=tile!==145;
        const cable=quilt?Math.abs(Math.sin((col-.5+Math.sin(v*Math.PI*12)*.18)*Math.PI*2))*14-7:0; // 麻花：竖着一列列左右拧
        const knit=Math.sin(col*Math.PI*2*(quilt?2:4))*4+Math.cos(row*Math.PI*2)*5;                 // 针脚：一行行 V 字
        const fuzz=((x*7919+y*104729)%13)/13*6-3, edge=Math.min(u,v,1-u,1-v), seam=edge<.03?-10:0;
        const base=WOOL[tile]||[236,230,214];
        const k=(y*size+x)*4;for(let c=0;c<3;c++)data.data[k+c]=base[c]+cable+knit+fuzz+seam;data.data[k+3]=255;
      }
      ctx.putImageData(data,tile*size,0);
    }
  }
  window.BedMaterials={draw};
})();
