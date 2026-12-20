addEventListener('load',()=>{
 if(!game.isPreview||!new URLSearchParams(location.search).has('ancientReview'))return;
 const bar=document.createElement('div');bar.style='position:fixed;top:80px;left:12px;z-index:40;display:flex;gap:8px';document.body.append(bar);
 function visit(kind){const s=Core.AncientForests.sites.find(s=>s.kind===kind);game.p.x=s.x;game.p.z=s.z+16;game.p.y=Core.heightAt(game.p.x,game.p.z)+1;game.look(0,.12);game.setTime(.25);}
 for(const [name,kind] of [['黑暗森林','dark'],['侏罗纪森林','jurassic']]){const b=document.createElement('button');b.textContent=name;b.onclick=()=>{visit(kind);b.blur();};bar.append(b);}
 visit(new URLSearchParams(location.search).get('ancientReview')==='jurassic'?'jurassic':'dark');
});
