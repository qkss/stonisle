(function(root){
 const RECIPES={841:291,842:292,12:291,13:292,80:135,287:466},COUNTS={80:10,287:10},SECONDS=4,CAP=64,INPUTS=['ore','ore1','ore2','ore3'];
 const inputCount=id=>COUNTS[id]||1;
 function fuelValue(id){return (id===11||id===840)?16:[6,180,181,182,8,93,94,95].includes(+id)?4:0;}
 function create(){return {ore:null,ore1:null,ore2:null,ore3:null,fuel:null,output:null,heat:0,progress:0};}
 const count=(s,id)=>INPUTS.reduce((n,k)=>n+(s[k]?.id===id?s[k].n:0),0);
 function candidate(s){
  const ids=[...new Set(INPUTS.map(k=>s[k]?.id).filter(id=>RECIPES[id]))];
  const valid=id=>count(s,id)>=inputCount(id)&&(!s.output||(s.output.id===RECIPES[id]&&s.output.n<CAP));
  if(s.progress&&valid(s.active||s.ore?.id))return s.active||s.ore.id;
  return ids.find(valid);
 }
 function status(s){if(!INPUTS.some(k=>s[k]&&RECIPES[s[k].id]))return '放入材料';if(!candidate(s))return s.output?'请先取出产物':'原料不足：晶核需要 10 个';if(s.heat<=0&&!s.fuel)return '需要燃料';return '正在熔炼';}
 function insert(s,slot,id,n){if(!Number.isInteger(n)||n<=0||!(INPUTS.includes(slot)?RECIPES[id]:slot==='fuel'?fuelValue(id):false))return 0;const old=s[slot];if(old&&old.id!==id)return 0;const amount=Math.min(n,CAP-(old?.n||0));if(amount)s[slot]={id,n:(old?.n||0)+amount};return amount;}
 function insertMaterial(s,id,n,target){let added=0;const keys=target&&INPUTS.includes(target)?[target,...INPUTS.filter(k=>k!==target)]:INPUTS;for(const k of [...keys.filter(k=>s[k]?.id===id),...keys.filter(k=>!s[k])]){added+=insert(s,k,id,n-added);if(added>=n)break;}return added;}
 function take(s,slot){const stack=s[slot];s[slot]=null;if(INPUTS.includes(slot)){s.progress=0;s.active=null;}return stack;}
 function tick(s,dt){let produced=0;if(!Number.isFinite(dt)||dt<=0)return 0;dt=Math.min(dt,1);while(dt>1e-6&&status(s)==='正在熔炼'){
  const id=candidate(s);if(s.active&&s.active!==id)s.progress=0;s.active=id;
  if(s.heat<=0){s.heat=fuelValue(s.fuel.id);if(--s.fuel.n<=0)s.fuel=null;}
  const step=Math.min(dt,s.heat,SECONDS-s.progress);s.progress+=step;s.heat-=step;dt-=step;
  if(s.progress>=SECONDS-1e-6){s.output={id:RECIPES[id],n:(s.output?.n||0)+1};let left=inputCount(id);for(const k of INPUTS){if(s[k]?.id!==id)continue;const n=Math.min(left,s[k].n);s[k].n-=n;left-=n;if(!s[k].n)s[k]=null;if(!left)break;}s.progress=0;s.active=null;produced++;}
 }return produced;}
 const api={RECIPES,COUNTS,INPUTS,inputCount,SECONDS,CAP,fuelValue,create,status,insert,insertMaterial,take,tick};if(typeof module!=='undefined')module.exports=api;else root.FurnaceCore=api;
})(this);
