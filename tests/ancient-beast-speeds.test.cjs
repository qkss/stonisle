const assert=require('node:assert/strict');
const beasts=require('../src/client/world/ancient-beasts.js').create(parts=>parts,part=>[part]);
const ordered=['brontosaur','python','greatBear','triceratops','tyrannosaur','parasaur','sabertooth','raptor'];
for(let i=0;i<ordered.length;i++){
 const beast=beasts[ordered[i]];
 assert(beast.speed>0&&beast.speed<=beast.run,ordered[i]+' walks slower than it runs');
 if(i)assert(beast.speed>beasts[ordered[i-1]].speed,'species have distinct, size-appropriate patrol speeds');
}
assert.deepEqual(Object.fromEntries(Object.entries(beasts).map(([k,t])=>[k,t.run])),{
 sabertooth:5.3,greatBear:3.6,python:3.8,triceratops:4,raptor:6,tyrannosaur:4.5,brontosaur:2.7,parasaur:4
},'combat running balance stays unchanged');
console.log('Ancient species: distinct patrol speeds, valid walking/running relationship and unchanged combat speeds passed');
