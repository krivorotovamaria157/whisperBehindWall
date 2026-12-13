// Проверка опубликованного backend без локального server.js.
const assert = require('assert');
const { io } = require('socket.io-client');
const base = (process.env.WHISPER_SERVER_URL || '').replace(/\/$/, '');
const origin = process.env.WHISPER_TEST_ORIGIN || 'http://localhost:7100';
if (!base) throw new Error('Укажите WHISPER_SERVER_URL');
const clients = [];
const marker = `Проверка-${Date.now()}`;

function client() {
  const socket = io(base, { transports: ['polling'], extraHeaders: { Origin: origin } });
  socket.latest = null;
  socket.on('state', state => { socket.latest = state; });
  clients.push(socket);
  return socket;
}
function emit(socket, event, data = {}) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Таймаут ${event}`)), 8000);
    socket.emit(event, data, response => { clearTimeout(timer); resolve(response); });
  });
}
async function waitFor(socket, predicate) {
  const start = Date.now();
  while (!predicate(socket.latest)) {
    if (Date.now() - start > 10000) throw new Error('Таймаут состояния');
    await new Promise(resolve => setTimeout(resolve, 30));
  }
  return socket.latest;
}
async function selectHero(socket, heroId) {
  if (socket.latest.youId !== heroId) assert.equal((await emit(socket, 'game-action', { type: 'select-hero', heroId })).ok, true);
  await waitFor(socket, state => state?.youId === heroId);
}

(async () => {
  const health = await fetch(`${base}/health`);
  assert.equal(health.status, 200);
  assert.match(health.headers.get('content-type') || '', /application\/json/);
  const healthBody = await health.json();
  assert.equal(healthBody.ok, true); assert.equal(healthBody.rules, 'official-team-web-8');
  const preflight = await fetch(`${base}/socket.io/?EIO=4&transport=polling`, {
    method: 'OPTIONS',
    headers: {
      Origin: origin,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type'
    }
  });
  assert(preflight.status < 400, `OPTIONS ${preflight.status}`);
  assert(preflight.headers.get('access-control-allow-origin'), 'Нет Access-Control-Allow-Origin');

  const survivor = client(); const killer = client();
  const created = await emit(survivor, 'create-game', { name: marker, role: 'survivor' });
  assert.equal(created.ok, true);
  assert.equal((await emit(killer, 'join-game', { code: created.code, name: 'Тень', role: 'monster' })).ok, true);
  assert.equal((await emit(survivor, 'select-character', { character: 'anna' })).ok, true);
  assert.equal((await emit(survivor, 'select-character', { character: 'sofia' })).ok, true);
  assert.equal((await emit(killer, 'select-character', { character: 'ghost' })).ok, true);
  await emit(survivor, 'toggle-ready'); await emit(killer, 'toggle-ready');
  assert.equal((await emit(survivor, 'start-game')).ok, true);
  await waitFor(survivor, s => s?.status === 'playing'); await waitFor(killer, s => s?.status === 'playing');
  assert.equal(survivor.latest.controlledIds.length, 3);
  const projected = killer.latest.players.filter(player => player.role === 'survivor');
  assert.equal(projected.length, 3);
  for (const hero of projected) {
    assert.equal(Object.hasOwn(hero, 'position'), false);
    assert.equal(Object.hasOwn(hero, 'inventory'), false);
  }
  assert.equal(killer.latest.radio.progress, null);
  assert.equal(survivor.latest.players.find(p => p.id === survivor.latest.youId).position, 'k1');
  assert.equal(survivor.latest.killerPosition, 'z5');
  const invalid = await emit(survivor, 'game-action', { type: 'move', roomId: 'attic' });
  assert.equal(invalid.ok, false);
  assert.equal(survivor.latest.players.find(p => p.id === survivor.latest.youId).position, 'k1');

  const heroIds = [...survivor.latest.controlledIds];
  for (const heroId of heroIds) {
    await selectHero(survivor, heroId);
    assert.equal((await emit(survivor, 'game-action', { type: 'move', roomId: 'k3' })).ok, true);
    await waitFor(survivor, s => s.players.find(hero => hero.id === heroId)?.acted);
    if (survivor.latest.youId === heroId && !survivor.latest.players.find(hero => hero.id === heroId).freeDone) {
      assert.equal((await emit(survivor, 'game-action', { type: 'finish-free', actorId: heroId })).ok, true);
    }
  }
  await waitFor(survivor, s => s?.phase === 'equipment-target');
  assert.equal(killer.latest.noises.length, 0, 'Тихое движение не должно создавать шум');
  assert.equal((await emit(survivor, 'game-action', { type: 'choose-equipment-target', targetId: heroIds[0] })).ok, true);
  await waitFor(survivor, s => s?.phase === 'equipment');
  assert.equal(survivor.latest.supplyChoices.length, 2);
  assert.equal((await emit(survivor, 'game-action', { type: 'choose-supply', choice: -1 })).ok, true);
  await waitFor(killer, s => s?.phase === 'monster');
  assert.equal((await emit(killer, 'game-action', { type: 'move', roomId: 'k1' })).ok, false);
  assert.equal((await emit(killer, 'game-action', { type: 'move', roomId: 's4' })).ok, true);
  await waitFor(killer, s => s?.killerActions === 1);
  assert.equal((await emit(killer, 'game-action', { type: 'search' })).ok, true);
  assert.equal((await emit(killer, 'game-action', { type: 'end-turn' })).ok, true);
  await waitFor(survivor, s => s?.round === 2);

  await emit(survivor, 'leave-game'); await emit(killer, 'leave-game');
  console.log(`Опубликованный backend проверен: ${base}; комната ${created.code}; три героя, экипировка и ${marker}.`);
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(() => {
  for (const socket of clients) socket.close();
});
