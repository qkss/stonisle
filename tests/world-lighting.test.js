const assert=require('assert'),vm=require('vm'),fs=require('fs');
class V {constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}copy(p){Object.assign(this,p);return this;}distanceToSquared(p){return (this.x-p.x)**2+(this.y-p.y)**2+(this.z-p.z)**2;}}
class Light {constructor(c,i,d){this.color={value:c,setHex(v){this.value=v;}};this.intensity=i;this.distance=d;this.position=new V();this.shadow={mapSize:{set(){}},camera:{}};}}
const ctx={window:{},THREE:{PointLight:Light,Vector3:V}};vm.runInNewContext(fs.readFileSync('src/client/world/world-lighting.js','utf8'),ctx);
const world={get:(x,y,z)=>y===10?3:0},scene={add(){}},light=new ctx.window.WorldLighting(scene,world);
assert.equal(light.skyAt(0,5,0),.015);assert.equal(light.skyAt(0,11,0),1);
world.get=(x,y,z)=>y===10?50:0;assert.equal(light.skyAt(0,5,0),1,'玻璃透天光');
world.get=()=>0;assert.equal(light.skyAt(0,0,0),1);
for(let i=0;i<100;i++){light.update(.016,true,new V(),0);assert.ok(light.torch.intensity>1.04&&light.torch.intensity<1.26,'闪烁幅度小且连续');}
light.update(.016,false,new V(),0);assert.equal(light.torch.intensity,0,'切走火把立即关闭光源');assert.equal(light.torch.distance,12);
light.update(.016,true,new V(),1);assert.ok(light.torch.intensity>.104&&light.torch.intensity<.126,'露天白天火把降到约一成');
world.get=(x,y,z)=>y===10?3:0;light.skyCache=null;light.update(.016,true,new V(),1);assert.ok(light.torch.intensity>.85,'白天有屋顶的洞穴火把不减亮');
world.get=()=>0;
assert(!light.torch.castShadow,'手持火把不投影子');
assert.ok(Math.pow(1-4/light.torch.distance,light.torch.decay)>.5,'四格距离仍保留一半以上光强');
assert.equal(light.add('held-torch'),light.torch,'同名光源复用');
const mounted=new V(0,0,0);mounted.torch=true;light.lampChunks.set('torch:test',[mounted]);
light.update(.016,false,new V(),0);assert.equal(light.wallTorches.length,1);assert(light.placed.every(l=>l.intensity===0),'墙火把不占普通点光源槽');
light.update(.016,false,new V(),1);assert.equal(light.wallTorches.length,1);
light.lampChunks.clear();light.update(.016,false,new V(),0);assert.equal(light.wallTorches.length,0,'移除后关闭放置光源');
// 遮挡处的散射光：旁边 3 格内有露天的地方就不是全黑
world.get=(x,y,z)=>y===10&&x===0&&z===0?6:0;assert.equal(light.skyAt(.5,5,.5),.55,'一根树枝下面：四周露天，55%');
world.get=(x,y,z)=>y===10&&Math.abs(x)<=1&&Math.abs(z)<=1?6:0;assert.equal(light.skyAt(.5,5,.5),.32,'3×3 遮挡的正中间：32%');
world.get=(x,y,z)=>y===10&&x>=0?3:0;assert.equal(light.skyAt(2.5,5,.5),.2,'屋檐往里第 3 格：20%');assert.equal(light.skyAt(3.5,5,.5),.015,'屋檐往里第 4 格：全黑');
world.get=()=>0;
console.log('天空遮挡、玻璃透光、火把范围、闪烁幅度与切换测试通过');
// Lava emits real warm light, is capped for large pools, and disappears after removal.
const lavaData=new Uint16Array(16*16*64);lavaData[2+2*16+4*256]=287;lavaData[6+2*16+4*256]=287;
world.chunk=()=>lavaData;world.get=(x,y,z)=>y===4&&z===2&&(x===2||x===6)?287:0;
light.chunk(0,0);light.update(.016,false,new V(3,5,3),0);
assert(light.lavaLights[0].intensity>1.7);assert.equal(light.lavaLights[0].distance,11);
const before=light.lavaLights[0].intensity;light.update(.7,false,new V(3,5,3),0);assert.notEqual(light.lavaLights[0].intensity,before);
assert(light.lavaLights.length<=4);light.drop(0,0);light.update(.016,false,new V(3,5,3),0);assert(light.lavaLights.every(l=>l.intensity===0));
console.log('Lava sources, gentle pulse, light budget and removal passed');

world.get=(x,y,z)=>y===180?3:0;
assert.equal(light.skyAt(0,160,0),.015,'高山洞穴屋顶仍遮挡天光');
world.get=()=>0;light.lampChunks.clear();
const nearLamps=[1,2,3,4].map(x=>new V(x,0,0));
const wallTorch=new V(6,0,0);wallTorch.torch=true;
light.lampChunks.set('lamps',nearLamps);light.lampChunks.set('torch:priority',[wallTorch]);
light.update(.016,false,new V(),0);
assert(light.wallTorches.includes(wallTorch),'装饰灯不能挤掉附近火把的照明');
assert.equal(light.placed.length,4,'不增加点光源预算');
const far=new V(0,0,-48);far.torch=true;light.lampChunks.set('far',[far]);
light.update(.016,false,new V(),0);assert(light.wallTorches.includes(far),'48 格外的墙火把仍照亮自己的周围');
const many=Array.from({length:30},(_,i)=>Object.assign(new V(i,0,0),{torch:true}));
light.lampChunks.set('many',many);light.update(.016,false,new V(),0);assert.equal(light.wallTorches.length,24,'墙火把着色器预算固定');
light.lampChunks.clear();light.lampChunks.set('far',[far]);light.update(.016,false,new V(0,0,100),0);assert.equal(light.wallTorches.length,0,'范围外光源释放');
assert.equal(light.torch.color.value,0xffe4c7);
console.log('Distant mounted torches, independent light budget, removal and held-light exposure passed');
// 墙上的火把和手持火把在同样距离、同样朝向下亮度要接近：手持可以略亮，但不能差出一截（曾经差到墙火把周围几乎全黑）。
const WL=ctx.window.WorldLighting,src=fs.readFileSync('src/client/world/world-lighting.js','utf8');
for(const d of [1,3,6,9])for(const facing of [0,.3,1]){const r=WL.torchLevel('placed',d,facing)/WL.torchLevel('held',d,facing);assert.ok(r>=.8&&r<=1.05,`墙火把 / 手持火把 = ${r.toFixed(2)}（${d} 格）`);}
assert.ok(WL.torchLevel('placed',3,1)>.6,'三格外正对墙火把的表面至少六成亮');
assert.ok(src.includes('wallTorchPower[wi]*fall*(facing+${TORCH_FILL')&&src.includes('pow(max(1.0-dist/${TORCH_RANGE'),'墙火把着色器和手持火把共用同一条衰减公式');
// 室内总光照上限：单支火把三格外不被压，叠多少光也到不了贴图本色的 1.0（浅色木板不发白）。
const knee=+src.match(/LIGHT_KNEE=([.\d]+)/)[1],cap=+src.match(/LIGHT_CAP=([.\d]+)/)[1];
assert.ok(WL.torchLevel('placed',3,1)<=knee+.03,'单支墙火把基本在拐点以下');assert.ok(cap>knee&&cap<=.95,'叠加光照的上限低于贴图本色');
console.log('Placed torch and held torch brightness stay close');
