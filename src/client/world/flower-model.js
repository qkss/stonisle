// Solid stems, curved leaves and cupped petals. One batched mesh per chunk.
(()=>{
 const flowers=[68,69,70,77,78,79,87,88],buds=flowers.map(id=>Core.FLOWER_BUDS[id]),singles=flowers.map(id=>Core.FLOWER_STAGES[id][2]),ids=[...flowers,...buds,...singles,99,760,763,764,765,330,331,332,333,740,741,746,747,748,749,750],clock={value:0},qualityUniform={value:1};let quality=1,worldMat,itemMat;
 const templates=new Map(),active=new Set();let lodCursor=0;
 function material(world){if(world?worldMat:itemMat)return world?worldMat:itemMat;
  const m=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,shininess:12,specular:0x201b13});if(world)WorldLighting.object(m);
  const old=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=(s,r)=>{old.call(m,s,r);s.uniforms.flowerTime=clock;s.uniforms.flowerQuality=qualityUniform;s.vertexShader='uniform float flowerTime; uniform float flowerQuality; attribute float flowerFlex;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec4 flowerP=vec4(position,1.0);
 #ifdef USE_INSTANCING
 flowerP=instanceMatrix*flowerP;
 #endif
 vec3 wp=(modelMatrix*flowerP).xyz;float gust=.65+.35*sin(flowerTime*.48-wp.x*.13-wp.z*.1);float sway=(sin(flowerTime*1.35-wp.x*.27-wp.z*.19)*.026+sin(flowerTime*2.1+position.x*2.4+position.z*1.7)*.007)*gust*flowerFlex*flowerFlex;
 sway*=flowerQuality<.5?.45:1.;transformed.x+=sway;transformed.z+=sway*.58;
 if(flowerQuality>1.5)transformed.y+=sin(flowerTime*2.6+position.x*19.+position.z*13.)*.003*flowerFlex;`);};m.customProgramCacheKey=()=>key+'-flowers-3d';if(world)worldMat=m;else itemMat=m;return m;
 }
 function geometry(cells,detail=quality,lod=null){const dense=false,requested=Core.RENDER_PROFILES[detail],profile=Core.RENDER_PROFILES[detail],far=lod===2,mid=lod===1;
  const positions=[],colors=[],flex=[];let root=0;
  function tri(a,b,c,color){for(const p of [a,b,c]){positions.push(...p);colors.push(...color);flex.push(Math.max(0,p[1]-root));}}
  const add=(a,b)=>a.map((v,i)=>v+b[i]);
  function tube(a,b,r,color){const sides=far?3:mid?4:6;const axis=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(),u=new THREE.Vector3(0,0,1).cross(axis);if(u.lengthSq()<.01)u.set(1,0,0);u.normalize();const v=axis.clone().cross(u);const ring=p=>Array.from({length:sides},(_,i)=>add(p,u.clone().multiplyScalar(Math.cos(i*2*Math.PI/sides)*r).addScaledVector(v,Math.sin(i*2*Math.PI/sides)*r).toArray()));const A=ring(a),B=ring(b);for(let i=0;i<sides;i++){const j=(i+1)%sides;tri(A[i],B[i],B[j],color);tri(A[i],B[j],A[j],color);}}
  function ball(p,r,height,color){const g=new THREE.SphereGeometry(1,far?4:8,far?3:5).toNonIndexed(),a=g.attributes.position;for(let i=0;i<a.count;i+=3){const q=[];for(let j=0;j<3;j++)q.push([p[0]+a.getX(i+j)*r,p[1]+a.getY(i+j)*height,p[2]+a.getZ(i+j)*r]);tri(...q,color);}g.dispose();}
  // A petal is a curved surface with a raised central vein and softly curled tip.
  function petal(p,angle,len,width,lift,color,tilt=0,soft=0,shape="soft"){let previous;
   const asym=Math.sin(angle*7.3+p[0]*3+p[2]*5);
   const center=t=>shape==='rose'
    ?[len*Math.sin(t*Math.PI*.66),lift*t+len*.56*Math.sin(t*Math.PI/2)]
    :shape==='lily'?[len*Math.pow(t,1.12),len*(.95*t-.65*Math.pow(t,5))]
    :[len*(t-soft*.10*t*t),lift*t*t+.025*Math.sin(Math.PI*t)+soft*len*(.46*Math.sin(Math.PI*t)-.37*Math.pow(t,4))];
   const tiny=len<.08,steps=far?1:tiny?3:mid?3:profile.petalSteps,sideCount=far||tiny?3:profile.petalSides,sides=Array.from({length:sideCount},(_,i)=>-1+2*i/(sideCount-1));
   for(let j=0;j<=steps;j++){const t=j/steps,w=Math.pow(Math.sin(Math.PI*t),.8)*width,[rad,h]=center(t);
    const row=sides.map(side=>{const twist=soft*.045*asym*side*t*t,edge=soft*len*.14*side*side*Math.sin(Math.PI*t),dx=Math.cos(angle)*rad-Math.sin(angle)*w*side,dz=Math.sin(angle)*rad+Math.cos(angle)*w*side;return[p[0]+dx,p[1]+h-.025*Math.abs(side)*Math.sin(Math.PI*t)+edge+twist+tilt*dz+(detail===2?soft*.007*Math.sin(t*17+angle*3)*side*side*Math.sin(Math.PI*t):0),p[2]+dz];});
    if(previous)for(let k=0;k<sides.length-1;k++){const shade=.85+.15*j/steps-(detail===2&&soft?Math.abs(sides[k])*.06:0),c=color.map(v=>v*shade);tri(previous[k],row[k],row[k+1],c);tri(previous[k],row[k+1],previous[k+1],c);}previous=row;
   }
   if(lod===null&&profile.petalVeins&&soft>0){let last=p;for(let n=1;n<=8;n++){const t=n/9,[rad,h]=center(t);const q=[p[0]+Math.cos(angle)*rad,p[1]+h+.0015,p[2]+Math.sin(angle)*rad];tube(last,q,.0008,color.map(v=>Math.min(1,v*1.07+.02)));last=q;}}
  }
  function bloom(p,f,bud,rotation){
   const palette=[[.91,.22,.32],[.98,.76,.20],[.37,.53,.94],[.73,.07,.22],[.99,.71,.09],[.97,.65,.80],[.97,.94,.72],[.96,.80,.16]],color=palette[f];
   if(bud){ball(p,f===4?.065:.045,f===3?.09:.065,color);for(let i=0;i<4;i++)petal([p[0],p[1]-.05,p[2]],i*Math.PI/2,.045,.021,.07,[.28,.48,.15]);return;}
   const rose=f===3,sun=f===4,lily=f===5,daff=f===6,canola=f===7,rounds=rose?(detail===0?2:3):1;
   for(let ring=0;ring<rounds;ring++){const count=rose?8-ring:sun?(detail===0?10:15):lily||daff?6:canola?4:6,len=rose?.17-ring*.043:sun?.29:lily?.23:daff?.19:canola?.064:.15,width=rose?.062:sun?.042:lily?.067:daff?.065:canola?.028:.055;for(let i=0;i<count;i++){const a=rotation+i*Math.PI*2/count+ring*.48,base=sun?[p[0]+Math.cos(a)*.09,p[1]+.012,p[2]+Math.sin(a)*.09]:[p[0],p[1]+ring*.027,p[2]];petal(base,a,(sun?.145:len)*(1+.08*Math.sin(i*3.7+rotation)),sun?.033:width,rose?.06+ring*.018:lily?.015:sun?-.008:0,color,0,rose?.25:lily?.30:sun?.22:.9,rose?"rose":lily?"lily":"soft");}}
   if(rose)ball([p[0],p[1]+.09,p[2]],.035,.04,[.57,.055,.15]);
   else if(sun){ball(p,.105,.04,[.34,.20,.09]);for(let i=0;i<(detail===0?8:28);i++){const a=i*2.4,r=.086*Math.sqrt(i/(detail===0?8:28));ball([p[0]+Math.cos(a)*r,p[1]+.038,p[2]+Math.sin(a)*r],.008,.007,[.68,.44,.16]);}}
   else if(daff){for(let i=0;i<9;i++)petal(p,rotation+i*Math.PI*2/9,.058,.024,.10,[.99,.58,.10]);}
   else {ball(p,canola?.019:.032,.025,[.92,.65,.14]);if(lily)for(let i=0;i<5;i++){const q=[p[0]+Math.cos(i*1.26)*.035,p[1]+.09,p[2]+Math.sin(i*1.26)*.035];tube(p,q,.002,[.58,.53,.22]);ball(q,.01,.008,[.55,.30,.10]);}}
  }
  function orientedBloom(p,f,bud,a,scale,tilt){
   const start=positions.length;bloom(p,f,bud,a);
   if(f===3&&!bud)tilt=.14+.16*Math.abs(Math.sin(a));
   if(f===5&&!bud)tilt=.22+.25*Math.abs(Math.sin(a*1.7));
   if(f===4&&!bud){a=.6+Math.sin(a)*.42;tilt=1.22+Math.sin(tilt*5)*.16;}
   const axis=new THREE.Vector3(-Math.sin(a),0,Math.cos(a)),q=new THREE.Quaternion().setFromAxisAngle(axis,tilt),v=new THREE.Vector3();
   for(let i=start;i<positions.length;i+=3){v.set(positions[i]-p[0],positions[i+1]-p[1],positions[i+2]-p[2]).multiplyScalar(scale).applyQuaternion(q);positions[i]=p[0]+v.x;positions[i+1]=p[1]+v.y;positions[i+2]=p[2]+v.z;flex[i/3]=Math.max(0,positions[i+1]-root);}
  }
  function curve(point,r,color){const n=far?2:5;for(let i=0;i<n;i++)tube(point(i/n),point((i+1)/n),r*(1-i/n*.375),color);}
  for(const cell of cells){const {x,y,z,id}=cell;root=y;
   if([330,331,740].includes(id)){
    // Increasing height, spread and cap count before the mature layered shelves.
    const phase=id===330?0:id===331?1:2,count=[2,2,3][phase],height=[.10,.22,.37][phase],radius=[.035,.065,.105][phase];
    for(let n=0;n<count;n++){const a=n*2.4,spread=[.045,.09,.15][phase],p=[x+.5+Math.cos(a)*spread,y+height*(1-n*.16),z+.5+Math.sin(a)*spread];
     tube([x+.5+Math.cos(a)*spread*.6,y+.015,z+.5+Math.sin(a)*spread*.6],p,[.014,.021,.027][phase],[.58,.43,.28]);
     const r=radius*(1-n*.10);ball([p[0],p[1]-.016,p[2]],r*1.03,.019,[.80,.60,.34]);
     ball(p,r,[.036,.045,.055][phase],[.65,.28,.12]);
    }continue;
   }
   if([332,333,741].includes(id)||id>=746&&id<=750){
    const phase=id===332?0:id===333?1:2,green=[.33,.51,.38],height=[.09,.20,.34][phase],p=[x+.5,y+height,z+.5];
    const leaves=[4,6,9][phase],len=[.13,.21,.30][phase];
    for(let n=0;n<leaves;n++)petal([x+.5,y+.025+(n%2)*.025,z+.5],n*Math.PI*2/leaves,len,.035+phase*.014,.045+phase*.02,green);
    tube([x+.5,y+.02,z+.5],p,[.013,.018,.024][phase],green);
    if(phase===1){for(let n=0;n<3;n++)petal([x+.5,y+.12,z+.5],n*2.1,.10,.035,.075,green);ball(p,.035,.055,[.54,.68,.53]);}
    if(phase===2){
     for(let n=0;n<4;n++)petal([x+.5,y+.20,z+.5],n*Math.PI/2+.4,.17,.047,.075,green);
     ball(p,.082,.13,[.79,.87,.85]);
     for(let n=0;n<7;n++){const a=n*Math.PI*2/7;petal([p[0],p[1]-.10,p[2]],a,.075,.029,.14,[.87,.94,.92],0,.1,'rose');}
    }
    continue;
   }
   if(id>=763&&id<=765){const phase=id-763,h=[.22,.55,1.25][phase],r=[.045,.023,.035][phase],green=[.38,.53,.12],base=[x+.5,y,z+.5];
    tube(base,[x+.5,y+h,z+.5],r,green);ball([x+.5,y+h,z+.5],r,.025,green);
    const nodes=[1,2,4][phase];for(let n=1;n<=nodes;n++){const yy=y+h*n/(nodes+1);tube([x+.5,yy,z+.5],[x+.5,yy+.018,z+.5],r*1.2,[.51,.61,.22]);
     if(phase>0&&(phase===2||n===nodes)){const a=n*2.4,reach=phase===2?.19:.09,tip=[x+.5+Math.cos(a)*reach,yy+.07,z+.5+Math.sin(a)*reach];tube([x+.5,yy,z+.5],tip,.004,green);for(let k=0;k<(phase===2?4:2);k++)petal(tip,a+(k-1.5)*.55,phase===2?.18:.11,.018,-.055,[.35,.54,.13]);}}
    continue;
   }
   const seed=Math.sin(x*71+z*37+y)*.5+.5,mature=flowers.includes(id),isCluster=mature||singles.includes(id),phase=id===99?0:id===760?1:buds.includes(id)?2:3,
    f=Math.max(0,buds.includes(id)?buds.indexOf(id):singles.includes(id)?singles.indexOf(id):flowers.indexOf(id)),count=isCluster?(mature?(lod!==null?Core.RENDER_PROFILES[quality].flowerLODStalks:f===4?Math.min(5,profile.flowerStalks):profile.flowerStalks):(detail===0?3:f===4?3:5)):1;
   for(let stalk=0;stalk<count;stalk++){
    const a=seed*6+stalk*2.399,r=isCluster?(stalk===0?.08:(mature?.36:.31)+.035*(stalk%3)):0,
     variation=isCluster?(stalk===0?1.12:.72+(stalk%3)*.13+seed*.06):1,
     h=[.16,.38,f===4?.8:.52,f===4?1.15:f===7?.85:.69][phase]*variation*(isCluster?(mature?1.58:1.42):1),
     base=[x+.5+Math.cos(a)*r*.22,y+.02,z+.5+Math.sin(a)*r*.22],green=[.24+stalk*.008,.43+stalk*.01,.13];
    const point=t=>[base[0]+Math.cos(a)*r*.78*t*t+.025*Math.sin(seed*8)*t,base[1]+h*t,base[2]+Math.sin(a)*r*.78*t*t+.025*Math.cos(seed*7)*t],tip=point(1);
    curve(point,phase<2?.009:f===4?.019:.013,green);
    const leafCount=mature?(far?4:mid?5:profile.flowerLeaves):phase===0?3:4;
    for(let i=0;i<leafCount;i++){
     // Spread foliage up the whole stem; stagger nodes so bushes have no leafy skirt.
     const t=mature?.22+.68*i/(leafCount-1)+.018*Math.sin(stalk*2.1+i*1.7):phase===0?.1:.12+i*.16,
      angle=a+i*2.4,leafScale=mature?(t<.38?.66:t>.82?.76:1):1,
      len=(phase===0?.115:f===4?.24:mature?.22:.17)*leafScale,
      width=(phase===0?.031:f===4?.08:mature?.065:.05)*leafScale;
     petal(point(t),angle,len,width,mature?.075:.055,green);
     // Compound leaves belong to middle and upper nodes, away from the crowded base.
     if(!far&&!mid&&mature&&detail>0&&i%2===1&&t>.4&&t<.88){const start=point(t),end=[start[0]+Math.cos(angle)*.12,start[1]+.065,start[2]+Math.sin(angle)*.12];tube(start,end,.0035,green);
      for(const side of [-1,1])petal(end,angle+side*.85,.14*leafScale,.044*leafScale,.045,green.map((v,k)=>v*(k===1?1.08:.92)));
     }
    }
    if(phase>=2){
     const scale=isCluster?(stalk===0?.95:.73+(stalk%3)*.065):1,tilt=isCluster?.28+(stalk%4)*.21+seed*.12:.20;
     if(f===7){for(let i=0;i<(far?3:detail===0?3:5);i++){const angle=i*2.4+a,q=[tip[0]+Math.cos(angle)*.13,tip[1]-.16+i*(far?.09:.045),tip[2]+Math.sin(angle)*.13];tube(point(.78),q,.004,green);orientedBloom(q,f,phase===2,angle,scale,tilt);}}
     else orientedBloom(tip,f,phase===2,a,scale,tilt);
     // Side stems fork at different nodes, reaching the gaps between main blooms.
     if(!far&&!mid&&isCluster&&(mature?(detail>0||stalk%2===0):(detail>0&&stalk%2===0))){const start=point(.50+(stalk%3)*.07),angle=a+.95,reach=f===4?.25:.22,
       end=[tip[0]+Math.cos(angle)*reach,base[1]+h*(.68+(stalk%3)*.075),tip[2]+Math.sin(angle)*reach],
       branch=t=>[start[0]+(end[0]-start[0])*t,start[1]+(end[1]-start[1])*t+.06*Math.sin(t*Math.PI),start[2]+(end[2]-start[2])*t];
      curve(branch,.0065,green);
      if(mature){for(let j=0;j<3;j++){const t=.25+j*.27,size=1-j*.13;petal(branch(t),angle+(j%2? -1.2:1.2),.18*size,.052*size,.06,green);}}
      else petal(branch(.40),angle+1.2,.12,.037,.035,green);
      orientedBloom(end,f,false,angle+.5,scale*(f===7?1:.67),.65+(stalk%3)*.17);
     }
    }
   }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('flowerFlex',new THREE.Float32BufferAttribute(flex,1));g.computeVertexNormals();return g;
 }
 function chunk(world,cx,cz,lighting){
  const data=world.chunk(cx,cz),cells=[],group=new THREE.Group();
  for(const id of ids)for(let i=data.indexOf(id);i>=0;i=data.indexOf(id,i+1))cells.push({x:i&15,y:i>>8,z:i>>4&15,id,lod:2});
  if(!cells.length)return null;
  const batches=new Map(),matrix=new THREE.Matrix4(),color=new THREE.Color();
  for(const cell of cells){cell.variant=(cell.x*7+cell.z*11)%2;cell.shade=lighting?lighting.shade(cx*16+cell.x,cell.y+1,cz*16+cell.z):1;}
  for(const id of new Set(cells.map(c=>c.id)))for(let variant=0;variant<2;variant++)for(let lod=0;lod<3;lod++){
   const capacity=cells.filter(c=>c.id===id&&c.variant===variant).length;if(!capacity)continue;
   const key=[quality,id,variant,lod].join(','),q=lod===0?quality:lod===1?Math.min(1,quality):0;
   let g=templates.get(key);if(!g){g=geometry([{x:variant,y:0,z:0,id}],q,lod);g.translate(-variant,0,0);templates.set(key,g);}
   const m=new THREE.InstancedMesh(g,material(true),capacity);m.userData.sharedFlower=true;m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.instanceColor.setUsage(THREE.DynamicDrawUsage);m.count=0;m.frustumCulled=false;group.add(m);batches.set([id,variant,lod].join(','),m);
  }
  let lastView=null;
  function refresh(view){
   if(lastView&&Math.hypot(view.x-lastView.x,view.y-lastView.y,view.z-lastView.z)<.5)return;lastView={x:view.x,y:view.y,z:view.z};
   for(const m of batches.values())m.count=0;
   for(const c of cells){const d=Math.hypot(cx*16+c.x+.5-view.x,c.y-view.y,cz*16+c.z+.5-view.z);
    // Hysteresis avoids switching back and forth at a boundary.
    c.lod=d<(Core.RENDER_PROFILES[quality].flowerNear+(c.lod===0?8:0))?0:d<(Core.RENDER_PROFILES[quality].flowerMid+(c.lod===2?0:10))?1:2;
    const m=batches.get([c.id,c.variant,c.lod].join(',')),i=m.count++;
    matrix.makeTranslation(c.x,c.y,c.z);m.setMatrixAt(i,matrix);color.setScalar(.25+.75*c.shade);m.setColorAt(i,color);
   }
   for(const m of batches.values()){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
  }
  group.userData.refreshFlowers=refresh;group.userData.disposeFlowers=()=>{active.delete(group);for(const m of group.children)m.dispose?.();};active.add(group);
  refresh({x:cx*16+8,y:0,z:cz*16+8});return group;
 }
 window.FlowerModel={ids,chunk,setQuality(level){const changed=quality!==level;quality=level;qualityUniform.value=level;if(worldMat){worldMat.shininess=level===2?22:9;worldMat.specular.setHex(level===2?0x34251e:0x201b13);}return changed;},update(dt,view){clock.value+=Math.min(.1,dt);if(view&&active.size){const groups=[...active];groups[(lodCursor++)%groups.length].userData.refreshFlowers(view);}},item(id){return new THREE.Mesh(geometry([{x:-.5,y:0,z:-.5,id}],1),material(false));}};
})();
