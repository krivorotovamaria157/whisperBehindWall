'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {profile40,cuts40,way40}=require('../public/film');
const manor=require('../public/manor');

test('Preview passes through each door and rejects incomplete paths',()=>{
 const route=Object.freeze(['k1','k2','k5','z4']);
 const points=way40(route,manor);
 assert.equal(points.length,7);
 route.slice(1).forEach((id,i)=>assert.deepEqual(points[2*i+1],manor.doorMarks[[route[i],id].sort().join('|')].slice(0,2)));
 assert.deepEqual(way40(['k1','z4'],manor),[]);
 assert.deepEqual(way40(['unknown'],manor),[]);
});
test('Highlights preserve the ending and chronological order even with many moves',()=>{
 const events=[{combat:{}},{cue:'repair'},...Array.from({length:15},()=>({move:{}})),{}];
 assert.deepEqual(cuts40({events}),[0,1,10,11,12,13,14,15,16,17]);
 assert.deepEqual(cuts40({events:[]}),[]);
});
test('Local profile separates participants, sides, forfeits and observers',()=>{
 const game={profile:'one',mine:['hero-anna'],winner:'survivors',report:{
   actors:[{id:'hero-anna',name:'Анна',gifts:2,heals:1,finds:3},{id:'killer',name:'Мясник',damageDealt:4}],
   events:[{combat:{target:'Анна',defended:true}},{combat:{target:'Марко',defended:false}}]}};
 const games=[game,{...game,mine:[]},{...game,profile:'two'},{...game,endReason:'Игрок покинул партию'},
  {...game,mine:['killer'],winner:'monster'},{...game,winner:'shared'}];
 assert.deepEqual(profile40(games,'one'),{games:3,wins:2,shared:1,guards:2,attempts:2,finds:6,heals:2,gifts:4,damage:4,roster:{'Анна':2,'Мясник':1},favorite:'Анна'});
});
