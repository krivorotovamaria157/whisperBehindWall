'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {exit,awards,category,movie}=require('../public/story46');
const hero=(id,position)=>({id,role:'survivor',hp:2,position,inventory:[],keys:0});
test('Exit planning separates individual keys, plans and ordinary moves',()=>{
 const a=hero('a','z5'),b=hero('b','k1');
 const s={players:[a,b],barricades:['k1|s1'],keysFound:5,keysRequired:5};
 b.inventory=[{kind:'map'}];
 const path=(from,to,n,ignore)=>from===to?[to]:ignore?[from,'s1',to]:[];
 const garden=exit(s,a,'z5',path);
 assert.equal(garden.ready,false);assert.equal(garden.rows[1].steps,-1);
 assert.deepEqual(garden.rows[1].blocked,['s1']);assert.equal(garden.owner,b);
 b.position='z5';assert.equal(exit(s,a,'z5',path).ready,true);
 s.crossroads=true;s.keysRequired=3;a.keys=3;
 const single=exit(s,a,'z5',path);assert.equal(single.rows.length,1);assert.equal(single.owner,undefined);assert.equal(single.ready,false);
 a.position='k1';assert.equal(exit(s,a,'k1',path).ready,true);
});
test('Awards share ties, ignore inactive heroes and count entries rather than starting locations',()=>{
 const actors=[{id:'a',name:'A',gears:2,noise:1,steps:2,keys46:1},{id:'b',name:'B',gears:2,noise:2,guards:1,heals:1},{id:'c',name:'C'},{id:'killer',name:'D',damageDealt:2}];
 const routes=[{route:['k1','k2','k1']},{route:['s3','k2']}];
 const got=awards({actors,routes,outcome:{finds:[{kind:'axe',kept:true,used:true},{kind:'axe',kept:false}]}});
 assert.deepEqual(got.rows[0],['Инженер','A · B',2]);assert.equal(got.rows.length,6);
 assert.equal(got.rows.find(r=>r[0]==='Тихая тень')[1],'A');
 assert.deepEqual(got.heat,{k1:1,k2:2});assert.deepEqual(got.items.axe,{seen:2,taken:1,used:1});
 assert.deepEqual(awards({actors:[],routes:[]}).rows,[]);
});
test('Timeline uses only visible journal cues and text',()=>{
 for(const [sound,expected] of Object.entries({move:'move',flare:'noise',search:'find',combat:'fight',wound:'hurt',repair:'repair',axe:'wall'}))
   assert.equal(category({sound}),expected);
 assert.equal(category({text:'Начало раунда'}),'');
});
test('Director selects movements, valuable discoveries, errors and combat in chronological order',()=>{
 const events=[{move:true},{found:'map',text:'План здания'},{review:{text:'Ошибка'}},{combat:{strength:7,lastHeart:true}},...Array.from({length:120},(_,i)=>({cue:i%2?'wound':'repair'})),{text:'Финал'}];
 const beats=movie({events}),indices=beats.slice(1,-2).map(b=>b.at);
 assert.deepEqual(indices.slice(0,4),[0,1,2,3]);assert.deepEqual(indices,[...new Set(indices)].sort((a,b)=>a-b));
 assert.equal(beats[0].kind,'intro');assert.equal(beats.at(-2).kind,'end');assert.equal(beats.at(-1).kind,'stats');
 for(const list of [beats,movie({events:[{text:'Конец'}]})]){
  const ms=list.reduce((sum,b)=>sum+b.ms,0);assert.ok(ms>=29999&&ms<=90001);
 }
 assert.deepEqual(movie({events:[]}),[]);
});
