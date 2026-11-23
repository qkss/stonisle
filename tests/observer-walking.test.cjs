const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Core=require('../src/client/core/core');
const src=fs.readFileSync(require.resolve('../src/client/core/game.js'),'utf8');
const blocks=new Map(),get=(x,y,z)=>blocks.get(`${x},${y},${z}`)||0;
const ctx={Core,AIR:0,WATER:5,W:.25,PH:1.8,p:{x:.5,y:0,z:.5},world:{get},v:{x:0,y:0,z:0},keys:{},onGround:false,fallFrom:0,materialPreview:true,location:{search:'?wheatReview=1'},URLSearchParams,CustomEvent:class{},window:{dispatchEvent(){}}};
vm.createContext(ctx);
vm.runInContext(src.slice(src.indexOf('  const solid = id'),src.indexOf('  function move(a,d)')),ctx);
vm.runInContext(src.slice(src.indexOf('  let observerMode='),src.indexOf("  addEventListener('keydown',e=>",src.indexOf('  let observerMode='))),ctx);
for(const id of [68,77,430,834,837]){
 blocks.set('0,0,0',id);assert(vm.runInContext('hits()',ctx),`plant ${id} must block walking`);
}blocks.clear();blocks.set('0,0,0',837);ctx.p.y=2;assert(vm.runInContext('hits()',ctx),'Tall cactus blocks at upper height');
blocks.clear();blocks.set('0,2,0',1);vm.runInContext('toggleObserver()',ctx);assert.equal(vm.runInContext('observerMode',ctx),false);assert.equal(vm.runInContext('hits()',ctx),false,'Leaving observer inside solid finds clear position');
vm.runInContext('toggleObserver()',ctx);assert.equal(vm.runInContext('observerMode',ctx),true);
blocks.clear();ctx.p.y=0;blocks.set('0,0,0',62);assert.equal(vm.runInContext('hits()',ctx),false,'Open doors stay passable');
assert(Core.PASS.has(77),'Player collision does not change world generation PASS');
console.log('Observer toggling, safe exit, plant collisions and open doors passed');
