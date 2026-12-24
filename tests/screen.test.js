const test=require('node:test'),assert=require('node:assert/strict');
const {goals33,effects33,tune33}=require('../public/screen');
const anna={id:'a',hp:1,role:'survivor',position:'k2',inventory:[{uid:'1',kind:'map',name:'План'}]};
const other={...anna,id:'b',inventory:[]};
const s={status:'playing',matchId:'m',controllerId:'x',keysFound:5,radio:{progress:null},players:[anna,other],log:[]};
test('exit checks living map holder and individual escape',()=>{
 assert.ok(goals33(s,other,false).ready);
 assert.equal(goals33({...s,players:[other,{...anna,hp:0}]},other,false).ready,false);
 const solo={...s,crossroads:true,keysFound:3,keysRequired:3};
 assert.equal(goals33(solo,other,false).ready,false);
 assert.equal(goals33(solo,anna,false).ready,true);
 assert.equal(goals33(solo,anna,true).keys,null);
 assert.equal(goals33(s,anna,true).gears,null);
});
test('only visible transitions animate, never a hidden location',()=>{
 const next={...s,killerPosition:'z4',players:[{...anna,inventory:[]},{...other,hp:2,inventory:anna.inventory}]};
 assert.deepEqual(effects33(s,next,false).map(e=>e.kind),['reveal','heal','give']);
 assert.deepEqual(effects33(s,next,true),[]);
 assert.deepEqual(effects33(s,{...next,matchId:'n'},false),[]);
 assert.deepEqual(effects33(s,{...next,controllerId:'y'},false),[]);
 assert.deepEqual(effects33({...s,players:[]},s,false),[]);
 assert.equal(effects33({...s,players:[{...anna,inventory:[]}]},s,false)[0].kind,'pickup');
});
test('shot belongs to the public defense event and does not repeat',()=>{
 const next={...s,pendingAttack:null,log:[{sound:'combat',id:7}],lastCombat:{target:'Анна',used:['Револьвер']}};
 assert.deepEqual(effects33({...s,pendingAttack:{currentTargetId:'a'}},next,false),[{kind:'shot',id:'a'}]);
 assert.deepEqual(effects33(next,next,false),[]);
});
test('adaptive quality steps down and recovers with hysteresis',()=>{
 const q={level:0,slow:0,fast:0};
 for(let i=0;i<32;i++)tune33(q,88);
 assert.equal(q.level,2);
 for(let i=0;i<159;i++)tune33(q,34);
 tune33(q,2000);assert.equal(q.level,2);
 tune33(q,33);assert.equal(q.level,1);
 for(let i=0;i<160;i++)tune33(q,36);
 assert.equal(q.level,0);
});
