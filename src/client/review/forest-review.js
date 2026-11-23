addEventListener('load',()=>{
 if(!game.isPreview||!new URLSearchParams(location.search).has('forestReview'))return;
 const panel=document.createElement('div');panel.style='position:fixed;top:80px;left:12px;z-index:40;padding:10px;background:#30281eee;color:#eadbc1;border-radius:8px';document.body.append(panel);
 function forest(){let best=null,count=-1;for(let z=-80;z<80;z+=16)for(let x=800;x<1000;x+=16){let n=0;for(let dz=-16;dz<16;dz++)for(let dx=-16;dx<16;dx++)if(Core.treeAt(x+dx,z+dz))n++;if(n>count){count=n;best=[x,z];}}const [x,z]=best;game.p.x=x;game.p.z=z+22;game.p.y=Core.heightAt(x,z)+17;game.look(0,-.4);game.setTime(.25);}
 function specimen(desert){const edits=[];for(let x=-8;x<14;x++)for(let z=-8;z<14;z++){edits.push([x,60,z,desert?4:2]);for(let y=61;y<78;y++)edits.push([x,y,z,0]);}
 if(desert){for(let i=0;i<5;i++)for(let j=0;j<3;j++)edits.push([i*3,61,j*3,[834,835,836,837,838][i]]);}
 else{edits.push(...TreeSpecies.blueprint(TreeSpecies.list[0],0,61,0));for(const e of TreeSpecies.blueprint(TreeSpecies.list[1],3,61,0))if(!edits.some(q=>q[0]===e[0]&&q[1]===e[1]&&q[2]===e[2]&&[6,180].includes(q[3])))edits.push(e);}
 game.setBlocks(edits);game.p.x=desert?6:5;game.p.y=desert?64:65;game.p.z=desert?12:9;game.look(0,desert?-.4:.15);game.setTime(.25);}
 [['树林远景',forest],['白桦橡树近景',()=>specimen(false)],['沙漠植物',()=>specimen(true)]].forEach(([label,fn],i)=>{const b=document.createElement('button');b.textContent=`Alt+${i+1} ${label}`;b.onclick=()=>{fn();b.blur();};panel.append(b);addEventListener('keydown',e=>{if(e.altKey&&e.code===`Digit${i+1}`){e.preventDefault();fn();}});});
 forest();
});
