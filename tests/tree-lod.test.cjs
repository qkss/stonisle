const assert=require('node:assert/strict'),Core=require('../src/client/core/core'),Trees=require('../src/client/world/tree-species');
for(const species of [Trees.list[0],Trees.list[1]]){
 const w=new Core.World(()=>new Uint16Array(Core.CH*Core.CH*Core.H));w.hqShapes=true;
 for(const e of Trees.blueprint(species,8,10,8))w.set(...e);
 const meshes=[0,1,2].map(lod=>{w.vegetationLOD=lod;return Core.meshChunk(w,0,0);});
 for(const m of meshes){assert.deepStrictEqual(m.leaves.pos,meshes[0].leaves.pos);assert.deepStrictEqual(m.leaves.wind,meshes[0].leaves.wind);assert([...m.solid.pos,...m.solid.nor].every(Number.isFinite));}
 assert(meshes[2].solid.idx.length<meshes[0].solid.idx.length);
}
console.log('Oak/birch LOD retains every leaf position and wind attribute while reducing woody detail.');
