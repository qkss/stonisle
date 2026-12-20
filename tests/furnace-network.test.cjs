const {spawn}=require('node:child_process'),assert=require('node:assert/strict');
const SharedFurnaces=require('../src/shared/shared-furnaces');
(async()=>{
 const child=spawn(process.execPath,['src/server/server.js','8791'],{cwd:__dirname+'/..',stdio:['ignore','pipe','pipe']}),abort=new AbortController(),events=new Map();
 try{
  await new Promise((resolve,reject)=>{child.stdout.once('data',resolve);child.once('error',reject);child.once('exit',code=>reject(Error('server exited '+code)));});
  const base='http://127.0.0.1:8791',post=async(path,b)=>{const r=await fetch(base+path,{method:'POST',body:JSON.stringify(b)});assert.equal(r.status,200);return r.json();};
  async function join(id){
   const stream=await fetch(base+'/net/events?id='+id+(id==='host'?'':'&guest=1'),{signal:abort.signal}),reader=stream.body.getReader();events.set(id,[]);
   (async()=>{let text='';const decoder=new TextDecoder();for(;;){const {done,value}=await reader.read();if(done)return;text+=decoder.decode(value,{stream:true});let end;while((end=text.indexOf('\n\n'))>=0){const entry=text.slice(0,end);text=text.slice(end+2);for(const line of entry.split('\n'))if(line.startsWith('data:'))events.get(id).push(JSON.parse(line.slice(5)));}}})().catch(e=>{if(e.name!=='AbortError')throw e;});
   await post('/net/send?id='+id,[{t:'p',x:.5,y:10,z:1,yaw:0}]);
  }
  async function until(fn,message){const end=Date.now()+6000;while(Date.now()<end){if(fn())return;await new Promise(r=>setTimeout(r,25));}throw Error(message);}
  await join('host');await new Promise(r=>setTimeout(r,150));assert(!events.get('host').some(e=>e.t==='furnaces'),'closed server must not send an empty furnace table to a reconnecting host');
  const key='0,10,0';await post('/net/open',{on:true,edits:{[key]:289}});for(const id of ['alice','bob'])await join(id);
  const tx=(who,q)=>post('/net/furnace?id='+who,{key,...q});
  let r=await tx('alice',{op:'ore',action:'deposit',id:841,n:12,slot:'ore'});assert.equal(r.n,12);
  await until(()=>['host','bob'].every(id=>events.get(id).some(e=>e.t==='furnaces'&&e.d.states[key]?.ore?.n===12)),'open observers did not receive deposit');
  r=await tx('alice',{op:'ore',action:'deposit',id:841,n:12});assert.equal(r.furnaces.states[key].ore.n,12,'retry must not duplicate deposit');
  r=await tx('alice',{op:'half-move',action:'move',id:841,n:6,slot:'ore',target:'ore1'});assert.equal(r.furnaces.states[key].ore.n,6);assert.equal(r.furnaces.states[key].ore1.n,6);
  const halves=await Promise.all(['alice','bob'].map(who=>tx(who,{op:'claim-half',action:'withdraw',id:841,n:6,slot:'ore1'})));assert.equal(halves.reduce((sum,v)=>sum+v.n,0),6,'parallel clients cannot both claim stack');
  r=await tx('alice',{op:'fuel',action:'deposit',id:840,n:1,slot:'fuel'});assert.equal(r.n,1);
  await until(()=>events.get('bob').some(e=>e.t==='furnaces'&&e.d.states[key]?.progress>0),'remote progress not synchronized');
  await until(()=>events.get('bob').some(e=>e.t==='furnaces'&&e.d.states[key]?.output?.n===1),'server did not smelt without client tick');
  await join('late');await until(()=>events.get('late').some(e=>e.t==='furnaces'&&e.d.states[key]?.output?.id===291),'late SSE join lost current furnace');
  const hello=await(await fetch(base+'/net/hello?guest=1')).json();assert.equal(hello.state.furnaces.states[key].output.id,291);
  const outputs=await Promise.all(['alice','bob'].map(who=>tx(who,{op:'output',action:'withdraw',id:291,n:64,slot:'output'})));assert.equal(outputs.reduce((sum,v)=>sum+v.n,0),1,'output claimed only once');
  await post('/net/send?id=bob',[{t:'p',x:100,y:10,z:100,yaw:0}]);r=await tx('bob',{op:'far',action:'withdraw',id:841,n:64,slot:'ore'});assert.equal(r.ok,false);
  const packed=await tx('alice',{op:'pack',action:'pack'});assert.equal(packed.ok,true);assert.equal(packed.items.reduce((sum,v)=>sum+v.n,0),5);assert.equal(packed.furnaces.states[key],undefined);
  r=await tx('alice',{op:'pack',action:'pack'});assert.deepEqual(r.items,packed.items,'retry preserves receipt after mining');
  r=await tx('host',{op:'pack-again',action:'pack'});assert.equal(r.ok,false,'mined furnace cannot be packed again');
  await until(()=>events.get('late').some(e=>e.t==='b'&&e.id===0),'mining block change did not reach observer');
  const safe=new SharedFurnaces({[key]:{ore:{id:841,n:1},fuel:{id:999,n:64}}});assert.equal(safe.states[key].fuel,null);assert.equal(safe.tick(.25),false);
  console.log('Furnace SSE observers, server smelting, half-stack move, concurrent input/output claims, late join, retry, distance, mining and saved-state validation passed');
 }finally{abort.abort();child.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
