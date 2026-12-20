const assert=require('node:assert/strict'),C=require('../src/client/core/core.js');
assert(C.H>210);assert(C.heightAt(272,-968)>=150);
assert(C.heightAt(272,-968,3)<=58);
assert.equal(C.genChunk(2,0).length,16*16*64,'spawn keeps legacy generation');
assert.equal(C.heightAt(36,8),C.heightAt(36,8,3));
const w=new C.World();w.set(272,200,-968,3);assert.equal(w.get(272,200,-968),3);assert.equal(new C.World(C.genChunk,w.edits).get(272,200,-968),3);
let rare=0;for(let x=180;x<350;x++)for(let z=-1050;z<-880;z++){
 const h=C.heightAt(x,z),id=C.rareHerbAt(x,z,h,15);
 const low=C.rareHerbAt(x,z,60,15);assert(![352,353,354].includes(low));
 if([352,353,354].includes(id)){assert(h>=150);rare++;}
}
console.log('High mountains, legacy spawn and high-altitude save round-trip passed; rare sample',rare);
for(const [x,z,id] of [[-659,-1003,352],[-645,-1005,353]]){const h=C.heightAt(x,z);assert(h>=150);assert.equal(C.rareHerbAt(x,z,h,15,7),id);const d=C.genChunk(x>>4,z>>4,7);assert.equal(d[(x&15)+(z&15)*16+(h+1)*256],id,'old snow lotus actually generated on summit');}
