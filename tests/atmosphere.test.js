const test=require('node:test');
const assert=require('node:assert/strict');
const {traceRooms,reportLayer}=require('../public/atmosphere');
test('Tracks require a continuously visible killer and the matching route',()=>{
  const old={matchId:'a',status:'playing',killerPosition:'k1'};
  const s={...old,killerPosition:'k5',movement:{piece:'killer',route:['k1','k2','k5']}};
  assert.deepEqual(traceRooms(old,s),['k1','k2']);
  for(const patch of [{killerPosition:null},{matchId:'b'},{movement:null},{status:'ended'},{killerPosition:'z4'}])
    assert.deepEqual(traceRooms(old,{...s,...patch}),[]);
  assert.deepEqual(traceRooms({...old,killerPosition:null},s),[]);
});
test('Debrief separates team visits, killer visits and combat without counting departure',()=>{
  const r={events:[{combat:{room:'k5'}},{}],routes:[{id:'killer',route:['k1','k2','k5']},{id:'anna',route:['k5','k2','k1']}]};
  assert.deepEqual(reportLayer(r,'all'),{k1:1,k2:2,k5:1});
  assert.deepEqual(reportLayer(r,'team'),{k2:1,k1:1});
  assert.deepEqual(reportLayer(r,'killer'),{k2:1,k5:1});
  assert.deepEqual(reportLayer(r,'combat'),{k5:1});
});
