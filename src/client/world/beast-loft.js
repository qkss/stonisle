// Faceted, skinned mesh builder for beasts traced from design/concepts sheets.
// How to use it for a new species: .claude/skills/beast-modeling/SKILL.md
(function(root){
 'use strict';
 const TAU=Math.PI*2;
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const hash=i=>{const s=Math.sin(i*127.1+311.7)*43758.5453;return s-Math.floor(s);};
 const centre=points=>[0,1,2].map(i=>points.reduce((sum,q)=>sum+q.p[i],0)/points.length);
 // A vertex is {p:[x,y,z], skin:[[bone,weight],...]} with at most four bones.
 function builder(T,bones){
  const P=[],C=[],SI=[],SW=[],tones=new Map();let faces=0;
  const tone=hex=>{let c=tones.get(hex);if(!c){c=new T.Color(hex);tones.set(hex,c);}return c;};
  // One flat facet. Every facet owns its vertices and gets its own slight shade,
  // which is what makes the planes read like the concept art.
  function tri(a,b,c,hex,inside){
   const n=cross(sub(b.p,a.p),sub(c.p,a.p));if(Math.hypot(...n)<1e-9)return;
   if(inside&&dot(n,sub(centre([a,b,c]),inside))<0)[b,c]=[c,b];
   const shade=.92+.16*hash(faces++),col=tone(hex);
   for(const q of [a,b,c]){
    P.push(...q.p);C.push(col.r*shade,col.g*shade,col.b*shade);
    const s=q.skin.slice(0,4),total=s.reduce((sum,x)=>sum+x[1],0);
    for(let i=0;i<4;i++){SI.push(s[i]?bones.indexOf(s[i][0]):0);SW.push(s[i]?s[i][1]/total:0);}
   }
  }
  // Section across the spine: top/bottom come from the SIDE view, half width from the FRONT view.
  // Use a side count divisible by 4 so the traced top, bottom and widest points are real vertices.
  function ringZ([z,top,bottom,w,x=0],sides,skin,box=.8){
   return Array.from({length:sides},(_,k)=>{const a=k*TAU/sides,c=Math.cos(a),s=Math.sin(a),p=[x+w*Math.sign(c)*Math.abs(c)**box,(top+bottom)/2+(top-bottom)/2*Math.sign(s)*Math.abs(s)**box,z];return {p,skin:skin(p)};});
  }
  // Section across a leg: front/back z come from the SIDE view, half width and x from the FRONT view.
  function ringY([y,front,back,w,x=0],sides,skin,box=.8){
   return Array.from({length:sides},(_,k)=>{const a=k*TAU/sides,c=Math.cos(a),s=Math.sin(a),p=[x+w*Math.sign(c)*Math.abs(c)**box,y,(front+back)/2+(front-back)/2*Math.sign(s)*Math.abs(s)**box];return {p,skin:skin(p)};});
  }
  // Skin between consecutive rings. paint(mid,j,k) returns the colour of quad k between ring j and j+1.
  function loft(rings,paint,caps=[true,true]){
   for(let j=0;j<rings.length-1;j++){
    const a=rings[j],b=rings[j+1],n=a.length,inside=centre([...a,...b]);
    for(let k=0;k<n;k++){const m=(k+1)%n,q=[a[k],a[m],b[m],b[k]],hex=paint(centre(q),j,k);
     if((j+k)%2){tri(q[0],q[1],q[2],hex,inside);tri(q[0],q[2],q[3],hex,inside);}else{tri(q[0],q[1],q[3],hex,inside);tri(q[1],q[2],q[3],hex,inside);}
    }
   }
   caps.forEach((on,end)=>{if(!on)return;const j=end?rings.length-1:0,ring=rings[j],c=centre(ring),hub={p:c,skin:ring[0].skin},inside=centre(rings[end?j-1:1]);
    for(let k=0;k<ring.length;k++)tri(hub,ring[k],ring[(k+1)%ring.length],paint(c,j,k),inside);});
   return rings;
  }
  // Pyramid from a base polygon to an apex: tufts, ears, claws, teeth.
  function spike(base,apex,hex,skin){
   const b=base.map(p=>({p,skin:skin(p)})),tip={p:apex,skin:skin(apex)},inside=centre([...b,tip]),hub={p:centre(b),skin:b[0].skin};
   for(let i=0;i<b.length;i++){const n=b[(i+1)%b.length];tri(b[i],n,tip,hex,inside);tri(hub,b[i],n,hex,inside);}
  }
  // Angular marking floating just above quad k between ring j and j+1 of a loft.
  // at=[along k, along j] in 0..1; core adds a lighter centre (rosette).
  // points=[[u,v],...] draws that exact outline (u along k, v along j, in units of size) instead of a random polygon.
  function decal(rings,j,k,size,hex,{at=[.5,.5],core=null,sides=6,lift=.008,points=null}={}){
   const a=rings[j],b=rings[j+1],m=(k+1)%a.length,q=[a[k],a[m],b[m],b[k]],[s,t]=at,inside=centre([...a,...b]);
   const mix=(u,v,f)=>u.map((n,i)=>n+(v[i]-n)*f),c=mix(mix(q[0].p,q[1].p,s),mix(q[3].p,q[2].p,s),t);
   let U=sub(q[1].p,q[0].p),n=cross(U,sub(q[3].p,q[0].p));const nl=Math.hypot(...n);if(nl<1e-9)return;n=n.map(v=>v/nl);
   if(dot(n,sub(c,inside))<0)n=n.map(v=>-v);
   const ul=Math.hypot(...U);U=U.map(v=>v/ul);let V=cross(n,U);if(dot(V,sub(q[3].p,q[0].p))<0)V=V.map(v=>-v);const weights=new Map();
   for(const corner of q)for(const [bone,w] of corner.skin)weights.set(bone,(weights.get(bone)||0)+w);
   const skin=[...weights].sort((x,y)=>y[1]-x[1]).slice(0,4),seed=faces;
   const outline=points||Array.from({length:sides},(_,i)=>{const ang=(i+hash(seed+i)*.5)*TAU/sides,r=.72+.5*hash(seed+i+9);return [Math.cos(ang)*r,Math.sin(ang)*r];});
   const fan=(radius,up,colour)=>{const hub={p:c.map((v,i)=>v+n[i]*up),skin},rim=outline.map(([u,w])=>({p:c.map((v,x)=>v+n[x]*up+(U[x]*u+V[x]*w)*radius),skin}));
    for(let i=0;i<rim.length;i++)tri(hub,rim[i],rim[(i+1)%rim.length],colour,inside);};
   fan(size,lift,hex);if(core)fan(size*.45,lift*2,core);
  }
  // Overlapping fur plates over a loft: the leaf-shaped shards the concept art is painted with.
  // Each plate is rooted on a quad, points along flow(centre,j,k) and lifts off the skin toward its tip,
  // so plates overlap like shingles and break up the silhouette. pick(j,k,centre) returns null to leave
  // a quad bare, or {hex,length,width} (length/width in units of the quad's own size).
  function plates(rings,flow,pick,{count=1,lift=.06}={}){
   for(let j=0;j<rings.length-1;j++){const a=rings[j],b=rings[j+1],n=a.length,inside=centre([...a,...b]);
    for(let k=0;k<n;k++)for(let i=0;i<count;i++){
     const m=(k+1)%n,q=[a[k],a[m],b[m],b[k]],seed=j*131+k*17+i*7,h=x=>hash(seed+x*3.7),mix=(u,v,f)=>u.map((t,x)=>t+(v[x]-t)*f);
     const c=mix(mix(q[0].p,q[1].p,.2+.6*h(1)),mix(q[3].p,q[2].p,.2+.6*h(1)),.2+.6*h(2)),style=pick(j,k,c);if(!style)continue;
     let nrm=cross(sub(q[1].p,q[0].p),sub(q[3].p,q[0].p));const area=Math.hypot(...nrm);if(area<1e-9)continue;nrm=nrm.map(v=>v/area);if(dot(nrm,sub(c,inside))<0)nrm=nrm.map(v=>-v);
     let f=flow(c,j,k);const along=dot(f,nrm);f=f.map((v,x)=>v-nrm[x]*along);const fl=Math.hypot(...f);if(fl<1e-6)continue;f=f.map(v=>v/fl);
     const turn=(h(5)-.5)*.6,s0=cross(nrm,f);f=f.map((v,x)=>v*Math.cos(turn)+s0[x]*Math.sin(turn));const side=cross(nrm,f);
     const size=Math.sqrt(area),len=(style.length||1)*size*(.85+.4*h(3)),wide=(style.width||.5)*size*(.8+.4*h(4)),weights=new Map();
     for(const corner of q)for(const [bone,w] of corner.skin)weights.set(bone,(weights.get(bone)||0)+w);
     const skin=[...weights].sort((x,y)=>y[1]-x[1]).slice(0,4),at=(df,ds,dn)=>({p:c.map((v,x)=>v+f[x]*df+side[x]*ds+nrm[x]*dn),skin});
     const root=at(-len*.45,0,-.012),left=at(-len*.05,wide,lift*.35),right=at(-len*.05,-wide,lift*.35),tip=at(len*.75,0,lift),under=c.map((v,x)=>v-nrm[x]);
     tri(root,left,tip,style.hex,under);tri(root,tip,right,style.hex,under);
    }
   }
  }
  function finish(){
   const g=new T.BufferGeometry(),count=P.length/3;
   g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(count*2),2));
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(SW,4));
   g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
  }
  return {tri,ringZ,ringY,loft,spike,decal,plates,finish};
 }
 // Silhouette spans of a finished geometry (bind pose), in the same form tools/trace-concept.py prints
 // for the concept sheet, so the two can be compared number by number.
 // axis 2 = side view: at each z, the merged y spans. axis 1 = front view: at each y, the merged x spans.
 function outline(geometry,axis,stations){
  const p=geometry.attributes.position.array,other=axis===2?1:0;
  return stations.map(s=>{const spans=[];
   for(let i=0;i<p.length;i+=9){const v=[0,1,2].map(n=>[p[i+n*3],p[i+n*3+1],p[i+n*3+2]]),hit=[];
    for(let e=0;e<3;e++){const a=v[e],b=v[(e+1)%3],da=a[axis]-s,db=b[axis]-s;if((da<0)!==(db<0)){const t=da/(da-db);hit.push(a[other]+(b[other]-a[other])*t);}}
    if(hit.length===2)spans.push([Math.min(...hit),Math.max(...hit)]);}
   spans.sort((a,b)=>a[0]-b[0]);const merged=[];for(const q of spans){const last=merged[merged.length-1];if(last&&q[0]<=last[1]+.02)last[1]=Math.max(last[1],q[1]);else merged.push(q.slice());}
   return [s,merged];});
 }
 const api={builder,outline};if(typeof module!=='undefined')module.exports=api;else root.BeastLoft=api;
})(typeof window!=='undefined'?window:globalThis);
