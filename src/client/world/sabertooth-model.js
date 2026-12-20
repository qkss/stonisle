// Faceted low-poly sabertooth traced from the concept sheet, skinned as one mesh.
(function(root){
 'use strict';
 const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
 let shared;
 function build(T,material){
  const group=new T.Group(),bones=[],bone=(name,parent,pos)=>{const b=new T.Bone();b.name=name;b.position.set(...pos);(parent||group).add(b);bones.push(b);return b;};
  const body=bone('spine',null,[0,0,0]),head=bone('skull',body,[0,1.72,1.28]),jaw=bone('mandible',head,[0,-.207,.128]);
  const mount=new T.Group();mount.name='saddle-anchor';mount.position.set(0,1.9,-.25);body.add(mount);
  const rig={key:'sabertooth',d:{biped:false},root:group,body,head,jaw,mount,limbs:[],tail:[],clock:0,phase:0,attack:0,blend:0,ride:0,custom:true};
  for(let i=0;i<4;i++){
   const s=i%2?1:-1,front=i<2,hip=[s*(front?.48:.43),front?1.62:1.39,front?.72:-.98];
   const upper=bone('limb-'+i,null,hip),lower=bone('shin-'+i,null,[0,0,0]),foot=bone('paw-'+i,null,[0,0,0]);
   rig.limbs.push({upper,lower,foot,hip,index:i,L:front?.77:.74,front});
  }
  for(let i=0;i<3;i++)rig.tail.push(bone('tail-'+i,i?rig.tail[i-1]:body,[0,i?-.025:1.42,i?-.23:-1.26]));
  rig.animate=animate;animate(rig,0,0,0);group.updateMatrixWorld(true);
  if(!shared)shared=geometry(T,bones,rig);
  material.skinning=true;
  const mesh=new T.SkinnedMesh(shared,material);mesh.name='sabertooth-sculpt';mesh.add(bones[0]);
  // Root-level leg bones remain siblings: IK can plant feet without inheriting spine bob.
  group.add(mesh);mesh.bind(new T.Skeleton(bones));mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;
  rig.mesh=mesh;rig.setReviewClay=on=>{if(on&&!rig.clayMaterial)rig.clayMaterial=new T.MeshLambertMaterial({color:0x8c9397,skinning:true});mesh.material=on?rig.clayMaterial:material;rig.reviewClay=!!on;return rig.reviewClay;};group.userData.ancientRig=rig;group.userData.modelVersion='sabertooth-facet-v2';return group;
 }
 // Every number below is traced from the SABERTOOTH row of
 // design/concepts/dark-forest-creatures-reference-v1.png (see .claude/skills/beast-modeling/SKILL.md).
 function geometry(T,bones,rig){
  const L=(typeof module!=='undefined'?require('./beast-loft.js'):root.BeastLoft).builder(T,bones),B=rig.body,H=rig.head,J=rig.jaw;
  const FUR='#b8722e',FUR_DARK='#9c5f27',CREAM='#dcc79c',CREAM_DARK='#c9aa7a',SPOT='#553620',SPOT_CORE='#bf7730',FANG='#efe3c2',CLAW='#2e2721',NOSE='#6f3a30',EYE='#e8ae2a',TIP='#674224',MOUTH='#6e2f30';
  const only=b=>()=>[[b,1]],lerp=(a,b,t)=>a+(b-a)*t;
  // Torso, SIDE view: [z, back line, belly line, half width (FRONT view)]. Rump to base of neck.
  const torso=[[-1.30,1.36,1.08,.14],[-1.15,1.47,.84,.40],[-.90,1.64,.74,.54],[-.60,1.71,.80,.53],[-.30,1.75,.93,.46],[0,1.82,.86,.50],[.30,1.92,.80,.60],[.55,2.04,.78,.65],[.78,2.10,.84,.65],[1.00,2.08,1.00,.56],[1.18,2.04,1.22,.42]];
  const backAt=z=>{let j=0;while(j<torso.length-2&&z>torso[j+1][0])j++;return lerp(torso[j][1],torso[j+1][1],clamp((z-torso[j][0])/(torso[j+1][0]-torso[j][0])));};
  const FURS=[FUR,'#c17a32','#a86529','#b36e2c'],rnd=(a,b)=>{const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s);},tone=(j,k)=>FURS[Math.floor(rnd(j,k)*4)];
  // k runs anticlockwise from the +x flank: 3 is the spine, 9 the belly midline.
  const body=L.loft(torso.map(s=>L.ringZ(s,12,only(B),.92)),(mid,j,k)=>k===8||k===9?CREAM:k===7||k===10?(j>=8?CREAM:CREAM_DARK):k===2||k===3?FUR_DARK:tone(j,k));
  // Short coat: no fur plates on the body (they blur the outline); only the cream chest ruff hangs free.
  L.plates(body,(c,j)=>j>=8?[0,-1,-.3]:[0,-.2-.9*Math.min(1,Math.abs(c[0])/.6),-1],(j,k)=>j>=8&&k>=7&&k<=10?{hex:k===8||k===9?CREAM:CREAM_DARK,length:.9,width:.6}:null,{count:2,lift:.03});
  // Rosettes: dark angular ring with an orange core, on the back and flanks only.
  for(let j=1;j<9;j++)for(const k of [0,1,2,3,4,5]){const h=Math.sin(j*12.9898+k*78.233)*43758.5453,r=h-Math.floor(h);if(r<.18)continue;L.decal(body,j,k,.085+.035*r,SPOT,{core:SPOT_CORE,at:[.3+.4*r,.25+.5*((r*7)%1)],lift:.03});}
  // Ridge of fur from the nape to the withers.
  for(let i=0;i<6;i++){const z=1.22-i*.17,y=backAt(z)-.03;L.spike([[-.08,y,z+.10],[.08,y,z+.10],[0,y,z-.10]],[0,y+.10+.03*(i%2),z-.17],i%2?FUR_DARK:SPOT,only(B));}
  // Skull and muzzle. The first ring sits inside the neck and blends body -> head.
  const headSkin=p=>{const t=smooth((p[2]-1.16)/.18);return t>=1?[[H,1]]:[[B,1-t],[H,t]];};
  // The profile slopes evenly from ear to nose. Ring 3 -> 4 narrows sharply instead:
  // that step in width is the forward-facing plane that carries the eyes.
  const skull=[[1.16,2.05,1.28,.36],[1.32,2.04,1.32,.45],[1.48,2.00,1.37,.48],[1.60,1.95,1.40,.45],[1.66,1.91,1.41,.27],[1.80,1.80,1.39,.27],[1.92,1.68,1.39,.235],[1.96,1.61,1.43,.17]];
  const head=L.loft(skull.map(s=>L.ringZ(s,12,headSkin,1)),(mid,j,k)=>j===7?CREAM:j===4&&(k===8||k===9)?MOUTH:j>=5?(k===2||k===3?FUR:CREAM):j===4?(k>=1&&k<=4?FUR:CREAM):j>=1&&k>=7&&k<=10?(k===8||k===9?CREAM_DARK:CREAM):FUR);
  L.plates(head,()=>[0,-.7,-1],(j,k)=>j>1||k===2||k===3||k===8||k===9?null:k<6?null:{hex:CREAM,length:1,width:.65},{count:2,lift:.03});
  L.spike([[-.10,1.60,1.962],[.10,1.60,1.962],[0,1.51,1.962]],[0,1.57,1.99],NOSE,only(H));
  // Slanted amber eyes under a dark lid, a tear streak, and the forehead bars.
  for(const k of [1,4]){const m=k===1?1:-1,eye=[[-1.1*m,.25],[-.1*m,.75],[1.1*m,-.15],[.1*m,-.6]];
   const at=[k===1?.25:.75,.55];L.decal(head,3,k,.085,SPOT,{points:eye,at});L.decal(head,3,k,.06,EYE,{points:eye,at:[at[0],.62],lift:.016});L.decal(head,3,k,.02,CLAW,{sides:4,at:[at[0],.62],lift:.024});
   L.decal(head,3,k===1?0:5,.07,SPOT,{points:[[-.25,-1],[.25,-1],[.2,1],[-.2,1]],at:[k===1?.75:.25,.5]});
   for(const j of [1,2]){L.decal(head,j,k===1?2:3,.085,SPOT,{points:[[-.5,-1],[.5,-1],[.5,1],[-.5,1]],at:[k===1?.92:.08,.5]});L.decal(head,j,k===1?2:3,.07,SPOT,{points:[[-.35,-.9],[.35,-.6],[.35,.9],[-.35,.6]],at:[k===1?.42:.58,.5]});}
   L.decal(head,2,k,.06,CREAM,{points:[[-.3,-.9],[.3,-.9],[.2,.9],[-.2,.9]],at:[k===1?.7:.3,.6]});
  }
  for(const s of [-1,1]){
   // Ear, cheek ruff, and the two sabres.
   const ear=L.loft([[1.86,1.47,1.28,.14,s*.36],[2.01,1.44,1.30,.12,s*.42],[2.07,1.41,1.32,.06,s*.45]].map(r=>L.ringY(r,4,only(H))),(mid,j)=>j?FUR_DARK:FUR);
   for(const k of [0,1])L.decal(ear,0,k,.06,CREAM_DARK,{sides:4});
   // Cheek ruff sweeps back along the neck; pointing it down reads as extra teeth.
   L.spike([[s*.44,1.70,1.50],[s*.40,1.44,1.52],[s*.36,1.42,1.30],[s*.42,1.72,1.30]],[s*.48,1.42,1.12],CREAM,only(H));
   L.spike([[s*.40,1.50,1.46],[s*.34,1.34,1.44],[s*.30,1.34,1.26]],[s*.40,1.22,1.10],CREAM_DARK,only(H));
   L.loft([[1.50,1.82,1.66,.050,s*.165],[1.32,1.80,1.67,.044,s*.17],[1.14,1.76,1.665,.032,s*.17],[.97,1.70,1.65,.008,s*.165]].map(r=>L.ringY(r,4,only(H),1)),()=>FANG);
  }
  // Lower jaw hangs from the mandible bone. The tongue sits inside the skull until the jaw opens.
  L.loft([[1.40,1.43,1.36,.24],[1.55,1.43,1.33,.24],[1.69,1.42,1.15,.20],[1.84,1.42,1.26,.16],[1.93,1.44,1.34,.10]].map(s=>L.ringZ(s,8,only(J))),(mid,j,k)=>j<4&&(k===1||k===2)?CREAM_DARK:CREAM);
  L.loft([[1.45,1.445,1.40,.13],[1.65,1.445,1.40,.13],[1.84,1.44,1.40,.08]].map(s=>L.ringZ(s,4,only(J))),()=>MOUTH);
  // Legs, one loft each from shoulder/haunch mass to wrist/hock. [y, front z, back z, half width, x].
  for(const l of rig.limbs){
   const s=l.index%2?1:-1,knee=l.lower.position.y,ankle=l.foot.position,skin=p=>{const t=smooth((p[1]-knee+.14)/.28);return t>=1?[[l.upper,1]]:t<=0?[[l.lower,1]]:[[l.upper,t],[l.lower,1-t]];};
   const rows=l.front?[[1.86,.94,.52,.14,.36],[1.60,1.05,.40,.28,.41],[1.25,1.03,.38,.29,.40],[.95,.98,.42,.28,.39],[.60,.94,.47,.26,.39],[.32,.92,.49,.25,.39],[.16,.94,.47,.26,.39]]
    :[[1.62,-.60,-1.10,.12,.34],[1.35,-.38,-1.28,.28,.41],[1.05,-.36,-1.36,.30,.41],[.82,-.50,-1.40,.27,.41],[.60,-.72,-1.42,.24,.41],[.45,-.90,-1.44,.22,.41],[.28,-1.08,-1.46,.21,.41],[.16,-1.14,-1.48,.22,.41]];
   const inner=s>0?[3,4]:[7,0],outer=s>0?[7,0]:[3,4];
   const leg=L.loft(rows.map(r=>L.ringY([r[0],r[1],r[2],r[3],s*r[4]],8,skin)),(mid,j,k)=>j>=rows.length-2?CREAM_DARK:inner.includes(k)&&j>=2?CREAM_DARK:FUR);
   for(const j of [1,2])for(const k of outer)L.decal(leg,j,k,l.front?.055:.07,SPOT,l.front?{sides:5,lift:.028}:{core:j===1?SPOT_CORE:null,sides:5,lift:.028});
   if(!l.front)for(const k of outer)L.decal(leg,3,k,.04,SPOT,{sides:4,lift:.028});
   // Paw: broad cream block with four dark claws, carried by the paw bone.
   const x=s*.40,z=ankle.z+(l.front?0:-.06),f=l.front?1:.82,foot=only(l.foot);
   L.loft([[z-.20*f,.26*f,.02,.19*f,x],[z+.02,.31*f,0,.25*f,x],[z+.22*f,.26*f,0,.27*f,x]].map(r=>L.ringZ(r,8,foot)),()=>CREAM);
   for(let n=0;n<4;n++){const cx=x+(n-1.5)*.135*f,long=n===1||n===2?.05*f:0,cz=z+.40*f+long;
    L.loft([[z+.16*f,.22*f,0,.068*f,cx],[z+.32*f+long,.19*f,0,.072*f,cx],[cz,.10*f,0,.05*f,cx]].map(r=>L.ringZ(r,4,foot,.6)),(mid,j)=>j?CREAM:CREAM_DARK);
    L.spike([[cx-.03,.11*f,cz-.02],[cx+.03,.11*f,cz-.02],[cx,.04,cz-.02]],[cx,.012,cz+.10*f],CLAW,foot);}
  }
  // Short thick tail with a dark tip.
  const tailSkin=p=>p[2]>-1.36?[[rig.tail[0],1]]:p[2]>-1.46?[[rig.tail[1],1]]:[[rig.tail[2],1]];
  L.loft([[-1.20,1.45,1.24,.11],[-1.32,1.43,1.16,.14],[-1.42,1.37,1.11,.14],[-1.50,1.29,1.09,.10],[-1.55,1.21,1.13,.03]].map(s=>L.ringZ(s,8,tailSkin)).reverse(),(mid,j)=>j<=1?TIP:FUR);
  return L.finish();
 }
 function animate(r,dt,speed,trigger=0){
  dt=Math.max(0,Math.min(dt,.1));r.clock+=dt;const velocity=Math.abs(speed),run=smooth((velocity-1.5)/.9),cadence=(.50+velocity*.45)*(1-run)+(1.10+velocity*.18)*run;
  if(velocity>.02)r.phase+=cadence*dt;const p=r.phase*TAU;
  r.gait=run>.8?'run':velocity>1.05?'fast-walk':'walk';r.cadence=velocity>.02?cadence:0;r.runBlend=run;
  r.blend+=(Math.abs(speed)>.02?1-r.blend:-r.blend)*(1-Math.exp(-dt*9));
  if(trigger&&!r.lastTrigger&&r.attack<=0)r.attack=1;r.lastTrigger=!!trigger;
  const u=r.attack>0?1-r.attack:0;const crouch=u<.23?Math.sin(u/.23*Math.PI):0,flight=u>=.23&&u<.70?Math.sin((u-.23)/.47*Math.PI):0,land=u>=.70?Math.sin((u-.70)/.30*Math.PI):0;
  r.attack=Math.max(0,r.attack-dt/1.25);
  const w=r.blend,bob=(Math.cos(p*2)*.018*(1-run)+Math.sin(p-.5)*.085*run)*w;
  // Stairs and slopes: r.ground(x,z) gives the ground height under a model-space point.
  // Each paw plants on its own step; the body rises to the mean and pitches front-to-hind.
  const ease=1-Math.exp(-dt*12),level=front=>r.limbs.reduce((sum,l)=>sum+(l.front===front?l.floor||0:0),0)/2,fore=level(true),hind=level(false);
  r.lift=(r.lift||0)+((fore+hind)/2-(r.lift||0))*ease;r.pitch=(r.pitch||0)+(Math.atan2(fore-hind,1.70)-(r.pitch||0))*ease;
  r.body.position.set(0,r.lift+bob-crouch*.14+flight*.32-land*.07,flight*.24);
  r.body.rotation.set(-r.pitch+crouch*.065-flight*.08+Math.cos(p)*run*.07*w,0,Math.sin(p)*.017*w*(1-run));
  r.head.rotation.set(r.pitch*.6-crouch*.08+flight*.14+land*.09,Math.sin(r.clock*.63)*.025*(1-w),Math.sin(p)*.01*w);
  r.jaw.rotation.x=(flight*1.05+crouch*.18+land*.30);r.body.updateMatrix();
  const T=r.body.position.constructor,up=new T(0,1,0);
  for(const l of r.limbs){const walkPhase=[0,.5,.75,.25][l.index],runPhase=[0,.14,.56,.70][l.index],phase=(r.phase+walkPhase+(runPhase-walkPhase)*run)%1,stance=.66-.28*run;
   const stride=Math.min(.90,velocity*stance/cadence)*w,z=phase<stance?(.5-phase/stance)*stride:(-.5+smooth((phase-stance)/(1-stance)))*stride;
   const lift=phase<stance?0:Math.sin((phase-stance)/(1-stance)*Math.PI)*(.14+.20*run)*w;
   const reach=l.hip[2]+(l.front?-.04:-.40)+z,under=r.ground?clamp(r.ground(l.hip[0],reach),-.9,1.1):0,step=Math.abs(under-(l.floor||0));l.floor=(l.floor||0)+(under-(l.floor||0))*(1-Math.exp(-dt*18));
   const hip=new T(...l.hip).applyMatrix4(r.body.matrix),ankle=new T(l.hip[0],.13+l.floor+step*.5+lift+(l.front?flight*.75:flight*.20),reach+(l.index%2?1:-1)*(l.front?.065:.085)*(1-w)+(l.front?flight*.98:-flight*.20));
   const delta=ankle.clone().sub(hip);if(delta.length()>l.L*1.995){delta.setLength(l.L*1.995);ankle.copy(hip).add(delta);}const length=delta.length(),mid=hip.clone().add(ankle).multiplyScalar(.5),bend=Math.sqrt(Math.max(0,l.L*l.L-length*length*.25)),sign=l.front?-1:1;
   const knee=mid.add(new T(0,delta.z,-delta.y).normalize().multiplyScalar(bend*sign));
   l.upper.position.copy(hip);l.upper.quaternion.setFromUnitVectors(up,knee.clone().sub(hip).normalize());
   l.lower.position.copy(knee);l.lower.quaternion.setFromUnitVectors(up,ankle.clone().sub(knee).normalize());
   l.foot.position.copy(ankle);l.foot.rotation.x=-lift*(.5+run*.6)-flight*.22;
  }
  r.tail.forEach((b,i)=>{b.rotation.y=Math.sin(r.clock*1.8-i*.6)*.07+Math.sin(p-i*.4)*w*.08;b.rotation.x=flight*.13;});
  if(r.rider){r.rider.visible=!!r.riding;const a=r.rider.userData.swing;
   r.rider.position.y=-.48-Math.cos(p*2)*.008*w;r.rider.rotation.set(-.13-w*.07-flight*.20,Math.PI,0);
   if(a){a[0].rotation.set(-.95,0,-.6);a[1].rotation.set(-.95,0,.6);a[2].rotation.set(-.85,0,-.12);a[3].rotation.set(-.85,0,.12);}
  }
 }
 function dispose(r){r.clayMaterial?.dispose();r.mesh?.skeleton.dispose();if(r.rider)r.rider.traverse(n=>{if(n.isMesh){n.geometry?.dispose();if(Array.isArray(n.material))n.material.forEach(m=>m.dispose());else n.material?.dispose();}});}
 const api={build,animate,dispose};if(typeof module!=='undefined')module.exports=api;else root.SabertoothModel=api;
})(typeof window!=='undefined'?window:globalThis);
