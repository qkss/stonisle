// 极致画质的后期：整帧先画进一张 HDR 画布，再做两件事——
//   泛光：亮处（太阳、天空、灯、岩浆、水面高光）提出来，缩小后模糊两轮，叠回去，亮的东西周围有一圈柔光；
//   色调映射：电影里常用的 ACES 曲线，暗部更沉、中间调更通透、亮部不死白，整体像拍出来的而不是画出来的。
// 只在“极致”档打开；普通、高画质两档完全不经过这里，和以前一模一样。
// 用法：每帧 begin() 之后照常画场景和手，最后 end() 合成到屏幕。
(() => {
  const quadVS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  class PostFX {
    constructor(renderer) {
      this.r = renderer; this.strength = .55; this.threshold = .88; this.exposure = 1.05;
      const gl = renderer.getContext(), half = renderer.capabilities.isWebGL2 && (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
      const opt = { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
      this.scene = new THREE.WebGLRenderTarget(1, 1, { ...opt, depthBuffer: true });
      this.a = [new THREE.WebGLRenderTarget(1, 1, opt), new THREE.WebGLRenderTarget(1, 1, opt)]; // 1/2 分辨率
      this.b = [new THREE.WebGLRenderTarget(1, 1, opt), new THREE.WebGLRenderTarget(1, 1, opt)]; // 1/4 分辨率
      const mat = (fs, uniforms) => new THREE.ShaderMaterial({ vertexShader: quadVS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false });
      this.bright = mat(`uniform sampler2D tex; uniform float threshold; varying vec2 vUv;
        void main(){ vec3 c = texture2D(tex, vUv).rgb; float l = max(c.r, max(c.g, c.b)); float w = smoothstep(threshold, threshold + .25, l); gl_FragColor = vec4(c * w, 1.0); }`, { tex: { value: null }, threshold: { value: this.threshold } });
      this.blur = mat(`uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
        void main(){ vec3 s = texture2D(tex, vUv).rgb * .227;
          s += (texture2D(tex, vUv + dir * 1.385).rgb + texture2D(tex, vUv - dir * 1.385).rgb) * .316;
          s += (texture2D(tex, vUv + dir * 3.231).rgb + texture2D(tex, vUv - dir * 3.231).rgb) * .070;
          gl_FragColor = vec4(s, 1.0); }`, { tex: { value: null }, dir: { value: new THREE.Vector2() } });
      this.final = mat(`uniform sampler2D tex, bloomA, bloomB; uniform float strength, exposure; varying vec2 vUv;
        vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0.0, 1.0); }
        void main(){
          vec3 c = texture2D(tex, vUv).rgb + (texture2D(bloomA, vUv).rgb * .6 + texture2D(bloomB, vUv).rgb * .4) * strength;
          vec3 lin = pow(max(c, 0.0), vec3(2.2)) * exposure;            // 画面颜色是显示空间的，先换回线性再上曲线
          gl_FragColor = vec4(pow(aces(lin), vec3(1.0 / 2.2)), 1.0); }`,
        { tex: { value: null }, bloomA: { value: null }, bloomB: { value: null }, strength: { value: this.strength }, exposure: { value: this.exposure } });
      this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
      this.qs = new THREE.Scene(); this.qs.add(this.quad); this.cam = new THREE.Camera();
    }
    setSize(w, h, ratio) {
      const W = Math.max(1, Math.floor(w * ratio)), H = Math.max(1, Math.floor(h * ratio));
      this.scene.setSize(W, H); for (const t of this.a) t.setSize(W >> 1 || 1, H >> 1 || 1); for (const t of this.b) t.setSize(W >> 2 || 1, H >> 2 || 1);
    }
    pass(material, target) { this.quad.material = material; this.r.setRenderTarget(target); this.r.render(this.qs, this.cam); }
    begin() { this.r.setRenderTarget(this.scene); }
    end() {
      const r = this.r, auto = r.autoClear; r.autoClear = true;
      this.bright.uniforms.tex.value = this.scene.texture; this.pass(this.bright, this.a[0]);
      const blur = (src, tmp, w, h) => { // 横一遍竖一遍
        this.blur.uniforms.tex.value = src.texture; this.blur.uniforms.dir.value.set(1 / w, 0); this.pass(this.blur, tmp);
        this.blur.uniforms.tex.value = tmp.texture; this.blur.uniforms.dir.value.set(0, 1 / h); this.pass(this.blur, src);
      };
      blur(this.a[0], this.a[1], this.a[0].width, this.a[0].height);
      this.blur.uniforms.tex.value = this.a[0].texture; this.blur.uniforms.dir.value.set(0, 0); this.pass(this.blur, this.b[0]); // 缩到 1/4
      blur(this.b[0], this.b[1], this.b[0].width, this.b[0].height); blur(this.b[0], this.b[1], this.b[0].width, this.b[0].height);
      const u = this.final.uniforms; u.tex.value = this.scene.texture; u.bloomA.value = this.a[0].texture; u.bloomB.value = this.b[0].texture; u.strength.value = this.strength; u.exposure.value = this.exposure;
      this.pass(this.final, null); r.autoClear = auto;
    }
  }
  window.PostFX = PostFX;
})();
