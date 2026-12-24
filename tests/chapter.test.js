'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {story41,mood41,highlights41,warnings41}=require('../public/chapter');
const hero={id:'a',hp:2,role:'survivor',position:'k1'},base={players:[hero],status:'playing',keysRequired:5};
test('Dynamic mix follows only projected information and prioritizes combat',()=>{
 for(const [changes,k] of [[{},'roam'],[{killerHidden:true},'unknown'],[{keysFound:4},'key'],[{keysFound:5},'escape'],[{killerPosition:'k1'},'danger'],[{pendingAttack:{},keysFound:5},'duel']])assert.equal(story41({...base,...changes}),k);
 assert.equal(story41({status:'lobby'}),'menu');
});
test('Ending sequences distinguish exits, rescue, plans, deaths and disconnects',()=>{
 for(const [endReason,expected] of [['Пять ключей','hall'],['Потайной выход','garden'],['Эвакуация','plan'],['Служба спасения','radio'],['Игрок покинул партию','leave']])
   assert.equal(story41({status:'ended',winner:'survivors',endReason}),expected);
 assert.equal(story41({status:'ended',winner:'monster'}),'death');
});
test('Portrait states respect known danger and escape',()=>{
 for(const [h,s,k] of [[{},base,'calm'],[{hp:1},base,'hurt'],[{fear:1},base,'fear'],[{}, {killerPosition:'k1'},'risk'],[{hp:0},base,'dead'],[{escaped:true},base,'safe']])assert.equal(mood41({...hero,...h},s),k);
});
test('Report ranks actual defenses and hidden proximity separately',()=>{
 assert.deepEqual(highlights41({events:[{combat:{total:2,strength:5}},{combat:{total:6,strength:4,itemBonus:4,defended:true}},{cue:'heal'}]},[{positions:{killer:'k1',a:'k1'},hidden:true}]).map(a=>a.i),[0,0,1,2]);
});
test('Team plan warns about repeated repairs, depleted searches and recipient movement',()=>{
 const rows=['repair','repair','search','search','move','give'].map(type=>({type,id:'a',to:'a',item:'x'}));
 assert.deepEqual(warnings41({searchCardsLeft:1},rows).map(Boolean),[false,true,false,true,false,true]);
});
test('Door signals reject illegal doors, killer and crossroads and only reach survivors',()=>{
 const users=['survivor','survivor','monster','spectator'].map((role,id)=>({role,id,connected:true,name:String(id)}));
 const game={phase:'survivors',matchId:'m',round:1,status:'playing',users:new Map(users.map(u=>[u.id,u]))};
 const sent=[];
 function signal(player,to){
   const socket={data:{},on:(name,fn)=>socket.send=fn};
   require('../briefing')(socket,{locate:()=>({game,player}),io:{to:id=>({emit:(e,d)=>sent.push([id,e,d.to])})},roomIds:new Set(['a','b','c']),neighbors:{a:['b']},fail:()=>false});
   socket.send({match:'m',round:1,door:{from:'a',to}});
 }
 signal(users[2],'b');signal(users[0],'c');signal(users[0],'b');game.crossroads=true;signal(users[0],'b');
 assert.deepEqual(sent,[[0,'door41','b'],[1,'door41','b']]);
});
