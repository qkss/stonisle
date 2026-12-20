// Faceted anatomical rigs. Shared immutable geometry, independently posed joints.
(function(root){
 const host=root;
 const cache=new Map(), TAU=Math.PI*2;
 const designs={
  sabertooth:{color:'#b5813d',belly:'#ddc39b',pattern:'spots',body:[.67,.55,1.18],cy:1.22,head:[0,1.65,1.17],skull:[.4,.36,.43],muzzle:.38,hip:.88,leg:.86,tail:1.05},
  greatBear:{color:'#65452f',belly:'#9d7955',body:[.95,.8,1.25],cy:1.42,head:[0,1.75,1.35],skull:[.5,.46,.5],muzzle:.42,hip:.96,leg:.85,tail:.3},
  triceratops:{color:'#697650',belly:'#a2a17c',body:[1,.76,1.45],cy:1.38,head:[0,1.25,1.6],skull:[.59,.47,.68],muzzle:.45,hip:1.05,leg:.88,tail:2},
  raptor:{color:'#637c42',belly:'#d0bb8b',pattern:'stripes',body:[.42,.48,.85],cy:1.53,head:[0,2.12,.95],skull:[.25,.25,.43],muzzle:.36,hip:.3,leg:1.25,tail:2,biped:true},
  tyrannosaur:{color:'#716b4b',belly:'#b7a27c',pattern:'stripes',body:[.82,.86,1.35],cy:2.15,head:[0,2.95,1.5],skull:[.55,.57,.76],muzzle:.45,hip:.45,leg:1.65,tail:3,biped:true},
  brontosaur:{color:'#687e88',belly:'#a5b3af',body:[1.05,.92,1.8],cy:1.8,head:[0,5.25,2.2],skull:[.3,.27,.42],muzzle:.22,hip:1.2,leg:1.12,tail:4.2},
  parasaur:{color:'#aa8045',belly:'#d8bf8b',pattern:'stripes',body:[.62,.65,1.1],cy:1.8,head:[0,2.6,1.1],skull:[.3,.3,.48],muzzle:.32,hip:.45,leg:1.35,tail:2.6,biped:true},
  python:{color:'#727145',belly:'#c4ac72',body:[.4,.4,3],cy:.4,head:[0,.4,1],skull:[.34,.21,.47],muzzle:.17,tail:0}
 };
 function build(T,key,material){
  if(key==='sabertooth')return (typeof module!=='undefined'?require('./sabertooth-model.js'):host.SabertoothModel).build(T,material);
  if(key==='greatBear')return (typeof module!=='undefined'?require('./great-bear-model.js'):host.GreatBearModel).build(T,material);
  const d=designs[key];if(!d)throw Error('Unknown ancient beast '+key);
  const root=new T.Group(),body=new T.Group();root.add(body);
  const rig={key,d,root,body,limbs:[],tail:[],clock:0,phase:0,attack:0,blend:0};
  function node(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);g.userData.parts=[];parent.add(g);return g;}
  body.userData.parts=[];
  function geo(kind,color,pattern){const ck=[kind,color,pattern].join(':');if(cache.has(ck))return cache.get(ck);
   let g=kind==='cone'?new T.ConeGeometry(1,1,7,1):kind==='bone'?new T.CylinderGeometry(.72,1,1,8,1):new T.SphereGeometry(1,12,8);
   g=g.toNonIndexed();g.computeVertexNormals();const p=g.attributes.position,c=new T.Color(color),cols=[];
   for(let i=0;i<p.count;i+=3){const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;
    let shade=.94+.08*Math.sin(i*1.73);if(pattern==='stripes'&&y>-.15&&Math.sin(z*21+x*5)>.68)shade*=.56;
    if(pattern==='spots'&&y>-.35&&Math.sin(z*22)*Math.cos(x*19+y*5)>.55)shade*=.43;
    for(let k=0;k<3;k++)cols.push(c.r*shade,c.g*shade,c.b*shade);
   }g.setAttribute('color',new T.Float32BufferAttribute(cols,3));cache.set(ck,g);return g;
  }
  function part(parent,pos,size,color=d.color,kind='sphere',pattern){const m=new T.Mesh(geo(kind,color,pattern),material);m.position.set(...pos);m.scale.set(...size);parent.userData.parts.push(m);return m;}
  function beam(parent,a,b,r1,r2,color=d.color){const mid=a.map((v,i)=>(v+b[i])/2),v=new T.Vector3(...b).sub(new T.Vector3(...a));const m=part(parent,mid,[r1,v.length(),r2],color,'bone');m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;}
  function horn(parent,points,r,color='#e2d6ac'){for(let i=0;i<points.length-1;i++){const a=points[i],b=points[i+1],v=new T.Vector3(...b).sub(new T.Vector3(...a)),m=part(parent,a.map((n,j)=>(n+b[j])/2),[r*(1-i/(points.length-1)),v.length()*1.25,r*(1-i/(points.length-1))],color,'cone');m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());}}
  function finish(g){g.traverse(n=>{const parts=n.userData.parts;if(!parts)return;const pos=[],nor=[],col=[],uv=[];
    for(const m of parts){m.updateMatrix();const ge=m.geometry.clone().applyMatrix4(m.matrix);pos.push(...ge.attributes.position.array);nor.push(...ge.attributes.normal.array);col.push(...ge.attributes.color.array);uv.push(...ge.attributes.uv.array);ge.dispose();}
    if(pos.length){const ck=key+':'+(rig.partIndex=(rig.partIndex||0)+1);let ge=cache.get(ck);if(!ge){ge=new T.BufferGeometry();for(const [name,a,n] of [['position',pos,3],['normal',nor,3],['color',col,3],['uv',uv,2]])ge.setAttribute(name,new T.Float32BufferAttribute(a,n));ge.computeBoundingSphere();cache.set(ck,ge);}const mesh=new T.Mesh(ge,material);mesh.castShadow=true;n.add(mesh);}delete n.userData.parts;
   });}
  if(key!=='python'){
   part(body,[0,d.cy,0],d.body,d.color,'sphere',d.pattern);
   part(body,[0,d.cy-d.body[1]*.4,.2],[d.body[0]*.85,d.body[1]*.6,d.body[2]*.87],d.belly);
   if(key==='greatBear'){part(body,[0,1.98,.52],[.8,.68,.78]);for(let i=0;i<12;i++){const a=i*TAU/12;part(body,[Math.cos(a)*.76,1.55+Math.sin(a)*.55,.7],[.2,.42,.27],i%2?'#593c2b':'#775039');}}
   if(key==='sabertooth')part(body,[0,1.65,.55],[.6,.57,.65],d.color,'sphere',d.pattern);
   // Curved neck built from overlapping tapered segments, with no detached cuboids.
   const neck=key==='brontosaur'?[[0,2.05,1.15],[0,3.05,1.5],[0,4.25,1.65],d.head]:[[0,d.cy,.65],d.head];
   for(let i=0;i<neck.length-1;i++){const r=key==='brontosaur'?.43-i*.07:d.skull[0]*.86;beam(body,neck[i],neck[i+1],r,r);part(body,neck[i],[r,r,r]);}
  }
  const head=node(body,...d.head);rig.head=head;
  const [sx,sy,sz]=d.skull;
  part(head,[0,0,0],[sx,sy,sz]);
  part(head,[0,-sy*.22,sz*.78],[sx*.85,sy*.55,d.muzzle],key==='greatBear'?d.belly:d.color);
  const jaw=node(head,0,-sy*.38,sz*.1);rig.jaw=jaw;
  part(jaw,[0,-sy*.18,sz*.57],[sx*.8,sy*.28,sz*.9],d.belly);
  part(jaw,[0,0,sz*.68],[sx*.68,.025,sz*.65],'#743d3a');
  for(const side of [-1,1]){
   part(head,[side*sx*.9,sy*.23,sz*.4],[.053,.047,.045],'#221d17');
   part(head,[side*(sx*.95+.018),sy*.24,sz*.43],[.027,.029,.03],'#e4b94f');
   part(head,[side*(sx*.97+.022),sy*.24,sz*.46],[.014,.022,.017],'#131811');
   part(head,[side*sx*.75,sy*.51,sz*.33],[.15,.08,.18],d.color);
   if(['sabertooth','greatBear'].includes(key))part(head,[side*sx*.75,sy*.92,-sz*.2],[.105,.13,.085],d.color);
   if(['sabertooth','greatBear','python'].includes(key))part(head,[side*.07,-sy*.04,sz+d.muzzle*.58],[.045,.035,.035],'#211e19');
   if(['tyrannosaur','raptor','sabertooth','python'].includes(key))for(let i=0;i<6;i++){
    const z=sz*.18+i*sz*.16,x=side*sx*(.73-i*.025),len=key==='tyrannosaur'?.11:.055;
    horn(head,[[x,-sy*.3,z],[x,-sy*.3-len,z+.015]],.027);
    horn(jaw,[[x,-sy*.08,z],[x,sy*.03,z+.01]],.018);
   }
   if(key==='sabertooth')horn(head,[[side*.27,-.1,.61],[side*.28,-.4,.67],[side*.23,-.7,.72]],.085);
  }
  if(key==='triceratops'){
   part(head,[0,.3,-.4],[.94,.9,.17],'#747b50');
   for(let i=0;i<11;i++){const a=i*Math.PI/10;part(head,[Math.cos(a)*.85,.3+Math.sin(a)*.83,-.4],[.14,.18,.11],i%2?'#a18557':'#5b6748');}
   for(const s of [-1,1])horn(head,[[s*.4,.45,.1],[s*.43,.62,.7],[s*.48,.68,1.35]],.15);
   horn(head,[[0,.12,.9],[0,.46,1.08],[0,.59,1.1]],.12);
   part(head,[0,-.16,1.03],[.25,.22,.22],'#b0a27b');
  }
  if(key==='parasaur')horn(head,[[0,.23,-.1],[0,.66,-.45],[0,.74,-1.05],[0,.49,-1.48]],.18,'#9c5035');
  if(key==='raptor'){for(let i=0;i<9;i++)horn(body,[[0,1.85-i*.035,.6-i*.2],[0,2.16-i*.05,.38-i*.2]],.11,'#4b633c');}
  if(d.biped){for(const s of [-1,1]){const arm=node(body,s*(d.body[0]+.03),d.cy+.08,.66);rig.limbs.push({arm,side:s});beam(arm,[0,0,0],[s*.12,-.36,.12],.085,.085);beam(arm,[s*.12,-.36,.12],[s*.08,-.42,.42],.06,.06);for(let i=0;i<(key==='tyrannosaur'?2:3);i++)horn(arm,[[s*.08+(i-1)*.07,-.42,.4],[s*.08+(i-1)*.07,-.52,.56]],.027,'#322d23');}}
  // Articulated legs use a two-link sagittal IK solve so stance feet stay at ground level.
  if(key!=='python')for(let i=0;i<(d.biped?2:4);i++){
   const side=i%2?1:-1,front=i<2,hip=[side*d.body[0]*.65,d.biped?d.leg:d.cy+.08,d.biped?-.18:(front?d.hip*.78:-d.hip*.78)];
   const upper=node(root),lower=node(root),foot=node(root),r=d.biped?d.body[0]*.43:d.body[0]*.36;
   part(upper,[0,.5,0],[r,1,r*1.15],d.color,'bone');part(upper,[0,0,0],[r*.85,.16,r*.85]);part(lower,[0,.5,0],[r*.62,1,r*.69],d.color,'bone');part(lower,[0,0,0],[r*.7,.13,r*.7]);
   part(body,hip,[r*1.2,d.biped?.44:.4,r*1.45],d.color,'sphere',d.pattern);
   part(foot,[0,.10,.12],[r*1.06,.1,r*1.5],d.color);
   for(let k=0;k<3;k++)horn(foot,[[(k-1)*r*.6,.08,r*1.25],[(k-1)*r*.6,.035,r*1.8]],.035,'#c4b58f');
   if(key==='raptor')horn(foot,[[side*.1,.14,.17],[side*.1,.34,.3],[side*.1,.2,.45]],.055,'#292c23');
   rig.limbs.push({upper,lower,foot,hip,index:i,L:hip[1]*.57,r});
  }
  if(key!=='python'&&d.tail){let parent=body;
   const count=key==='sabertooth'?4:7,step=d.tail/count;
   for(let i=0;i<count;i++){const g=node(parent,0,i===0?d.cy:0,i===0?-d.body[2]*.65:-step);const r=(key==='greatBear'?.16:d.body[0]*.48)*(1-i/count)+.015;beam(g,[0,0,0],[0,-.025,-step],r,r);part(g,[0,0,0],[r,r,r]);rig.tail.push(g);parent=g;}
  }
  if(key==='python'){
   const rings=49,sides=10,pos=[],idx=[],col=[],uv=[];const c=new T.Color(d.color),b=new T.Color(d.belly);
   for(let j=0;j<rings;j++)for(let k=0;k<sides;k++){pos.push(0,0,0);const tone=k>sides/2?b:c,shade=(j%5<2&&k%4<2)?.48:1;col.push(tone.r*shade,tone.g*shade,tone.b*shade);uv.push(k/sides,j/8);if(j<rings-1){const a=j*sides+k,n=j*sides+(k+1)%sides;idx.push(a,n,a+sides,n,n+sides,a+sides);}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);const mesh=new T.Mesh(g,material);body.add(mesh);mesh.frustumCulled=false;rig.snake={g,rings,sides};
  }
  finish(root);root.userData.ancientRig=rig;animate(rig,0,0,0);return root;
 }
 function animate(rig,dt,speed,trigger=0){
  if(rig.custom)return rig.animate(rig,dt,speed,trigger);
  const {d,key,body,head,jaw}=rig;rig.clock+=dt;
  const walking=Math.abs(speed)>.03,target=walking?1:0;rig.blend+=(target-rig.blend)*Math.min(1,dt*8);
  rig.phase+=Math.abs(speed)*dt/(d.biped?1.5:1.1);const p=rig.phase*TAU,walk=rig.blend;
  if(trigger&&!rig.lastTrigger&&rig.attack<=0)rig.attack=1;rig.lastTrigger=!!trigger;
  const u=rig.attack>0?1-rig.attack:0,a=rig.attack>0?Math.sin(Math.PI*u):0;
  rig.attack=Math.max(0,rig.attack-dt/(key==='greatBear'?1.15:key==='brontosaur'?1.3:.75));
  body.rotation.set(0,0,Math.sin(p)*walk*.018);body.position.y=0;
  head.rotation.set(Math.sin(rig.clock*1.7)*.025,Math.sin(rig.clock*.7)*.035,0);jaw.rotation.x=a*.7;
  if(key==='sabertooth'){body.rotation.x=-a*.13;body.position.y=a*.2;head.rotation.x=a*.22;}
  if(key==='greatBear'){body.rotation.x=-a*.6;body.position.y=a*.3;head.rotation.x=a*.35;}
  if(key==='raptor'){body.position.y=a*.48;body.rotation.x=-a*.15;}
  if(key==='tyrannosaur'){head.rotation.x=a*.22;head.position.z=d.head[2]+a*.25;}
  if(key==='triceratops')head.rotation.x=a*.42;
  if(key==='parasaur'){head.rotation.x=-a*.23;jaw.rotation.x=a*.35;}
  rig.tail.forEach((g,i)=>{g.rotation.y=Math.sin(p*.5-i*.45)*.07*walk+(key==='brontosaur'?Math.sin(u*TAU)*a*.22:0);g.rotation.x=.025+Math.sin(rig.clock*.8-i*.3)*.012;});
  body.updateMatrix();
  for(const leg of rig.limbs){
   if(leg.arm){leg.arm.rotation.x=-a*.5+Math.sin(p)*walk*.12;continue;}
   const {index:i,L,upper,lower,foot}=leg,hip=body.position.clone().set(...leg.hip).applyMatrix4(body.matrix).toArray(),phase=p+(d.biped?i*Math.PI:([0,Math.PI,Math.PI,0][i])),s=Math.sin(phase),lift=Math.max(0,Math.cos(phase))*.18*walk;
   const stride=(d.biped?.28:.22)*walk,footY=.1+lift+(key==='greatBear'&&i<2?a*1.4:0),footZ=leg.hip[2]+s*stride-(key==='greatBear'&&i<2?-a*.5:0);
   const dy=footY-hip[1],dz=footZ-hip[2],dist=Math.min(L*1.999,Math.hypot(dy,dz)),midY=hip[1]+dy*.5,midZ=hip[2]+dz*.5,bend=Math.sqrt(Math.max(0,L*L-dist*dist*.25)),sign=d.biped?-1:i<2?-1:1;
   const knee=[hip[0],midY+dz/(dist||1)*bend*sign,midZ-dy/(dist||1)*bend*sign],ankle=[hip[0],footY,footZ];
   const pose=(g,A,B)=>{g.position.set(...A);const v=g.position.clone().set(B[0]-A[0],B[1]-A[1],B[2]-A[2]);g.scale.y=v.length();g.quaternion.setFromUnitVectors(v.clone().set(0,1,0),v.normalize());};
   pose(upper,hip,knee);pose(lower,knee,ankle);foot.position.set(hip[0],footY-.1,footZ);foot.rotation.x=-lift*.4;
  }
  if(rig.snake){const {g,rings,sides}=rig.snake,P=g.attributes.position;
   for(let j=0;j<rings;j++){const t=j/(rings-1),r=.38*(1-Math.pow(t,2))+.015,cx=Math.sin(t*TAU*1.6-p*.35)*(.15+Math.sin(t*Math.PI)*.5)*walk,cy=r+.015+(1-t)*(1-t)*a*.9,cz=1-t*7;
    for(let k=0;k<sides;k++){const ang=k*TAU/sides;P.setXYZ(j*sides+k,cx+Math.cos(ang)*r,cy+Math.sin(ang)*r,cz);}
   }P.needsUpdate=true;g.computeVertexNormals();head.position.set(Math.sin(-p*.35)*.15*walk,.4+a*.9,1.1+a*.25);head.rotation.x=-a*.28;body.rotation.z=0;
  }
 }
 function dispose(root){const r=root?.userData?.ancientRig;r?.snake?.g.dispose();if(r?.custom){if(r.dispose)r.dispose(r);else (typeof module!=='undefined'?require('./sabertooth-model.js'):host.SabertoothModel).dispose(r);}}
 const enabled=(high,pack)=>!!high&&pack==='natural';
 const api={enabled,designs,build,animate,dispose};if(typeof module!=='undefined')module.exports=api;else root.AncientBeastModels=api;
})(this);
