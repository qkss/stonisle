const assert=require('node:assert/strict');
const Core=require('../src/client/core/core.js');
const F=require('../src/client/items/furnace-core.js');
for(const m of Object.values(Core.MINERALS)){assert.equal(Core.mineralDrop(m.block),m.id);assert(!Core.BLOCKS[m.id],'mineral items cannot be placed as raw blocks');}
assert.equal(Core.mineralDrop(3),3);
for(const [raw,ingot] of [[841,291],[842,292]]){const s=F.create();assert.equal(F.insert(s,'ore',raw,2),2);assert.equal(F.insert(s,'fuel',840,1),1);for(let i=0;i<8;i++)F.tick(s,1);assert.deepEqual(s.output,{id:ingot,n:2});assert.equal(s.ore,null);}
assert.equal(F.fuelValue(840),F.fuelValue(11),'legacy coal remains usable');
console.log('Mineral drops, non-placeable items, raw ore smelting and legacy coal passed');
