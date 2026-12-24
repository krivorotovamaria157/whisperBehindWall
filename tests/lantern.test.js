const test=require('node:test');
const assert=require('node:assert/strict');
const {visibleMoment25:shown,pressure25}=require('../public/lantern');
const routes=[{id:'killer',hidden:true},{id:'killer'},{id:'anna'}];
test('replay conceals hidden movement and private decisions',()=>{
 const move={move:true,step:1};
 assert.equal(shown(move,routes,'survivors'),false);
 assert.equal(shown(move,routes,'monster'),true);
 assert.equal(shown({...move,step:2},routes,'survivors'),true);
 assert.equal(shown({...move,step:3},routes,'monster'),false);
 assert.equal(shown({audience:'monster'},routes,'survivors'),false);
 assert.equal(shown({audience:'survivors'},routes,'monster'),false);
 assert.equal(shown({audience:'all'},routes,'monster'),true);
});
test('old reports keep unlabelled events in full view only, except public combat',()=>{
 assert.equal(shown({},routes,'monster'),false);
 assert.equal(shown({},routes,'all'),true);
 assert.equal(shown({combat:{}},routes,'survivors'),true);
});
test('pressure follows round and projected injuries and stays bounded',()=>{
 const s={status:'playing',round:2,radio:{}},base=pressure25(s,{},false,false);
 assert.ok(pressure25(s,{hp:1},false,true)>base);
 assert.equal(pressure25(s,{hp:1},true,false),base);
 assert.equal(pressure25({...s,round:100},{},false,true),1);
 assert.equal(pressure25({...s,status:'ended'},{},false,true),0);
});
