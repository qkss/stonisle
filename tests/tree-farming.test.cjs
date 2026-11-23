const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),Trees=require('../src/client/world/tree-species'),Core=require('../src/client/core/core');
const blocks=new Map(),key=(x,y,z)=>[x,y,z].join(','),state={},inv={},get=(x,y,z)=>blocks.get(key(x,y,z))||0,set=(x,y,z,id)=>blocks.set(key(x,y,z),id);
const c={TreeSpecies:Trees,Core,Home:{state},game:{world:{get},time:0,playing:true,inv,setBlock:set,setBlocks:edits=>edits.forEach(e=>set(...e)),give:(id,n=1)=>inv[id]=(inv[id]||0)+n,renderBar(){},saveNow(){}},Lang:{say(){}},setInterval(){}};c.window=c;vm.runInNewContext(fs.readFileSync('src/client/world/tree-farming.js','utf8'),c);
for(const d of Trees.list){blocks.clear();state.plantedTrees={};c.game.time=0;inv[d.seed]=1;set(0,40,0,98);assert(c.TreeFarming.plant({x:0,y:40,z:0,n:[0,1,0]},d.seed));assert.equal(inv[d.seed],0);assert.equal(get(0,41,0),d.seed);
 c.game.time=d.seconds*.3;c.TreeFarming.tick();assert.equal(get(0,41,0),d.stages[1]);c.game.time=d.seconds*.6;c.TreeFarming.tick();assert.equal(get(0,41,0),d.stages[2]);
 const edits=Trees.blueprint(d,0,41,0),obstacle=edits.find(e=>e[1]>41);set(...obstacle.slice(0,3),3);c.game.time=d.seconds;c.TreeFarming.tick();assert.equal(get(...obstacle.slice(0,3)),3);assert.equal(get(0,41,0),d.stages[2]);set(...obstacle.slice(0,3),0);c.TreeFarming.tick();for(const e of edits)assert.equal(get(...e.slice(0,3)),e[3]);assert.equal(Object.keys(state.plantedTrees).length,0);
}
c.Net={guest:true};inv[800]=1;set(0,40,0,98);set(0,41,0,0);c.TreeFarming.plant({x:0,y:40,z:0,n:[0,1,0]},800);assert.equal(get(0,41,0),0);assert.equal(inv[800],1);
console.log('11 species: planting costs, 30/60% stages, blocked growth preservation, correct mature species and guest authority passed.');
c.Net={guest:false};blocks.clear();state.plantedTrees={};c.game.time=0;inv[800]=3;
for(const x of [0,2,8])set(x,40,0,98);
c.TreeFarming.plant({x:0,y:40,z:0,n:[0,1,0]},800);
c.TreeFarming.plant({x:2,y:40,z:0,n:[0,1,0]},800);
assert.equal(get(2,41,0),0,'Nearby sapling rejected');assert.equal(inv[800],2,'Rejected planting does not consume sapling');
c.TreeFarming.plant({x:8,y:40,z:0,n:[0,1,0]},800);assert.equal(get(8,41,0),800,'Eight blocks is permitted');
console.log('Sapling spacing and inventory preservation passed.');
