const test=require('node:test'),assert=require('node:assert/strict'),{target}=require('../src/client/machines/quantum-portal.js');
test('quantum portal: links both ways and does not bounce',()=>{
 const A=[10.5,30,10.5],B=[90.5,44,-20.5],at=q=>({x:q[0],y:q[1],z:q[2]});
 assert.deepEqual(target([A],at(A),true),{to:-1,armed:true},'a single portal does nothing');
 assert.deepEqual(target([A,B],at(A),true),{to:1,armed:false},'A sends to B');
 assert.deepEqual(target([A,B],at(B),false),{to:-1,armed:false},'arriving at B does not send straight back');
 assert.deepEqual(target([A,B],{x:92.5,y:44,z:-20.5},false),{to:-1,armed:true},'stepping out re-arms');
 assert.deepEqual(target([A,B],at(B),true),{to:0,armed:false},'B sends to A');
 assert.equal(target([A,B],{x:10.5,y:33,z:10.5},true).to,-1,'flying over a portal does not trigger it');
});
