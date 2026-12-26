'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { io } = require('socket.io-client');
const { links } = require('../public/manor');
process.env.PORT = '7199';
const { server, games } = require('../server');
const url = 'http://127.0.0.1:7199';
const clients = [];

test('Optional routes cannot cross walls, teleport, change destination or repeat, and preserve team-only traces',async()=>{
 const m=await match(),hero=m.game.players.get('hero-anna');
 const player=await selectHero(m,hero);hero.position='k2';
 const move=route=>emit(player,'game-action',{type:'move',roomId:'k1',route});
 for(const route of [null,[],['k2','z5','k1'],['k1'],['k2','k3'],['k2','k1','k2','k1'],['k2',{},'k1']])
   assert.equal((await move(route)).ok,false);
 m.game.barricades.set('k2|k3','monster');
 assert.equal((await move(['k2','k3','k1'])).ok,false);
 assert.equal(hero.position,'k2');
 m.game.barricades.clear();
 assert.equal((await move(['k2','k3','k1'])).ok,true);
 await waitFor(player,s=>s.floorMarks?.k3?.steps===1);
 assert.equal(hero.position,'k1');assert.equal(m.killer.latest.floorMarks,undefined);
});
test('Rematch keeps series, waits for consent and respects refusal',async()=>{
 const m=await match(2);m.game.status='ended';m.game.winner='monster';m.game.endReason='Контроль';
 const opts={mode:'agree',id:m.survivor.id};
 m.killer.once('rotate39',(_,reply)=>reply(false));
 assert.equal((await emit(m.survivor,'rematch',opts)).ok,false);
 assert.equal(games.get(m.code),m.game);
 m.killer.once('rotate39',(_,reply)=>reply(true));
 assert.equal((await emit(m.survivor,'rematch',opts)).ok,true);
 const next=games.get(m.code);
 assert.equal(next.series39[0].winner,'monster');
 assert.equal(next.users.get(m.survivor.id).role,'monster');
 assert.equal(next.users.get(m.killer.id).role,'survivor');
 assert.equal(next.owners.size,3);
});
for(const mode of ['same','random','swap'])test('Rematch seats and ownership · '+mode,async()=>{
 const m=await match(2);m.game.status='ended';
 assert.equal((await emit(m.killer,'rematch',{mode})).ok,false);
 assert.equal((await emit(m.survivor,'rematch',{mode})).ok,true);
 const next=games.get(m.code),seats=[...next.users.values()];
 assert.equal(seats.filter(s=>s.role==='monster').length,1);
 if(mode!=='random')assert.equal(next.users.get(m.killer.id).role,mode==='swap'?'survivor':'monster');
 assert.equal(next.owners.size,3);
 for(const owner of next.owners.values())assert.equal(owner.role,'survivor');
 assert.ok(seats.every(s=>!s.ready));
});

