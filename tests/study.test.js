'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {loss29,paths29,acoustics29}=require('../public/study');
const board=require('../public/manor');
const gun={kind:'revolver',name:'Револьвер',uid:'g'};
const axe={kind:'axe',name:'Топор',uid:'a'};
const s={supplyChoices:[{kind:'map'},axe],pendingSearch:{kind:'key'}};
test('rare card alerts distinguish keeping a map, skipping a key and routine movement',()=>{
 const p={inventory:[gun]};
 assert.ok(loss29(s,p,'choose-supply',{choice:1}));
 assert.ok(loss29(s,p,'resolve-search',{keep:false}));
 assert.equal(loss29(s,p,'choose-supply',{choice:0}),'');
 assert.equal(loss29(s,p,'move',{roomId:'k2'}),'');
});
test('warn about final weapon only if a replacement is not available',()=>{
 assert.ok(loss29(s,{inventory:[axe]},'use-item',{itemId:'a'}));
 assert.equal(loss29(s,{inventory:[gun,axe]},'use-item',{itemId:'a'}),'');
 assert.equal(loss29(s,{inventory:[gun]},'exchange',{itemId:'g'}),'');
});
test('team plans flag double repair and locked links',()=>{
 const players=['anna','marco'].map(character=>({character,position:'k1'}));
 const plans=new Map(players.map(h=>[h.character,{task:'repair',path:['k1','s1']}]));
 const issues=paths29({players,barricades:['k1|s1'],radio:{}},plans,board);
 assert.equal(issues.length,2);
});
test('sound falls off through walls and along longer paths',()=>{
 const a={barricades:[]};
 assert.equal(acoustics29(a,'k1','k1',board),1);
 assert.ok(acoustics29(a,'k1','k2',board)>acoustics29(a,'k1','z5',board));
 assert.ok(acoustics29(a,'k1','s1',board)>acoustics29({barricades:['k1|s1']},'k1','s1',board));
 assert.equal(acoustics29(a,'k1',null,board),0);
});
