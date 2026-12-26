const test=require('node:test');
const assert=require('node:assert/strict');
const {direction55,status55,forecast55,held55}=require('../public/studio55');
test('A hand preference cannot create, consume or expose an item',()=>{
 const h={inventory:['sword','shortSword','axe','revolver','lantern','herb'].map(kind=>({kind}))};
 for(const c of h.inventory.slice(0,5))assert.equal(held55(h,c.kind),c.kind);
 assert.equal(held55(h,'herb'),'sword');
 assert.equal(held55({},'axe'),undefined);
 assert.equal(h.inventory.length,6);
});
test('Headphone orientation follows camera yaw at constant radius',()=>{
 for(let i=0;i<60;i++){
   const [x,z]=direction55(1,1,i/10);
   assert.ok(Math.abs(Math.hypot(x,z)-1)<1e-8);
 }
 assert.equal(direction55(1,0,0)[0],1);
 assert.equal(direction55(1,0,Math.PI)[0],-1);
 assert.equal(direction55(1,0,Math.PI/2)[1],-1);
 assert.deepEqual(direction55(0,0,0),[0,0]);
});
test('Projected action costs handle Sofia, exhausted actions, silence and a depleted search deck',()=>{
 const s={phase:'survivors',searchCardsLeft:0},h={role:'survivor',hp:2,character:'sofia',inventory:[{kind:'lantern'}]};
 assert.match(forecast55(s,h,'secret-step'),/Основное сохранится/);
 assert.match(forecast55(s,{...h,inventory:[]},'secret-step'),/Останется доп/);
 assert.match(forecast55(s,h,'search',true),/пуста/);
 assert.doesNotMatch(forecast55(s,h,'move',false,'Шум'),/Без шума/);
 assert.match(forecast55(s,{...h,freeDone:true},'move'),/завершится/);
 assert.equal(status55({...h,escaped:true}),'Спасён');
 assert.equal(status55({...h,hp:0}),'Погиб');
 assert.equal(status55({...h,freeDone:true}),'Ход окончен');
 assert.equal(status55({...h,acted:true}),'Доп. действие');
});
