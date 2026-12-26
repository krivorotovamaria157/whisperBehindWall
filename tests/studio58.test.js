'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {heat,ammo,forecast}=require('../public/studio58');
test('heat map groups entries, round and actor, keeps one-based replay offsets',()=>{
 const report={events:[{round:1},{round:1,move:true,step:1},{round:2,move:true,step:2}],routes:[
  {id:'a',route:['k1','k2','k5']},{id:'killer',route:['k5','k2']}]};
 assert.deepEqual(heat(report,0,'').get('k2'),[2,3]);
 assert.deepEqual(heat(report,1,'a').get('k2'),[2]);
 assert.equal(heat(report,2,'a').size,0);
 assert.equal(heat(report,0,'').has('k1'),false);
});
test('route preview respects private positions and crossroads and counts ammunition cards',()=>{
 const h={id:'a',role:'survivor',inventory:[{kind:'ammo'},{kind:'revolver'},{kind:'ammo'}]};
 const s={players:[h,{id:'b',characterName:'Анна',hp:2,position:'k2',role:'survivor'}],lastKnownKillerPosition:'k2'};
 const path=['k1','k2'];
 assert.equal(ammo([]),null);assert.equal(ammo([{kind:'revolver'}]),0);assert.equal(ammo(h.inventory),2);
 assert.match(forecast(s,h,path),/Анна/);assert.doesNotMatch(forecast(s,h,path),/убийца/);
 assert.doesNotMatch(forecast({...s,crossroads:true},h,path),/Анна/);
 assert.match(forecast({...s,killerPosition:'k2'},h,path),/убийца/);
 assert.equal(forecast(s,{role:'monster'},path),'');
});
test('every voice has bounded gain',()=>{
 const fs=require('fs'),p=require('path'),base=p.resolve(__dirname,'../public');
 const levels=JSON.parse(fs.readFileSync(p.join(base,'levels58.js'),'utf8').split('window.levels58=')[1].split(';')[0]);
 for(const name of fs.readdirSync(p.join(base,'assets/voices')).filter(n=>n.endsWith('.wav'))){
   const gain=levels[name.slice(0,-4)];assert.ok(gain>=.4&&gain<=2,name);
 }
});
