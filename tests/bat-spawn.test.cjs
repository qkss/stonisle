const assert=require('node:assert/strict'),A=require('../src/client/world/air-combat.js');
function fixture(){
 const cells=new Map(),world={edits:{},get:(x,y,z)=>cells.get(`${x},${y},${z}`)??(y===14?3:0)};
 const put=(x,y,z,id,edit=false)=>{cells.set(`${x},${y},${z}`,id);if(edit)(world.edits[(x>>4)+','+(z>>4)]||={})[(x&15)+(z&15)*16+y*256]=id;};
 return {world,put,env:{world,heightAt:()=>30,solid:id=>id===3,see:id=>id===50,isBed:id=>id===66,torches:{},fires:[],players:[]}};
}
let f=fixture();const can=()=>A.batSpawnAllowed(.5,10.5,.5,f.env);
assert(can(),'dark natural cave remains eligible');
f.env.heightAt=()=>10;assert(!can(),'roofed surface house is not a natural cave');
f=fixture();f.env.torches.t={x:4,y:10,z:0};assert(!can(),'placed torch excludes nearby spawn');
f=fixture();f.put(4,10,0,59);assert(!can(),'actual lamp blocks work without GPU emitters');
f=fixture();f.env.fires=[[4.5,10.7,.5]];assert(!can(),'burning campfire excludes spawn');f.env.fires=[];assert(can(),'extinguished fire does not exclude');
f=fixture();f.env.players=[{x:4,y:9,z:.5,held:24}];assert(!can(),'held light excludes spawn');
f=fixture();f.env.torches.t={x:4,y:10,z:0};for(let y=8;y<14;y++)for(let z=-3;z<=3;z++)f.put(2,y,z,3);assert(can(),'opaque intervening wall shields separate dark cave');
f=fixture();f.put(0,14,0,3,true);f.put(-2,10,0,3);f.put(2,10,0,3);assert(!can(),'constructed roof with enclosing walls protects house');
f=fixture();f.put(-2,10,0,3,true);f.put(2,10,0,3,true);assert(!can(),'underground constructed room with natural roof protected');
f=fixture();f.put(3,10,0,66);assert(!can(),'visible bed claims underground home');
f=fixture();f.put(-2,10,0,3);f.put(2,10,0,3);f.put(1,10,0,0,true);assert(can(),'mined air edits and natural cave walls do not claim entire cave');
f=fixture();f.env.torches.t={x:9,y:10,z:0};assert(can(),'outside eight-block light radius remains eligible');
// Execute the real natural-spawn entry, ensuring the new rule is used and guests never spawn.
const vm=require('node:vm'),fs=require('node:fs'),src=fs.readFileSync('src/client/core/game.js','utf8');
const random=Object.create(Math);random.random=()=>.9;
const world={edits:{},get:(x,y,z)=>y===25?3:0};
const c={camera:{position:{x:0,y:21.6,z:0}},EYE:1.6,window:{},Math:random,p:{x:0,y:20,z:0},mobs:[],Core:{heightAt:()=>40,biomeAt:()=>0,see:()=>false,isBed:()=>false},world,covered:()=>true,solid:id=>id===3,FOES:{bat:{},sentinel:{}},AIR:0,AirCombat:A,placedTorches:{records:{}},selectedItem:()=>0,spawnAt(type,x,y,z){c.mobs.push({type,x,y,z});}};
vm.createContext(c);vm.runInContext(src.slice(src.indexOf('  function spawnDrifter()'),src.indexOf('  function drift(')),c);
c.spawnDrifter();assert.equal(c.mobs.length,3,'natural cave produces bats');
c.mobs=[];c.placedTorches.records.t={x:6,y:22,z:6};c.spawnDrifter();assert.equal(c.mobs.length,0,'real spawn loop rejects illuminated candidates');
c.placedTorches.records={};c.window.Net={guest:true};c.spawnDrifter();assert.equal(c.mobs.length,0,'guest never generates natural creatures');
console.log('Bat spawning: natural caves, homes, actual light sources, occlusion and authoritative real spawn loop passed');
