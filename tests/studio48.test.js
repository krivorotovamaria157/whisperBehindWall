'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {odds48,medals48}=require('../public/studio48');
test('Exact defense odds use actual bonuses, ties and zero dice',()=>{
 for(let n=0;n<=4;n++)for(let bonus=0;bonus<5;bonus++)for(let strength=1;strength<=13;strength++){
   let wins=0;
   for(let i=0;i<3**n;i++){
     let sum=bonus;
     for(let j=0;j<n;j++)sum+=Math.floor(i/3**j)%3;
     if(sum>=strength)wins++;
   }
   assert.equal(odds48({dice:Array(n).fill(1),total:n+bonus,strength}),Math.round(wins*100/3**n));
 }
});
test('Medals share ties, skip empty categories and track attacks separately',()=>{
 assert.deepEqual(medals48({actors:[{name:'a',guards:2},{name:'b',guards:2},{id:'killer',name:'k'}],events:[{combat:{defended:false}}]}),
 [['a','Несокрушимый',2],['b','Несокрушимый',2],['k','Ночной кошмар',1]]);
});
