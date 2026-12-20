// Alpha-tested branch cards; identical vertex wind in color and shadow passes.
(() => {
  // One world-space wind field for leaves, grass, and both shadow passes.
  const windShader=`
    uniform float vegetationTime;
    attribute vec2 leafWind;
    const vec2 windDir=vec2(.848,.530);
    float vegetationBend(vec3 worldPosition,float phase){
      float downwind=dot(worldPosition.xz,windDir);
      float gust=.5+.5*sin(vegetationTime*1.65-downwind*.48);
      float swell=.5+.5*sin(vegetationTime*.57-downwind*.14);
      float flutter=sin(vegetationTime*4.2-downwind*1.1+phase)*.008;
      return .018+gust*(.075+swell*.055)+flutter;
    }
  `;

  function speciesAtlas(oak){
    const size=256,canvas=document.createElement('canvas');canvas.width=size*11;canvas.height=size;
    const c=canvas.getContext('2d');
    for(let species=0;species<11;species++){
      if(species===0){c.drawImage(oak,0,0,oak.width,oak.height,0,0,size,size);continue;}
      c.save();c.translate(species*size,0);
      const leaf=(x,y,a,length,width,color,kind='oval')=>{
        c.save();c.translate(x,y);c.rotate(a);
        const g=c.createLinearGradient(-width,0,width,-length);g.addColorStop(0,'#284827');g.addColorStop(.45,color);g.addColorStop(.58,'#98af63');g.addColorStop(1,'#395f34');c.fillStyle=g;c.beginPath();c.moveTo(0,0);
        if(kind==='triangle'){c.lineTo(-width,-length*.55);c.lineTo(0,-length);c.lineTo(width,-length*.55);}
        else if(kind==='lobed'){for(let k=1;k<=10;k++){let t=k/10;c.lineTo(-width*Math.sin(t*Math.PI)*(k%2?.65:1),-length*t);}for(let k=9;k>=0;k--){let t=k/10;c.lineTo(width*Math.sin(t*Math.PI)*(k%2?.65:1),-length*t);}}
        else{c.bezierCurveTo(-width,-length*.25,-width*.8,-length*.75,0,-length);c.bezierCurveTo(width*.8,-length*.75,width,-length*.25,0,0);}c.closePath();c.fill();
        c.strokeStyle='#bac58a99';c.lineWidth=.9;c.beginPath();c.moveTo(0,0);c.lineTo(0,-length*.94);c.stroke();
        if(width>7){c.strokeStyle='#b0c18355';c.lineWidth=.65;for(let k=1;k<6;k++)for(const sign of [-1,1]){c.beginPath();c.moveTo(0,-length*k/7);c.lineTo(sign*width*.66,-length*(k+.8)/7);c.stroke();}}
        c.restore();
      };
      c.strokeStyle='#69754a';c.lineWidth=3;c.beginPath();c.moveTo(128,243);c.quadraticCurveTo(135,140,117,20);c.stroke();
      if(species===10){ // Palm: arching feather frond, narrow paired leaflets.
       for(let n=0;n<17;n++)for(const sign of [-1,1])leaf(128+(n-8)*.6,226-n*11,sign*(1.05-n*.018),55+27*Math.sin(n/17*Math.PI),4.2,'#6b974e');
       leaf(118,51,0,45,5,'#729c50');
      }else if(species===7){ // Banana: broad continuous blade with a strong midrib and torn margins.
       leaf(128,244,0,230,85,'#7d9c48');
       c.globalCompositeOperation='destination-out';for(let n=0;n<9;n++){const yy=50+n*19;for(const sign of [-1,1]){c.beginPath();c.moveTo(128+sign*80,yy);c.lineTo(128+sign*25,yy+13);c.lineTo(128+sign*82,yy+4);c.fill();}}c.globalCompositeOperation='source-over';
      }else if(species===3){ // Cedar: dense, fine needle sprays.
       for(let n=0;n<13;n++)for(const sign of [-1,1]){const yy=226-n*15,xx=128+sign*(10+Math.sin(n)*3);for(let k=0;k<6;k++)leaf(xx+sign*k*6,yy-k*3,sign*(.55+k*.09),28,1.7,'#668b65');}
      }else if(species===2||species===9){ // Walnut / lychee: paired oval or pointed compound leaflets.
       for(let n=0;n<6;n++)for(const sign of [-1,1])leaf(128,224-n*31,sign*.85,species===2?66:72,species===2?20:13,species===2?'#829c50':'#56854a');leaf(121,65,0,53,15,'#658b43');
      }else{
       const mango=species===6,grape=species===8,birch=species===1;
       for(let n=0;n<(grape?7:11);n++){
        const sign=n%2?1:-1,yy=232-n*(grape?27:18),xx=128+sign*(12+(n%3)*11);
        c.beginPath();c.moveTo(128,yy+8);c.lineTo(xx,yy);c.stroke();
        leaf(xx,yy,sign*(.55+(n%3)*.15),mango?82:grape?67:birch?42:55,mango?12:grape?38:birch?20:24,mango?'#668947':birch?'#94ac58':'#79994d',grape?'lobed':birch?'triangle':'oval');
       }
      }c.restore();
    }return canvas;
  }
  window.Foliage=class {
    constructor(atlas,tiles,onLoad){
      this.time={value:0};this.natural={value:1};this.shadowClock=0;
      const placeholder=document.createElement('canvas');placeholder.width=placeholder.height=1;
      const map=new THREE.CanvasTexture(placeholder);this.map=map;map.anisotropy=4;
      const image=new Image();image.onload=()=>{
        const canvas=speciesAtlas(image);map.image=canvas;map.needsUpdate=true;onLoad();
      };image.onerror=()=>console.warn('Leaf cluster texture failed to load');
      image.src='assets/texture-packs/natural-v1/leaf-cluster.webp';
      this.basic=new THREE.MeshBasicMaterial({map,vertexColors:true,alphaTest:.45,side:THREE.DoubleSide});
      this.lit=new THREE.MeshLambertMaterial({map,vertexColors:true,alphaTest:.45,side:THREE.DoubleSide});
      this.depth=new THREE.MeshDepthMaterial({map,alphaTest:.45,side:THREE.DoubleSide,depthPacking:THREE.RGBADepthPacking});
      for(const [i,material]of [this.basic,this.lit,this.depth].entries()){
        material.onBeforeCompile=shader=>{
          shader.uniforms.vegetationTime=this.time;shader.uniforms.leafNatural=this.natural;shader.uniforms.leafAtlas={value:atlas};shader.uniforms.leafColumns={value:11};
          shader.vertexShader=windShader+shader.vertexShader;
          shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
            vec3 leafWorld=(modelMatrix*vec4(position,1.0)).xyz;
            float bend=vegetationBend(leafWorld,leafWind.y)*leafWind.x*1.1;
            transformed.xz+=windDir*bend;
            transformed.y-=bend*.12;
          `);
          if(i<2){
            shader.fragmentShader='uniform float leafNatural;uniform float leafColumns;uniform sampler2D leafAtlas;\n'+shader.fragmentShader;
            shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
              #ifdef USE_MAP
                if(leafNatural<.5&&vUv.x<1./leafColumns){
                  vec4 packLeaf=texture2D(leafAtlas,vec2((8.01+vUv.x*leafColumns*.98)/${tiles}.0,.01+vUv.y*.98));
                  diffuseColor.rgb=diffuse*mapTexelToLinear(packLeaf).rgb;
                  diffuseColor.a*=packLeaf.a;
                }
              #endif
            `);
          }else{
            shader.fragmentShader='uniform float leafNatural;uniform float leafColumns;uniform sampler2D leafAtlas;\n'+shader.fragmentShader;
            shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
              #ifdef USE_MAP
                if(leafNatural<.5&&vUv.x<1./leafColumns)diffuseColor.a*=texture2D(leafAtlas,vec2((8.01+vUv.x*leafColumns*.98)/${tiles}.0,.01+vUv.y*.98)).a;
              #endif
              #include <alphatest_fragment>
            `);
          }
        };
        material.customProgramCacheKey=()=>`foliage-species-wind-v4-${i}`;
      }
      for(const [name,source] of [['cherryBasic',this.basic],['cherryLit',this.lit],['cherryDepth',this.depth]]){
        const m=source.clone();m.map=CherryMaterial.texture();const compile=source.onBeforeCompile;
        m.onBeforeCompile=function(shader,renderer){compile.call(this,shader,renderer);shader.uniforms.leafColumns.value=1;shader.fragmentShader=shader.fragmentShader.replaceAll('8.01+vUv.x','74.01+vUv.x');};
        m.customProgramCacheKey=()=>name+'-blossom-wind-v1';this[name]=m;
      }
      this.grassBasic=new THREE.MeshBasicMaterial({map:atlas,vertexColors:true,side:THREE.DoubleSide});
      this.grassLit=new THREE.MeshLambertMaterial({map:atlas,vertexColors:true,side:THREE.DoubleSide});
      this.grassDepth=new THREE.MeshDepthMaterial({side:THREE.DoubleSide,depthPacking:THREE.RGBADepthPacking});
      for(const [i,material]of [this.grassBasic,this.grassLit,this.grassDepth].entries()){
        material.onBeforeCompile=shader=>{
          shader.uniforms.vegetationTime=this.time;
          shader.vertexShader=windShader+shader.vertexShader;
          shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
            vec3 grassWorld=(modelMatrix*vec4(position,1.0)).xyz;
            float bend=vegetationBend(grassWorld,leafWind.y)*leafWind.x;
            transformed.xz+=windDir*bend;
            transformed.y-=bend*.16;
          `);
        };
        material.customProgramCacheKey=()=>`grass-shared-wind-v3-${i}`;
      }
    }
    setPack(natural){this.natural.value=natural?1:0;}
    update(dt){this.time.value+=dt;this.shadowClock+=dt;if(this.shadowClock>.25){this.shadowClock=0;return true;}return false;}
  };
})();
