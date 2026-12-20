const Transfer=require('./container-transfer');
const Core=require('../client/core/core');
// Server-owned slot state. Whole-home snapshots may seed new chests, never overwrite transactions.
class SharedChests {
 constructor(home={}){this.session=require("node:crypto").randomUUID();this.version=0;this.boxes=new Map();this.results=new Map();this.publish(home);}
 publish(home={}){for(const [key,items] of Object.entries(home.chests||{})){
  if(this.boxes.has(key)||! /^-?\d+,\d+,-?\d+$/.test(key))continue;
  const saved=home.chestSlots?.[key],valid=v=>v&&Number.isInteger(v.id)&&v.id>0&&v.id<1024&&Number.isSafeInteger(v.n)&&v.n>0;
  const slots=Array.from({length:27},(_,i)=>valid(saved?.[i])?{...saved[i]}:null),totals={};
  for(const v of slots)if(v)totals[v.id]=(totals[v.id]||0)+v.n;
  if(!saved||Object.keys({...totals,...items}).some(id=>(totals[id]||0)!==(items[id]||0))){slots.fill(null);let i=0;for(const [id,n] of Object.entries(items)){if(i<27&&valid({id:+id,n}))slots[i++]={id:+id,n};}}
  this.boxes.set(key,{key,slots,rev:0});
 }}
 home(signs={}){const chests={},chestSlots={};for(const [key,c] of this.boxes){if(c.removed)continue;const items={};for(const v of c.slots)if(v)items[v.id]=(items[v.id]||0)+v.n;chests[key]=items;chestSlots[key]=c.slots;}return {signs,chests,chestSlots,chestSession:this.session,chestVersion:++this.version};}
 transact(who,q,p,getBlock){const token=who+':'+q.op;if(typeof q.op!=='string'||q.op.length>100)return {ok:false,n:0};if(this.results.has(token))return this.results.get(token);
  let c=this.boxes.get(q.key),r={ok:false,n:0};const xyz=typeof q.key==='string'&&/^-?\d+,\d+,-?\d+$/.test(q.key)?q.key.split(',').map(Number):null;
  if(xyz&&p&&!p.dn&&Math.hypot(p.x-xyz[0]-.5,p.y-xyz[1],p.z-xyz[2]-.5)<7){
   if(!c){c={key:q.key,slots:Array(27).fill(null),rev:0};this.boxes.set(q.key,c);}
   if(!c.removed){
    const keys=q.action!=='pack'&&getBlock?Core.chestGroup(getBlock,...xyz).keys:[q.key];
    // A topology change while a player drags must not retarget their slot.
    if(q.group&&(!Array.isArray(q.group)||q.group.join('|')!==keys.join('|'))){this.results.set(token,r);return r;}
    const members=keys.map(key=>{let box=this.boxes.get(key);if(!box){box={key,slots:Array(27).fill(null),rev:0};this.boxes.set(key,box);}return box;});
    if(members.some(box=>box.removed)){this.results.set(token,r);return r;}
    const slots=members.flatMap(box=>box.slots);
    const count=Number.isSafeInteger(q.n)&&q.n>0?Math.min(q.n,slots.length*64):0,i=q.index,v=slots[i];let n=0,items=[];
    if(q.action==='read')r={ok:true,n:0};
    else if(q.action==='deposit'&&Number.isInteger(q.id)&&q.id>0&&q.id<1024)n=Transfer.insert(slots,q.id,count,{target:Number.isInteger(i)?i:-1});
    else if(q.action==='withdraw'&&v&&v.id===q.id){n=Math.min(count,v.n);items=n?[{id:v.id,n}]:[];v.n-=n;if(!v.n)slots[i]=null;}
    else if(q.action==='move'&&v&&v.id===q.id&&Number.isInteger(q.target)&&q.target>=0&&q.target<slots.length&&q.target!==i){n=Transfer.insert(slots,v.id,Math.min(count,v.n),{target:q.target,exclude:i});v.n-=n;if(!v.n)slots[i]=null;}
    else if(q.action==='pack'){items=c.slots.filter(Boolean).map(v=>({...v}));c.slots.fill(null);c.removed=true;n=1;}
    if(n){if(q.action!=='pack')members.forEach((box,j)=>{box.slots=slots.slice(j*27,(j+1)*27);box.rev++;});else c.rev++;r={ok:true,n,items};}
   }
  }
  // Results contain only the receipt; callers attach the latest snapshot on every retry.
  this.results.set(token,r);return r;
 }
}
module.exports=SharedChests;
