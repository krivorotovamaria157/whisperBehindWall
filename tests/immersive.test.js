const test=require('node:test'),assert=require('node:assert/strict');
const {collect37,bend37,path37,payment37}=require('../public/immersive');
test('curves avoid obstacles without moving short doorway steps',()=>{
 const [x,y]=bend37([0,0],[40,0],[[20,0]]);assert.equal(x,20);assert.ok(y>=12);
 assert.equal(bend37([0,0],[10,0],[[5,0]]),null);
 assert.equal(bend37([0,0],[40,0],[[20,17]]),null);
});
test('retreat excludes blocked doors and has no invented destination',()=>{
 const g={a:['b','c'],b:['a','c'],c:['a','b']};
 assert.deepEqual(path37(g,'a','b',['a|b']),['a','c','b']);
 assert.deepEqual(path37(g,'a','b',['a|b','a|c']),[]);
 assert.deepEqual(path37(g,null,'a'),[]);
});
test('payment excludes played card and respects level four roar',()=>{
 const c={type:'power',kind:'roar',cost:2},hand=[c,{},{},{}];
 assert.equal(payment37(hand,c,2,3).actions,0);
 const pay=payment37(hand,c,2,4);
 assert.equal(pay.actions,2);assert.equal(pay.ways.length,3);assert.ok(pay.ways.every(w=>!w.includes(c)));
 assert.equal(payment37(hand.slice(0,2),c,2,3).ways.length,0);
});
test('profile separates personal results and ignores duplicate games and labs',()=>{
 const b={},g={matchId:'id',profile:'a',mine:['1'],winner:'survivors',report:{actors:[{id:'1',character:'anna',damageTaken:1},{id:'killer'}],seconds:90}};
 collect37(b,{...g,lab:true});assert.deepEqual(b,{});
 collect37(b,g);collect37(b,g);assert.equal(b['@a'].seconds,90);assert.equal(b['@a'].roles.anna.damageTaken,1);
 assert.equal(b['@a'].roles.anna.w,1);assert.equal(Object.keys(b['@a'].roles).length,1);
 const shared={...g,matchId:'joint',winner:'shared',crossroads:true,killerCharacter:'ghost',report:{...g.report,outcome:{team:[{id:'1',hp:1}]}}};
 collect37(b,shared);collect37(b,{...shared,mine:['killer'],profile:'b'});
 assert.equal(b['@a'].roles.anna.w,2);assert.equal(b['@b'].roles.ghost.w,1);
});
