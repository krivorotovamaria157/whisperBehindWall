'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {plan43,risk43,traces43}=require('../public/field');
const {neighbors}=require('../public/manor');
function fixture(){
 const hero={role:'survivor',id:'w',character:'william',position:'k1',hp:2,inventory:[]};
 const state={players:[hero],round:2,phase:'survivors',keysRequired:5,keysFound:4,barricades:[]};
 function path(from,to,limit,ignore=false){
   const queue=[[from]],seen=new Set([from]);
   for(const p of queue){
     const n=p.at(-1);
     if(n===to)return p;
     if(p.length>limit)continue;
     for(const r of neighbors[n]){
       if(seen.has(r)||!ignore&&state.barricades.includes([n,r].sort().join('|')))continue;
       queue.push([...p,r]);seen.add(r);
     }
   }
   return [];
 }
 return {hero,state,path};
}
test('Field · reroutes across rounds and distinguishes current noise from future noise',()=>{
 const {hero:h,state:s,path}=fixture();
 const fast=plan43(s,h,'z4',path);
 assert.deepEqual(fast.steps[0].rooms,['k1','k2','k5','z4']);
 assert.equal(fast.steps[0].noise,true);
 s.flare=true;assert.equal(plan43(s,h,'z4',path).steps[0].noise,false);
 h.acted=true;assert.equal(plan43(s,h,'z4',path).steps[0].noise,true);
 const quiet=plan43(s,h,'z4',path,false,true);
 assert.deepEqual(quiet.steps.map(r=>r.round),[3,4]);assert.ok(quiet.steps.every(r=>!r.noise));
 s.barricades.push('k2|k5');
 const detour=plan43(s,h,'z4',path);
 assert.deepEqual(detour.walls,['k2|k5']);assert.ok(!detour.steps[0].rooms.includes('k5'));
 s.barricades.push(...neighbors.k1.map(n=>['k1',n].sort().join('|')));
 assert.ok(plan43(s,h,'z4',path).blocked);
 assert.ok(!plan43(s,h,'z4',path,true).blocked);
});
test('Field · shared and individual resources at secret exit',()=>{
 const {hero:h,state:s,path}=fixture();
 s.players.push({...h,id:'b',inventory:[{kind:'map'}],position:'z5'});
 assert.equal(plan43(s,h,'z5',path).missing.length,1);
 s.crossroads=true;s.keysRequired=3;h.keys=3;
 assert.match(plan43(s,h,'z5',path).missing[0],/план здания/);
 h.inventory=[{kind:'map'}];assert.deepEqual(plan43(s,h,'z5',path).missing,[]);
});
test('Field · no warnings for silent routes or spare ammunition',()=>{
 const {hero:h,state:s,path}=fixture();
 const risk=(t,d)=>risk43(s,h,t,d,path);
 assert.equal(risk('move',{roomId:'k5'}),'');
 assert.match(risk('move',{roomId:'z4'}),/шум/);
 s.keysFound=5;assert.match(risk('move',{roomId:'k2'}),/уйти/);
 h.inventory=[{kind:'revolver'},{kind:'ammo',uid:'i1'}];
 assert.match(risk('exchange',{itemId:'i1'}),/патронов/);
 h.inventory.push({kind:'ammo',uid:'i2'});
 assert.equal(risk('exchange',{itemId:'i1'}),'');
 h.inventory=[{kind:'axe',uid:'i3'}];assert.match(risk('use-item',{itemId:'i3'}),/защиты/);
 s.supplyChoices=[{kind:'map'},{kind:'axe'}];assert.match(risk('choose-supply',{choice:1}),/План здания/);
 assert.equal(risk('choose-supply',{choice:0}),'');
});
test('Field · round filter keeps the most recent mark per room',()=>{
 const rows=[{round:1,roomId:'s1'},{round:2,roomId:'s1'},{round:2,roomId:'k1',flare:true}];
 assert.deepEqual(traces43(rows,''),rows.slice(1));assert.deepEqual(traces43(rows,'1'),[rows[0]]);
});

test('Study · complete matched pairs and disjoint outcomes',()=>{
 const {groups:g}=require('../public/million43.json'),all=g['Все'];
 assert.equal(all.n,1e6);assert.equal(all.stalled,0);
 assert.equal(all.n,all.survivors+all.monster+all.shared);
 assert.equal(all.n,all.map+all.declined+all.neverOffered);
 const {keysOnly,radioOnly,both,neither}=all.pairs39;
 assert.equal(keysOnly+radioOnly+both+neither,500000);
 assert.equal(g.keys39.survivors,keysOnly+both);assert.equal(g.radio39.survivors,radioOnly+both);
 for(const keys of [['ghost','maniac','butcher'],['Классика','Планы','На распутье','Оба варианта'],['keys39','radio39']]){
   for(const metric of ['n','survivors','monster','shared','rounds','capped'])assert.equal(keys.reduce((n,k)=>n+g[k][metric],0),all[metric]);
 }
});
