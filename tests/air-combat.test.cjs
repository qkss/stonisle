const assert=require('node:assert/strict'),A=require('../src/client/world/air-combat.js');
const flier=()=>({type:{fly:true,hostile:true}});
for(const helmet of [43,127,151]){
 const m=flier(),q={id:'guest',helmet};
 assert(A.deterred(m,q));assert.equal(A.damage(m.type,q,10),2);
 A.provoke(m,q);assert(!A.deterred(m,q));assert.equal(A.damage(m.type,q,10),2);
 assert(A.deterred(m,{id:'other',helmet}),'retaliation is player-specific');
}
for(const helmet of [0,40,121,120])assert(!A.deterred(flier(),{helmet}));
const m=flier(),q={held:24};assert(A.deterred(m,q));assert.equal(A.damage(m.type,q,10),10);
A.provoke(m,q);assert(!A.deterred(m,q),'switching to torch cannot cancel retaliation');
const untouched=flier();A.provoke(untouched,null);assert(A.deterred(untouched,q),'environment does not provoke player');
assert(!A.deterred({type:{swim:true}},{held:24,helmet:43}));
assert.equal(A.damage({swim:true},{helmet:43},10),10);
assert.equal(A.damage({fly:true},{helmet:43},1),.2,'small hits remain reduced');
console.log('Air combat: torch/helmet deterrence, per-player retaliation, 80% damage reduction and ground/water exclusions passed.');
// Run the real movement/attack loop: dive cycles must not bypass protection.
const fs=require('node:fs'),vm=require('node:vm'),src=fs.readFileSync('src/client/core/game.js','utf8');
const context={placedTorches:{records:{}},AirCombat:A,TORCH:24,MEAT:30,WATER:5,AIR:0,dayK:1,Core:{PASS:new Set()},world:{get:()=>0},poseMob:()=>{},lunge:()=>0,covered:()=>true};
vm.createContext(context);vm.runInContext(src.slice(src.indexOf('  function drift('),src.indexOf('  function spawnFoe()')),context);
for(const cycle of [undefined,[0,2,0,5,6]]){
 for(const protection of [{held:24},{helmet:43}]){
  const enemy={type:{fly:true,hostile:true,day:true,fearsLight:true,wantsFood:true,cycle,speed:1,run:2,h:.3,dmg:5},x:.3,y:1,z:0,t:1,goal:[0,1,0],kx:0,kz:0,bite:0,sq:0,ph:0,mesh:{rotation:{}},mobMat:{emissive:{setRGB(){},setHex(){}}}};
  const player={x:0,y:0,z:0,...protection};let bites=0;
  context.drift(enemy,.1,player,()=>bites++);assert.equal(bites,0);
  A.provoke(enemy,player);enemy.cy=1.1;
  context.drift(enemy,.1,player,()=>bites++);assert.equal(bites,1,'provoked flier retaliates despite torch/headgear and food preference');
 }
}
console.log('Actual flying AI: standard chase and dive cycles respect deterrence and retaliation.');

const bat={type:{fly:true,fearsLight:true},x:2,y:1,z:0};
const torches={'0,0,0':{x:0,y:0,z:0}};
const goal=A.torchEscape(bat,.2,torches,()=>true);
assert(goal&&goal[0]>bat.x,'bat actively escapes placed torch');
assert.equal(A.torchEscape({...bat,lightScan:0},.2,torches,()=>false),null,'walls block flame detection');
assert.equal(A.torchEscape(bat,.3,{},()=>true),null,'removing torch releases fear');
const enemy={type:{fly:true,hostile:true,fearsLight:true,day:true,speed:1,run:4,h:.3,dmg:1},x:2,y:1,z:0,t:5,goal:[0,1,0],kx:0,kz:0,bite:0,sq:0,ph:0,mesh:{rotation:{}},mobMat:{emissive:{setRGB(){},setHex(){}}}};
context.placedTorches.records=torches;
context.drift(enemy,.1,{x:0,y:0,z:0},()=>assert.fail('fleeing bat must not bite'));
assert(enemy.x>2,'new wall torch interrupts existing approach immediately');
const provoked={...enemy,x:.3,y:1,z:0,t:1,bite:0,goal:[0,1,0]},target={x:0,y:0,z:0};
A.provoke(provoked,target);let retaliation=0;context.drift(provoked,.1,target,()=>retaliation++);
assert.equal(retaliation,1,'placed torches do not cancel retaliation after player attack');
const blocked={type:{fly:true,fearsLight:true},x:2,y:1,z:0};
assert.equal(A.torchEscape(blocked,.2,torches,(x)=>x>1),null,'intervening solid wall blocks torch deterrence');
const hysteresis={type:{fly:true,fearsLight:true},x:9,y:.7,z:.5};
assert.equal(A.torchEscape(hysteresis,.2,torches,()=>true),null,'unafraid bat outside eight-block radius does not flee');
hysteresis.lightFleeing=true;hysteresis.lightScan=0;
assert(A.torchEscape(hysteresis,.2,torches,()=>true),'fleeing continues to ten blocks to prevent oscillation');
console.log('Placed torch retaliation exception, wall occlusion and escape hysteresis passed.');
