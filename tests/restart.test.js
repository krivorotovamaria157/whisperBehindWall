'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {io}=require('socket.io-client');

test('После перезапуска игра восстанавливается с диска и из закрытой копии браузера', {timeout:30000}, async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'manor-test-'));
  const key=crypto.randomBytes(32).toString('hex');
  let child;
  const clients=[];
  async function start(subdir) {
    child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),windowsHide:true,env:{
      ...process.env,PORT:'7247',HOST:'127.0.0.1',ROOM_DIRECTORY:path.join(dir,subdir),GAME_SAVE_KEY:key}});
    child.stderr.on('data',data=>process.stderr.write(data));
    await once(child.stdout,'data');
  }
  async function stop() {
    for (const c of clients.splice(0)) c.disconnect();
    if (child && child.exitCode===null && !child.killed) {
      const quit=once(child,'exit');child.kill();await quit;
    }
  }
  t.after(async()=>{await stop();fs.rmSync(dir,{recursive:true,force:true});});
  function client() {
    const c=io('http://127.0.0.1:7247',{transports:['websocket'],reconnection:false});
    c.on('state',s=>c.state=s);
    c.on('checkpoint',save=>c.backup=save.data);
    clients.push(c);return c;
  }
  const act=(c,name,data={})=>c.timeout(3000).emitWithAck(name,data);
  async function accepted(c,name,data) {
    const state=once(c,'state');
    const r=await act(c,name,data);
    assert.ok(r.ok,r.error);
    await state;return r;
  }
  await start('original');
  let a=client(), b=client();
  const host=await accepted(a,'create-game',{name:'Игрок 1'});
  const guest=await accepted(b,'join-game',{name:'Игрок 2',role:'monster',code:host.code});
  await accepted(a,'toggle-ready');await accepted(b,'toggle-ready');
  await accepted(a,'start-game');
  // A queued lobby update can precede this action's acknowledgement under load.
  // Wait for the accepted move and its matching checkpoint before restarting.
  const arrived=new Promise(resolve=>{
    function moved(s){
      if(!s.players.some(p=>p.role==='survivor'&&p.position==='k2'))return;
      a.off('state',moved);resolve();
    }
    a.on('state',moved);
  });
  await accepted(a,'game-action',{type:'move',roomId:'k2'});
  await arrived;
  const backup=a.backup;
  assert.ok(backup && !backup.includes(host.token));
  const hero=a.state.players.find(p=>p.position==='k2').id;
  await stop();
  for (const dirName of ['original','empty']) {
    await start(dirName);
    a=client();b=client();
    if (dirName==='empty') {
      assert.equal((await act(a,'resume-game',{...host,checkpoint:'X'+backup.slice(2)})).ok,false);
      assert.equal((await act(a,'resume-game',{...host,token:'invalid',checkpoint:backup})).ok,false);
    }
    await accepted(a,'resume-game',{...host,checkpoint:dirName==='empty'?backup:undefined});
    assert.equal(a.state.paused,true);
    assert.equal((await act(a,'game-action',{type:'move',roomId:'k3'})).ok,false);
    await accepted(b,'resume-game',guest);
    assert.equal(b.state.paused,false);
    assert.equal(b.state.players.find(p=>p.id===hero).position,undefined);
    assert.equal(a.state.players.find(p=>p.id===hero).position,'k2');
    assert.equal(b.state.hand.length,2);
    await stop();
  }
});
