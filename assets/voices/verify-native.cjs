const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const dir=__dirname,context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(dir,'manifest.js'),'utf8'),context);
const manifest=context.window.VOICES,lines=JSON.parse(execFileSync('node',[path.join(dir,'lines.js')],{encoding:'utf8'}));
for(const who of ['wick','narrator'])for(const text of lines[who]){
 const clip=manifest[who][text];assert(clip,'Missing '+who+' line: '+text);
 assert(clip[0].startsWith('wick-native/'),'Old voice: '+text);assert(clip[1]>0);
 assert(fs.statSync(path.join(dir,clip[0])).size>1000);
}
assert(manifest.wick['Good job! Here is a bed for you.']);
assert(manifest.wick['Put your bed in your home.']);
console.log(`${lines.wick.length} Wick + ${lines.narrator.length} item entries verified; all use native Wick.`);
