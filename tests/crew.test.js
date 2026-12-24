'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {reach27,chance27}=require('../public/crew');
const {neighbors,rooms}=require('../public/manor');

test('forecast counts ties, fear, weapons, automatic bonuses and impossible outcomes',()=>{
  assert.equal(chance27(4,0,5),38);
  assert.equal(chance27(4,4,4),100);
  assert.equal(chance27(2,0,5),0);
  assert.equal(chance27(2,3,5),67);
  assert.equal(chance27(3,2,5),63);
});

test('threat starts only from the supplied public marker and uses normal links',()=>{
  assert.equal(reach27(null,2,neighbors).size,0);
  assert.equal(reach27('s1',1,neighbors).has('z2'),false);
  for(const {id} of rooms){
    const map=reach27(id,2,neighbors);
    assert.equal(map.get(id),0);
    for(const n of neighbors[id])assert.equal(map.get(n),1);
    assert.deepEqual(new Set(map.keys()),new Set([id,...neighbors[id],...neighbors[id].flatMap(n=>neighbors[n])]));
  }
});

test('every room and each of 105 survivor responses have a complete mono PCM clip',()=>{
  const files=rooms.map((_,i)=>'place'+i);
  for(const hero of ['anna','sofia','william','marco','johnson'])
    for(let i=22;i<43;i++)files.push('voices/'+hero+i);
  for(const base of files){
    const wav=fs.readFileSync(require.resolve('../public/assets/'+base+'.wav'));
    assert.equal(wav.toString('ascii',0,4),'RIFF');
    assert.equal(wav.readUInt32LE(40),wav.length-44);
    assert.equal(wav.readUInt16LE(22),1);
    assert.equal(wav.readUInt32LE(24),16000);
    assert.ok(wav.length>16000);
  }
});
