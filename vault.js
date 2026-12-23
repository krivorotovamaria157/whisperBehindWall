'use strict';
// Preserve Maps, Sets and shared references (seat owners, killer) across restarts.
// Authenticate before deserialization. Never send a plaintext room to a browser.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const v8 = require('node:v8');
const zip = require('node:zlib');
const ttl = 7 * 86400000;
function createVault(directory, secret) {
  fs.mkdirSync(directory,{recursive:true,mode:0o700});
  const file = path.join(directory,'server.key');
  if (!secret) {
    if (!fs.existsSync(file)) fs.writeFileSync(file,crypto.randomBytes(32),{mode:0o600,flag:'wx'});
    secret = fs.readFileSync(file);
  }
  const key = crypto.createHash('sha256').update(secret).digest();
  const valid = code => typeof code==='string' && /^[A-Z0-9]{4}$/.test(code);
  const target = code => path.join(directory,code+'.save');
  function seal(game) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm',key,iv);
    const payload = zip.deflateRawSync(v8.serialize({at:Date.now(),game}),{level:1});
    const body = Buffer.concat([cipher.update(payload),cipher.final()]);
    return Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64');
  }
  function open(code,data) {
    if (!valid(code) || typeof data!=='string' || data.length>950000) return;
    try {
      const buf = Buffer.from(data,'base64');
      const decipher = crypto.createDecipheriv('aes-256-gcm',key,buf.subarray(0,12));
      decipher.setAuthTag(buf.subarray(12,28));
      const body = Buffer.concat([decipher.update(buf.subarray(28)),decipher.final()]);
      const {at,game} = v8.deserialize(zip.inflateRawSync(body,{maxOutputLength:16000000}));
      if (game.code!==code || Date.now()-at>ttl || game.status!=='playing') return;
      for (const seat of game.users.values()) {
        if (seat.bot) continue;
        seat.connected=false; seat.disconnectedAt=at;
      }
      delete game.watch;
      return game;
    } catch { return; }
  }
  function put(game) {
    const data=seal(game), name=target(game.code);
    try {
      fs.writeFileSync(name+'.tmp',data,{mode:0o600});
      fs.renameSync(name+'.tmp',name);
    } catch (e) { console.warn('Room save unavailable:',e.code); }
    return data;
  }
  function clear(code) {
    if (valid(code)) try { fs.rmSync(target(code),{force:true}); } catch (e) { console.warn('Save cleanup:',e.code); }
  }
  function load() {
    const rooms=[];
    for (const entry of fs.readdirSync(directory)) {
      if (!/^[A-Z0-9]{4}\.save$/.test(entry)) continue;
      const code=entry.slice(0,4);
      try {
        const name = target(code);
        if (Date.now()-fs.statSync(name).mtimeMs>ttl) { clear(code); continue; }
        const room=open(code,fs.readFileSync(name,'utf8'));
        if (room) rooms.push([code,room]);
      } catch (e) { console.warn('Save read:',e.code); }
    }
    return rooms;
  }
  return {load,put,open,clear};
}
module.exports={ createVault };
