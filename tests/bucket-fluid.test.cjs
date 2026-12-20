const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('src/client/world/farm.js','utf8');
const use=source.slice(source.indexOf('  function use(h, id)'),source.indexOf('    if (!h) return false;',source.indexOf('  function use(h, id)')))+'return false;}';
let fluid=5,changes=[],swaps=[],scoops=[],messages=[];
const ctx={window:{},Core:{LAVA:287,PASS:new Set([5,287])},WATER:5,FILL:{106:107,108:109},POUR:{107:106,109:108,839:108},game:{inv:{106:1,108:1,107:1,109:1,839:1},herbState:{crops:{}},setBlock:(...a)=>changes.push(a),scoop:(...a)=>scoops.push(a)},waterAhead:()=>[1,2,3],get:()=>fluid,swap:(...a)=>swaps.push(a),wick:t=>messages.push(t),key:(...a)=>a.join(',')};
vm.createContext(ctx);vm.runInContext(use,ctx);
ctx.use(null,108);assert.deepEqual(swaps.pop(),[108,109]);assert.equal(changes.pop()[3],0);
fluid=287;ctx.use(null,108);assert.deepEqual(swaps.pop(),[108,839]);assert.equal(scoops.pop()[2],287);
const count=changes.length;ctx.use(null,106);assert.equal(changes.length,count);assert.match(messages.pop(),/iron bucket/);
fluid=0;ctx.use({x:1,y:2,z:3,n:[0,1,0]},839);assert.deepEqual(swaps.pop(),[839,108]);assert.equal(changes.pop()[3],287);
ctx.use({x:1,y:2,z:3,n:[0,1,0]},109);assert.deepEqual(swaps.pop(),[109,108]);assert.equal(changes.pop()[3],5);
fluid=3;const before=changes.length;ctx.use({x:1,y:2,z:3,n:[0,1,0]},839);assert.equal(changes.length,before);
console.log('Buckets: water/lava fill, wood restriction, fluid-specific pouring, empty return and blocked destination passed.');
// Exercise the real fluid targeting instead of stubbing it: flowing cells must not intercept a source.
const waterAhead=source.slice(source.indexOf('  function waterAhead()'),source.indexOf('\n  function use(h, id)'));
let wall=false;
const target={Core:{LAVA:287,PASS:new Set()},WATER:5,REACH:4.5,
 game:{p:{x:.5,y:1,z:3.5},eye:.5,lookDir:()=>[0,0,-1],world:{water:{renderInfo:(x,y,z)=>({source:z===0}),height:()=>.88}}},
 get:(x,y,z)=>wall&&z===2?3:y===1&&z>=0&&z<=2?5:0};
vm.createContext(target);vm.runInContext(waterAhead,target);
assert.deepEqual(Array.from(target.waterAhead()),[0,1,0],'前面的流水不能截走对源头的舀取');
wall=true;assert.equal(target.waterAhead(),null,'不能隔墙舀水');wall=false;
target.game.p.y=1.9;assert.equal(target.waterAhead(),null,'不能舀到水面上方空气');
console.log('Bucket targeting: skips flow to reach source, respects walls and liquid surface.');
target.game.p.y=1;
target.game.world.water.renderInfo=()=>({source:false});
assert.deepEqual(Array.from(target.waterAhead()),[0,1,2],'可见流水没有射线内源头时仍能舀水');
target.game.p.y=1.9;
assert.equal(target.waterAhead(),null,'流水上方空气不能舀取');
console.log('Bucket targeting: visible flowing water can fill a bucket without requiring the hidden source.');
