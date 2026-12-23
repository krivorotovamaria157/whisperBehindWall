const test=require('node:test');
const assert=require('node:assert/strict');
const {career19,repair19}=require('../public/studio');
test('Personal history counts matches once and separates roles and abandoned games',()=>{
 const actors=['anna','marco','killer'].map(id=>({id,name:id,character:id,guards:1,steps:2}));
 const g={mine:['anna','marco'],report:{actors,seconds:510},winner:'survivors',endReason:'по потайному выходу'};
 const r=career19([g,{...g,mine:['killer'],winner:'shared'},{...g,endReason:'игрок покинул партию'}, {...g,lab:true}]);
 assert.equal(r.history.length,2);assert.equal(r.rows.length,3);assert.equal(r.garden,1);
 assert.equal(r.seconds,1020);assert.equal(r.rows[2].wins,1);assert.equal(r.rows[0].shared,1);
});
test('Repair preview respects toolbox, mechanic, amplifier and cap',()=>{
 const s={radio:{progress:0}},p={character:'johnson'};
 assert.equal(repair19(s,p,true),3);assert.equal(repair19(s,p,false),1);
 p.skill='Механик · +1';s.reward='signal';assert.equal(repair19(s,p,false),3);
 s.radio.progress=4;assert.equal(repair19(s,p,true),5);
});