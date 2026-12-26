const test=require('node:test');
const assert=require('node:assert/strict');
const proposal=require('../proposals53');
function setup(){
 const users=new Map(['a','b','c','killer'].map(id=>[id,{id,connected:true,role:id==='killer'?'monster':'survivor'}]));
 const heroes=['a','b','c'].map(controllerId=>({id:'hero-'+controllerId,position:'k1',controllerId,inventory:[]}));
 heroes[0].inventory.push({uid:'1',name:'Аптечка'});
 const game={status:'playing',matchId:'m',round:1,users};
 const ask=proposal({alive:()=>heroes,paused:g=>g.paused,maxSlots:()=>1,pathBetween:(g,a,b)=>b==='k2'?[a,b]:null,token:()=> 'pin'});
 const send=(id,data)=>ask(game,users.get(id),{matchId:'m',...data});
 const offer={kind:'item',from:'hero-a',to:'hero-b',uid:'1'};
 const reply={reply:'pin',accept:true};
 return {send,heroes,game,offer,reply};
}
test('An offer is addressed to two controllers and does not execute a transfer',()=>{
 const {send,heroes,offer,reply}=setup();
 assert.deepEqual(send('a',offer).users,['a','b']);
 assert.equal(send('a',offer),undefined);
 for(const id of ['a','c','killer'])assert.equal(send(id,reply),undefined);
 assert.ok(send('b',reply).message.accepted);
 assert.equal(heroes[0].inventory.length,1);assert.equal(heroes[1].inventory.length,0);
 assert.equal(send('b',reply),undefined);
});
test('Reject moved, full, missing, stale or reassigned recipients',()=>{
 for(const change of [h=>h[1].position='s1',h=>h[1].inventory.push({}),h=>h[0].inventory.pop(),
 h=>h[1].controllerId='c',(h,g)=>g.round++,(h,g)=>g.paused=true,(h,g)=>g.crossroads=true]){
   const {send,heroes,game,offer,reply}=setup();assert.ok(send('a',offer));
   change(heroes,game);assert.equal(send('b',reply),undefined);
 }
});
test('Routes are computed by the server, can be declined and cannot be forged',()=>{
 const {send,offer,reply}=setup();
 const route={...offer,kind:'route',path:['z5'],room:'k2'};
 for(const id of ['b','c','killer'])assert.equal(send(id,route),undefined);
 for(const patch of [{room:'z3'},{to:'hero-a'},{matchId:'other'}])assert.equal(send('a',{...route,...patch}),undefined);
 assert.deepEqual(send('a',route).message.path,['k1','k2']);
 assert.equal(send('b',{...reply,accept:false}).message.accepted,false);
 assert.equal(send('b',reply),undefined);
});
