// Optional GPU regression: PLAYWRIGHT_MODULE=/path/to/playwright THREE_JS_PATH=/path/to/three-r128.js node tools/check-cave-lighting.cjs
// Uses the same r128 renderer and production materials/post FX; no game saves are touched.
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs=require('fs');
const output=process.env.LIGHTING_OUTPUT || '/tmp/voxel-lighting-render';fs.mkdirSync(output,{recursive:true});
(async()=>{
const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
const page=await browser.newPage({viewport:{width:640,height:480}});
const errors=[];page.on('console',m=>{if(m.type()==='error'||/DataTexture is too big|INVALID_/.test(m.text()))errors.push(m.text());});page.on('pageerror',e=>errors.push(e.message));
await page.setContent('<body style="margin:0"></body>');
if(process.env.THREE_JS_PATH)await page.addScriptTag({path:process.env.THREE_JS_PATH});
else await page.addScriptTag({url:'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'});
await page.evaluate(()=>window.Core={H:96,see:()=>false,BLOCKS:{3:{tiles:[0]}}});
for(const file of ['world/realism.js','world/world-lighting.js','core/post-fx.js'])await page.addScriptTag({path:path.join(__dirname,'../src/client',file)});
const results=await page.evaluate(webgl1=>{
const canvas=document.createElement('canvas');
const r=new THREE.WebGLRenderer({canvas,preserveDrawingBuffer:true,...(webgl1?{context:canvas.getContext('webgl')}: {})});r.setSize(640,480);document.body.append(r.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0);
const camera=new THREE.PerspectiveCamera(65,640/480,.1,40);camera.position.set(0,1.5,4);camera.lookAt(0,1.5,-3);
const cv=document.createElement('canvas');cv.width=165*128;cv.height=128;const g=cv.getContext('2d');
for(let y=0;y<128;y++)for(let x=0;x<cv.width;x++){const c=80+Math.floor(35*(.5+.5*Math.sin(x*1.73+y*2.13)));g.fillStyle=`rgb(${c},${c},${c})`;g.fillRect(x,y,1,1);}
const tex=new THREE.CanvasTexture(cv);const base=new THREE.MeshPhongMaterial({map:tex,vertexColors:true,shininess:4,specular:0x111111});const ultra=Realism.blockMaterial(tex,165);ultra.refresh(cv,128,r.capabilities);
WorldLighting.decorate(base);WorldLighting.decorate(ultra);
const walls=[];function wall(w,h,x,y,z,rx,ry){const geo=new THREE.PlaneGeometry(w,h,w,h);const n=geo.attributes.position.count;geo.setAttribute('color',new THREE.Float32BufferAttribute(new Array(n*3).fill(.65),3));geo.setAttribute('skyAccess',new THREE.Float32BufferAttribute(new Array(n).fill(.015),1));geo.setAttribute('blockGlow',new THREE.Float32BufferAttribute(new Array(n).fill(0),1)); // Sample the stone tile without neighboring atlas tiles.
const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)*.98+.01)/165,uv.getY(i)*.98+.01);
const m=new THREE.Mesh(geo,base);m.position.set(x,y,z);m.rotation.set(rx,ry,0);scene.add(m);walls.push(m);}
wall(8,4,0,2,-6,0,0);wall(8,12,0,0,0,-Math.PI/2,0);wall(12,4,-4,2,0,0,Math.PI/2);wall(12,4,4,2,0,0,-Math.PI/2);
scene.add(new THREE.AmbientLight(0xdfe8ff,.85));
const lighting=new WorldLighting(scene,{get:(x,y,z)=>y===10?3:0});lighting.update(0,true,new THREE.Vector3(.5,1.5,2.5),1);
const post=new PostFX(r);post.setSize(640,480,1);
window.fixture={r,scene,camera,walls,base,ultra,post,lighting};
return {webgl2:r.capabilities.isWebGL2,maxSize:r.capabilities.maxTextureSize,normalWidth:ultra.normalMap.image.width,encoding:r.outputEncoding,targetEncoding:post.scene.texture.encoding,light:lighting.torch.intensity};
},process.argv.includes('--webgl1'));console.log(results);
assert.equal(results.webgl2,!process.argv.includes('--webgl1'),'requested WebGL path is active');
assert.ok(results.normalWidth<=results.maxSize,'normal atlas must fit GPU');
assert.ok(results.light>1,'covered fixture must retain full torch intensity');
const samples={};
for(const [name,mat,post] of [['medium','base',false],['material-only','ultra',false],['post-only','base',true],['ultra','ultra',true]]){
samples[name]=await page.evaluate(({mat,post})=>{const f=fixture;f.walls.forEach(m=>m.material=f[mat]);if(post)f.post.begin();else f.r.setRenderTarget(null);f.r.render(f.scene,f.camera);if(post)f.post.end();const gl=f.r.getContext(),pixels=new Uint8Array(640*480*4);gl.readPixels(0,0,640,480,gl.RGBA,gl.UNSIGNED_BYTE,pixels);let sum=0,dark=0;for(let i=0;i<pixels.length;i+=4){const l=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];sum+=l;if(l<5)dark++;}return {mean:sum/(640*480),darkFraction:dark/(640*480),glError:gl.getError()};},{mat,post});console.log(name,samples[name]);assert.equal(samples[name].glError,0);await page.screenshot({path:path.join(output,name+'.png')});
}
assert.deepEqual(errors,[],'no shader/texture upload errors');
assert.ok(samples['material-only'].mean>samples.medium.mean*.5,'torch still illuminates detailed stone');
assert.ok(samples.ultra.mean>samples.medium.mean*.35,'post FX retains the lit cave');
console.log('GPU lighting regression passed; screenshots:',output);
} finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
