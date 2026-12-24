'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {recommendations36,review36,distance36}=require('../public/detail');
const manor=require('../public/manor');
const gun={kind:'revolver',uid:'gun',name:'Револьвер'};
const ammo={kind:'ammo',uid:'ammo',name:'Патроны'};
const a={role:'survivor',position:'k2',id:'a',hp:2,inventory:[ammo],maxSlots:3};
const b={...a,id:'b',inventory:[gun],characterName:'Анна'};
const board={players:[a,b],keysFound:2,keysRequired:5,radio:{complete:false}};
test('Suggest joining a revolver and ammo in either direction only for a legal recipient',()=>{
 assert.equal(recommendations36(board,a)[0].target,b.id);
 assert.equal(recommendations36(board,b)[0].item,gun.uid);
 for(const patch of [{hp:0},{escaped:true},{position:'s2'},{maxSlots:1},{inventory:[gun,ammo]}])
   assert.deepEqual(recommendations36({...board,players:[a,{...b,...patch}]},a),[]);
});
test('No trade hints for opponents, spectators, paused parties or competitive heroes',()=>{
 for(const patch of [{crossroads:true},{paused:true},{spectator:true}])assert.deepEqual(recommendations36({...board,...patch},a),[]);
 assert.deepEqual(recommendations36(board,{...a,role:'monster'}),[]);
});
test('Map ownership changes the available exit and respects individual goals',()=>{
 const g={...board,keysFound:5,players:[a,{...b,inventory:[{kind:'map'}]}]};
 assert.match(recommendations36(g,a)[0].text,/Сад/);
 assert.doesNotMatch(recommendations36({...g,crossroads:true},a)[0].text,/Сад/);
});
test('Replay bookmarks use one-based event offsets including skipped equipment and defenses',()=>{
 const r=review36({actors:[{id:'a',name:'София'}],events:[
   {round:1,text:'Начало'},{round:1,loot:true,discarded:['План'],review:{hero:'a',text:'Взять план'}},
   {round:3,spent36:'Патроны'}]});
 assert.deepEqual([...r.rounds],[[1,1],[3,3]]);
 assert.equal(r.notes[0].actor,'София');assert.equal(r.notes[0].step,2);
 assert.deepEqual(r.loot[0].discarded,['План']);assert.match(r.loot[1].text,/Патроны/);
});
test('Open-door distance counts blocked entrances and does not assume secret passage access',()=>{
 assert.equal(distance36('z4','k1',manor.neighbors,[]),3);
 assert.equal(distance36('k1','k1',manor.neighbors,[]),0);
 assert.equal(distance36('s5','z5',manor.neighbors,[])>1,true);
 assert.equal(distance36('z4','k1',manor.neighbors,['k5|z4','z3|z4']),null);
});
test('Only addressed allies can reply to map requests, once and during the same game state',()=>{
 const {connect}=require('../council');
 const ally=id=>({id,role:'survivor',connected:true,heroIds:[id+'h']});
 const p=ally('p'),q=ally('q'),k={...ally('k'),role:'monster'};
 const game={status:'playing',matchId:'m',frame26:1,players:new Map([['ph',{id:'ph',name:'Анна',controllerId:'p'}]]),users:new Map([p,q,k].map(v=>[v.id,v]))};
 const sent=[];
 function peer(player){
   const handlers={},socket={data:{},on:(event,fn)=>handlers[event]=fn};
   connect(socket,{locate:()=>({player,game}),paused:()=>false,token:()=>String(game.frame26),roomName:id=>id,
    roomIds:new Set(manor.rooms.map(r=>r.id)),fail:ack=>ack({ok:false}),io:{to:id=>({emit:(event,data)=>sent.push({id,event,data})})}});
   return (event,data)=>{let response;handlers[event](data,r=>response=r);return response.ok};
 }
 const offer=(kind,room,to='q')=>peer(p)('council-offer',{kind,room,to,hero:'ph',matchId:'m'});
 const answer=(player,id,accept)=>peer(player)('council-answer',{id,accept});
 assert.ok(!offer('exit','k2'));assert.ok(!offer('go','s1','k'));
 for(const kind of ['go','exit','block','ammo']){
   assert.ok(offer(kind,'k1'));const {id}=sent.at(-1).data;
   assert.ok(!answer(k,id,true));assert.ok(answer(q,id,kind!=='exit'));assert.ok(!answer(q,id,true));game.frame26++;
 }
 assert.ok(offer('exit','z5'));const {id}=sent.at(-1).data;game.frame26++;assert.ok(!answer(q,id,true));
 assert.ok(!sent.some(v=>v.id==='k'));assert.equal(sent.filter(v=>v.event==='council-result').length,4);
});
