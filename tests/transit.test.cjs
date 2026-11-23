const assert=require('node:assert/strict'),T=require('../src/client/machines/transit-core.js');
const world=new Map(),set=(x,y,z,id)=>world.set([x,y,z].join(','),id),get=(x,y,z)=>world.get([x,y,z].join(','))||0;
set(0,10,-5,601);let r=T.trace(get,{x:0,y:10,z:0},0,16);assert.equal(r.segments.length,2);assert.equal(r.segments[0].length,5);assert.equal(r.segments[1].length,16);assert.equal(r.segments[1].dir,1);assert.ok(r.cells.some(p=>p[0]===16&&p[2]===-5));assert.ok(!r.cells.some(p=>p.join(',')==='0,10,-5'));
set(5,10,-5,603);r=T.trace(get,{x:0,y:10,z:0},0,16);assert.ok(r.segments.length<=16);assert.equal(r.truncated,true);
world.clear();for(const [x,y,z] of [[0,10,0],[0,10,-1],[1,10,-1],[2,11,-1]])set(x,y,z,610);
assert.equal(T.next(get,{x:0,y:10,z:0},null,0).z,-1);assert.equal(T.next(get,{x:0,y:10,z:-1},'0,10,0',0).x,1);assert.equal(T.next(get,{x:1,y:10,z:-1},'0,10,-1',1).y,11);
assert.ok(T.clear(get,.5,10,.5));set(0,11,0,3);assert.equal(T.clear(get,.5,10,.5),false);
for(const id of [600,601,602,603,604,605,610])assert.ok(T.parts(id,get,0,10,0).flat().every(Number.isFinite));
console.log('Transit: full-range relay turning, relay preservation/cycle termination, rail corners/slopes, obstacle clearance and model coordinates passed');

world.clear();set(0,10,0,610);set(0,10,1,610);set(1,10,0,610);const curved=T.parts(610,get,0,10,0),steel=curved.filter(q=>q[6]===123);assert.equal(steel.length,96);assert.ok(new Set(steel.map(q=>q[8].toFixed(3))).size>10,'curve has continuous changing tangents');assert.ok(curved.every(q=>q[6]!==65),'rail never uses quartz');console.log('Rail geometry: curved tangents, twin steel rails and separate tread surfaces passed');

