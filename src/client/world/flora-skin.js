// 植物的写实皮肤（只在极致画质用）：花、花苞、贴地叶子、浆果丛、树苗、花藤这些贴片换成会受光的材质。
//   细节起伏：直接拿贴图集本身当凹凸图（叶脉、花瓣纹理的明暗变成表面起伏），不需要额外的图片；
//   微光：一点点柔和的高光，像叶面的蜡质光泽；
//   透光：朝着太阳看过去时，叶子和花瓣被太阳从背后照透，亮起来、颜色更饱和（这是植物最"真"的地方）。
// 普通、高画质两档植物还是原来的材质，完全不变。
(() => {
  function material(tex) {
    const m = new THREE.MeshPhongMaterial({ map: tex, bumpMap: tex, bumpScale: .35, vertexColors: true, alphaTest: .5, specular: 0x1c2214, shininess: 22 });
    m.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { // 透光：视线越是对着太阳（从叶子背面看过去），越亮；饱和一点，像阳光穿过叶片
          float back = pow(clamp(dot(normalize(-vViewPosition), directionalLights[0].direction) * .5 + .5, 0.0, 1.0), 3.0); // 范围放宽：斜着对着太阳也会透一些
          vec3 c = diffuseColor.rgb; c = mix(vec3(dot(c, vec3(.299, .587, .114))), c, 1.5);
          reflectedLight.indirectDiffuse += max(c, 0.0) * directionalLights[0].color * back * 1.4;
        }
        #endif`);
    };
    m.customProgramCacheKey = () => 'flora-skin';
    return m;
  }
  window.FloraSkin = { material };
})();
