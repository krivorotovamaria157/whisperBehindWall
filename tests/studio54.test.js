'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {distribution,chapters,survey,watchTarget}=require('../public/studio54');
test('Defence sums include ties, zero dice and impossible outcomes',()=>{
 for(let n=0;n<=4;n++)for(let need=0;need<14;need++){
   const rows=distribution(n,need);
   assert.equal(rows.reduce((a,b)=>a+b.count,0),3**n);
   assert.equal(rows.length,2*n+1);
   rows.forEach((v,i)=>{assert.equal(v.count,rows[2*n-i].count);assert.equal(v.win,i>=need)});
 }
 assert.deepEqual(distribution(2,2).map(r=>r.count),[1,2,3,2,1]);
});
const heroes=['anna','william','marco','sofia','johnson'];
const hunters=['butcher','ghost','maniac'];
for(const hunter of hunters)test(hunter+' · survey, camera privacy and independent goals',()=>{
 for(const character of heroes){
   const s={status:'playing',controllerId:'me',controlledIds:['a'],phase:'monster',players:[
     {id:'m',role:'monster',character:hunter,position:'z5'},
     {id:'a',role:'survivor',controllerId:'me',character,position:'k1'},
     {id:'b',role:'survivor',controllerId:'ally',position:'k2'}],
     movement:{piece:'killer',route:['z2','z5']}};
   assert.equal(watchTarget(s,false),null);
   assert.equal(watchTarget(s,true),null);
   assert.deepEqual(survey(s,false),['k1','k2']);
   assert.deepEqual(survey(s,true),['z5','z2','z5']);
   s.killerPosition='z5';assert.equal(watchTarget(s,false),'killer');
   s.phase='survivors';s.movement={piece:'b',route:['k5','k2']};
   assert.equal(watchTarget(s,false),'b');assert.equal(watchTarget(s,true),null);
   s.crossroads=true;assert.deepEqual(survey(s,false),['k1']);assert.equal(watchTarget(s,false),null);
   s.spectator=true;assert.deepEqual(survey(s,false),[]);
 }
});
test('Episode filters retain the original replay offset even after filtering',()=>{
 const report={actors:[{id:'a',name:'Анна'}],routes:[{id:'a',route:['k1','k2']}],
 events:[{text:'Начало'},{move:true,step:1},{combat:{target:'Анна'}},{review:{hero:'a'}}]};
 assert.deepEqual(chapters(report,'a','move')[0].route.route,['k1','k2']);
 assert.deepEqual(chapters(report,'killer','').map(v=>v.i),[2]);
 assert.deepEqual(chapters(report,'','choice').map(v=>v.i),[3]);
 assert.deepEqual(chapters(report,'nobody',''),[]);
});
