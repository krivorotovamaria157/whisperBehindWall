'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {kit32,compare32,options32,scenes32}=require('../public/session');
const board=require('../public/manor');
test('Replacement only scores usable defense and preserves duplicate items',()=>{
  const ammo={kind:'ammo',defense:4},gun={kind:'revolver'},axe={kind:'axe',defense:1};
  assert.equal(kit32([ammo,axe]).best,1);
  assert.match(compare32({inventory:[gun,ammo]},gun,axe),/\+4 → \+1/);
  assert.equal(kit32([gun,ammo,axe]).best,4);
  assert.match(compare32({inventory:[gun,axe]},axe,ammo),/готов/);
  assert.doesNotMatch(compare32({inventory:[gun,gun,ammo]},gun,axe),/без комплекта/);
});
test('Planning consumes the main action and adrenaline separately without moving the actor',()=>{
  const p={hp:2,inventory:[{kind:'adrenaline'}],character:'anna',position:'k1'},s={barricades:[],searchCardsLeft:1};
  const get=plan=>options32(s,p,plan,board,(a,b)=>board.neighbors[a].includes(b)?[a,b]:[]);
  const step=get([]).find(v=>v.extra&&v.to==='k2');
  const next=get([step]);assert(!next.some(v=>v.extra));
  const search=next.find(v=>v.name.startsWith('Поиск'));
  assert.ok(search);assert.deepEqual(get([step,search]),[]);
  const move=get([]).find(v=>!v.extra);assert(get([move]).every(v=>v.extra));
  assert.equal(p.position,'k1');assert.equal(p.inventory.length,1);
  s.barricades=['k1|k2'];assert(!get([]).some(v=>v.extra&&v.to==='k2'));
});
test('Highlights preserve last-heart defense, chronology and final outcome',()=>{
  const events=Array.from({length:15},(_,i)=>({round:i,text:String(i),cue:'repair'}));
  events[11].combat={lastHeart:true};
  const cuts=scenes32({events});
  assert.equal(cuts.length,8);assert.ok(cuts.some(c=>c.i===11));
  assert.equal(cuts.at(-1).i,14);assert.deepEqual(cuts,[...cuts].sort((a,b)=>a.i-b.i));
});
