const test=require('node:test'),assert=require('node:assert/strict');
let T;try{T=require(process.env.THREE_TEST_PATH||'three');}catch{}
const M=require('../src/client/world/sabertooth-model');
test('sabertooth facets: traced silhouette, flat low-poly planes and one skinned draw',{skip:!T},()=>{
 const material=new T.MeshLambertMaterial({vertexColors:true}),a=M.build(T,material),r=a.userData.ancientRig,g=r.mesh.geometry;
 let meshes=0;a.traverse(o=>{if(o.isMesh)meshes++;});assert.equal(meshes,1);assert.equal(r.mesh.skeleton.bones.length,18);
 const p=g.attributes.position,n=g.attributes.normal,w=g.attributes.skinWeight,triangles=p.count/3;
 assert.equal(g.index,null,'facets own their vertices so shading stays flat');assert(triangles>1200&&triangles<6000,'low-poly budget, got '+triangles);
 let shoulder=0,rump=0,faceWidth=0,nose=0,fang=9;
 for(let i=0;i<p.count;i++){
  assert(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<.001);
  assert(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<.0001);
  if(i%3===0)assert(n.getX(i)===n.getX(i+1)&&n.getY(i)===n.getY(i+2),'one normal per facet');
  if(p.getZ(i)>.35&&p.getZ(i)<.85)shoulder=Math.max(shoulder,p.getY(i));
  if(p.getZ(i)<-.8)rump=Math.max(rump,p.getY(i));
  if(p.getZ(i)>1.2&&p.getZ(i)<1.6&&p.getY(i)>1.6)faceWidth=Math.max(faceWidth,Math.abs(p.getX(i)));
  nose=Math.max(nose,p.getZ(i));if(p.getZ(i)>1.6)fang=Math.min(fang,p.getY(i));
 }
 // Proportions measured on the concept sheet: withers well above the rump, broad skull, sabres past the chin.
 assert(shoulder>rump+.35&&shoulder<rump+.6);assert(faceWidth>.42);assert(nose>1.9);assert(fang<1.05);
 const b=M.build(T,material);assert.equal(b.userData.ancientRig.mesh.geometry,g);assert.equal(material.onBeforeCompile,T.Material.prototype.onBeforeCompile,'no fur shader: colour is per facet');
 M.dispose(r);M.dispose(b.userData.ancientRig);material.dispose();
});
test('sabertooth gait: planted stance, swing, pounce and saddle follow-through',{skip:!T},()=>{
 const material=new T.MeshLambertMaterial({vertexColors:true}),a=M.build(T,material),r=a.userData.ancientRig;
 let stance=0,swing=0;for(let i=0;i<150;i++){M.animate(r,.016,1.3);for(const l of r.limbs){if(Math.abs(l.foot.position.y-.13)<1e-5){stance++;assert(Math.abs(l.foot.rotation.x)<1e-5);}else swing++;}}
 assert(stance>0&&swing>0);M.animate(r,.016,0,1);let crouch=false,flight=false,mouth=false,frontReach=0;
 for(let i=0;i<90;i++){M.animate(r,.016,0);crouch ||=r.body.position.y<-.08;flight ||=r.body.position.y>.2;mouth ||=r.jaw.rotation.x>.9;for(const limb of r.limbs){assert(limb.foot.position.distanceTo(limb.upper.position)<=limb.L*2+.0001);if(limb.front)frontReach=Math.max(frontReach,limb.foot.position.z);}a.updateMatrixWorld(true);const mount=r.mount.getWorldPosition(new T.Vector3());assert(Number.isFinite(mount.y));}
 assert(crouch&&flight&&mouth);assert(frontReach>1.5,'pounce reaches front claws forward');assert.equal(r.attack,0);assert.equal(r.jaw.rotation.x,0);M.dispose(r);material.dispose();
});

test('sabertooth speed changes walk cadence and running coordination at in-game speed',{skip:!T},()=>{
 const material=new T.MeshLambertMaterial({vertexColors:true}),a=M.build(T,material),r=a.userData.ancientRig;
 const poses=[];for(const speed of [.5,1.2,2.65]){r.phase=0;r.blend=1;M.animate(r,.08,speed);poses.push({gait:r.gait,cadence:r.cadence,run:r.runBlend,feet:r.limbs.map(l=>l.foot.position.toArray()),pitch:r.body.rotation.x});}
 assert.deepEqual(poses.map(p=>p.gait),['walk','fast-walk','run']);assert(poses[1].cadence>poses[0].cadence);assert(poses[2].cadence>poses[1].cadence);assert.equal(poses[2].run,1);assert.notDeepEqual(poses[2].feet,poses[1].feet);assert(Math.abs(poses[2].pitch)>.02);
 M.animate(r,.016,.825);assert.equal(r.gait,'walk','actual wandering speed remains walking');M.dispose(r);material.dispose();
});
test('review clay disables pigment without replacing geometry or animation',{skip:!T},()=>{
 const original=new T.MeshLambertMaterial({vertexColors:true}),a=M.build(T,original),r=a.userData.ancientRig,g=r.mesh.geometry;
 assert.equal(r.setReviewClay(true),true);const clay=r.mesh.material;assert.equal(clay.vertexColors,false);assert.equal(clay.skinning,true);assert.notEqual(clay,original);assert.equal(r.mesh.geometry,g);
 M.animate(r,.08,2.65,1);assert.equal(r.mesh.material,clay);assert.equal(r.setReviewClay(false),false);assert.equal(r.mesh.material,original);assert.equal(r.mesh.geometry,g);
 M.dispose(r);original.dispose();
});
test('stairs: each paw plants on its own step and the body pitches to match',{skip:!T},()=>{
 const material=new T.MeshLambertMaterial({vertexColors:true}),a=M.build(T,material),r=a.userData.ancientRig;
 r.ground=(x,z)=>z>0?.5:0; // front half stands half a unit higher
 for(let i=0;i<120;i++)M.animate(r,.016,0);
 for(const l of r.limbs)assert(Math.abs(l.foot.position.y-(l.front?.63:.13))<.01,'paw height '+l.foot.position.y);
 assert(r.pitch>.25&&r.pitch<.32);assert(Math.abs(r.lift-.25)<.01);assert(r.body.rotation.x<-.2,'nose up');
 r.ground=null;for(let i=0;i<120;i++)M.animate(r,.016,0);assert(Math.abs(r.pitch)<.01&&Math.abs(r.lift)<.01,'levels out on flat ground');
 M.dispose(r);material.dispose();
});
test('outline matches the concept trace within tolerance',{skip:!T},()=>{
 const material=new T.MeshLambertMaterial({vertexColors:true}),g=M.build(T,material).userData.ancientRig.mesh.geometry,L=require('../src/client/world/beast-loft');g.computeBoundingBox();
 // Back line from tools/trace-concept.py (SIDE cell, height 2.15): [distance behind the nose, top].
 const back=[[.15,1.76],[.30,1.90],[.44,1.97],[.74,2.08],[1.18,2.15],[1.47,2.07],[1.77,1.91],[2.07,1.79],[2.36,1.74],[2.66,1.71],[2.95,1.61]];
 const got=L.outline(g,2,back.map(q=>g.boundingBox.max.z-.005-q[0]));
 // Take the body span (the tallest one): a mane tuft tip can float as its own small span above it.
 back.forEach(([d,top],i)=>{const body=got[i][1].reduce((a,b)=>b[1]-b[0]>a[1]-a[0]?b:a),y=body[1];assert(Math.abs(y-top)<.07,`back line ${d} behind the nose: ${y} vs ${top}`);});
 material.dispose();
});
