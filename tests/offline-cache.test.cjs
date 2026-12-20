const test=require('node:test'),assert=require('node:assert/strict');
const {strategy}=require('../sw.js'),scope='https://qkss.github.io/stonisle/';
test('offline cache: what is cached and how',()=>{
 const s=(url,o={})=>strategy(o.method||'GET',url,scope,!!o.nav,!!o.range);
 assert.equal(s(scope,{nav:true}),'page');assert.equal(s(scope+'?save=1',{nav:true}),'page');
 assert.equal(s(scope+'src/client/core/game.js?12%2F20%2F2026'),'versioned');
 assert.equal(s(scope+'assets/characters/explorer-materials.jpg'),'asset');
 assert.equal(s(scope+'net/events'),'skip','multiplayer always goes to the network');
 assert.equal(s(scope+'net/hello',{method:'POST'}),'skip');
 assert.equal(s(scope+'assets/voices/a.mp3',{range:true}),'skip','partial audio responses cannot be cached');
 assert.equal(s('https://qkss.github.io/other/x.js'),'skip','outside this site');
 assert.equal(s('https://example.com/three.js'),'skip');
});
