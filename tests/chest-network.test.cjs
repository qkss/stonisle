const {spawn}=require('node:child_process'),assert=require('node:assert/strict');
(async()=>{const child=spawn(process.execPath,['src/server/server.js','8789'],{cwd:__dirname+'/..',stdio:['ignore','pipe','pipe']}),abort=new AbortController();try{
 await new Promise((r,j)=>{child.stdout.once('data',r);child.once('error',j);});
 const base='http://127.0.0.1:8789',post=async(path,b)=>{const r=await fetch(base+path,{method:'POST',body:JSON.stringify(b)});assert.equal(r.status,200);return r.json();};
 const key='0,10,0';await post('/net/open',{on:true,edits:{[key]:196},home:{chests:{[key]:{8:20}},signs:{}}});
 for(const id of ['host','alice','bob']){const stream=await fetch(base+'/net/events?id='+id+(id==='host'?'':'&guest=1'),{signal:abort.signal});await stream.body.getReader().read();await post('/net/send?id='+id,[{t:'p',x:.5,y:10,z:1,yaw:0}]);}
 const tx=(who,q)=>post('/net/chest?id='+who,{key,...q});
 let r=await tx('alice',{op:'put',action:'deposit',id:8,n:12,index:0});assert.equal(r.n,12);assert.equal(r.home.chests[key][8],32);
 r=await tx('alice',{op:'put',action:'deposit',id:8,n:12,index:0});assert.equal(r.n,12);assert.equal(r.home.chests[key][8],32,'retry does not double deposit');
 // A stale host whole-home snapshot must never overwrite a newer guest transaction.
 await post('/net/send?id=host',[{t:'h',d:{signs:{},chests:{[key]:{8:20}}}}]);
 const both=await Promise.all(['alice','bob'].map((who,i)=>tx(who,{op:'take'+i,action:'withdraw',id:8,n:32,index:0})));
 assert.equal(both.reduce((n,r)=>n+r.n,0),32,'concurrent withdrawals conserve inventory');
 r=await tx('alice',{op:'seed',action:'deposit',id:4,n:64,index:5});assert.equal(r.home.chestSlots[key][5].n,64);
 r=await tx('alice',{op:'half',action:'move',id:4,n:32,index:5,target:6});assert.equal(r.home.chestSlots[key][5].n,32);assert.equal(r.home.chestSlots[key][6].n,32);
 r=await tx('bob',{op:'mixed',action:'deposit',id:8,n:7,index:5});assert.equal(r.home.chestSlots[key][7].id,8,'mismatched target advances to empty slot');
 r=await tx('alice',{op:'half-out',action:'withdraw',id:4,n:16,index:6});assert.equal(r.items[0].n,16);
 const hello=await(await fetch(base+'/net/hello?guest=1')).json();assert.equal(hello.state.home.chestSlots[key][6].n,16,'late join gets latest slots');
 await post('/net/send?id=bob',[{t:'p',x:100,y:10,z:100,yaw:0}]);r=await tx('bob',{op:'far',action:'withdraw',id:4,n:32,index:5});assert.equal(r.ok,false);
 const packed=await tx('alice',{op:'pack',action:'pack'});assert.equal(packed.ok,true);assert.equal(packed.items.reduce((a,v)=>a+v.n,0),55);assert.equal(packed.home.chests[key],undefined);
 r=await tx('host',{op:'after-pack',action:'withdraw',id:4,n:32,index:5});assert.equal(r.ok,false);
 r=await tx('alice',{op:'pack',action:'pack'});assert.deepEqual(r.items,packed.items,'lost-response retry returns same receipt');
 await post('/net/send?id=host',[{t:'h',d:{signs:{},chests:{[key]:{4:64}}}}]);r=await tx('host',{op:'read-packed',action:'read'});assert.equal(r.ok,false,'stale home cannot resurrect mined chest');
 await post('/net/send?id=host',[{t:'b',x:0,y:10,z:0,id:76}]);r=await tx('alice',{op:'new-chest',action:'deposit',id:8,n:3});assert.equal(r.n,3);
 // Four chests form a vertical wall, with one authoritative 108-slot view.
 const group=['2,10,0','3,10,0','2,11,0','3,11,0'];
 await post('/net/send?id=host',group.map(k=>{const [x,y,z]=k.split(',').map(Number);return {t:'b',x,y,z,id:196};}));
 await post('/net/send?id=bob',[{t:'p',x:3,y:10,z:1,yaw:0}]);
 r=await tx('alice',{key:group[3],op:'merged-deposit',action:'deposit',id:4,n:64,index:107,group});assert.equal(r.n,64);assert.equal(r.home.chestSlots[group[3]][26].n,64);
 const claims=await Promise.all(['alice','bob'].map((who,i)=>tx(who,{key:group[i],op:'merged-take'+i,action:'withdraw',id:4,n:64,index:107,group})));
 assert.equal(claims.reduce((n,r)=>n+r.n,0),64,'clicking different merged members cannot duplicate a stack');
 await tx('alice',{key:group[0],op:'merged-seed',action:'deposit',id:8,n:64,index:27,group});
 r=await tx('bob',{key:group[3],op:'merged-pack',action:'pack'});assert.equal(r.ok,true);assert.equal(r.home.chests[group[1]][8],64,'packing one member preserves the others');
 r=await tx('alice',{key:group[0],op:'merged-stale',action:'withdraw',id:8,n:64,index:27,group});assert.equal(r.ok,false,'topology changes invalidate stale global slot indices');
 r=await tx('alice',{key:group[1],op:'merged-single',action:'withdraw',id:8,n:64,index:0,group:[group[1]]});assert.equal(r.n,64,'invalid L shape is three independent inventories');
 console.log('Guest chest deposit/withdraw, half-stack drag, stale snapshots, concurrent claims, retries, distance and mining passed');
}finally{abort.abort();child.kill();}})().catch(e=>{console.error(e);process.exitCode=1;});
