const test=require('node:test');
const assert=require('node:assert/strict');
const {exitReady,highlights}=require('../public/night.js');
test('Exit hint distinguishes team, personal keys and map holder',()=>{
 const a={role:'survivor',hp:1,position:'z5',inventory:[],keys:3},b={...a,hp:2,inventory:[{kind:'map'}]};
 const s={players:[a,b],keysFound:5};
 assert.ok(exitReady(s,a));b.position='k1';assert.ok(!exitReady(s,a));
 s.crossroads=true;assert.ok(!exitReady(s,a));assert.ok(exitReady(s,b));
 a.keys=2;a.position='k1';assert.ok(!exitReady(s,a));s.crossroads=false;
 assert.ok(exitReady(s,a));s.keysFound=4;assert.ok(!exitReady(s,a));
});
test('Highlights refer to actual event indices, including mixed rewards',()=>{
 const events=[{combat:{total:9,strength:1}},{combat:{total:5,strength:5}},
   {offeredMap:true,discarded:['План здания']},{found:'map'},{snapshot:{team:[{hp:1,escaped:true}]}},{}];
 assert.deepEqual(highlights(events).map(e=>e.i),[1,2,3,4,5]);
 assert.deepEqual(highlights([]),[]);
 const snapshots=[['a'],[],[]].map(readyExit=>({snapshot:{team:[{id:'a',hp:2}],readyExit}}));
 assert.match(highlights(snapshots)[0].title,/утрачены/);
});