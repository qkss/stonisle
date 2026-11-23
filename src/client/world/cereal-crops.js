(function(root){
 const list=['小麦','稻谷','玉米','高粱'].map((name,i)=>({name,en:['wheat','rice','corn','sorghum'][i],id:430+i,product:420+i,seed:424+i,young:434+i*2,growing:435+i*2,bud:756+i,tallTile:157+i,seconds:[360,480,420,420][i],tile:108+i,youngTile:112+i,growingTile:116+i,top:[.9,.85,1,1][i],color:['#d9b65f','#d8c48b','#edbd4b','#a95335'][i]}));
 function wheat(ctx,stage){
  const n=stage===0?3:5;
  for(let j=0;j<n;j++){
   const x=25+j*78/(n-1),top=stage===0?30+j%2*12:12+j%3*7,bend=stage===3?(j%2?4:-3):j%2?2:-2;
   ctx.strokeStyle=stage===3?'#ad863a':'#587b35';ctx.lineWidth=stage===0?2.7:2.2;ctx.beginPath();ctx.moveTo(x,127);ctx.quadraticCurveTo(x-2,78,x+bend,top+14);ctx.stroke();
   for(let k=0;k<(stage===0?2:3);k++){const y=112-k*23,side=(j+k)%2?1:-1,len=stage===0?19:22;ctx.fillStyle=stage===3?(k%2?'#b4a058':'#c4ad62'):(k%2?'#83a94b':'#62883a');ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+side*len*.45,y-18,x+side*len,y-24);ctx.quadraticCurveTo(x+side*len*.65,y-8,x,y+2);ctx.fill();}
   if(stage<2)continue;
   for(let k=0;k<7;k++)for(const side of [-1,1]){const yy=top+k*3.8,xx=x+bend+side*2.5;ctx.fillStyle=stage===3?(side===1?'#e2c76c':'#bb9140'):(side===1?'#afba64':'#7e943f');ctx.beginPath();ctx.ellipse(xx,yy,2.7,4.1,side*.48,0,Math.PI*2);ctx.fill();ctx.strokeStyle=stage===3?'#dec879':'#a3b461';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx+side*4.5,yy-8);ctx.stroke();}
  }
 }
 function draw(ctx,size){for(const [i,d] of list.entries())for(let stage=0;stage<4;stage++){
  const tile=[d.youngTile,d.tallTile,d.growingTile,d.tile][stage];ctx.save();ctx.translate(tile*size,0);ctx.clearRect(0,0,size,size);ctx.scale(size/128,size/128);
  if(i===0){wheat(ctx,stage);ctx.restore();continue;}
  const stems=stage===0?3:i===2?2:5;
  for(let n=0;n<stems;n++){const x=26+n*(76/Math.max(1,stems-1)),top=stage===0?86:stage===1?42+n%2*9:18+n%2*12,bend=i===1?13:4;
   ctx.strokeStyle=stage===3&&i!==2?'#9d9453':'#54814a';ctx.lineWidth=i===2?4:2.6;ctx.beginPath();ctx.moveTo(x,125);ctx.quadraticCurveTo(x-5,80,x+bend,top);ctx.stroke();
   for(let j=0;j<(stage===0?2:3);j++){const y=112-j*22,side=j%2?1:-1;ctx.fillStyle=j%2?'#87a851':'#5d8c48';ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+side*30,y-26,x+side*34,y-16);ctx.quadraticCurveTo(x+side*16,y-4,x,y+4);ctx.fill();}
   if(stage>=2){ctx.fillStyle=stage===3?d.color:'#9bac58';
    if(i===2){ctx.save();ctx.translate(x+7,64);ctx.rotate(.28);ctx.fillStyle='#7d9e49';ctx.beginPath();ctx.ellipse(0,0,10,24,0,0,7);ctx.fill();for(let row=0;row<7;row++)for(let col=0;col<3;col++){ctx.fillStyle=col===1?'#f5d87e':'#d6a13d';ctx.fillRect(-5+col*4,-19+row*5,3,4);}ctx.restore();}
    else for(let k=0;k<(i===3?22:12);k++){const dx=i===3?Math.sin(k*2.4)*(4+k*.2):(k%2?1:-1)*(i===1?5:3),yy=top+k*(i===3?1.4:2.6);ctx.beginPath();ctx.ellipse(x+bend+dx+(i===1?k*.5:0),yy,i===3?3:3.2,i===3?3:4.2,i===1?.65:k%2?.5:-.5,0,7);ctx.fill();}
   }
  }ctx.restore();
 }}
 const api={list,draw};if(typeof module!=='undefined')module.exports=api;else root.CerealCrops=api;
})(this);
