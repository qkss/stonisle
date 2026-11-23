// 鹅卵石的写实皮肤（高画质下可选，设置里 "Realistic cobblestone"）：参考程序化 PBR 的做法，不用图片，开局时用代码算出三张图——
//   颜色图：灰里带冷暖的岩石底色、石英亮点和深色矿物斑点、小坑和缝里更暗；
//   法线图：由高度图算出来，石头表面有颗粒、小坑和起伏，受光时有细碎的明暗；
//   高光图：光滑凸起处亮、坑里哑，太阳下是石头的微光而不是塑料光。
// 用会受光的 Phong 材质渲染（和普通方块同一套灯光、阴影、天光遮挡），鹅卵石本身的 3D 圆石形状不变。
// 鹅卵石的 UV 指向贴图集第 3 格；着色器里把它换算回 0–1，直接采样这三张图（COB_UV）。
(() => {
  const N = 256, STONE_TILE = 3;
  function textures() {
    const h = Core.hash, P = N;
    const vn = (x, y, period, seed) => { // 可平铺的值噪声：period 格一循环
      const s = N / period, fx = x / s, fy = y / s, xi = Math.floor(fx), yi = Math.floor(fy); let u = fx - xi, v = fy - yi;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const g = (a, b) => h(((a % period) + period) % period, ((b % period) + period) % period, seed);
      return g(xi, yi) * (1 - u) * (1 - v) + g(xi + 1, yi) * u * (1 - v) + g(xi, yi + 1) * (1 - u) * v + g(xi + 1, yi + 1) * u * v;
    };
    const height = new Float32Array(P * P), tintA = new Float32Array(P * P), mineral = new Int8Array(P * P);
    const pits = Array.from({ length: 22 }, (_, i) => [h(i, 1, 501) * P, h(i, 2, 501) * P, 1.2 + h(i, 3, 501) * 3.2]);
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
      const i = x + y * P;
      let H = vn(x, y, 4, 11) * .35 + vn(x, y, 12, 12) * .3 + vn(x, y, 32, 13) * .2 + vn(x, y, 96, 14) * .15; // 大起伏 + 颗粒
      for (const [px, py, r] of pits) { let dx = Math.abs(x - px), dy = Math.abs(y - py); dx = Math.min(dx, P - dx); dy = Math.min(dy, P - dy); const d = Math.hypot(dx, dy); if (d < r) H -= (1 - d / r) ** 2 * .2; } // 小坑（跨边界也接得上）
      const sp = h(x, y, 777); if (sp > .9975) mineral[i] = 1; else if (sp < .0025) mineral[i] = -1; // 石英亮点 / 深色矿物：很少，只是偶尔一点
      height[i] = H; tintA[i] = vn(x, y, 3, 21);
    }
    const albedo = new Uint8Array(P * P * 4), normal = new Uint8Array(P * P * 4), spec = new Uint8Array(P * P * 4), at = (x, y) => height[((x + P) % P) + ((y + P) % P) * P];
    for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
      const i = x + y * P, H = height[i], k = i * 4, cav = Math.max(0, Math.min(1, (H - .15) * 1.6)); // cav：越低越暗（缝和坑里）
      const warm = tintA[i] - .5;
      let r = 150 + warm * 26, g = 148 + warm * 8, b = 144 - warm * 22; // 中性偏暖的灰，冷暖成片变化
      const shade = .62 + .38 * cav; r *= shade; g *= shade; b *= shade;
      if (mineral[i] > 0) { r += (200 - r) * .35; g += (198 - g) * .35; b += (194 - b) * .35; } else if (mineral[i] < 0) { r *= .8; g *= .8; b *= .82; } // 淡淡地混进去，不是一个个实心点
      albedo.set([r, g, b, 255], k);
      const dx = (at(x + 1, y) - at(x - 1, y)) * 3.2, dy = (at(x, y + 1) - at(x, y - 1)) * 3.2, len = Math.hypot(dx, dy, 1); // 高度差 → 法线
      normal.set([(-dx / len * .5 + .5) * 255, (dy / len * .5 + .5) * 255, (1 / len * .5 + .5) * 255, 255], k);
      const s = Math.max(0, Math.min(1, .15 + cav * .55 + (mineral[i] > 0 ? .15 : 0))) * 255; spec.set([s, s, s, 255], k);
    }
    const tex = (data, srgb) => { const t = new THREE.DataTexture(data, P, P, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
    return { map: tex(albedo), normalMap: tex(normal), specularMap: tex(spec) };
  }
  function material(atlasTiles) {
    const t = textures();
    const m = new THREE.MeshPhongMaterial({ ...t, normalScale: new THREE.Vector2(.55, .55), specular: 0x3c3a36, shininess: 18, vertexColors: true });
    const UV = `vec2(vUv.x * ${atlasTiles.toFixed(1)} - ${STONE_TILE.toFixed(1)}, vUv.y)`; // 贴图集第 3 格 → 0–1
    m.onBeforeCompile = shader => {
      const swap = name => THREE.ShaderChunk[name].replaceAll('vUv', 'COB_UV');
      shader.fragmentShader = `#define COB_UV ${UV}\n` + shader.fragmentShader
        .replace('#include <map_fragment>', swap('map_fragment'))
        .replace('#include <specularmap_fragment>', swap('specularmap_fragment'))
        .replace('#include <normalmap_pars_fragment>', swap('normalmap_pars_fragment'))
        .replace('#include <normal_fragment_maps>', swap('normal_fragment_maps'));
    };
    m.customProgramCacheKey = () => 'cobble-skin';
    return m;
  }
  window.CobbleSkin = { material };
})();
