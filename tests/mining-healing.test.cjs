const assert=require('node:assert/strict'),{DamageStore}=require('../src/client/world/mining-rules.js');
const a={x:1,y:12,z:3};
// Partial mining heals at each world-clock day/night boundary, not throughout dusk.
const healing=new DamageStore();
assert.equal(healing.syncTime(380),false,'initial clock binds without deleting saved work');
healing.dig(a,3,0,1);assert.equal(healing.syncTime(389.99),false);assert(healing.get(a,3)>0);
assert.equal(healing.syncTime(390),true,'sunset heals unfinished blocks');assert.equal(healing.get(a,3),0);
healing.dig(a,3,0,1);assert.equal(healing.syncTime(390.01),false);assert(healing.get(a,3)>0,'new work after transition survives');
assert.equal(healing.syncTime(599.99),false);assert.equal(healing.syncTime(600),true,'sunrise heals');
healing.dig(a,3,0,1);assert.equal(healing.syncTime(1201),true,'sleep/time jumps across whole day also heal');
healing.dig(a,3,0,1);assert.equal(healing.syncTime(NaN),false);assert(healing.get(a,3)>0);
const loaded=new DamageStore(healing.records);assert.equal(loaded.syncTime(1201),false);assert(loaded.get(a,3)>0,'loading same clock preserves current-phase work');
assert.equal(loaded.syncTime(1590),true);assert.equal(Object.keys(loaded.records).length,0,'repaired state serializes empty');
console.log('Day/night healing: sunset, sunrise, same-phase work, skipped days and saved-state initialization passed');
// Execute the production time setter: same path serves host ticks, sleep and guest clock updates.
const vm=require('node:vm'),fs=require('node:fs'),source=fs.readFileSync('src/client/core/game.js','utf8');
const progress={style:{width:'20px'}},damage=new DamageStore();damage.syncTime(389);damage.dig(a,3,0,1);
let resets=0,syncs=0,saves=0;
const c={Number,time:389,DAY:600,blockDamage:damage,digKey:'1,12,3',digProgress:.5,
 miningFX:{reset(){resets++;},syncDamage(records){assert.equal(Object.keys(records).length,0);syncs++;}},$:()=>progress,saveSoon(){saves++;}};
vm.createContext(c);vm.runInContext(source.slice(source.indexOf('  function setWorldTime('),source.indexOf('  let attackCooldown=')),c);
c.setWorldTime(390);assert.equal(c.digKey,'');assert.equal(c.digProgress,0);assert.equal(progress.style.width,'0px');assert.equal(resets,1);assert.equal(syncs,1);assert.equal(saves,1);
c.setWorldTime(390.1);assert.equal(resets,1,'repeated network clock packets in same phase do not clear again');
damage.dig(a,3,0,1);c.setWorldTime(612);assert.equal(damage.get(a,3),0,'sleep skips to dawn and repairs');
assert(source.includes('set time(v) { setWorldTime(v); schedule(); }'),'guest authoritative clock uses same setter');
assert(source.includes('if(!(window.Net&&Net.guest))setWorldTime(time+dt);'),'only host advances time');
console.log('Production clock setter clears active UI/meshes, persists repairs, and shares host/guest time path');
