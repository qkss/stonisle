const test=require('node:test'),assert=require('node:assert/strict');
let T;try{T=require(process.env.THREE_TEST_PATH||'three');}catch{}
const Bear=require('../src/client/world/great-bear-model'),Models=require('../src/client/world/ancient-beast-models');
test('bear concept silhouette, faceted fur plates in one skin and anatomical envelope',{skip:!T},()=>{
 const mat=new T.MeshLambertMaterial({vertexColors:true}),root=Models.build(T,'greatBear',mat),r=root.userData.ancientRig,g=r.mesh.geometry,p=g.attributes.position,n=g.attributes.normal,w=g.attributes.skinWeight;let meshes=0;root.traverse(o=>meshes+=!!o.isMesh);
 assert.equal(meshes,1);assert.equal(g.index,null);assert.equal(g.attributes.bearFur,undefined,'no fur shader: the coat is flat plates');for(let i=0;i<n.count;i+=3)assert(n.getX(i)===n.getX(i+1)&&n.getY(i)===n.getY(i+2),'one normal per facet');assert(p.count/3>3000&&p.count/3<20000);assert.equal(r.mesh.skeleton.bones.length,15);
 let shoulder=0,rump=0,nose=-Infinity,belly=Infinity;
 for(let i=0;i<p.count;i++){
  assert(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)));assert(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-5);
  if(p.getZ(i)>.05&&p.getZ(i)<.5)shoulder=Math.max(shoulder,p.getY(i));if(p.getZ(i)<-.85)rump=Math.max(rump,p.getY(i));nose=Math.max(nose,p.getZ(i));
  if(Math.abs(p.getX(i))<.05&&p.getZ(i)>-.75&&p.getZ(i)<-.35)belly=Math.min(belly,p.getY(i));
  assert(Number.isFinite(n.getX(i)+n.getY(i)+n.getZ(i)));assert(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<.001);
 }
 assert(shoulder>2.40&&shoulder<2.55);assert(shoulder-rump>.25&&shoulder-rump<.5);assert(nose>1.90&&nose<2.05);assert(belly>.50&&belly<.80);
 r.setReviewClay(true);assert.notEqual(r.mesh.material,mat);assert.equal(r.mesh.material.skinning,true);r.setReviewClay(false);assert.equal(r.mesh.material,r.coatMaterial);assert.notEqual(r.mesh.material,mat);Models.dispose(root);mat.dispose();
});
test('bear slow plantigrade walk, rising swipe and return to grounded stance',{skip:!T},()=>{
 const mat=new T.MeshLambertMaterial({vertexColors:true}),root=Bear.build(T,mat),r=root.userData.ancientRig;let planted=0,swing=0;
 for(let i=0;i<160;i++){Bear.animate(r,.016,.8);for(const l of r.limbs){if(Math.abs(l.foot.position.y-.12)<1e-5)planted++;else swing++;assert(l.foot.position.y>=0);}}
 assert(planted>0&&swing>0);Bear.animate(r,.016,0,1);let rise=0,paw=0,gape=0;
 for(let i=0;i<160;i++){Bear.animate(r,.016,0);rise=Math.max(rise,-r.body.rotation.x);if(-r.body.rotation.x>.6)assert(Math.abs(r.head.rotation.x+r.body.rotation.x)<.01,'raised bear keeps its gaze on the target');gape=Math.max(gape,r.jaw.rotation.x);for(const l of r.limbs){if(l.front)paw=Math.max(paw,l.foot.position.y);else if(rise>.3)assert(Math.abs(l.foot.rotation.x)<.08);assert(l.foot.position.distanceTo(l.upper.position)<=l.L*2+1e-5);assert(l.foot.position.y>=0);}root.updateMatrixWorld(true);}
 assert(rise>.60);assert(paw>1);assert(gape>.3);assert.equal(r.attack,0);assert.equal(r.jaw.rotation.x,0);assert(Math.abs(r.body.rotation.x)<1e-5);Bear.dispose(r);mat.dispose();
});
test('bear disposal is dispatched to its own module',{skip:!T},()=>{
 const mat=new T.MeshLambertMaterial({vertexColors:true}),root=Models.build(T,'greatBear',mat),r=root.userData.ancientRig;let disposed=false;r.setReviewClay(true);r.clayMaterial.addEventListener('dispose',()=>disposed=true);Models.dispose(root);assert(disposed);mat.dispose();
});
test('bear constructs from sections without sphere or cylinder primitives',{skip:!T},()=>{
 const filename=require.resolve('../src/client/world/great-bear-model'),saved=require.cache[filename];delete require.cache[filename];const FreshBear=require(filename);require.cache[filename]=saved;
 const guarded={...T,SphereGeometry:class{constructor(){throw Error('sphere primitive prohibited');}},CylinderGeometry:class{constructor(){throw Error('cylinder primitive prohibited');}}},mat=new T.MeshLambertMaterial({vertexColors:true});
 const root=FreshBear.build(guarded,mat);assert(root.userData.ancientRig.mesh.geometry.attributes.position.count>0);FreshBear.dispose(root.userData.ancientRig);mat.dispose();
});
test('bear attack peak has one sweeping arm and a retracted arm with planted hind paws',{skip:!T},()=>{
 const mat=new T.MeshLambertMaterial({vertexColors:true}),root=Bear.build(T,mat),r=root.userData.ancientRig;Bear.animate(r,.001,0,1);for(let i=0;i<53;i++)Bear.animate(r,.016,0);
 const [sweep,retract,...hind]=r.limbs;assert(sweep.foot.position.z-retract.foot.position.z>.18);assert(sweep.foot.position.distanceTo(sweep.upper.position)-retract.foot.position.distanceTo(retract.upper.position)>.1);
 for(const l of hind){assert(Math.abs(l.foot.rotation.x)<1e-5);assert(Math.abs(l.foot.position.y-.12)<1e-5);}
 Bear.dispose(r);mat.dispose();
});
test('bear fur retains the existing world-lighting uniform callback',{skip:!T},()=>{
 const mat=new T.MeshLambertMaterial({vertexColors:true}),lightUniform={value:3.2};mat.onBeforeCompile=shader=>{shader.uniforms.worldLight=lightUniform;};const root=Bear.build(T,mat),r=root.userData.ancientRig,shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader};r.coatMaterial.onBeforeCompile(shader,{});assert.equal(shader.uniforms.worldLight,lightUniform);assert(!shader.fragmentShader.includes('bearStrokes'),'the coat is flat plates, no fur shader');Bear.dispose(r);mat.dispose();
});
test('bear outline matches the concept trace within tolerance',{skip:!T},()=>{
 const mat=new T.MeshLambertMaterial({vertexColors:true}),root=Bear.build(T,mat),g=root.userData.ancientRig.mesh.geometry,L=require('../src/client/world/beast-loft');g.computeBoundingBox();
 // Back line from tools/trace-concept.py (SIDE cell, height 2.5): [distance behind the nose, top].
 const back=[[.15,1.57],[.30,1.71],[.60,2.11],[.90,2.19],[1.21,2.32],[1.51,2.48],[1.81,2.50],[2.10,2.38],[2.40,2.19],[2.70,2.17],[3.00,2.10],[3.30,1.92]];
 const got=L.outline(g,2,back.map(q=>g.boundingBox.max.z-.005-q[0]));
 back.forEach(([d,top],i)=>{const spans=got[i][1],y=spans[spans.length-1][1];assert(Math.abs(y-top)<.08,`back line ${d} behind the nose: ${y} vs ${top}`);});
 // Front view: thick legs close together (inner edges about 0.1 from the centre line).
 const legs=L.outline(g,1,[.37])[0][1];assert.equal(legs.length,2);assert(legs[1][0]<.16&&legs[1][1]>.74);
 Bear.dispose(root.userData.ancientRig);mat.dispose();
});
