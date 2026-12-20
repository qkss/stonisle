const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('src/client/world/blast.js','utf8');
const segment=source.slice(source.indexOf('  let burnT ='),source.indexOf('\n  function use(h, id)',source.indexOf('  let burnT =')));
let fluid=287,level=.88,hits=0,sounds=0,creative=false,splashes=0;const nodes={};
function element(){return {style:{setProperty(){}},classList:{toggle(){}},setAttribute(){},append(){},set id(v){nodes[v]=this;}};}
const game={playing:true,dead:false,observerMode:false,p:{x:.5,y:0,z:.5},world:{get:(x,y,z)=>y===0?fluid:0,lava:{height:()=>level}},hurt:()=>hits++,mobs:[]};
const ctx={lavaSplash:()=>splashes++,game,document:{hidden:false,createElement:element,body:{append(){}},head:{append(){}}},Core:{WATER:5},window:{CombatAudio:{burn:()=>sounds++}},LAVA:287,BURN_EVERY:.5,free:()=>creative};vm.createContext(ctx);vm.runInContext(segment,ctx);
ctx.tickLava(.05);assert.equal(hits,1);assert.equal(sounds,1);for(let i=0;i<20;i++)ctx.tickLava(.05);assert(hits>=2&&hits<=3);assert.equal(hits,sounds);assert(+nodes.lavaBurn.style.opacity>0);
assert.equal(splashes,hits);const splashCount=splashes;
fluid=0;for(let i=0;i<32;i++)ctx.tickLava(.05);assert.equal(+nodes.lavaBurn.style.opacity,0);assert.equal(splashes,splashCount);const stopped=hits;ctx.tickLava(.05);assert.equal(hits,stopped);
fluid=287;level=.05;ctx.tickLava(.05);assert.equal(hits,stopped);level=.88;creative=true;ctx.tickLava(.05);assert.equal(hits,stopped);
creative=false;game.observerMode=true;ctx.tickLava(.05);assert.equal(hits,stopped);game.observerMode=false;ctx.tickLava(.05);assert(hits>stopped);
fluid=5;const before=hits;ctx.tickLava(.05);assert.equal(hits,before);assert.equal(+nodes.lavaBurn.style.opacity,0);
console.log('Lava feedback: immediate and sustained hits, rate limiting, afterburn fade, shallow fluid, immunity and water extinguishing passed.');
