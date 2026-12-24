'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {options24,analysis24,badges24}=require('../public/hall');
const {decide}=require('../bot');
const {neighbors}=require('../public/manor');
test('Сравнение маршрутов не допускает циклы, превышение лимита или закрытые двери',()=>{
 const routes=options24('k2','k1',2,[],neighbors);
 assert.ok(routes.some(a=>a.join()==='k2,k1'));
 assert.ok(routes.some(a=>a.join()==='k2,k3,k1'));
 for(const path of options24('k2','k1',3,['k1|k2'],neighbors)){
   assert.equal(new Set(path).size,path.length);
   assert.ok(path.length>2&&path.length<=4);
 }
 assert.deepEqual(options24('k2','k1',1,['k1|k2'],neighbors),[]);
});
const actors=[{id:'a',name:'А',start:'k1',noise:0,guards:3,gears:5},{id:'killer',name:'Б',start:'s1'}];
const report={actors,events:[{step:1,round:2,snapshot:{readyExit:['a']}}],routes:[
 {round:1,id:'a',route:['k1','k2','k3']},{round:2,id:'killer',route:['s1','k1']}],
 outcome:{team:[{id:'a',hp:1,escaped:true}]}};
test('Тепловая карта учитывает старт, промежуточный шаг и условия побега',()=>{
 const r=analysis24(report,neighbors);
 assert.equal(r.count.k1.killer,1);assert.equal(r.count.k1.team,1);
 assert.equal(r.count.k2.team,1);assert.equal(r.ready.round,2);
 assert.ok(r.near.some(v=>v.r==='k3'&&v.at==='k1'));
 assert.equal(r.leaders.find(l=>l.key==='gears').best,5);
});
test('Личные достижения разделены по ролям и защищены от побед из-за выхода игрока',()=>{
 const g={mine:['a'],report,winner:'survivors',endReason:'Пять ключей'};
 assert.deepEqual(badges24(g).badges,[0,1,2,3]);
 assert.deepEqual(badges24({...g,endReason:'Игрок покинул матч'}).badges,[2,3]);
 assert.deepEqual(badges24({...g,mine:['killer'],winner:'monster'}).badges,[]);
 const clean={...report,actors:[{...actors[0],guards:0},actors[1]]};
 assert.deepEqual(badges24({...g,report:clean,mine:['killer'],winner:'monster'}).badges,[4]);
});
test('Бот на высоком уровне собирает комплект и выбирает лечение раненому',()=>{
 const p={id:'a',role:'survivor',hp:2,inventory:[{kind:'revolver'}],maxSlots:4};
 const v={players:[p],youId:'a',controlledIds:['a'],phase:'equipment',equipmentTargetId:'a',radio:{},supplyChoices:[{kind:'sword'},{kind:'ammo'}]};
 assert.equal(decide(v,3).choice,1);
 p.hp=1;v.supplyChoices[1]={kind:'herb'};assert.equal(decide(v,3).choice,1);
});
test('Тридцать реплик и три звуковых окружения читаются как PCM',()=>{
 const files=[0,1,2].map(n=>'hunt24-'+n);
 for(const actor of ['william','johnson','sofia','marco','anna'])for(let i=16;i<22;i++)files.push('voices/'+actor+i);
 for(const f of files){
  const b=fs.readFileSync(require.resolve('../public/assets/'+f+'.wav'));
  assert.equal(b.toString('ascii',8,12),'WAVE');assert.equal(b.readUInt16LE(20),1);
  assert.ok(b.length>4000);
 }
});
