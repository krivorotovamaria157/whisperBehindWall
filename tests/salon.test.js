'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {gate26,after26,moves26,key26,fresh26}=require('../public/salon');
const board=require('../public/manor');
const anna={role:'survivor',character:'anna',position:'k1',id:'a',hp:2,keys:3,inventory:[{kind:'axe',uid:'i1',action:'free'},{kind:'adrenaline',uid:'i2',action:'free'}]};
const john={...anna,character:'johnson',id:'b',position:'z5',inventory:[{kind:'map',uid:'i3'}]};
const s={players:[anna,john],keysFound:5,barricades:['k1|k2'],radio:{},traps:[],searchCardsLeft:2};
test('main and secret gates count living, present carriers and personal keys',()=>{
 assert.equal(gate26(s,anna,'k1').ready,false);
 assert.equal(gate26({...s,crossroads:true},anna,'k1').ready,true);
 assert.equal(gate26({...s,crossroads:true},john,'z5').ready,true);
 const team={...s,players:[{...anna,position:'z5'},john]};
 assert.equal(gate26(team,anna,'z5').ready,true);
 assert.equal(gate26({...team,crossroads:true},anna,'z5').ready,false);
 assert.equal(gate26({...team,players:[team.players[0],{...john,hp:0}]},anna,'z5').ready,false);
 assert.equal(gate26({...team,keysFound:4},anna,'z5').ready,false);
});
test('axe opens the direct route in the draft and keeps the original state',()=>{
 const first=moves26(s,anna,board);
 const axe=first.find(m=>m.data.itemId==='i1');
 const [v,h]=after26(s,anna,axe);
 assert.ok(!first.some(m=>m.data.route?.join()==='k1,k2'));
 assert.ok(moves26(v,h,board).some(m=>m.data.route?.join()==='k1,k2'));
 assert.equal(h.inventory.length,1);assert.equal(anna.inventory.length,2);
 assert.equal(s.barricades.length,1);
});
test('main action allows only extra steps, with recalculated destinations',()=>{
 const step=moves26(s,anna,board).find(m=>m.type==='move'&&m.data.roomId==='k3');
 const [v,h]=after26(s,anna,step);
 const moves=moves26(v,h,board);
 assert.ok(moves.length&&moves.every(m=>m.free));
 assert.ok(moves.some(m=>m.data.roomId==='k2'));
 assert.equal(new Set(moves.map(key26)).size,moves.length);
});
test('extra movement allows search only at an available destination',()=>{
 const v={...s,barricades:[]};
 const step=moves26(v,anna,board).find(m=>m.data.itemId==='i2'&&m.data.roomId==='k2');
 const [w,h]=after26(v,anna,step);
 assert.ok(moves26(w,h,board).find(m=>m.type==='search').change.choice);
 assert.ok(!moves26({...w,killerPosition:'k2'},h,board).some(m=>m.type==='search'));
});
test('slow playback uses visible log order, ignoring duplicates, reconnects and other sessions',()=>{
 const before={matchId:'m',status:'playing',frame26:1,log:[{id:'a',sound:'move'}]};
 const next={...before,frame26:4,log:[{id:'c',sound:'repair'},{id:'b',sound:'move'},...before.log]};
 assert.deepEqual(fresh26(before,next).map(e=>e.id),['b','c']);
 assert.deepEqual(fresh26(next,next),[]);
 assert.deepEqual(fresh26(next,before),[]);
 assert.deepEqual(fresh26({...before,matchId:'x'},next),[]);
 assert.deepEqual(fresh26(null,next),[]);
});
