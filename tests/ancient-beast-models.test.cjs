const test=require('node:test'),assert=require('node:assert/strict');
let T;try{T=require(process.env.THREE_TEST_PATH||'three');}catch{}
// Optional Three.js integration tests: THREE_TEST_PATH can point to the same r128 UMD build used by index.html.
const M=require('../src/client/world/ancient-beast-models.js');
for(const key of Object.keys(M.designs))test(key+' rig: geometry, walk, attack, isolated instances',{skip:!T},()=>{
 const mat=new T.MeshLambertMaterial({vertexColors:true}),a=M.build(T,key,mat),b=M.build(T,key,mat),r=a.userData.ancientRig;
 a.updateMatrixWorld(true);const box=new T.Box3().setFromObject(a);assert(Number.isFinite(box.max.y));assert(box.max.y>0);assert(box.min.y>-.08,`${key} penetrates floor ${box.min.y}`);
 const before=r.head.quaternion.clone();let moving=false,attack=false,meshes=0,verts=0;
 a.traverse(n=>{if(n.isMesh){meshes++;verts+=n.geometry.attributes.position.count;assert(n.geometry.attributes.position.array.every(Number.isFinite));}});
 assert(meshes<35,`draw budget ${meshes}`);assert(verts<60000,`vertex budget ${verts}`);
 for(let i=0;i<100;i++){M.animate(r,.016,1.5,i>20&&i<25);a.updateMatrixWorld(true);for(const l of r.limbs){if(l.foot){assert(l.foot.position.y>=-1e-5);moving ||= l.foot.position.y>.05;}}attack ||=r.jaw.rotation.x>.1;}
 assert(attack);assert(key==='python'||moving);assert.equal(b.userData.ancientRig.clock,0);assert.notDeepEqual(r.head.quaternion.toArray(),before.toArray());
 if(r.snake)assert.notEqual(r.snake.g,b.userData.ancientRig.snake.g);
 M.dispose(a);M.dispose(b);mat.dispose();
});

test("new rigs require both high quality and natural textures",()=>{for(const pack of ["std","fine","auto","custom","natural"])for(const high of [false,true])assert.equal(M.enabled(high,pack),high&&pack==="natural");});
