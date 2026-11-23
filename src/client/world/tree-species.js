// Plantable living tree species; IDs 800–832 are the three juvenile stages.
(function(root){
 const list=[['橡树','oak',6,7],['白桦','birch',180,7],['胡桃树','walnut',181,7],['雪松','cedar',182,7,'cone'],['樱花树','cherry',6,144],['苹果树','apple',6,145],['芒果树','mango',6,152],['香蕉','banana',833,159,'palm'],['葡萄藤','grape',6,176,'vine'],['荔枝树','lychee',6,199],['大王椰子','palm',182,159,'palm']].map(([name,en,log,leaf,shape],i)=>({name,en,log,leaf,shape:shape||'round',seed:800+i*3,stages:[800+i*3,801+i*3,802+i*3],seconds:600}));
 const byId=id=>list.find(d=>d.stages.includes(+id)||(id===73&&d.seed===800));
 const stage=(d,f)=>d.stages[f>=.6?2:f>=.3?1:0];
 function juvenileBlueprint(d,x,y,z){const blocks=new Map(),put=(dx,dy,dz,id)=>blocks.set([x+dx,y+dy,z+dz].join(','),[x+dx,y+dy,z+dz,id]);
  if(d.shape==='vine'){for(let dx=-1;dx<=1;dx++)for(let h=0;h<2;h++)put(dx,h,0,d.leaf);}
  else if(d.shape==='palm'){for(let h=0;h<5;h++)put(0,h,0,d.log);put(0,5,0,d.leaf);if(d.en!=='palm')for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){put(dx,5,dz,d.leaf);put(dx*2,4,dz*2,d.leaf);}}
  else if(d.shape==='cone'){for(let h=2;h<=7;h++){const r=h<5?2:1;for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)if(Math.abs(dx)+Math.abs(dz)<=r+1)put(dx,h,dz,d.leaf);}for(let h=0;h<7;h++)put(0,h,0,d.log);}
  else{for(let h=2;h<=5;h++){const r=h<4?2:1;for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)if(Math.abs(dx)+Math.abs(dz)<=r+1)put(dx,h,dz,d.leaf);}for(let h=0;h<4;h++)put(0,h,0,d.log);}
  return [...blocks.values()];
 }
 function blueprint(d,x,y,z){
  const blocks=new Map(),put=(dx,dy,dz,id)=>blocks.set([x+dx,y+dy,z+dz].join(','),[x+dx,y+dy,z+dz,id]);
  const crown=(cx,cy,cz,r)=>{for(let dy=-1;dy<=1;dy++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)if(dx*dx+dz*dz<=r*r+(dy===0?1:0))put(cx+dx,cy+dy,cz+dz,d.leaf);};
  if(d.shape==='palm'){
   // Palms and bananas keep a single stem; their mature crown gains longer split fronds.
   for(let h=0;h<7;h++)put(0,h,0,d.log);
   put(0,7,0,d.leaf);if(d.en!=='palm')for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1]])for(let n=1;n<=3;n++)put(dx*n,n<3?7:6,dz*n,d.leaf);
  }else if(d.shape==='vine'){
   for(let dx=-2;dx<=2;dx++)for(let h=0;h<3;h++)put(dx,h,0,d.leaf);
  }else{
   const cone=d.shape==='cone',top=cone?9:7;
   crown(0,top,0,cone?1:2);
   for(const [dx,dz,h]of [[1,0,3],[-1,0,4],[0,1,4],[0,-1,5]]){
    crown(dx*3,h+2,dz*3,cone?1:2);
    // Exposed stepped forks connect the main trunk to distinct crown lobes.
    for(let n=1;n<=3;n++){put(dx*n,h+Math.floor((n-1)/2),dz*n,d.log);if(n===3)put(dx*n,h+2,dz*n,d.log);}
   }
   for(let h=0;h<=top;h++)put(0,h,0,d.log);
  }
  return [...blocks.values()];
 }
 function drawStem(ctx,size){
  ctx.save();ctx.translate(163*size,0);ctx.scale(size/128,size/128);
  const g=ctx.createLinearGradient(0,0,128,0);g.addColorStop(0,'#66704a');g.addColorStop(.35,'#a1ad66');g.addColorStop(.7,'#c2c58a');g.addColorStop(1,'#72824b');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  for(let n=0;n<65;n++){const x=n*1.97;ctx.strokeStyle=n%3?'#e4d8a433':'#55663755';ctx.lineWidth=n%5===0?1.3:.65;ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x+3,42,x-2,92,x+1,128);ctx.stroke();}
  for(let n=0;n<4;n++){const x=n*34;ctx.strokeStyle='#81714688';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,128);ctx.quadraticCurveTo(x+16,65,x+8,0);ctx.stroke();ctx.strokeStyle='#ddd2a080';ctx.lineWidth=1;ctx.stroke();}
  ctx.translate(128,0);ctx.fillStyle='#d3d6a0';ctx.fillRect(0,0,128,128);for(let n=0;n<8;n++){ctx.strokeStyle=n%2?'#9ba66c':'#e3dfaf';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(64,64,6+n*7,5+n*7,.2,0,Math.PI*2);ctx.stroke();}ctx.restore();
 }
 const api={list,byId,stage,blueprint,juvenileBlueprint,drawStem};if(typeof module!=='undefined')module.exports=api;else root.TreeSpecies=api;
})(typeof window==='undefined'?globalThis:window);
