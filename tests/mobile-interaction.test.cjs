const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('src/client/core/game.js','utf8');
const code=src.slice(src.indexOf('  function place({'),src.indexOf('  // ---- 动物：'));
let target=true,dropped=0,opened=0;
const ctx={window:{Home:{interact:()=>{if(target){opened++;return true;}return false;}}},selectedItem:()=>17,aim:()=>({x:0,y:0,z:0}),world:{get:()=>76},hotbarActive:true,throwableTool:()=>true,throwHeld:()=>dropped++,renderHP(){},renderBar(){},saveSoon(){},swing:0};
vm.createContext(ctx);vm.runInContext(code,ctx);
ctx.place({screenTap:true});assert.equal(opened,1);assert.equal(dropped,0);
target=false;ctx.place({screenTap:true});assert.equal(dropped,0);
ctx.place();assert.equal(dropped,1); // Existing desktop placement shortcut is retained.
console.log('Held tool: target interaction wins; empty mobile tap never drops; desktop shortcut retained.');
