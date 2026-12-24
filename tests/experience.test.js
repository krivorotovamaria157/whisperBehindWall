'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {exits,zones,type,combo,moments,repair}=require('../public/model44');
const manor=require('../public/manor');
function setup(){
 const players=['anna','william','johnson'].map((character,i)=>({id:String(i),characterName:character,character,role:'survivor',hp:2,inventory:[],position:'z5',keys:0}));
 return {players,keysFound:5,keysRequired:5,radio:{progress:2},finds:[],barricades:[]};
}
test('Both gates require everybody, only the garden requires a living map owner',()=>{
 const s=setup(),[a,b,c]=s.players;
 assert.equal(exits(s,a)[1].ready,false);
 b.inventory.push({kind:'map'});
 assert.equal(exits(s,a)[1].ready,true);
 c.position='k1';
 assert.match(exits(s,a)[1].rows.join(' '),/johnson/);
 b.hp=0;assert.equal(exits(s,a)[1].ready,false);
 a.position='k1';assert.equal(exits(s,a)[0].ready,true);
 s.keysFound=4;assert.equal(exits(s,a)[0].ready,false);
});
test('Map offer, discard and last deal are distinct',()=>{
 const s=setup(),[a]=s.players;
 s.equipmentCardsLeft=0;s.supplyChoices=[{kind:'map'}];
 assert.equal(exits(s,a)[1].closed,false);
 assert.match(exits(s,a)[1].rows.join(' '),/раздаче/);
 s.supplyChoices=[];assert.equal(exits(s,a)[1].closed,true);
 s.equipmentCardsLeft=8;s.finds=[{round:4,name:'План здания',status:'Пропущено'}];
 assert.equal(exits(s,a)[1].closed,true);
 assert.match(exits(s,a)[1].rows.join(' '),/раунда 4/);
});
test('Personal gate ignores other survivors and their possessions. No hunter or spectator helper',()=>{
 const s=setup(),[a,b]=s.players;
 s.crossroads=true;s.keysRequired=3;a.keys=3;
 b.inventory=[{kind:'map'}];b.position='s1';
 assert.equal(exits(s,a)[1].ready,false);
 a.inventory=b.inventory;assert.equal(exits(s,a)[1].ready,true);
 assert.deepEqual(exits(s,{role:'monster'}),[]);
 s.spectator=true;assert.deepEqual(exits(s,a),[]);
});
test('Repair previews cap combined bonuses and indicate round lock and rescue countdown',()=>{
 const s=setup(),[a,,c]=s.players;
 assert.equal(repair(s,a,'repair'),3);
 assert.equal(repair(s,a,'toolbox'),4);
 assert.equal(repair(s,c,'toolbox'),5);
 s.radio.progress=0;s.reward='signal';c.skill='Механик · +1';
 assert.equal(repair(s,c,'toolbox'),5);
 s.radio.repairedThisRound=true;assert.match(exits(s,c)[2].rows.join(' '),/новом раунде/);
 Object.assign(s.radio,{complete:true,countdown:3});assert.match(exits(s,c)[2].rows[0],/3/);
});
test('Action zones distinguish door removal, installation, saw fear and disclosed flare',()=>{
 const s=setup(),[a]=s.players;
 a.position='k1';s.barricades=['k1|k2'];
 assert.deepEqual(zones(s,a,'axe',manor).map(z=>z.door),s.barricades);
 assert.ok(zones(s,a,'barricade',manor).every(z=>z.door!=='k1|k2'));
 assert.deepEqual(zones(s,a,'roar',manor).map(v=>v.id),['k1',...manor.neighbors.k1]);
 assert.equal(zones(s,a,'flare',manor)[0].id,'k1');
 s.killerPosition='s5';assert.equal(zones(s,a,'flare',manor)[0].id,'s5');
 for(const [from,to] of [['s1','z2'],['s5','z5'],['z2','s1'],['z5','s5']]){
   a.position=from;assert.ok(zones(s,a,'secret-step',manor).some(z=>z.id===to));
 }
});
test('Item detail explains permanent and consumable items and counts possible shots',()=>{
 const gun={kind:'revolver'},ammo={kind:'ammo'};
 assert.match(combo([gun]),/патроны/);assert.match(combo([ammo]),/револьвер/);
 assert.match(combo([gun,ammo,ammo]),/выстрелов 2/);
 assert.match(type({kind:'sword',persistent:true}),/Постоянный/);
 assert.match(type({kind:'amulet'}),/Одноразовый/);
});
test('Replay markers point to real decisions and missed gates without flagging an escape',()=>{
 const ready={snapshot:{readyExit:['anna']}};
 const after=escaped=>({snapshot:{readyExit:[],team:[{id:'anna',escaped}]}});
 assert.deepEqual(moments([ready,after(true)]),[]);
 const rows=moments([ready,{review:{text:'Другой путь'}},after(false),{combat:{target:'Анна',total:3,strength:4}}]);
 assert.deepEqual(rows.map(x=>[x.kind,x.at]),[['option',2],['exit',3],['fight',4]]);
});
