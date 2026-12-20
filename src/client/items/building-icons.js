// Full silhouettes shared by the inventory and held blocks, using the world atlas.
(() => {
  let renderer;const materials=new WeakMap(),plantMaterials=new WeakMap();
  function create(id,texture){
    if(window.FlowerModel?.ids.includes(id))return FlowerModel.item(id);
    if(window.WheatModel?.ids.includes(id))return WheatModel.item(id);
    let mat=materials.get(texture);if(!mat){mat=new THREE.MeshLambertMaterial({map:texture,alphaTest:.5,side:THREE.DoubleSide});AmethystMaterial.decorate(mat,Core.ATLAS_TILES);materials.set(texture,mat);}
    const g=new THREE.Group(),tiles=Core.BLOCKS[id].tiles,tint=Core.GLASS_TINT&&Core.GLASS_TINT[id];
    if(tint){mat=new THREE.MeshLambertMaterial({map:texture,color:new THREE.Color(...tint),transparent:true,opacity:.7});mat.userData.iconOwned=true;} // 无框彩色玻璃：贴图是近白的，图标按颜色染、半透明
    const box=(w,h,d,x,y,z,ts=tiles)=>{
      if(typeof ts==='number')ts=[ts,ts,ts];const geo=new THREE.BoxGeometry(w,h,d),uv=geo.attributes.uv;
      for(let f=0;f<6;f++)for(let v=0;v<4;v++){const i=f*4+v,t=ts[f===2?0:f===3?2:1];uv.setX(i,(t+.008+uv.getX(i)*.984)/Core.ATLAS_TILES);}
      const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;
    };
    const card=(tile,u0,u1,v0,v1,w,h,y,tint=0xffffff)=>{
      const geo=new THREE.PlaneGeometry(w,h),uv=geo.attributes.uv;
      for(let i=0;i<4;i++)uv.setXY(i,(tile+u0+uv.getX(i)*(u1-u0))/Core.ATLAS_TILES,v0+uv.getY(i)*(v1-v0));
      // Vertex tint avoids allocating per-icon materials.
      const col=new THREE.Color(tint);geo.setAttribute('color',new THREE.Float32BufferAttribute(Array.from({length:4},()=>col.toArray()).flat(),3));
      let plant=plantMaterials.get(texture);if(!plant){plant=mat.clone();plant.vertexColors=true;plantMaterials.set(texture,plant);}
      const m=new THREE.Mesh(geo,plant);m.position.y=y;g.add(m);return m;
    };
    if(id===179){
      const material=color=>{const m=new THREE.MeshLambertMaterial({color});m.userData.iconOwned=true;return m;};
      const bark=material(0x674027),end=material(0xc99355),char=material(0x33251e);
      // Four crossed logs, with exposed end grain and charred bark.
      for(const [x,y,z,angle] of [[0,.13,-.13,.65],[0,.13,.13,.65],[0,.26,-.08,-.65],[0,.26,.12,-.65]]){
        const log=new THREE.Group();log.position.set(x,y,z);log.rotation.y=angle;
        const body=new THREE.Mesh(new THREE.CylinderGeometry(.085,.095,.83,8),bark);body.rotation.z=Math.PI/2;log.add(body);
        for(const side of [-1,1]){const cap=new THREE.Mesh(new THREE.CircleGeometry(.077,12),end);cap.rotation.y=side*Math.PI/2;cap.position.x=side*.419;log.add(cap);
          const ring=new THREE.Mesh(new THREE.TorusGeometry(.043,.006,4,12),char);ring.rotation.y=side*Math.PI/2;ring.position.x=side*.421;log.add(ring);}
        for(const z of [-.044,.044]){const stripe=new THREE.Mesh(new THREE.BoxGeometry(.64,.012,.012),char);stripe.position.set(0,.079,z);log.add(stripe);}g.add(log);
      }
      const flame=(color,scale,x,y,z)=>{const shape=new THREE.Shape();shape.moveTo(0,0);shape.bezierCurveTo(-.35,.03,-.32,.27,-.22,.43);shape.quadraticCurveTo(-.20,.28,-.12,.31);shape.bezierCurveTo(-.12,.50,.12,.59,.04,.83);shape.bezierCurveTo(.34,.64,.12,.40,.24,.47);shape.bezierCurveTo(.42,.18,.29,.01,0,0);
        const m=new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide});m.userData.iconOwned=true;const f=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.045,bevelEnabled:true,bevelSize:.012,bevelThickness:.008,bevelSegments:1,steps:1}),m);f.scale.setScalar(scale);f.position.set(x,y,z);g.add(f);};
      flame(0xd94213,.83,0,.27,.02);flame(0xff8f1d,.65,.015,.28,.12);flame(0xffe18a,.39,.01,.29,.19);
      return g;
    }
    if(QuantumRailgunCore.isBlock(id)){for(const q of QuantumRailgunCore.wholeParts(id)){const m=box(q[3]-q[0],q[4]-q[1],q[5]-q[2],(q[0]+q[3])/2-.5,(q[1]+q[4])/2,(q[2]+q[5])/2-.5,q[6]);if(q[7]!==undefined){m.material=mat.clone();m.material.color.set(q[7]);m.material.userData.iconOwned=true;}}return g;}
    if(id===158){
      const data=Core.cobbleModel(),geo=new THREE.BufferGeometry();
      for(const [name,key,size] of [['position','pos',3],['normal','nor',3],['uv','uv',2],['color','col',3]])geo.setAttribute(name,new THREE.Float32BufferAttribute(data[key],size));
      geo.setIndex(data.idx);geo.translate(-.5,0,-.5);
      let stone=plantMaterials.get(texture);if(!stone){stone=mat.clone();stone.vertexColors=true;plantMaterials.set(texture,stone);}
      g.add(new THREE.Mesh(geo,stone));return g;
    }
    if(id===144){
      const m=new THREE.MeshLambertMaterial({map:CherryMaterial.texture(),alphaTest:.45,side:THREE.DoubleSide});m.userData.iconOwned=true;
      for(let i=0;i<4;i++){const card=new THREE.Mesh(new THREE.PlaneGeometry(.95,.9),m);card.rotation.y=i*Math.PI/3;card.position.y=.5;g.add(card);}return g;
    }
    if(Core.vineInfo(id)){card(127,.01,.99,.01,.99,.9,.9,.45);return g;} // 花藤：一片平的藤
    const P=Core.PLANTS[id];
    if(P||id>=68&&id<=73){
      if(P?.full){const q=P.quadrant;card(P.tile,q?q[0]*.5+.008:.008,q?q[0]*.5+.492:.992,q?(q[1]?.008:.508):.008,q?(q[1]?.492:.992):.992,.72,P.top,P.top/2);return g;}
      if(P){if(P.stem)card(29,.01,.99,.01,.49,.48,P.stem,P.stem/2);card(P.tile,P.qx*.5+.008,P.qx*.5+.492,P.qy?.008:.508,P.qy?.492:.992,.68,P.top-P.stem,(P.top+P.stem)/2);}
      else if(id<=70){const f=FlowerArt.BLOOMS[id];card(29,.01,.99,.01,.49,.5,.45,.225);card(FlowerArt.BLOOM_TILE,f.qx*.5+.01,f.qx*.5+.49,f.qy?.01:.51,f.qy?.49:.99,.46,.46,.6);} // 红黄蓝花：绿茎 + flower-art.js 画的花头
      else card(tiles[1],.01,.99,.01,.99,.8,.9,.45);
      return g;
    }
    if(Core.doorBase(id)){
      box(.86,1.8,.13,0,.9,0);box(.055,.14,.065,.29,.83,.10,24);
    }else if(id===64||id===65){
      box(.9,1.05,.055,0,.55,0,17);
      for(const x of [-.47,.47])box(.045,1.1,.07,x,.55,0,19);
      for(const y of [0,1.1])box(.94,.045,.07,0,y,0,19);
    }else if(id===74||id===75){
      box(.10,.60,.10,0,.3,0,9);box(.9,.48,.10,0,.8,0,46);
      for(const [w,x,y] of [[.52,-.08,.88],[.38,-.15,.76]])box(w,.025,.012,x,y,.056,6);
    }else if(Core.isBed(id)){
      for(let half=0;half<2;half++)for(const q of Core.bedParts(half===1,true,Core.bedOf(id))){
        box(q[3]-q[0],q[4]-q[1],q[5]-q[2],(q[0]+q[3])/2-.5,(q[1]+q[4])/2,(q[2]+q[5])/2+half-1,q[6]);
      }
    }else if(Core.isChest(id)){
      box(.9,.58,.76,0,.34,0);box(.94,.22,.80,0,.74,0);box(.11,.19,.07,0,.57,.41,24);
    }else{
      const boxes=id>=220&&id<=223?Core.shapeBoxes(id,x=>x?id:0):Core.shapeBoxes(id);
      for(const q of boxes)box(q[3]-q[0],q[4]-q[1],q[5]-q[2],(q[0]+q[3])/2-.5,(q[1]+q[4])/2,(q[2]+q[5])/2-.5);
    }
    return g;
  }
  function draw(id,texture){
    if(!renderer){renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});renderer.setSize(96,96);renderer.setClearColor(0,0);}
    const scene=new THREE.Scene(),g=create(id,texture);scene.add(g);
    const plant=!!Core.PLANTS[id]||id>=68&&id<=73;
    g.rotation.y=plant?0:-.40;g.rotation.x=plant?0:.18;
    g.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(g),size=b.getSize(new THREE.Vector3());g.position.sub(b.getCenter(new THREE.Vector3()));
    scene.add(new THREE.AmbientLight(0xdde7ef,.65));const light=new THREE.DirectionalLight(0xfff0d8,.8);light.position.set(-3,5,4);scene.add(light);
    const half=Math.max(size.x,size.y)*.58,camera=new THREE.OrthographicCamera(-half,half,half,-half,.1,20);camera.position.z=4;
    renderer.render(scene,camera);const result=renderer.domElement.toDataURL();const owned=new Set();g.traverse(o=>{o.geometry?.dispose();if(o.material?.userData.iconOwned)owned.add(o.material);});for(const m of owned)m.dispose();return result;
  }
  window.BuildingIcons={supports:id=>!!Core.BLOCKS[id],create,draw};
})();
