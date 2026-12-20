// Temporary, non-saving preview of real container interactions.
(()=>{if(!game.isPreview||!new URLSearchParams(location.search).has('storageReview'))return;const bar=document.createElement('div');bar.id='storageReviewControls';bar.style='position:fixed;left:12px;bottom:12px;z-index:26';
 for(const [title,id,x] of [['预览箱子',76,36],['预览熔炉',289,40]]){const b=document.createElement('button');b.textContent=title;b.onclick=()=>{const y=73,z=7,list=[];for(let xx=32;xx<=45;xx++)for(let zz=3;zz<=14;zz++){list.push([xx,y-1,zz,3]);for(let yy=y;yy<=y+4;yy++)list.push([xx,yy,zz,0]);}game.setBlocks(list);game.setBlock(x,y,z,id);game.p.x=x+.5;game.p.y=y;game.p.z=z+2.5;game.look(0,-.2);for(const [item,n] of [[12,8],[11,8],[9,32],[291,4]])game.give(item,n);if(id===289)Furnace.open({x,y,z});else Home.openChest({x,y,z});};bar.append(b);}document.body.append(bar);const css=document.createElement('style');css.textContent='body:has(#chestOverlay:not([hidden])) #storageReviewControls,body:has(#furnaceOverlay:not([hidden])) #storageReviewControls{display:none}';document.head.append(css);})();

// Real canvas taps, with a held tool, for mobile landscape regression checks.
(()=>{if(!game.isPreview||!new URLSearchParams(location.search).has('storageReview'))return;
 const bar=document.getElementById('storageReviewControls');
 for(const [name,id] of [['点按测试：箱子',76],['点按测试：门',60]]){
 const b=document.createElement('button');b.textContent=name;b.onclick=()=>{
 const blocks=[];for(let x=32;x<=40;x++)for(let z=4;z<=12;z++){blocks.push([x,72,z,3]);for(let y=73;y<=77;y++)blocks.push([x,y,z,0]);}
 game.setBlocks(blocks);game.setBlock(36,73,7,id);if(id===60)game.setBlock(36,74,7,id);
 game.p.x=36.5;game.p.y=73;game.p.z=10;game.look(0,-.28);game.give(17,1);game.slots[0]=17;game.renderBar();game.setTime(.25);
 };bar.append(b);}
})();
(()=>{if(!game.isPreview||!new URLSearchParams(location.search).has('bucketReview'))return;
 const bar=document.getElementById('storageReviewControls');
 for(const [title,fluid] of [['舀水测试',5],['舀岩浆测试',287]]){const b=document.createElement('button');b.textContent=title;b.onclick=()=>{
 const blocks=[];for(let x=32;x<=40;x++)for(let z=4;z<=12;z++){blocks.push([x,72,z,3]);for(let y=73;y<=77;y++)blocks.push([x,y,z,0]);}game.setBlocks(blocks);
 game.setBlock(36,73,8,fluid);game.p.x=36.5;game.p.y=73;game.p.z=10.5;game.look(0,-.65);game.give(108,1);game.slots[0]=108;game.renderBar();game.setTime(.25);
 };bar.append(b);}
 const bite=document.createElement('button');bite.textContent='测试受击';bite.onclick=()=>game.hurt(1,false,'bite');bar.append(bite);
})();

(()=>{if(!game.isPreview||!new URLSearchParams(location.search).has('campfireReview'))return;
 const b=document.createElement('button');b.textContent='篝火背包与合成预览';b.style='position:fixed;left:12px;top:80px;z-index:26';b.onclick=()=>{game.give(179,1);game.give(3,4);game.give(6,6);document.getElementById('openBag').click();};document.body.append(b);
})();

