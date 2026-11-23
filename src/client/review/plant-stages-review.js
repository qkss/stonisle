// Temporary, static stage gallery: comparison plants never advance while inspecting.
addEventListener('load',()=>{
 const query=new URLSearchParams(location.search);
 if(!game.isPreview||!query.has('wheatReview'))return;
 const style=document.createElement('style');style.textContent='#guide{display:none!important}';document.head.append(style);
 const stages=[.1,.3,.6,1];
 const herb=d=>({name:d.name,ids:stages.map(f=>HerbFarming.stage(d,d.seconds*f))});
 const groups={
  '谷物':CerealCrops.list.map(herb),
  '水果':[{name:'南瓜',ids:[99,760,761,119]},{name:'西瓜',ids:[99,760,762,143]}],
  '花卉':Object.entries(Core.FLOWER_BUDS).map(([id,bud])=>({name:Core.BLOCKS[id].name,ids:Core.FLOWER_STAGES[id]})),
  '竹子':[{name:'竹子',ids:[763,764,765,89]}],
  '雪莲与灵芝':[herb(HerbFarming.defs[1]),herb(HerbFarming.defs[0])],
  '沙漠植物':[834,837,838,835,836].map(id=>({name:Core.BLOCKS[id].name,ids:[id],desert:true})),
  '药草':HerbFarming.defs.map(herb),
  '树木':[{name:TreeSpecies.list[0].name,ids:[...TreeSpecies.list[0].stages,TreeSpecies.list[0].leaf],tree:TreeSpecies.list[0]}]
 };
 let selected='谷物',overhead=false,terrain='平地',inField=false;
 const terrains={'雪地':{x:-40,block:15},'平地':{x:0,block:2},'沙漠':{x:40,block:4}};
 const habitat=d=>d.desert||d.tree?.en==='palm'?'沙漠':d.name.includes('雪莲')||['birch','cedar'].includes(d.tree?.en)?'雪地':'平地';
 const panel=document.createElement('div');panel.style='position:fixed;left:12px;top:80px;z-index:35;max-width:min(620px,85vw);padding:10px;background:#30281eef;color:#eadbc1;border:1px solid #8b7552;border-radius:9px;font:13px system-ui';
 const species=document.createElement('div'),tabs=document.createElement('div'),views=document.createElement('div'),info=document.createElement('div');const grounds=document.createElement('div');panel.append(tabs,species,grounds,views,info);document.body.append(panel);
 const buttons=[];
 function camera(){if(inField){fieldCamera();return;}const tree=groups[selected].some(d=>d.tree);const center=terrains[terrain].x+3+(groups[selected].filter(d=>habitat(d)===terrain).length-1)+.5;game.p.x=tree&&!overhead?center+9:center;game.p.y=overhead?(tree?70:49):(tree?46:43);game.p.z=overhead?(tree?19:5.6):(tree?15:12.5);game.look(tree&&!overhead?.75:0,overhead?-1.55:tree?-.24:-.55);game.setTime(.25);info.textContent=terrain+'地块 · 左 → 右：'+groups[selected].filter(d=>habitat(d)===terrain).map(d=>d.name).join(' / ')+(selected==='沙漠植物'?'；不同品种成株展示':tree?'；近 → 远：树苗 / 高幼树 / 小成树 / 分叉大树':selected==='花卉'?'；近 → 远：10% 叶苗 / 30% 花苞 / 60% 花簇 / 100% 茂盛花丛':selected==='雪莲与灵芝'?'；近 → 远：10% 幼苗 / 30% 生长 / 60% 闭合花苞·幼芝 / 100% 盛开雪莲·层叠灵芝':selected==='竹子'?'；近 → 远：竹笋 / 幼竹 / 青竹 / 成竹':'；近 → 远：10% 幼苗 · 30% 生长 · 60% 花苞/幼果 · 100% 成熟');refresh();}
 function show(name){inField=false;selected=name;game.herbState.crops={};const tree=groups[name].some(d=>d.tree),edits=[];
  for(const area of Object.values(terrains))for(let x=-6;x<30;x++)for(let z=-6;z<38;z++){
    edits.push([x+area.x,39,z,3],[x+area.x,40,z,area.block]);for(let y=41;y<58;y++)edits.push([x+area.x,y,z,0]);
  }
  const counts={'雪地':0,'平地':0,'沙漠':0};
  groups[name].forEach(d=>{const ground=habitat(d),i=counts[ground]++;d.ids.forEach((id,j)=>{const x=terrains[ground].x+3+i*2,z=tree?32-j*9:8-j*2;
   if(!d.tree&&!d.desert&&ground==='平地')edits.push([x,40,z,98]);
   if(d.tree&&j===3)edits.push(...TreeSpecies.blueprint(d.tree,x,41,z));else edits.push([x,41,z,id]);
   if(name==='竹子'&&j===3)for(let height=1;height<4;height++)edits.push([x,41+height,z,89]);
  });});
  // One level promenade links all three platforms; three clear walking lanes.
  // Build after the platform reset so changing plant categories keeps the bridges.
  for(let x=-46;x<70;x++)for(let z=18;z<=20;z++){
    edits.push([x,39,z,3],[x,40,z,8]);
    for(let y=41;y<=44;y++)edits.push([x,y,z,0]);
  }
  for(const [start,end] of [[-12,-5],[28,35]])for(let x=start;x<=end;x++)for(const z of [17,21]){
    edits.push([x,39,z,3],[x,40,z,8],[x,41,z,220]);
    for(let y=42;y<=44;y++)edits.push([x,y,z,0]);
  }
  terrain=habitat(groups[name][0]);
  game.setBlocks(edits);species.replaceChildren();
  if(name==='水果'||name==='树木'){
   const options=name==='水果'?TreeSpecies.list.filter(d=>['apple','mango','banana','grape','lychee'].includes(d.en)):TreeSpecies.list;
   if(name==='水果'){const b=document.createElement('button');b.textContent='南瓜 / 西瓜';b.onclick=()=>{groups['水果']=[{name:'南瓜',ids:[99,760,761,119]},{name:'西瓜',ids:[99,760,762,143]}];show(name);b.blur();};species.append(b);}
   for(const d of options){const b=document.createElement('button');b.textContent=d.name;b.style='font:inherit;margin:3px;padding:5px 8px;background:#4d4933;color:#eadbc1;border:1px solid #8b7552;border-radius:4px';b.onclick=()=>{groups[name]=[{name:d.name,ids:[...d.stages,d.leaf],tree:d}];show(name);b.blur();};species.append(b);}
  }
  camera();
 }
 function buildFlowerField(){
  const edits=[];
  for(let x=0;x<30;x++)for(let dz=0;dz<30;dz++){
    const z=48+dz,path=x%6===5||dz%6===5;
    edits.push([x,39,z,3],[x,40,z,path?8:98]);
    for(let y=41;y<58;y++)edits.push([x,y,z,0]);
    if(!path)edits.push([x,41,z,Core.FLOWER_STAGES[88][3]]);
  }
  // Walk from the central platform onto the field's first north/south aisle.
  for(let z=38;z<48;z++)for(let x=15;x<=19;x++){
    edits.push([x,39,z,3],[x,40,z,8]);
    for(let y=41;y<=44;y++)edits.push([x,y,z,0]);
    if(x===15||x===19)edits.push([x,41,z,220]);
  }
  game.setBlocks(edits);
 }
 function fieldCamera(){inField=true;game.p.x=15;game.p.y=overhead?67:48;game.p.z=overhead?63:83;game.look(0,overhead?-1.55:-.45);game.setTime(.25);info.textContent='油菜花田 · 30 × 30 格 · 25 块 5 × 5 花田 · 每 5 格留一格纵横过道 · 625 株成熟油菜花';refresh();}
 function button(parent,label,fn,active){const b=document.createElement('button');b.textContent=label;b.style='font:inherit;color:#eadbc1;padding:7px 9px;margin:2px;border:1px solid #8b7552;border-radius:5px';b._active=active;b.onclick=()=>{fn();b.blur();};parent.append(b);buttons.push(b);return b;}
 // Keep predicates as properties, not string-valued dataset entries.
 function refresh(){buttons.forEach(b=>b.style.background=b._active()?'#666841':'#40372c');}
 const shortcuts={'谷物':1,'水果':2,'花卉':3,'竹子':4,'雪莲与灵芝':5,'树木':7,'沙漠植物':8,'药草':9};
 Object.keys(groups).forEach(name=>button(tabs,`Alt+${shortcuts[name]} ${name}`,()=>show(name),()=>selected===name));
 Object.keys(terrains).forEach(name=>button(grounds,name+'地块',()=>{inField=false;terrain=name;camera();},()=>terrain===name));
 button(tabs,'Alt+0 油菜花田',()=>fieldCamera(),()=>inField);
 button(views,'斜视',()=>{overhead=false;camera();},()=>!overhead);
 button(views,'俯视 · Alt+6',()=>{overhead=true;camera();},()=>overhead);
 addEventListener('keydown',e=>{if(!e.altKey||e.repeat||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;const n=+e.code.replace('Digit','');if(n===0){e.preventDefault();fieldCamera();}if(n>=1&&n<=5){e.preventDefault();show(Object.keys(groups)[n-1]);}if(n===8||n===9){e.preventDefault();show(n===8?'沙漠植物':'药草');}if(n===7){e.preventDefault();show('树木');}if(n===6){e.preventDefault();overhead=!overhead;camera();}});
 const help=document.createElement('div');help.textContent='地块之间由三格宽木走廊连接 · Ctrl+V 切换观察/行走 · 观察模式：WASD 移动 · 鼠标/方向键转向 · 空格上升 · Shift 下降';panel.append(help);
 const mode=document.createElement('div');const updateMode=()=>{mode.textContent='Ctrl+V · '+(game.observerMode?'观察者：自由飞行 / 可穿模':'正常行走：重力 / 植物碰撞');};updateMode();window.addEventListener('observerchange',updateMode);panel.append(mode);
 buildFlowerField();
 show(query.has('herbTop')?'雪莲与灵芝':'花卉');if(query.has('herbTop')){overhead=true;camera();}
});
