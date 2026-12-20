const assert=require('node:assert/strict');
const Core=require('../src/client/core/core.js');
const Flow=require('../src/client/world/water-flow.js');
const world=new Core.World(()=>new Uint16Array(Core.CH*Core.CH*Core.H));
world.set(4,20,4,Core.LAVA);world.set(5,20,4,Core.STONE);world.set(4,21,4,Core.STONE);
new Flow(world,{},undefined,undefined,{id:Core.LAVA,max:3});
const mesh=Core.meshChunk(world,0,0).solid;
const faces=[];
for(let i=0;i<mesh.pos.length;i+=12){
 const p=Array.from(mesh.pos.slice(i,i+12)),n=Array.from(mesh.nor.slice(i,i+3));faces.push({p,n});
}
assert(faces.some(({p,n})=>n[0]===-1&&p.every((v,i)=>i%3!==0||v===5)&&p.includes(21)),'岸壁朝向岩浆的完整侧面不能被剔除');
assert(faces.some(({p,n})=>n[1]===-1&&p.every((v,i)=>i%3!==1||v===21)),'岩浆上方方块底面保留');
for(const x of [15,16])world.set(x,20,4,Core.LAVA);
const edge=(cx,localX)=>{const m=Core.meshChunk(world,cx,0).solid,ys=[];for(let i=0;i<m.pos.length;i+=3)if(m.pos[i]===localX&&m.nor[i+1]===1&&m.uv[i/3*2]>82/Core.ATLAS_TILES&&m.uv[i/3*2]<83/Core.ATLAS_TILES)ys.push(m.pos[i+1]);return ys.sort();};
assert.deepEqual(edge(0,16),edge(1,0),'跨区块液面接缝一致');
console.log('Lava seams: bank walls, ceiling undersides and cross-chunk surfaces passed.');
