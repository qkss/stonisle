// Isolated art review: no saved world, no combat damage or AI movement.
addEventListener('load',()=>{
 if(!game.isPreview||!new URLSearchParams(location.search).has('beastReview'))return;
 const css=document.createElement('style');css.textContent='body:has(#beastModelReview) #guide,body:has(#beastModelReview) #msg,body:has(#beastModelReview) #bar,body:has(#beastModelReview) #hp{display:none!important}';document.head.append(css);
 const bar=document.createElement('div');bar.id='beastModelReview';bar.style='position:fixed;left:12px;top:48px;right:12px;z-index:45;padding:8px;background:#282922dd;color:#fff;border-radius:10px;display:flex;flex-wrap:wrap;gap:5px;font:14px sans-serif';document.body.append(bar);
 const label=document.createElement('span');label.style='width:100%';bar.append(label);
 const blocks=[];for(let x=4;x<=68;x++)for(let z=-24;z<=40;z++)blocks.push([x,100,z,3]);game.setBlocks(blocks);game.setHQ(true,true);game.setTime(.25);
 let current,angle=.65,mode='idle',near=false,rideView=false,speed=1.8,clay=false;
 function camera(){if(!current)return;if(rideView&&mode==='ride'){game.p.x=current.x;game.p.z=current.z-7;game.p.y=current.y+4.5-game.eye;game.look(Math.PI,-.08);return;}const h=current.type.h,rearing=mode==='attack'&&current.type.modelKey==='greatBear',d=Math.max(10,h*1.6,(current.bounds.max[2]-current.bounds.min[2])*1.1)*(near?(rearing?.95:.7):(rearing?1.12:1)),target=current.y+Math.min(h*(rearing?.78:.60),7),eye=current.y+Math.min(h*(rearing?.48:.3),5)+1.6;
  game.p.x=current.x+Math.sin(angle)*d;game.p.z=current.z+Math.cos(angle)*d;game.p.y=eye-game.eye;game.look(angle,Math.atan2(target-eye,d));
 }
 function choose(key){if(current)current.hp=0;const type=game.debug.FOES[key];current=game.debug.spawnAt(type,36,101,8);mode='idle';current.reviewPose=mode;current.reviewSpeed=speed;current.a=0;current.mesh.userData.ancientRig?.setReviewClay?.(clay);label.textContent=type.name+' · 模型与动作对照 · 慢走 / 快走 / 奔跑 / 攻击 · 支持暂停和单步';camera();}
 function button(text,fn){const b=document.createElement('button');b.textContent=text;b.style='font:13px sans-serif;padding:6px 10px';b.onclick=()=>{fn();b.blur();};bar.append(b);}
 for(const [key,t] of Object.entries(game.debug.FOES))if(t.ancient)button(t.name,()=>choose(key));
 for(const [text,a] of [['正面',0],['侧面',Math.PI/2],['斜侧',.65],['背面',Math.PI]])button(text,()=>{angle=a;camera();});
 for(const [text,value,velocity] of [['待机','idle'],['慢走','walk',.5],['快走','walk',1.2],['奔跑','walk',2.65],['攻击','attack'],['骑乘','ride',1.8]])button(text,()=>{mode=value;speed=velocity??speed;if(current){current.reviewPose=mode;current.reviewSpeed=speed;current.reviewPaused=false;current.reviewClock=0;const rig=current.mesh.userData.ancientRig;if(rig?.custom){rig.attack=0;rig.lastTrigger=false;rig.riding=mode==='ride';if(rig.riding&&rig.mount&&!rig.rider){const rider=Avatar.build({...Avatar.look,outfit:0,size:0,skirt:0},[]);rider.scale.setScalar(.65);rig.mount.add(rider);rig.rider=rider;}if(rig.rider)rig.rider.visible=rig.riding;}camera();}});
 // 爬楼梯：每 2 格升 1 格的台阶，动物沿台阶往上走，走到顶回到起点。
 const STAIR_Z=14,STEPS=8,stairTop=z=>101+Math.max(0,Math.min(STEPS,Math.floor((z-STAIR_Z)/2)+1));let stairsBuilt=false;
 button('爬楼梯',()=>{if(!current)return;if(!stairsBuilt){stairsBuilt=true;const list=[];for(let z=STAIR_Z;z<=40;z++)for(let y=101;y<stairTop(z);y++)for(let x=34;x<=38;x++)list.push([x,y,z,3]);game.setBlocks(list);}
  mode='climb';speed=.55;current.reviewPose=mode;current.reviewSpeed=speed;current.reviewPaused=false;current.z=8;
  current.reviewMove=dt=>{if(mode!=='climb'){current.z=8;current.y=101;current.reviewMove=null;camera();return;}const k=current.type.scale||1;current.z+=speed*k*dt;if(current.z>STAIR_Z+STEPS*2+3)current.z=8;current.y=stairTop(current.z-1.45*k);camera();};});
 button('暂停 / 继续',()=>{if(current)current.reviewPaused=!current.reviewPaused;});
 button('单步动作',()=>{if(current){current.reviewPaused=true;current.reviewStep=.08;}});
 button('灰模 / 毛色',()=>{clay=!clay;current?.mesh.userData.ancientRig?.setReviewClay?.(clay);});
 button('骑乘跟随视角',()=>{rideView=!rideView;camera();});
 button('近景 / 全身',()=>{near=!near;camera();});button('低画质对比',()=>game.setHQ(false,false));button('高画质模型',()=>game.setHQ(true,true));
 choose(new URLSearchParams(location.search).get('beastReview') in game.debug.FOES?new URLSearchParams(location.search).get('beastReview'):'sabertooth');
});
