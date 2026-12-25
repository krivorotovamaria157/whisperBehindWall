'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const g=require('../public/guide45');
const setup=()=>({players:['william','anna'].map(character=>({id:character,characterName:character,character,hp:2,inventory:[],position:'k1',role:'survivor'})),round:3,barricades:[],radio:{}});
test('Third step, concealed ghost, fear protection and blocked door',()=>{
 const s=setup(),[h]=s.players,path=['k1','k2','k5','z4'];
 s.killerCharacter='ghost';
 assert.deepEqual(g.impact(s,h,path),{noise:true,gates:[],dice:null});
 s.flare=true;s.killerPosition='z4';s.barricades=['k2|k5'];
 assert.deepEqual(g.impact(s,h,path),{noise:false,gates:['k2|k5'],dice:3});
 h.skill='Самообладание';assert.equal(g.impact(s,h,path).dice,null);
});
test('Only simultaneous live ally orders can compete for last search or repair',()=>{
 const s=setup(),[h,b]=s.players;
 for(const task of ['search','repair']){
   s.searchCardsLeft=1;
   const o={round:3,task,path:['k1']};
   assert.equal(g.conflicts(s,h,o,{anna:o}).length,1);
   assert.deepEqual(g.conflicts(s,h,o,{anna:{...o,round:4}}),[]);
   b.hp=0;assert.deepEqual(g.conflicts(s,h,o,{anna:o}),[]);b.hp=2;
 }
});
test('Advice does not expose a rival inventory',()=>{
 const s=setup(),[a,b]=s.players;
 b.inventory=[{kind:'ammo'}];
 assert.match(g.advice(s,a,{kind:'revolver'},()=>[]),/anna/);
 s.crossroads=true;assert.doesNotMatch(g.advice(s,a,{kind:'revolver'},()=>[]),/anna/);
});
test('Review handles archives and locates missed defenses and leftover cards',()=>{
 const actors=[{id:'a',name:'Анна',noise:2}];
 const events=[{combat:{target:'Анна',strength:6,total:4},review:{room:'k2',kind:'route'}}];
 const r=g.review({actors,events,outcome:{finalBags:[{id:'a',items:['Меч']}]}});
 assert.deepEqual(r.unused,['Анна · Меч']);assert.equal(r.rows[0].at,1);
 assert.equal(r.loud.name,'Анна');assert.equal(r.missed,1);assert.deepEqual(r.rooms,[['k2',1]]);
 assert.deepEqual(g.review({actors,events}).unused,[]);
});
test('Eight ending variants and rescue in personal mode',()=>{
 for(const killerCharacter of ['butcher','maniac','ghost'])assert.equal(g.ending({winner:'monster',killerCharacter},'hunt'),killerCharacter);
 for(const [kind,id] of Object.entries({garden:'garden',door:'door',plan:'evac',radio:'radio'}))assert.equal(g.ending({winner:'survivors'},kind),id);
 assert.equal(g.ending({winner:'shared'},'solo'),'shared');
 assert.equal(g.ending({winner:'survivors',endReason:'Спасатели прибыли.'},'solo'),'radio');
});
