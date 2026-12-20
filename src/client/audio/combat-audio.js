// Small synthesized effects; no asset downloads and no audio before user interaction.
(() => {
 let ctx,noise,lastSwing=-1,lastHit=-1;
 const key='stonisle.combatAudio';let enabled=localStorage.getItem(key)!=='off';
 function unlock(){
  if(!enabled)return;
  const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
  if(!ctx){ctx=new Audio();noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.3),ctx.sampleRate);const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;}
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }
 function burst(hit){
  if(!enabled||!ctx||ctx.state!=='running')return;
  const now=ctx.currentTime;if(now-(hit?lastHit:lastSwing)<(hit?.12:.25))return;
  if(hit)lastHit=now;else lastSwing=now;
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),duration=hit?.13:.22;
  src.buffer=noise;filter.type=hit?'lowpass':'bandpass';filter.Q.value=hit?.65:.7;
  filter.frequency.setValueAtTime(hit?1800:650,now);filter.frequency.exponentialRampToValueAtTime(hit?220:1900,now+duration*.35);filter.frequency.exponentialRampToValueAtTime(hit?110:350,now+duration);
  gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(hit?.24:.11,now+.018);gain.gain.exponentialRampToValueAtTime(.001,now+duration);
  src.connect(filter);filter.connect(gain);gain.connect(ctx.destination);src.start(now);src.stop(now+duration);src.onended=()=>{src.disconnect();filter.disconnect();gain.disconnect();};
  if(hit){const osc=ctx.createOscillator(),g=ctx.createGain();osc.frequency.setValueAtTime(145,now);osc.frequency.exponentialRampToValueAtTime(55,now+.11);g.gain.setValueAtTime(.13,now);g.gain.exponentialRampToValueAtTime(.001,now+.12);osc.connect(g);g.connect(ctx.destination);osc.start(now);osc.stop(now+.13);osc.onended=()=>{osc.disconnect();g.disconnect();};}
 }
 function pickup(){if(!enabled||!ctx||ctx.state!=='running')return;const now=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(660,now);o.frequency.exponentialRampToValueAtTime(1320,now+.08);g.gain.setValueAtTime(.001,now);g.gain.exponentialRampToValueAtTime(.08,now+.01);g.gain.exponentialRampToValueAtTime(.001,now+.12);o.connect(g);g.connect(ctx.destination);o.start(now);o.stop(now+.13);o.onended=()=>{o.disconnect();g.disconnect();};} // 捡起东西：一声短短往上滑的“叮”
 let lastCraft=-1;
 function craft(){
  unlock();if(!enabled||!ctx||ctx.state!=='running')return;
  const now=ctx.currentTime;if(now-lastCraft<.15)return;lastCraft=now;
  for(const [delay,freq,volume] of [[0,210,.11],[.09,740,.055],[.15,990,.04]]){
   const o=ctx.createOscillator(),g=ctx.createGain(),t=now+delay;o.type=delay?'sine':'triangle';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(freq*(delay?1.01:.55),t+.09);
   g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(volume,t+.006);g.gain.exponentialRampToValueAtTime(.001,t+.14);
   o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.15);o.onended=()=>{o.disconnect();g.disconnect();};
  }
 }
 let lastLaser=0;
 function laser(fire,k=0){unlock();if(!enabled||!ctx||ctx.state!=='running')return;const now=ctx.currentTime,interval=.46-.40*Math.max(0,Math.min(1,k));if(!fire&&now-lastLaser<interval)return;lastLaser=now;
 const duration=fire?5:Math.min(.20,interval*.8),src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),tone=ctx.createOscillator(),tg=ctx.createGain(),lfo=ctx.createOscillator(),mod=ctx.createGain();src.buffer=noise;src.loop=true;filter.type='bandpass';filter.Q.value=2;filter.frequency.setValueAtTime(fire?2300:380+1800*k,now);filter.frequency.exponentialRampToValueAtTime(fire?500:500+2100*k,now+duration);gain.gain.setValueAtTime(.001,now);gain.gain.linearRampToValueAtTime(fire?.065:.008+.018*k,now+.03);gain.gain.exponentialRampToValueAtTime(.001,now+duration);tone.type='sawtooth';tone.frequency.setValueAtTime(fire?210:100+250*k,now);tone.frequency.exponentialRampToValueAtTime(fire?60:120+280*k,now+duration);tg.gain.value=fire?.007:.003;lfo.frequency.value=fire?45:22+25*k;mod.gain.value=180;lfo.connect(mod);mod.connect(filter.frequency);src.connect(filter);tone.connect(tg);tg.connect(filter);filter.connect(gain);gain.connect(ctx.destination);src.start();tone.start();lfo.start();src.stop(now+duration);tone.stop(now+duration);lfo.stop(now+duration);src.onended=()=>[src,filter,gain,tone,tg,lfo,mod].forEach(n=>n.disconnect());
 }
 function chest(){ // 开箱子：锁扣"咔"一下、木头合页"吱——"、盖子掀到头"咚"
  unlock();if(!enabled||!ctx||ctx.state!=='running')return;
  const now=ctx.currentTime,parts=[];
  const click=ctx.createBufferSource(),hp=ctx.createBiquadFilter(),cg=ctx.createGain();click.buffer=noise;hp.type='highpass';hp.frequency.value=2600;
  cg.gain.setValueAtTime(.001,now);cg.gain.exponentialRampToValueAtTime(.16,now+.003);cg.gain.exponentialRampToValueAtTime(.001,now+.035);
  click.connect(hp);hp.connect(cg);cg.connect(ctx.destination);click.start(now);click.stop(now+.04);parts.push(click,hp,cg);
  const t=now+.05,o=ctx.createOscillator(),wob=ctx.createOscillator(),wg=ctx.createGain(),bp=ctx.createBiquadFilter(),g=ctx.createGain();
  o.type='sawtooth';o.frequency.setValueAtTime(150,t);o.frequency.linearRampToValueAtTime(235,t+.28);wob.frequency.value=23;wg.gain.value=14;wob.connect(wg);wg.connect(o.frequency);
  bp.type='bandpass';bp.frequency.value=1100;bp.Q.value=4;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.05,t+.05);g.gain.setValueAtTime(.05,t+.2);g.gain.exponentialRampToValueAtTime(.001,t+.3);
  o.connect(bp);bp.connect(g);g.connect(ctx.destination);o.start(t);wob.start(t);o.stop(t+.31);wob.stop(t+.31);parts.push(o,wob,wg,bp,g);
  const u=now+.33,th=ctx.createOscillator(),tg=ctx.createGain();th.frequency.setValueAtTime(120,u);th.frequency.exponentialRampToValueAtTime(58,u+.1);
  tg.gain.setValueAtTime(.001,u);tg.gain.exponentialRampToValueAtTime(.14,u+.006);tg.gain.exponentialRampToValueAtTime(.001,u+.12);
  th.connect(tg);tg.connect(ctx.destination);th.start(u);th.stop(u+.13);parts.push(th,tg);
  th.onended=()=>{for(const n of parts)n.disconnect();};
 }
 let lastBite=-1;
 function bite(){
  unlock();if(!enabled||!ctx||ctx.state!=='running')return;
  const t=ctx.currentTime;if(t-lastBite<.18)return;lastBite=t;
  for(const delay of [0,.065]){const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),at=t+delay;
   src.buffer=noise;f.type='bandpass';f.Q.value=.8;f.frequency.setValueAtTime(1700,at);f.frequency.exponentialRampToValueAtTime(300,at+.15);
   g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(delay?.10:.19,at+.008);g.gain.exponentialRampToValueAtTime(.001,at+.16);
   src.connect(f);f.connect(g);g.connect(ctx.destination);src.start(at);src.stop(at+.17);src.onended=()=>{src.disconnect();f.disconnect();g.disconnect();};
  }
 }
 let lastBurn=-1;
 function burn(){
  unlock();if(!enabled||!ctx||ctx.state!=='running')return;
  const t=ctx.currentTime;if(t-lastBurn<.45)return;lastBurn=t;
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=noise;src.loop=true;
  f.type='bandpass';f.Q.value=.65;f.frequency.setValueAtTime(1900,t);f.frequency.exponentialRampToValueAtTime(680,t+.43);
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.085,t+.035);g.gain.setValueAtTime(.06,t+.2);g.gain.exponentialRampToValueAtTime(.001,t+.44);
  src.connect(f);f.connect(g);g.connect(ctx.destination);src.start(t);src.stop(t+.45);src.onended=()=>{src.disconnect();f.disconnect();g.disconnect();};
 }
 window.CombatAudio={laserCharge:k=>laser(false,k),laserFire:()=>laser(true),unlock,bite,burn,swing:()=>burst(false),hit:()=>burst(true),pickup,craft,chest};
 document.addEventListener('pointerdown',unlock,{capture:true});document.addEventListener('keydown',unlock,{capture:true});
 const toggle=document.getElementById('combatAudio');if(toggle){toggle.checked=enabled;toggle.onchange=()=>{enabled=toggle.checked;localStorage.setItem(key,enabled?'on':'off');if(enabled)unlock();};}
})();
