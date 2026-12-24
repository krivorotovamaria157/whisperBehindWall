'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {lessons39,path39}=require('../public/board');
const {rooms,outlines}=require('../public/manor');
test('Interactive room overlays use all 15 polygons and finite coordinates',()=>{
 assert.equal(rooms.length,15);
 for(const room of rooms){
   const points=path39(outlines[room.id]).split(' ');
   assert.ok(points.length>=3);
   for(const p of points)assert.ok(p.split(',').every(n=>Number.isFinite(Number(n))));
 }
 assert.equal(path39([[5.125,7.625,0.1]]),'5.13,7.63');
});
test('Practice IDs cover both exits, repairs, all hunters and optional variants',()=>{
 const ids=new Set(lessons39.map(([id])=>id));
 assert.equal(ids.size,lessons39.length);
 for(const id of ['ghost','maniac','butcher','repair','escape-k1','escape-z5','rescue','plan','give-key','secret-step','barricade','unbarricade','exchange','resolve-attack'])assert.ok(ids.has(id));
});
test('Paired simulations start with the same deal and leave default randomness intact',()=>{
 process.env.MANOR_SIM='1';
 const {simulate}=require('../server');
 const play=priority39=>{
   let n=237;
   const draw39=()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296};
   return simulate({priority39,draw39,hunter:'ghost',level:3,difficulty:2,plans:true,crossroads:true,team:['anna','william','marco']});
 };
 const original=Math.random;
 const a=play('keys'),b=play('radio');
 assert.ok(a.deal39&&a.deal39.includes('key'));
 assert.equal(a.deal39,b.deal39);
 assert.equal(original,Math.random);
 delete process.env.MANOR_SIM;
});