(()=>{if(!game.isPreview||!new URLSearchParams(location.search).has('campfireReview'))return;const b=document.createElement('button');b.textContent='篝火燃料测试';b.style='position:fixed;left:12px;top:130px;z-index:26';b.onclick=()=>{game.setBlock(36,72,8,3);game.setBlock(36,73,8,179);game.give(6,8);game.give(11,4);Farm.openFire({x:36,y:73,z:8});};document.body.append(b);})();
(()=>{if(!game.isPreview||!new URLSearchParams(location.search).has('torchReview'))return;const b=document.createElement('button');b.textContent='夜间火把照明测试';b.style='position:fixed;left:12px;top:100px;z-index:26';b.onclick=()=>{for(let x=32;x<=40;x++)for(let z=4;z<=12;z++){game.setBlock(x,72,z,3);for(let y=73;y<=77;y++)game.setBlock(x,y,z,0);}for(let x=34;x<=38;x++)for(let y=73;y<=75;y++)game.setBlock(x,y,7,3);Object.assign(game.p,{x:36.5,y:73,z:10.5,vx:0,vy:0,vz:0});game.look(0,-.15);game.setTime(.82);game.give(24,1);game.slots[0]=24;game.renderBar();};document.body.append(b);})();
(()=>{if(!game.isPreview||!new URLSearchParams(location.search).has('wallTorchReview'))return;const b=document.createElement('button');b.textContent='洞穴墙上火把测试';b.style='position:fixed;left:12px;top:100px;z-index:26';b.onclick=()=>{for(let x=32;x<=40;x++)for(let z=4;z<=13;z++)for(let y=21;y<=26;y++)game.setBlock(x,y,z,y===21||y===26||x===32||x===40||z===4?3:0);game.torches.place({x:32,y:23,z:7,n:[1,0,0]});Object.assign(game.p,{x:35,y:22,z:10.5,vx:0,vy:0,vz:0});game.look(.45,0);game.setTime(.82);};document.body.append(b);})();
(()=>{if(!game.isPreview||!new URLSearchParams(location.search).has('snowMountainReview'))return;const bar=document.createElement('div');bar.style='position:fixed;left:12px;top:90px;z-index:26;display:flex;gap:8px';for(const [label,x,z,yaw,pitch] of [['高陡雪山',272,-968,0,-.32],['千年雪莲山顶',-645,-1005,0,-.7]]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{const h=Core.heightAt(x,z+1);Object.assign(game.p,{x:x+.5,y:h+1,z:z+1.5,vx:0,vy:0,vz:0});game.look(yaw,pitch);game.setTime(.25);};bar.append(b);}document.body.append(bar);})();

// Same lit cave, camera and natural atlas: compare original UVs across materials.
(()=>{if(!game.isPreview||!new URLSearchParams(location.search).has('materialClarityReview'))return;
const b=document.createElement('button');b.textContent='洞穴材质对比：岩石 / 煤矿 / 紫水晶';b.style='position:fixed;left:12px;top:100px;z-index:26';
b.onclick=()=>{const blocks=[];for(let x=30;x<=42;x++)for(let z=3;z<=14;z++)for(let y=21;y<=27;y++)blocks.push([x,y,z,y===21||y===27||x===30||x===42||z===3?3:0]);
for(const [i,id] of [3,11,82].entries())for(let x=32+i*3;x<35+i*3;x++){for(let y=22;y<=24;y++)blocks.push([x,y,6,id]);for(let z=7;z<=10;z++)blocks.push([x,21,z,id]);}
game.setBlocks(blocks);game.torches.place({x:30,y:24,z:9,n:[1,0,0]});Object.assign(game.p,{x:36.5,y:22,z:12.5,vx:0,vy:0,vz:0});game.look(0,-.18);game.setTime(.82);game.setHQ(true,true);};document.body.append(b);})();

