const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');

// Flat, independent tiles make invalid/reversed normals and atlas misalignment visible.
class Canvas {
  constructor(width = 0, height = 0) { this.width = width; this.height = height; this.draws = []; }
  getContext() {
    return {
      drawImage: (...args) => this.draws.push(args),
      getImageData: () => {
        const data = new Uint8ClampedArray(this.width * this.height * 4);
        for (let i = 0; i < data.length; i += 4) { data[i] = data[i + 1] = data[i + 2] = 128; data[i + 3] = 255; }
        return { data };
      },
    };
  }
}
class Material { constructor(options) { Object.assign(this, options); } }
class Texture {
  constructor(data, width, height) { this.image = { data, width, height }; }
  dispose() { this.disposed = true; }
}
const canvases = [];
const THREE = { MeshPhongMaterial: Material, Vector2: class {}, DataTexture: Texture,
  RGBAFormat: 1, NearestFilter: 2, LinearFilter: 3, LinearMipmapLinearFilter: 4 };
const ctx = { window: {}, THREE, Core: { BLOCKS: { 3: { tiles: [0] }, 82: { tiles: [2] } } },
  document: { createElement: () => { const c = new Canvas(); canvases.push(c); return c; } } };
vm.runInNewContext(fs.readFileSync('src/client/world/realism.js', 'utf8'), ctx);
const { blockMaterial } = ctx.window.Realism;

for (const maxTextureSize of [4096, 8192, 16384]) test(`165-tile atlas stays within GPU limit ${maxTextureSize}`, () => {
  const atlas = new Canvas(165 * 128, 128), material = blockMaterial({}, 165);
  material.refresh(atlas, 128, { maxTextureSize, isWebGL2: true });
  const size = Math.floor(maxTextureSize / 165), resized = canvases.at(-1);
  for (const texture of [material.normalMap, material.specularMap]) {
    assert.equal(texture.image.width, 165 * size);
    assert.equal(texture.image.height, size);
    assert.ok(texture.image.width <= maxTextureSize);
    assert.equal(texture.generateMipmaps, true);
  }
  assert.equal(resized.draws.length, 165);
  assert.deepEqual(resized.draws[164].slice(1), [164 * 128, 0, 128, 128, 164 * size, 0, size, size]);
  assert.equal(atlas.width, 21120, 'color atlas is not mutated');
  const { data, width } = material.normalMap.image;
  for (const x of [0, size - 1, size, width - 1]) assert.equal(data[x * 4 + 2], 255, 'flat normal faces outward');
  assert.equal(material.specularMap.image.data[3], 255, 'rock retains POM mask');
  assert.equal(material.specularMap.image.data[size * 4 + 3], 0, 'next tile retains non-rock mask');
});

test('WebGL 1 NPOT atlas uses a complete, non-mipmapped sampler and refresh disposes old maps', () => {
  const material = blockMaterial({}, 3), atlas = new Canvas(12, 4), before = canvases.length;
  material.refresh(atlas, 4, { maxTextureSize: 16, isWebGL2: false });
  assert.equal(canvases.length, before, 'no resizing when atlas fits');
  for (const t of [material.normalMap, material.specularMap]) {
    assert.equal(t.generateMipmaps, false);
    assert.equal(t.minFilter, THREE.LinearFilter);
  }
  const old = [material.normalMap, material.specularMap];
  material.refresh(atlas, 4, { maxTextureSize: 16, isWebGL2: true });
  assert.ok(old.every(t => t.disposed));
  assert.equal(material.normalMap.generateMipmaps, true);
});


test('rough stone retains weak highlights while amethyst keeps its separate finish', () => {
  const material = blockMaterial({}, 3);
  material.refresh(new Canvas(12, 4), 4, { maxTextureSize: 16, isWebGL2: true });
  const data = material.specularMap.image.data;
  const stone = data[0], crystal = data[8 * 4];
  assert.ok(stone > 0, 'stone still has a subtle reflection');
  assert.ok(crystal >= stone * 3.5, 'crystal keeps a stronger reflection than dry stone');
  assert.equal(data[3], 255, 'stone keeps height/parallax');
  assert.equal(data[8 * 4 + 3], 255, 'crystal keeps height/parallax');
});


test('high quality samples original albedo UVs without inferred height displacement', () => {
  const material = blockMaterial({}, 3);
  const shader = {fragmentShader:'#include <map_fragment>\n#include <lights_fragment_end>'};
  material.onBeforeCompile(shader);
  assert.ok(shader.fragmentShader.includes('#include <map_fragment>'));
  assert.ok(!shader.fragmentShader.includes('POM_UV'));
  assert.ok(!shader.fragmentShader.includes('pomDepth'));
  assert.ok(shader.fragmentShader.includes('diffuseColor.rgb * blockIrradiance'));
});

test('glass highlights cannot increase opacity or accumulate twice', () => {
  const m=ctx.window.Realism.glassPane();
  const shader={fragmentShader:'gl_FragColor = vec4( outgoingLight, diffuseColor.a );'};
  m.onBeforeCompile(shader);
  assert.ok(shader.fragmentShader.includes('vec4(outgoingLight, .055 + fres * .20)'));
  assert.ok(!shader.fragmentShader.includes('outgoingLight * .25'));
  for(const light of [0,1,10,100]){
    const glint=.22*(1-Math.exp(-light/.22));
    assert.ok(glint>=0 && glint<=.22);
  }
  assert.ok(m.specular<0x404040);
});
