const test=require('node:test');
const assert=require('node:assert/strict');
const {atlas34,path34,ending34}=require('../public/evening');
test('third step reveals the destination unless suppressed, no hidden hunter inferred',()=>{
 const path=['k1','k2','k5','z4'],s={players:[],killerPosition:null,lastKnownKillerPosition:'k2'};
 const h={character:'william'};
 assert.deepEqual(path34(s,h,path),{steps:3,noise:'z4',warnings:['Здесь видели убийцу']});
 assert.equal(path34({...s,flare:true},h,path).noise,null);
 assert.equal(path34(s,h,path.slice(1)).noise,null);
 assert.ok(path34({...s,killerPosition:'k2'},h,path).warnings.includes('На пути убийца'));
});
test('replay separates noise, travel, item decisions and combat by round and actor',()=>{
 const r={actors:[{id:'a',name:'Анна'},{id:'killer'}],routes:[{id:'a',round:1,route:['k1','k2']},{id:'killer',round:2,route:['z5','z4']}],
 sounds:[{actor:'a',roomId:'k2',round:1}],events:[{round:1,actor:'a',loot:true},{round:2,combat:{target:'Анна',room:'z4'}}]};
 assert.deepEqual(atlas34(r,1,'a').noises,{k2:1});
 assert.deepEqual(atlas34(r,0,'killer').noises,{});
 assert.deepEqual(atlas34(r,0,'a').battles,{z4:1});
 assert.deepEqual(atlas34(r,1,'a').visits,{k2:1});
 assert.equal(atlas34(r,2,'a').events.length,1);
 assert.deepEqual(atlas34({...r,sounds:undefined},0,'').noises,{});
});
test('ending variants preserve surrender and crossroads',()=>{
 for(const [endReason,kind] of [['Пять ключей','door'],['в Саду','garden'],['Служба спасения','radio'],['Эвакуация','plan'],['Игрок покинул игру','leave']])assert.equal(ending34({endReason}),kind);
 assert.equal(ending34({winner:'monster'}),'hunt');
 assert.equal(ending34({crossroads:true,winner:'shared'}),'solo');
});