(()=>{if(!game.isPreview||!new URLSearchParams(location.search).has('torchThatchReview'))return;
const b=document.createElement('button');b.textContent='火把与茅草透空测试';b.style='position:fixed;left:12px;top:100px;z-index:26';
b.onclick=()=>{const blocks=[];for(let x=30;x<=39;x++)for(let z=3;z<=14;z++)for(let y=21;y<=27;y++)blocks.push([x,y,z,y===21||y===27||x===30||x===39||z===3||z===14?3:0]);
for(let x=33;x<=35;x++){blocks.push([x,22,8,53],[x,23,8,53]);}game.setBlocks(blocks);for(const key of Object.keys(game.torches.records))game.torches.remove(key);game.torches.place({x:30,y:24,z:8,n:[1,0,0]});Object.assign(game.p,{x:34.5,y:22,z:11.5,vx:0,vy:0,vz:0});game.look(0,-.12);game.setTime(.82);game.setHQ(true,true);};document.body.append(b);})();

(()=>{if(!game.isPreview||!new URLSearchParams(location.search).has('torchThatchReview'))return;
const bar=document.createElement('div');bar.style='position:fixed;left:12px;top:145px;z-index:26;display:flex;gap:6px';
for(const [name,x,z,yaw] of [['茅草正面',34.5,11.5,0],['茅草右侧',37.5,8.5,Math.PI/2],['茅草背面',34.5,5.5,Math.PI],['茅草左侧',31.5,8.5,-Math.PI/2]]){const b=document.createElement('button');b.textContent=name;b.onclick=()=>{game.setBlocks([[33,22,8,0],[33,23,8,0],[34,23,8,0],[35,22,8,0],[35,23,8,0]]);Object.assign(game.p,{x,y:22,z,vx:0,vy:0,vz:0});game.look(yaw,-.35);};bar.append(b);}document.body.append(bar);})();

(()=>{if(!game.isPreview||!new URLSearchParams(location.search).has('mineralReview'))return;
const b=document.createElement('button');b.textContent='矿物图标与重复合成测试';b.style='position:fixed;left:12px;top:100px;z-index:26';b.onclick=()=>{for(const m of Object.values(Core.MINERALS))game.give(m.id,5);for(const [id,n] of [[43,1],[8,29],[3,10],[291,11],[153,1],[23,1],[26,1]])game.give(id,n);document.getElementById('openBag').click();};document.body.append(b);})();

// Independent, non-saving scene for merged chest topology and inventory checks.
(()=>{if(!game.isPreview||!new URLSearchParams(location.search).has('mergedChestReview'))return;
 const bar=document.createElement('div');bar.id='mergedChestReviewControls';bar.style='position:fixed;left:12px;top:90px;z-index:26;display:flex;gap:6px;flex-wrap:wrap';
 function setup(rows){Home.closeChest();const blocks=[];for(let x=30;x<=43;x++)for(let z=3;z<=15;z++){blocks.push([x,72,z,3]);for(let y=73;y<=78;y++)blocks.push([x,y,z,0]);}for(let y=0;y<rows;y++)for(let x=0;x<2;x++)blocks.push([35+x,73+y,7,196]);game.setBlocks(blocks);Object.assign(game.p,{x:37.8,y:73,z:11.5,vx:0,vy:0,vz:0});game.look(.38,-.14);game.setTime(.25);game.give(8,64);game.give(3,64);game.setHQ(true,true);}
 for(const [name,fn] of [['2×1 箱子',()=>setup(1)],['2×2 两列两层',()=>setup(2)],['打开大箱子',()=>Home.openChest({x:35,y:73,z:7})],['拆右上箱子',()=>{const id=game.world.get(36,74,7);if(Core.isChest(id)){game.setBlock(36,74,7,0);Home.dug({x:36,y:74,z:7},id);}}]]){const b=document.createElement('button');b.textContent=name;b.onclick=fn;bar.append(b);}document.body.append(bar);
 const css=document.createElement('style');css.textContent='body:has(#chestOverlay:not([hidden])) #mergedChestReviewControls{display:none}';document.head.append(css);
})();
