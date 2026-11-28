// 高画质（High 档）的写实加成，和鹅卵石、花草皮肤同一套思路，但覆盖常用的东西：
//   树叶、草丛、樱花：朝着太阳看过去时被照透，亮起来（Lambert 材质在顶点里算光，加在同一处）；
//   动物：一圈柔和的边缘光，像逆光下的毛茸茸轮廓，不再是硬邦邦的色块；
//   普通方块：从当前贴图集（标准或自然材质包都行）的明暗算出法线图和高光图——
//     暗的地方当成凹下去（砖缝、木纹、石头裂隙），受光时有真实的起伏；石头类有一点微光，泥土沙子是哑光。
// 前两项用同一个开关 Realism.ultra（0/1）控制，中、高两档都开（game.js setHQ），切换画质不用重新编译着色器；方块材质只在 High 档换上。
(() => {
  const ultra = { value: 0 };
  function lambert(material, { leaf = 0, fur = 0 }) {
    const prev = material.onBeforeCompile, key = material.customProgramCacheKey.bind(material);
    material.onBeforeCompile = function (shader, renderer) {
      prev.call(this, shader, renderer); shader.uniforms.uUltra = ultra;
      shader.vertexShader = 'uniform float uUltra;\n' + shader.vertexShader.replace('#include <lights_lambert_vertex>', `#include <lights_lambert_vertex>
        #if NUM_DIR_LIGHTS > 0
        if (uUltra > 0.5) {
          vec3 L = directionalLights[0].direction, C = directionalLights[0].color, V = geometry.viewDir, add = vec3(0.0);
          ${leaf ? `add += C * pow(clamp(dot(-V, L) * .5 + .5, 0.0, 1.0), 3.0) * ${leaf.toFixed(2)};` : ''}
          ${fur ? `float rim = 1.0 - abs(dot(geometry.normal, V)); add += (C * .6 + ambientLightColor * .5) * rim * rim * ${fur.toFixed(2)};` : ''}
          vLightFront += add;
          #ifdef DOUBLE_SIDED
          vLightBack += add;
          #endif
        }
        #endif`);
    };
    material.customProgramCacheKey = () => key() + '|realism' + leaf + ',' + fur;
    return material;
  }

  // 方块：法线图 + 高光图，和贴图集逐格对齐
  const GLASS_TILE = 17; // 有框玻璃（50）：High 档框是拉丝铝型材——core.js 画成立体的铝条，这里给铝条上材质（偏冷银灰、细拉丝、窄而亮的高光、映天光），框里画的两道反光去掉，换成真的玻璃面（glassPane）
  const ROCK = [3, 9, 10, 11, 12, 13, 14, 51, 52, 55, 56, 57, 58, 80, 81, 82, 83, 84, 85, 86, 90, 91, 92, 154, 155, 156, 157, 158]; // 石头、砖、矿、水泥一类：有点微光
  // Dry masonry/rough stone: keep crystals, metal, polished stone and marble distinct.
  const ROUGH_STONE = [3, 9, 10, 51, 55, 81, 90, 91, 92, 154, 157, 158];
  function surfaces(atlas, TS, tiles, capabilities) {
    // CanvasTexture is resized by Three.js, but DataTexture is not. Keep whole
    // atlas tiles within the GPU limit before deriving normals/height/specular.
    // Otherwise failed uploads sample black, turning normals into (-1,-1,-1).
    const limit = capabilities.maxTextureSize || 4096;
    const size = Math.min(TS, Math.floor(limit / tiles));
    if (size < 1) throw new RangeError('Block atlas exceeds the GPU texture limit');
    if (size !== TS) {
      const resized = document.createElement('canvas');
      resized.width = size * tiles; resized.height = size;
      const context = resized.getContext('2d');
      for (let t = 0; t < tiles; t++) context.drawImage(atlas, t * TS, 0, TS, TS, t * size, 0, size, size);
      atlas = resized; TS = size;
    }
    const W = atlas.width, H = atlas.height, src = atlas.getContext('2d').getImageData(0, 0, W, H).data;
    const lum = new Float32Array(W * H); for (let i = 0; i < W * H; i++) lum[i] = (src[i * 4] * .299 + src[i * 4 + 1] * .587 + src[i * 4 + 2] * .114) / 255;
    const rock = new Set(); for (const id of ROCK) for (const t of Core.BLOCKS[id]?.tiles || []) rock.add(t);
    const rough = new Set(); for (const id of ROUGH_STONE) for (const t of Core.BLOCKS[id]?.tiles || []) rough.add(t);
    // 高度图：明暗稍微糊一下（去掉颗粒噪点），每格自己拉满 0–1，再开个方让石头顶部圆鼓、缝隙窄而深
    const hgt = new Float32Array(W * H), R = Math.max(1, TS >> 6);
    for (let t = 0; t < tiles; t++) {
      let lo = 1, hi = 0;
      for (let y = 0; y < H; y++) for (let tx = 0; tx < TS; tx++) {
        let sum = 0, n = 0; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { sum += lum[t * TS + ((tx + dx + TS) % TS) + ((y + dy + H) % H) * W]; n++; }
        const v = sum / n, i = t * TS + tx + y * W; hgt[i] = v; lo = Math.min(lo, v); hi = Math.max(hi, v);
      }
      for (let y = 0; y < H; y++) for (let tx = 0; tx < TS; tx++) { const i = t * TS + tx + y * W; hgt[i] = Math.sqrt(Math.max(0, (hgt[i] - lo) / Math.max(1e-3, hi - lo))); }
    }
    const nrm = new Uint8Array(W * H * 4), spec = new Uint8Array(W * H * 4), k = 2.4 * TS / 64, fw = TS * 4 / 64; // k：起伏强度按每格像素数换算；fw：玻璃框的宽度
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = Math.floor(x / TS), tx = x - t * TS, i = (x + y * W) * 4, isRock = rock.has(t), isRough = rough.has(t);
      const at = (dx, dy) => (isRock ? hgt : lum)[t * TS + ((tx + dx + TS) % TS) + ((y + dy + TS) % TS) * W]; // 每格自己循环，不串到隔壁格；石头类用高度图，法线和视差对得上
      let nx, ny;
      if (t === GLASS_TILE) { // 玻璃框（铝型材）：外侧朝外倾、内侧朝玻璃倾，受光时有明暗过渡
        const d = [tx + .5, TS - tx - .5, y + .5, TS - y - .5], e = Math.min(...d), side = d.indexOf(e), f = e / fw, c = f < .22 ? -.65 : f > .78 ? .45 : 0; // 铝型材：中间平，两边窄窄一道倒角
        nx = side === 0 ? c : side === 1 ? -c : 0; ny = side === 2 ? c : side === 3 ? -c : 0; // c<0 在外侧：法线背离玻璃；c>0 在内侧：朝向玻璃
      } else { nx = -(at(1, 0) - at(-1, 0)) * k * (isRough ? .4 : isRock ? 1.6 : 1); ny = -(at(0, 1) - at(0, -1)) * k * (isRough ? .4 : isRock ? 1.6 : 1); }
      const len = Math.hypot(nx, ny, 1);
      nrm[i] = (nx / len * .5 + .5) * 255; nrm[i + 1] = (-ny / len * .5 + .5) * 255; nrm[i + 2] = (1 / len * .5 + .5) * 255; nrm[i + 3] = hgt[x + y * W] * 255; // a：高度（视差用）
      const s = t === GLASS_TILE ? .95 * 255 : (isRough ? .05 : isRock ? .32 : .07) * (.45 + .55 * lum[x + y * W]) * 255; spec[i] = spec[i + 1] = spec[i + 2] = s; spec[i + 3] = isRock ? 255 : 0; // a：要不要做视差（石头类）
    }
    // WebGL 1 cannot mipmap an NPOT atlas; WebGL 2 can.
    const mipmaps = !!capabilities.isWebGL2 || ((W & (W - 1)) === 0 && (H & (H - 1)) === 0);
    const tex = data => { const d = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); d.magFilter = THREE.NearestFilter; d.minFilter = mipmaps ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; d.generateMipmaps = mipmaps; d.needsUpdate = true; return d; };
    return { normalMap: tex(nrm), specularMap: tex(spec) };
  }
  function blockMaterial(tex, atlasTiles) {
    const m = new THREE.MeshPhongMaterial({ map: tex, vertexColors: true, alphaTest: .5, specular: 0x5a5852, shininess: 22, normalScale: new THREE.Vector2(.9, .9) });
    const TL = atlasTiles.toFixed(1), swap = name => THREE.ShaderChunk[name].replaceAll('vUv', 'POM_UV');
    m.onBeforeCompile = shader => {
      // 石头类方块做视差：沿视线往贴图里"走"，找到高度图挡住视线的位置再取颜色——斜着看时石头真的挡住后面的缝，缝里更暗，
      // 不再像一张贴在平面上的立体照片（方块的外轮廓还是平的）。
      // map_fragment 保留成 include（岩浆的挂钩要在它后面接着插代码），用 #define 让它读视差后的坐标。玻璃框：漆成暖白，框和玻璃交界有一道细缝阴影。
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <normalmap_pars_fragment>', THREE.ShaderChunk.normalmap_pars_fragment.replaceAll('vUv.st', `vec2(vUv.x * ${TL}, vUv.y)`) + `
          #ifdef USE_NORMALMAP
          float pomH(vec2 c, float tile) { c = clamp(c, .002, .998); return texture2D(normalMap, vec2((tile + c.x) / ${TL}, c.y)).a; }
          #endif`)
        .replace('#include <map_fragment>', `
          vec2 POM_UV = vUv; float pomAO = 1.0, pomAlu = 0.0;
          float pomTile = floor(vUv.x * ${TL}); vec2 pomTu = vec2(vUv.x * ${TL} - pomTile, vUv.y);
          #if defined(USE_NORMALMAP) && defined(USE_SPECULARMAP)
          float pomDepth = texture2D(specularMap, vUv).a * .08;
          if (pomDepth > .001 && dot(vViewPosition, vViewPosition) < 784.0) { // 只在 28 格以内做：远处看不出视差，省下每个像素的 8 次采样
            vec3 N = normalize(vNormal), q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
            vec2 s0 = dFdx(vec2(vUv.x * ${TL}, vUv.y)), s1 = dFdy(vec2(vUv.x * ${TL}, vUv.y));
            vec3 q1p = cross(q1, N), q0p = cross(N, q0), T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
            float sc = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12)); T *= sc; B *= sc;
            vec3 V = normalize(vViewPosition), vt = vec3(dot(V, T), dot(V, B), dot(V, N));
            vec2 stp = vt.xy / max(vt.z, .3) * pomDepth / 8.0, c = pomTu; float found = 0.0;
            for (int i = 0; i < 8; i++) { // 每一层都采样（不提前跳出），求导数的地方保持一致
              vec2 cc = pomTu - stp * float(i); float hit = (1.0 - found) * step(1.0 - pomH(cc, pomTile), float(i) / 8.0);
              c = mix(c, cc, hit); found = max(found, hit);
            }
            c = mix(pomTu - stp * 8.0, c, found); c = clamp(c, .002, .998);
            POM_UV = vec2((pomTile + c.x) / ${TL}, c.y); pomAO = mix(.5, 1.0, pomH(c, pomTile));
          }
          #endif
          #define vUv POM_UV
          #include <map_fragment>
          #undef vUv
          diffuseColor.rgb *= pomAO;
          if (abs(pomTile - ${GLASS_TILE}.0) < .5) { float e = min(min(pomTu.x, pomTu.y), min(1.0 - pomTu.x, 1.0 - pomTu.y)); if (e > .07) discard;
            float across = (min(pomTu.x, 1.0 - pomTu.x) < min(pomTu.y, 1.0 - pomTu.y)) ? pomTu.x : pomTu.y, along = across == pomTu.x ? pomTu.y : pomTu.x;
            float brush = fract(sin(floor(across * 900.0) * 12.9898 + floor(along * 6.0) * 78.233) * 43758.5453);
            diffuseColor.rgb = vec3(.58, .61, .64) * (.9 + .16 * brush) * (e > .054 ? .3 : 1.0); pomAlu = e > .054 ? 0.0 : 1.0; }`)
        .replace('#include <specularmap_fragment>', swap('specularmap_fragment'))
        .replace('#include <normal_fragment_maps>', swap('normal_fragment_maps'))
        .replace('#include <lights_phong_fragment>', `#include <lights_phong_fragment>
          if (pomAlu > .5) { material.diffuseColor *= .55; material.specularShininess = 140.0; material.specularColor = vec3(1.0); } // 金属：漫反射弱、反射强`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          if (pomAlu > .5) { // 金属的光泽主要来自"映着的东西"：按反射方向从一个假的天空里取色——朝上映亮的天、朝下映暗的地，地平线一道亮带；再加太阳的一个尖锐亮点（泛光会把它晕开）
            vec3 Vd = normalize(vViewPosition), R = reflect(-Vd, normal), up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
            float ry = dot(R, up), lit = clamp(dot(ambientLightColor, vec3(.33)) * 1.6, 0.0, 1.0);
            vec3 env = mix(vec3(.16, .15, .14), vec3(.74, .82, .92), smoothstep(-.25, .55, ry)) + vec3(.5, .52, .55) * exp(-abs(ry) * 7.0);
            float fres = .55 + .45 * pow(1.0 - abs(dot(normal, Vd)), 3.0);
            reflectedLight.indirectSpecular += env * fres * (.25 + .75 * lit) * .85;
            #if NUM_DIR_LIGHTS > 0
            reflectedLight.directSpecular += directionalLights[0].color * pow(max(dot(R, directionalLights[0].direction), 0.0), 220.0) * 3.0;
            #endif
          }`);
    };
    m.customProgramCacheKey = () => 'realism-blocks-pom8';
    m.refresh = (atlas, TS, capabilities = {}) => { // 换材质包、重画贴图集之后重新算
      const old = [m.normalMap, m.specularMap], s = surfaces(atlas, TS, atlasTiles, capabilities); m.normalMap = s.normalMap; m.specularMap = s.specularMap; m.needsUpdate = true;
      for (const t of old) t?.dispose();
    };
    return m;
  }
  // 动物（High 档）：程序画的一张毛发图——上千根短毛顺着往下长，深浅不一，可以平铺；
  // 由毛的明暗算出法线图，受光时一缕一缕有起伏；再加一点很淡的光泽和一圈柔和的边缘光（逆光下毛茸茸的轮廓）。
  let fur = null;
  function furTextures() {
    if (fur) return fur;
    const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
    g.fillStyle = 'rgb(205,205,205)'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
    for (let i = 0; i < 1400; i++) {
      const h = (k) => Core.hash(i, k, 9137), x = h(1) * N, y = h(2) * N, len = 8 + h(3) * 16, a = Math.PI / 2 + (h(4) - .5) * .8, v = 95 + h(5) * 160; // 毛长一点、深浅反差大一点：小动物在屏幕上只有几十个像素，太细的毛会被平均掉
      g.strokeStyle = `rgba(${v},${v},${v},.7)`; g.lineWidth = 1.2 + h(6) * 1.6;
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * len, y + oy + Math.sin(a) * len); g.stroke(); } // 跨边界的毛也画全，平铺不露缝
    }
    const src = g.getImageData(0, 0, N, N).data, lum = (x, y) => src[(((x + N) % N) + ((y + N) % N) * N) * 4] / 255, nrm = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (lum(x + 1, y) - lum(x - 1, y)) * 3.5, dy = (lum(x, y + 1) - lum(x, y - 1)) * 3.5, len = Math.hypot(dx, dy, 1), i = (x + y * N) * 4;
      nrm[i] = (-dx / len * .5 + .5) * 255; nrm[i + 1] = (dy / len * .5 + .5) * 255; nrm[i + 2] = (1 / len * .5 + .5) * 255; nrm[i + 3] = 255;
    }
    const wrap = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; };
    return fur = { map: wrap(new THREE.CanvasTexture(cv)), normalMap: wrap(new THREE.DataTexture(nrm, N, N, THREE.RGBAFormat)) };
  }
  function furMaterial() {
    const t = furTextures(), m = new THREE.MeshPhongMaterial({ vertexColors: true, map: t.map, normalMap: t.normalMap, normalScale: new THREE.Vector2(1.2, 1.2), specular: 0x2a2620, shininess: 12 });
    m.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {
          float rim = 1.0 - abs(dot(normal, normalize(vViewPosition)));
          vec3 sunC = ambientLightColor * .45; // 跟着天色走：夜里环境光暗，轮廓光也暗，不会变成荧光
          #if NUM_DIR_LIGHTS > 0
          sunC += directionalLights[0].color * .45;
          #endif
          reflectedLight.indirectDiffuse += diffuseColor.rgb * sunC * rim * .9; // 轮廓一圈柔光
        }`);
    };
    m.customProgramCacheKey = () => 'realism-fur';
    return m;
  }
  // 玻璃面：几乎透明，正对着看几乎看不见，斜着看越来越像镜子（反出天空的颜色）；太阳照到时有一块很亮很小的高光
  function glassPane() {
    const m = new THREE.MeshPhongMaterial({ color: 0xe4f1f4, transparent: true, opacity: 1, depthWrite: false, specular: 0xffffff, shininess: 180 });
    m.onBeforeCompile = shader => {
      const OUT = 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );'; // r128 没有 output_fragment 这个片段，直接替换这一行
      if (!shader.fragmentShader.includes(OUT)) console.warn('glassPane: shader hook missing');
      shader.fragmentShader = shader.fragmentShader.replace(OUT, `
        float fres = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 4.0);
        vec3 sky = vec3(.62, .74, .86) * (ambientLightColor + .2);
        outgoingLight = mix(outgoingLight * .25, sky, fres * .7) + reflectedLight.directSpecular;
        gl_FragColor = vec4(outgoingLight, clamp(.07 + fres * .6 + dot(reflectedLight.directSpecular, vec3(.33)), 0.0, 1.0));`);
    };
    m.customProgramCacheKey = () => 'realism-glass';
    m.visible = false;
    return m;
  }
  window.Realism = { ultra, lambert, blockMaterial, furMaterial, glassPane };
})();