// Side neighbours must not turn a straight track into a series of corners.
world.clear();for(let z=-5;z<=5;z++)for(const x of [0,1])set(x,10,z,610);
for(let z=-4;z<=4;z++)for(const x of [0,1]){const p={x,y:10,z};assert.deepEqual(T.ends(get,p).map(q=>q.dir),[0,2]);assert(T.links(get,p).every(q=>q.x===x));const rails=T.parts(610,get,x,10,z).filter(q=>q[6]===123);assert.equal(new Set(rails.map(q=>Math.abs(q[8]).toFixed(4))).size,1);}
// T junction: side spur is not a switch and cannot enter a visually straight rail.
world.clear();for(let z=-3;z<=3;z++)set(0,10,z,610);set(1,10,0,610);set(2,10,0,610);
assert.deepEqual(T.links(get,{x:0,y:10,z:0}).map(q=>q.dir),[0,2]);assert(!T.links(get,{x:1,y:10,z:0}).some(q=>q.x===0));
// Run ten complete laps; geometry must remain unchanged and movement follows
// precisely the two ends used to render every corner.
world.clear();const loop=[];for(let x=0;x<=8;x++)for(const z of [0,6]){set(x,10,z,610);loop.push({x,y:10,z});}for(let z=1;z<6;z++)for(const x of [0,8]){set(x,10,z,610);loop.push({x,y:10,z});}
const beforeLoop=JSON.stringify(loop.map(p=>T.parts(610,get,p.x,p.y,p.z)));let p={x:0,y:10,z:0},previous='1,10,0',heading=2;
for(let n=0;n<loop.length*10;n++){const q=T.next(get,p,previous,heading);assert(q,'closed loop must never lose its exit');assert(T.ends(get,p).some(e=>T.key(e)===T.key(q)));assert(T.links(get,q).some(e=>T.key(e)===T.key(p)));const c={node:p,next:q,previous,heading};for(const t of [0,.25,.5,.75,.999])assert(Object.values(T.pose(get,c,t)).every(Number.isFinite));previous=T.key(p);p={x:q.x,y:q.y,z:q.z};heading=q.dir;}
assert.equal(T.key(p),'0,10,0');assert.equal(JSON.stringify(loop.map(p=>T.parts(610,get,p.x,p.y,p.z))),beforeLoop);
console.log('Rail regression: adjacent parallel lines, non-switch T junction and ten complete laps preserve rendered connections');
// Chunk rebuild/unload at boundaries must produce the same rail geometry.
const Core=require('../src/client/core/core'),w=new Core.World(()=>new Uint16Array(Core.CH*Core.CH*Core.H));
for(let z=12;z<=20;z++)for(const x of [15,16])w.set(x,72,z,610);
const geometry=()=>[Core.meshChunk(w,0,0).solid,Core.meshChunk(w,1,0).solid,Core.meshChunk(w,0,1).solid,Core.meshChunk(w,1,1).solid].map(m=>JSON.stringify(m.pos));
const original=geometry();w.chunks.clear();assert.deepEqual(geometry(),original);w.set(14,72,15,610);geometry();w.set(14,72,15,0);assert.deepEqual(geometry(),original);
console.log('Rail mesh: boundary chunks survive unload/reload and adjacent rail edits');
world.clear();for(let x=-5;x<=5;x++)for(const z of [0,1])set(x,10,z,610);for(let x=-4;x<=4;x++)for(const z of [0,1])assert.deepEqual(T.ends(get,{x,y:10,z}).map(q=>q.dir),[1,3]);
console.log('Rail regression: horizontal parallel tracks retain east-west alignment');
{
 const cart={node:{x:0,y:10,z:0},steps:17,fall:{x:1.2,y:10,z:.5,vy:0},running:true};const get=(x,y,z)=>y===2?3:0;
 for(let i=0;i<100&&cart.fall;i++)T.fallStep(get,cart,.05);
 assert.equal(cart.node.y,3);assert.equal(cart.steps,17);assert.equal(cart.fall,null);assert.equal(cart.running,false);console.log('Gravity: cliff fall lands on ground without adding travel cells');
}
{
 const W=require('../src/shared/cart-work');const route=[];for(let x=0;x<=8;x++)route.push({x,y:5+Math.min(2,Math.max(0,x-3)),z:0});for(let z=1;z<=6;z++)route.push({x:8,y:7,z});for(let x=7;x>=0;x--)route.push({x,y:5+Math.min(2,Math.max(0,x-3)),z:6});for(let z=5;z>0;z--)route.push({x:0,y:5,z});
 const world=new Map(route.map(p=>[T.key(p),610])),memory={};const get=(x,y,z)=>world.get([x,y,z].join(','))||0;for(const p of route)memory[T.key(p)]=T.ends(get,p);get.railEnds=p=>memory[T.key(p)];const initial=new Map(route.map(p=>[T.key(p),JSON.stringify(T.parts(610,get,p.x,p.y,p.z))]));const c=W.normalize({slots:[{id:610,n:64},null,null,null],workVersion:1});
 for(let step=1;step<=route.length*10;step++){const at=step%route.length,front=route[(at+1)%route.length],rear=route[(at+route.length-1)%route.length];if(!world.has(T.key(front))){assert(W.work(c,0,{id:610,n:1},[]));world.set(T.key(front),610);}if(world.has(T.key(rear))){assert(W.work(c,3,null,[{id:610,n:1}]));world.delete(T.key(rear));}for(const p of route)if(world.has(T.key(p)))assert.equal(JSON.stringify(T.parts(610,get,p.x,p.y,p.z)),initial.get(T.key(p)));assert.equal(world.size+c.slots.reduce((n,v)=>n+(v?.id===610?v.n:0),0),92);const node=route[at],next=memory[T.key(node)].find(p=>T.key(p)===T.key(front));for(const t of [0,.25,.5,.75,1])assert(Object.values(T.pose(get,{node,previous:T.key(rear),next,heading:next.dir},t)).every(Number.isFinite));}
 console.log('Active rail recycle: ten laps with corners/slopes preserve every remaining rail shape and all 92 rails');
}
{
 const W=require('../src/shared/cart-work');const path=[];for(let x=0;x<=8;x++)path.push({x,y:10,z:0});for(let z=1;z<=6;z++)path.push({x:8,y:10,z});for(let x=7;x>=0;x--)path.push({x,y:10,z:6});for(let z=5;z>0;z--)path.push({x:0,y:10,z});const blocks=new Map(path.map(p=>[T.key(p),610])),get=(x,y,z)=>blocks.get([x,y,z].join(','))||0;let protectedCorners=0;
 for(let step=0;step<path.length*10;step++){const i=step%path.length,node=path[i],prev=path[(i+path.length-1)%path.length],next=T.next(get,node,T.key(prev));const c={node,previous:T.key(prev),next,heading:next.dir};const target=W.target(c,2);if(get(target.x,target.y,target.z)===610){assert(T.sideTargetsRoute(get,c,target));protectedCorners++;}else assert(!T.sideTargetsRoute(get,c,target));}
 assert.equal(protectedCorners,40);console.log('Farm loop: all four inside corners protected for ten laps; side harvest cannot collect the running track');
}
