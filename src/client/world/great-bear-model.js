/* Brown bear: traced faceted sections with overlapping fur plates, custom skinned mesh and plantigrade rig.
 * Concept: design/concepts/dark-forest-creatures-reference-v1.png, second row.
 * No stock primitive geometry; the shoulder, neck, skull and limb roots share skin.
 */
(function(host){'use strict';
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);},TAU=Math.PI*2;
 let cached;
 function build(T,material){
  const root=new T.Group(),bones=[];
  function bone(name,parent,pos){const b=new T.Bone();b.name=name;b.position.set(...pos);(parent||root).add(b);bones.push(b);return b;}
  const body=bone('bear-spine',null,[0,0,0]),head=bone('bear-skull',body,[0,1.64,1.28]),jaw=bone('bear-jaw',head,[0,-.22,.18]);
  const rig={key:'greatBear',d:{biped:false},root,body,head,jaw,limbs:[],tail:[],clock:0,phase:0,attack:0,blend:0,custom:true,animate,dispose};
  for(let i=0;i<4;i++){const front=i<2,side=i%2?1:-1,hip=[side*(front?.58:.53),front?1.43:1.35,front?.65:-1.02];
   rig.limbs.push({index:i,front,hip,L:front?.68:.66,upper:bone('bear-upper-'+i,null,hip),lower:bone('bear-lower-'+i,null,[0,0,0]),foot:bone('bear-paw-'+i,null,[0,0,0])});}
  rig.mount=new T.Object3D();rig.mount.position.set(0,2.1,-.2);body.add(rig.mount);
  animate(rig,0,0);root.updateMatrixWorld(true);
  if(!cached)cached=sculpt(T,rig,bones);
  const coatMaterial=material.clone();coatMaterial.onBeforeCompile=material.onBeforeCompile;coatMaterial.customProgramCacheKey=material.customProgramCacheKey.bind(material);coatMaterial.skinning=true;coatMaterial.emissive=material.emissive;rig.coatMaterial=coatMaterial;const mesh=new T.SkinnedMesh(cached,coatMaterial);root.add(mesh);mesh.bind(new T.Skeleton(bones));mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;rig.mesh=mesh;
  rig.setReviewClay=on=>{if(on&&!rig.clayMaterial)rig.clayMaterial=new T.MeshLambertMaterial({color:0x92918b,skinning:true});mesh.material=on?rig.clayMaterial:coatMaterial;rig.reviewClay=!!on;return !!on;};
  root.userData.ancientRig=rig;root.userData.modelVersion='great-bear-plates-v1';return root;
 }
 // Every section is traced from the BROWN BEAR row of
 // design/concepts/dark-forest-creatures-reference-v1.png (model height 2.5 at the hump).
 // The coat is the concept's signature: overlapping leaf-shaped fur plates over a dark undercoat.
 function sculpt(T,r,bones){
  const L=(typeof module!=='undefined'?require('./beast-loft.js'):host.BeastLoft).builder(T,bones),only=b=>()=>[[b,1]],bodySkin=p=>{const h=smooth((p[2]-.45)/.51);return h<=0?[[r.body,1]]:h>=1?[[r.head,1]]:[[r.body,1-h],[r.head,h]];};
  const UNDER='#4a3023',COAT=['#633f2b','#70482f','#7c5133','#573726','#8a5b37'],TAN='#b48d5c',TAN_DARK='#96724a',NOSE='#231d19',EAR_IN='#33231a',EYE='#6b4a22',CLAW='#cdbb99',PAD='#46301f',MOUTH='#5a2a28';
  const rnd=(a,b)=>{const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s);},coat=(j,k,bright=0)=>COAT[Math.min(4,Math.floor(rnd(j,k)*4.15+bright))];
  // Rump -> hump -> neck -> skull -> muzzle: [z, back line, belly line, half width].
  // Ring 11 -> 12 narrows sharply: the forward-facing plane that carries the eyes.
  const sections=[[-1.56,1.45,1.14,.17],[-1.38,1.84,.74,.58],[-1.08,2.05,.64,.74],[-.74,2.14,.62,.78],[-.43,2.14,.67,.80],[-.10,2.31,.66,.82],[.20,2.46,.60,.86],[.45,2.42,.58,.86],[.72,2.30,.84,.76],[.96,2.20,1.28,.56],[1.19,2.10,1.26,.48],[1.38,2.05,1.28,.46],[1.47,1.93,1.31,.29],[1.62,1.80,1.33,.225],[1.82,1.59,1.37,.19],[1.92,1.52,1.40,.125]];
  const FACE=11,trunk=L.loft(sections.map((q,j)=>L.ringZ(q,12,bodySkin,j>=FACE?1:1.08)),(mid,j,k)=>j>FACE+1?(k===8||k===9?TAN_DARK:TAN):j===FACE+1?(k===2||k===3?TAN:k===1||k===4?TAN_DARK:COAT[0]):j===FACE?(k===2||k===3?TAN_DARK:COAT[1]):UNDER);
  // Fur lies back along the body and falls down the flanks; none on the belly midline or the bare muzzle.
  L.plates(trunk,(c)=>[0,-.25-1.1*Math.min(1,Math.abs(c[0])/.7),-1],(j,k)=>j>=FACE||(k===8||k===9)&&j>1&&j<6?null:{hex:coat(j,k,k===2||k===3?.4:0),length:j>=9?.8:1.1,width:.62},{count:2,lift:.05});
  // Limbs: thick furred columns from shoulder/haunch mass to the wrist, [y, front z, back z, half width, x].
  for(const l of r.limbs){const hip=new T.Vector3(...l.hip),knee=l.lower.position,ankle=l.foot.position;
   const skin=p=>{const root=smooth((p[1]-hip.y+.38)/.52),upper=smooth((p[1]-knee.y+.14)/.32),out=[[r.body,root],[l.upper,(1-root)*upper],[l.lower,(1-root)*(1-upper)]].filter(x=>x[1]>1e-6);return out;};
   const rows=[];for(let j=0;j<=7;j++){const u=j/7,a=u<.5?hip:knee,b=u<.5?knee:ankle,p=a.clone().lerp(b,u<.5?u*2:(u-.5)*2),width=(l.front?[.27,.33,.36,.35,.33,.31,.29,.29]:[.31,.38,.39,.34,.29,.26,.24,.25])[j];rows.push([p.y,p.z+width*(l.front?.75:1.05),p.z-width*(l.front?1.9:1.95),width*1.08,Math.sign(p.x)*.47]);}
   rows.unshift([hip.y+.30,hip.z+.20,hip.z-.22,.13,hip.x*.80]);
   const leg=L.loft(rows.map(q=>L.ringY(q,8,skin,.86)),()=>UNDER);
   L.plates(leg,()=>[0,-1,-.18],(j,k)=>j<1?null:{hex:coat(j+l.index*5,k),length:1.0,width:.62},{count:2,lift:.05});
   const x=Math.sign(ankle.x)*.47,z=ankle.z-(l.front?.15:0),w=l.front?.29:.26,footSkin=only(l.foot);
   L.loft([[z-.24,.21,.005,w*.7,x],[z-.06,.27,0,w,x],[z+.16,.25,0,w,x],[z+.31,.16,.005,w*.82,x]].map(q=>L.ringZ(q,8,footSkin,.74)),(mid,j,k)=>k>=1&&k<=2?COAT[3]:PAD);
   for(let i=0;i<5;i++){const tx=x+(i-2)*w*.37,tip=z+.34-Math.abs(i-2)*.025;
    L.loft([[tip-.13,.21,.045,.066,tx],[tip-.03,.19,.045,.067,tx],[tip,.13,.05,.042,tx]].map(q=>L.ringZ(q,4,footSkin,.6)),()=>COAT[0]);
    L.loft([[tip-.02,.15,.10,.030,tx],[tip+.06,.125,.07,.027,tx],[tip+.13,.07,.045,.013,tx],[tip+.155,.045,.04,.002,tx]].map(q=>L.ringZ(q,4,footSkin)),()=>CLAW);
   }
  }
  // Round ears with a dark bowl, set wide on the skull.
  for(const s of[-1,1]){
   const ear=L.loft([[1.90,1.44,1.26,.13,s*.33],[2.02,1.44,1.27,.155,s*.385],[2.10,1.41,1.28,.11,s*.40],[2.13,1.38,1.30,.03,s*.395]].map(q=>L.ringY(q,8,only(r.head))),(mid,j,k)=>(k===1||k===2)&&j<2?EAR_IN:COAT[2]);
  }
  // Eyes on the frontal plane: dark lid, brown iris, and a paler brow patch above.
  for(const k of[1,4]){const m=k===1?1:-1,at=[k===1?.3:.7,.55],eye=[[-1.1*m,.2],[-.1*m,.7],[1.1*m,-.1],[.1*m,-.55]];
   L.decal(trunk,FACE,k,.085,NOSE,{points:eye,at});L.decal(trunk,FACE,k,.05,EYE,{points:eye,at:[at[0],.6],lift:.016});L.decal(trunk,FACE,k,.022,NOSE,{sides:4,at:[at[0],.6],lift:.024});
   L.decal(trunk,FACE-1,k,.10,COAT[4],{points:[[-1,-.5],[1,-.6],[.8,.5],[-.7,.6]],at:[k===1?.4:.6,.8]});
  }
  // Nose pad, jaw and enclosed mouth.
  L.loft([[1.90,1.52,1.39,.10],[1.96,1.505,1.39,.10],[1.99,1.48,1.41,.075]].map(q=>L.ringZ(q,8,only(r.head),.55)),()=>NOSE);
  L.loft([[1.38,1.37,1.27,.21],[1.58,1.36,1.27,.21],[1.76,1.38,1.30,.18],[1.90,1.40,1.34,.12]].map(q=>L.ringZ(q,8,only(r.jaw))),(mid,j,k)=>j>=1?TAN_DARK:COAT[0]);
  const mouthSkin=p=>{const t=clamp((1.40-p[1])/.065);return t<=0?[[r.head,1]]:t>=1?[[r.jaw,1]]:[[r.head,1-t],[r.jaw,t]];};
  L.loft([[1.39,1.405,1.335,.17],[1.59,1.405,1.335,.18],[1.78,1.42,1.35,.14],[1.86,1.43,1.37,.09]].map(q=>L.ringZ(q,8,mouthSkin)),()=>MOUTH);
  for(const side of[-1,1]){L.spike([[side*.12-.023,1.385,1.77],[side*.12+.023,1.385,1.77],[side*.12+.018,1.385,1.82],[side*.12-.018,1.385,1.82]],[side*.12,1.295,1.795],CLAW,only(r.head));}
  return L.finish();
 }
 function animate(r,dt,speed,trigger=0){dt=Math.min(.1,Math.max(0,dt));r.clock+=dt;const velocity=Math.max(0,speed||0),moving=clamp(velocity/.25);r.blend+=(moving-r.blend)*Math.min(1,dt*7);r.phase=(r.phase+dt*(.42+velocity*.28))%1;
  if(trigger&&!r.lastTrigger&&r.attack<=0)r.attack=1;r.lastTrigger=trigger;
  const a=r.attack>0?1-r.attack:0,rise=smooth(a/.27)*(1-smooth((a-.67)/.33)),swipe=smooth((a-.30)/.15)*(1-smooth((a-.52)/.20));r.attack=Math.max(0,r.attack-dt/1.9);
  const angle=-rise*.68,pivotY=1.05,pivotZ=-.95;const T=r.body.position.constructor;
  r.body.rotation.set(angle,0,Math.sin(r.phase*TAU)*.018*r.blend*(1-rise));r.body.position.set(0,pivotY-Math.cos(angle)*pivotY+Math.sin(angle)*pivotZ,pivotZ-Math.sin(angle)*pivotY-Math.cos(angle)*pivotZ);r.body.position.y+=Math.cos(r.phase*TAU*2)*.014*r.blend;
  r.body.updateMatrix();r.head.rotation.set(rise*.68,Math.sin(r.clock*.4)*.015,0);r.jaw.rotation.x=rise*.42;
  for(const l of r.limbs){const phase=(r.phase+[0,.50,.72,.22][l.index])%1,duty=.72,stride=Math.min(.68,velocity*duty/(.42+velocity*.28))*r.blend*(1-rise),z=phase<duty?(.5-phase/duty)*stride:(-.5+smooth((phase-duty)/(1-duty)))*stride,lift=phase<duty?0:Math.sin((phase-duty)/(1-duty)*Math.PI)*.12*r.blend*(1-rise),hip=new T(...l.hip).applyMatrix4(r.body.matrix),foot=new T(l.hip[0],.12+lift,l.hip[2]+(l.front?-.02:-.15)+z);
   if(l.front){foot.y+=rise*1.15+swipe*(l.index===0?-.45:.20);foot.z+=rise*.45+swipe*(l.index===0?.55:-.30);foot.x+=(l.index===0?1:-1)*swipe*.18;}
   const delta=foot.clone().sub(hip);if(delta.length()>l.L*1.995)foot.copy(hip).add(delta.setLength(l.L*1.995));const v=foot.clone().sub(hip),mid=hip.clone().add(foot).multiplyScalar(.5),bend=Math.sqrt(Math.max(0,l.L*l.L-v.lengthSq()/4)),knee=mid.add(new T(0,v.z,-v.y).normalize().multiplyScalar(bend*(l.front?-1:1))),up=new T(0,1,0);
   l.upper.position.copy(hip);l.upper.quaternion.setFromUnitVectors(up,knee.clone().sub(hip).normalize());l.lower.position.copy(knee);l.lower.quaternion.setFromUnitVectors(up,foot.clone().sub(knee).normalize());l.foot.position.copy(foot);l.foot.rotation.x=(l.front?rise*.5:0)-lift*.6;
  }
 }
 function dispose(r){r.clayMaterial?.dispose();r.coatMaterial?.dispose();r.mesh?.skeleton.dispose();}
 const api={build,animate,dispose};if(typeof module!=='undefined')module.exports=api;else host.GreatBearModel=api;
})(typeof window!=='undefined'?window:globalThis);
