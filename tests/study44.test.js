'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {stats:g,cases}=require('../public/study44.json');
test('One million completed pairs and one million outcomes per rule',()=>{
 assert.equal(cases,10800);
 assert.equal(g.pairs.n,1000000);
 for(const key of ['current','printed']){
   const branch=g[key];
   assert.equal(branch.n,g.pairs.n);
   assert.equal(branch.survivors+branch.monster+branch.shared,branch.n);
   assert.ok(branch.rounds>=branch.n);
   for(const axis of [
     ['butcher','ghost','maniac'],['keys','radio'],['coop','individual'],
     ['wound/early','wound/late','wound/never'],['map/none','map/early','map/late','map/missed']
   ])assert.equal(axis.reduce((v,k)=>v+g[key+'/'+k].n,0),branch.n);
   const teams=Object.keys(g).filter(k=>k.startsWith(key+'/team/'));
   assert.equal(teams.length,10);
   assert.equal(teams.reduce((total,t)=>total+g[t].n,0),branch.n);
   for(const k of Object.keys(g).filter(k=>k.startsWith(key+'/item/'))){
     const x=g[k];assert.ok(x.shown>=x.taken&&x.taken>=x.used&&x.taken>=x.won,k);
   }
 }
});
test('Only exhaustion under the printed rule accounts for outcome differences',()=>{
 const {pairs,current,printed}=g;
 assert.equal(current.expired,0);
 assert.equal(printed.expired,pairs.changed);
 assert.equal(current.survivors-printed.survivors,pairs.extraWins);
 assert.equal(current.shared-printed.shared,pairs.extraShared);
 assert.equal(printed.monster-current.monster,pairs.extraWins+pairs.extraShared);
 assert.ok(printed.forced<=printed.expired);
 assert.ok(pairs.changed>=pairs.extraWins+pairs.extraShared);
 assert.ok(pairs.excluded>=pairs.mismatch);
});
test('Matched initial decks can lead to a main entrance escape one round after the printed deadline',()=>{
 process.env.MANOR_SIM='1';
 const {simulate}=require('../server');
 const options={hunter:'ghost',team:['sofia','anna','johnson'],level:1,huntLevel:1,difficulty:1,priority39:'keys'};
 function run(study44){
   let value=-1515126677;
   const draw39=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296};
   const previous=Math.random;
   try{Math.random=draw39;return simulate({...options,draw39,study44})}
   finally{Math.random=previous}
 }
 const actual=run('current'),deadline=run('printed');
 assert.equal(actual.deal39,deadline.deal39);
 assert.equal(deadline.expired44,true);
 assert.equal(deadline.forced44,true);
 assert.equal(deadline.winner,'monster');
 assert.equal(actual.winner,'survivors');
 assert.equal(actual.round,deadline.round+1);
 assert.match(actual.reason,/Холле/);
});
