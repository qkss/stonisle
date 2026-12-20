// 量子传送门：一对标记，各放在一处；走进其中一个就出现在另一个那里，反过来也一样。
// 物品 467，12 块黑曜石合成一对。标记不是方块：存在存档的 portals 里（[x,y,z] 脚底位置），画成一个发光的门框。
// 拿着它对着方块按放置键 → 放在那一格；对着传送门脚下的方块再按一次 → 收回。
// game.js 里三处：放置键 QuantumPortal.use(h,id)；存档字段 portals；game.portalState / game.teleport。
// ponytail: 传送门只在自己的存档里，联机时别人看不到也用不了；要共享就做成服务器消息。
(function(root){
 const ID=467,REACH=.7;
 // 纯逻辑：给出两个标记、玩家位置、是否“已就绪”，返回该传到哪一个（-1 = 不传）。
 // 刚传过来时未就绪，要先走出门外才会重新就绪，不然会在两扇门之间来回弹。
 function target(portals,p,armed){
  if(portals.length<2)return {to:-1,armed:true};
  const near=portals.findIndex(q=>Math.hypot(p.x-q[0],p.z-q[2])<REACH&&Math.abs(p.y-q[1])<1.2);
  if(near<0)return {to:-1,armed:true};
  return armed?{to:1-near,armed:false}:{to:-1,armed:false};
 }
 if(typeof module!=='undefined'){module.exports={ID,target};return;}
 const g=()=>root.game,say=t=>root.Lang&&Lang.say(t,false,1.4),free=()=>root.Creative&&Creative.on,COLORS=[0x4de8ff,0xb06cff];
 let meshes=[],armed=true,clock=0;
 function gate(color){
  const group=new THREE.Group(),frame=new THREE.MeshLambertMaterial({color:0x241b36}),glow=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false});
  for(const [w,h,x,y] of [[1,.12,0,.06],[1,.12,0,1.94],[.12,1.76,-.44,1],[.12,1.76,.44,1]]){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,.14),frame);m.position.set(x,y,0);m.castShadow=true;group.add(m);}
  const pane=new THREE.Mesh(new THREE.PlaneGeometry(.76,1.76),glow);pane.position.y=1;group.add(pane);group.userData.glow=glow;return group;
 }
 function redraw(){
  for(const m of meshes){g().scene.remove(m);m.traverse(o=>{o.geometry?.dispose();});m.userData.glow.dispose();}
  meshes=g().portalState.map((q,i)=>{const m=gate(COLORS[i]);m.position.set(q[0],q[1],q[2]);m.rotation.y=q[3]||0;g().scene.add(m);return m;});
 }
 function use(h,id){
  const game=g(),state=game.portalState;if(!h)return false;
  const at=state.findIndex(q=>Math.floor(q[0])===h.x&&Math.floor(q[2])===h.z&&(q[1]===h.y+1||q[1]===h.y));
  if(at>=0){state.splice(at,1);game.give(ID,1,false);armed=true;redraw();say('Portal picked up.');return true;}
  if(id!==ID||!(game.inv[ID]>0))return false;
  if(state.length>=2){say('Both portals are placed. Pick one up first.');return true;}
  const x=h.x+h.n[0],y=h.y+h.n[1],z=h.z+h.n[2];
  if(game.world.get(x,y,z)!==0||game.world.get(x,y+1,z)!==0||game.world.get(x,y-1,z)===0){say('The portal needs solid ground and two blocks of room.');return true;}
  // 门面朝玩家：只取四个正方向
  const yaw=Math.round(Math.atan2(game.p.x-(x+.5),game.p.z-(z+.5))/(Math.PI/2))*(Math.PI/2);
  state.push([x+.5,y,z+.5,yaw]);if(!free())game.inv[ID]--;redraw();
  say(state.length<2?'Portal one is set. Place the other one.':'The portals are linked. Walk in!');return true;
 }
 function tick(){
  requestAnimationFrame(tick);const game=g();if(!game||!game.portalState)return;
  if(meshes.length!==game.portalState.length)redraw();
  clock+=1/60;meshes.forEach((m,i)=>{m.userData.glow.opacity=(game.portalState.length<2?.2:.5)+.2*Math.sin(clock*3+i*2);});
  if(!game.playing||game.dead)return;
  const r=target(game.portalState,game.p,armed);armed=r.armed;
  if(r.to>=0){const q=game.portalState[r.to];game.teleport(q[0],q[1],q[2]);say('Whoosh!');}
 }
 root.QuantumPortal={ID,use,target};requestAnimationFrame(tick);
})(typeof window!=='undefined'?window:globalThis);