function client() {
  const socket = io(url, { transports: ['websocket'] });
  socket.latest = null;
  socket.on('state', state => { socket.latest = state; });
  clients.push(socket);
  return socket;
}
function emit(socket, event, data = {}) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Таймаут ${event}`)), 2500);
    socket.emit(event, data, response => { clearTimeout(timer); resolve(response); });
  });
}
async function waitFor(socket, predicate) {
  const started = Date.now();
  while (!predicate(socket.latest)) {
    if (Date.now() - started > 3000) throw new Error(`Не дождались состояния: ${socket.latest?.phase}/${socket.latest?.status}`);
    await new Promise(resolve => setTimeout(resolve, 15));
  }
  return socket.latest;
}
function players(game, role) { return [...game.players.values()].filter(player => player.role === role); }
function heroSocket(match, hero) {
  const socket = match.survivors.find(value => value.latest?.controlledIds.includes(hero.id));
  assert(socket, `Нет контроллера для ${hero.name}`);
  return socket;
}
async function selectHero(match, hero) {
  const socket = heroSocket(match, hero);
  if (socket.latest.youId !== hero.id) assert.equal((await emit(socket, 'game-action', { type: 'select-hero', heroId: hero.id })).ok, true);
  await waitFor(socket, state => state?.youId === hero.id);
  return socket;
}
async function match(survivorCount = 1, options = {}) {
  const first = client(), killer = client(), survivors = [first];
  const created = await emit(first, 'create-game', { name: 'Эвелин', role: 'survivor' });
  assert.equal(created.ok, true);
  assert.equal((await emit(killer, 'join-game', { code: created.code, name: 'Тень', role: 'monster' })).ok, true);
  for (let i = 1; i < survivorCount; i++) {
    const socket = client();
    assert.equal((await emit(socket, 'join-game', { code: created.code, name: `Игрок ${i + 1}`, role: 'survivor' })).ok, true);
    survivors.push(socket);
  }
  await waitFor(first, state => state?.status === 'lobby');
  if (options.killer) assert.equal((await emit(killer, 'select-character', { character: options.killer })).ok, true);
  if (options.team) {
    for (const character of [...first.latest.teamCharacters]) assert.equal((await emit(first, 'select-character', { character })).ok, true);
    for (const character of options.team) assert.equal((await emit(first, 'select-character', { character })).ok, true);
  }
  if (options.variants) assert.equal((await emit(first, 'set-variants', options.variants)).ok, true);
  for (const socket of [...survivors, killer]) await emit(socket, 'toggle-ready');
  assert.equal((await emit(first, 'start-game')).ok, true);
  for (const socket of [...survivors, killer]) await waitFor(socket, state => state?.status === 'playing');
  return { survivor: first, survivors, killer, code: created.code, token: created.token, game: games.get(created.code) };
}
test('Pause requires all seats, blocks moves and bot approval, then resumes',async()=>{
 const m=await match(2),[a,b]=m.survivors,g=m.game;
 const vote=(p,v)=>emit(p,'table-vote',{matchId:g.matchId,vote:v});
 assert.equal((await vote(a,true)).ok,true);
 await vote(a,true);await vote(b,true);assert.ok(!g.tablePaused);
 await vote(b,false);await vote(m.killer,true);assert.ok(!g.tablePaused);
 await vote(b,true);await waitFor(a,s=>s.paused&&s.pauseVote.active);
 assert.equal((await emit(a,'game-action',{type:'move',roomId:'k2'})).ok,false);
 assert.equal((await emit(a,'approve-bot')).ok,false);
 await vote(b,'resume');await waitFor(a,s=>!s.paused);
 assert.equal((await emit(a,'game-action',{type:'move',roomId:'k2'})).ok,true);
});
test('Hero handoff requires the named ally, preserves ownership and rejects replay',async()=>{
 const m=await match(2),a=m.survivors.find(s=>s.latest.controlledIds.length===2),b=m.survivors.find(s=>s!==a);
 const g=m.game,hero=a.latest.youId,h=g.players.get(hero);
 const offer={matchId:g.matchId,hero,to:b.id,kind:'control'};
 const incoming=new Promise(resolve=>b.once('council-card',resolve));
 assert.equal((await emit(m.killer,'council-offer',offer)).ok,false);
 assert.equal((await emit(a,'council-offer',offer)).ok,true);
 const {id}=await incoming;assert.equal(h.controllerId,a.id);
 const answer=p=>emit(p,'council-answer',{id,accept:true});
 assert.equal((await answer(m.killer)).ok,false);assert.equal((await answer(a)).ok,false);
 assert.equal((await answer(b)).ok,true);assert.equal((await answer(b)).ok,false);
 assert.equal(h.controllerId,b.id);assert.equal(g.owners.get(h.character).id,b.id);
 assert.equal((await emit(a,'game-action',{type:'select-hero',heroId:hero})).ok,false);
 assert.equal((await emit(b,'game-action',{type:'select-hero',heroId:hero})).ok,true);
});
test('Consented exchange preserves a seat for each player and room history stays private',async()=>{
 const m=await match(3),[a,b]=m.survivors,g=m.game;
 const hero=a.latest.youId,swap=b.latest.youId;
 const offer={matchId:g.matchId,hero,to:b.id,kind:'control',swap};
 const incoming=new Promise(resolve=>b.once('council-card',resolve));
 assert.equal((await emit(a,'council-offer',offer)).ok,true);
 const {id}=await incoming;
 assert.equal((await emit(b,'council-answer',{id,accept:true})).ok,true);
 await waitFor(a,s=>s.youId===swap);
 await waitFor(b,s=>s.youId===hero);
 assert.deepEqual(a.latest.controlledIds,[swap]);
 assert.equal((await emit(a,'game-action',{type:'move',roomId:'k2'})).ok,true);
 await waitFor(b,s=>s.roomJournal?.k1?.length);
 assert.equal(m.killer.latest.roomJournal,undefined);
});
test('One hero per seat requires an exchange, invalidated on a new action',async()=>{
 const m=await match(3),[a,b,c]=m.survivors;
 const offer={matchId:m.game.matchId,hero:a.latest.youId,to:b.id,kind:'control'};
 assert.equal((await emit(a,'council-offer',offer)).ok,false);
 const incoming=new Promise(resolve=>b.once('council-card',resolve));
 assert.equal((await emit(a,'council-offer',{...offer,swap:b.latest.youId})).ok,true);
 const {id}=await incoming;
 await emit(c,'game-action',{type:'move',roomId:'k2'});
 assert.equal((await emit(b,'council-answer',{id,accept:true})).ok,false);
 assert.equal(m.game.players.get(offer.hero).controllerId,a.id);
});
function take(game, kind) {
  let index = game.equipmentDeck.findIndex(card => card.kind === kind);
  if (index >= 0) return game.equipmentDeck.splice(index, 1)[0];
  index = game.itemDiscard.findIndex(card => card.kind === kind);
  assert.notEqual(index, -1, `Нет карты ${kind}`);
  return game.itemDiscard.splice(index, 1)[0];
}
function killerCards(game, kinds) {
  const hunter = players(game, 'monster')[0];
  const all = [...hunter.hand, ...game.killerDeck, ...game.killerDiscard];
  const used = new Set();
  hunter.hand = kinds.map(kind => {
    const card = all.find(value => value.kind === kind && !used.has(value.uid));
    assert(card, `Нет карты убийцы ${kind}`); used.add(card.uid); return card;
  });
  game.killerDeck = game.killerDeck.filter(card => !used.has(card.uid));
  game.killerDiscard = game.killerDiscard.filter(card => !used.has(card.uid));
  return hunter.hand;
}
async function act(match, hero, data, resolveSearch = false) {
  const socket = await selectHero(match, hero);
  const response = await emit(socket, 'game-action', data);
  assert.equal(response.ok, true, response.error);
  if (data.type === 'search') {
    await waitFor(socket, state => !!state?.pendingSearch);
    const resolved = await emit(socket, 'game-action', { type: 'resolve-search', keep: resolveSearch });
    assert.equal(resolved.ok, true, resolved.error);
  }
  assert.equal(hero.acted, true);
  return response;
}
async function finishTeam(match, markUnacted = true) {
  for (const hero of players(match.game, 'survivor')) {
    if (markUnacted && !hero.acted) hero.acted = true;
    if (!hero.freeDone) {
      const socket = await selectHero(match, hero);
      assert.equal((await emit(socket, 'game-action', { type: 'finish-free' })).ok, true);
    }
  }
  await waitFor(match.survivor, state => ['equipment-target', 'equipment', 'plans', 'monster', 'ended'].includes(state?.phase) || state?.status === 'ended');
}
async function settleHandLimit(match) {
  while (match.killer.latest?.pendingHandDiscard) {
    assert.equal((await emit(match.killer, 'game-action', { type: 'choose-hand-discard', cardId: match.killer.latest.hand[0].uid })).ok, true);
    await new Promise(resolve => setTimeout(resolve, 20));
  }
}
async function skipEquipment(match, targetId = null, choice = -1) {
  if (match.game.status === 'ended' || match.game.phase === 'monster') return;
  await waitFor(match.survivor, state => state?.phase === 'equipment-target');
  const target = players(match.game, 'survivor').find(hero => hero.id === (targetId || players(match.game, 'survivor')[0].id));
  const choosingSocket = match.survivors[0];
  assert.equal(match.game.supplyChoices.length, 0, 'карты не вскрываются до выбора получателя');
  assert.equal((await emit(choosingSocket, 'game-action', { type: 'choose-equipment-target', targetId: target.id })).ok, true);
  const socket = heroSocket(match, target);
  await waitFor(socket, state => state?.phase === 'equipment');
  assert.equal((await emit(socket, 'game-action', { type: 'choose-supply', choice })).ok, true);
  await waitFor(match.killer, state => state?.phase === 'monster' || state?.status === 'ended');
}
async function endMonster(match) {
  assert.equal((await emit(match.killer, 'game-action', { type: 'end-turn' })).ok, true);
  await settleHandLimit(match);
  await waitFor(match.survivor, state => state?.phase === 'survivors' || state?.status === 'ended');
}
async function toMonster(match) {
  if (match.game.phase === 'escape') {
    for (const hero of players(match.game, 'survivor').filter(hero => hero.escapeAvailable)) {
      const owner = await selectHero(match, hero);
      assert.equal((await emit(owner, 'game-action', { type: 'skip-escape' })).ok, true);
    }
    await settleHandLimit(match);
  }
  await finishTeam(match);
  await skipEquipment(match);
}
for(const [id,roomId] of [['saw43','k2'],['flight43','k5'],['trace43','k1']])test('Workshop43 '+id,async()=>{
 const p=client(),created=await emit(p,'create-trial',{id});
 assert.ok(created.ok,created.error);
 const s=await waitFor(p,s=>s?.trial?.id===id);
 assert.equal(s.phase,'monster');assert.ok(s.hand.length);
 assert.deepEqual(s.disclosed43,[{roomId:'k2',round:1,flare:false}]);
 assert.ok(s.players.filter(h=>h.role==='survivor').every(h=>!h.position&&!h.inventory));
 const [card,...cost]=s.hand;
 const result=await emit(p,'game-action',{type:'play-card',cardId:card.uid,roomId,secondRoomId:'k2',paymentIds:cost.slice(0,card.cost).map(c=>c.uid)});
 assert.ok(result.ok,result.error);
 await waitFor(p,s=>s?.trial?.result==='won');
});
for(const id of ['walk43','find43','guard43'])test('Workshop43 '+id,async()=>{
 const p=client(),created=await emit(p,'create-trial',{id});
 assert.ok(created.ok,created.error);
 const s=await waitFor(p,s=>s?.trial?.id===id);
 assert.equal(s.disclosed43,undefined);
 const a=games.get(created.code).players.get('hero-anna');
 const result=await emit(p,'game-action',id==='walk43'?{type:'move',roomId:'k2'}:id==='find43'?{type:'search'}:{type:'resolve-attack',defenseItemId:a.inventory[0].uid});
 assert.ok(result.ok,result.error);
 if(id==='find43')assert.ok((await emit(p,'game-action',{type:'resolve-search',keep:true})).ok);
 await waitFor(p,s=>s?.trial?.result==='won');
});
test('Workshop43 repeat search and disclosure masking',async()=>{
 const m=await match(),g=m.game,h=g.players.get('hero-anna');
 h.position='k2';g.equipmentDeck=[];
 assert.equal(g.searchDeck.filter(c=>c.kind==='map').length,0);
 for(let round=1;round<=2;round++){
   assert.equal(h.position,'k2');
   await act(m,h,{type:'search'},true);
   assert.equal((await emit(m.survivor,'game-action',{type:'search'})).ok,false);
   g.noises=[{roomId:'k2',id:'noise'}];g.flare=round===2;
   await finishTeam(m);const s=await waitFor(m.killer,x=>x.phase==='monster'&&x.round===round);
   assert.deepEqual(s.disclosed43.at(-1),{round,roomId:round===1?'k2':'z5',flare:round===2});
   assert.equal(s.disclosed43.length,round);
   await endMonster(m);
 }
 assert.equal(g.searchDeck.length,9);
});

test('Workshop43 equal defence stops the attack against the whole group',async t=>{
 const m=await match(1,{killer:'maniac'});
 await toMonster(m);
 const game=m.game,hunter=players(game,'monster')[0];
 hunter.position='k1';
 const start=game.killerDeck.length;
 const attack=await emit(m.killer,'game-action',{type:'search'});
 assert.ok(attack.ok,attack.error);
 assert.equal(game.pendingAttack.targetIds.length,3);
 const random=require('node:crypto'),original=random.randomInt;
 const dice=t.mock.method(random,'randomInt',n=>n===3?1:original(n));
 const result=await emit(m.survivor,'game-action',{type:'resolve-attack'});
 dice.mock.restore();
 assert.ok(result.ok,result.error);
 assert.equal(game.lastCombat.total,game.lastCombat.strength);
 assert.ok(game.lastCombat.defended);
 assert.equal(game.pendingAttack,null);
 assert.equal(game.killerDeck.length,start-2);
 assert.equal(game.phase,'escape');
 assert.ok(players(game,'survivor').every(h=>h.hp===2&&h.escapeAvailable));
});

async function nextRound(match) { await skipEquipment(match); await endMonster(match); }

test('Three rounds with two survivor devices, repair, equipment and handoff', async () => {
  const m = await match(2, { team: ['marco', 'anna', 'johnson'] });
  const heroes = players(m.game, 'survivor');
  for (let round = 1; round <= 3; round++) {
    for (const hero of heroes) {
      const socket = await selectHero(m, hero);
      const destination = round === 2 ? 'k1' : 'k3';
      const action = hero.character === 'johnson' && round > 1
        ? { type: 'repair' }
        : { type: 'move', roomId: hero.character === 'johnson' ? 's1' : destination };
      const result = await emit(socket, 'game-action', { ...action, actorId: hero.id });
      assert.equal(result.ok, true, result.error);
      if (!hero.freeDone) assert.equal((await emit(socket, 'game-action', { type: 'finish-free', actorId: hero.id })).ok, true);
    }
    await skipEquipment(m);
    for (const socket of [...m.survivors, m.killer]) await waitFor(socket, state => state.phase === 'monster');
    await endMonster(m);
  }
  assert.equal(m.game.round, 4);
  assert(m.game.radio.progress > 0);
});

test('Automatic handoff, stale clicks and equipment before the killer turn', async () => {
  const m = await match(1, { team: ['marco', 'anna', 'johnson'] });
  const heroes = players(m.game, 'survivor');
  for (const [index, hero] of heroes.entries()) {
    await waitFor(m.survivor, state => state.youId === hero.id);
    const command = { type: 'move', roomId: ['k2', 'k3', 'k2'][index], actorId: hero.id };
    assert.equal((await emit(m.survivor, 'game-action', command)).ok, true);
    assert.equal(hero.freeDone, true);
    if (index < 2) {
      assert.equal((await emit(m.survivor, 'game-action', command)).ok, false);
      assert.equal(heroes[index + 1].acted, false);
    }
  }
  assert.equal(m.game.phase, 'equipment-target');
  await skipEquipment(m);
  assert.equal(m.game.phase, 'monster');
});

test('лобби: в дуэли один игрок управляет ровно тремя независимыми героями', async () => {
  const m = await match();
  assert.equal(m.survivor.latest.controlledIds.length, 3);
  assert.equal(players(m.game, 'survivor').length, 3);
  assert.equal(new Set(m.survivor.latest.controlledIds).size, 3);
  for (const hero of players(m.game, 'survivor')) {
    assert.equal(hero.controllerId, m.survivor.id);
    assert.equal(hero.position, 'k1'); assert.equal(hero.hp, 2); assert.equal(hero.fear, 0);
    assert(hero.id !== m.survivor.id);
  }
  assert.equal(m.survivor.latest.players.length, 4);
});

test('Игроки меняются героями и передают второго героя до старта', async () => {
  const a = client(), b = client(), k = client();
  const { code } = await emit(a, 'create-game', { role: 'survivor' });
  const ticket = await emit(b, 'join-game', { code, role: 'survivor' });
  await emit(k, 'join-game', { code, role: 'monster' });
  for (const p of [a,b,k]) await emit(p, 'toggle-ready');
  const move = { character: 'william', from: b.id, to: a.id };
  assert.equal((await emit(a, 'assign-hero', move)).ok, false);
  assert.equal((await emit(k, 'assign-hero', { ...move, swap: 'anna' })).ok, false);
  assert.equal((await emit(b, 'assign-hero', { ...move, swap: 'anna' })).ok, true);
  assert.equal((await emit(a, 'start-game')).ok, false);
  assert.equal((await emit(a, 'assign-hero', { character: 'marco', from: a.id, to: b.id })).ok, true);
  assert.equal((await emit(b, 'assign-hero', { character: 'marco', from: a.id, to: b.id })).ok, false);
  b.close();
  const restored = client();
  assert.equal((await emit(restored, 'resume-game', ticket)).ok, true);
  const lobby = await waitFor(restored, state => state?.status === 'lobby');
  assert.deepEqual(lobby.lobbyPlayers.find(p => p.id === restored.id).characters, ['anna','marco']);
  for (const p of [a,restored]) await emit(p, 'toggle-ready');
  assert.equal((await emit(a, 'start-game')).ok, true);
  assert.deepEqual((await waitFor(a, s => s?.status === 'playing')).controlledIds, ['hero-william']);
  assert.deepEqual((await waitFor(restored, s => s?.status === 'playing')).controlledIds, ['hero-anna','hero-marco']);
  assert.equal((await emit(a, 'assign-hero', { character: 'anna', from: restored.id, to: a.id })).ok, false);
});

test('Три игрока выбирают по герою, замена в составе сохраняет остальные назначения', async () => {
  const a = client(), b = client(), c = client(), k = client();
  const { code } = await emit(a, 'create-game', { role: 'survivor' });
  for (const p of [b,c,k]) await emit(p, 'join-game', { code, role: p === k ? 'monster' : 'survivor' });
  const swap = { character: 'marco', from: c.id, to: a.id, swap: 'anna' };
  assert.equal((await emit(b, 'assign-hero', swap)).ok, false);
  assert.equal((await emit(a, 'assign-hero', swap)).ok, true);
  for (const character of ['william','sofia']) await emit(b, 'select-character', { character });
  for (const p of [a,b,c,k]) await emit(p, 'toggle-ready');
  assert.equal((await emit(a, 'start-game')).ok, true);
  for (const [p,id] of [[a,'marco'],[b,'sofia'],[c,'anna']])
    assert.deepEqual((await waitFor(p, s => s?.status === 'playing')).controlledIds, ['hero-' + id]);
});

test('Курсор виден только выжившим своей комнаты, скрывает руку и тайное перемещение убийцы', async () => {
  const m = await match(2), other = await match();
  const [a,b] = m.survivors;
  const received = [], leaks = [];
  b.on('game-pointer', p => received.push(p));
  for (const p of [m.killer, other.survivor]) p.on('game-pointer', data => leaks.push(data));
  const point = { kind: 'map', x: .3, y: .4, click: true };
  const send = async (socket, data) => {
    socket.emit('game-pointer', data);
    // Acknowledgement acts as an ordering barrier without changing the game.
    await emit(socket, 'assign-hero', {});
  };
  await send(m.killer, point);
  await send(a, { ...point, x: -1 });
  await send(a, { ...point, playerId: 'spoofed', actor:'hero-fake', preview: 'k2' });
  await waitFor(b, () => received.length);
  assert.deepEqual(received, [{ ...point, playerId: a.id, actor:m.game.users.get(a.id).activeHeroId, route: ['k1','k2'] }]);
  m.game.actingHeroId = m.game.users.get(b.id).activeHeroId;
  await send(a, point);
  m.game.actingHeroId = null;
  await toMonster(m);
  await send(a, point);
  await send(m.killer, { ...point, kind: 'cards', id: 'secret' });
  await send(m.killer, point);
  m.game.killerHidden = true;
  await send(m.killer, point);
  await waitFor(b, () => received.at(-1)?.kind === 'hide');
  assert.deepEqual(received.slice(1), [
    { playerId: m.killer.id, kind: 'cards', x: .5, y: .5, click: true },
    { playerId: m.killer.id, ...point },
    { playerId: m.killer.id, kind: 'hide' }
  ]);
  assert.deepEqual(leaks, []);
});

test('три героя распределяются между двумя игроками команды', async () => {
  const m = await match(2, { team: ['sofia', 'johnson', 'marco'] });
  assert.equal(m.survivors[0].latest.controlledIds.length, 2);
  assert.equal(m.survivors[1].latest.controlledIds.length, 1);
  assert.deepEqual(new Set(players(m.game, 'survivor').map(hero => hero.character)), new Set(['sofia', 'johnson', 'marco']));
});

test('скрытность: убийца не видит позиции, инвентари трёх героев и ремонт', async () => {
  const m = await match();
  assert.equal(m.survivor.latest.killerPosition, 'z5'); assert.equal(m.survivor.latest.killerStrength, 5);
  const projections = m.killer.latest.players.filter(player => player.role === 'survivor');
  assert.equal(projections.length, 3);
  for (const projection of projections) {
    assert.equal(Object.hasOwn(projection, 'position'), false);
    assert.equal(Object.hasOwn(projection, 'inventory'), false);
    assert.equal(Object.hasOwn(projection, 'escapeAvailable'), false);
  }
  assert.equal(m.killer.latest.radio.progress, null);
});

test('произвольный порядок героев и несколько дополнительных действий подряд', async () => {
  const m = await match();
  const [anna, william, marco] = players(m.game, 'survivor');
  await act(m, william, { type: 'move', roomId: 'k3' });
  const sedative = take(m.game, 'sedative'), whiskey = take(m.game, 'whiskey');
  anna.inventory = [sedative, whiskey]; anna.fear = 2;
  await act(m, anna, { type: 'move', roomId: 'k2' });
  const socket = await selectHero(m, anna);
  assert.equal((await emit(socket, 'game-action', { type: 'use-item', itemId: sedative.uid })).ok, true);
  assert.equal((await emit(socket, 'game-action', { type: 'use-item', itemId: whiskey.uid, roomId: 'k1' })).ok, true);
  assert.equal(anna.fear, 0); assert.equal(anna.freeDone, true); assert.equal(m.game.phase, 'survivors');
  await act(m, marco, { type: 'move', roomId: 'k2' });
  await finishTeam(m, false);
  assert.equal(m.game.phase, 'equipment-target');
});

test('получатель экипировки выбран до вскрытия; именно он получает карту и создаёт шум', async () => {
  const m = await match();
  const [anna, , marco] = players(m.game, 'survivor');
  anna.position = 'k2'; marco.position = 'z4';
  const herb = take(m.game, 'herb'), sword = take(m.game, 'sword');
  m.game.equipmentDeck = [herb, sword, ...m.game.equipmentDeck];
  await finishTeam(m);
  assert.equal(m.game.equipmentTargetId, null); assert.equal(m.game.supplyChoices.length, 0);
  assert.equal((await emit(m.survivor, 'game-action', { type: 'choose-equipment-target', targetId: marco.id })).ok, true);
  assert.equal(m.game.supplyChoices.length, 2); assert.equal(m.game.equipmentTargetId, marco.id);
  const waiting = await waitFor(m.killer, state => state?.phase === 'equipment');
  assert.equal(waiting.equipmentTargetId, null);
  assert.deepEqual(waiting.noises, []);
  assert.equal(sword.noise, true);
  assert.equal((await emit(m.survivor, 'game-action', { type: 'choose-supply', choice: 0 })).ok, true);
  assert(marco.inventory.some(card => card.uid === herb.uid));
  assert(!anna.inventory.some(card => card.uid === herb.uid));
  await waitFor(m.killer, state => state?.noises.some(noise => noise.roomId === 'z4'));
  assert.deepEqual(m.killer.latest.noises.map(noise => noise.roomId), ['z4']);
  const team=await waitFor(m.survivor,state=>state?.phase==='monster');
  assert.equal(team.teamNoise[0].reason,'Экипировка');
  assert.equal(team.teamNoise[0].actor,marco.id);
  assert.equal(m.killer.latest.teamNoise,undefined);
  assert.equal(m.killer.latest.noises[0].reason,undefined);
});

test('Пустая колода экипировки пропускает раздачу и до вызова помощи, и после', async () => {
  const first = await match(); first.game.equipmentDeck = [];
  await finishTeam(first);
  assert.equal(first.game.status, 'playing'); assert.equal(first.game.phase, 'monster');
  const second = await match(); second.game.equipmentDeck = []; second.game.radio.complete = true; second.game.radio.countdown = 5;
  await finishTeam(second);
  assert.equal(second.game.status, 'playing'); assert.equal(second.game.phase, 'monster');
});

test('поиск, общий ключ и отдельный лимит инвентаря активного героя', async () => {
  const m = await match(1, { team: ['sofia', 'johnson', 'marco'] });
  const [sofia, johnson] = players(m.game, 'survivor');
  assert.equal((await emit(m.survivor, 'game-action', { type: 'search' })).ok, false);
  sofia.position = 'k2';
  const key = m.game.searchDeck.find(card => card.kind === 'key');
  m.game.searchDeck = [key, ...m.game.searchDeck.filter(card => card.uid !== key.uid)];
  await act(m, sofia, { type: 'search' }, true);
  assert.equal(m.game.keysFound, 1); assert.deepEqual(sofia.inventory.map(card => card.kind), ['camera']);
  assert.equal((await emit(m.survivor, 'game-action', { type: 'finish-free' })).ok, true);
  johnson.inventory = m.game.equipmentDeck.splice(0, 6); johnson.position = 'k2';
  assert.equal(johnson.inventory.length, 6);
  const next = m.game.searchDeck.find(card => card.kind !== 'key');
  m.game.searchDeck = [next, ...m.game.searchDeck.filter(card => card.uid !== next.uid)];
  const socket = await selectHero(m, johnson);
  assert.equal((await emit(socket, 'game-action', { type: 'search' })).ok, true);
  assert.equal((await emit(socket, 'game-action', { type: 'resolve-search', keep: true })).ok, false);
  assert.equal((await emit(socket, 'game-action', { type: 'resolve-search', keep: true, drop: 0 })).ok, true);
  assert.equal(johnson.inventory.length, 6); assert.equal(johnson.inventory.at(-1).uid, next.uid);
});

test('пять шестерёнок и спасение ровно через пять раундов', async () => {
  const m = await match(); const anna = players(m.game, 'survivor')[0]; anna.position = 's1';
  for (let expected = 1; expected <= 5; expected++) {
    anna.position = 's1';
    await act(m, anna, { type: 'repair' });
    assert.equal(m.game.radio.progress, expected);
    await finishTeam(m); await nextRound(m);
  }
  assert.equal(m.game.radio.complete, true); assert.equal(m.game.radio.countdown, 4);
  for (let expected = 3; expected >= 0; expected--) {
    await finishTeam(m); await nextRound(m);
    if (expected > 0) assert.equal(m.game.radio.countdown, expected);
  }
  assert.equal(m.game.status, 'ended'); assert.equal(m.game.winner, 'survivors');
});

test('пять ключей требуют всю команду у главного входа', async () => {
  const m = await match(); m.game.keysFound = 5;
  for (const hero of players(m.game, 'survivor')) hero.position = 'k1';
  await finishTeam(m); await nextRound(m);
  assert.equal(m.game.status, 'ended'); assert.equal(m.game.winner, 'survivors');
});

test('план здания и пять ключей открывают потайной выход всей команде', async () => {
  const m = await match(); m.game.keysFound = 5;
  const heroes = players(m.game, 'survivor'); heroes[0].inventory.push(take(m.game, 'map'));
  for (const hero of heroes) hero.position = 'z5';
  await finishTeam(m); await nextRound(m);
  assert.equal(m.game.status, 'ended'); assert.equal(m.game.winner, 'survivors');
});

test('защитник выбирается командой; предметы без выбора не расходуются', async () => {
  const m = await match(); await toMonster(m);
  const hunter = players(m.game, 'monster')[0], heroes = players(m.game, 'survivor'), target = heroes[2];
  for (const hero of heroes) hero.position = 'k2';
  hunter.position = 'k2'; target.fear = 2;
  target.inventory = [take(m.game, 'revolver'), take(m.game, 'amulet')];
  assert.equal((await emit(m.killer, 'game-action', { type: 'search' })).ok, true);
  assert.equal(m.game.pendingAttack.targetIds.length, 3);
  assert.equal((await emit(m.survivor, 'game-action', { type: 'choose-defender', targetId: target.id })).ok, true);
  assert.equal(m.game.pendingAttack.targetIds[0], target.id);
  const response = await emit(m.survivor, 'game-action', { type: 'resolve-attack' });
  assert.equal(response.ok, true, response.error);
  assert.equal(m.game.lastCombat.itemBonus, 0); assert.equal(target.hp, 1);
  assert(target.inventory.some(card => card.kind === 'revolver'));
  assert(target.inventory.some(card => card.kind === 'amulet'));
  assert.equal(m.game.pendingAttack.targetIds.length, 2);
  await settleHandLimit(m);
});

test('отступление к выходу предшествует проверке победы следующего раунда', async () => {
  const m = await match(2); await toMonster(m);
  const hunter = players(m.game, 'monster')[0];
  const heroes = players(m.game, 'survivor');
  const target = heroes[1];
  hunter.position = target.position = 'k2';
  m.game.keysFound = 5;
  const currentRound = m.game.round;
  assert.equal((await emit(m.killer, 'game-action', { type: 'search' })).ok, true);
  const owner = heroSocket(m, target);
  assert.equal((await emit(owner, 'game-action', { type: 'resolve-attack' })).ok, true);
  await waitFor(owner, state => state?.phase === 'escape' && state?.youId === target.id);
  assert.equal(m.game.round, currentRound); assert.equal(m.game.winner, null);
  assert.equal((await emit(heroSocket(m, heroes[0]), 'game-action', { type: 'skip-escape' })).ok, false);
  assert.equal((await emit(owner, 'game-action', { type: 'escape', roomId: 'k1' })).ok, true);
  assert.equal(m.game.winner, 'survivors');
});

test('револьвер и патроны применяются только по выбору и дают +4', async () => {
  const m = await match(); await toMonster(m);
  const hunter = players(m.game, 'monster')[0], target = players(m.game, 'survivor')[0];
  for (const hero of players(m.game, 'survivor')) hero.position = hero === target ? 'k2' : 'k1';
  hunter.position = 'k2'; target.fear = 2;
  const revolver = take(m.game, 'revolver'), ammo = take(m.game, 'ammo'); target.inventory = [revolver, ammo];
  await emit(m.killer, 'game-action', { type: 'search' });
  assert.equal((await emit(m.survivor, 'game-action', { type: 'resolve-attack', defenseItemId: ammo.uid })).ok, true);
  assert.equal(m.game.lastCombat.itemBonus, 4);
  assert(target.inventory.some(card => card.uid === revolver.uid));
  assert(!target.inventory.some(card => card.uid === ammo.uid));
  await settleHandLimit(m);
});

test('владелец решает сбросить амулет при ранении от рёва, в столкновении амулет запрещён', async () => {
  const m = await match();
  const hunter = players(m.game, 'monster')[0], target = players(m.game, 'survivor')[0];
  const amulet = take(m.game, 'amulet'); target.inventory = [amulet];
  target.position = 'z5'; await toMonster(m);
  await emit(m.killer, 'game-action', { type: 'search' });
  assert.equal((await emit(m.survivor, 'game-action', { type: 'resolve-attack', defenseItemId: amulet.uid })).ok, false);
  assert.equal((await emit(m.survivor, 'game-action', { type: 'resolve-attack' })).ok, true);
  assert(target.inventory.includes(amulet));
  target.hp = 2; target.position = 's4'; await toMonster(m);
  const [roar, first, second] = killerCards(m.game, ['roar', 'pursuit', 'sense']);
  m.game.barricades.set('s4|z5', 'monster');
  assert.equal((await emit(m.killer, 'game-action', { type: 'play-card', cardId: roar.uid, roomId: 's4', paymentIds: [first.uid, second.uid] })).ok, true);
  assert.equal(hunter.position, 's4'); assert.equal(target.hp, 2);
  await waitFor(m.survivor, state => state?.pendingAmulet?.targetId === target.id);
  assert.equal((await emit(m.killer, 'game-action', { type: 'end-turn' })).ok, false);
  assert.equal((await emit(m.survivor, 'game-action', { type: 'resolve-amulet', use: true })).ok, true);
  assert(!target.inventory.some(card => card.kind === 'amulet'));
  await settleHandLimit(m);
});

test('отказ от амулета сохраняет карту и немедленно разрешает смертельное ранение', async () => {
  const m = await match(2);
  const target = players(m.game, 'survivor')[1];
  const amulet = take(m.game, 'amulet');
  target.inventory = [amulet]; target.hp = 1; target.position = 'z5';
  await toMonster(m);
  const [roar, first, second] = killerCards(m.game, ['roar', 'pursuit', 'sense']);
  await emit(m.killer, 'game-action', { type: 'play-card', cardId: roar.uid, roomId: 'z5', paymentIds: [first.uid, second.uid] });
  const owner = heroSocket(m, target);
  await waitFor(owner, state => state?.pendingAmulet?.targetId === target.id);
  assert.equal((await emit(m.survivors[0], 'game-action', { type: 'resolve-amulet', use: false })).ok, false);
  assert.equal((await emit(owner, 'game-action', { type: 'resolve-amulet', use: false })).ok, true);
  assert.equal(target.hp, 0); assert(target.inventory.includes(amulet));
  assert.equal(m.game.winner, 'monster');
});

test('второе ранение выбранного героя завершает игру, остальные могут быть здоровы', async () => {
  const m = await match(); await toMonster(m);
  const hunter = players(m.game, 'monster')[0], target = players(m.game, 'survivor')[0];
  for (const hero of players(m.game, 'survivor')) hero.position = hero === target ? 'k2' : 'k1';
  hunter.position = 'k2'; target.fear = 2;
  await emit(m.killer, 'game-action', { type: 'search' });
  assert.equal((await emit(m.survivor, 'game-action', { type: 'resolve-attack' })).ok, true);
  assert.equal(target.hp, 1); await settleHandLimit(m);
  await toMonster(m); hunter.position = 'k2'; target.position = 'k2'; target.fear = 2;
  await emit(m.killer, 'game-action', { type: 'search' });
  const finalResponse = await emit(m.survivor, 'game-action', { type: 'resolve-attack' });
  assert.equal(finalResponse.ok, true); assert.equal(target.hp, 0);
  assert.equal(m.game.status, 'ended'); assert.equal(m.game.winner, 'monster');
  assert(players(m.game, 'survivor').slice(1).every(hero => hero.hp === 2));
});

test('планирование Призрака после действий скрывает позицию до следующего хода', async () => {
  const m = await match(1, { killer: 'ghost' }); await toMonster(m);
  const hunter = players(m.game, 'monster')[0], [vanish, payment] = killerCards(m.game, ['vanish', 'pursuit']);
  assert.equal((await emit(m.killer, 'game-action', { type: 'play-card', cardId: vanish.uid, paymentIds: [payment.uid], roomId: 'z3' })).ok, false);
  await emit(m.killer, 'game-action', { type: 'move', roomId: 's4' });
  assert.equal((await emit(m.killer, 'game-action', { type: 'play-card', cardId: vanish.uid, paymentIds: [payment.uid], roomId: 'z5' })).ok, false);
  await emit(m.killer, 'game-action', { type: 'move', roomId: 'z5' });
  assert.equal((await emit(m.killer, 'game-action', { type: 'play-card', cardId: vanish.uid, paymentIds: [payment.uid], roomId: 'z2' })).ok, true);
  await settleHandLimit(m);
  await waitFor(m.survivor, state => state?.killerHidden === true && state?.killerPosition === null);
  assert.equal(m.survivor.latest.movement, undefined);
  await waitFor(m.killer, state => state?.movement?.piece === 'killer');
  assert.deepEqual(m.killer.latest.movement.route, ['z5', 'z3', 'z2']);
  assert.equal(m.survivor.latest.players.find(player => player.role === 'monster').position, null);
  assert.equal(m.survivor.latest.lastKnownKillerPosition, 'z5');
  await toMonster(m);
  await waitFor(m.survivor, state => state?.killerHidden === false && state?.killerPosition === 'z2');
});

test('несуществующую баррикаду снять нельзя, существующая блокирует проход', async () => {
  const m = await match(1, { killer: 'maniac' }); const anna = players(m.game, 'survivor')[0];
  assert.equal((await emit(m.survivor, 'game-action', { type: 'unbarricade', roomId: 's1' })).ok, false);
  m.game.maniacBarricades = 1;
  assert.equal((await emit(m.killer, 'game-action', { type: 'level-barricade', fromId: 'k1', roomId: 's1' })).ok, true);
  m.game.barricades.set('s1|s2', 'monster');
  assert.equal((await emit(m.survivor, 'game-action', { type: 'move', roomId: 's1' })).ok, false);
  await act(m, anna, { type: 'unbarricade', roomId: 's1' });
  assert.deepEqual([...m.game.barricades.keys()], ['s1|s2']);
});

test('при пустом запасе игрок сам выбирает переставляемую баррикаду', async () => {
  const m = await match(1, { killer: 'maniac' });
  m.game.barricades = new Map(links.slice(0, 7).map(([a, b]) => [[a, b].sort().join('|'), 'monster']));
  const [from, to] = links[8], oldEdge = [...m.game.barricades.keys()][2]; m.game.maniacBarricades = 1;
  assert.equal((await emit(m.killer, 'game-action', { type: 'level-barricade', fromId: from, roomId: to })).ok, false);
  assert.equal(m.game.barricades.has(oldEdge), true);
  assert.equal((await emit(m.killer, 'game-action', { type: 'level-barricade', fromId: from, roomId: to, relocateEdges: [oldEdge] })).ok, true);
  assert.equal(m.game.barricades.has(oldEdge), false); assert.equal(m.game.barricades.size, 7);
});

test('Уильям шумит на третьем шаге, Джонсон имеет 6 слотов и ставит 3 шестерёнки', async () => {
  const m = await match(1, { team: ['william', 'johnson', 'marco'] });
  const [william, johnson] = players(m.game, 'survivor');
  await selectHero(m, william);
  const beforeMove = m.killer.latest;
  await act(m, william, { type: 'move', roomId: 'z4' });
  await waitFor(m.survivor, state => state?.movement?.piece === william.id);
  assert.deepEqual(m.survivor.latest.movement.route, ['k1', 'k2', 'k5', 'z4']);
  await waitFor(m.killer, state => state !== beforeMove);
  assert.deepEqual(m.killer.latest.noises, []);
  assert.equal(m.killer.latest.movement, undefined);
  assert.equal(william.position, 'z4'); assert.equal(m.game.noises[0].roomId, 'z4');
  assert.equal(m.survivor.latest.teamNoise[0].reason,'Третий шаг');
  assert.equal(m.killer.latest.teamNoise,undefined);
  assert.equal(m.survivor.latest.frame26,m.killer.latest.frame26);
  johnson.position = 's1'; const toolbox = take(m.game, 'toolbox'); johnson.inventory = [toolbox];
  const socket = await selectHero(m, johnson);
  assert.equal(socket.latest.players.find(hero => hero.id === johnson.id).maxSlots, 6);
  assert.equal((await emit(socket, 'game-action', { type: 'use-item', itemId: toolbox.uid })).ok, true);
  await waitFor(socket, state => state?.radio?.progress === 3);
  assert.equal(socket.latest.movement, undefined);
  assert.equal(m.game.radio.progress, 3);
});

test('Чутьё сообщает только имена, Анна ищет тихо, София использует парные тайные проходы', async () => {
  const m = await match(1, { team: ['anna', 'sofia', 'marco'] });
  const [anna, sofia] = players(m.game, 'survivor'); anna.position = 'k2'; sofia.position = 'k3';
  await toMonster(m);
  const [sense] = killerCards(m.game, ['sense']);
  assert.equal((await emit(m.killer, 'game-action', { type: 'play-card', cardId: sense.uid, paymentIds: [], zone: 'red' })).ok, true);
  assert(!m.game.instinct.includes(anna.name)); assert(m.game.instinct.includes(sofia.name));
  assert(!m.game.instinct.includes('Коридор'));
  await endMonster(m);
  anna.position = 'k2';
  const key = m.game.searchDeck.find(card => card.kind === 'key'); key.noise = true;
  m.game.searchDeck = [key, ...m.game.searchDeck.filter(card => card.uid !== key.uid)];
  await act(m, anna, { type: 'search' }, true);
  assert.equal(m.game.noises.length, 0);
  sofia.position = 's1';
  const socket = await selectHero(m, sofia);
  assert.equal((await emit(socket, 'game-action', { type: 'secret-step', roomId: 's5' })).ok, false);
  assert.equal((await emit(socket, 'game-action', { type: 'secret-step', roomId: 'z2' })).ok, true);
  assert.equal(sofia.position, 'z2'); assert.equal(sofia.acted, true);
  sofia.inventory = [take(m.game, 'lantern')];
  assert.equal((await emit(socket, 'game-action', { type: 'secret-step', roomId: 's1' })).ok, true);
  assert.equal(sofia.position, 's1');
});

test('Марко начинает с аптечки и возвращает выбранный ресурс из сброса', async () => {
  const m = await match(1, { team: ['marco', 'anna', 'william'] });
  const marco = players(m.game, 'survivor')[0], adrenaline = take(m.game, 'adrenaline'); m.game.itemDiscard.push(adrenaline);
  assert.equal(marco.inventory[0].kind, 'bandage');
  const socket = await selectHero(m, marco);
  assert.equal((await emit(socket, 'game-action', { type: 'marco-resource', kind: 'adrenaline' })).ok, true);
  assert(marco.inventory.some(card => card.uid === adrenaline.uid)); assert.equal(marco.acted, true);
});

test('стоимость оплачивается выбранными ДРУГИМИ картами, остальные остаются', async () => {
  const m = await match(); await toMonster(m);
  const hunter = players(m.game, 'monster')[0];
  const [roar, pursuit, sense, block] = killerCards(m.game, ['roar', 'pursuit', 'sense', 'block']);
  assert.equal((await emit(m.killer, 'game-action', { type: 'play-card', cardId: roar.uid, paymentIds: [pursuit.uid], roomId: 'z5' })).ok, false);
  assert.equal(hunter.hand.length, 4);
  assert.equal((await emit(m.killer, 'game-action', { type: 'play-card', cardId: roar.uid, paymentIds: [sense.uid, pursuit.uid], roomId: 'z5' })).ok, true);
  assert.deepEqual(hunter.hand.map(card => card.uid), [block.uid]);
  assert(m.game.killerDiscard.some(card => card.uid === roar.uid));
  assert(m.game.killerDiscard.some(card => card.uid === pursuit.uid));
  assert(m.game.killerDiscard.some(card => card.uid === sense.uid));
});

test('скрытая угроза Маньяка: выбор жертвы при раскрытии', async () => {
  const m = await match(1, { killer: 'maniac' }); await toMonster(m);
  await emit(m.killer, 'game-action', { type: 'move', roomId: 's4' }); await emit(m.killer, 'game-action', { type: 'move', roomId: 'z5' });
  const [threat, pursuit] = killerCards(m.game, ['threat', 'pursuit']);
  assert.equal((await emit(m.killer, 'game-action', { type: 'play-card', cardId: threat.uid, paymentIds: [pursuit.uid], roomId: 'z2' })).ok, true);
  await settleHandLimit(m); await toMonster(m);
  assert(m.game.pendingRevealTarget);
  const target = players(m.game, 'survivor')[1];
  assert.equal((await emit(m.killer, 'game-action', { type: 'choose-reveal-target', targetId: target.id })).ok, true);
  assert.equal(target.fear, 1); assert.equal(m.game.pendingRevealTarget, null);
});

test('Мимолётный ужас: игрок сам сбрасывает 2 карты для поиска', async () => {
  const m = await match(1, { killer: 'ghost' }); m.game.killerLevel = 2; await toMonster(m);
  const hunter = players(m.game, 'monster')[0];
  const [fleeting, pursuit, sense, scream] = killerCards(m.game, ['fleeting', 'pursuit', 'sense', 'scream']);
  m.game.barricades.set('s4|z5', 'monster');
  assert.equal((await emit(m.killer, 'game-action', { type: 'play-card', cardId: fleeting.uid, paymentIds: [], roomId: 's4' })).ok, true);
  assert.equal(hunter.position, 's4'); assert.equal(m.game.barricades.has('s4|z5'), false);
  assert.equal(m.game.ghostSearchOffer, true);
  assert.equal((await emit(m.killer, 'game-action', { type: 'ghost-search', discardIds: [pursuit.uid, sense.uid] })).ok, true);
  assert.equal(m.game.ghostSearchOffer, false); assert.deepEqual(hunter.hand.map(card => card.uid), [scream.uid]);
});

test('Фатальный удар скрывает Маньяка и при раскрытии заканчивает партию', async () => {
  const m = await match(1, { killer: 'maniac' });
  const target = players(m.game, 'survivor')[0];
  const amulet = take(m.game, 'amulet');
  target.inventory = [amulet];
  await emit(m.survivor, 'game-action', { type: 'use-item', itemId: amulet.uid });
  await toMonster(m);
  m.game.killerLevel = 3;
  const hunter = players(m.game, 'monster')[0];
  const [first, second] = killerCards(m.game, ['pursuit', 'sense']);
  const fatal = { uid: 'fatal-test', kind: 'fatal', ...require('../public/content').cards.fatal };
  hunter.hand.push(fatal);
  await emit(m.killer, 'game-action', { type: 'move', roomId: 's4' });
  await emit(m.killer, 'game-action', { type: 'move', roomId: 'z5' });
  assert.equal((await emit(m.killer, 'game-action', { type: 'play-card', cardId: fatal.uid, paymentIds: [first.uid, second.uid], roomId: 'z2' })).ok, true);
  assert.equal(hunter.position, 'z2'); assert.equal(m.game.killerHidden, true);
  target.position = 'z1';
  await finishTeam(m);
  await skipEquipment(m);
  assert.equal(target.hp, 0); assert.equal(m.game.winner, 'monster');
});

test('атакующая Слежка даёт +1 к силе', async () => {
  const m = await match(1, { killer: 'maniac' }); await toMonster(m);
  const hunter = players(m.game, 'monster')[0], target = players(m.game, 'survivor')[0];
  for (const hero of players(m.game, 'survivor')) hero.position = hero === target ? 'k2' : 'k1';
  const [stalk] = killerCards(m.game, ['stalk']); hunter.position = 'k2'; target.fear = 2;
  await emit(m.killer, 'game-action', { type: 'search' });
  assert.equal((await emit(m.killer, 'game-action', { type: 'play-card', cardId: stalk.uid, paymentIds: [], mode: 'attack' })).ok, true);
  assert.equal(m.game.attackBonus, 1);
  await emit(m.survivor, 'game-action', { type: 'resolve-attack' });
  assert.equal(m.game.lastCombat.strength, 5); assert.equal(target.hp, 1);
  await settleHandLimit(m);
});

test('добор: сверх лимита сбрасываются вытянутые карты, после карты уровня выбирает игрок', async () => {
  const m = await match(); await toMonster(m);
  const hunter = players(m.game, 'monster')[0];
  hunter.hand.push(...m.game.killerDeck.splice(0, 4 - hunter.hand.length));
  const drawn = m.game.killerDeck.slice(0, 3).map(card => card.uid);
  await endMonster(m);
  assert.equal(hunter.hand.length, 5);
  assert(drawn.slice(1).every(uid => m.game.killerDiscard.some(card => card.uid === uid)));

  await toMonster(m); m.game.killerLevel = 2;
  const recyclePool = [...hunter.hand, ...m.game.killerDeck, ...m.game.killerDiscard];
  // Only the hand size matters here. Keep the deal independent of the shuffled card kinds.
  hunter.hand = recyclePool.slice(0, 4);
  m.game.killerDiscard = recyclePool.slice(4, 9);
  const originalHand = new Set(hunter.hand.map(card => card.uid));
  m.game.killerDeck = [];
  assert.equal(hunter.hand.length, 4);
  assert.equal(m.game.killerLevel, 2); assert.equal(m.game.killerDeck.length, 0); assert.equal(m.game.killerDiscard.length, 5);
  assert.equal((await emit(m.killer, 'game-action', { type: 'end-turn' })).ok, true);
  assert.equal(m.game.pendingHandDiscard, true, JSON.stringify({ level: m.game.killerLevel, phase: m.game.phase, hand: hunter.hand.map(card => card.kind), deck: m.game.killerDeck.length, discard: m.game.killerDiscard.length, drawRemaining: m.game.drawRemaining }));
  await waitFor(m.killer, state => state?.pendingHandDiscard);
  const unlocked = hunter.hand.find(card => card.kind === 'wild'), discard = hunter.hand.find(card => !originalHand.has(card.uid) && card.uid !== unlocked.uid);
  assert(unlocked); assert.equal(hunter.hand.length, 6);
  assert(discard, 'До выбора сброса должны быть на руке и разблокированная, и добранная карты');
  assert.equal((await emit(m.killer, 'game-action', { type: 'choose-hand-discard', cardId: discard.uid })).ok, true);
  await settleHandLimit(m);
  assert(hunter.hand.some(card => card.kind === 'wild')); assert.equal(hunter.hand.length, 5);
});

test('переподключение в лобби возвращает создателю его место и готовность', async () => {
  const first = client();
  const created = await emit(first, 'create-game', { role: 'survivor' });
  await emit(first, 'toggle-ready');
  first.close();
  const restored = client();
  assert.equal((await emit(restored, 'resume-game', created)).ok, true);
  const lobby = await waitFor(restored, state => state?.status === 'lobby');
  assert.equal(lobby.hostId, restored.id);
  assert.equal(lobby.lobbyPlayers.length, 1);
  assert.equal(lobby.lobbyPlayers[0].ready, true);
});

test('после разрыва сохраняются активный герой, карта поиска и право решения', async () => {
  const m = await match();
  const hero = players(m.game, 'survivor')[0];
  hero.position = 'k2';
  await emit(m.survivor, 'game-action', { type: 'search' });
  const before = await waitFor(m.survivor, state => state?.pendingSearch);
  m.survivor.close();
  await waitFor(m.killer, state => state?.lobbyPlayers.some(user => !user.connected));
  const restored = client();
  assert.equal((await emit(restored, 'resume-game', { code: m.code, token: m.token })).ok, true);
  const after = await waitFor(restored, state => state?.pendingSearch);
  assert.equal(after.youId, before.youId);
  assert.deepEqual(after.pendingSearch, before.pendingSearch);
  assert.deepEqual(after.controlledIds, before.controlledIds);
  assert.equal((await emit(restored, 'game-action', { type: 'resolve-search', keep: false })).ok, true);
});

test('Джонсон начинает без предметов, аптечка у Марко, фотоаппарат у Софии', async () => {
  const m = await match(1, { team: ['johnson', 'marco', 'sofia'] });
  const [johnson, marco, sofia] = players(m.game, 'survivor');
  assert.deepEqual(johnson.inventory, []);
  assert.deepEqual(marco.inventory.map(c => c.kind), ['bandage']);
  assert.deepEqual(sofia.inventory.map(c => c.kind), ['camera']);
  assert.equal(m.game.equipmentDeck.filter(c => c.kind === 'toolbox').length, 2);
  assert.equal(m.game.searchDeck.filter(c => c.kind === 'toolbox').length, 2);
  for (const socket of [m.survivor, m.killer]) {
    assert(!('startingToolbox' in socket.latest || 'optionalBarricades' in socket.latest));
  }
  assert.equal(m.killer.latest.players.some(p => 'inventory' in p), false);
  const toolbox = take(m.game, 'toolbox');
  johnson.inventory.push(toolbox);
  assert.equal((await emit(m.survivor, 'game-action', { type: 'use-item', itemId: toolbox.uid })).ok, false);
  assert.equal(johnson.inventory[0].uid, toolbox.uid);
  johnson.position = 's1';
  assert.equal((await emit(m.survivor, 'game-action', { type: 'use-item', itemId: toolbox.uid })).ok, true);
  assert.equal(m.game.radio.progress, 3);
  assert.equal(johnson.inventory.length, 0);
  assert.equal(m.game.itemDiscard.filter(c => c.uid === toolbox.uid).length, 1);
});

test('На распутье: пустая экипировка не завершает партию за живых героев', async () => {
  const m = await match(3, { variants: { difficulty: 0, plans: false, crossroads: true } });
  m.game.equipmentDeck = [];
  await finishTeam(m);
  assert.equal(m.game.status, 'playing');
  assert.equal(m.game.phase, 'monster');
});

test('аптечка Марко лечит раненого рядом, фотоаппарат Софии создаёт шум без основного действия', async () => {
  const m = await match(1, { team: ['marco', 'sofia', 'johnson'] });
  const [marco, sofia, johnson] = players(m.game, 'survivor');
  const kitId = marco.inventory[0].uid, cameraId = sofia.inventory[0].uid;
  const heal = () => emit(m.survivor, 'game-action', { type: 'use-item', itemId: kitId, targetId: johnson.id });
  assert.equal((await heal()).ok, false);
  johnson.hp = 1; johnson.fear = 2; johnson.position = 's1';
  assert.equal((await heal()).ok, false);
  assert.equal(marco.inventory[0].uid, kitId);
  johnson.position = marco.position;
  assert.equal((await heal()).ok, true);
  assert.deepEqual([johnson.hp, johnson.fear, marco.inventory.length, marco.acted], [2, 0, 0, true]);
  const socket = await selectHero(m, sofia);
  assert.equal((await emit(socket, 'game-action', { type: 'use-item', itemId: cameraId })).ok, true);
  assert.equal(sofia.acted, false);
  assert.equal(m.game.noises.some(noise => noise.roomId === sofia.position), true);
  assert.equal(sofia.inventory.length, 0);
  assert.equal((await emit(socket, 'game-action', { type: 'use-item', itemId: cameraId })).ok, false);
});

test('Ход одного героя нельзя перебить с другого устройства; скрытые действия имеют собственную нумерацию', async () => {
  const m = await match(2, { team: ['sofia', 'anna', 'johnson'] });
  const [sofia, anna] = players(m.game, 'survivor');
  const first = heroSocket(m, sofia), second = heroSocket(m, anna);
  assert.equal((await emit(first, 'game-action', { type: 'use-item', itemId: sofia.inventory[0].uid })).ok, true);
  assert.equal((await emit(second, 'game-action', { type: 'move', roomId: 'k3' })).ok, false);
  await act(m, sofia, { type: 'move', roomId: 'k2' });
  await act(m, anna, { type: 'move', roomId: 'k3' });
  const state = await waitFor(first, view => view.log.some(entry => entry.text.includes('Действие 3')));
  assert.deepEqual(state.log.filter(entry => /Действие [123] ·/.test(entry.text)).map(entry => entry.text.match(/Действие (\d+)/)[1]), ['3', '2', '1']);
  assert(!m.killer.latest.log.some(entry => entry.text.includes('Действие 3')));
});

test('Отрицательные условия выхода: недостаточно ключей, раздельные локации, нет плана', async () => {
  for (const [count, positions, map] of [[4, ['k1','k1','k1'], true], [5, ['k1','k1','k2'], true],
    [5, ['z5','z5','z5'], false], [4, ['z5','z5','z5'], true], [5, ['z5','z5','k1'], true]]) {
    const m = await match();
    const heroes = players(m.game, 'survivor');
    heroes.forEach((hero, index) => { hero.position = positions[index]; });
    if (map) heroes[0].inventory.push(take(m.game, 'map'));
    m.game.keysFound = count;
    await toMonster(m); await endMonster(m);
    assert.equal(m.game.status, 'playing');
  }
});

test('Последняя карта экипировки доступна; пустая колода поиска и сброс последней карты сами по себе не заканчивают игру', async () => {
  const m = await match();
  m.game.searchDeck = [];
  players(m.game, 'survivor')[0].position = 'k2';
  assert.equal((await emit(m.survivor, 'game-action', { type: 'search' })).ok, false);
  m.game.equipmentDeck.splice(1);
  await finishTeam(m);
  await skipEquipment(m);
  assert.equal(m.game.status, 'playing');
  assert.equal(m.game.equipmentDeck.length, 0);
  await endMonster(m); await finishTeam(m);
  assert.equal(m.game.status, 'playing');
  assert.equal(m.game.phase, 'monster');
  assert.equal(m.game.equipmentDeck.length, 0);
});

test('Четвёртый уровень Маньяка требует все четыре баррикады до следующего раунда', async () => {
  const { doors } = require('../public/manor');
  const m = await match(1, { killer: 'maniac' });
  await toMonster(m);
  m.game.killerLevel = 3;
  m.game.killerDiscard.push(...m.game.killerDeck.splice(1));
  assert.equal((await emit(m.killer, 'game-action', { type: 'end-turn' })).ok, true);
  for (const [index, [fromId, roomId]] of doors.slice(0, 4).entries()) {
    assert.equal(m.game.maniacBarricades, 4 - index);
    assert.equal((await emit(m.killer, 'game-action', { type: 'skip-level-barricades' })).ok, false);
    assert.equal(m.game.round, 1);
    assert.equal((await emit(m.killer, 'game-action', { type: 'level-barricade', fromId, roomId })).ok, true);
  }
  assert.equal(m.game.barricades.size, 4);
  assert.equal(m.game.round, 2);
  assert.equal(m.game.phase, 'survivors');
  assert.equal(m.game.maniacBarricades, 0);
});

test('Смерть до прибытия помощи завершает игру сразу; запросы после финала отклоняются', async () => {
  const m = await match(); await toMonster(m);
  const hunter = players(m.game, 'monster')[0], target = players(m.game, 'survivor')[0];
  m.game.radio.complete = true; m.game.radio.countdown = 1;
  target.position = hunter.position; target.hp = 1; m.game.killerLevel = 5;
  assert.equal((await emit(m.killer, 'game-action', { type: 'search' })).ok, true);
  assert.equal(m.game.winner, 'monster');
  assert.equal((await emit(m.killer, 'game-action', { type: 'end-turn' })).ok, false);
  assert.equal(m.game.radio.countdown, 1);
});

test('Дверь Оранжерея–Сарай и открытые тропы у Сада', async () => {
  const { neighbors, doors, doorMarks } = require('../public/manor');
  assert(neighbors.z4.includes('z3')); assert(!neighbors.z4.includes('z5'));
  assert.equal(doors.length, 17); assert.equal(Object.keys(doorMarks).length, doors.length);
  for (const edge of ['z1|z2', 'z2|z3', 'z3|z5']) assert(!doorMarks[edge]);
  const m = await match();
  const hero = players(m.game, 'survivor')[0];
  hero.position = 'z4';
  m.game.barricades.set('z3|z4', 'monster');
  assert.equal((await emit(m.survivor, 'game-action', { type: 'move', roomId: 'z3' })).ok, false);
  assert(!hero.acted);
  m.game.barricades.clear();
  await act(m, hero, { type: 'move', roomId: 'z5' });
});

test('В Гостиной убийца блокирует ремонт и не видит шестерёнки', async () => {
  const m = await match();
  const hero = players(m.game, 'survivor')[0];
  hero.position = players(m.game, 'monster')[0].position = 's1';
  m.game.radio.progress = 3;
  await emit(m.survivor, 'game-action', { type: 'select-hero', heroId: hero.id });
  await waitFor(m.killer, s => s.killerPosition === 's1');
  assert.equal(m.killer.latest.radio.progress, null);
  assert.equal((await emit(m.survivor, 'game-action', { type: 'repair' })).ok, false);
  assert.equal(m.game.radio.progress, 3); assert(!hero.acted);
});

test.after(async () => {
  for (const socket of clients) socket.close();
  await new Promise(resolve => server.close(resolve));
});

for (const [killer, deck] of Object.entries(require('../public/content').decks)) {
  for (const [kind] of deck) {
    test(`Карта ${killer}/${kind}: оплата и эффект`, async () => {
      const m = await match(1, { killer });
      await toMonster(m);
      const game = m.game, hunter = players(game, 'monster')[0];
      const [first, second, third] = players(game, 'survivor');
      hunter.position = 'k1';
      first.position = 'k2'; second.position = 'k1'; third.position = 's4';
      first.fear = second.fear = kind === 'soul' ? 2 : 1;
      const card = { ...require('../public/content').cards[kind], kind, uid: 'played' };
      const payment = Array.from({ length: card.cost }, (_, i) => ({ kind: 'pursuit', uid: 'pay-' + i }));
      hunter.hand = [card, ...payment];
      game.killerLevel = card.unlockLevel || 1;
      game.killerActions = ['planning', 'hybrid'].includes(card.type) ? 0 : 2;
      if (['pursuit', 'wild'].includes(kind)) game.barricades.set('k1|k2', 'survivors');
      const action = { type: 'play-card', cardId: card.uid, paymentIds: payment.map(p => p.uid), roomId: 'k2', secondRoomId: 'k1', zone: 'red' };
      if (card.cost) {
        assert.equal((await emit(m.killer, 'game-action', { ...action, paymentIds: [] })).ok, false);
        assert.equal(hunter.hand.length, 1 + card.cost);
      }
      const result = await emit(m.killer, 'game-action', action);
      assert.equal(result.ok, true, result.error);
      switch (kind) {
        case 'pursuit': assert.equal(hunter.position, 'k2'); assert(!game.barricades.has('k1|k2')); break;
        case 'sense': case 'methodical':
          for (const hero of [first, second]) assert.equal(game.instinct.includes(hero.name), hero.character !== 'anna');
          assert(!game.instinct.includes(third.name)); break;
        case 'frenzy': assert.equal(game.killerBonusStrength, 2);
        case 'block': assert.equal(game.barricades.get('k1|k2'), 'monster'); break;
        case 'stop': assert(require('../public/manor').doors.filter(pair => pair.includes('k1')).every(pair => game.barricades.has([...pair].sort().join('|')))); break;
        case 'wild': assert.equal(hunter.position, 'k2'); assert.deepEqual(game.pendingAttack.targetIds, [first.id]); break;
        case 'roar': assert.equal(hunter.position, 'k2'); assert.deepEqual([first.hp, second.hp, third.hp], [1,2,2]); break;
        case 'warning': assert.deepEqual([first.fear, second.fear, third.fear], [2,2,1]); break;
        case 'threat': case 'stalk': case 'vanish': case 'fatal':
          assert(game.killerHidden); assert.equal(hunter.position, 'k2'); assert.equal(game.pendingReveal, kind === 'stalk' ? null : kind); break;
        case 'fearTrail': assert.match(game.instinct, /Галерея/); assert.match(game.instinct, /Холл/); assert(!game.instinct.includes(third.name)); break;
        case 'fleeting': assert.equal(hunter.position, 'k2');
        case 'scream': assert.deepEqual([first.fear, second.fear, third.fear], [2,2,0]); break;
        case 'soul':
          assert.equal(game.phase, 'monster');
          for (const socket of [m.killer, m.survivor]) {
            const view = await waitFor(socket, s => s?.players.find(p => p.id === first.id)?.hp === 1);
            assert.deepEqual(view.players.filter(p => p.role === 'survivor').map(p => p.hp), [1,1,2]);
          }
          break;
        default: assert.fail('Нет проверки эффекта ' + kind);
      }
    });
  }
}

test('Смерть от карты и уход скрытого убийцы сохраняют позиции на финальной карте', async () => {
  for (const leaves of [false, true]) {
    const m = await match(1, { killer: 'ghost' });
    await toMonster(m);
    const hunter = players(m.game, 'monster')[0], team = players(m.game, 'survivor');
    hunter.position = 'z2'; m.game.killerHidden = true;
    team[0].position = 'k5'; team[0].hp = 1; team[0].fear = 2;
    if (leaves) await emit(m.killer, 'leave-game');
    else {
      const cards = killerCards(m.game, ['sense', 'scream']);
      hunter.hand = [...cards, { ...require('../public/content').cards.soul, kind:'soul', uid:'soul' }];
      await emit(m.killer, 'game-action', { type:'play-card', cardId:'soul', paymentIds:cards.map(c => c.uid) });
    }
    for (const socket of leaves ? [m.survivor] : [m.survivor, m.killer]) {
      const end = await waitFor(socket, s => s?.status === 'ended');
      assert.equal(end.killerPosition, 'z2');
      assert.deepEqual(end.players.filter(p => p.role === 'survivor').map(p => p.position), team.map(p => p.position));
      if (!leaves) { assert.match(end.endReason, /Поглощение души/); assert.match(end.endReason, /Библиотека/); }
    }
  }
});

for (const kind of ['herb', 'sedative', 'adrenaline', 'whiskey', 'flare', 'trap', 'axe']) {
  test(`Предмет выжившего: ${kind}`, async () => {
    const m = await match(), hero = players(m.game, 'survivor')[0];
    const card = take(m.game, kind);
    hero.position = 'k1'; hero.inventory = [card]; hero.hp = 1; hero.fear = 2;
    if (['axe', 'whiskey'].includes(kind)) m.game.barricades.set('k1|k2', 'monster');
    const result = await emit(await selectHero(m, hero), 'game-action', { type:'use-item', itemId:card.uid, roomId:'k2' });
    assert.equal(result.ok, true, result.error);
    assert(!hero.inventory.includes(card)); assert(m.game.itemDiscard.includes(card));
    assert.equal(hero.acted, card.action === 'main');
    switch (kind) {
      case 'herb': assert.equal(hero.hp, 2); assert(m.game.noises.some(n => n.roomId === 'k1')); break;
      case 'sedative': assert.equal(hero.fear, 0); break;
      case 'adrenaline': assert.equal(hero.position, 'k2'); break;
      case 'whiskey': assert(m.game.noises.some(n => n.roomId === 'k2')); break;
      case 'flare': assert(m.game.flare); break;
      case 'trap': assert(m.game.traps.has('k1')); break;
      case 'axe': assert(!m.game.barricades.has('k1|k2')); break;
    }
  });
}

for (const [kind, bonus, persistent] of [['fertilizer', 2, false], ['axe', 1, false], ['sword', 3, true], ['shortSword', 1, true]]) {
  test(`Защита предметом: ${kind}`, async () => {
    const m = await match(), hero = players(m.game, 'survivor')[0];
    await toMonster(m);
    const card = take(m.game, kind);
    hero.position = players(m.game, 'monster')[0].position; hero.inventory = [card];
    m.game.traps.add(hero.position);
    await emit(m.killer, 'game-action', { type:'search' });
    const result = await emit(m.survivor, 'game-action', { type:'resolve-attack', defenseItemId:card.uid });
    assert.equal(result.ok, true, result.error);
    assert.equal(m.game.lastCombat.itemBonus, bonus); assert.equal(m.game.lastCombat.trapBonus, 2);
    assert.equal(hero.inventory.includes(card), persistent);
    assert(!m.game.traps.has(hero.position));
  });
}

test('Навыки: закрытый выбор героев, три открытых навыка убийцы и два плана', async () => {
  const m = await match(1, { variants: { difficulty: 4, plans: true, crossroads: false } });
  assert.equal(m.survivor.latest.routes.length, 2);
  assert.deepEqual(m.killer.latest.routes, []);
  assert.equal(m.killer.latest.drafts[0].cards.length, 6);
  for (const draft of m.survivor.latest.drafts) {
    assert.equal(draft.cards.length, 2);
    assert.ok((await emit(m.survivor, 'game-action', { type: 'skill', heroId: draft.id, skill: draft.cards[0].id })).ok);
  }
  for (const card of m.killer.latest.drafts[0].cards.slice(0, 3)) {
    assert.ok((await emit(m.killer, 'game-action', { type: 'skill', skill: card.id })).ok);
  }
  await waitFor(m.survivor, state => state.phase === 'survivors');
  assert.equal(m.survivor.latest.killerSkills.length, 3);
  assert.ok(m.killer.latest.players.every(hero => !hero.skill));
  m.game.radio.complete = true; m.game.radio.countdown = 5;
  m.game.equipmentDeck = [];
  const plan = m.game.routes[0];
  for (const hero of players(m.game, 'survivor')) hero.position = plan.steps[0];
  await finishTeam(m);
  assert.ok((await emit(m.survivor, 'game-action', { type: 'plan', plan: plan.id })).ok);
  assert.equal(m.game.progress, 1);
  assert.equal(m.game.phase, 'monster');
});

test('На распутье: личный ключ, передача жетона, самостоятельный побег', async () => {
  const m = await match(3, { variants: { difficulty: 0, plans: false, crossroads: true } });
  const first = m.game.players.get(m.game.first);
  first.keys = 2;
  const key = m.game.equipmentDeck.splice(m.game.equipmentDeck.findIndex(card => card.kind === 'key'), 1)[0];
  m.game.equipmentDeck.unshift(key);
  await finishTeam(m);
  assert.equal(m.game.equipmentTargetId, first.id);
  assert.ok((await emit(heroSocket(m, first), 'game-action', { type: 'choose-supply', choice: 0 })).ok);
  assert.equal(first.keys, 3);
  assert.notEqual(m.game.first, first.id);
  await endMonster(m);
  assert.ok(first.escaped);
  assert.equal(m.game.status, 'playing');
});

test('На распутье: ремонт даёт карту поиска и личный ключ без второго действия', async () => {
  const m = await match(3, { variants: { difficulty: 0, plans: false, crossroads: true } });
  const hero = players(m.game, 'survivor')[0];
  hero.position = 's1';
  const deck = m.game.searchDeck;
  deck.unshift(deck.pop());
  await act(m, hero, { type: 'repair' });
  assert.equal(hero.pendingSearch.kind, 'key');
  assert.ok((await emit(m.survivor, 'game-action', { type: 'resolve-search', keep: true })).ok);
  assert.equal(hero.keys, 1);
  assert.equal(m.game.keysFound, 0);
  assert.equal(m.game.radio.progress, 1);
});

test('На распутье: после гибели продолжаем, у погибшего можно забрать ключ', async () => {
  const m = await match(3, { variants: { difficulty: 0, plans: false, crossroads: true } });
  const [victim, next] = players(m.game, 'survivor');
  const hunter = players(m.game, 'monster')[0];
  victim.hp = 1;
  victim.keys = 1;
  victim.position = hunter.position;
  m.game.equipmentDeck = [];
  await finishTeam(m);
  m.game.killerLevel = 5;
  assert.ok((await emit(m.killer, 'game-action', { type: 'search' })).ok);
  assert.equal(victim.hp, 0);
  assert.equal(m.game.status, 'playing');
  assert.equal(m.game.pendingAttack, null);
  await endMonster(m);
  next.position = victim.position;
  const response = await emit(heroSocket(m, next), 'game-action', { type: 'loot', targetId: victim.id, itemId: 'key' });
  assert.ok(response.ok, response.error);
  assert.equal(next.keys, 1);
  assert.equal(victim.keys, 0);
});

// Exercise the public lobby and game events across all legal variant settings.
for (const killer of ['ghost', 'butcher', 'maniac']) {
  for (const crossroads of [false, true]) {
    for (const plans of [false, true]) {
      for (let difficulty = 0; difficulty <= 4; difficulty++) {
        test(`Variants: ${killer}, difficulty ${difficulty}, crossroads ${crossroads}, plans ${plans}`, async () => {
          for (const count of crossroads ? [3] : [1, 2, 3]) {
            const m = await match(count, { killer, variants: { difficulty, crossroads, plans } });
            try {
              const team = players(m.game, 'survivor');
              const hunter = players(m.game, 'monster')[0];
              assert.equal(m.survivor.latest.routes.length, plans ? 2 : 0);
              assert.equal(new Set(m.survivor.latest.routes.map(plan => plan.id)).size, plans ? 2 : 0);
              assert.deepEqual(m.killer.latest.routes, []);
              if (difficulty) {
                assert.equal(m.game.phase, 'skills');
                const choices = difficulty - 1;
                assert.equal(hunter.offers.length, choices * 2);
                assert.equal(new Set(team.flatMap(hero => hero.offers)).size, 6);
                assert.equal((await emit(m.killer, 'game-action', { type: 'end-turn' })).ok, false);
                for (const skill of hunter.offers.slice(0, choices)) {
                  const pick = { type: 'skill', heroId: hunter.id, skill };
                  assert.equal((await emit(m.survivor, 'game-action', pick)).ok, false);
                  assert.ok((await emit(m.killer, 'game-action', pick)).ok);
                  assert.equal((await emit(m.killer, 'game-action', pick)).ok, false);
                }
                for (const hero of team) {
                  const owner = heroSocket(m, hero);
                  const other = m.survivors.find(socket => socket !== owner);
                  const pick = { type: 'skill', heroId: hero.id, skill: hero.offers[0] };
                  if (other) assert.equal((await emit(other, 'game-action', pick)).ok, false);
                  assert.deepEqual(owner.latest.killerSkills, []);
                  assert.ok((await emit(owner, 'game-action', pick)).ok);
                  assert.equal((await emit(owner, 'game-action', pick)).ok, false);
                }
                await waitFor(m.killer, state => state.phase === 'survivors');
                await waitFor(m.survivor, state => state.phase === 'survivors');
                assert.equal(m.survivor.latest.killerSkills.length, choices);
                assert.ok(m.killer.latest.players.every(p => !p.skill && !p.maxSlots && !p.inventory && !p.keys));
                assert.equal(hunter.hand.length, hunter.skills.includes('reserve') ? 3 : 2);
                for (const hero of team) {
                  assert.equal(hero.fear, Number(hunter.skills.includes('dread') && hero.skill !== 'calm'));
                }
              }
              assert.equal(m.game.phase, 'survivors');
              for (const hero of team) {
                await act(m, hero, { type: 'move', roomId: 'k3' });
                if (!hero.freeDone) assert.ok((await emit(heroSocket(m, hero), 'game-action', { type: 'finish-free' })).ok);
              }
              if (crossroads) {
                const recipient = m.game.players.get(m.game.first);
                assert.equal(m.game.equipmentTargetId, recipient.id);
                const owner = heroSocket(m, recipient);
                const other = m.survivors.find(socket => socket !== owner);
                const discard = { type: 'choose-supply', choice: -1 };
                assert.equal((await emit(other, 'game-action', discard)).ok, false);
                assert.ok((await emit(owner, 'game-action', discard)).ok);
                assert.equal(m.game.first, team[(team.indexOf(recipient) + 1) % 3].id);
              } else await skipEquipment(m);
              await endMonster(m);
              assert.equal(m.game.round, 2);
            } finally {
              for (const socket of [...m.survivors, m.killer]) socket.close();
            }
          }
        });
      }
    }
  }
}

const individual = { difficulty: 0, crossroads: true, plans: false };

test('Crossroads rejects fewer than four, guest changes and mid-game switches', async () => {
  const host = client(), guest = client();
  const created = await emit(host, 'create-game', { name: 'Host', role: 'survivor' });
  await emit(guest, 'join-game', { code: created.code, role: 'monster', name: 'Guest' });
  assert.equal((await emit(guest, 'set-variants', individual)).ok, false);
  assert.equal((await emit(host, 'set-variants', { ...individual, difficulty: 5 })).ok, false);
  await emit(host, 'toggle-ready');
  assert.ok((await emit(host, 'set-variants', individual)).ok);
  assert.ok([...games.get(created.code).users.values()].every(player => !player.ready));
  for (const socket of [host, guest]) await emit(socket, 'toggle-ready');
  assert.equal((await emit(host, 'start-game')).ok, false);
  const m = await match();
  assert.equal((await emit(m.survivor, 'set-variants', individual)).ok, false);
});

test('Crossroads: choosing a plan, switching, skipping and locking the reward', async () => {
  const m = await match(3, { variants: { ...individual, plans: true } });
  const team = players(m.game, 'survivor');
  const [a, b] = m.game.routes;
  m.game.equipmentDeck = [];
  async function step(plan, expected) {
    const owner = heroSocket(m, m.game.players.get(m.game.first));
    const other = m.survivors.find(socket => socket !== owner);
    for (const [index, route] of m.game.routes.entries()) {
      team[index].position = route.steps[route.id === m.game.route ? m.game.progress : 0];
    }
    await finishTeam(m);
    assert.equal(m.game.phase, 'plans');
    const pick = { type: 'plan', plan };
    assert.equal((await emit(other, 'game-action', pick)).ok, false);
    assert.equal((await emit(m.killer, 'game-action', pick)).ok, false);
    assert.ok((await emit(owner, 'game-action', pick)).ok);
    assert.equal(m.game.progress, expected);
    assert.equal((await emit(owner, 'game-action', pick)).ok, false);
    if (m.game.status === 'playing') await endMonster(m);
  }
  await step(a.id, 1);
  await step('skip', 1);
  assert.equal(m.game.route, a.id);
  for (let i = 1; i <= b.steps.length; i++) await step(b.id, i);
  assert.equal(m.game.reward, b.id);
  await waitFor(m.survivor, state => state.routes.length === 1);
  if (b.id === 'rescue') assert.equal(m.game.winner, 'survivors');
  else {
    await finishTeam(m);
    assert.equal(m.game.phase, 'monster');
  }
});

test('Crossroads: exchange, personal keys, secret exit and spectator restrictions', async () => {
  const m = await match(3, { variants: individual });
  const [first, second, third] = players(m.game, 'survivor');
  first.keys = 1;
  second.keys = 2;
  const give = { type: 'give-key', targetId: second.id };
  second.position = 'k3';
  assert.equal((await emit(m.survivor, 'game-action', give)).ok, false);
  second.position = 'k1';
  assert.ok((await emit(m.survivor, 'game-action', give)).ok);
  assert.equal(first.keys, 0);
  assert.equal(second.keys, 3);
  assert.equal((await emit(m.survivor, 'game-action', give)).ok, false);
  second.position = 'z5';
  first.inventory.push(take(m.game, 'map'));
  m.game.equipmentDeck = [];
  await finishTeam(m);
  await endMonster(m);
  assert.ok(!second.escaped);
  first.position = second.position;
  assert.ok((await emit(m.survivor, 'game-action', { type: 'exchange', targetId: second.id, itemId: first.inventory[0].uid })).ok);
  await finishTeam(m);
  await endMonster(m);
  assert.ok(second.escaped);
  assert.equal((await emit(heroSocket(m, second), 'game-action', { type: 'move', roomId: 's4' })).ok, false);
  await emit(heroSocket(m, second), 'leave-game');
  assert.equal(m.game.status, 'playing');
  assert.ok(third.hp);
});

test('Crossroads: panic cannot leave a dead defender blocking the round', async () => {
  const m = await match(3, { killer: 'ghost', variants: individual });
  const victim = players(m.game, 'survivor')[0];
  const hunter = players(m.game, 'monster')[0];
  victim.hp = 1;
  victim.fear = 2;
  victim.position = hunter.position;
  m.game.killerLevel = 3;
  hunter.hand.push(m.game.killerDeck.shift());
  m.game.equipmentDeck = [];
  await finishTeam(m);
  assert.ok((await emit(m.killer, 'game-action', { type: 'search' })).ok);
  assert.equal(m.game.pendingAttack.targetIds[0], victim.id);
  assert.ok((await emit(m.killer, 'game-action', { type: 'panic-wound', discardIds: hunter.hand.map(card => card.uid) })).ok);
  assert.equal(victim.hp, 0);
  assert.equal(m.game.pendingAttack, null);
  assert.equal(m.game.killerLevel, 4);
  assert.equal(m.game.phase, 'survivors');
});

for (const deaths of [0, 1, 2, 3]) {
  test(`Crossroads: rescue and victory credits with ${deaths} deaths`, async () => {
    const m = await match(3, { killer: 'ghost', variants: individual });
    const team = players(m.game, 'survivor');
    m.game.equipmentDeck = [];
    await finishTeam(m);
    for (const hero of team.slice(0, deaths)) {
      hero.hp = 1;
      hero.fear = 1;
    }
    const hunter = players(m.game, 'monster')[0];
    const payment = killerCards(m.game, ['sense', 'scream']);
    hunter.hand = [...payment, { ...require('../public/content').cards.soul, kind: 'soul', uid: 'soul' }];
    const response = await emit(m.killer, 'game-action', {
      type: 'play-card', cardId: 'soul', paymentIds: payment.map(card => card.uid)
    });
    assert.ok(response.ok, response.error);
    assert.equal(m.game.killerLevel, 1 + deaths);
    if (deaths < 3) {
      assert.equal(m.game.status, 'playing');
      m.game.radio.complete = true;
      m.game.radio.countdown = 1;
      await endMonster(m);
      assert.match(m.game.endReason, /Спасатели/);
    } else assert.match(m.game.endReason, /Непобедимый/);
    assert.equal(m.game.winner, ['survivors','survivors','shared','monster'][deaths]);
    for (const hero of team) assert.equal(m.game.endReason.includes(hero.name), hero.hp > 0);
    assert.equal(m.game.endReason.includes('Призрак'), deaths >= 2);
  });
}

test('Plan victory overrides two deaths and excludes fallen heroes', async () => {
  const m = await match(3, { variants: { ...individual, plans: true } });
  const [a, b, last] = players(m.game, 'survivor');
  m.game.first = a.id;
  a.hp = b.hp = 0;
  m.game.routes = [{ id: 'rescue', steps: ['k1'], name: 'Эвакуация' }];
  m.game.equipmentDeck = [];
  last.acted = true;
  const owner = heroSocket(m, last);
  assert.ok((await emit(owner, 'game-action', { type: 'finish-free' })).ok);
  assert.equal(m.game.phase, 'plans');
  assert.ok((await emit(owner, 'game-action', { type: 'plan', plan: 'rescue' })).ok);
  assert.equal(m.game.winner, 'survivors');
  assert.ok(m.game.endReason.includes(last.name));
  assert.ok(!m.game.endReason.includes(a.name) && !m.game.endReason.includes(b.name));
});

test('Crossroads: token skips eliminated heroes, loot respects capacity, barricade names actor', async () => {
  const m = await match(3, { variants: individual });
  const [a, b, last] = players(m.game, 'survivor');
  m.game.first = a.id;
  a.hp = 0;
  b.escaped = true;
  const owner = heroSocket(m, last);
  const card = take(m.game, 'map');
  a.inventory = [card];
  const loot = { type: 'loot', targetId: a.id, itemId: card.uid };
  last.position = 'k3';
  assert.equal((await emit(owner, 'game-action', loot)).ok, false);
  last.position = 'k1';
  last.inventory = m.game.equipmentDeck.splice(0, 3);
  assert.equal((await emit(owner, 'game-action', loot)).ok, false);
  last.inventory.pop();
  assert.ok((await emit(owner, 'game-action', loot)).ok);
  assert.equal((await emit(owner, 'game-action', loot)).ok, false);
  assert.ok(last.inventory.includes(card));
  m.game.barricades.set('k1|k2', 'monster');
  const removed = await emit(owner, 'game-action', { type: 'unbarricade', roomId: 'k2' });
  assert.ok(removed.ok, removed.error);
  if (!last.freeDone) await emit(owner, 'game-action', { type: 'finish-free' });
  assert.equal(m.game.equipmentTargetId, last.id);
  await waitFor(m.killer, state => state.log.some(entry => entry.text.includes(last.name) && entry.text.includes('баррикаду')));
});

test('Quiet search, extra slots and a silent equipment deal', async () => {
  const m = await match();
  const [, hero] = players(m.game, 'survivor');
  hero.position = 'k2';
  hero.skill = 'silent';
  m.game.searchDeck.unshift(m.game.searchDeck.pop());
  await act(m, hero, { type: 'search' }, true);
  assert.equal(m.game.noises.length, 0);
  hero.skill = 'pack';
  m.game.reward = 'decoy';
  m.game.equipmentDeck.unshift(take(m.game, 'key'));
  await finishTeam(m);
  await skipEquipment(m);
  assert.equal(m.game.noises.length, 0);
  assert.equal(m.survivor.latest.players.find(p => p.id === hero.id).maxSlots, 5);
});

test('Mechanic and signal stack, capped at five, empty search deck does not block repair', async () => {
  const m = await match(3, { variants: individual });
  const [hero] = players(m.game, 'survivor');
  hero.position = 's1';
  hero.skill = 'mechanic';
  m.game.reward = 'signal';
  m.game.searchDeck = [];
  await act(m, hero, { type: 'repair' });
  assert.equal(m.game.radio.progress, 3);
  assert.ok(!hero.pendingSearch);
  await finishTeam(m);
  const owner = heroSocket(m, m.game.players.get(m.game.first));
  await emit(owner, 'game-action', { type: 'choose-supply', choice: -1 });
  await endMonster(m);
  await act(m, hero, { type: 'repair' });
  assert.equal(m.game.radio.progress, 5);
  assert.equal(m.game.radio.countdown, 5);
});

test('Combat modifiers: first use, permanent effects, wound and round thresholds', async () => {
  for (const round of [5, 6]) {
    const m = await match(1, { killer: 'ghost' });
    const [hero] = players(m.game, 'survivor');
    const hunter = players(m.game, 'monster')[0];
    await toMonster(m);
    m.game.round = round;
    hero.position = hunter.position;
    hero.skill = round === 5 ? 'lucky' : 'guard';
    hero.hp = 1;
    m.game.reward = 'shelter';
    hunter.skills = ['force', 'night', 'pursuit', 'ambush'];
    await emit(m.killer, 'game-action', { type: 'search' });
    const response = await emit(m.survivor, 'game-action', { type: 'resolve-attack' });
    assert.ok(response.ok, response.error);
    assert.equal(m.game.lastCombat.strength, round === 5 ? 6 : 7);
    assert.equal(m.game.lastCombat.itemBonus, round === 5 ? 3 : 2);
    assert.equal(hunter.spent, true);
    assert.equal(Boolean(hero.spent), round === 5);
  }
});

test('Reconnect during draft preserves private choices and consumes calm only once', async () => {
  const m = await match(1, { killer: 'ghost', variants: { difficulty: 2, crossroads: false, plans: true } });
  const host = client();
  const oldDraft = m.survivor.latest.drafts;
  assert.ok((await emit(host, 'resume-game', { code: m.code, token: m.token })).ok);
  await waitFor(host, state => state?.phase === 'skills');
  assert.deepEqual(host.latest.drafts, oldDraft);
  const hunter = players(m.game, 'monster')[0];
  const team = players(m.game, 'survivor');
  const skills = ['calm', 'mechanic', 'guard'];
  hunter.offers = ['dread', 'reserve'];
  for (const [index, hero] of team.entries()) {
    hero.offers = [skills[index]];
    assert.ok((await emit(host, 'game-action', { type: 'skill', heroId: hero.id, skill: skills[index] })).ok);
  }
  assert.ok((await emit(m.killer, 'game-action', { type: 'skill', skill: 'dread' })).ok);
  assert.deepEqual(team.map(hero => hero.fear), [0, 1, 1]);
  assert.ok(team[0].spent);
  team[0].position = hunter.position;
  m.game.radio.complete = true; m.game.radio.countdown = 5;
  m.game.equipmentDeck = [];
  for (const hero of team) {
    hero.acted = true;
    assert.ok((await emit(host, 'game-action', { type: 'select-hero', heroId: hero.id })).ok);
    assert.ok((await emit(host, 'game-action', { type: 'finish-free' })).ok);
  }
  assert.ok((await emit(m.killer, 'game-action', { type: 'search' })).ok);
  assert.equal(team[0].fear, 1);
});

test('Hero and killer first-defense bonuses expire together', async () => {
  const m = await match(1, { killer: 'ghost' });
  const [hero] = players(m.game, 'survivor');
  const hunter = players(m.game, 'monster')[0];
  hunter.skills = ['ambush'];
  hero.skill = 'lucky';
  hero.position = hunter.position;
  for (let turn = 0; turn < 2; turn++) {
    await toMonster(m);
    assert.ok((await emit(m.killer, 'game-action', { type: 'search' })).ok);
    assert.ok((await emit(m.survivor, 'game-action', { type: 'resolve-attack' })).ok);
    assert.equal(m.game.lastCombat.strength, turn ? 2 : 4);
    assert.equal(m.game.lastCombat.itemBonus, turn ? 0 : 2);
    if (!turn) assert.ok((await emit(m.survivor, 'game-action', { type: 'skip-escape' })).ok);
  }
});

test('Маршруты и статистика появляются только после окончания партии', async () => {
  const m = await match();
  const [hero] = players(m.game, 'survivor');
  await act(m, hero, { type:'move', roomId:'k2' });
  for (const socket of [m.survivor,m.killer]) {
    const view = await waitFor(socket,s => s?.status === 'playing');
    assert.equal(view.report, undefined);
  }
  await emit(m.killer,'leave-game');
  const end = await waitFor(m.survivor,s => s?.status === 'ended');
  assert.equal(end.report.actors.length,4);
  assert.equal(end.report.actors.find(a => a.id === hero.id).steps,1);
  assert.deepEqual(end.report.routes[0].route,['k1','k2']);
  assert.ok(end.report.seconds >= 0);
  assert.ok(end.report.events.some(e=>e.move && e.step===1));
  assert.equal(end.report.events.find(e=>e.snapshot).snapshot.team.length,3);
  assert.equal(end.report.events.at(-1).text,end.endReason);
});

test('Маршрут и просьба о помощи видны только союзникам',async()=>{
 const m=await match(2),[a,b]=m.survivors,leaks=[];
 m.killer.on('team-signal',v=>leaks.push(v));
 const signal=new Promise(resolve=>b.once('team-signal',resolve));
 const msg={kind:'med34',plan34:true,path:['k2']};
 assert.ok((await emit(a,'team-signal',{...msg,text:'private'})).ok);
 assert.deepEqual(await signal,{...msg,sender:m.game.users.get(a.id).name});
 assert.equal((await emit(m.killer,'team-signal',msg)).ok,false);
 assert.equal(leaks.length,0);
});
test('Планирование не тратит ход, не пересылает произвольный текст и не раскрывается убийце', async () => {
  const m=await match(2), [a,b]=m.survivors;
  const seen=[], leaks=[];
  b.on('team-signal', data=>seen.push(data));
  m.killer.on('team-signal', data=>leaks.push(data));
  const msg={kind:'danger',path:['k1','k2'],text:'private'};
  for (const invalid of [{...msg,path:[]},{...msg,path:['k1','k1']},{...msg,kind:'other'}])
    assert.equal((await emit(a,'team-signal',invalid)).ok,false);
  assert.equal((await emit(m.killer,'team-signal',msg)).ok,false);
  const count=m.game.report.events.length;
  assert.ok((await emit(a,'team-signal',msg)).ok);
  await waitFor(b,()=>seen.length);
  assert.deepEqual(seen,[{kind:'danger',path:['k1','k2'],sender:m.game.users.get(a.id).name}]);
  assert.equal(m.game.report.events.length,count);
  assert.equal((await emit(a,'team-signal',msg)).ok,false);
  const solo = await match(3, { variants:{ difficulty:0, plans:false, crossroads:true } });
  assert.equal((await emit(solo.survivors[0],'team-signal',msg)).ok,false);
  assert.equal(leaks.length,0);
});

test('Просмотр открывает только разрешённую сторону, отзывает ссылку и не даёт действовать', async()=>{
  const m=await match(), spectator=client(), outsider=client();
  let frame,closed=false;
  spectator.on('watch-frame',data=>frame=data);
  spectator.on('watch-closed',()=>closed=true);
  const allow=(side)=>emit(m.survivor,'allow-watch',{side});
  assert.equal((await emit(m.killer,'allow-watch',{side:'public'})).ok,false);
  assert.equal((await emit(outsider,'watch-game',{code:m.code,key:'unknown'})).ok,false);
  assert.equal((await allow('public')).ok,true);
  const key=m.game.watch.key;
  assert.equal((await emit(spectator,'watch-game',{code:m.code,key})).ok,true);
  await waitFor(spectator,()=>frame?.side==='public');
  assert.ok(frame.actors.filter(p=>p.role==='survivor').every(p=>!p.position));
  assert.equal(frame.report,undefined);
  assert.equal(spectator.latest,null);
  assert.equal((await emit(spectator,'game-action',{type:'move',roomId:'k2'})).ok,false);
  assert.equal((await emit(spectator,'create-game')).ok,false);
  assert.equal((await allow('team')).ok,true);
  await waitFor(spectator,()=>closed);
  assert.equal((await emit(outsider,'watch-game',{code:m.code,key})).ok,false);
  m.game.killerHidden=true;
  assert.ok((await emit(spectator,'watch-game',{code:m.code,key:m.game.watch.key})).ok);
  await waitFor(spectator,()=>frame?.side==='team');
  assert.equal(frame.actors.find(p=>p.role==='monster').position,null);
  assert.ok(frame.actors.filter(p=>p.role==='survivor').every(p=>p.position==='k1'));
  assert.ok(frame.actors.every(p=>!p.inventory && !p.hand && !p.session));
  assert.ok((await allow('off')).ok);
});

test('Реванш возвращает участников и настройки, обмен ролями требует согласия', async()=>{
  const m=await match(2);
  const [a,b]=m.survivors;
  await emit(b,'leave-game');
  await waitFor(a,s=>s?.status==='ended');
  assert.equal((await emit(m.killer,'rematch')).ok,false);
  assert.ok((await emit(a,'rematch')).ok);
  await waitFor(a,s=>s?.status==='lobby');
  assert.equal(a.latest.lobbyPlayers.length,2);
  assert.ok(a.latest.lobbyPlayers.every(u=>!u.ready));
  a.once('role-trade',(_,reply)=>reply(false));
  assert.equal((await emit(m.killer,'pass-hunter',{id:a.id})).ok,false);
  a.once('role-trade',(_,reply)=>reply(true));
  assert.equal((await emit(m.killer,'pass-hunter',{id:a.id})).ok,true);
  await waitFor(a,s=>s.lobbyPlayers.find(u=>u.id===a.id).role==='monster');
  await emit(a,'toggle-ready');await emit(m.killer,'toggle-ready');
  assert.ok((await emit(a,'start-game')).ok);
  await waitFor(a,s=>s?.status==='playing');
  assert.equal(a.latest.round,1);
  assert.equal(a.latest.report,undefined);
});

test('Одиночный редактор отклоняет неверные позиции и закрывается после запуска',async()=>{
 const p=client(),other=client();
 const {code}=await emit(p,'create-game',{name:'Тест',role:'survivor'});
 const opt={level:2,count:0,lab:true,hunter:'ghost'};
 assert.equal((await emit(p,'set-bots',opt)).ok,true);
 assert.equal((await emit(other,'join-game',{name:'Друг',role:'survivor',code})).ok,false);
 await emit(p,'toggle-ready');
 assert.equal((await emit(p,'start-game')).ok,true);
 const {editor}=await waitFor(p,s=>s?.editor);
 assert.equal(editor.pieces.length,4);
 assert.equal((await emit(p,'game-action',{type:'move',roomId:'k2'})).ok,false);
 assert.equal((await emit(p,'configure-lab',{...editor,walls:['k1|z5']})).ok,false);
 const hero=editor.pieces.find(x=>x.hp);
 hero.position='z5';hero.hp=1;hero.bag=['map'];
 editor.keys=5;editor.round=8;
 assert.equal((await emit(p,'configure-lab',editor)).ok,true);
 assert.equal((await emit(p,'configure-lab',editor)).ok,false);
 const s=await waitFor(p,s=>s?.round===8);
 assert.equal(s.players.find(x=>x.id===hero.id).inventory[0].kind,'map');
 assert.equal(s.editor,null);
 await emit(p,'leave-game');assert(!games.has(code));
});
test('Боты за выживших выполняют ход без помощи убийцы',async()=>{
 const p=client();
 await emit(p,'create-game',{name:'Тест',role:'monster'});
 assert.equal((await emit(p,'set-bots',{level:3,count:3,hunter:'ghost',fast:true})).ok,true);
 await emit(p,'toggle-ready');
 assert.equal((await emit(p,'start-game')).ok,true);
 const s=await waitFor(p,s=>s?.phase==='monster');
 assert.deepEqual(s.finds,[]);
 assert(s.players.filter(p=>p.role==='survivor').every(h=>!h.position&&!h.inventory));
 await emit(p,'leave-game');
});
test('Просьбы адресованы союзнику, замена отключившегося требует общего согласия',async()=>{
 const {survivors:[a,b],killer,game,code,token}=await match(2);
 const req={kind:'heal',to:b.id,room:'k1'};
 assert.equal((await emit(killer,'team-request',req)).ok,false);
 assert.equal((await emit(a,'team-request',{...req,to:killer.id})).ok,false);
 const result=new Promise(resolve=>a.once('ally-reply',resolve));
 b.once('ally-request',(data,ack)=>ack(data.room==='k1'));
 assert.equal((await emit(a,'team-request',req)).ok,true);
 assert.equal((await result).accepted,true);
 assert.equal((await emit(a,'configure-lab',{})).ok,false);
 const id=a.id;
 a.disconnect();await waitFor(b,s=>s.paused);
 await emit(b,'approve-bot');
 assert(!game.users.get(id).proxy);
 await emit(killer,'approve-bot');
 await waitFor(b,s=>!s.paused);
 assert(game.users.get(id).proxy);
 const back=client();
 assert.equal((await emit(back,'resume-game',{code,token})).ok,true);
 assert(!game.users.get(back.id).proxy);
 await emit(back,'leave-game');
});

test('Board drawings are bounded, owned, private, round-specific and survive refresh',async()=>{
 const {game,survivors,killer}=await match(2),hero=game.players.get('hero-anna');
 const owner=survivors.find(s=>s.id===hero.controllerId),partner=survivors.find(s=>s!==owner);
 const d={hero:hero.id,round:game.round,matchId:game.matchId,kind:'route',path:['k1','k2'],text:'private'};
 for(const s of [killer,partner])assert.equal((await emit(s,'sketch48',d)).ok,false);
 for(const bad of [{path:['x','k2']},{path:Array(16).fill('k1')},{kind:'wall',path:['k1','z5']},{round:0},{kind:'foo'}])
   assert.equal((await emit(owner,'sketch48',{...d,...bad})).ok,false);
 let leaked=false;killer.on('sketch48',()=>leaked=true);
 const update=new Promise(resolve=>partner.once('sketch48',resolve));
 assert.ok((await emit(owner,'sketch48',d)).ok);
 assert.deepEqual((await update).marks[hero.id],[{round:game.round,kind:d.kind,path:d.path}]);
 assert.equal(killer.latest.sketch48,undefined);assert.equal(leaked,false);
 assert.deepEqual(game.sketch48[hero.id][0].path,d.path);
});
test('Three-round strategy is shared only with teammates and strips unexpected fields',async()=>{
 const {survivors,killer,game}=await match(2);
 const hero=game.players.get('hero-anna');
 const a=survivors.find(s=>s.id===hero.controllerId),b=survivors.find(s=>s!==a);
 const plan={matchId:game.matchId,round:game.round,hero:hero.id,steps:Array(3).fill({task:'move',room:'k2',extra:'bad'})};
 for(const s of [b,killer])assert.equal((await emit(s,'plan47',plan)).ok,false);
 for(const d of [{round:0},{steps:[]},{steps:[null,null,null]},{steps:Array(3).fill({task:'invalid',room:'k1'})}])
   assert.equal((await emit(a,'plan47',{...plan,...d})).ok,false);
 let leaked=false;killer.on('plan47',()=>leaked=true);
 const received=new Promise(resolve=>b.once('plan47',resolve));
 assert.ok((await emit(a,'plan47',plan)).ok);
 assert.deepEqual((await received).plans[hero.id],[0,1,2].map(n=>({task:'move',room:'k2',round:game.round+n})));
 assert.equal(killer.latest.plans47,undefined);assert.equal(leaked,false);
});

test('Intents require an owned living hero, current match and legal route, and remain private',async()=>{
 const m=await match(2),{survivors,killer,game}=m;
 const hero=game.players.get('hero-anna');
 const a=survivors.find(s=>s.id===hero.controllerId),b=survivors.find(s=>s!==a);
 const plan={matchId:game.matchId,round:game.round,hero:hero.id,task:'move',path:['k1','k2']};
 for(const s of [b,killer])assert.equal((await emit(s,'intent45',plan)).ok,false);
 for(const d of [{matchId:'old'},{round:0},{path:['k1','z5']},{path:{at:1}},{task:'repair'},{task:'request',path:['k1'],item:'constructor'}])
   assert.equal((await emit(a,'intent45',{...plan,...d})).ok,false);
 let leaked=false;killer.on('intent45',()=>leaked=true);
 const received=new Promise(resolve=>b.once('intent45',resolve));
 assert.ok((await emit(a,'intent45',plan)).ok);
 assert.deepEqual((await received).plans[hero.id].path,plan.path);
 assert.equal(hero.position,'k1');
 await act(m,hero,{type:'move',roomId:'k2',route:plan.path});
 assert.equal(hero.position,'k2');
 assert.equal(game.orders45[hero.id],undefined);
 assert.equal(killer.latest.orders45,undefined);
 assert.equal(leaked,false);
});

test('Private team routes reject killer and invalid edges',async()=>{
  const {survivors:[a,b],killer,game}=await match(2);
  const task={hero:'hero-anna',task:'repair',path:['k1','s1']};
  assert.equal((await emit(killer,'assign-task',task)).ok,false);
  assert.equal((await emit(a,'assign-task',{...task,path:['k1','z5']})).ok,false);
  let leak=false;
  killer.on('task-board',()=>leak=true);
  const received=new Promise(resolve=>b.once('task-board',resolve));
  assert.equal((await emit(a,'assign-task',task)).ok,true);
  assert.deepEqual((await received).tasks[task.hero].path,task.path);
  assert.equal(killer.latest.tasks,undefined);
  assert.equal(leak,false);
  assert.equal(game.tasks[task.hero].task,'repair');
});
test('Next-round plans stay separate, private and validate edges',async()=>{
 const m=await match(2),{survivors:[a,b],killer,game}=m;
 const t={hero:'hero-anna',task:'map',path:['k1','s1'],next:true};
 const packet=new Promise(resolve=>b.once('task-board',resolve));
 assert.ok((await emit(a,'assign-task',t)).ok);
 assert.equal((await packet).nextTasks[t.hero].round,game.round+1);
 assert.equal(game.tasks?.[t.hero],undefined);
 assert.equal((await emit(killer,'assign-task',t)).ok,false);
 assert.equal(killer.latest.nextTasks,undefined);
 assert.equal((await emit(b,'assign-task',{...t,path:['k1','z5']})).ok,false);
 await act(m,game.players.get(t.hero),{type:'move',roomId:'k2'});
 await finishTeam(m);await nextRound(m);
 assert.equal(game.tasks[t.hero].task,'map');
 assert.equal(game.nextTasks,undefined);
 assert.ok(a.latest.digest.some(e=>e.room==='k2'&&e.round===1&&e.sound==='move'));
 assert.ok(!killer.latest.digest.some(e=>e.sound==='move'||e.teamRoom));
 assert.equal(killer.latest.tasks,undefined);
});
for(const [id,type,extra] of [['wall39','use-item',{roomId:'k2'}],['axe39','use-item',{roomId:'k2'}],['pair39','exchange',{targetId:'hero-william'}],['tunnel39','secret-step',{roomId:'z2'}]])test('Guided practice '+id,async()=>{
 const p=client(),created=await emit(p,'create-trial',{id});
 assert.ok(created.ok,created.error);
 const game=games.get(created.code);
 const h=game.players.get('hero-anna');
 const m={game,survivor:p,killer:p,survivors:[p]};
 await waitFor(p,s=>s?.trial?.id===id);
 assert.equal(game.trial.result,undefined);
 const socket=await selectHero(m,h);
 const result=await emit(socket,'game-action',{type,itemId:h.inventory[0].uid,...extra});
 assert.equal(result.ok,true,result.error);
 assert.equal(h.acted,['wall39','tunnel39'].includes(id));
 await waitFor(p,s=>s?.trial?.result==='won');
});
for(const id of ['radio','aid','gate','garden'])test('Tactical trial '+id,async()=>{
  const p=client();
  const created=await emit(p,'create-trial',{id});
  assert.equal(created.ok,true,created.error);
  const state=await waitFor(p,s=>s?.trial?.id===id);
  assert.ok(state.lab&&!state.editor);
  const game=games.get(created.code);
  game.fastBots=true;
  const m={game,survivor:p,killer:p,survivors:[p]};
  if(id==='radio'||id==='aid'){
    const h=game.players.get(id==='aid'?'hero-marco':'hero-anna');
    await act(m,h,{type:'use-item',itemId:h.inventory[0].uid,targetId:'hero-anna'});
  }else{
    const roomId=id==='garden'?'z5':'k1';
    for(const h of players(game,'survivor')){
      await act(m,h,{type:h.position==='s5'?'secret-step':'move',roomId});
      if(!h.freeDone)assert.ok((await emit(p,'game-action',{type:'finish-free'})).ok);
    }
    await skipEquipment(m);
  }
  assert.equal((await waitFor(p,s=>s?.trial?.result)).trial.result,'won');
});

test('Quick pings require an ally, a known location and a live confirmation',async()=>{
 const {survivors:[a,b],killer,game}=await match(2);
 const before=game.survivorActionCount;
 const ping={intent:'help',room:'s3'};
 assert.equal((await emit(killer,'map-ping',ping)).ok,false);
 assert.equal((await emit(a,'map-ping',{...ping,room:'bogus'})).ok,false);
 assert.equal((await emit(a,'map-ping',{...ping,intent:'free text'})).ok,false);
 let leak=false;killer.on('map-ping',()=>leak=true);
 const incoming=new Promise(resolve=>b.once('map-ping',resolve));
 assert.ok((await emit(a,'map-ping',ping)).ok);
 const d=await incoming;
 assert.equal(d.room,'s3');assert.equal(d.own,false);
 assert.equal(d.matchId,game.matchId);assert.equal(d.owner,undefined);
 const answer=new Promise(resolve=>a.once('map-ping',resolve));
 assert.ok((await emit(b,'map-ping',{reply:d.id})).ok);
 assert.deepEqual((await answer).confirmed,['Игрок 2']);
 assert.equal(leak,false);
 assert.equal(game.survivorActionCount,before);
});
test('Inventory requests can be declined by allies only and cannot spoof a card',async()=>{
 const {survivors:[a,b],killer,game}=await match(2);
 const card=game.players.get('hero-marco').inventory[0];
 const d={intent:'request',room:'k1',item:card.uid};
 assert.equal((await emit(a,'map-ping',d)).ok,false);
 assert.equal((await emit(killer,'map-ping',d)).ok,false);
 const signal=new Promise(resolve=>a.once('map-ping',resolve));
 assert.ok((await emit(b,'map-ping',d)).ok);
 const packet=await signal;assert.equal(packet.item,card.name);
 const result=new Promise(resolve=>b.once('map-ping',resolve));
 assert.ok((await emit(a,'map-ping',{reply:packet.id,decline:true})).ok);
 const reply=await result;assert.equal(reply.declined.length,1);assert.deepEqual(reply.confirmed,[]);
});
test('Teammate route preview accepts actual detours and rejects invented links',async()=>{
 const m=await match(2),[a,b]=m.survivors;
 const point=draft=>new Promise(resolve=>{
   b.once('game-pointer',resolve);
   a.emit('game-pointer',{kind:'map',x:.4,y:.3,click:true,preview:'k2',draft});
 });
 const route=['k1','k3','k2'];
 assert.deepEqual((await point(route)).route,route);
 assert.equal((await point(['k1','z4','k2'])).route,undefined);
 m.game.barricades.set('k1|k3','monster');
 assert.equal((await point(route)).route,undefined);
});
test('Trading away half a working revolver is reviewed only after the game',async()=>{
 const m=await match(),h=m.game.players.get('hero-anna');
 h.inventory=[{uid:'i500',kind:'ammo',name:'Патроны'},{uid:'i501',kind:'revolver',name:'Револьвер'}];
 const seat=await selectHero(m,h);
 assert.ok((await emit(seat,'game-action',{type:'exchange',itemId:'i500',targetId:'hero-william'})).ok);
 assert.equal(h.acted,false);
 assert.equal(m.game.players.get('hero-william').inventory.at(-1).uid,'i500');
 assert.ok(m.game.report.events.some(e=>e.review?.kind==='trade'));
 assert.equal(m.killer.latest.report,undefined);
});
test('Postgame route advice uses the board as it was before the move',async()=>{
 const m=await match(1),h=m.game.players.get('hero-anna');
 m.game.keysFound=5;h.position='k2';
 await act(m,h,{type:'move',roomId:'k3'});
 assert.ok(m.game.report.events.some(e=>e.review?.kind==='route'));
 assert.equal(m.killer.latest.report,undefined);
 assert.ok(!JSON.stringify(m.killer.latest).includes('До выхода можно было'));
});
test('Balance samples and achievements exclude interrupted games and private identifiers',()=>{
 const ledger=require('../public/ledger');
 const g={status:'ended',endReason:'Побег в Саду',profile:'private name',matchId:'private-id',winner:'survivors',mine:['hero-anna'],round:8,killerCharacter:'ghost',report:{seconds:70,actors:[{id:'hero-anna',name:'private name',character:'anna',steps:4,guards:3,shots:3,repairs:5,noise:0}],events:[],outcome:{keys:5,team:[{hp:1},{hp:1},{hp:1}],finds:[{kind:'map',kept:false}]}}};
 const row=ledger.sample(g);
 assert.ok(row.plan&&!row.kept);assert.ok(!JSON.stringify(row).includes('private'));
 assert.ok(ledger.badges([g]).filter(([,n,t])=>n>=t).length>=6);
 assert.equal(ledger.sample({...g,lab:true}),undefined);
 assert.equal(ledger.sample({...g,endReason:'Игрок покинул партию'}),undefined);
 assert.equal(ledger.sample({...g,status:'playing'}),undefined);
});

test('Seat transfer is revocable, single use and preserves control',async()=>{
  const {survivor,token,code}=await match(2);
  const controlled=survivor.latest.controlledIds;
  const device=client(), other=client();
  const first=await emit(survivor,'make-transfer');
  assert.ok(first.pin);
  await emit(survivor,'cancel-transfer');
  assert.equal((await emit(client(),'resume-game',{transfer:first.pin})).ok,false);
  const {pin}=await emit(survivor,'make-transfer');
  const moved=await emit(device,'resume-game',{transfer:pin});
  assert.ok(moved.ok&&moved.token&&moved.token!==token);
  assert.deepEqual((await waitFor(device,s=>s?.controlledIds)).controlledIds,controlled);
  assert.equal((await emit(other,'resume-game',{transfer:pin})).ok,false);
  assert.equal((await emit(other,'resume-game',{code,token})).ok,false);
});

for(let chapter=0;chapter<7;chapter++)test('Campaign chapter '+(chapter+1),async()=>{
  const p=client();
  const created=await emit(p,'create-trial',{chapter});
  assert.equal(created.ok,true,created.error);
  const s=await waitFor(p,v=>v?.chapter?.index===chapter);
  assert.ok(s.lab&&!s.editor&&s.chapter.goal&&!s.chapter.result);
  const game=games.get(created.code),h=game.players.get('hero-anna');
  assert.equal(players(game,'monster')[0].character,['maniac','ghost','maniac','ghost','butcher','butcher','maniac'][chapter]);
  game.fastBots=true;
  const m={game,survivor:p,killer:p,survivors:[p]};
  if(chapter===0||chapter===2){
    if(chapter===0){
      h.position='k2';
      game.report.actors.find(a=>a.id===h.id).steps=1;
    }
    await act(m,h,{type:'search'},true);
  }else if(chapter===3){
    game.radio.progress=3;
    await act(m,h,{type:'use-item',itemId:h.inventory[0].uid});
  }else if(chapter===5){
    for(const hero of players(game,'survivor')){
      await act(m,hero,{type:hero.position==='s5'?'secret-step':'move',roomId:'z5'});
      if(!hero.freeDone)assert.ok((await emit(p,'game-action',{type:'finish-free'})).ok);
    }
    await skipEquipment(m);
  }else return;
  assert.equal((await waitFor(p,v=>v?.chapter?.result)).chapter.result,'won');
});

test('Manual hero preference preserves selection but never grants another action',async()=>{
 const m=await match(),p=m.survivor,id=p.latest.youId;
 assert.ok((await emit(p,'game-action',{type:'move',roomId:'k2',stay50:true})).ok);
 await waitFor(p,s=>s.players.find(h=>h.id===id)?.freeDone);
 assert.equal(p.latest.youId,id);
 assert.equal((await emit(p,'game-action',{type:'move',roomId:'k1',stay50:true})).ok,false);
 const next=p.latest.controlledIds.find(key=>key!==id);
 assert.ok((await emit(p,'game-action',{type:'select-hero',heroId:next})).ok);
 await waitFor(p,s=>s.youId===next);
});
test('Building map decision is indexed only in the completed replay',async()=>{
 const m=await match(),p=m.survivor,h=m.game.players.get(p.latest.youId);
 h.pendingSearch={uid:'private-map',kind:'map',name:'Схема здания'};
 const room=h.position;
 assert.ok((await emit(p,'game-action',{type:'resolve-search',keep:false})).ok);
 assert.equal(m.killer.latest.report,undefined);
 await emit(m.killer,'leave-game');
 const s=await waitFor(p,v=>v?.status==='ended');
 const f=s.report.outcome.finds.find(x=>x.kind==='map');
 assert.equal(f.room,room);assert.equal(f.kept,false);assert.equal(f.uid,undefined);
 assert.equal(s.report.events[f.event50].found,'map');
});

test('Deck audit is restricted to the final report and contains no item handles',async()=>{
 const m=await match();
 assert.equal(m.killer.latest.discardCount,null);
 assert.equal(m.survivor.latest.discardCount,0);
 assert.equal(m.killer.latest.report,undefined);
 assert.equal(m.survivor.latest.report,undefined);
 const expected=m.game.searchDeck.map(c=>c.name);
 await emit(m.killer,'leave-game');
 const s=await waitFor(m.survivor,v=>v?.status==='ended');
 assert.deepEqual(s.report.outcome.remaining.search,expected);
 assert.deepEqual(s.report.outcome.remaining.equipment,m.game.equipmentDeck.map(c=>c.name));
 assert.equal(JSON.stringify(s.report.outcome).includes('"uid"'),false);
});

test('An alternative decision restores an unopened choice without changing the original match',async()=>{
 const m=await match(2),p=m.survivor;
 const h=m.game.players.get(p.latest.youId);
 h.position='k2';const card=m.game.searchDeck[0];
 assert.ok((await emit(p,'game-action',{type:'search'})).ok);
 await waitFor(p,s=>s?.pendingSearch);
 assert.ok((await emit(p,'game-action',{type:'resolve-search',keep:false})).ok);
 assert.equal(p.latest.report,undefined);
 await emit(m.killer,'leave-game');
 const end=await waitFor(p,s=>s?.status==='ended');
 const fork=end.report.fork,index=fork.points.findIndex(i=>i.type==='resolve-search');
 assert.ok(index>=0);
 const q=client(),payload={matchId:end.matchId,key:fork.key,index};
 assert.equal((await emit(q,'branch-game',{...payload,key:'invalid'})).ok,false);
 assert.equal((await emit(q,'branch-game',{...payload,index:8000})).ok,false);
 const r=await emit(q,'branch-game',payload);
 assert.ok(r.ok,r.error);assert.notEqual(r.code,m.code);
 const branch=await waitFor(q,s=>s?.pendingSearch);
 assert.ok(branch.lab);assert.equal(branch.pendingSearch.uid,card.uid);
 assert.notEqual(branch.matchId,end.matchId);
 assert.ok((await emit(q,'game-action',{type:'resolve-search',keep:true})).ok);
 assert.equal(m.game.status,'ended');
 assert.equal(m.game.itemDiscard.includes(card),true);
 const host=client(),friend=client();
 assert.ok((await emit(host,'branch-game',{...payload,friends47:true})).ok);
 const paused=await waitFor(host,s=>s?.waiting47);
 assert.ok(paused.paused);
 const botId=paused.lobbyPlayers.find(p=>p.bot&&p.role==='monster').id;
 const invite=await emit(host,'make-transfer',{botId});
 assert.ok(invite.ok);
 assert.ok((await emit(friend,'resume-game',{transfer:invite.pin,name:'Friend'})).ok);
 await waitFor(friend,s=>s?.waiting47);
 const id={matchId:paused.matchId};
 assert.equal((await emit(friend,'release47',id)).ok,false);
 assert.ok((await emit(host,'release47',id)).ok);
 await waitFor(friend,s=>s&&!s.paused&&!s.waiting47);
 await emit(friend,'leave-game');
 await emit(q,'leave-game');
});
test('Custom bot strength and single-use substitution preserve the active hero',async()=>{
 const p=client(),q=client(),other=client();
 const made=await emit(p,'create-game',{name:'Host',role:'survivor'});
 assert.ok((await emit(p,'set-bots',{count:2,hunter:'ghost',level:2,levels:[3,1,2]})).ok);
 await emit(p,'toggle-ready');assert.ok((await emit(p,'start-game')).ok);
 const s=await waitFor(p,v=>v?.status==='playing');
 assert.deepEqual(s.lobbyPlayers.filter(u=>u.bot).map(u=>u.bot),[3,1,2]);
 const seat=s.lobbyPlayers.find(u=>u.bot===1);
 const id=s.players.find(h=>h.controllerId===seat.id).id;
 const {pin}=await emit(p,'make-transfer',{botId:seat.id});
 assert.ok(pin);
 assert.ok((await emit(q,'resume-game',{transfer:pin,name:'Friend'})).ok);
 const state=await waitFor(q,v=>v?.status==='playing');
 assert.deepEqual(state.controlledIds,[id]);
 assert.equal(state.lobbyPlayers.find(u=>u.id===q.id).bot,0);
 assert.equal((await emit(q,'make-transfer',{botId:s.lobbyPlayers.find(u=>u.bot===3).id})).ok,false);
 assert.equal((await emit(other,'resume-game',{transfer:pin})).ok,false);
 assert.equal(games.get(made.code).hostId,p.id);
 await emit(q,'leave-game');
});
