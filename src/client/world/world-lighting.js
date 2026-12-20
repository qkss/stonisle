// Skylight is separate from local emitters: roofs block sky, not torch light.
(() => {
  // Blocks that never count as a roof: air, water, and everything Core marks see-through (leaves, glass, doors, panes, beds, plants).
  const see=typeof Core!=='undefined'?Core.see:b=>b===7||b===50; // Core is absent in the Node test
  const clear=b=>b===0||b===5||(b!==53&&see(b));
  // 灯照亮周围是烘在网格里的（geometry() 里按距离给每个顶点一个 blockGlow），不靠实时光源，灯再多也不费显卡。
  // lampDay：露天的地方白天把这份灯光压到 25%，免得大太阳下灯旁边发白；有屋顶的地方（室内、洞里）始终全亮。
  const LAMP_DAY={value:1};
  // Independent from the four movable PointLights: distant mounted torches still
  // illuminate their own wall. Fixed shader budget, shared uniforms, no extra draw calls.
  const WALL_LIMIT=24,WALL_POS={value:Array.from({length:WALL_LIMIT},()=>new THREE.Vector3())},WALL_POWER={value:new Float32Array(WALL_LIMIT)},WALL_COUNT={value:0};
  const SPREAD=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,0],[-2,0],[0,2],[0,-2],[3,0],[-3,0],[0,3],[0,-3]].map(([x,z])=>[x,z,Math.hypot(x,z)<1.1?.55:Math.hypot(x,z)<1.5?.45:Math.abs(x)+Math.abs(z)===2?.32:.2]); // 旁边露天的地方散进来多少光：贴着 55%，斜对角 45%，隔一格 32%，隔两格 20%
  function decorate(material,exposure=null){
    const previous=material.onBeforeCompile,cache=material.customProgramCacheKey.bind(material);
    material.onBeforeCompile=function(shader,renderer){
      previous.call(this,shader,renderer);
      if(exposure)shader.uniforms.skyAccess=exposure;
      shader.uniforms.lampDay=LAMP_DAY;
      shader.uniforms.wallTorchPosition=WALL_POS;shader.uniforms.wallTorchPower=WALL_POWER;shader.uniforms.wallTorchCount=WALL_COUNT;
      shader.vertexShader='varying vec3 vTorchWorld; varying vec3 vTorchNormal;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`vec4 torchWorld=vec4(transformed,1.0);
#ifdef USE_INSTANCING
      torchWorld=instanceMatrix*torchWorld;
#endif
      vTorchWorld=(modelMatrix*torchWorld).xyz;vTorchNormal=transformedNormal;
      #include <project_vertex>`);
      shader.vertexShader=(exposure?'uniform':'attribute')+' float skyAccess; varying float vSkyAccess; varying float vBlockGlow;'+(exposure?'':'attribute float blockGlow;')+'\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSkyAccess=skyAccess;vBlockGlow='+(exposure?'0.0':'blockGlow')+';');
      const shade=chunk=>chunk.replaceAll('getAmbientLightIrradiance( ambientLightColor )','getAmbientLightIrradiance( ambientLightColor ) * skyAccess').replace('getDirectionalDirectLightIrradiance( directionalLights[ i ], geometry, directLight );','getDirectionalDirectLightIrradiance( directionalLights[ i ], geometry, directLight ); directLight.color *= skyAccess;');
      shader.vertexShader=shader.vertexShader.replace('#include <lights_lambert_vertex>',shade(THREE.ShaderChunk.lights_lambert_vertex));
      shader.fragmentShader='uniform float lampDay; varying float vSkyAccess; varying float vBlockGlow;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vBlockGlow*mix(1.0,lampDay,clamp(vSkyAccess,0.0,1.0));');
      shader.fragmentShader='uniform vec3 wallTorchPosition[24];uniform float wallTorchPower[24];uniform int wallTorchCount;varying vec3 vTorchWorld;varying vec3 vTorchNormal;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float wallGlow=0.0;vec3 wallNormal=normalize(vTorchNormal)*(gl_FrontFacing?1.0:-1.0);
      for(int wi=0;wi<24;wi++){
        if(wi>=wallTorchCount)break;
        vec3 delta=wallTorchPosition[wi]-vTorchWorld;float dist=length(delta);
        // Same falloff and back-face fill as the held PointLight (torchLevel below), so both read alike at equal distance.
        float fall=pow(max(1.0-dist/${TORCH_RANGE.toFixed(2)},0.0),${TORCH_DECAY.toFixed(2)});
        vec3 dir=normalize((viewMatrix*vec4(delta/max(dist,0.001),0.0)).xyz);
        float facing=max(dot(wallNormal,dir),0.0);
        wallGlow+=wallTorchPower[wi]*fall*(facing+${TORCH_FILL.toFixed(2)}*(1.0-facing));
      }
      // Overlapping torches brighten a room without bleaching the albedo: a single torch (below 0.8) is untouched.
      if(wallGlow>0.8)wallGlow=0.8+0.5*(1.0-exp(-(wallGlow-0.8)/0.5));
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.0,0.91,0.80)*wallGlow;`);
      const frag=THREE.ShaderChunk.lights_fragment_begin.replaceAll('getAmbientLightIrradiance( ambientLightColor )','getAmbientLightIrradiance( ambientLightColor ) * vSkyAccess').replace('getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );','getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight ); directLight.color *= vSkyAccess;');
      // Low-cost local bounce approximation: use attenuated point light only,
      // strongest on back-facing surfaces; no global ambient lift or extra lights.
      const localBounce=frag.replace('getPointDirectLightIrradiance( pointLight, geometry, directLight );',
        'getPointDirectLightIrradiance( pointLight, geometry, directLight );\n reflectedLight.indirectDiffuse += diffuseColor.rgb * directLight.color * ('+TORCH_FILL.toFixed(2)+' * (1.0 - max(dot(geometry.normal,directLight.direction),0.0)));');
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',localBounce);
      // 柔和压亮：几盏灯加火把叠在一起时亮度会远超 1，整面墙变成一片白。最亮的通道超过 0.8 后平滑地压向 1，
      // 三个通道按同一个比例缩，颜色和贴图纹理都还在，只是不再刺眼。0.8 以下（绝大多数画面）完全不变。
      shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>',LOCAL_CAP+'{float peak=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));if(peak>0.8)gl_FragColor.rgb*=(0.8+0.2*(1.0-exp(-(peak-0.8)/0.2*0.35)))/peak;}\n#include <tonemapping_fragment>');
    };
    const key=cache();material.customProgramCacheKey=()=>key+'-sky-access-wall-torches-v8'+(exposure?'-object':'-terrain');
  }
  // 室内/夜里的总光照上限：几支火把 + 灯 + 手里的火把叠在一起时，浅色方块（木板、箱子、沙子）会被照成一片白。
  // 这里按“光照倍数”（画面颜色 ÷ 贴图本色）来压：超过 LIGHT_KNEE 后平滑压向 LIGHT_CAP，整块贴图按同一个比例缩，木纹和颜色都留着。
  // 单支火把三格外约 0.72，在拐点以下，不受影响；露天白天（vSkyAccess×白天）不压，太阳下的画面和以前一样。
  const LIGHT_KNEE=.7,LIGHT_CAP=.88;
  const LOCAL_CAP=`{float albedoPeak=max(max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),0.05);
      float lightLevel=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))/albedoPeak;
      if(lightLevel>${LIGHT_KNEE.toFixed(2)}){
        float capped=${LIGHT_KNEE.toFixed(2)}+${(LIGHT_CAP-LIGHT_KNEE).toFixed(2)}*(1.0-exp(-(lightLevel-${LIGHT_KNEE.toFixed(2)})/${(LIGHT_CAP-LIGHT_KNEE).toFixed(2)}));
        float outdoorDay=clamp(vSkyAccess,0.0,1.0)*clamp((1.0-lampDay)/0.75,0.0,1.0);
        gl_FragColor.rgb*=mix(capped,lightLevel,outdoorDay)/lightLevel;
      }}\n`;
  const LAMP=.8,GLOW=.7; // GLOW：灯烘在周围方块上的亮度上限（原来 .9）。 // 灯的实时光源：周围的方块已经有烘进网格的灯光了，这一份只用来照亮动物和手里的东西，不用太亮（原来 2.4）
  // Held light has moderate brightness and a soft twelve-block falloff.
  const TORCH_RANGE=12,TORCH_DECAY=1.15,TORCH_COLOR=0xffe4c7; // 淡暖白照明保留岩石本色；火焰自身仍是橙黄。
  const HELD_TORCH=1.15,PLACED_TORCH=1.0,TORCH_FILL=.32; // Moderate direct light; local fill keeps back-facing textures readable. 墙上的火把只比手持的暗一成多，衰减公式相同。
  // 一支火把在 dist 格外、朝向系数 facing（0 背光 … 1 正对）的表面上留下多少亮度；着色器里的墙火把和手持点光源都是这条公式。
  const torchLevel=(power,dist,facing=1)=>power*Math.pow(Math.max(1-dist/TORCH_RANGE,0),TORCH_DECAY)*(facing+TORCH_FILL*(1-facing));
  window.WorldLighting=class {
    constructor(scene,world){
      this.world=world;world.lighting=true;this.scene=scene;this.emitters=new Map();this.clock=0;this.lampChunks=new Map();this.lavaChunks=new Map();
      this.torch=this.add('held-torch',{color:TORCH_COLOR,intensity:0,range:TORCH_RANGE});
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
      this.skyCache=null;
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
    drop(cx,cz){this.skyCache=null;this.lampChunks.delete(cx+','+cz);this.lavaChunks.delete(cx+','+cz);}
    // 头顶有遮挡的地方不是一片死黑：旁边 3 格内只要有露天的地方，就有散进来的天光，离得越近越亮。
    // 树枝下、屋檐下、门口里面都还看得清；真正的室内深处和洞里四周都被挡住，才是全黑（.015）。
    roofAt(x,z){for(let y=(typeof Core!=='undefined'?Core.H:224)-1;y>=0;y--)if(!clear(this.world.get(x,y,z)))return y;return -1;}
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
      // No roof queries at night; static source skylight is cached for 0.5 s.
      const day=Math.max(0,Math.min(1,Number.isFinite(daylight)?daylight:0));
      if(day===0)return 1;
      const key=Math.floor(position.x)+','+Math.ceil(position.y)+','+Math.floor(position.z);
      if(!this.skyCache||this.clock>=this.skyCacheUntil){this.skyCache=new Map();this.skyCacheUntil=this.clock+.5;}
      if(!this.skyCache.has(key))this.skyCache.set(key,this.skyAt(position.x,position.y,position.z));
      const sky=day*this.skyCache.get(key);
      const t=Math.max(0,Math.min(1,(sky-.18)/.62));
      return 1-.9*t*t*(3-2*t); // Sunlit outdoors: 10%; caves and night retain full light.
    }
    update(dt,on,position,daylight){
      this.clock+=dt;this.torch.position.copy(position);
      LAMP_DAY.value=1-.75*Math.max(0,Math.min(1,Number.isFinite(daylight)?daylight:0));
      // Nearby torches must not lose their real light to four decorative lamps.
      const allSources=[...this.lampChunks.values()].flat();
      const walls=allSources.filter(p=>p.torch&&p.distanceToSquared(position)<96*96).sort((a,b)=>a.distanceToSquared(position)-b.distanceToSquared(position)).slice(0,WALL_LIMIT);
      WALL_COUNT.value=walls.length;this.wallTorches=walls;
      walls.forEach((p,i)=>{WALL_POS.value[i].copy(p);WALL_POWER.value[i]=PLACED_TORCH*this.torchScale(p,daylight)*(1+.025*Math.sin(this.clock*7+p.x+p.z));});
      const sources=allSources.filter(p=>!p.torch&&p.distanceToSquared(position)<324);
      const priority=p=>p.distanceToSquared(position)/(p.torch?4:1);
      const nearby=sources.sort((a,b)=>priority(a)-priority(b));
      this.placed.forEach((lamp,i)=>{const source=nearby[i],torch=source&&source.torch;lamp.intensity=source?(torch?PLACED_TORCH*this.torchScale(source,daylight)*(1+.045*Math.sin(this.clock*7+i)+.025*Math.sin(this.clock*13.7+i)):LAMP):0;lamp.color.setHex(torch?TORCH_COLOR:0xffbc70);lamp.distance=torch?TORCH_RANGE:7;lamp.decay=torch?TORCH_DECAY:2;if(source)lamp.position.copy(source);});
      const molten=[...this.lavaChunks.values()].flat().filter(p=>p.distanceToSquared(position)<400).sort((a,b)=>a.distanceToSquared(position)-b.distanceToSquared(position));
      const chosen=[];for(const p of molten){if(chosen.every(q=>p.distanceToSquared(q)>6.25))chosen.push(p);if(chosen.length===this.lavaLights.length)break;}
      this.lavaLights.forEach((lamp,i)=>{const p=chosen[i];if(!p){lamp.intensity=0;return;}lamp.position.copy(p);
        const phase=p.x*.43+p.z*.31,pulse=1+.06*Math.sin(this.clock*.78+phase)+.035*Math.sin(this.clock*1.13-phase);
        lamp.intensity=2.0*(.35+.65*this.torchScale(p,daylight))*pulse;
      });
      this.torch.intensity=on?HELD_TORCH*this.torchScale(position,daylight)*(1+.045*Math.sin(this.clock*7)+.025*Math.sin(this.clock*13.7)+.018*Math.sin(this.clock*3.2)):0;
    }
    // 手和手里的工具画在单独的小场景里（game.js 的 handScene），世界里的火把/灯照不到它们；按点光源同样的衰减算眼睛这里有多亮，交给手的补光。
    localAt(pos){let sum=0;for(const l of [...this.placed,...this.lavaLights])if(l.intensity>0){const d=l.position.distanceTo(pos);if(d<l.distance)sum+=l.intensity*Math.pow(1-d/l.distance,l.decay);}for(const [i,p] of (this.wallTorches||[]).entries()){sum+=torchLevel(WALL_POWER.value[i],Math.sqrt(p.distanceToSquared(pos)));}return Math.min(sum,1.1);}
    static torchLevel(kind,dist,facing){return torchLevel(kind==='held'?HELD_TORCH:PLACED_TORCH,dist,facing);}
    static decorate(material){decorate(material);}
    static object(material){const exposure={value:1};decorate(material,exposure);return exposure;}
  };
})();
