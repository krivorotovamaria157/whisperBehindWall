'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {advice}=require('../public/guide45');
const {decide}=require('../bot');

test('Million-match totals reconcile by category and item counts are bounded',()=>{
 const d=require('../public/balance51.json');
 const a=d.all;assert.equal(a.n,1e6);
 for(const [k,n] of Object.entries({team:10,bots:9,mode:20,priority:3,difficulty:5,wound:4})){
  const rows=Object.keys(d).filter(id=>id.startsWith(k+'/')).map(x=>d[x]);assert.equal(rows.length,n);
  for(const key of Object.keys(a))assert.equal(rows.reduce((t,r)=>t+(r[key]||0),0),a[key],k+' / '+key);
 }
 assert.equal(d.butcher.n+d.maniac.n+d.ghost.n,1e6);
 for(const [key,r] of Object.entries(d)){
  if(key.startsWith('item/'))assert(r.shown>=r.taken&&r.taken>=r.wins&&r.taken>=r.used,key);
  if(r.n)assert.equal((r.survivors||0)+(r.monster||0)+(r.shared||0),r.n,key);
 }
});

const hero=(id,hp,inventory)=>({id,role:'survivor',character:id,characterName:id==='anna'?'Анна':'Уильям',position:'k2',maxSlots:3,hp,inventory});
test('Level 3 hands the spare weaker weapon to an unarmed wounded ally',()=>{
 const a=hero('anna',2,[{uid:'a',kind:'axe',defense:1},{uid:'b',kind:'sword',defense:2}]);
 const b=hero('william',1,[]);
 const view={players:[a,b],controlledIds:[a.id],youId:a.id,phase:'survivors',barricades:[],radio:{progress:0},routes:[],keysFound:0,keysRequired:5,searchCardsLeft:10};
 assert.deepEqual(decide(view,3),{type:'exchange',itemId:'a',targetId:'william'});
 b.inventory=[{defense:2,kind:'sword'}];
 assert.notEqual(decide(view,3)?.type,'exchange');
});
test('Item advice uses reachable teammates and does not suggest trades in crossroads',()=>{
 const a=hero('anna',2,[]),b=hero('william',1,[{kind:'ammo'}]);
 b.position='k1';
 const s={players:[a,b]},path=(x,y)=>[x,y];
 assert.match(advice(s,a,{kind:'revolver'},path),/Уильям.*К2 → К1/);
 assert.match(advice(s,a,{kind:'herb'},path),/Уильям.*ранение/);
 assert.doesNotMatch(advice(s,a,{kind:'herb'},()=>[]),/Уильям/);
 s.crossroads=true;
 for(const kind of ['revolver','herb'])assert.doesNotMatch(advice(s,a,{kind},path),/Уильям/);
});
