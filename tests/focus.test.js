'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {odds21,route21,synergy21}=require('../public/focus');
const {neighbors}=require('../public/manor');
test('Defence preview includes ties, fear and zero dice',()=>{
 assert.deepEqual([0,1,2,4].map(b=>odds21(3,b,7).pct),[0,4,15,63]);
 assert.equal(odds21(0,3,3).pct,100);assert.equal(odds21(0,2,3).pct,0);
 for(let n=0;n<5;n++)for(let strength=1;strength<=14;strength++)for(let b=0;b<=9;b++){
   const r=odds21(n,b,strength);
   assert.equal(r.total,3**n);
   assert.ok(r.wins<=r.total&&r.wins>=0);
   assert.ok(r.pct<=odds21(n,b+1,strength).pct);
 }
});
test('Custom path respects walls, adjacency, repeats and character limits',()=>{
 let r=['k1'];
 for(const next of ['k2','k5','z4']){
   assert.equal(route21(r,next,3,[[r.at(-1),next].sort().join('|')],neighbors),null);
   if(r.length===3)assert.equal(route21(r,next,2,[],neighbors),null);
   r=route21(r,next,3,[],neighbors);
 }
 assert.deepEqual(r,['k1','k2','k5','z4']);
 assert.equal(route21(['k1','k2'],'k1',3,[],neighbors),null);
 assert.equal(route21(['k1'],'z4',3,[],neighbors),null);
});
test('Exchange hints require a matching recipient',()=>{
 const h={character:'sofia',inventory:[{kind:'ammo'}]};
 assert.ok(synergy21('revolver',h));assert.ok(synergy21('lantern',h));
 assert.equal(synergy21('toolbox',h),'');assert.equal(synergy21('ammo',h),'');
});
