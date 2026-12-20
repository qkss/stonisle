const C=require('../client/items/furnace-core');
const slots=[...C.INPUTS,'fuel','output'];
class SharedFurnaces {
 constructor(saved={}){this.session=require('node:crypto').randomUUID();this.version=0;this.states={};this.results=new Map();for(const [key,value] of Object.entries(saved)){if(!/^-?\d+,\d+,-?\d+$/.test(key)||!value)continue;const s=C.create();for(const k of slots){const v=value[k];if(v&&Number.isInteger(v.id)&&v.id>0&&v.id<1024&&Number.isSafeInteger(v.n)&&v.n>0&&(k==='output'||(k==='fuel'?C.fuelValue(v.id):C.RECIPES[v.id])))s[k]={id:v.id,n:Math.min(v.n,64)};}s.heat=Math.max(0,Math.min(16,+value.heat||0));s.progress=Math.max(0,Math.min(3.999,+value.progress||0));if(C.RECIPES[value.active])s.active=value.active;this.states[key]=s;}}
 snapshot(){return {session:this.session,version:this.version,states:this.states};}
 tick(dt){let changed=false;for(const s of Object.values(this.states))if(C.status(s)==='正在熔炼'){C.tick(s,dt);changed=true;}if(changed)this.version++;return changed;}
 transact(who,q,p){if(!q||typeof q.op!=='string'||q.op.length>100)return {ok:false,n:0};const token=who+':'+q.op;if(this.results.has(token))return this.results.get(token);let r={ok:false,n:0};
  const xyz=typeof q.key==='string'&&/^-?\d+,\d+,-?\d+$/.test(q.key)?q.key.split(',').map(Number):null;
  if(xyz&&p&&!p.dn&&Math.hypot(p.x-xyz[0]-.5,p.y-xyz[1],p.z-xyz[2]-.5)<7){
   const s=this.states[q.key]||(this.states[q.key]=C.create()),n=Number.isSafeInteger(q.n)&&q.n>0?Math.min(q.n,256):0,v=s[q.slot];let moved=0,items=[];
   if(q.action==='read')r={ok:true,n:0};
   if(q.action==='deposit'&&Number.isInteger(q.id))moved=C.RECIPES[q.id]?C.insertMaterial(s,q.id,n,q.slot):C.insert(s,'fuel',q.id,n);
   if(q.action==='withdraw'&&slots.includes(q.slot)&&v?.id===q.id){moved=Math.min(n,v.n);items=moved?[{id:v.id,n:moved}]:[];v.n-=moved;if(!v.n)s[q.slot]=null;if(moved&&C.INPUTS.includes(q.slot)){s.progress=0;s.active=null;}}
   if(q.action==='move'&&slots.includes(q.slot)&&v?.id===q.id&&q.target!==q.slot){moved=C.insert(s,q.target,q.id,Math.min(n,v.n));v.n-=moved;if(!v.n)s[q.slot]=null;if(moved&&C.INPUTS.includes(q.slot)){s.progress=0;s.active=null;}}
   if(q.action==='pack'){items=slots.flatMap(k=>s[k]?[{...s[k]}]:[]);delete this.states[q.key];moved=1;}
   if(moved){this.version++;r={ok:true,n:moved,items};}
  }
  this.results.set(token,r);return r;
 }
}
module.exports=SharedFurnaces;
