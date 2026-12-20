const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const Core=require('../src/client/core/core'),ContainerTransfer=require('../src/shared/container-transfer');
const elements=new Map(),intervals=[],timeouts=[];
class Element{
 constructor(){this.children=[];this.queries={};this.style={};}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 querySelector(s){return this.queries[s] ||= new Element();}
 get firstElementChild(){return this.children[0] ||= new Element();}
 setAttribute(){}addEventListener(){}focus(){}
}
const document={createElement:()=>new Element(),body:new Element(),getElementById:id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);}};
const world=new Core.World(()=>new Uint16Array(Core.CH*Core.CH*Core.H));
for(let y=40;y<42;y++)for(let x=0;x<2;x++)world.set(x,y,0,196);
const game={world,inv:{8:64,3:32},p:{x:.5,y:40,z:2},give(id,n){this.inv[id]=(this.inv[id]||0)+n;},icon:()=>'',renderBar(){},saveNow(){},furnaceModal(){}};
let bag;
const StationInventory={create(host,options){bag=options;return {render(){},reset(){}};},bindStack(el,action,source){el.take=action;el.source=source;},dropTarget(el,handler){el.drop=handler;}};
const ctx={window:{},game,Core,ContainerTransfer,StationInventory,document,location:{search:'?preview=materials'},URLSearchParams,localStorage:{getItem:()=>null},Lang:{display:id=>String(id)},setInterval:f=>intervals.push(f),setTimeout:f=>timeouts.push(f)};
vm.runInNewContext(fs.readFileSync('src/client/world/home.js','utf8'),ctx);const home=ctx.window.Home,grid=()=>document.getElementById('chestGrid').children;
home.openChest({x:1,y:41,z:0});assert.equal(grid().length,108);assert.match(document.getElementById('chestHint').textContent,/108/);
// Bag-to-last-slot drag, then half-stack long press.
assert.equal(grid()[107].drop(8,64,{kind:'bag'}),64);game.inv[8]-=64;while(timeouts.length)timeouts.shift()();
assert.equal(home.state.chestSlots['1,41,0'][26].n,64);grid()[107].take(true);assert.equal(game.inv[8],32);assert.equal(home.state.chestSlots['1,41,0'][26].n,32);
// Drag between partitions persists the exact physical source/destination.
const source=grid()[107].source;const moved=grid()[0].drop(8,32,source);source.remove(moved);source.refresh();while(timeouts.length)timeouts.shift()();
assert.equal(home.state.chestSlots['0,40,0'][0].n,32);assert.equal(home.state.chestSlots['1,41,0'][26],null);
home.closeChest();home.openChest({x:0,y:40,z:0});assert.equal(grid().length,108);assert.equal(grid()[0].source.get().n,32);
// Removing a member while another remains open makes stale actions inert.
const oldAction=grid()[0].take;world.set(1,41,0,0);home.dug({x:1,y:41,z:0},196);oldAction(false);assert.equal(game.inv[8],32);
intervals.at(-1)();assert.equal(grid().length,27);assert.equal(home.state.chestSlots['0,40,0'][0].n,32);
world.set(0,41,0,0);home.dug({x:0,y:41,z:0},196);intervals.at(-1)();assert.equal(grid().length,54);
bag.onSelect(3,16);assert.equal(game.inv[3],16);grid()[0].take(false);assert.equal(game.inv[8],64);
console.log('Client merged chest 54/108-slot view, half stacks, cross-partition drag, reopening and live splitting passed');
