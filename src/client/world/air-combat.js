// Shared decisions for local and host-authoritative flying enemies.
(function(root){
  const helmets=new Set([43,127,151]); // Iron, alloy, storm crown.
  const playerKey=q=>q.id??'local';
  const retaliating=(m,q)=>!!m.airProvoked?.has(playerKey(q));
  const protectedPlayer=q=>q.held===24||helmets.has(q.helmet);
  const deterred=(m,q)=>!!m.type.fly&&protectedPlayer(q)&&!retaliating(m,q);
  function provoke(m,q){if(q&&m.type.fly&&m.type.hostile){(m.airProvoked??=new Set()).add(playerKey(q));m.t=0;m.cy=0;}}
  const damage=(type,q,d)=>type?.fly&&helmets.has(q.helmet)?d*.2:d;
  // Nearby flame queries are throttled; geometry LOS prevents fear through cave walls.
  function torchEscape(m,dt,records,free){
    if(!m.type.fly||!m.type.fearsLight)return null;
    m.lightScan=(m.lightScan||0)-dt;
    if(m.lightScan>0)return m.lightEscape||null;
    m.lightScan=.2;m.lightEscape=null;
    const clear=(a,b)=>{const n=Math.ceil(Math.hypot(...b.map((v,i)=>v-a[i]))/.3);for(let i=1;i<=n;i++){const t=i/n;if(!free(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t))return false;}return true;};
    const from=[m.x,m.y,m.z];let closest=null,best=Infinity;
    for(const key in records){const r=records[key],point=[r.x+.5,r.y+.7,r.z+.5],d=Math.hypot(...point.map((v,i)=>v-from[i]));
      if(d<(m.lightFleeing?10:8)&&d<best&&clear(from,point)){closest=point;best=d;}
    }
    m.lightFleeing=!!closest;if(!closest)return null;
    const heading=Math.atan2(m.x-closest[0],m.z-closest[2]);
    for(const rise of [0,.8,-.6])for(const turn of [0,.65,-.65,1.3,-1.3,2,-2]){
      const a=heading+turn,goal=[m.x+Math.sin(a)*3,m.y+rise,m.z+Math.cos(a)*3];
      if(Math.hypot(goal[0]-closest[0],goal[1]-closest[1],goal[2]-closest[2])>best+.15&&clear(from,goal))return m.lightEscape=goal;
    }
    return m.lightEscape=from; // trapped: stop attacking, never pass through solid walls
  }
  // Spawn rules read world state, never the renderer's nearest-light budget.
  function batSpawnAllowed(x,y,z,{world,heightAt,solid,see,isBed,torches={},fires=[],players=[]}){
    const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),get=(a,b,c)=>world.get(a,b,c);
    if(get(ix,iy,iz)!==0||y>=heightAt(ix,iz)-3)return false;
    const edited=(a,b,c)=>Object.prototype.hasOwnProperty.call(world.edits?.[(a>>4)+','+(c>>4)]||{},(a&15)+(c&15)*16+b*256);
    let roof=false,builtRoof=false;
    for(let d=1;d<=6;d++)if(solid(get(ix,iy+d,iz))){roof=true;builtRoof=edited(ix,iy+d,iz);break;}
    if(!roof)return false;
    const visible=(a,b,c)=>{
      const n=Math.ceil(Math.hypot(a-x,b-y,c-z)*4),ex=Math.floor(a),ey=Math.floor(b),ez=Math.floor(c);
      for(let i=1;i<n;i++){const t=i/n,px=Math.floor(x+(a-x)*t),py=Math.floor(y+(b-y)*t),pz=Math.floor(z+(c-z)*t);
        if(px===ex&&py===ey&&pz===ez)continue;
        const id=get(px,py,pz);if(id!==0&&id!==5&&!see(id))return false;
      }return true;
    };
    const lit=(a,b,c,r)=>Math.hypot(a-x,b-y,c-z)<=r&&visible(a,b,c);
    for(const r of Object.values(torches))if(lit(r.x+.5,r.y+.7,r.z+.5,8))return false;
    for(const r of fires)if(lit(r[0],r[1],r[2],8))return false;
    for(const q of players)if(q.held===24&&lit(q.x,q.y+1.5,q.z,8))return false;
    let walls=0,builtWalls=0;
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])for(let d=1;d<=6;d++){
      const a=ix+dx*d,c=iz+dz*d;if(!solid(get(a,iy,c)))continue;
      walls++;if(edited(a,iy,c))builtWalls++;break;
    }
    // An edited roof plus enclosure, or two constructed walls under a natural
    // ceiling, distinguishes a house from an untouched cave (including old saves).
    if(walls>=2&&(builtRoof||builtWalls>=2))return false;
    for(let a=ix-8;a<=ix+8;a++)for(let b=iy-8;b<=iy+8;b++)for(let c=iz-8;c<=iz+8;c++){
      if((a+.5-x)**2+(b+.5-y)**2+(c+.5-z)**2>64)continue;
      const id=get(a,b,c);
      if((id===59||id===96||id===97||id===287)&&lit(a+.5,b+.5,c+.5,id===287?6:8))return false;
      // A visible bed claims a roofed living space, even when carved from rock.
      if(isBed(id)&&lit(a+.5,b+.5,c+.5,8))return false;
    }
    return true;
  }
  const api={retaliating,protectedPlayer,deterred,provoke,damage,torchEscape,batSpawnAllowed};
  if(typeof module!=='undefined')module.exports=api;else root.AirCombat=api;
})(typeof window!=='undefined'?window:globalThis);
