const test=require('node:test');
const assert=require('node:assert/strict');
const {focus57,alerts57,glyphs}=require('../public/studio57');
const {cards}=require('../public/content');
const hero={id:'a',controllerId:'one',role:'survivor',hp:2,position:'k1',inventory:[]};
const ally={...hero,id:'b',controllerId:'two'};
const killer={id:'c',role:'monster',controllerId:'three'};
const s={status:'playing',matchId:1,players:[hero,ally,killer],phase:'survivors',youId:'a',controllerId:'one'};
test('Killer card cue coverage includes all three decks',()=>{
 assert.deepEqual(Object.keys(glyphs).sort(),Object.keys(cards).sort());
 assert.equal(new Set(Object.values(glyphs).map(String)).size,Object.keys(cards).length);
});
test('Shoulder stays with the selected character, director follows visible activity',()=>{
 const next={...s,movement:{piece:'b'}};
 assert.equal(focus57(next,'shoulder'),'a');
 assert.equal(focus57(next,'director'),'b');
 assert.equal(focus57({...next,crossroads:true},'director'),'a');
 assert.equal(focus57({...next,spectator:true},'shoulder'),null);
 assert.equal(focus57({...next,youId:'c',controllerId:'three'},'director'),null);
 assert.equal(focus57({...next,youId:'c',controllerId:'three',killerPosition:'z5'},'director'),'killer');
 assert.equal(focus57({...s,phase:'monster',killerPosition:'z5'},'director'),'killer');
 assert.equal(focus57({...s,phase:'monster'},'director'),'a');
});
test('Team reactions use projected moves, items, losses, repair and new noises only',()=>{
 for(const [event,kind] of [[{inventory:[{uid:'x'}]},'gift'],[{hp:0},'loss'],[{position:'k2'},'meet'],[{acted:true},'signal']]){
   const next={...s,players:[hero,{...ally,...event},killer],radio:{progress:3}};
   const prev={...s,radio:{progress:2}};
   assert.equal(alerts57(prev,next)[0].kind,kind);
   for(const mask of [{crossroads:true},{spectator:true},{controllerId:'three',youId:'c'},{matchId:2}]){
     assert.deepEqual(alerts57(prev,{...next,...mask}),[]);
   }
 }
 assert.equal(alerts57(s,{...s,noises:[{roomId:'k5',round:2}]})[0].kind,'noise');
 assert.deepEqual(alerts57(s,s),[]);
});
