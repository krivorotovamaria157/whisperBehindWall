const test=require('node:test');
const assert=require('node:assert/strict');
const {plan56,transfers56,floor56}=require('../public/studio56');
const anna={controllerId:'a',id:'1',role:'survivor',character:'anna',position:'k1',inventory:[]};
const marco={...anna,controllerId:'b',id:'2',character:'marco'};
const kit={uid:'m',name:'Аптечка',kind:'bandage'};
const packet=(a,b)=>({matchId:1,controllerId:'a',status:'playing',players:[{...anna,inventory:a},{...marco,inventory:b}]});
test('Planning distinguishes William, closed paths and current location',()=>{
 const path=()=>['k1','k2','k5','z4'];
 assert.equal(plan56(anna,'z4',path).turns,2);
 assert.equal(plan56({...anna,character:'william'},'z4',path).turns,1);
 assert.equal(plan56(anna,'k1',()=>['k1']).turns,0);
 assert.equal(plan56(anna,'k1',()=>[]).turns,null);
});
test('One card flight for a handoff, no duplicate on redraw',()=>{
 const a=packet([],[kit]),b=packet([kit],[]);
 assert.deepEqual(transfers56(a,b),[{from:'2',to:'1',card:kit}]);
 assert.deepEqual(transfers56(a,a),[]);
 assert.deepEqual(transfers56(a,packet([],[])),[{from:'2',to:undefined,card:kit}]);
 assert.deepEqual(transfers56(packet([],[]),a),[{from:undefined,to:'2',card:kit}]);
});
test('Private hands remain private on controller, team and match changes',()=>{
 for(const patch of [{controllerId:'hunter'},{spectator:true},{crossroads:true},{status:'ended'}]){
   assert.deepEqual(transfers56({...packet([],[]),...patch},{...packet([],[kit]),...patch}),[]);
 }
 const a=packet([],[]),b=packet([],[kit]);
 assert.deepEqual(transfers56(a,{...b,matchId:2}),[]);
 assert.deepEqual(transfers56(a,{...b,controllerId:'b'}),[]);
});
test('Footfalls use the existing material families',()=>{
 assert.equal(floor56('z5'),'grass');
 assert.equal(floor56('z3'),'wood');
 assert.equal(floor56('s3'),'stone');
 assert.equal(floor56(null),'');
});
