'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {line35,walks35,warning35,news35,pairs35,opportunities35}=require('../public/tactics');
const {neighbors,rooms,doorMarks}=require('../public/manor');
const fs=require('node:fs');
test('William can preview the three doors and undo, respecting walls and step limits',()=>{
 const routes=(steps,walls=[])=>walks35('k1',steps,neighbors,walls).map(p=>p.join('/'));
 assert.ok(routes(3).includes('k1/k2/k5/z4'));
 assert.ok(!routes(2).includes('k1/k2/k5/z4'));
 assert.ok(!routes(3,['k2|k5']).includes('k1/k2/k5/z4'));
 assert.ok(routes(3).includes('k1/k3/k2'));
 assert.ok(!routes(3).includes('k1/k2/k1'));
});
test('Map lines pass through door centres without interpreting angles as coordinates',()=>{
 const points=line35(['k1','k2','k5','z4'],rooms,doorMarks).split(' ');
 assert.equal(points.length,7);
 assert.deepEqual(points.filter((_,i)=>i%2),['32,189','98,240','211,242']);
});
const hero={id:'a',hp:2,role:'survivor',position:'z5',inventory:[{kind:'map',uid:'m'}]};
const s={status:'playing',matchId:'id',players:[hero],radio:{complete:false},keysRequired:5,keysFound:5};
test('Escape reminders check the team, map, keys and personal exits',()=>{
 const other={...hero,id:'b',position:'k1',inventory:[]};
 const team={...s,players:[hero,other]};
 assert.ok(warning35(s,hero,'finish-free',{}));
 assert.ok(!opportunities35(team,hero));
 assert.ok(!opportunities35({...s,keysFound:4},hero));
 assert.ok(opportunities35({...team,crossroads:true},hero));
 assert.ok(!opportunities35({...s,players:[{...hero,inventory:[]}]},hero));
 assert.ok(!warning35(s,{...hero,role:'monster'},'finish-free',{}));
});
test('Discard reminders skip permanent weapons',()=>{
 const p={...hero,inventory:[{uid:'s',persistent:true},{uid:'b',name:'Бинт'}]};
 assert.equal(warning35(s,p,'resolve-attack',{defenseItemId:'s'}),'');
 assert.match(warning35(s,p,'use-item',{itemId:'b'}),/Бинт/);
 assert.ok(warning35({...s,supplyChoices:[{kind:'key'}]},p,'choose-supply',{choice:-1}));
});
test('Key and map clips are private, deduplicated and absent on reconnect',()=>{
 const next={...s,pendingSearch:hero.inventory[0]};
 const old={...s,keysFound:4};
 assert.equal(news35(old,next,false).length,2);
 assert.deepEqual(news35(old,next,true),[]);
 assert.deepEqual(news35(next,next,false),[]);
 assert.deepEqual(news35(null,next,false),[]);
 assert.deepEqual(news35(old,{...next,spectator:true},false),[]);
});
test('Radio, countdown, level and injury clips use transitions',()=>{
 const next={...s,radio:{complete:true,countdown:1},killerLevel:5,players:[{...hero,hp:1}]};
 assert.equal(news35(s,next,true).length,4);
 assert.equal(news35(next,next,true).length,0);
});
test('Planning pairs reserve both cards before spending the rest',()=>{
 const a={type:'power',cost:1},b={type:'planning',cost:0};
 assert.deepEqual(pairs35([a,b]),[]);
 assert.deepEqual(pairs35([a,b,{type:'attack'}]),[[a,b]]);
});
test('Simulation report reconciles every team and bot level',()=>{
 const data=require('../public/balance.json'),all=data['Все'];
 assert.equal(all.n,1000000);
 const {both,neither,keysOnly,radioOnly}=all.pairs39;
 assert.equal(both+neither+keysOnly+radioOnly,500000);
 assert.equal(data.keys39.n,500000);
 assert.equal(data.radio39.n,500000);
 assert.equal(data.keys39.survivors,keysOnly+both);
 assert.equal(data.radio39.survivors,radioOnly+both);
 assert.equal(data.keys39.survivors+data.radio39.survivors,all.survivors);
 const teams=Object.keys(data).filter(k=>k.includes(' / '));
 assert.equal(teams.length,10);
 for(const keys of [teams,Object.keys(data).filter(k=>/^В\d У\d$/.test(k)),['Охотник 1','Охотник 2','Охотник 3'],['Боты 1','Боты 2','Боты 3'],['ghost','maniac','butcher']])
   assert.equal(keys.reduce((n,k)=>n+data[k].n,0),all.n);
 for(const g of Object.values(data)){
   assert.equal(g.stalled,0);
   assert.equal(g.survivors+g.monster+g.shared,g.n);
   assert.equal(g.offered+g.neverOffered,g.n);
 }
 for(const v of Object.values(require('../public/items35.json')))assert.ok(v.taken<=v.shown&&v.used<=v.taken&&v.won<=v.taken);
});
test('All four action samples are playable WAV assets',()=>{
 for(const id of ['key','drawer','swap','blade']){
   const b=fs.readFileSync(require.resolve('../public/assets/'+id+'35.wav'));
   assert.equal(b.toString('ascii',8,12),'WAVE');assert.ok(b.length>4000);
 }
});
