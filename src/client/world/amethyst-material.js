// Faceted block finish, shared by terrain and held/icon geometry.
(()=>{
 function decorate(material,tiles){
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   const varying='varying vec3 crystalWorld; varying vec3 crystalNormal;\n';
   shader.vertexShader=varying+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncrystalWorld=(modelMatrix*vec4(position,1.0)).xyz;crystalNormal=normalize(mat3(modelMatrix)*normal);');
   shader.fragmentShader=varying+'vec2 crystalHash(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float crystalMask=0.0;vec3 crystalGlint=vec3(0.0);
    #ifdef USE_MAP
    crystalMask=step(34.0,vUv.x*${tiles}.0)*step(vUv.x*${tiles}.0,35.0);
    if(crystalMask>.5){
     vec2 uv=vec2(fract(vUv.x*${tiles}.0),vUv.y);
     vec2 p=uv*vec2(4.6,2.7),cell=floor(p),local=fract(p),delta=vec2(0.0),seed=vec2(0.0);float first=10.0,second=10.0;
     for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
      vec2 g=vec2(float(x),float(y)),h=crystalHash(cell+g),r=g+.16+h*.68-local;float d=dot(r,r);
      if(d<first){second=first;first=d;delta=-r;seed=h;}else second=min(second,d);
     }
     float angle=atan(delta.y,delta.x),sector=floor((angle+3.141593)/1.047198)*1.047198-2.617994;
     vec2 facet=vec2(cos(sector),sin(sector));float plane=dot(delta,facet);
     vec3 n=normalize(crystalNormal),u=normalize(abs(n.y)>.5?vec3(1,0,0):cross(vec3(0,1,0),n)),v=normalize(cross(n,u));
     vec3 fn=normalize(n*.85+u*facet.x*.52+v*facet.y*.52),view=normalize(cameraPosition-crystalWorld);
     vec3 reflected=reflect(-view,fn);float rim=pow(1.0-max(0.0,dot(fn,view)),3.0);
     float depth=.5+.5*sin(plane*12.0+seed.x*8.0+dot(view,u)*1.7+dot(view,v));
     vec3 body=mix(vec3(.23,.085,.38),vec3(.72,.43,.91),seed.y*.6+depth*.4);
     body*=.85+.60*max(0.0,dot(fn,normalize(vec3(-.4,.85,.3))));
     float seam=smoothstep(.008,.055,second-first),edge=1.0-smoothstep(.009,.025,second-first);
     diffuseColor.rgb=mix(vec3(.12,.065,.18),body,seam)+vec3(.32,.23,.42)*edge;
     float sky=pow(max(0.0,reflected.y*.5+.5),4.0),shine=pow(max(0.0,dot(reflected,normalize(vec3(-.45,.8,.35)))),65.0),broad=pow(max(0.0,dot(reflected,normalize(vec3(.6,.65,-.3)))),16.0);
     crystalGlint=vec3(.27,.25,.38)*sky+vec3(.88,.92,1.0)*shine*1.4+vec3(.28,.18,.48)*(broad*.5+rim*.35)+vec3(.22,.16,.32)*edge*rim;
    }
    #endif
   `);
   const finish='if(crystalMask>.5){float lightLevel=clamp(dot(outgoingLight,vec3(.2126,.7152,.0722))*3.0,0.0,1.0);outgoingLight+=crystalGlint*lightLevel;}\n';
   shader.fragmentShader=shader.fragmentShader.replace('#include <output_fragment>',finish+'#include <output_fragment>').replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',finish+'gl_FragColor = vec4( outgoingLight, diffuseColor.a );');
  };
  material.customProgramCacheKey=()=>key+'|amethyst-facets-v2';material.needsUpdate=true;
 }
 window.AmethystMaterial={decorate};
})();
