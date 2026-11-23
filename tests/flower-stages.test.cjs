const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),Core=require('../src/client/core/core');
const ctx={document:{},Core,localStorage:{getItem:()=>null},addEventListener(){},setInterval(){}};ctx.window=ctx;vm.runInNewContext(fs.readFileSync('src/client/world/farm.js','utf8'),ctx);
for(const [id,stages] of Object.entries(Core.FLOWER_STAGES)){
 assert.equal(stages[0],760);assert.equal(stages[1],Core.FLOWER_BUDS[id]);assert.equal(stages[3],+id);assert.equal(new Set(stages).size,4);
 for(const [f,index] of [[0,0],[.2999,0],[.3,1],[.5999,1],[.6,2],[.9999,2],[1,3]])assert.equal(ctx.Farm.stage(+id,f),stages[index]);
 for(const stage of stages){assert(Core.BLOCKS[stage]);assert(Core.PASS.has(stage));}
}
assert.equal(ctx.Farm.stage(119,0),99);assert.equal(ctx.Farm.stage(119,.6),761);
assert.equal(ctx.Farm.stage(143,.3),760);assert.equal(ctx.Farm.stage(143,1),143);
console.log('Eight flowers: leaf/bud/single/cluster stage boundaries; fruits retain existing stages.');
