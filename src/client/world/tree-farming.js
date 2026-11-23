// Growth belongs to the host/world save. Expanding a tree never replaces occupied blocks.
(()=>{
 const state=Home.state;state.plantedTrees ||= {};state.treeLeafCounts ||= {};
 const key=p=>[p.x,p.y,p.z].join(','),get=(x,y,z)=>game.world.get(x,y,z),guest=()=>window.Net?.guest;
 // Leave room for crowns; vines can still be planted as a close trellis.
 function crowded(p,d){if(d.shape==='vine')return false;
  for(let dx=-7;dx<=7;dx++)for(let dz=-7;dz<=7;dz++){
   if((!dx&&!dz)||dx*dx+dz*dz>=64)continue;
   for(let dy=-3;dy<=3;dy++){const b=get(p.x+dx,p.y+dy,p.z+dz),sap=TreeSpecies.byId(b);
    if(sap&&sap.shape!=='vine')return true;
    if(TreeSpecies.list.some(t=>t.shape!=='vine'&&t.log===b)&&[1,2,4,98].includes(get(p.x+dx,p.y+dy-1,p.z+dz)))return true;
   }
  }return false;
 }
 function plant(h,id){const d=TreeSpecies.byId(id);if(!d||!h)return false;if(guest()){Lang.say('Only the host can plant trees.');return true;}
  const p={x:h.x,y:h.y+1,z:h.z},soil=get(h.x,h.y,h.z);
  if(h.n[1]!==1||![1,2,98,...(d.shape==='palm'?[4]:[])].includes(soil)||get(p.x,p.y,p.z)||!(game.inv[id]>0))return true;
  if(crowded(p,d)){Lang.say("树木太近，请至少间隔 8 格种植。");return true;}
  game.setBlock(p.x,p.y,p.z,d.seed);state.plantedTrees[key(p)]={seed:d.seed,planted:game.time};if(!window.Creative?.on)game.inv[id]--;game.renderBar();game.saveNow();return true;
 }
 function dug(p,id){const d=TreeSpecies.byId(id);if(!d)return undefined;delete state.plantedTrees[key(p)];game.saveNow();return d.seed;}
 function leafLoot(p,id){if(guest()||![7,144,145,152,159,176,199].includes(id))return;
  let d=TreeSpecies.list.find(d=>d.leaf===id);
  if(id===7){let best=Infinity;for(let dy=-6;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){const log=get(p.x+dx,p.y+dy,p.z+dz),candidate=TreeSpecies.list.find(d=>d.leaf===7&&d.log===log),dist=dx*dx+dy*dy+dz*dz;if(candidate&&dist<best){d=candidate;best=dist;}}}
  if(!d)return;state.treeLeafCounts[d.seed]=(state.treeLeafCounts[d.seed]||0)+1;if(state.treeLeafCounts[d.seed]%5===0)game.give(d.seed,1);game.saveNow();
 }
 function tick(){if(!game.playing||guest())return;let changed=false;
  for(const [k,c]of Object.entries(state.plantedTrees)){const [x,y,z]=k.split(',').map(Number),d=TreeSpecies.byId(c.seed),b=get(x,y,z);if(b===undefined)continue;
   if(!d||!d.stages.includes(b)){delete state.plantedTrees[k];changed=true;continue;}
   if(![1,2,98,...(d.shape==='palm'?[4]:[])].includes(get(x,y-1,z))){game.setBlock(x,y,z,0);game.give(d.seed,1);delete state.plantedTrees[k];changed=true;continue;}
   if(crowded({x,y,z},d))continue;
   const fraction=Math.max(0,(game.time-c.planted)/d.seconds);
   if(fraction>=1){const edits=TreeSpecies.blueprint(d,x,y,z);if(edits.some(([a,h,c])=>h>=Core.H||(a!==x||h!==y||c!==z)&&get(a,h,c)!==0))continue;
    game.setBlocks(edits);delete state.plantedTrees[k];changed=true;
   }else{const next=TreeSpecies.stage(d,fraction);if(next!==b){game.setBlock(x,y,z,next);changed=true;}}
  }if(changed)game.saveNow();
 }
 window.TreeFarming={plant,dug,leafLoot,tick};setInterval(tick,3000);
})();
