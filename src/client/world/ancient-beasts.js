(function(root){
 function create(boxes,both){
  const out={},eye=(x,y,z)=>both([.08,.09,.06,x,y,z,'#e2bc54']);
  function add(key,name,color,parts,{hp=80,dmg=12,speed=1,run=4,hostile=true,r=.8,h=2,legs=true,biped=false}={}){
   const legH=biped?1.1:.65;
   out[key]={name,foe:true,day:true,ancient:true,hostile,retaliates:true,lv:6,hp,dmg,speed,run,r,h,kb:.25,drops:{31:4},geo:boxes(parts),legs:legs?(biped?[[-.38,legH,0],[.38,legH,0]]:[[-.55,legH,.7],[.55,legH,.7],[-.55,legH,-.7],[.55,legH,-.7]]):[],legGeo:boxes([[.35,legH,.4,0,-legH/2,0,color]])};
  }
  const fur='#a47738',bear='#583b2a',green='#64784c';
  add('sabertooth','巨型剑齿虎',fur,[[1.3,.85,2.3,0,1.05,0,fur],[.95,.8,.9,0,1.45,1.25,fur],...both([.14,.58,.13,.3,1,1.66,'#eee2ba']),...both([.22,.3,.2,.34,1.96,1.15,fur]),...eye(.4,1.6,1.72),...[0,1,2,3].map(i=>[1.32,.1,.13,0,1.3,-.8+i*.48,'#362b20'])],{hp:100,dmg:14,speed:1.65,run:5.3});
  add('greatBear','巨型棕熊',bear,[[1.8,1.5,2.3,0,1.35,0,bear],[1.2,1,.9,0,1.8,1.28,bear],[.7,.4,.5,0,1.6,1.9,'#8d7254'],...both([.3,.35,.25,.4,2.4,1.3,bear]),...eye(.4,1.95,1.75)],{hp:160,dmg:17,speed:.85,run:3.6,r:1,h:2.6});
  add('python','巨蟒','#394d32',[...Array.from({length:12},(_,i)=>[.52-i*.02,.4-i*.015,.48,Math.sin(i*.6)*.45,.24,-i*.38,'#3e5132']),[.65,.4,.65,0,.28,.35,'#68724a'],...eye(.27,.4,.69)],{hp:110,dmg:15,speed:.75,run:3.8,r:.65,h:.6,legs:false});
  add('triceratops','三角龙',green,[[1.8,1.4,2.7,0,1.3,0,green],[1.5,1.8,.32,0,1.6,1.4,'#83905d'],[1,.7,1,0,1.1,1.9,green],...both([.14,.14,1.1,.42,1.65,2.2,'#e4dcc0']),[.16,.4,.16,0,1.55,2.4,'#e4dcc0'],[.4,.4,1.5,0,1,-1.8,green],...eye(.47,1.4,2.38)],{hp:190,dmg:16,speed:.9,hostile:false,r:1.1,h:2.5});
  add('raptor','迅猛龙','#628356',[[.7,.8,1.4,0,1.5,0,'#628356'],[.45,.7,.4,0,2,.55,'#628356'],[.55,.4,.85,0,2.35,.9,'#7b9665'],[.3,.3,1.8,0,1.55,-1.25,'#628356'],...both([.16,.5,.2,.43,1.4,.6,'#628356']),...eye(.25,2.45,1.3)],{hp:65,dmg:10,speed:2.1,run:6,biped:true,r:.6,h:2.6});
  add('tyrannosaur','霸王龙','#71644a',[[1.7,1.6,2.5,0,2,0,'#71644a'],[1.1,1.2,.9,0,2.9,1,'#71644a'],[1.3,.8,1.6,0,3.55,1.6,'#807355'],[1.1,.22,1.4,0,3.05,1.65,'#49402e'],...both([.18,.6,.25,.9,1.9,.9,'#71644a']),[.6,.65,3,0,1.8,-2,'#71644a'],...eye(.59,3.65,2.36),...Array.from({length:5},(_,i)=>[.1,.18,.12,i*.22-.44,3.18,2.3,'#ede4c9'])],{hp:300,dmg:22,speed:1.15,run:4.5,biped:true,r:1.2,h:4});
  add('brontosaur','雷龙','#607773',[[2,1.8,3.5,0,1.5,0,'#607773'],[.75,3.6,.8,0,3.4,1.45,'#607773'],[.85,.55,1.1,0,5.3,1.75,'#85938a'],[.6,.55,3.6,0,1.5,-2.9,'#607773'],...eye(.39,5.4,2.28)],{hp:360,dmg:18,speed:.55,hostile:false,run:2.7,r:1.2,h:5.7});
  add('parasaur','副栉龙','#9a8151',[[1,.95,1.8,0,1.4,0,'#9a8151'],[.5,1,.5,0,2,.8,'#9a8151'],[.55,.45,.9,0,2.55,1,'#ba9e64'],[.22,.35,1.2,0,2.85,.4,'#9e593e'],[.4,.4,2,0,1.45,-1.4,'#9a8151'],...both([.15,.5,.2,.52,1.4,.6,'#9a8151']),...eye(.25,2.65,1.43)],{hp:100,dmg:9,speed:1.3,hostile:false,run:4,biped:true,r:.8,h:3.1});
  const scales={sabertooth:2,greatBear:2.1,python:2.6,triceratops:2.2,raptor:1.65,tyrannosaur:2.5,brontosaur:2.8,parasaur:2};
  for(const [key,t] of Object.entries(out)){t.modelKey=key;t.scale=scales[key];t.r*=t.scale;t.h*=t.scale;}
  return out;
 }
 const api={create};if(typeof module!=='undefined')module.exports=api;else root.AncientBeasts=api;
})(this);
