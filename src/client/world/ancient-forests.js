// Deterministic distant biomes; shared by main thread, mesh worker and server tests.
(function(root){
 const sites=Object.freeze([
  {kind:'dark',name:'黑暗森林',x:1900,z:1450,radius:190},
  {kind:'jurassic',name:'侏罗纪森林',x:-2600,z:2100,radius:240},
  {kind:'dark',name:'黑暗森林',x:-3400,z:3600,radius:210},
  {kind:'jurassic',name:'侏罗纪森林',x:4200,z:2900,radius:260}
 ].map(Object.freeze));
 function at(x,z){for(const s of sites){const d=Math.hypot(x-s.x,z-s.z),a=Math.atan2(z-s.z,x-s.x),r=s.radius*(1+.06*Math.sin(a*5));if(d<r)return {...s,depth:1-d/r,core:d<r*.48};}return null;}
 function weight(x,z){const s=at(x,z);return s?Math.min(1,s.depth*5):0;}
 function species(s){return !s?[]:s.kind==='dark'?(s.core?['sabertooth','greatBear','python']:[]):['triceratops','raptor','tyrannosaur','brontosaur','parasaur'];}
 function decorate(put,x0,z0,height,hash,reserved=()=>false){
  // Sparse jittered anchors keep trunks separate and generation independent of chunk order.
  for(let gz=Math.floor((z0-16)/18);gz<=Math.floor((z0+32)/18);gz++)for(let gx=Math.floor((x0-16)/18);gx<=Math.floor((x0+32)/18);gx++){
   const wx=gx*18+4+Math.floor(hash(gx,gz,16001)*9),wz=gz*18+4+Math.floor(hash(gx,gz,16002)*9),s=at(wx,wz);
   if(!s||reserved(wx,wz)||hash(gx,gz,16003)>Math.min(1,s.depth*7)||Math.hypot(wx-s.x,wz-s.z)<32)continue;
   const x=wx-x0,z=wz-z0,h=height(wx,wz)+1,tall=(s.kind==='dark'?38:30)+Math.floor(hash(gx,gz,16004)*14),log=s.kind==='dark'?181:182;
   for(let dy=0;dy<tall;dy++)for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++)if(dy<tall-7||dx===0&&dz===0)put(x+dx,h+dy,z+dz,log);
   for(let k=0;k<4;k++){const dx=[1,0,-1,0][k],dz=[0,1,0,-1][k],by=h+tall-8+k;
    for(let n=1;n<=6;n++){put(x+dx*n,by+Math.floor(n/2),z+dz*n,log);put(x+dx*n,by+Math.floor((n-1)/2),z+dz*n,log);}
   }
   for(let layer=0;layer<2;layer++){
    const radius=layer?9:12,cy=h+tall-layer*7;
    for(let dy=-2;dy<=2;dy++)for(let dz=-radius;dz<=radius;dz++)for(let dx=-radius;dx<=radius;dx++)if(dx*dx+dz*dz+dy*dy*8<radius*radius&&hash(wx+dx,wz+dz,16010+dy+layer*9)>.06)put(x+dx,cy+dy,z+dz,7,true);
   }
   for(let k=0;k<4;k++)for(let n=1;n<4;n++)put(x+[1,0,-1,0][k]*n,h,z+[0,1,0,-1][k]*n,log,true);
  }
  for(let z=0;z<16;z++)for(let x=0;x<16;x++){const wx=x0+x,wz=z0+z,s=at(wx,wz);if(!s||reserved(wx,wz))continue;const r=hash(wx,wz,16030),h=height(wx,wz);
   if(r<.13*Math.min(1,s.depth*6))put(x,h+1,z,s.kind==='dark'?(r<.018?117:849):(r<.018?850:r<.035?851:849),true);
  }
 }
 const api={sites,at,weight,species,decorate};if(typeof module!=='undefined')module.exports=api;else root.AncientForests=api;
})(this);
