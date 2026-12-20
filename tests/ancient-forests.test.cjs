const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../src/client/core/core.js'),F=C.AncientForests;
test('rare forests are distant and dark predators stay in the inner forest',()=>{
 assert.equal(F.at(36,8),null);
 for(const s of F.sites){assert(Math.hypot(s.x-36,s.z-8)-s.radius>2000);assert.equal(F.at(s.x,s.z).kind,s.kind);assert(C.heightAt(s.x,s.z)>C.SEA);}
 const s=F.sites[0];assert.equal(F.species(F.at(s.x+s.radius*.8,s.z)).length,0);assert.equal(F.species(F.at(s.x,s.z)).length,3);
});
test('new regions regenerate deterministically in existing worlds; edited chunks retain v4',()=>{
 const s=F.sites[0],cx=Math.floor(s.x/16)+3,cz=Math.floor(s.z/16),key=cx+','+cz;
 const a=C.genChunk(cx,cz,5);assert.deepEqual(a,C.genChunk(cx,cz,5));assert.notDeepEqual(a,C.genChunk(cx,cz,4));
 const old=C.genChunk(cx,cz,4),w=new C.World(undefined,{[key]:{g:'v4'}});assert.deepEqual(w.chunk(cx,cz),old);
 const untouched=new C.World(undefined,{});assert.deepEqual(untouched.chunk(cx,cz),C.genChunk(cx,cz,C.GEN));
 assert.deepEqual(C.genChunk(2,0,5),C.genChunk(2,0,4));
});
test('giant tree canopy crosses chunks with tall trunks and ancient ground cover',()=>{
 const s=F.sites[0];let tall=0,plants=0;
 for(let cz=Math.floor(s.z/16)-2;cz<=Math.floor(s.z/16)+2;cz++)for(let cx=Math.floor(s.x/16)-2;cx<=Math.floor(s.x/16)+2;cx++){
  const d=C.genChunk(cx,cz);for(let z=0;z<16;z++)for(let x=0;x<16;x++){const h=C.heightAt(cx*16+x,cz*16+z);for(let y=h+1;y<h+50;y++){const b=d[x+z*16+y*256];if(b===181&&y>h+25)tall++;if(b===849)plants++;}}
 }assert(tall>0);assert(plants>0);
});
test('all eight beasts have distinct models, high damage and passive herbivores',()=>{
 const B=require('../src/client/world/ancient-beasts.js').create(x=>x,q=>[q,[...q.slice(0,3),-q[3],...q.slice(4)]]);
 assert.equal(Object.keys(B).length,8);assert(B.brontosaur.h>15);assert(B.tyrannosaur.h>=10);assert(B.greatBear.h>5);for(const b of Object.values(B)){assert(b.dmg>=9&&b.day);assert(b.geo.length>3);assert(b.geo.flat().every(v=>typeof v!=='number'||Number.isFinite(v)));}
 for(const k of ['triceratops','brontosaur','parasaur'])assert(!B[k].hostile&&B[k].retaliates);
});
