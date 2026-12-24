'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {hint42,art42,kinds42,event42,rate42}=require('../public/nightfall');
const {groups,items}=require('../public/audit42.json');
test('All twenty illustrations occupy distinct cells',()=>{
 assert.equal(kinds42.length,20);
 assert.equal(new Set(kinds42.map(art42)).size,20);
 assert.equal(art42('not-an-item'),'');
 for(const k of Object.keys(items))assert.ok(art42(k));
});
test('Routes explain detours, sprint noise, search and last known position',()=>{
 const path=(a,b,n,open)=>a==='z4'?['z4','z3','z5']:open?['k1','z4']:['k1','k2','k5','z4'];
 const str=hint42({searchCardsLeft:3,lastKnownKillerPosition:'z5'},{character:'william',position:'k1'},{code:'З4',name:'Оранжерея',id:'z4',search:true},path,id=>({code:id}));
 for(const word of ['обход','Третий шаг','Последняя отметка · 2','может создать шум'])assert.ok(str.includes(word));
 assert.match(hint42({searchCardsLeft:0},{position:'k1'},{id:'k2',code:'К2',name:'Галерея',search:true},()=>[],()=>null),/перекрыт.*\nКолода поиска пуста/);
});
test('Both journal formats share filters',()=>{
 assert.equal(event42({combat:{}}),'fight');assert.equal(event42({sound:'key'}),'item');
 assert.equal(event42({move:true}),'walk');assert.equal(event42({}),'other');
});
test('Paired simulation audit covers every setup and reconciles outcomes',()=>{
 const all=groups['Все'];
 assert.equal(all.n,54000);assert.equal(all.stalled,0);
 assert.equal(Object.values(all.pairs39).reduce((a,b)=>a+b),all.n/2);
 assert.equal(all.pairs39.both+all.pairs39.keysOnly,groups.keys39.survivors);
 assert.equal(all.pairs39.both+all.pairs39.radioOnly,groups.radio39.survivors);
 for(const r of Object.values(groups)){
   assert.equal(r.n,r.survivors+r.monster+r.shared);
   assert.equal(r.offered+r.neverOffered,r.n);
   assert.ok(r.map<=r.offered);
 }
 assert.equal(rate42(1,0),'—');
 assert.equal(rate42(1,2),'50.0%');
});
test('Only teammates can see verified intent marks',()=>{
 const users=['survivor','survivor','monster','spectator'].map((role,id)=>({role,id,name:'Test',connected:true}));
 const game={phase:'survivors',status:'playing',matchId:'m',round:2,users:new Map(users.map(u=>[u.id,u]))};
 const sent=[];
 function signal(player,sign,room){
   const socket={data:{},on:(name,fn)=>socket.send=fn};
   require('../briefing')(socket,{locate:()=>({game,player}),io:{to:id=>({emit:(e,d)=>sent.push([id,e,d.sign])})},roomIds:new Set(['k1']),fail:()=>false});
   socket.send({match:'m',round:2,intent:{sign,room}});
 }
 for(let sign=0;sign<7;sign++)signal(users[0],sign,'k1');
 for(const sign of [-1,7,2.4,'1',null])signal(users[0],sign,'k1');
 signal(users[2],1,'k1');signal(users[0],1,'unknown');game.crossroads=true;signal(users[0],1,'k1');
 assert.equal(sent.length,14);assert.ok(sent.every(([id,name])=>id<2&&name==='intent42'));
});
