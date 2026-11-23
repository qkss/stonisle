const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
// Use the same Three.js version as index.html; no network dependency in the test suite.
test('instanced flowers preserve plants across LOD changes and share geometry',{skip:!process.env.STONISLE_THREE_PATH},()=>{
 const THREE=require(process.env.STONISLE_THREE_PATH),Core=require('../src/client/core/core'),ctx={THREE,Core,WorldLighting:{object(){}}};ctx.window=ctx;
 vm.runInNewContext(fs.readFileSync('src/client/world/flower-model.js','utf8'),ctx);
 const world=new Core.World(()=>new Uint16Array(Core.CH*Core.CH*Core.H));for(let x=0;x<16;x++)for(let z=0;z<16;z++)world.set(x,41,z,88);
 ctx.FlowerModel.setQuality(2);const a=ctx.FlowerModel.chunk(world,0,0,{shade:()=>1}),b=ctx.FlowerModel.chunk(world,0,0,{shade:()=>1});
 assert.strictEqual(a.children[0].geometry,b.children[0].geometry);
 for(const view of [{x:8,y:42,z:8},{x:8,y:42,z:40},{x:8,y:42,z:8}]){
  a.userData.refreshFlowers(view);assert.equal(a.children.reduce((n,m)=>n+m.count,0),256);
  for(const m of a.children){assert.equal(m.instanceColor.count,m.instanceMatrix.count);assert(m.count<=m.instanceMatrix.count);assert([...m.geometry.attributes.position.array].every(Number.isFinite));}
 }
 const near=a.children[0].geometry.attributes.position.count,far=a.children[2].geometry.attributes.position.count;assert(far<near/2,'Far geometry must reduce vertices');
 a.userData.disposeFlowers();b.userData.refreshFlowers({x:8,y:42,z:40});assert.equal(b.children.reduce((n,m)=>n+m.count,0),256);b.userData.disposeFlowers();
});
