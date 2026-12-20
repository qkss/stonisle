const assert=require('node:assert/strict'),crypto=require('node:crypto');
const C=require('../src/client/core/core');
const legacyHashes={"20,20,1": "c7961fba0be731411844f9f1fe87d36fb811781a6cd1bbb0f387169ef66383a2", "20,20,3": "a8ec798864c502ec97b241ba727c603ecea7a810d649457b1235fc5aa17f8ec9", "20,20,5": "843723cf2ebc404f1a1e352973a8c33aa392a62e031b61378d92130236a9afa1", "-20,-25,1": "6f5de52158cff8de0672279fed6a91969fb192a18bf45c5ed4430361d8f76a7f", "-20,-25,3": "22e014da241ce7ab7328cdf70394262dbfbce9856cc86bf685c137aaf543aafb", "-20,-25,5": "3e6125e44c969c6e2b96d90e647e601630081a46117d3db0cd0da499e5b54160", "17,-61,1": "8d1474d1da8a827c8aeaa2702f120a49ecee60c01a58645ac7b4d6d2db6ee45d", "17,-61,3": "17746c17e47b8df43476947ba14daf2d446e918729b7f8a9634a90f96e8e8b34", "17,-61,5": "667b9be9b7f66f76c0750b23b977868c3dc6689f6c3c5ac6784494d81fad8f92", "2,0,1": "436510c4428e65f1193be8800b9181ccc4ab586d077aa954679e8976e522dc5a", "2,0,3": "436510c4428e65f1193be8800b9181ccc4ab586d077aa954679e8976e522dc5a", "2,0,5": "436510c4428e65f1193be8800b9181ccc4ab586d077aa954679e8976e522dc5a"};

for(const [key,expected]of Object.entries(legacyHashes)){
 const [x,z,v]=key.split(',').map(Number),d=C.genChunk(x,z,v);
 assert.equal(crypto.createHash('sha256').update(Buffer.from(d.buffer)).digest('hex'),expected,'legacy generation '+key+' remains byte-for-byte identical');
}
// Existing edits pin the original generator and survive both mining and building.
for(const [cx,cz,v]of [[2,0,1],[20,20,5],[17,-61,5]]){
 const edits={[cx+','+cz]:{g:'v'+v,512:0,1024:50}},world=new C.World(C.genChunk,edits),original=C.genChunk(cx,cz,v);original[512]=0;original[1024]=50;
 assert.deepEqual(world.chunk(cx,cz).slice(0,original.length),original);world.set(cx*16+1,7,cz*16+1,196);
 assert.equal(edits[cx+','+cz].g,'v'+v,'editing an old chunk does not upgrade its geological version');
 assert.equal(new C.World(C.genChunk,edits).get(cx*16+1,7,cz*16+1),196);
}
// New starter terrain retains v1 height/ecology but no longer inherits its holes.
let starterOldHoles=0;
for(const [cx,cz]of [[0,0],[1,0],[2,0],[3,0],[0,1],[1,1],[2,1],[3,1],[0,-5],[1,-5]]){
 const old=C.genChunk(cx,cz,1),d=C.genChunk(cx,cz,6);assert.equal(d.length,old.length);
 for(let z=0;z<16;z++)for(let x=0;x<16;x++){
  const wx=cx*16+x,wz=cz*16+z,h=C.heightAt(wx,wz,1);if(h<=C.SEA+4)continue;
  for(let depth=0;depth<7;depth++){assert.notEqual(d[x+z*16+(h-depth)*256],0,'new starter area has a continuous seven-block roof');}
  if(!old[x+z*16+h*256])starterOldHoles++;
 }
}
assert(starterOldHoles>0,'starter test covers old surface openings');
const regions=[];for(const z of [-1024,-768,-512,-256,256,512,768,1024])for(const x of [-768,-384,0,384,768])regions.push([x,z]);regions.push([272,-968],[-645,-1005]);
const stats=[5,6].map(version=>({version,samples:0,caves:0,rock:0,ores:0,counts:{},lowCounts:{},surface:0,holes:0}));
for(const [bx,bz]of regions)for(let dz=0;dz<16;dz+=2)for(let dx=0;dx<16;dx+=2){
 const x=bx+dx,z=bz+dz,h=C.heightAt(x,z,6),g=C.geologyAt(x,z,h);
 for(const s of stats){if(h>C.SEA+4){s.surface++;if(C.caveAt(x,h,z,s.version,h))s.holes++;}
  for(let y=2;y<h-3;y++){s.samples++;if(C.caveAt(x,y,z,s.version,h)){s.caves++;continue;}s.rock++;
   const id=C.oreAt(x,y,z,s.version,g);if(C.MINERALS[id]){s.ores++;s.counts[id]=(s.counts[id]||0)+1;if(h<44)s.lowCounts[id]=(s.lowCounts[id]||0)+1;}
   if(s.version===6){const rule=C.ORE_LAYERS.find(r=>r.id===id);if(rule){assert(h-y>=rule.min&&h-y<=rule.max);assert(g[rule.environment]);}if(id===82){assert(h-y>=20&&h-y<=124);assert(g.forest||g.mountain);}}
  }
 }
}
const [old,newer]=stats;
assert(newer.caves<old.caves*.65&&newer.caves>old.caves*.35,'deep caves reduced without removing the network');
assert(newer.ores/newer.rock<(old.ores/old.rock)*.52,'mineral density approximately halved');
assert(newer.holes<=old.holes*.2,'surface openings reduced by at least 80%');
for(const id of Object.keys(C.MINERALS))assert(newer.counts[id]>0,'mineral '+id+' obtainable across sample regions');
assert(newer.lowCounts[14]>=10&&newer.lowCounts[83]>0,'ordinary lowland crystal and diamond remain obtainable');
// A rule cannot leak across its depth/environment boundaries, even on mountains.
for(const rule of C.ORE_LAYERS)for(const depth of [rule.min-1,rule.max+1]){
 for(let x=0;x<16;x++)for(let z=0;z<16;z++)assert.notEqual(C.oreAt(x,30,z,6,{h:30+depth,all:true,mountain:true,cold:true,hot:true,forest:true,coldMountain:true,hotMountain:true}),rule.id);
}
for(const rule of C.ORE_LAYERS.filter(r=>r.environment!=='all'))for(let x=0;x<16;x++)for(let z=0;z<16;z++){
 const g={h:30+rule.min+3,all:true,mountain:true,cold:true,hot:true,forest:true,coldMountain:true,hotMountain:true,[rule.environment]:false};assert.notEqual(C.oreAt(x,30,z,6,g),rule.id);
}
for(let y=0;y<2;y++)for(let x=0;x<16;x++)assert(!C.MINERALS[C.oreAt(x,y,0,6,{h:100,all:true,mountain:true,cold:true,hot:true,forest:true,coldMountain:true,hotMountain:true})]);
console.log('Geology v6 density, layer/environment boundaries, starter roof and old saves passed',JSON.stringify(stats));
