'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {risk28,review28}=require('../public/watch');
const {neighbors}=require('../public/manor');
test('proximity ignores last sightings and concealed actors',()=>{
  assert.equal(risk28({killerPosition:null,lastKnownKillerPosition:'k1'},'k1',neighbors),0);
  assert.equal(risk28({killerPosition:'k1'},'k2',neighbors),1);
  assert.equal(risk28({killerPosition:'k1'},'k1',neighbors),2);
  assert.equal(risk28({killerPosition:'z5'},'k1',neighbors),0);
});
test('report counts visits, tied contributors and last-heart defenses',()=>{
  const actor={repairs:1,guards:0,heals:1,barriers:0};
  const r=review28({actors:[{...actor,name:'A'},{...actor,name:'B'},{...actor,id:'killer',guards:5}],
    routes:[{route:['k1','k2','k1','k2']}],
    events:[{text:'safe',combat:{defended:true,lastHeart:true,room:'k2'}},{combat:{lastHeart:true,defended:false,room:'k2'}},{text:'end'}]});
  assert.equal(r.heat.k2,2);assert.equal(r.danger.k2,2);
  assert.equal(r.saved,1);assert.equal(r.key.text,'safe');assert.equal(r.leaders.length,2);
});
test('no events and zero contributions do not invent a leader',()=>{
  assert.deepEqual(review28({actors:[],events:[],routes:[]}).leaders,[]);
});
