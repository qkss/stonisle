// Batched solid stems/grains and curved leaf ribbons, with root-anchored wind.
(()=>{
 const stages=CerealCrops.list.map(d=>[d.young,d.growing,d.bud,d.id]),ids=stages.flat(),clock={value:0};let mat,itemMat;let quality=1,lodCursor=0;const templates=new Map(),active=new Set();
 const rand=n=>{const x=Math.sin(n*91.17)*43758.5453;return x-Math.floor(x);};
 function material(world=true){if(world?mat:itemMat)return world?mat:itemMat;const m=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,shininess:9,specular:0x17180c});if(world)WorldLighting.object(m);
 const old=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=(s,r)=>{old.call(m,s,r);s.uniforms.wheatTime=clock;s.vertexShader='uniform float wheatTime; attribute float wheatFlex;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec4 plantP=vec4(position,1.0);
 #ifdef USE_INSTANCING
 plantP=instanceMatrix*plantP;
 #endif
 vec3 wp=(modelMatrix*plantP).xyz;float gust=.65+.35*sin(wheatTime*.48-wp.x*.13-wp.z*.10);float sway=sin(wheatTime*1.7-wp.x*.7-wp.z*.45)*.028*gust*wheatFlex*wheatFlex;
 transformed.x+=sway;transformed.z+=sway*.58;`);};m.customProgramCacheKey=()=>key+'-wheat-wind';if(world)mat=m;else itemMat=m;return m;}
 function geometry(cells,detail=quality,lod=0){const sides=lod===2?3:5,grainSides=lod===2?3:lod===1?4:6,leafSteps=lod===2?2:4;const pos=[],col=[],flex=[];const triangle=(a,b,c,color,root)=>{for(const p of [a,b,c]){pos.push(...p);col.push(...color);flex.push(Math.max(0,p[1]-root));}};
 const tube=(a,b,r,color,root)=>{const ring=(p)=>Array.from({length:sides},(_,i)=>[p[0]+Math.cos(i*6.283/sides)*r,p[1],p[2]+Math.sin(i*6.283/sides)*r]);const A=ring(a),B=ring(b);for(let i=0;i<sides;i++){let j=(i+1)%sides;triangle(A[i],B[i],B[j],color,root);triangle(A[i],B[j],A[j],color,root);}};
 const grainMesh=(p,r,h,color,root)=>{const ring=Array.from({length:grainSides},(_,i)=>[p[0]+Math.cos(i*2*Math.PI/grainSides)*r,p[1],p[2]+Math.sin(i*2*Math.PI/grainSides)*r]),top=[p[0],p[1]+h,p[2]],bottom=[p[0],p[1]-h,p[2]];for(let i=0;i<grainSides;i++){triangle(ring[i],top,ring[(i+1)%grainSides],color,root);triangle(ring[(i+1)%grainSides],bottom,ring[i],color,root);}};
 for(const {x,y,z,id}of cells){const family=stages.findIndex(a=>a.includes(id)),phase=stages[family].indexOf(id),seed=x*37+y*71+z*113,n=family===2?2:family===3?3:phase===0?4:6+Math.floor(rand(seed)*4),gold=phase===3,stem=gold?(family===2?[.41,.48,.19]:[.59,.47,.22]):[.29,.43,.14];
 for(let j=0;j<n;j++){const k=seed+j*7,angle=j*2.399+rand(seed),radius=.08+rand(k+1)*.25,bx=x+.5+Math.cos(angle)*radius,bz=z+.5+Math.sin(angle)*radius,h=(family===2?[.20,.57,.85,1.02]:family===3?[.19,.5,.76,.88]:[.18,.46,.66,.76])[phase]*(.8+rand(k+2)*.28),lean=(rand(k+3)-.5)*.1,root=y+.01;const point=t=>[bx+lean*t*t,root+h*t,bz+Math.sin(angle)*.035*t*t];
 for(let s=0;s<3;s++)tube(point(s/3),point((s+1)/3),family===2?.018:family===3?.011:phase===0?.007:.008,stem,root);
 for(let leaf=0;leaf<(phase===0?2:family===2?5:3);leaf++){const base=point(.18+leaf*(family===2?.14:.19)),a=angle+leaf*2.6,len=(phase===0?.1:family===2?.34:family===1?.23:.19)*( .8+rand(k+leaf)*.4),w=phase===0?.012:family===2?.055:.017;let last=null;for(let t=0;t<=leafSteps;t++){const f=t/leafSteps,px=base[0]+Math.cos(a)*len*f,pz=base[2]+Math.sin(a)*len*f,py=base[1]+(Math.sin(f*2.8)*.65-f*f*(family===2?.23:.08))*len,width=Math.sin(Math.PI*f)*w+.001,A=[px-Math.sin(a)*width,py,pz+Math.cos(a)*width],B=[px+Math.sin(a)*width,py,pz-Math.cos(a)*width];if(last){triangle(last[0],A,B,stem,root);triangle(last[0],B,last[1],stem,root);}last=[A,B];}}
 if(phase<2)continue;
 const tip=point(1),grain=gold?[.83,.65,.28]:[.57,.64,.25];
 if(family===1){ // Rice: branching panicles arch outwards, kernels hang below them.
  for(let branch=0;branch<3;branch++){const a=angle+branch*1.9,reach=.11+rand(k+branch)*.06;let last=tip;for(let t=1;t<=7;t++){const f=t/7,p=[tip[0]+Math.cos(a)*reach*f,tip[1]+.09*Math.sin(f*Math.PI)-(gold?.11:.035)*f,tip[2]+Math.sin(a)*reach*f];tube(last,p,.0024,stem,root);for(const side of [-1,1]){const q=[p[0]+Math.sin(a)*side*.012,p[1]-.015,p[2]+Math.cos(a)*side*.012];grainMesh(q,.008,.017,gold?[.83,.73,.43]:[.53,.65,.28],root);}last=p;}}
  continue;
 }
 if(family===2){ // Corn: separate leaf-wrapped cob and a branched tassel.
  const cob=point(.65);cob[0]+=.045;for(let row=0;row<8;row++)for(let side=0;side<7;side++){const a=side*Math.PI*2/7,r=.035*Math.sin((row+1)/9*Math.PI);grainMesh([cob[0]+Math.cos(a)*r,cob[1]+row*.023,cob[2]+Math.sin(a)*r],.010,.013,gold?[.93,.72,.24]:[.60,.70,.33],root);}
  for(const side of [-1,1]){const A=[cob[0]-.045,cob[1]-.025,cob[2]+side*.025],B=[cob[0]+.045,cob[1]-.025,cob[2]+side*.025],C=[cob[0]+side*.04,cob[1]+.18,cob[2]+side*.045];triangle(A,B,C,[.40,.56,.20],root);}
  for(let b=0;b<5;b++){const a=angle+b*1.25,end=[tip[0]+Math.cos(a)*.065,tip[1]+.13-(b%2)*.025,tip[2]+Math.sin(a)*.065];tube(tip,end,.003,grain,root);for(let t=1;t<5;t++)grainMesh(tip.map((v,i)=>v+(end[i]-v)*t/5),.006,.01,grain,root);}
  continue;
 }
 if(family===3){ // Sorghum: densely packed, upright tapered panicle.
  for(let row=0;row<9;row++){const r=.045*Math.sin((row+1)/10*Math.PI);for(let b=0;b<7;b++){const a=b*6.283/7+row*.8;grainMesh([tip[0]+Math.cos(a)*r,tip[1]+row*.021,tip[2]+Math.sin(a)*r],.013,.014,gold?[.55+rand(k+b)*.13,.22+rand(k+row)*.08,.12]:[.51,.61,.22],root);}}
  continue;
 }
 for(let row=0;row<6;row++)for(const side of [-1,1]){const xx=tip[0]+Math.cos(angle)*side*.018,zz=tip[2]+Math.sin(angle)*side*.018,yy=tip[1]+row*.022,r=.014;const ring=[[xx+r,yy,zz],[xx,yy,zz+r],[xx-r,yy,zz],[xx,yy,zz-r]],top=[xx+Math.cos(angle)*side*.009,yy+.025,zz+Math.sin(angle)*side*.009],bottom=[xx,yy-.009,zz];for(let q=0;q<4;q++){triangle(ring[q],top,ring[(q+1)%4],grain,root);triangle(ring[(q+1)%4],bottom,ring[q],grain,root);}tube(top,[top[0]+Math.cos(angle)*side*.014,top[1]+.035,top[2]+Math.sin(angle)*side*.014],.0014,grain,root);}
 }}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('wheatFlex',new THREE.Float32BufferAttribute(flex,1));g.computeVertexNormals();return g;}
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
 window.WheatModel={ids,chunk,setQuality(level){quality=level;},update(dt,view){clock.value+=Math.min(dt,.1);if(view&&active.size){const groups=[...active];groups[(lodCursor++)%groups.length].userData.refreshFlowers(view);}},item(id){return new THREE.Mesh(geometry([{x:-.5,y:0,z:-.5,id}]),material(false));}};
})();
