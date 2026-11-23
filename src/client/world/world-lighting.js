// Skylight is separate from local emitters: roofs block sky, not torch light.
(() => {
  // Blocks that never count as a roof: air, water, and everything Core marks see-through (leaves, glass, doors, panes, beds, plants).
  const see=typeof Core!=='undefined'?Core.see:b=>b===7||b===50; // Core is absent in the Node test
  const clear=b=>b===0||b===5||see(b);
  // 灯照亮周围是烘在网格里的（geometry() 里按距离给每个顶点一个 blockGlow），不靠实时光源，灯再多也不费显卡。
  // lampDay：露天的地方白天把这份灯光压到 25%，免得大太阳下灯旁边发白；有屋顶的地方（室内、洞里）始终全亮。
  const LAMP_DAY={value:1};
  const SPREAD=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,0],[-2,0],[0,2],[0,-2],[3,0],[-3,0],[0,3],[0,-3]].map(([x,z])=>[x,z,Math.hypot(x,z)<1.1?.55:Math.hypot(x,z)<1.5?.45:Math.abs(x)+Math.abs(z)===2?.32:.2]); // 旁边露天的地方散进来多少光：贴着 55%，斜对角 45%，隔一格 32%，隔两格 20%
  function decorate(material,exposure=null){
    const previous=material.onBeforeCompile,cache=material.customProgramCacheKey.bind(material);
    material.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer);
      if(exposure)shader.uniforms.skyAccess=exposure;
      shader.uniforms.lampDay=LAMP_DAY;
      shader.vertexShader=(exposure?'uniform':'attribute')+' float skyAccess; varying float vSkyAccess; varying float vBlockGlow;'+(exposure?'':'attribute float blockGlow;')+'\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSkyAccess=skyAccess;vBlockGlow='+(exposure?'0.0':'blockGlow')+';');
      const shade=chunk=>chunk.replaceAll('getAmbientLightIrradiance( ambientLightColor )','getAmbientLightIrradiance( ambientLightColor ) * skyAccess').replace('getDirectionalDirectLightIrradiance( directionalLights[ i ], geometry, directLight );','getDirectionalDirectLightIrradiance( directionalLights[ i ], geometry, directLight ); directLight.color *= skyAccess;');
      shader.vertexShader=shader.vertexShader.replace('#include <lights_lambert_vertex>',shade(THREE.ShaderChunk.lights_lambert_vertex));
      shader.fragmentShader='uniform float lampDay; varying float vSkyAccess; varying float vBlockGlow;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vBlockGlow*mix(1.0,lampDay,clamp(vSkyAccess,0.0,1.0));');
      const frag=THREE.ShaderChunk.lights_fragment_begin.replaceAll('getAmbientLightIrradiance( ambientLightColor )','getAmbientLightIrradiance( ambientLightColor ) * vSkyAccess').replace('getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );','getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight ); directLight.color *= vSkyAccess;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',frag);
      // 柔和压亮：几盏灯加火把叠在一起时亮度会远超 1，整面墙变成一片白。最亮的通道超过 0.8 后平滑地压向 1，
      // 三个通道按同一个比例缩，颜色和贴图纹理都还在，只是不再刺眼。0.8 以下（绝大多数画面）完全不变。
      shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>','{float peak=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));if(peak>0.8)gl_FragColor.rgb*=(0.8+0.2*(1.0-exp(-(peak-0.8)/0.2*0.35)))/peak;}\n#include <tonemapping_fragment>');
    };
    const key=cache();material.customProgramCacheKey=()=>key+'-sky-access-v3'+(exposure?'-object':'-terrain');
  }
  const LAMP=.8,GLOW=.7; // GLOW：灯烘在周围方块上的亮度上限（原来 .9）。 // 灯的实时光源：周围的方块已经有烘进网格的灯光了，这一份只用来照亮动物和手里的东西，不用太亮（原来 2.4）
  // 火把照多远：RANGE 是照到的最远距离，DECAY 越小亮度随距离掉得越慢。原来是 12 格、1.25：3 格外只剩 70%、6 格外 42%，
  // 再乘上方块侧面和墙角本来就压暗的颜色，看起来只有贴着火把的那一格是亮的。现在 3 格 86%、6 格 72%、10 格 52%，贴着的那一格亮度不变。
  const TORCH_RANGE=18,TORCH_DECAY=.8;
  const HELD_TORCH=1.4,PLACED_TORCH=1.1; // 火把的亮度。原来都是 3.4，近处的浅色石头会被照得发白刺眼；想再亮或再暗改这两个数
  window.WorldLighting=class {
    constructor(scene,world){
      this.world=world;world.lighting=true;this.scene=scene;this.emitters=new Map();this.clock=0;this.lampChunks=new Map();this.lavaChunks=new Map();
      this.torch=this.add('held-torch',{color:0xffb65e,intensity:0,range:TORCH_RANGE});
      this.torch.decay=TORCH_DECAY; // Broad, soft falloff keeps the floor and side walls readable.
      this.placed=Array.from({length:4},(_,i)=>this.add('placed-'+i,{intensity:0,range:7}));
      this.lavaLights=Array.from({length:4},(_,i)=>{const l=this.add('lava-'+i,{color:0xff8735,intensity:0,range:11});l.decay=1.2;return l;});
      // ponytail: 手持火把不投影子。原来的立方体阴影在中、高画质下把火把的光几乎全挡掉（只剩轮廓边上一圈亮），低画质没有阴影反而正常。
      // 代价是火把的光会透过墙（墙上的火把一直如此）；要影子得重新做并在浏览器里调偏移。
    }
    add(id,{color=0xffbc70,intensity=1,range=7}={}){
      if(this.emitters.has(id))return this.emitters.get(id);
      const lamp=new THREE.PointLight(color,intensity,range,2);this.emitters.set(id,lamp);
      if(this.scene)this.scene.add(lamp);return lamp;
    }
    chunk(cx,cz){
      const data=this.world.chunk(cx,cz),positions=[];
      for(let i=data.indexOf(59);i>=0;i=data.indexOf(59,i+1))positions.push(new THREE.Vector3(cx*16+(i&15)+.5,(i>>8)+.5,cz*16+((i>>4)&15)+.5));
      this.lampChunks.set(cx+','+cz,positions);
      const cells=new Map();
      for(let i=data.indexOf(287);i>=0;i=data.indexOf(287,i+1)){
        const x=cx*16+(i&15),y=i>>8,z=cz*16+((i>>4)&15);
        if(this.world.get(x,y+1,z)===287)continue;
        const key=Math.floor(x/3)+','+Math.floor(z/3),p=new THREE.Vector3(x+.5,y+1.15,z+.5),old=cells.get(key);
        if(!old||p.y>old.y)cells.set(key,p);
      }
      this.lavaChunks.set(cx+','+cz,[...cells.values()]);
    }
    drop(cx,cz){this.lampChunks.delete(cx+','+cz);this.lavaChunks.delete(cx+','+cz);}
    // 头顶有遮挡的地方不是一片死黑：旁边 3 格内只要有露天的地方，就有散进来的天光，离得越近越亮。
    // 树枝下、屋檐下、门口里面都还看得清；真正的室内深处和洞里四周都被挡住，才是全黑（.015）。
    roofAt(x,z){for(let y=63;y>=0;y--)if(!clear(this.world.get(x,y,z)))return y;return -1;}
    shade(x,y,z,roof=(a,b)=>this.roofAt(a,b)){
      if(y>=roof(x,z)+1)return 1;
      for(const [dx,dz,k] of SPREAD)if(y>=roof(x+dx,z+dz)+1)return k; // SPREAD 从近到远排，第一个露天的就是最亮的
      return .015;
    }
    skyAt(x,y,z){return this.shade(Math.floor(x),Math.max(0,Math.ceil(y)),Math.floor(z));}
    geometry(geo,cx,cz,solid=false){
      const p=geo.attributes.position,n=geo.attributes.normal,values=new Float32Array(p.count),roofs=new Map();
      const roofOf=(x,z)=>{const key=x+','+z;let r=roofs.get(key);if(r===undefined){r=this.roofAt(x,z);roofs.set(key,r);}return r;}; // 每一列的屋顶高度只查一次
      for(let i=0;i<p.count;i++){
        const x=Math.floor(p.getX(i)+cx*16+n.getX(i)*.025),z=Math.floor(p.getZ(i)+cz*16+n.getZ(i)*.025),key=x+','+z;
        values[i]=this.shade(x,p.getY(i)+n.getY(i)*.025,z,roofOf);
      }
      geo.setAttribute('skyAccess',new THREE.BufferAttribute(values,1));
      const glow=new Float32Array(p.count);
      if(solid)for(let i=0;i<p.count;i+=4){let x=0,y=0,z=0;for(let j=0;j<4;j++){x+=p.getX(i+j)/4;y+=p.getY(i+j)/4;z+=p.getZ(i+j)/4;}
        if(this.world.get(Math.floor(x+cx*16-n.getX(i)*.02),Math.floor(y-n.getY(i)*.02),Math.floor(z+cz*16-n.getZ(i)*.02))===59)glow.fill(.9,i,i+4);
      }
      // 灯光：本区块和周围八个区块里的灯，8 格内按距离衰减。ponytail: 不算遮挡，灯光会透过墙；要挡光得做逐格的光照传播
      if(this.world.chunk){
        const lamps=[];
        for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const d=this.world.chunk(cx+dx,cz+dz);for(let i=d.indexOf(59);i>=0;i=d.indexOf(59,i+1))lamps.push((i&15)+dx*16+.5,(i>>8)+.5,((i>>4)&15)+dz*16+.5);}
        if(lamps.length)for(let i=0;i<p.count;i++){
          const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let best=glow[i];
          for(let j=0;j<lamps.length;j+=3){const q=(x-lamps[j])**2+(y-lamps[j+1])**2+(z-lamps[j+2])**2;if(q<64){const k=1-Math.sqrt(q)/8;best=Math.max(best,GLOW*k*Math.sqrt(k));}}
          glow[i]=best;
        }
      }
      geo.setAttribute('blockGlow',new THREE.BufferAttribute(glow,1));
    }
    torchScale(position,daylight){
      const sky=Math.max(0,Math.min(1,Number.isFinite(daylight)?daylight:0))*this.skyAt(position.x,position.y,position.z);
      const t=Math.max(0,Math.min(1,(sky-.18)/.62));
      return 1-.9*t*t*(3-2*t); // Sunlit outdoors: 10%; caves and night retain full light.
    }
    update(dt,on,position,daylight){
      this.clock+=dt;this.torch.position.copy(position);
      LAMP_DAY.value=1-.75*Math.max(0,Math.min(1,Number.isFinite(daylight)?daylight:0));
      const nearby=[...this.lampChunks.values()].flat().filter(p=>p.distanceToSquared(position)<324).sort((a,b)=>a.distanceToSquared(position)-b.distanceToSquared(position));
      this.placed.forEach((lamp,i)=>{const source=nearby[i],torch=source&&source.torch;lamp.intensity=source?(torch?PLACED_TORCH*this.torchScale(source,daylight)*(1+.045*Math.sin(this.clock*7+i)+.025*Math.sin(this.clock*13.7+i)):LAMP):0;lamp.distance=torch?TORCH_RANGE:7;lamp.decay=torch?TORCH_DECAY:2;if(source)lamp.position.copy(source);});
      const molten=[...this.lavaChunks.values()].flat().filter(p=>p.distanceToSquared(position)<400).sort((a,b)=>a.distanceToSquared(position)-b.distanceToSquared(position));
      const chosen=[];for(const p of molten){if(chosen.every(q=>p.distanceToSquared(q)>6.25))chosen.push(p);if(chosen.length===this.lavaLights.length)break;}
      this.lavaLights.forEach((lamp,i)=>{const p=chosen[i];if(!p){lamp.intensity=0;return;}lamp.position.copy(p);
        const phase=p.x*.43+p.z*.31,pulse=1+.06*Math.sin(this.clock*.78+phase)+.035*Math.sin(this.clock*1.13-phase);
        lamp.intensity=2.0*(.35+.65*this.torchScale(p,daylight))*pulse;
      });
      this.torch.intensity=on?HELD_TORCH*this.torchScale(position,daylight)*(1+.045*Math.sin(this.clock*7)+.025*Math.sin(this.clock*13.7)+.018*Math.sin(this.clock*3.2)):0;
    }
    // 手和手里的工具画在单独的小场景里（game.js 的 handScene），世界里的火把/灯照不到它们；按点光源同样的衰减算眼睛这里有多亮，交给手的补光。
    localAt(pos){let sum=0;for(const l of [...this.placed,...this.lavaLights])if(l.intensity>0){const d=l.position.distanceTo(pos);if(d<l.distance)sum+=l.intensity*Math.pow(1-d/l.distance,l.decay);}return sum;}
    static decorate(material){decorate(material);}
    static object(material){const exposure={value:1};decorate(material,exposure);return exposure;}
  };
})();
