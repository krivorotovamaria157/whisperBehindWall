const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {coordination22,possibilities22}=require('../public/mansion');
test('Радиус движения учитывает закрытые двери и альтернативные пути',()=>{
 const graph={a:['b','c'],b:['a','c','d'],c:['a','b'],d:['b']};
 assert.deepEqual(possibilities22('a',1,graph,['a|b']),['a','c']);
 assert.deepEqual(possibilities22('a',2,graph,['a|b']),['a','c','b']);
 assert.deepEqual(possibilities22('d',3,graph,['b|d']),['d']);
});
test('Общий план разделяет раунды и скрыт при личных целях и наблюдении',()=>{
 const players=['Анна','Марко'].map((characterName,i)=>({id:i,characterName,role:'survivor',hp:2,inventory:[{kind:i?'ammo':'revolver'}]}));
 const job={task:'repair',path:['k1','s1']};
 const state={players,round:2,radio:{},barricades:['k1|s1'],tasks:[job,job],nextTasks:[{task:'search',path:['k1']}]};
 const result=coordination22(state,[]).join(' ');
 for(const expected of ['Р2 · Один ремонт','перекрыт','патроны','Р3 · Анна · в этой комнате нет поиска'])assert.ok(result.includes(expected));
 for(const flag of ['spectator','crossroads'])assert.deepEqual(coordination22({...state,[flag]:true},[]),[]);
 players[1].hp=0;
 assert.ok(!coordination22(state,[]).join(' ').includes('Один ремонт'));
});
test('По четыре аудиореплики для каждого героя',()=>{
 for(const id of ['anna','sofia','william','marco','johnson'])for(let i=0;i<4;i++){
   const audio=fs.readFileSync(require.resolve('../public/assets/voices/'+id+i+'.wav'));
   assert.equal(audio.toString('ascii',8,12),'WAVE');
   assert.ok(audio.length>1000);
 }
});
