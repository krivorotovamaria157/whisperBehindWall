'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {consequence52, intent52}=require('../public/studio52');
const s={radio:{progress:1},sketch48:{},searchCardsLeft:3,players:[]};
const h={id:'a',position:'s1',character:'johnson',role:'survivor',maxSlots:2,inventory:[
 {uid:'i1',name:'Ящик',kind:'toolbox'},{uid:'i2',name:'Патроны',kind:'ammo',defense:4}
]};
test('Radio projection caps at five and combines bonuses and equipment',()=>{
 assert.match(consequence52(s,h,'repair',false,'Шум').line,/1 → 2.*▲ Шум/);
 assert.match(consequence52({...s,reward:'signal'},{...h,skill:'Механик · +1'},'repair').line,/1 → 4/);
 assert.match(consequence52({...s,reward:'signal'},h,'special-item:i1').line,/1 → 5.*отсчёт.*сброс/);
 assert.match(consequence52(s,h,'use-special',false,'',h.inventory[0]).line,/1 → 4/);
 assert.deepEqual(consequence52(s,h,'repair',true),{});
});
test('Action preview distinguishes consumable defense, pack capacity and free passage',()=>{
 assert.match(consequence52(s,h,'defense:i2').line,/сброс.*остаётся/);
 assert.match(consequence52(s,h,'search').line,/3 → 2.*замена/);
 assert.equal(consequence52(s,{...h,character:'sofia',inventory:[{kind:'lantern'}]},'secret-step').cost,'Доп.');
 assert.equal(consequence52(s,h,'secret-step').cost,'Основное');
 assert.match(consequence52({...s,killerActions:2},{role:'monster'},'move').line,/1 · баррикада/);
});
test('Only identified allies receive card previews',()=>{
 const d={actor:'a',kind:'action',id:'defense:i2'};
 assert.equal(intent52(d,s,h).item,'ammo');
 for(const opts of [{crossroads:true},{spectator:true},{sketch48:null}])assert.equal(intent52(d,{...s,...opts},h),undefined);
 for(const opts of [{actor:'b'},{kind:'hide'},{id:'defense:i9'},{id:'__proto__'}])assert.equal(intent52({...d,...opts},s,h),undefined);
});
