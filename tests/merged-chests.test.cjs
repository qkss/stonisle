const assert=require('node:assert/strict');
const Core=require('../src/client/core/core');
const SharedChests=require('../src/shared/shared-chests');
const empty=()=>new Core.World(()=>new Uint16Array(Core.CH*Core.CH*Core.H));
const group=(w,q)=>Core.chestGroup((...p)=>w.get(...p),...q);
for(const axis of [0,2])for(const rows of [1,2]){
 const w=empty(),cells=[];for(let y=0;y<rows;y++)for(let col=0;col<2;col++){const p=[15,40+y,15];p[axis]+=col;cells.push(p);w.set(...p,196);}
 const g=group(w,cells[0]);assert.equal(g.keys.length,rows*2);for(const p of cells)assert.deepEqual(group(w,p),g,'every block opens the same ordered inventory');
 const front=axis===0?2:0,geometry=[];for(const cx of [0,1])for(const cz of [0,1]){const m=Core.meshChunk(w,cx,cz).solid;for(let i=0;i<m.pos.length/3;i++){if(m.nor[i*3+front]===1){const tile=Math.floor(m.uv[i*2]*Core.ATLAS_TILES);if(tile===Core.WOODS[1].chestTile)geometry.push([m.uv[i*2]*Core.ATLAS_TILES-tile,m.uv[i*2+1]]);}}}
 assert(geometry.length,'merged chest has a front across chunk boundaries');assert(geometry.some(([u])=>Math.abs(u-.5)<.0001),'front texture has a shared midpoint instead of two latches');if(rows===2)assert(geometry.some(([,v])=>Math.abs(v-.5)<.0001),'upper and lower chest share one texture');
}
for(const coords of [ [[0,40,0],[1,40,0],[2,40,0]], [[0,40,0],[1,40,0],[0,41,0]], [[0,40,0],[0,41,0]], [[0,40,0],[1,40,0],[0,40,1],[1,40,1]] ]){
 const w=empty();for(const p of coords)w.set(...p,76);for(const p of coords)assert.equal(group(w,p).keys.length,1,'invalid components stay single');
}
const w=empty();w.set(0,40,0,76);w.set(1,40,0,196);assert.equal(group(w,[0,40,0]).keys.length,1,'different woods never merge');
// Stable 27-slot partitions preserve inventory through merge, concurrent claims,
// splitting and an old drag landing after topology changed.
const boxes=new SharedChests(),p={x:.5,y:40,z:1},keys=['0,40,0','1,40,0','0,41,0','1,41,0'];for(const k of keys)w.set(...k.split(',').map(Number),196);
let op=0;const tx=(who,q)=>boxes.transact(who,{op:String(++op),key:keys[0],...q},p,(...a)=>w.get(...a));
for(let i=0;i<4;i++)assert.equal(tx('alice',{action:'deposit',id:8+i,n:64,index:i*27,group:keys}).n,64);
assert.equal(tx('bob',{key:keys[3],action:'move',id:8,n:32,index:0,target:107,group:keys}).n,32);
let r=tx('alice',{action:'withdraw',id:8,n:32,index:107,group:keys});assert.equal(r.n,32);assert.equal(tx('bob',{action:'withdraw',id:8,n:32,index:107,group:keys}).n,0);
const packed=tx('bob',{key:keys[3],action:'pack'});assert.equal(packed.items.reduce((n,v)=>n+v.n,0),64);w.set(1,41,0,0);
assert.equal(tx('alice',{action:'withdraw',id:8,n:32,index:0,group:keys}).ok,false,'stale group rejected');
const h=boxes.home();assert.equal(Object.values(h.chests).flatMap(Object.values).reduce((a,b)=>a+b,0),160,'all remaining three partitions preserved');
w.set(0,41,0,0);const pair=group(w,[0,40,0]).keys;assert.equal(pair.length,2);assert.equal(tx('bob',{action:'withdraw',id:9,n:64,index:27,group:pair}).n,64);
console.log('Merged chest layouts, continuous mesh UV, 108 slots, split conservation and stale-drag guards passed');
