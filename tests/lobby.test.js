const test = require('node:test');
const assert = require('node:assert/strict');
const { lobbyStart } = require('../public/lobby');

function room() {
  return { hostId: 'a', controllerId: 'a', teamCharacters: ['anna','william','marco'],
    lobbyPlayers: [
      { id: 'a', name: 'A', connected: true, ready: false, role: 'survivor' },
      { id: 'b', name: 'B', connected: true, ready: true, role: 'monster' }
    ] };
}

test('Two ready survivors still need a killer', () => {
  const s = room();
  s.lobbyPlayers[0].ready = true;
  s.lobbyPlayers[1].role = 'survivor';
  assert.equal(lobbyStart(s).enabled, false);
  assert.equal(lobbyStart(s).needsKiller, true);
});

test('Only a duel host can confirm their own readiness at start', () => {
  const s = room();
  assert.ok(lobbyStart(s).enabled && lobbyStart(s).confirmHost);
  s.controllerId = 'b';
  assert.equal(lobbyStart(s).enabled, false);
  s.controllerId = 'a';
  s.lobbyPlayers[1].ready = false;
  assert.equal(lobbyStart(s).enabled, false);
  s.lobbyPlayers[0].ready = true;
  assert.equal(lobbyStart(s).enabled, false);
  s.lobbyPlayers[1].ready = true;
  assert.ok(lobbyStart(s).enabled && !lobbyStart(s).confirmHost);
});

test('Connectivity, team and variant requirements still apply', () => {
  const s = room();
  s.lobbyPlayers[1].connected = false;
  assert.equal(lobbyStart(s).enabled, false);
  s.lobbyPlayers[1].connected = true;
  s.teamCharacters[2] = 'anna';
  assert.equal(lobbyStart(s).enabled, false);
  s.teamCharacters[2] = 'marco';
  s.crossroads = true;
  assert.equal(lobbyStart(s).enabled, false);
  for (const id of ['c','d']) s.lobbyPlayers.push({ id, connected:true, ready:true, role:'survivor' });
  assert.equal(lobbyStart(s).enabled, false);
  s.lobbyPlayers[0].ready = true;
  assert.equal(lobbyStart(s).enabled, true);
});
