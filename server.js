'use strict';

const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { Server } = require('socket.io');
const { rooms: manorRooms, doors, neighbors, entrance, radio, secret, passageExits } = require('./public/manor');
const { survivors: survivorCatalog, killers: killerCatalog, cards: killerCatalogCards, decks: killerDeckLists } = require('./public/content');

const cliArg = name => {
  const inline = process.argv.find(value => value.startsWith(`${name}=`));
  if (inline) return inline.slice(name.length + 1);
  const index = process.argv.indexOf(name);
  return index >= 0 && process.argv[index + 1] && !process.argv[index + 1].startsWith('--') ? process.argv[index + 1] : undefined;
};
const PORT = Number(cliArg('--port') || process.env.PORT) || 7100;
const HOST = cliArg('--host') || process.env.HOST || '0.0.0.0';
const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: true, credentials: false } });
const vault = process.env.MANOR_SIM || process.env.NODE_TEST_CONTEXT && !process.env.ROOM_DIRECTORY ? null :
  require('./vault').createVault(process.env.ROOM_DIRECTORY || path.join(__dirname,'.room-data',String(PORT)),process.env.GAME_SAVE_KEY);
const games = new Map(vault?.load() || []);
const closed = new Map();
const transfers = new Map();
const branches=require('./branches');
const roomIds = new Set(manorRooms.map(room => room.id));
const edgeId = (a, b) => [a, b].sort().join('|');
const validEdges = new Set(doors.map(([a, b]) => edgeId(a, b)));

app.disable('x-powered-by');
for(const file of ['three.module.js','three.core.js']){
  app.get('/vendor/'+file,(_req,res)=>res.sendFile(path.join(path.dirname(require.resolve('three')),file)));
}
app.get('/vendor/cannon.js',(_req,res)=>res.sendFile(path.join(path.dirname(require.resolve('cannon-es')),'cannon-es.js')));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.get('/health', (_req, res) => res.json({ ok: true, rooms: games.size, rules: 'official-team-web-9' }));

let simDraw39;
const drawInt39 = n => simDraw39 ? Math.floor(simDraw39()*n) : crypto.randomInt(n);
const token = () => crypto.randomBytes(24).toString('hex');
const code = () => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  do {
    const value = Array.from({ length: 4 }, () => alphabet[crypto.randomInt(alphabet.length)]).join('');
    if (!games.has(value)) return value;
  } while (true);
};
const cleanName = value => String(value || '').trim().replace(/[<>]/g, '').slice(0, 18) || 'Безымянный';
const alive = game => [...game.players.values()].filter(p => p.role === 'survivor' && p.hp > 0 && !p.escaped);
function monster(game) {
  const actors = game.status === 'ended' ? game.players : game.users;
  return [...actors.values()].find(player => player.role === 'monster');
}
const survivors = game => [...game.players.values()].filter(p => p.role === 'survivor');
const controllers = game => [...game.users.values()].filter(p => p.role === 'survivor').sort((a, b) => a.joinedAt - b.joinedAt);
function focusHero(game, heroId) {
  const hero = game.players.get(heroId), owner = hero && game.users.get(hero.controllerId);
  if (owner) owner.activeHeroId = heroId;
}
const roomName = id => manorRooms.find(room => room.id === id)?.name || id;
const characterName = player => player.role === 'monster' ? killerCatalog[player.character]?.name : survivorCatalog[player.character]?.name;
const shuffle = cards => {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = drawInt39(i + 1); [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
};

const itemCatalog = {
  key: { name: 'Ключ', kind: 'key', noise: true, text: 'Общий ключ команды. Не занимает слот инвентаря.' },
  toolbox: { name: 'Ящик с инструментами', action: 'main', noise: true, text: 'В гостиной (С1) установите 2 шестерёнки, а Джонсоном — 3. Занимает основное действие и создаёт шум. Передатчик можно чинить один раз за раунд.' },
  bandage: { name: 'Аптечка Марко', action: 'main', text: 'Марко лечит одно ранение у жертвы в своей локации и снимает с неё весь страх.' },
  camera: { name: 'Фотоаппарат Софии', action: 'free', text: 'Дополнительное действие Софии: положите шум в свою локацию и сбросьте фотоаппарат. Можно отвлечь убийцу от союзника, затем уйти основным действием.' },
  herb: { name: 'Лекарственное растение', action: 'main', text: 'Вылечите одно своё ранение и создайте шум в своей локации.' },
  sedative: { name: 'Транквилизатор', action: 'free', text: 'Дополнительное действие: уберите все свои жетоны страха.' },
  adrenaline: { name: 'Адреналин', action: 'free', text: 'Дополнительное действие: переместитесь на одну соседнюю локацию.' },
  barricade: { name: 'Баррикада', action: 'main', text: 'Особое действие: заблокируйте один соседний проход.' },
  trap: { name: 'Капкан', action: 'main', text: 'Особое действие: +2 к защите первой жертвы, атакованной в этой локации.' },
  flare: { name: 'Петарда', action: 'free', text: 'Дополнительное действие: заменяет все шумы раунда одним сигналом в локации убийцы.' },
  whiskey: { name: 'Бутылка виски', action: 'free', text: 'Дополнительное действие: создайте ложный шум в соседней локации.' },
  map: { name: 'План здания', action: 'passive', text: 'Постоянный предмет: с пятью ключами открывает потайной выход в З5.' },
  lantern: { name: 'Фонарь', action: 'passive', text: 'Пройдите через тайный проход особым действием. Для Софии с фонарём это дополнительное действие.' },
  revolver: { name: 'Револьвер', action: 'passive', persistent: true, text: 'Позволяет применять коробку патронов при защите.' },
  ammo: { name: 'Коробка патронов', action: 'defense', defense: 4, text: 'Одноразово: +4 к защите при наличии револьвера.' },
  fertilizer: { name: 'Минеральное удобрение', action: 'defense', defense: 2, text: 'Одноразово: +2 к защите.' },
  axe: { name: 'Топор', action: 'free', defense: 1, text: '+1 к защите ИЛИ дополнительным действием уберите соседнюю баррикаду.' },
  sword: { name: 'Меч', action: 'defense', defense: 3, noise: true, persistent: true, text: 'Постоянно даёт +3 при выборе для защиты. Убийца добирает карту.' },
  shortSword: { name: 'Короткий меч', action: 'defense', defense: 1, persistent: true, text: 'Постоянно даёт +1 при выборе для защиты.' },
  amulet: { name: 'Древний амулет', action: 'passive', noise: true, text: 'При ранении вне столкновения можно сбросить амулет, чтобы предотвратить ранение. Фатальный удар обходит защиту.' }
};
let serial = 0;
const item = kind => ({ uid: `i${++serial}`, kind, ...itemCatalog[kind] });
const killerCard = kind => ({ uid: `k${++serial}`, kind, ...killerCatalogCards[kind] });
const makeSearchDeck = () => {
  const cards = shuffle([
    ...Array.from({ length: 4 }, () => item('key')),
    ...Array.from({ length: 2 }, () => item('toolbox')),
    item('fertilizer'), item('axe'), item('whiskey'), item('herb')
  ]);
  cards.push(item('key'));
  return cards;
};
const makeEquipmentDeck = () => shuffle([
  ...Array.from({ length: 2 }, () => item('key')),
  ...Array.from({ length: 2 }, () => item('toolbox')),
  ...Array.from({ length: 2 }, () => item('revolver')),
  ...Array.from({ length: 3 }, () => item('ammo')),
  ...Array.from({ length: 3 }, () => item('axe')),
  ...Array.from({ length: 3 }, () => item('whiskey')),
  ...Array.from({ length: 3 }, () => item('adrenaline')),
  ...Array.from({ length: 3 }, () => item('sedative')),
  ...Array.from({ length: 3 }, () => item('herb')),
  item('amulet'), item('sword'), item('shortSword'), item('lantern'), item('fertilizer'), item('flare'), item('map'), item('trap')
]);
const makeKillerDeck = character => shuffle(killerDeckLists[character].flatMap(([kind, count]) =>
  Array.from({ length: count }, () => killerCard(kind))).filter(card => !card.unlockLevel));

const survivorSounds = {
  axe: 'axe', barricade:'build', unbarricade:'break', move: 'move', search: 'search', repair: 'repair', toolbox: 'repair', 'secret-step': 'secret-step',
  exchange: 'exchange', loot: 'exchange', 'give-key': 'key', 'marco-resource': 'exchange',
  'clear-fear': 'calm', sedative: 'calm', herb: 'heal', bandage: 'heal', trap: 'trap',
  flare: 'flare', whiskey: 'whiskey', adrenaline: 'adrenaline', camera: 'camera'
};
function addLog(game, text, tone = 'neutral', audience = 'all', sound, actorId, teamRoom) {
  if(game.study35)return;
  if (game.report && game.report.seconds === undefined) {
    const event = { round: game.round, text, step: game.report.routes.length, cue:sound, audience };
    if (sound === 'combat') event.combat = { ...game.lastCombat, room:teamRoom, lastHeart:!!game.lastStand28 };
    game.report.events.push(event);
  }
  // A journal link may expose an allied action or a room already named in public.
  const source=actorId&&game.players.get(actorId);
  const announced=['hunter','hunt','reveal'].includes(sound)&&monster(game);
  const room=audience==='survivors'&&source?.role==='survivor'?source.position:
    announced&&!game.killerHidden&&text.includes(roomName(announced.position))?announced.position:undefined;
  game.log.unshift({ id: token().slice(0, 8), text, tone, round: game.round, audience, sound, actorId,room });
  // Preserve two rounds for reconnects. Project to each audience before transmission.
  if (!game.simulation) {
    const entry=game.log[0];
    const room=source?.role==='survivor'?source.position:entry.room;
    (game.digest??=[]).push({...entry,teamRoom:teamRoom||room});
    if(game.digest.length>128)game.digest.shift();
  }
  game.log = game.log.slice(0, 32);
}
function makePlayer(socket, name, role) {
  return {
    id: socket.id, session: token(), name: cleanName(name), role,
    character: role === 'monster' ? 'butcher' : null, ready: false, connected: true,
    position: null, hp: null, fear: 0, inventory: [], hand: [],
    heroIds: [], activeHeroId: null, joinedAt: Date.now()
  };
}
function makeHero(character, controllerId) {
  return {
    id: `hero-${character}`, controllerId, session: null, name: survivorCatalog[character].name,
    role: 'survivor', character, ready: true, connected: true,
    position: entrance, hp: 2, fear: 0, acted: false, freeDone: false,
    inventory: character === 'marco' ? [item('bandage')] : character === 'sofia' ? [item('camera')] : [], pendingSearch: null, escapeAvailable: false
  };
}
// Keep concealed routes server-side until the game ends.
function startReport(game) {
  const actors = [...game.players.values()].map(p => ({
    id: p.role === 'monster' ? 'killer' : p.id, name: characterName(p), character: p.character,
    start: p.position, steps: 0, finds: 0, noise: 0, guards: 0, gears: 0, barriers: 0, heals:0, shots:0, repairs:0
  }));
  game.report = { started: Date.now(), actors, routes: [], events: [] };
}
function record(game, actor, field, amount = 1) {
  const id = actor.role === 'monster' ? 'killer' : actor.id;
  const row = game.report?.actors.find(a => a.id === id);
  if (row) row[field] = (row[field]||0)+amount;
}
function clearBarrier(game, actor, edge) {
  if (!game.barricades.delete(edge)) return false;
  if(!game.simulation){
    const damage=game.doorDamage??={};
    if(actor?.role==='monster'&&!game.killerHidden&&actor.position)markFloor(game,actor.position,'wood');
    damage[edge]=Math.min(4,(damage[edge]||0)+1);
  }
  if(actor?.role==='monster'&&!game.simulation)(game.breaches??={})[edge]=game.round;
  record(game, actor, 'barriers');
  return true;
}
function makeNoise(game, roomId, actor, reason) {
  if (game.flare) return;
  if (actor) record(game, actor, 'noise');
  // Keep the cause off public noise tokens. Even a repeated sound can give a hero away.
  if(!game.simulation&&actor){
    if(game.report)(game.report.sounds??=[]).push({round:game.round,roomId,actor:actor.id,reason});
    const history=game.teamNoise??=[];
    history.unshift({round:game.round,roomId,actor:actor.id,reason,repeat:game.noises.some(n=>n.roomId===roomId)});
    history.length=Math.min(32,history.length);
  }
  if (!game.noises.some(noise => noise.roomId === roomId)) game.noises.push({ id: token().slice(0, 8), roomId });
}
function addFear(game, player, amount = 1) {
  for (let i = 0; i < amount && player.hp > 0; i++) {
    if (player.skill === 'calm' && !player.spent) { player.spent = true; continue; }
    if (player.fear >= 2) {
      makeNoise(game, player.position, player, 'Паника');
      if (!game.flare) addLog(game, `Паника выдала локацию: ${roomName(player.position)}.`, 'danger');
      if (monster(game).character === 'ghost' && game.killerLevel >= 3 && monster(game).hand.length >= 3) game.panicOffer = player.id;
    } else player.fear += 1;
  }
}
function publicItem(value) { return value ? { ...value } : null; }
const heroSkills = {
  pack: 'Вместительный рюкзак · ещё два места для предметов',
  guard: 'Стойкость · +1 к каждой защите',
  silent: 'Тихий поиск · найденные при обыске карты не шумят',
  mechanic: 'Механик · +1 шестерёнка при ремонте',
  calm: 'Самообладание · первый жетон страха за игру игнорируется',
  lucky: 'Удача · +2 к первой защите за игру'
};
const killerSkills = {
  force: 'Натиск · +1 к силе при каждом столкновении',
  ambush: 'Засада · +2 к силе при первом броске защиты за игру',
  reserve: 'Запас · на старте ещё одна карта руки',
  dread: 'Дурное предчувствие · каждый герой начинает с одним страхом',
  pursuit: 'Погоня · +1 к силе против раненого героя',
  night: 'Сумерки · +1 к силе при столкновениях с шестого раунда'
};
const planDeck = [
  { id: 'shelter', name: 'Укрытие', steps: ['k2','s1'], reward: 'Все герои получают +1 к защите.' },
  { id: 'signal', name: 'Усилитель', steps: ['z4','s4','s1'], reward: 'Следующие ремонты дают ещё одну шестерёнку.' },
  { id: 'rescue', name: 'Эвакуация', steps: ['s4','z4','k2','k1'], reward: 'Немедленная победа уцелевших героев.' },
  { id: 'decoy', name: 'Ложный след', steps: ['s1','k2','z4'], reward: 'При раздаче экипировки шум больше не возникает.' }
];
app.get('/catalog.json',(_req,res)=>res.json({itemCatalog,planDeck,heroSkills,killerSkills}));
function setupVariants(game, killer) {
  const team = survivors(game);
  if (game.crossroads) game.first = team[drawInt39(team.length)].id;
  if (game.plans) game.routes = shuffle([...planDeck]).slice(0, 2);
  if (!game.difficulty) return;
  const pool = shuffle(Object.keys(heroSkills));
  for (const hero of team) hero.offers = pool.splice(0, 2);
  killer.offers = shuffle(Object.keys(killerSkills)).slice(0, 2 * (game.difficulty - 1));
  killer.skills = [];
  game.phase = 'skills';
}
function chooseSkill(game, user, data, callback) {
  const killer = monster(game);
  const actor = user === killer ? killer : game.players.get(data.heroId);
  if (data.type !== 'skill' || !actor || (user !== killer && (actor.role !== 'survivor' || actor.controllerId !== user.id)) ||
      !actor.offers?.includes(data.skill)) return fail(callback, 'Выберите предложенный навык своего персонажа.');
  if (actor === killer) {
    killer.skills.push(data.skill);
    killer.offers = killer.skills.length === game.difficulty - 1 ? [] : killer.offers.filter(id => id !== data.skill);
  } else {
    actor.skill = data.skill;
    actor.offers = [];
  }
  if (!killer.offers.length && survivors(game).every(hero => hero.skill)) {
    if (killer.skills.includes('reserve')) drawKillerCards(game, 1);
    if (killer.skills.includes('dread')) for (const hero of survivors(game)) addFear(game, hero);
    game.phase = 'survivors';
  }
  if (typeof callback === 'function') callback({ ok: true });
  broadcast(game);
}
function firstHero(game) {
  const team = survivors(game);
  const start = team.findIndex(hero => hero.id === game.first);
  const order = start < 0 ? team : team.slice(start).concat(team.slice(0, start));
  return order.find(hero => hero.hp && !hero.escaped);
}
function planReady(game, plan) {
  const step = game.route === plan.id ? game.progress : 0;
  return alive(game).some(hero => hero.position === plan.steps[step]);
}
function variantView(game, user, killer) {
  const hunter = user.role === 'monster';
  const options = { difficulty: game.difficulty, crossroads: game.crossroads, plans: game.plans };
  if (game.status === 'lobby') return options;
  const drafts = hunter ? [killer] : survivors(game).filter(hero => hero.controllerId === user.id);
  const catalog = hunter ? killerSkills : heroSkills;
  return {
    ...options,
    drafts: drafts.filter(actor => actor?.offers?.length).map(actor => ({
      id: actor.id, name: characterName(actor),
      cards: actor.offers.map(id => ({ id, text: catalog[id] }))
    })),
    killerSkills: !hunter && game.phase === 'skills' ? [] : (killer?.skills || []).map(id => killerSkills[id]),
    first: game.crossroads ? firstHero(game)?.id : null,
    planOwner: !hunter && firstHero(game)?.controllerId === user.id,
    reward: hunter ? null : game.reward,
    routes: hunter ? [] : (game.routes || []).filter(plan => !game.reward || plan.id === game.reward).map(plan => ({
      ...plan, locations:[...plan.steps], steps: plan.steps.map(id => roomName(id)),
      progress: plan.id === game.route ? game.progress : 0,
      ready: game.phase === 'plans' && planReady(game, plan)
    }))
  };
}
function finishDeal(game) {
  if (game.routes && !game.reward && game.routes.some(plan => planReady(game, plan))) {
    game.phase = 'plans';
    return;
  }
  passToken(game);
}
function passToken(game) {
  if (game.crossroads) {
    const team = survivors(game);
    game.first = team[(team.indexOf(firstHero(game)) + 1) % team.length].id;
  }
  beginMonsterPhase(game);
}
function choosePlan(game, user, data, callback) {
  if (data.type !== 'plan' || user.id !== firstHero(game).controllerId) return fail(callback, 'Дождитесь выбора плана.');
  if (data.plan !== 'skip') {
    const plan = game.routes.find(route => route.id === data.plan);
    if (!plan || !planReady(game, plan)) return fail(callback, 'Условие этого плана не выполнено.');
    game.progress = game.route === plan.id ? game.progress + 1 : 1;
    game.route = plan.id;
    if (game.progress === plan.steps.length) {
      game.reward = plan.id;
      addLog(game, plan.name + ' — ' + plan.reward, 'good', 'survivors', 'plan');
      if (plan.id === 'rescue') {
        if (game.crossroads) finishCrossroads(game, true);
        else endGame(game, 'survivors', 'Выполнен план «Эвакуация».');
      }
    }
  }
  if (game.status === 'playing') passToken(game);
  if (typeof callback === 'function') callback({ ok: true });
  broadcast(game);
}
function finishCrossroads(game, planWin = false) {
  const team = survivors(game);
  const dead = team.filter(hero => !hero.hp).length;
  const names = team.filter(hero => hero.hp).map(characterName);
  const killerWins = dead >= 2 && !planWin;
  if (killerWins) names.push(characterName(monster(game)));
  const reason = planWin ? 'Выполнен план «Эвакуация».' : dead === 3 ? 'Убийца получает звание «Непобедимый».' :
    game.radio.complete && game.radio.countdown <= 0 ? 'Спасатели прибыли.' : 'Все герои сбежали или погибли.';
  endGame(game, killerWins ? dead === 3 ? 'monster' : 'shared' : 'survivors', reason + ' Победители — ' + names.join(', ') + '.');
}
function gainKey(game, hero) {
  record(game,hero,'keys46');
  if (game.crossroads) hero.keys = (hero.keys || 0) + 1;
  else game.keysFound++;
  addLog(game, game.crossroads ? hero.name + ' получает ключ.' : 'Найден ключ: ' + game.keysFound + '/5.', 'good', game.crossroads ? 'survivors' : 'all', 'key',undefined,hero.position);
}
function maxSlots(player) {
  return (player.character === 'johnson' ? 6 : 3) + (player.skill === 'pack' ? 2 : 0);
}
function strength(game, collision = false) {
  const killer = monster(game);
  let value = killerCatalog[killer.character].strength + game.killerBonusStrength + game.attackBonus;
  if (killer.character === 'butcher' && game.killerLevel >= 2) value += 1;
  if (killer.character === 'maniac' && game.killerLevel >= 4) value += 1;
  if (collision && killer.character === 'maniac' && game.killerLevel >= 2 && game.revealedThisTurn) value += 3;
  if (collision && killer.skills) {
    if (killer.skills.includes('force')) value++;
    if (killer.skills.includes('ambush') && !killer.spent) value += 2;
    if (killer.skills.includes('night') && game.round >= 6) value++;
    if (killer.skills.includes('pursuit') && game.players.get(game.pendingAttack?.targetIds[0])?.hp === 1) value++;
  }
  return Math.min(10, value);
}
function barricadeCount(game, owner) { return [...game.barricades.values()].filter(value => value === owner).length; }

/** Персональная проекция не раскрывает убийце позиции и инвентари жертв. */
// Deliver the accepted path once, with the same visibility as the moving piece.
function markFloor(game,room,kind){
  if(game.simulation||!roomIds.has(room))return;
  const marks=game.floorMarks??={};
  (marks[room]??={})[kind]=game.round;
  const journal=game.roomJournal??={};
  const rows=journal[room]??=[];
  if(rows.at(-1)?.kind===kind&&rows.at(-1).round===game.round)rows.at(-1).count++;
  else rows.push({kind,round:game.round,count:1});
}
function movePiece(game, actor, route) {
  actor.position = route[route.length - 1];
  if (route.length > 1) {
    game.movement = { actor, route };
    if(actor.role==='survivor')for(const id of route.slice(0,-1))markFloor(game,id,'steps');
    record(game, actor, 'steps', route.length - 1);
    if (game.report) game.report.events.push({ round: game.round, step: game.report.routes.length + 1, move: true, text: characterName(actor) });
    game.report?.routes.push({ round: game.round, id: actor.role === 'monster' ? 'killer' : actor.id, route: [...route] });
  }
}
// Keep player references across socket changes. Rebalance only when the lobby changes.
function balanceHeroes(game) {
  const team = controllers(game);
  const owners = game.owners;
  const count = user => [...owners.values()].filter(owner => owner === user).length;
  let changed = false;
  for (const [id, owner] of owners) {
    if (!team.includes(owner) || !game.teamCharacters.includes(id)) {
      owners.delete(id);
      changed = true;
    }
  }
  if (!team.length) return;
  for (const id of game.teamCharacters) {
    if (owners.has(id)) continue;
    owners.set(id, team.reduce((a, b) => count(a) <= count(b) ? a : b));
    changed = true;
  }
  for (const user of team) {
    if (count(user)) continue;
    const donor = team.find(p => count(p) > 1);
    if (!donor) break;
    const id = game.teamCharacters.find((id, i) => i > 0 && owners.get(id) === donor);
    owners.set(id, user);
    changed = true;
  }
  if (changed) for (const user of team) user.ready = false;
}

function captureReplay(game) {
  const report = game.report;
  if (!report || report.captured === report.events.length || !report.events.length) return;
  const snapshot = {
    team: survivors(game).map(p=>({ id:p.id, hp:p.hp, escaped:!!p.escaped,
      bag:p.inventory.map(c=>c.name), fear:p.fear, keys:p.keys })),
    progress:game.radio.progress, level:game.killerLevel, keys:game.keysFound, countdown:game.radio.countdown,
    barriers:[...game.barricades.keys()]
  };
  // Available only in a completed replay. A lost opening requires an actual earlier
  // position satisfying all exit requirements, not a speculative shortest path.
  const team=alive(game);
  const atGate=p=>p.position===entrance||p.position===secret&&p.inventory.some(c=>c.kind==='map');
  const ready=game.crossroads?team.filter(p=>p.keys>=3&&atGate(p)):
    game.keysFound>=5&&team.length&&team.every(p=>p.position===team[0].position)&&team.some(atGate)?team:[];
  snapshot.readyExit=ready.map(p=>p.id);
  snapshot.hidden=!!game.killerHidden;
  snapshot.noises=game.phase==='monster'?game.noises.map(n=>n.roomId):[];
  snapshot.hunter=monster(game)?.position;
  const key = JSON.stringify(snapshot);
  if (key !== report.lastFrame) report.events.at(-1).snapshot = snapshot;
  report.lastFrame = key;
  report.captured = report.events.length;
}
function broadcast(game) {
  evaluateTrial(game);evaluateChapter(game);
  if(game.simulation){delete game.movement;return;}
  scheduleBot(game);
  if (game.report && game.status==='playing') {
    if (paused(game)) game.report.pausedAt ??= Date.now();
    else if (game.report.pausedAt) {
      game.report.started+=Date.now()-game.report.pausedAt;delete game.report.pausedAt;
    }
  }
  if(game.movement?.actor.role==='monster'&&game.report?.routes.length&&game.killerHidden)
    game.report.routes.at(-1).hidden=true;
  captureReplay(game);
  if (game.status === 'lobby') {balanceHeroes(game); for(const seat of game.users.values())if(seat.bot)seat.ready=true;}
  const movement = game.movement;
  if(game.status==='playing')game.frame26=(game.frame26||0)+1;
  delete game.movement;
  const checkpoint = game.status==='playing' && vault ? vault.put(game) : undefined;
  if (game.status==='ended') {
    vault?.clear(game.code);
    closed.set(game.code,Date.now());
  }
  if (game.watch) io.to('watch:'+game.watch.key).emit('watch-frame',spectatorView(game));
  for (const player of game.users.values()) {
    if (!player.connected) continue;
    if(player.bot)continue;
    const view=project(game,player,movement);
    if(game.status==='playing')view.frame26=game.frame26;
    if (checkpoint) io.to(player.id).emit('checkpoint',{code:game.code,data:checkpoint});
    io.to(player.id).emit('state', view);
  }
}
function fail(callback, message) { if (typeof callback === 'function') callback({ ok: false, error: message }); }
function canPoint(game, user) {
  if (game.status !== 'playing' || (!user.connected && !user.proxy)) return false;
  const owns = id => game.players.get(id)?.controllerId === user.id;
  if (game.pendingAmulet) return owns(game.pendingAmulet.targetId);
  if (game.maniacBarricades || game.pendingHandDiscard) return user.role === 'monster';
  if (game.pendingAttack) return owns(game.pendingAttack.targetIds[0]);
  if (game.phase === 'skills') return user.role === 'monster' ? !!user.offers?.length :
    user.heroIds.some(id => game.players.get(id)?.offers?.length);
  if (game.phase === 'monster') return user.role === 'monster';
  if (user.role !== 'survivor') return false;
  if (game.phase === 'equipment') return owns(game.equipmentTargetId);
  if (game.phase === 'plans') return firstHero(game)?.controllerId === user.id;
  if (game.phase === 'survivors' && game.actingHeroId) return owns(game.actingHeroId);
  return alive(game).some(hero => owns(hero.id) && (game.phase === 'equipment-target' ||
    (game.phase === 'escape' && hero.escapeAvailable) || (game.phase === 'survivors' && !hero.freeDone)));
}

const pointerKinds = new Set(['map','room','hero','action','item','cards','panel','team','history','hide']);
function sharePointer(socket, data) {
  const { game, player } = locate(socket);
  if (!game || !pointerKinds.has(data?.kind) || !canPoint(game, player)) return;
  const now = Date.now();
  const click = data.click === true;
  if (now < socket.data.nextPointer && !click && data.kind !== 'hide') return;
  if (now >= (socket.data.pointerReset || 0)) {
    socket.data.pointerReset = now + 1000;
    socket.data.pointerCount = 0;
  }
  if (++socket.data.pointerCount > 32) return;
  socket.data.nextPointer = now + 38;
  let { kind, id, x, y } = data;
  if (kind !== 'hide' && ![x,y].every(n => Number.isFinite(n) && n >= 0 && n <= 1)) return;
  if (kind === 'room' && !roomIds.has(id)) return;
  if (kind === 'hero' && game.players.get(id)?.role !== 'survivor') return;
  if (kind === 'item' && (typeof id !== 'string' || !/^i[0-9]{1,14}$/.test(id))) return;
  if (kind === 'action' && (typeof id !== 'string' || !/^[a-z0-9:_-]{1,80}$/i.test(id))) return;
  const hunter = player.role === 'monster';
  if (hunter && game.killerHidden) kind = 'hide';
  // Never send a hand slot, payment choice or private draft ID to spectators.
  const publicButton = kind === 'action' && ['move','search','end-turn'].includes(id);
  if (kind !== 'hide' && (game.phase === 'skills' || (hunter && !publicButton && !['map','room','history'].includes(kind)))) {
    kind = kind === 'panel' || kind === 'action' ? 'panel' : 'cards';
    x = y = 0.5;
  }
  const pointer = { playerId: player.id, kind };
  if(!hunter&&!game.crossroads&&kind!=='hide'&&game.phase!=='skills'&&player.activeHeroId)pointer.actor=player.activeHeroId;
  if (!hunter && !game.crossroads && kind==='item' && game.players.get(data.receiver)?.role==='survivor') pointer.receiver=data.receiver;
  if (kind !== 'hide') {
    Object.assign(pointer, { x, y, click });
    if (['hero','room','item','action'].includes(kind)) pointer.id = String(id).slice(0,80);
  }
  if (!hunter && !game.crossroads && ['map','room'].includes(kind) && roomIds.has(data.preview) && game.phase === 'survivors') {
    const hero = game.players.get(player.activeHeroId);
    if (hero && !hero.acted){
      const max=hero.character==='william'?3:2;
      if(allowedPath(game,hero,data.draft,data.preview,max))pointer.route=data.draft;
      else if(!data.draft)pointer.route=pathBetween(game,hero.position,data.preview,max);
    }
  }
  for (const user of game.users.values()) {
    if (user !== player && user.connected && user.role === 'survivor')
      (click || kind === 'hide' ? io.to(user.id) : io.to(user.id).volatile).emit('game-pointer', pointer);
  }
}

function locate(socket) {
  const game = games.get(socket.data.gameCode);
  const player = game?.users.get(socket.id);
  return { game: player && game, player };
}

// Keep a dropped player's seat and pending decisions through a network interruption.
// Inactive rooms and abandoned lobby seats eventually release their room codes.
const expiry = setInterval(() => {
  const cutoff = Date.now() - 7 * 86400000;
  for(const [pin,d] of transfers)if(d.until<=Date.now()||d.room.status!=='playing')transfers.delete(pin);
  for (const [id,at] of closed) if (at < cutoff) closed.delete(id);
  for (const game of games.values()) {
    const expired = user => !user.connected && user.disconnectedAt <= cutoff;
    if ([...game.users.values()].filter(p=>!p.bot).every(expired)) {
      closeAudience(game); vault?.clear(game.code); games.delete(game.code);
    } else if (game.status === 'lobby') {
      const absent = [...game.users.values()].filter(expired);
      if (!absent.length) continue;
      for (const user of absent) game.users.delete(user.id);
      if (!game.users.has(game.hostId)) game.hostId = [...game.users.values()].find(p=>!p.bot)?.id;
      broadcast(game);
    }
  }
}, 60_000);
expiry.unref();
server.once('close', () => clearInterval(expiry));
function endGame(game, winner, reason) {
  if (game.report) game.report.events.push({ round: game.round, step: game.report.routes.length, audience:'all', text: reason });
  if (game.report) game.report.seconds = Math.floor((Date.now() - game.report.started) / 1000);
  game.status = 'ended'; game.phase = 'ended'; game.winner = winner; game.endReason = reason;
  game.pendingAmulet = null;
  game.pendingAttack = null; game.pendingRevealTarget = null;
  addLog(game, reason, winner === 'survivors' ? 'good' : 'danger');
}
function allowedPath(game,hero,route,to,limit){
  return Array.isArray(route)&&route.length>0&&route.length<=limit+1&&route[0]===hero.position&&
    route.at(-1)===to&&new Set(route).size===route.length&&
    route.every((id,i)=>roomIds.has(id)&&(!i||neighbors[route[i-1]].includes(id)&&!game.barricades.has(edgeId(route[i-1],id))));
}
function pathBetween(game, start, destination, limit, ignoreBarricades = false) {
  if (!roomIds.has(destination)) return null;
  const queue = [[start]]; const seen = new Set([start]);
  while (queue.length) {
    const route = queue.shift(); const last = route[route.length - 1];
    if (last === destination) return route;
    if (route.length > limit) continue;
    for (const next of neighbors[last] || []) {
      if (seen.has(next) || (!ignoreBarricades && game.barricades.has(edgeId(last, next)))) continue;
      seen.add(next); queue.push([...route, next]);
    }
  }
  return null;
}
function radius(game, start, distance) {
  return manorRooms.filter(room => pathBetween(game, start, room.id, distance, true)).map(room => room.id);
}
function removeItem(player, uid) {
  const index = player.inventory.findIndex(card => card.uid === uid);
  if (index < 0) return null;
  return player.inventory.splice(index, 1)[0];
}
function receiveItem(game, player, card, drop) {
  if (player.inventory.length >= maxSlots(player)) {
    const removed = Number.isInteger(drop) && drop >= 0 ? player.inventory.splice(drop, 1)[0] : null;
    if (!removed) return { ok: false, error: 'Инвентарь полон. Выберите карту, которую заменить.' };
    game.itemDiscard.push(removed);
  }
  player.inventory.push(card);
  return { ok: true };
}
function placeBarricade(game, from, to, owner, relocateEdges = []) {
  if (!validEdges.has(edgeId(from, to))) return { ok: false, error: 'Баррикада ставится только на проход между соседними локациями.' };
  const edge = edgeId(from, to);
  if (game.barricades.has(edge)) return { ok: false, error: 'Этот проход уже забаррикадирован.' };
  if (barricadeCount(game, owner) >= 7) {
    const old = relocateEdges.shift();
    if (!old || old === edge || game.barricades.get(old) !== owner) return { ok: false, error: 'Запас пуст: выберите свою существующую баррикаду, которую нужно переставить.' };
    game.barricades.delete(old);
    const [a, b] = old.split('|');
    addLog(game, `Жетон переставлен с прохода ${roomName(a)} — ${roomName(b)}.`);
  }
  game.barricades.set(edge, owner);
  addLog(game, `Проход забаррикадирован: ${roomName(from)} — ${roomName(to)}.`, owner === 'monster' ? 'danger' : 'neutral');
  return { ok: true };
}
function wound(game, target, amount = 1, source = 'attack', cause = 'Атака', allowAmulet = true) {
  if (target.hp <= 0 || game.status !== 'playing') return;
  const amulet = target.inventory.find(card => card.kind === 'amulet');
  if (allowAmulet && amulet && (source === 'card' || (source === 'panic' && !game.pendingAttack))) {
    game.pendingAmulet = { targetId: target.id, itemId: amulet.uid, amount, source, cause };
    focusHero(game, target.id);
    return;
  }
  if(game.report){
    const actor=game.report.actors.find(a=>a.id===target.id);
    const hunter=game.report.actors.find(a=>a.id==='killer');
    const damage=Math.min(target.hp,amount);
    if(actor)actor.damageTaken=(actor.damageTaken||0)+damage;
    if(hunter&&source!=='panic')hunter.damageDealt=(hunter.damageDealt||0)+damage;
  }
  if(game.study44)game.firstWound44??=game.round;
  target.hp = Math.max(0, target.hp - amount);
  markFloor(game,target.position,'blood');
  addLog(game, `${target.name} получил ранение${amount > 1 ? ` ×${amount}` : ''}.`, 'danger', 'all', 'wound',undefined,target.position);
  if (!target.hp && game.crossroads) {
    addLog(game, target.name + ' погибает. Предметы остались в комнате.', 'danger', 'all', 'death');
    if (game.panicOffer === target.id) game.panicOffer = null;
    levelUp(game);
    if (!alive(game).length) return finishCrossroads(game);
    return;
  }
  if (target.hp <= 0) endGame(game, 'monster', `${characterName(monster(game))} побеждает. ${cause}. Смертельное ранение: ${characterName(target)}. Локация: ${roomName(target.position)}.`);
}

function checkSurvivorVictory(game) {
  const living = alive(game);
  if (game.radio.complete) {
    game.radio.countdown -= 1;
    if (game.radio.countdown <= 0) {
      if (game.crossroads) return finishCrossroads(game);
      endGame(game, 'survivors', `Пять раундов пройдено. Служба спасения прибыла по вызову с передатчика в Гостиной (С1). ${game.rescueCall || ''}`.trim());
      return true;
    }
    addLog(game, `Спасатели прибудут через ${game.radio.countdown} раунд(а).`, 'good');
  }
  if (game.crossroads) {
    for (const hero of living) {
      if (hero.keys >= 3 && (hero.position === entrance || (hero.position === secret && hero.inventory.some(card => card.kind === 'map')))) {
        hero.escaped = true;
        addLog(game, hero.name + ' сбежал с тремя ключами.', 'good', 'all', 'escape');
      }
    }
    if (!alive(game).length) finishCrossroads(game);
    return;
  }
  if (game.keysFound >= 5 && living.length && living.every(p => p.position === entrance)) {
    endGame(game, 'survivors', 'Пять ключей повернулись в замке. Вся команда выбежала через главный вход в Холле (К1).');
    return true;
  }
  const hasMap = living.some(p => p.inventory.some(card => card.kind === 'map'));
  if (game.keysFound >= 5 && hasMap && living.length && living.every(p => p.position === secret)) {
    endGame(game, 'survivors', 'План здания привёл всю команду к потайному выходу в Саду (З5).');
    return true;
  }
  return false;
}
function beginSurvivorPhase(game) {
  game.actingHeroId = null; game.survivorActionCount = 0;
  game.digest=game.digest?.filter(e=>e.round===game.round);
  if(game.orders45)for(const [id,p] of Object.entries(game.orders45))if(p.round<game.round)delete game.orders45[id];
  if(game.nextTasks){game.tasks={...game.tasks,...game.nextTasks};delete game.nextTasks;}
  game.sketch48={};game.round += 1; game.phase = 'survivors'; game.noises = []; game.flare = false; game.instinct = null;
  game.radio.repairedThisRound = false; game.killerBonusStrength = 0; game.attackBonus = 0;
  game.killerActions = 2; game.pendingAttack = null; game.pendingRevealTarget = null;
  game.ghostSearchOffer = false; game.wildRepeatAvailable = false; game.panicOffer = null;
  for (const p of alive(game)) { p.acted = false; p.freeDone = false; }
  if (game.status === 'playing') checkSurvivorVictory(game);
  if (game.status === 'playing') addLog(game, `Раунд ${game.round}. Выжившие делают ход.`);
}
function unlockForLevel(character, level) {
  if (character === 'butcher' && level === 3) return 'wild';
  if (character === 'maniac' && level === 3) return 'fatal';
  if (character === 'ghost' && level === 4) return 'soul';
  return null;
}
function levelUp(game) {
  if (game.killerLevel >= 5) return;
  game.killerLevel += 1;
  const killer = monster(game);
  const unlock = unlockForLevel(killer.character, game.killerLevel);
  if (unlock) {
    killer.hand.push(killerCard(unlock));
    if (killer.hand.length > 5) game.pendingHandDiscard = true;
  }
  if (killer.character === 'maniac' && game.killerLevel === 4) game.maniacBarricades += 4;
  addLog(game, `Уровень убийцы: ${game.killerLevel}. ${killerCatalog[killer.character].levels[game.killerLevel - 1]}`, 'danger');
}
function drawKillerCards(game, count) {
  const killer = monster(game);
  let refills = 0;
  const refill = () => {
    if (game.killerDeck.length || !game.killerDiscard.length) return;
    game.killerDeck = shuffle(game.killerDiscard.splice(0));
    refills++;
  };
  refill();
  for (let i = 0; i < count && game.killerDeck.length; i++) {
    const drawn = game.killerDeck.shift();
    if (killer.hand.length < 5) killer.hand.push(drawn);
    else game.killerDiscard.push(drawn);
    refill();
  }
  for (let i = 0; i < refills; i++) levelUp(game);
}
function finishMonsterTurn(game) {
  if (game.status !== 'playing') return;
  game.pendingAttack = null; game.pendingRevealTarget = null;
  game.endingMonsterTurn = true;
  game.drawRemaining = 3;
  finishKillerDraw(game);
}
function finishKillerDraw(game) {
  if (game.pendingHandDiscard) return;
  if (game.drawRemaining) drawKillerCards(game, game.drawRemaining);
  game.drawRemaining = 0;
  if (!game.pendingHandDiscard && !game.maniacBarricades) {
    game.endingMonsterTurn = false;
    beginSurvivorPhase(game);
  }
}
function defenseStats(game, target) {
  const skill = target.skill === 'guard' ? 1 : target.skill === 'lucky' && !target.spent ? 2 : 0;
  return { diceCount: Math.max(0, 4 - target.fear), skill,
    shelter: game.reward === 'shelter' ? 1 : 0, trapBonus: game.traps.has(target.position) ? 2 : 0 };
}
function defend(game, target, data = {}) {
  const allowed = ['ammo', 'fertilizer', 'sword', 'shortSword', 'axe'];
  const chosen = data.defenseItemId ? target.inventory.find(card => card.uid === data.defenseItemId) : null;
  if (data.defenseItemId && (!chosen || !allowed.includes(chosen.kind))) return { error: 'Выберите доступную защитную карту этого героя или защиту без предмета.' };
  if (chosen?.kind === 'ammo' && !target.inventory.some(card => card.kind === 'revolver')) return { error: 'Патроны можно применить только вместе с револьвером.' };
  const { diceCount, skill, shelter, trapBonus } = defenseStats(game, target);
  const dice = Array.from({ length: diceCount }, () => drawInt39(3));
  let bonus = 0; const used = [];
  markFloor(game,target.position,'chair');
  if(chosen?.kind==='ammo'){markFloor(game,target.position,'lamp');markFloor(game,target.position,'window')}
  markFloor(game,target.position,chosen?.kind==='ammo'?'shell':'fight');
  if (chosen) {
    if (chosen.kind === 'ammo') {
      const revolver = target.inventory.find(card => card.kind === 'revolver');
      bonus += chosen.defense; used.push(revolver.name, chosen.name);
    } else {
      bonus += chosen.defense || 0; used.push(chosen.name);
    }
    if (!chosen.persistent) game.itemDiscard.push(removeItem(target, chosen.uid));
    if (chosen.kind === 'sword') drawKillerCards(game, 1);
  }
  bonus += skill + shelter;
  if (target.skill === 'lucky' && skill) target.spent = true;
  if (monster(game).skills?.includes('ambush')) monster(game).spent = true;
  if (trapBonus) game.traps.delete(target.position);
  return { target: target.name, dice, skill, shelter, itemBonus: bonus, trapBonus, used, total: dice.reduce((a, b) => a + b, 0) + bonus + trapBonus };
}
function beginAttack(game, cause = 'Поиск в локации') {
  const killer = monster(game);
  let targets = alive(game).filter(p => p.position === killer.position);
  if (!targets.length) return false;
  game.hadCollision = true;
  if (killer.character === 'ghost') for (const target of targets) addFear(game, target);
  if (game.killerLevel >= 5) {
    for (const target of targets) wound(game, target, 1, 'level', 'Способность пятого уровня перед атакой');
    if (game.status !== 'playing') return true;
    targets = alive(game).filter(p => p.position === killer.position);
    if (!targets.length) return false;
  }
  game.attackBonus = 0;
  game.pendingAttack = { cause, targetIds: targets.map(p => p.id) };
  focusHero(game, game.pendingAttack.targetIds[0]);
  addLog(game, `Столкновение: ${targets.map(p => p.name).join(', ')}. Команда выбирает защитника и его предмет.`, 'danger', 'all', 'encounter');
  return true;
}
function beginEscape(game) {
  game.pendingAttack = null;
  game.phase = 'escape';
  game.panicOffer = null;
  const participants = alive(game).filter(hero => hero.position === monster(game).position);
  if (!participants.length) return finishMonsterTurn(game);
  for (const hero of participants) hero.escapeAvailable = true;
  for (const user of controllers(game)) {
    const hero = participants.find(candidate => candidate.controllerId === user.id);
    if (hero) focusHero(game, hero.id);
  }
}
function resolveAttack(game, callback, target, data = {}) {
  const pending = game.pendingAttack;
  if (!pending?.targetIds.length) return fail(callback, 'Сейчас нет атаки.');
  if (!target || target.id !== pending.targetIds[0]) return fail(callback, 'Сейчас защищается другой выбранный герой.');
  const currentStrength = strength(game, true);
  const result = defend(game, target, data);
  if (result.error) return fail(callback, result.error);
  pending.targetIds.shift();
  if (pending.targetIds.length) focusHero(game, pending.targetIds[0]);
  result.defended = result.total >= currentStrength; result.strength = currentStrength;
  game.lastStand28=target.hp===1;
  game.lastCombat = result; game.attackBonus = 0;
  addLog(game, result.defended ? `${target.name} отразил атаку: ${result.total} против ${currentStrength}.` : `${target.name} не отразил атаку: ${result.total} против ${currentStrength}.`, result.defended ? 'good' : 'danger', 'all', 'combat',undefined,target.position);
  if (result.defended) {
    record(game, target, 'guards');
    if(result.used.some(n=>/револьвер/i.test(n)))record(game,target,'shots');
    game.killerDiscard.push(...game.killerDeck.splice(0, 2));
    beginEscape(game);
  } else {
    wound(game, target, 1, 'combat', `Атака после действия «${pending.cause}»${pending.stalk ? ' с картой «Слежка»' : ''}`);
    if (game.status !== 'playing') {
      if (typeof callback === 'function') callback({ ok: true, message: 'Ранение нанесено. Партия окончена.' });
      return;
    }
    pending.stalk = false;
    if (!pending.targetIds.length) {
      beginEscape(game);
    }
  }
  const message = result.defended ? 'Атака отражена.' : 'Ранение нанесено.';
  if (typeof callback === 'function') callback({ ok: true, message });
}
function afterReveal(game, kind) {
  game.pendingRevealTarget = null;
  if (beginAttack(game, `раскрытие по карте „${killerCatalogCards[kind || 'stalk'].name}“`)) return;
  addLog(game, 'Дополнительный поиск после раскрытия: в локации никого нет.', 'danger');
}
function beginMonsterPhase(game) {
  if (game.status !== 'playing') return;
  game.phase = 'monster'; game.killerActions = 2; game.supplyChoices = []; game.hadCollision = false;
  game.powerPlayed = false; game.attackBonus = 0; game.revealedThisTurn = false;
  game.ghostSearchOffer = false; game.wildRepeatAvailable = false; game.lastCombat = null;
  const killer = monster(game);
  if (game.flare) game.noises = [{ id: token().slice(0, 8), roomId: killer.position, flare: true }];
  // Archive only the tokens disclosed at handoff, after flare masking and deduplication.
  if(!game.simulation){
    game.disclosed43=[...(game.disclosed43||[]),...game.noises.map(n=>({round:game.round,roomId:n.roomId,flare:!!n.flare}))].slice(-180);
  }
  if (game.killerHidden) {
    game.killerHidden = false; game.revealedThisTurn = true; game.lastKnownKillerPosition = killer.position;
    addLog(game, `Убийца раскрылся: ${roomName(killer.position)}.`, 'danger', 'all', 'reveal');
    const effect = game.pendingReveal; game.pendingReveal = null;
    if (effect === 'vanish') for (const target of alive(game).filter(p => radius(game, killer.position, 1).includes(p.position))) addFear(game, target);
    if (effect === 'fatal') {
      for (const target of alive(game).filter(p => radius(game, killer.position, 1).includes(p.position))) wound(game, target, 2, 'fatal', 'Карта «Фатальный удар»');
      if (game.status !== 'playing') return;
    }
    if (effect === 'threat') { game.pendingRevealTarget = true; return; }
    afterReveal(game, effect); return;
  }
  addLog(game, 'Ход убийцы. Мгновенные карты, затем усиление или два действия.', 'danger');
}

function beginEquipment(game) {
  if (game.status !== 'playing') return;
  if (!game.equipmentDeck.length) {
    if(game.simulation)game.exhausted=true;
    if(game.study44==='printed'&&!game.radio.complete){
      game.expired44=true;
      return endGame(game,'monster','Колода экипировки исчерпана до вызова помощи.');
    }
    addLog(game, 'Колода экипировки пуста. В этом раунде раздача пропущена.', 'neutral', 'survivors');
    return finishDeal(game);
  }
  if (game.crossroads) {
    game.phase = 'equipment';
    game.equipmentTargetId = firstHero(game).id;
    game.supplyChoices = game.equipmentDeck.splice(0, 2);
    return;
  }
  game.phase = 'equipment-target'; game.supplyChoices = []; game.equipmentTargetId = null;
  addLog(game, 'Экипировка: сначала выберите героя-получателя, затем вскройте две карты.', 'neutral', 'survivors');
}
function hasOptionalAction(game, hero, team) {
  const adjacent = neighbors[hero.position];
  if (game.crossroads && survivors(game).some(other => other !== hero && other.position === hero.position &&
      ((!other.hp && (other.keys || other.inventory.length)) || (other.hp && !other.escaped && hero.keys)))) return true;
  if (hero.inventory.length && team.some(other => other !== hero && other.position === hero.position && other.inventory.length < maxSlots(other))) return true;
  return hero.inventory.some(card => {
    switch (card.kind) {
      case 'lantern': return hero.character === 'sofia' && Boolean(passageExits[hero.position]);
      case 'sedative': return hero.fear > 0;
      case 'adrenaline': return adjacent.some(id => !game.barricades.has(edgeId(hero.position, id)));
      case 'axe': return adjacent.some(id => game.barricades.has(edgeId(hero.position, id)));
      case 'camera': return hero.character === 'sofia';
      default: return card.action === 'free';
    }
  });
}
function advanceSurvivors(game, stayWith) {
  const team = alive(game);
  for (const hero of team) {
    if (hero.acted && !hero.freeDone && !hero.pendingSearch && !hasOptionalAction(game, hero, team)) hero.freeDone = true;
  }
  if (team.every(hero => hero.freeDone)) return beginEquipment(game);
  for (const owner of controllers(game)) {
    if (owner===stayWith||!game.players.get(owner.activeHeroId)?.freeDone) continue;
    const index = owner.heroIds.indexOf(owner.activeHeroId);
    const order = owner.heroIds.slice(index + 1).concat(owner.heroIds.slice(0, index + 1));
    const next = order.find(id => {const h=game.players.get(id);return h?.hp&&!h.escaped&&!h.freeDone});
    if (next) owner.activeHeroId = next;
  }
}
function completeSurvivorAction(game, player, callback, message) {
  player.acted = true; player.escapeAvailable = false;
  if (typeof callback === 'function') callback({ ok: true, message });
}
function repair(game, player, amount, tool = null) {
  if (player.position !== radio) return { ok: false, error: 'Передатчик находится в гостиной (С1).' };
  if (game.radio.complete) return { ok: false, error: 'Передатчик уже работает.' };
  if (game.radio.repairedThisRound) return { ok: false, error: 'Команда может чинить передатчик только один раз за раунд.' };
  if (!game.killerHidden && monster(game).position === player.position) return { ok: false, error: 'Нельзя чинить передатчик в одной комнате с убийцей.' };
  if (player.skill === 'mechanic') amount++;
  if (game.reward === 'signal') amount++;
  if (game.crossroads && game.searchDeck.length) { player.pendingSearch = game.searchDeck.shift(); record(game, player, 'finds'); }
  const added = Math.min(amount, 5 - game.radio.progress);
  markFloor(game,player.position,'repair');
  game.radio.progress += added; game.radio.repairedThisRound = true; makeNoise(game, radio, player, tool?'Ящик инструментов':'Ремонт'); record(game, player, 'gears', added);record(game,player,'repairs');
  if (game.radio.progress >= 5) {
    game.radio.complete = true; game.radio.countdown = 5;
    game.rescueCall = `Последнюю шестерёнку установил персонаж ${characterName(player)} (${tool || 'основное действие «Ремонт»'}).`;
    addLog(game, 'Передатчик работает. Спасатели прибудут через пять раундов.', 'good');
  } else addLog(game, `Ремонт передатчика: ${game.radio.progress}/5.`, 'good', 'survivors');
  return { ok: true, message: `Установлено шестерёнок: ${added}. Всего ${game.radio.progress}/5.` };
}
function useSurvivorItem(game, player, data, callback) {
  const card = player.inventory.find(value => value.uid === data.itemId);
  if (!card || !['main', 'free'].includes(card.action)) return fail(callback, 'Этот предмет сейчас нельзя использовать.');
  if (player.acted && card.action === 'main') return fail(callback, 'Вы уже выполнили основное действие.');
  if (card.kind === 'toolbox') {
    const result = repair(game, player, player.character === 'johnson' ? 3 : 2, card.name); if (!result.ok) return fail(callback, result.error);
    removeItem(player, card.uid); game.itemDiscard.push(card);
    return completeSurvivorAction(game, player, callback, result.message);
  }
  if (['bandage', 'herb'].includes(card.kind)) {
    if (card.kind === 'bandage' && player.character !== 'marco') return fail(callback, 'Аптечку может использовать только Марко.');
    const target = card.kind === 'bandage' && data.targetId ? alive(game).find(p => p.id === data.targetId && p.position === player.position) : player;
    if (!target || target.hp >= 2) return fail(callback, 'У выбранной жертвы нет ранения.');
    target.hp += 1; if(target!==player)record(game,player,'heals');
    if (card.kind === 'bandage') target.fear = 0;
    else makeNoise(game, player.position, player, 'Лечение');
  } else if (card.kind === 'camera') {
    if (player.character !== 'sofia') return fail(callback, 'Фотоаппарат может использовать только София.');
    makeNoise(game, player.position, player, 'Фотоаппарат');
  } else if (card.kind === 'sedative') {
    if (!player.fear) return fail(callback, 'У вас нет страха.');
    player.fear = 0;
  } else if (card.kind === 'adrenaline') {
    const route = pathBetween(game, player.position, data.roomId, 1);
    if (!route || route.length !== 2) return fail(callback, 'Выберите одну доступную соседнюю локацию.');
    movePiece(game, player, route);
  } else if (card.kind === 'flare') {
    game.flare = true; game.noises = [];
  } else if (card.kind === 'whiskey') {
    if (!(neighbors[player.position] || []).includes(data.roomId)) return fail(callback, 'Выберите соседнюю локацию для шума.');
    makeNoise(game, data.roomId, player, 'Бутылка виски');markFloor(game,data.roomId,'glass');
  } else if (card.kind === 'barricade') {
    const result = placeBarricade(game, player.position, data.roomId, 'survivors', [...(data.relocateEdges || [])]); if (!result.ok) return fail(callback, result.error);
  } else if (card.kind === 'trap') {
    if (game.traps.has(player.position)) return fail(callback, 'В этой локации уже есть капкан.');
    game.traps.add(player.position);
  } else if (card.kind === 'axe') {
    if (!game.barricades.has(edgeId(player.position, data.roomId))) return fail(callback, 'Рядом нет баррикады.');
    clearBarrier(game, player, edgeId(player.position, data.roomId));
    if (game.crossroads && player.role === 'survivor') addLog(game, player.name + ' убирает баррикаду.');
  } else return fail(callback, 'Этот предмет применяется автоматически при защите.');
  removeItem(player, card.uid); game.itemDiscard.push(card);
  const message = `${card.name}: предмет использован.`;
  if (card.action === 'main') return completeSurvivorAction(game, player, callback, message);
  if (typeof callback === 'function') callback({ ok: true, message });
}

function handleSurvivorAction(game, player, data, callback) {
  const type = data.type;
  if (game.phase === 'escape') {
    if (!player.escapeAvailable || !['escape', 'skip-escape'].includes(type)) return fail(callback, 'Участники столкновения выбирают отступление или остаются на месте.');
    if (type === 'escape') {
      if (!neighbors[player.position].includes(data.roomId) || game.barricades.has(edgeId(player.position, data.roomId))) return fail(callback, 'Выберите соседнюю локацию с открытым проходом.');
      movePiece(game, player, [player.position, data.roomId]);
    }
    player.escapeAvailable = false;
    const remaining = alive(game).filter(hero => hero.escapeAvailable);
    const next = remaining.find(hero => hero.controllerId === player.controllerId);
    if (next) focusHero(game, next.id);
    if (!remaining.length) finishMonsterTurn(game);
    if (typeof callback === 'function') callback({ ok: true, message: type === 'escape' ? 'Вы отступили.' : 'Вы остались в локации.' });
    return;
  }
  if (game.phase === 'equipment') {
    const target = game.players.get(game.equipmentTargetId);
    if (!target || player.id !== target.id) return fail(callback, 'Карту выбирает игрок, управляющий выбранным получателем.');
    if (type !== 'choose-supply') return fail(callback, 'Сначала завершите выбор экипировки.');
    const choice = Number(data.choice);
    if (![-1, 0, 1].includes(choice) || (choice >= 0 && !game.supplyChoices[choice])) return fail(callback, 'Такой карты нет.');
    if (choice >= 0) {
      const card = game.supplyChoices[choice];
      if (card.kind === 'key') gainKey(game, target);
      else { const result = receiveItem(game, target, card, data.drop); if (!result.ok) return fail(callback, result.error); }
    }
    for (const card of game.supplyChoices) if (card.noise && game.reward !== 'decoy') makeNoise(game, target.position, target, 'Экипировка');
    for (const [index, card] of game.supplyChoices.entries()) if (index !== choice || choice < 0) game.itemDiscard.push(card);
    game.supplyChoices = [];
    if (typeof callback === 'function') callback({ ok: true, message: choice < 0 ? 'Карты сброшены.' : `Экипировка получена: ${target.name}.` });
    finishDeal(game); return;
  }
  if (game.phase !== 'survivors') return fail(callback, 'Сейчас не ход выживших.');
  if (player.pendingSearch) {
    if (type !== 'resolve-search') return fail(callback, 'Сначала решите судьбу найденной карты.');
    const card = player.pendingSearch;
    const careful = player.character === 'anna' || player.skill === 'silent';
    if (data.keep) {
      if (card.kind === 'key') gainKey(game, player);
      else { const result = receiveItem(game, player, card, data.drop); if (!result.ok) return fail(callback, result.error); }
    } else game.itemDiscard.push(card);
    if (card.noise && !careful) makeNoise(game, player.position, player, 'Поиск');
    player.pendingSearch = null;
    return completeSurvivorAction(game, player, callback, `${data.keep ? 'Получено' : 'Сброшено'}: ${card.name}.${careful && card.noise ? ' Анна не создала шум.' : ''}`);
  }
  if (player.freeDone) return fail(callback, 'Дополнительные действия уже завершены.');
  if (type === 'finish-free') {
    if (!player.acted) return fail(callback, 'Сначала выполните основное действие.');
    player.freeDone = true;
    if (typeof callback === 'function') callback({ ok: true, message: 'Дополнительные действия завершены.' });
    return;
  }
  const hasLantern = player.inventory.some(card => card.kind === 'lantern');
  const freePassage = player.character === 'sofia' && hasLantern;
  const freeAction = type === 'loot' || type === 'give-key' || type === 'exchange' || (type === 'secret-step' && freePassage) || (type === 'use-item' && player.inventory.some(card => card.uid === data.itemId && card.action === 'free'));
  if ((player.acted && !freeAction) || player.hp <= 0) return fail(callback, 'Вы уже действовали в этом раунде.');
  if (type === 'secret-step') {
    if (player.character !== 'sofia' && !hasLantern) return fail(callback, 'Для тайного прохода нужен фонарь или способность Софии.');
    if (!passageExits[player.position]?.includes(data.roomId)) return fail(callback, 'Выберите выход с тем же символом тайного прохода.');
    movePiece(game, player, [player.position, data.roomId]);
    const message = `Тайный проход: ${roomName(player.position)}.`;
    if (!freePassage) return completeSurvivorAction(game, player, callback, message);
    if (typeof callback === 'function') callback({ ok: true, message });
    return;
  }
  if (type === 'marco-resource') {
    if (player.character !== 'marco') return fail(callback, 'Это особое действие Марко.');
    if (!['adrenaline', 'sedative'].includes(data.kind)) return fail(callback, 'Выберите «Адреналин» или «Транквилизатор».');
    const index = game.itemDiscard.findIndex(card => card.kind === data.kind);
    if (index < 0) return fail(callback, 'Такой карты нет в сбросе.');
    const card = game.itemDiscard[index];
    const result = receiveItem(game, player, card, data.drop); if (!result.ok) return fail(callback, result.error);
    game.itemDiscard.splice(index, 1);
    return completeSurvivorAction(game, player, callback, `${card.name} возвращён из сброса.`);
  }
  if (type === 'move') {
    const limit = player.character === 'william' ? 3 : 2;
    const route = data.route===undefined ? pathBetween(game, player.position, data.roomId, limit) : data.route;
    if(data.route!==undefined&&!allowedPath(game,player,route,data.roomId,limit))
      return fail(callback,'Маршрут недоступен. Проверьте двери и баррикады.');
    if (!route || route.length < 1 || route.length > limit + 1) return fail(callback, `Можно пройти только 0–${limit} доступные локации.`);
    if (route.length === 1 && player.character !== 'william') return fail(callback, 'Выберите другую локацию.');
    movePiece(game, player, route);
    if(route.length>1&&(route.length<4||game.flare))record(game,player,'quiet48');
    if (player.character === 'william' && route.length === 4) makeNoise(game, player.position, player, 'Третий шаг');
    return completeSurvivorAction(game, player, callback, `${roomName(player.position)}.${route.length === 4 && !game.flare ? ' Третий шаг создал шум.' : ' Перемещение не создало шум.'}`);
  }
  if (type === 'clear-fear') {
    if (!player.fear) return fail(callback, 'У вас нет жетонов страха.');
    player.fear = 0;
    return completeSurvivorAction(game, player, callback, 'Вы справились со страхом.');
  }
  if (type === 'unbarricade') {
    if (!(neighbors[player.position] || []).includes(data.roomId) || !game.barricades.has(edgeId(player.position, data.roomId))) return fail(callback, 'Выберите забаррикадированный соседний проход.');
    clearBarrier(game, player, edgeId(player.position, data.roomId));
    if (game.crossroads && player.role === 'survivor') addLog(game, player.name + ' убирает баррикаду.');
    addLog(game, `Баррикада убрана: ${roomName(player.position)} — ${roomName(data.roomId)}.`);
    return completeSurvivorAction(game, player, callback, 'Проход снова открыт.');
  }
  if (type === 'repair') {
    const result = repair(game, player, 1); if (!result.ok) return fail(callback, result.error);
    return completeSurvivorAction(game, player, callback, result.message);
  }
  if (type === 'search') {
    const room = manorRooms.find(value => value.id === player.position);
    if (!room?.search) return fail(callback, 'Искать можно только в локациях со знаком ключа: К2, С4 и З4.');
    if (!game.killerHidden && monster(game).position === player.position) return fail(callback, 'Нельзя искать в одной комнате с убийцей.');
    if (!game.searchDeck.length) return fail(callback, 'Колода поиска пуста.');
    player.pendingSearch = game.searchDeck.shift();
    record(game, player, 'finds');
    if (typeof callback === 'function') callback({ ok: true, message: 'Карта найдена. Оставить её или сбросить?' });
    return;
  }
  if (type === 'use-item') return useSurvivorItem(game, player, data, callback);
  if (game.crossroads && (type === 'loot' || type === 'give-key')) {
    const other = survivors(game).find(hero => hero.id === data.targetId && hero !== player && !hero.escaped && hero.position === player.position);
    if (!other) return fail(callback, 'Выберите героя в той же комнате.');
    if (type === 'give-key') {
      if (!other.hp || !player.keys) return fail(callback, 'Передать ключ нельзя.');
      player.keys--;
      other.keys = (other.keys || 0) + 1;
    } else if (other.hp) return fail(callback, 'Герой жив.');
    else if (data.itemId === 'key' && other.keys) {
      other.keys--;
      player.keys = (player.keys || 0) + 1;
    } else {
      const card = other.inventory.find(item => item.uid === data.itemId);
      if (!card || player.inventory.length >= maxSlots(player)) return fail(callback, 'Проверьте предмет и свободное место.');
      player.inventory.push(removeItem(other, card.uid));
    }
    return callback({ ok: true, message: 'Предмет передан.' });
  }
  if (type === 'exchange') {
    const target = alive(game).find(p => p.id === data.targetId);
    const card = player.inventory.find(value => value.uid === data.itemId);
    if (!target || target.id === player.id || target.position !== player.position) return fail(callback, 'Обмен возможен только с жертвой в той же локации.');
    if (!card) return fail(callback, 'Предмет не найден.');
    if (target.inventory.length >= maxSlots(target)) return fail(callback, 'Инвентарь получателя полон.');
    removeItem(player, card.uid); target.inventory.push(card);record(game,player,'gifts');
    if (typeof callback === 'function') callback({ ok: true, message: `${card.name} передан: ${target.name}.` });
    return;
  }
  fail(callback, 'Неизвестное действие.');
}

function payAndRemoveKillerCard(game, killer, card, paymentIds = []) {
  if (!killer.hand.some(value => value.uid === card.uid) || killer.hand.length - 1 < card.cost) return false;
  if (!Array.isArray(paymentIds) || paymentIds.length !== card.cost || new Set(paymentIds).size !== card.cost) return false;
  const payment = paymentIds.map(uid => killer.hand.find(value => value.uid === uid));
  if (payment.some(value => !value || value.uid === card.uid)) return false;
  const removed = new Set([card.uid, ...paymentIds]);
  killer.hand = killer.hand.filter(value => !removed.has(value.uid));
  game.killerDiscard.push(...payment, card); return true;
}
function moveKillerAlongRoute(game, route) {
  const killer = monster(game);
  let removed = false;
  for (let i = 1; i < route.length; i++) {
    if (clearBarrier(game, killer, edgeId(route[i - 1], route[i]))) removed = true;
  }
  movePiece(game, killer, route);
  game.lastKnownKillerPosition = killer.position;
  return removed;
}
function resolveWildRage(game, route) {
  const removed = moveKillerAlongRoute(game, route);
  const collision = beginAttack(game, 'Дикая ярость');
  game.wildRepeatAvailable = removed && !collision;
}
function senseRooms(game, rooms) {
  const found = alive(game).filter(p => p.character !== 'anna' && rooms.includes(p.position));
  game.instinct = found.length ? found.map(p => p.name).join(', ') : 'В указанных локациях никого нет.';
}
function discardKillerCards(game, count, cardIds = []) {
  const killer = monster(game);
  if (killer.hand.length < count || !Array.isArray(cardIds) || cardIds.length !== count || new Set(cardIds).size !== count) return false;
  const cards = cardIds.map(uid => killer.hand.find(card => card.uid === uid));
  if (cards.some(card => !card)) return false;
  const ids = new Set(cardIds); killer.hand = killer.hand.filter(card => !ids.has(card.uid));
  game.killerDiscard.push(...cards); return true;
}
function playKillerCard(game, killer, card, data, callback) {
  const effectiveType = card.kind === 'roar' && game.killerLevel >= 4 ? 'instant' : card.type;
  const attackMode = card.kind === 'stalk' && data.mode === 'attack';
  if (attackMode && !game.pendingAttack) return fail(callback, 'Атакующий вариант доступен только во время атаки.');
  if (!attackMode && game.pendingAttack) return fail(callback, 'Сначала завершите текущую атаку.');
  if (effectiveType === 'instant' && (game.killerActions < 2 || game.powerPlayed)) return fail(callback, 'Мгновенные карты разыгрываются до основных действий или усиления.');
  if (effectiveType === 'power' && (game.killerActions < 2 || game.powerPlayed)) return fail(callback, 'Усиление разыгрывается вместо двух базовых действий.');
  if ((effectiveType === 'planning' || (card.kind === 'stalk' && !attackMode)) && game.killerActions > 0 && !game.powerPlayed) return fail(callback, 'Планирование разыгрывается после двух действий или усиления.');
  if ((effectiveType === 'planning' || (card.kind === 'stalk' && !attackMode)) && game.hadCollision) return fail(callback, 'После столкновения нельзя разыграть планирование.');
  if (attackMode && game.attackBonus > 0) return fail(callback, 'На эту атаку уже разыграна карта.');

  let route = null;
  if (card.kind === 'pursuit') {
    route = pathBetween(game, killer.position, data.roomId, 1, true);
    if (!route || route.length !== 2) return fail(callback, 'Выберите одну соседнюю локацию.');
  }
  if (['vanish', 'threat', 'fatal'].includes(card.kind) || (card.kind === 'stalk' && !attackMode)) {
    route = pathBetween(game, killer.position, data.roomId, 2, true);
    if (!route) return fail(callback, 'Скрытность позволяет пройти 0–2 локации.');
  }
  if (['block', 'frenzy'].includes(card.kind) && !validEdges.has(edgeId(killer.position, data.roomId))) return fail(callback, 'Выберите проход в соседнюю локацию.');
  if (card.kind === 'roar') {
    route = pathBetween(game, killer.position, data.roomId, 1, true);
    if (!route) return fail(callback, 'Выберите текущую или соседнюю локацию.');
  }
  if (card.kind === 'wild') {
    route = pathBetween(game, killer.position, data.roomId, 2, true);
    if (!route || route.length < 2) return fail(callback, 'Выберите локацию на расстоянии 1–2.');
  }
  if (card.kind === 'fleeting') {
    route = pathBetween(game, killer.position, data.roomId, 4, true);
    if (!route || route.length < 2) return fail(callback, 'Выберите локацию на расстоянии 1–4.');
  }
  if (card.kind === 'sense' && !['red', 'blue', 'green'].includes(data.zone)) return fail(callback, 'Выберите зону особняка.');
  if (card.kind === 'methodical' && (!(neighbors[data.roomId] || []).includes(data.secondRoomId))) return fail(callback, 'Выберите две соседние локации.');
  if (card.kind === 'frenzy' && game.barricades.has(edgeId(killer.position, data.roomId))) return fail(callback, 'Этот проход уже забаррикадирован.');
  if (card.kind === 'block' && game.barricades.has(edgeId(killer.position, data.roomId))) return fail(callback, 'Этот проход уже забаррикадирован.');
  const relocationPlan = [...(data.relocateEdges || [])];
  const plannedBarricades = card.kind === 'stop' ? neighbors[killer.position].filter(next => validEdges.has(edgeId(killer.position, next)) && !game.barricades.has(edgeId(killer.position, next))) : ['block', 'frenzy'].includes(card.kind) ? [data.roomId] : [];
  const relocationsNeeded = Math.max(0, plannedBarricades.length - (7 - barricadeCount(game, 'monster')));
  if (relocationsNeeded && (relocationPlan.length !== relocationsNeeded || new Set(relocationPlan).size !== relocationsNeeded || relocationPlan.some(edge => game.barricades.get(edge) !== 'monster'))) return fail(callback, `Запас пуст: выберите ${relocationsNeeded} своих баррикад для перестановки.`);
  if (!payAndRemoveKillerCard(game, killer, card, data.paymentIds)) return fail(callback, `Выберите ровно ${card.cost} ДРУГИХ карт для оплаты стоимости.`);
  addLog(game, `Убийца разыграл «${card.name}».`, 'danger', 'all', ['block', 'stop', 'frenzy'].includes(card.kind) ? 'build' : card.kind);

  if (attackMode) { game.attackBonus += 1; game.pendingAttack.stalk = true; }
  else if (card.kind === 'pursuit') {
    clearBarrier(game, killer, edgeId(killer.position, data.roomId)); movePiece(game, killer, route); game.lastKnownKillerPosition = data.roomId;
  } else if (card.kind === 'sense') {
    const rooms = manorRooms.filter(room => room.zone === data.zone).map(room => room.id); senseRooms(game, rooms);
  } else if (card.kind === 'methodical') {
    senseRooms(game, [data.roomId, data.secondRoomId]);
    if(game.trial?.id==='trace43')game.trial.pair43=edgeId(data.roomId,data.secondRoomId)==='k1|k2';
  }
  else if (card.kind === 'fearTrail') {
    const found = alive(game).filter(p => p.fear >= 1);
    game.instinct = found.length ? found.map(p => `${p.name}: ${roomName(p.position)}`).join('; ') : 'Ни у одной жертвы нет страха.';
  } else if (card.kind === 'warning') for (const target of alive(game)) addFear(game, target);
  else if (['scream'].includes(card.kind)) for (const target of alive(game).filter(p => radius(game, killer.position, 1).includes(p.position))) addFear(game, target);
  else if (card.kind === 'frenzy') {
    placeBarricade(game, killer.position, data.roomId, 'monster', relocationPlan); game.killerBonusStrength = Math.min(2, game.killerBonusStrength + 2);
  } else if (card.kind === 'block') placeBarricade(game, killer.position, data.roomId, 'monster', relocationPlan);
  else if (card.kind === 'stop') {
    for (const next of plannedBarricades) placeBarricade(game, killer.position, next, 'monster', relocationPlan);
  }
  else if (['vanish', 'threat', 'fatal', 'stalk'].includes(card.kind)) {
    movePiece(game, killer, route); game.killerHidden = true; game.pendingReveal = card.kind === 'stalk' ? null : card.kind;
  } else if (card.kind === 'roar') {
    for (const target of alive(game).filter(p => radius(game, killer.position, 1).includes(p.position))) addFear(game, target);
    moveKillerAlongRoute(game, route);
    for (const target of alive(game).filter(p => p.position === killer.position)) wound(game, target, 1, 'card', `Карта «${card.name}»`);
  } else if (card.kind === 'soul') {
    for (const target of alive(game).filter(p => p.fear >= 1)) wound(game, target, 1, 'card', `Карта «${card.name}»`);
  } else if (card.kind === 'fleeting') {
    const rooms = route;
    moveKillerAlongRoute(game, route);
    for (const target of alive(game).filter(p => rooms.includes(p.position))) addFear(game, target);
    if (game.killerLevel >= 2) game.ghostSearchOffer = true;
  } else if (card.kind === 'wild') {
    resolveWildRage(game, route);
  }
  if (effectiveType === 'power') { game.powerPlayed = true; game.killerActions = 0; }
  if (typeof callback === 'function') callback({ ok: true, message: `${card.name}: эффект применён.` });
  if (game.status !== 'playing') return;
  if (game.pendingAttack) return;
  if (effectiveType === 'planning' || (card.kind === 'stalk' && !attackMode)) finishMonsterTurn(game);
}
function handleMonsterAction(game, player, data, callback) {
  if (game.pendingHandDiscard) {
    if (data.type !== 'choose-hand-discard') return fail(callback, 'После получения карты уровня выберите одну карту руки для сброса.');
    const index = player.hand.findIndex(card => card.uid === data.cardId);
    if (index < 0) return fail(callback, 'Такой карты нет на руке.');
    const [discarded] = player.hand.splice(index, 1);
    game.killerDiscard.push(discarded);
    addLog(game, `Сброс до лимита руки: «${discarded.name}». Эффект карты не применяется.`, 'neutral', 'monster');
    game.pendingHandDiscard = player.hand.length > 5;
    if (typeof callback === 'function') callback({ ok: true, message: 'Карта сброшена. Лимит руки — пять карт.' });
    if (game.endingMonsterTurn) finishKillerDraw(game);
    return;
  }
  if (game.maniacBarricades > 0 && player.character === 'maniac') {
    if (data.type !== 'level-barricade') return fail(callback, 'Завершите размещение баррикад четвёртого уровня.');
    const result = placeBarricade(game, data.fromId, data.roomId, 'monster', [...(data.relocateEdges || [])]);
    if (!result.ok) return fail(callback, result.error);
    game.maniacBarricades--;
    if (!game.maniacBarricades && game.endingMonsterTurn) finishKillerDraw(game);
    if (typeof callback === 'function') callback({ ok: true, message: `Осталось баррикад уровня: ${game.maniacBarricades}.` });
    return;
  }
  if (data.type === 'panic-wound' && game.phase === 'monster' && game.panicOffer) {
    if (!discardKillerCards(game, 3, data.discardIds)) return fail(callback, 'Выберите ровно 3 карты руки для сброса.');
    const target = alive(game).find(p => p.id === game.panicOffer); game.panicOffer = null;
    if (target) {
      wound(game, target, 1, 'panic', 'Способность Призрака третьего уровня при панике');
      if (!target.hp && game.pendingAttack) {
        const pending = game.pendingAttack;
        pending.targetIds = pending.targetIds.filter(id => id !== target.id);
        if (pending.targetIds.length) focusHero(game, pending.targetIds[0]);
        else beginEscape(game);
      }
    }
    if (typeof callback === 'function') callback({ ok: true, message: 'Паника превращена в ранение.' });
    return;
  }
  if (game.phase !== 'monster') return fail(callback, 'Дождитесь окончания хода выживших.');
  if (game.wildRepeatAvailable && data.type !== 'wild-repeat') return fail(callback, 'Выберите повторное перемещение и поиск для «Дикой ярости».');
  if (game.pendingRevealTarget && data.type !== 'choose-reveal-target') return fail(callback, 'Сначала выберите жертву при раскрытии.');
  if (data.type === 'choose-reveal-target' && game.pendingRevealTarget) {
    const target = alive(game).find(p => p.id === data.targetId);
    if (!target) return fail(callback, 'Выберите жертву.');
    addFear(game, target); afterReveal(game, 'threat');
    if (typeof callback === 'function') callback({ ok: true, message: `${target.name} получает страх.` });
    return;
  }
  if (data.type === 'resolve-attack') return fail(callback, 'Защитник и защитная карта выбираются командой выживших.');
  if (data.type === 'play-card') {
    const card = player.hand.find(value => value.uid === data.cardId);
    if (!card) return fail(callback, 'Карта не найдена.');
    return playKillerCard(game, player, card, data, callback);
  }
  if (data.type === 'ghost-search' && game.ghostSearchOffer) {
    if (!discardKillerCards(game, 2, data.discardIds)) return fail(callback, 'Выберите ровно 2 карты руки для поиска.');
    game.ghostSearchOffer = false; beginAttack(game, 'Мимолётный ужас');
    if (typeof callback === 'function') callback({ ok: true, message: 'Призрак начинает поиск.' });
    return;
  }
  if (data.type === 'wild-repeat' && game.wildRepeatAvailable) {
    const route = pathBetween(game, player.position, data.roomId, 2, true);
    if (!route || route.length < 2) return fail(callback, 'Выберите локацию на расстоянии 1–2.');
    resolveWildRage(game, route);
    if (typeof callback === 'function') callback({ ok: true, message: 'Дикая ярость повторяется.' });
    return;
  }
  if (data.type === 'end-turn') {
    if (game.pendingAttack || game.pendingRevealTarget) return fail(callback, 'Сначала завершите текущее столкновение.');
    game.ghostSearchOffer = false; game.wildRepeatAvailable = false;
    if (typeof callback === 'function') callback({ ok: true, message: 'Ход убийцы завершён.' });
    return finishMonsterTurn(game);
  }
  if (game.pendingAttack || game.pendingRevealTarget) return fail(callback, 'Сначала завершите столкновение.');
  if (!['move', 'search'].includes(data.type)) return fail(callback, 'Неизвестное действие.');
  if (game.killerActions <= 0 || game.powerPlayed) return fail(callback, 'Основные действия закончились или заменены усилением.');
  if (data.type === 'move') {
    if (!(neighbors[player.position] || []).includes(data.roomId)) return fail(callback, 'Перемещение убийцы — ровно одна соседняя локация.');
    clearBarrier(game, player, edgeId(player.position, data.roomId));
    movePiece(game, player, [player.position, data.roomId]); game.lastKnownKillerPosition = player.position; game.killerActions--;
    addLog(game, `Раунд ${game.round} · Действие убийцы ${2 - game.killerActions}/2 · Перемещение: ${roomName(player.position)}.`, 'danger', 'all', 'hunter');
    if (typeof callback === 'function') callback({ ok: true, message: `${roomName(player.position)}. Осталось действий: ${game.killerActions}.` });
  } else {
    game.killerActions--;
    addLog(game, `Раунд ${game.round} · Действие убийцы ${2 - game.killerActions}/2 · Поиск в локации ${roomName(player.position)}.`, 'danger', 'all', 'hunt');
    const collision = beginAttack(game);
    if (typeof callback === 'function') callback({ ok: true, message: collision ? 'Столкновение! Выберите атаку.' : 'В этой локации никого нет.' });
  }
}

function newGame(gameCode, player) {
    return {
      code: gameCode, hostId: player.id, status: 'lobby', phase: 'lobby', round: 1,
      users: new Map([[player.id, player]]), players: new Map(), owners: new Map(), teamCharacters: ['anna', 'william', 'marco'], difficulty: 0, plans: false, crossroads: false,
      log: [], noises: [], keysFound: 0,
      killerHidden: false, pendingReveal: null, pendingRevealTarget: null, lastKnownKillerPosition: secret,
      barricades: new Map(), traps: new Set(), flare: false,
      radio: { progress: 0, complete: false, countdown: null, repairedThisRound: false },
      searchDeck: makeSearchDeck(), equipmentDeck: makeEquipmentDeck(), itemDiscard: [], supplyChoices: [], equipmentTargetId: null,
      killerDeck: [], killerDiscard: [], killerLevel: 1, killerBonusStrength: 0, attackBonus: 0,
      killerActions: 2, hadCollision: false, powerPlayed: false, instinct: null, lastCombat: null,
      pendingAttack: null, revealedThisTurn: false, ghostSearchOffer: false, wildRepeatAvailable: false,
      panicOffer: null, maniacBarricades: 0, winner: null, endReason: null,
      pendingHandDiscard: false, drawRemaining: 0
    };
}
const council=require('./council');
function paused(game) {
  if(game.status==='playing'&&(game.tablePaused||game.wait47))return true;
  return game.status === 'playing' && [...game.users.values()].some(p => !p.connected && !p.proxy &&
    (p.role==='monster' || !game.crossroads || alive(game).some(h=>h.controllerId===p.id)));
}
function spectatorView(game) {
  const end=game.status==='ended', k=monster(game);
  const team=game.watch?.side==='team' && !game.crossroads;
  const actors = [k,...survivors(game)].filter(Boolean).map(p=>({
    role:p.role, character:p.character, name:characterName(p), hp:p.hp, escaped:!!p.escaped,
    position:end || (p.role==='monster' ? !game.killerHidden : team) ? p.position : null
  }));
  const frame={round:game.round,phase:game.phase,side:team?'team':'public',actors,
    log:game.log.filter(e=>e.audience==='all' || (team && e.audience==='survivors')).slice(0,10).map(e=>e.text),
    paused:paused(game), status:game.status};
  if (end) Object.assign(frame,{report:publicReport(game),winner:game.winner,endReason:game.endReason,killerCharacter:k?.character});
  return frame;
}
function series39(game){
 const team=game.report?.actors.filter(a=>a.id!=='killer')||[];
 const sum=k=>team.reduce((total,row)=>total+(row[k]||0),0);
 return [...(game.series39||[]).slice(-19),{hunter:characterName(monster(game)),round:game.round,winner:game.winner,reason:game.endReason,steps:sum('steps'),guards:sum('guards')}];
}
function publicReport(game) {
  const {actors,routes,events,seconds}=game.report;
  return {actors,routes,events,seconds};
}
function closeAudience(game) {
  if (game.watch) {
    const room='watch:'+game.watch.key;
    io.to(room).emit('watch-closed');
    io.in(room).socketsLeave(room);
    delete game.watch;
  }
}
function setupExtras(socket) {
  socket.on('latency',(_,ack)=>{ if (typeof ack==='function') ack(true); });
  socket.on('allow-watch',(data,ack)=>{
    const {game,player}=locate(socket);
    if (!game || game.hostId!==player.id || game.status!=='playing' ||
        !['public','team','off'].includes(data?.side) || (data.side==='team' && (game.crossroads || player.role==='monster')))
      return fail(ack,'Режим недоступен.');
    closeAudience(game);
    if (data.side!=='off') game.watch={side:data.side,key:token()};
    if (typeof ack==='function') ack({ok:true});
    broadcast(game);
  });
  socket.on('watch-game',(data,ack)=>{
    const game=games.get(data?.code);
    if (socket.data.gameCode || !game?.watch || data?.key!==game.watch.key) return fail(ack,'Приглашение закрыто или устарело.');
    if (socket.data.watching) socket.leave(socket.data.watching);
    socket.data.watching='watch:'+game.watch.key;
    socket.join(socket.data.watching);
    if (typeof ack==='function') ack({ok:true});
    socket.emit('watch-frame',spectatorView(game));
  });
  socket.on('rematch',async(options,ack)=>{
    const {game,player}=locate(socket);
    if (!game || game.status!=='ended' || game.hostId!==player.id) return fail(ack,'Нужен хозяин завершённой партии.');
    const candidate=options?.mode==='agree'&&game.users.get(options.id);
    if(options?.mode==='agree'){
      const from=[...game.users.values()].find(u=>u.role==='monster');
      if(!from||candidate?.role!=='survivor'||candidate.bot||game.trade39)return fail(ack,'Выберите подключённого выжившего.');
      const voters=[candidate,from].filter(u=>!u.bot&&u!==player);
      const peers=voters.map(u=>io.sockets.sockets.get(u.id));
      if(peers.some(p=>!p))return fail(ack,'Участник отключён.');
      game.trade39=true;
      const votes=await Promise.all(peers.map(p=>p.timeout(26000).emitWithAck('rotate39',candidate.name).catch(()=>false)));
      delete game.trade39;
      if(!votes.every(v=>v===true)||games.get(game.code)!==game||locate(socket).game!==game||
        game.hostId!==player.id||game.status!=='ended'||peers.some(p=>locate(p).game!==game))
        return fail(ack,'Смена ролей не подтверждена. Состав сохранён.');
    }else if(game.trade39)return fail(ack,'Дождитесь ответа игроков.');
    closeAudience(game);
    const next=newGame(game.code,player);
    next.series39=series39(game);
    for (const seat of game.users.values()) {
      const fresh=makePlayer(seat,seat.name,seat.role);
      Object.assign(fresh,{bot:seat.bot,session:seat.session,character:seat.character,connected:seat.connected,disconnectedAt:seat.disconnectedAt});
      next.users.set(seat.id,fresh);
    }
    for (const [id,owner] of game.owners) if (next.users.has(owner.id)) next.owners.set(id,next.users.get(owner.id));
    for (const field of ['lab','fastBots','teamCharacters','difficulty','crossroads','plans']) next[field]=game[field];
    const seats=[...next.users.values()], killer=seats.find(s=>s.role==='monster');
    const choices=options?.mode==='swap'?seats.filter(s=>s!==killer):seats;
    if(killer&&choices.length&&['swap','random','agree'].includes(options?.mode)){
      const chosen=candidate?next.users.get(candidate.id):choices[crypto.randomInt(choices.length)];
      if(chosen!==killer){
        for(const [id,owner] of next.owners)if(owner===chosen)next.owners.set(id,killer);
        chosen.role='monster';chosen.character=killer.character;
        killer.role='survivor';killer.character=null;
      }
    }
    balanceHeroes(next);
    for(const s of seats){s.ready=!!s.bot;if(s.bot)s.name=s.role==='monster'?'Бот · охотник':'Бот · команда'}
    games.set(next.code,next);
    if (typeof ack==='function') ack({ok:true});
    broadcast(next);
  });
  socket.on('pass-hunter',async (data,ack)=>{
    const {game,player}=locate(socket);
    const other=game?.users.get(data?.id);
    if (!other || game.status!=='lobby' || player.role!=='monster' || other.role!=='survivor') return fail(ack,'Обмен недоступен.');
    const peer=io.sockets.sockets.get(other.id);
    if (!peer || player.tradePending) return fail(ack,'Нет связи или обмен уже предложен.');
    player.tradePending=true;
    const accepted=await peer.timeout(30000).emitWithAck('role-trade',player.name).catch(()=>false);
    delete player.tradePending;
    if (accepted!==true || locate(socket).game!==game || locate(peer).game!==game || game.status!=='lobby' ||
        player.role!=='monster' || other.role!=='survivor') return fail(ack,'Обмен не подтверждён.');
    player.role='survivor'; other.role='monster'; other.character=player.character; player.character=null;
    for (const u of game.users.values()) u.ready=false;
    for (const [hero,u] of game.owners) if (u===other) game.owners.set(hero,player);
    if (typeof ack==='function') ack({ok:true});
    broadcast(game);
  });
}

io.on('connection', socket => {
  setupExtras(socket); setupModes(socket); setupEdition(socket);
  socket.on('create-game', (data, callback) => {
    if (socket.data.gameCode || socket.data.watching) return fail(callback, 'Сначала покиньте текущую комнату.');
    const role = data?.role === 'monster' ? 'monster' : 'survivor';
    const gameCode = code(); const player = makePlayer(socket, data?.name, role);
    const game = newGame(gameCode, player);
    games.set(gameCode, game); socket.join(gameCode); socket.data.gameCode = gameCode;
    addLog(game, 'Комната создана. Выберите убийцу и ровно трёх выживших, затем передайте ссылку.');
    if (typeof callback === 'function') callback({ ok: true, code: gameCode, token: player.session });
    broadcast(game);
  });
  socket.on('join-game', (data, callback) => {
    if (socket.data.gameCode || socket.data.watching) return fail(callback, 'Сначала покиньте текущую комнату.');
    const game = games.get(String(data?.code || '').toUpperCase());
    if (!game || game.lab) return fail(callback, 'Комната с таким кодом не найдена.');
    if (game.status !== 'lobby') return fail(callback, 'Эта игра уже началась.');
    if (game.users.size >= 4) return fail(callback, 'В комнате уже четыре игрока.');
    const role = data?.role === 'monster' ? 'monster' : 'survivor';
    if (role === 'monster' && monster(game)) return fail(callback, 'Роль убийцы уже занята.');
    if (role === 'survivor' && controllers(game).length >= 3) return fail(callback, 'Три героя уже распределены между тремя игроками.');
    const player = makePlayer(socket, data?.name, role);
    game.users.set(socket.id, player); socket.join(game.code); socket.data.gameCode = game.code;
    addLog(game, `${player.name} вошёл в комнату.`);
    if (typeof callback === 'function') callback({ ok: true, code: game.code, token: player.session });
    broadcast(game);
  });
  socket.on('latency',(_,cb)=>{if(typeof cb==='function')cb({ok:true})});
  socket.on('branch-game',(data,cb)=>{
    const {game:current,player}=locate(socket);
    if(socket.data.watching||current&&(current.status!=='ended'||current.matchId!==data?.matchId))return fail(cb,'Сначала завершите текущую партию.');
    if(socket.data.branchAt>Date.now())return fail(cb,'Повторите через секунду.');
    const saved=branches.recover(data?.matchId,data?.key,data?.index);
    if(!saved)return fail(cb,'Точка недоступна. Хранилище очищается после перезапуска, часа бездействия или заполнения.');
    socket.data.branchAt=Date.now()+1000;
    const {game,seat}=saved;
    const human=game.users.get(seat);
    if(!human)return fail(cb,'Место уже недоступно.');
    if(current){
      socket.leave(current.code);current.users.delete(player.id);
      if(current.hostId===player.id){closeAudience(current);current.hostId=[...current.users.values()].find(u=>!u.bot)?.id}
      if(![...current.users.values()].some(u=>!u.bot))games.delete(current.code);
      else broadcast(current);
    }
    const ids=new Map();
    for(const u of game.users.values()){
      const id=u===human?socket.id:'cpu-'+token().slice(0,12);
      ids.set(u.id,id);u.id=id;u.session=token();u.connected=true;
      delete u.proxy;delete u.approved;delete u.disconnectedAt;delete u.botMemory;
      if(u===human){delete u.bot;u.name=cleanName(data.name)}
      else {u.bot=u.bot||2;u.name=u.role==='monster'?'Бот · охотник':'Бот · команда'}
    }
    game.users=new Map([...game.users.values()].map(u=>[u.id,u]));
    for(const h of survivors(game))h.controllerId=ids.get(h.controllerId);
    game.players=new Map([...game.players.values()].map(h=>[h.id,h]));
    Object.assign(game,{hostId:socket.id,code:code(),matchId:token(),branch:true,lab:true,wait47:data.friends47===true,sketch48:{},plans47:{},orders45:{},fastBots:false,chapter:null,trial:null,editing:false});
    startReport(game);addLog(game,'Альтернативная партия. Вы управляете участником, принимавшим решение.','good');
    games.set(game.code,game);socket.data.gameCode=game.code;socket.join(game.code);
    cb?.({ok:true,code:game.code,token:human.session});broadcast(game);
  });
  socket.on('make-transfer',(data,cb)=>{
    const {game,player}=locate(socket);
    if(game?.status!=='playing'||game.editing)return fail(cb,'Начните партию.');
    const seat=data?.botId?game.users.get(data.botId):player;
    if(data?.botId&&(game.lab&&!game.branch||!seat?.bot||game.hostId!==player.id))return fail(cb,'Передать бота может только ведущий обычной партии.');
    const now=Date.now();
    for(const [key,d] of transfers)if(d.until<=now||d.seat===seat)transfers.delete(key);
    const pin=crypto.randomBytes(8).toString('hex').toUpperCase();
    transfers.set(pin,{seat,room:game,issuer:player,until:now+300000});
    cb?.({ok:true,pin});
  });
  socket.on('cancel-transfer',(_,cb)=>{
    const {player}=locate(socket);
    for(const [key,d] of transfers)if(d.seat===player||d.issuer===player)transfers.delete(key);
    cb?.({ok:true});
  });
  socket.on('resume-game', (data, callback) => {
    let change=false;
    if(data?.transfer!==undefined){
      if(socket.data.gameCode||socket.data.watching||typeof data.transfer!=='string'||data.transfer.length>32)return fail(callback,'Откройте главное меню на новом устройстве.');
      if(socket.data.redeemAt>Date.now())return fail(callback,'Повторите через секунду.');
      socket.data.redeemAt=Date.now()+1000;
      const pin=data.transfer.toUpperCase().replace(/[\s-]/g,'');
      const d=transfers.get(pin);
      if(!d||d.until<=Date.now()||d.room.status!=='playing'||games.get(d.room.code)!==d.room||d.room.users.get(d.seat.id)!==d.seat)
        return fail(callback,'Код недействителен или устарел.');
      transfers.delete(pin);
      if(d.seat.bot){
        if(d.room.hostId!==d.issuer.id)return fail(callback,'Ведущий сменился.');
        delete d.seat.bot;delete d.seat.botMemory;d.seat.name=cleanName(data.name);
      }
      data={code:d.room.code,token:d.seat.session};change=true;
    }

    const id = String(data?.code || '').toUpperCase();
    let game=games.get(id);
    if (!game && !closed.has(id) && vault && data?.checkpoint && !socket.data.gameCode && !socket.data.watching) {
      const restored=vault.open(id,data.checkpoint);
      if (restored && [...restored.users.values()].some(p=>p.session===data.token)) {
        games.set(id,restored); game=restored;
      }
    }
    if (socket.data.watching) return fail(callback,'Зритель не занимает игровое место.');
    if (!game) return fail(callback, 'Сохранённая комната уже закрыта.');
    const old = [...game.users.values()].find(p => p.session === data?.token);
    if (!old) return fail(callback, 'Не удалось подтвердить игрока.');
    if (socket.data.gameCode && (socket.data.gameCode !== game.code || old.id !== socket.id)) return fail(callback, 'Сначала покиньте текущую комнату.');
    if(change)old.session=token();
    const previousId = old.id; const wasHost = game.hostId === previousId;
    const previousSocket = io.sockets.sockets.get(previousId);
    if (previousSocket && previousSocket !== socket) {
      previousSocket.data.gameCode = null;
      previousSocket.leave(game.code);
      previousSocket.emit('session-replaced');
    }
    council.resetVotes(game);
    game.users.delete(previousId); old.id = socket.id; delete old.proxy; for(const u of game.users.values())delete u.approved; old.connected = true; game.users.set(socket.id, old);
    if (game.players.has(previousId)) { game.players.delete(previousId); game.players.set(socket.id, old); }
    for (const hero of survivors(game)) if (hero.controllerId === previousId) hero.controllerId = socket.id;
    if (wasHost) game.hostId = socket.id;
    socket.join(game.code); socket.data.gameCode = game.code;
    if (typeof callback === 'function') callback({ ok: true, code: game.code, token: old.session });
    broadcast(game);
  });
  socket.on('select-role', (data, callback) => {
    const { game, player } = locate(socket);
    if (!game || game.status !== 'lobby') return fail(callback, 'Роль можно сменить только в лобби.');
    const role = data?.role === 'monster' ? 'monster' : 'survivor';
    if (role === 'monster' && monster(game) && player.role !== 'monster') return fail(callback, 'Роль убийцы уже занята.');
    if (role === 'survivor' && player.role !== 'survivor' && controllers(game).length >= 3) return fail(callback, 'Уже три игрока на стороне выживших.');
    if (player.role === role) {
      if (typeof callback === 'function') callback({ ok: true });
      return;
    }
    player.role = role; player.ready = false; player.character = role === 'monster' ? 'butcher' : null;
    addLog(game, `${player.name} выбрал сторону: ${role === 'monster' ? 'убийца' : 'выжившие'}.`);
    if (typeof callback === 'function') callback({ ok: true }); broadcast(game);
  });
  socket.on('select-character', (data, callback) => {
    const { game, player } = locate(socket);
    if (!game || game.status !== 'lobby') return fail(callback, 'Персонажа можно сменить только в лобби.');
    const catalog = player.role === 'monster' ? killerCatalog : survivorCatalog;
    if (typeof data?.character !== 'string' || !Object.hasOwn(catalog, data.character)) return fail(callback, 'Такого персонажа нет в базовом издании.');
    if (player.role === 'monster') {
      if (player.character !== data.character) { player.character = data.character; player.ready = false; }
    }
    else {
      const index = game.teamCharacters.indexOf(data.character);
      if (index >= 0) game.teamCharacters.splice(index, 1);
      else {
        if (game.teamCharacters.length >= 3) return fail(callback, 'В команде уже три героя. Снимите выбор с одного, чтобы выбрать другого.');
        game.teamCharacters.push(data.character);
      }
      for (const user of controllers(game)) user.ready = false;
    }
    if (typeof callback === 'function') callback({ ok: true }); broadcast(game);
  });
  socket.on('assign-hero', (data, callback) => {
    const { game, player } = locate(socket);
    if (!game || game.status !== 'lobby' || player.role !== 'survivor' || game.teamCharacters.length !== 3)
      return fail(callback, 'Распределять героев могут выжившие в лобби после выбора всей команды.');
    const { character, from, to, swap } = data || {};
    const owner = game.owners.get(character);
    const target = game.users.get(to);
    if (!owner || owner.id !== from || target?.role !== 'survivor' || target === owner ||
        (player !== owner && player !== target))
      return fail(callback, 'Распределение изменилось. Проверьте выбор героев.');
    const single = [...game.owners.values()].filter(user => user === owner).length === 1;
    if (single ? game.owners.get(swap) !== target : swap != null)
      return fail(callback, 'У каждого игрока должен остаться хотя бы один герой.');
    if (single) game.owners.set(swap, owner);
    game.owners.set(character, target);
    for (const user of controllers(game)) user.ready = false;
    if (typeof callback === 'function') callback({ ok: true });
    broadcast(game);
  });
  socket.on('set-variants', (data, callback) => {
    const { game, player } = locate(socket);
    if (!game || game.status !== 'lobby' || player.id !== game.hostId ||
        ![0,1,2,3,4].includes(data?.difficulty) || typeof data.plans !== 'boolean' || typeof data.crossroads !== 'boolean')
      return fail(callback, 'Варианты выбирает хозяин до старта.');
    game.difficulty = data.difficulty;
    game.plans = data.plans;
    game.crossroads = data.crossroads;
    for (const user of game.users.values()) user.ready = false;
    if (typeof callback === 'function') callback({ ok: true });
    broadcast(game);
  });
  socket.on('toggle-ready', (_data, callback) => {
    const { game, player } = locate(socket);
    if (!game || game.status !== 'lobby') return fail(callback, 'Сейчас нельзя сменить готовность.');
    player.ready = !player.ready;
    if (typeof callback === 'function') callback({ ok: true, ready: player.ready }); broadcast(game);
  });
  socket.on('start-game', (_data, callback) => {
    const { game, player } = locate(socket);
    startMatch(game,player,callback,_data?.ready === true);
  });
  // Fixed vocabulary and public room identifiers only. No tactics in competitive games.
  socket.on('sketch28',(data,ack)=>{
    const {game,player}=locate(socket);
    if(!player||player.role!=='survivor'||game.status!=='playing'||game.crossroads||
        !game.teamCharacters.includes(data?.hero)||!Array.isArray(data.path)||data.path.length>15||
        data.path.some((r,i)=>!roomIds.has(r)||i&&!neighbors[data.path[i-1]].includes(r)&&!passageExits[data.path[i-1]]?.includes(r))||
        !['move','search','repair','guard','cancel','request'].includes(data.task)||
        (data.task==='request'&&!Object.hasOwn(itemCatalog,data.item))||
        (!data.path.length&&!['request','cancel'].includes(data.task)))
      return fail(ack,'Проверьте героя и маршрут.');
    if(Date.now()<(socket.data.sketchAt||0))return fail(ack,'Подождите секунду.');
    socket.data.sketchAt=Date.now()+850;
    const revision=token().slice(0,12);
    game.draft29={revision,round:game.round};
    const message={revision,round:game.round,sender:player.name,hero:data.hero,path:data.path,task:data.task,
      item:data.task==='request'?itemCatalog[data.item].name:null};
    for(const u of game.users.values())if(u.role==='survivor'&&u.connected)io.to(u.id).emit('sketch28',message);
    if(typeof ack==='function')ack({ok:true});
  });
  socket.on('approve29',(revision,ack)=>{
    const {game,player}=locate(socket);
    if(!player||player.role!=='survivor'||game.status!=='playing'||game.crossroads||
        !game.draft29||game.draft29.round!==game.round||game.draft29.revision!==revision||
        socket.data.approved29===revision)return fail(ack,'План изменился или уже принят.');
    socket.data.approved29=revision;
    for(const u of game.users.values())if(u.role==='survivor'&&u.connected)
      io.to(u.id).emit('approve29',{revision,id:player.id,name:player.name});
    if(typeof ack==='function')ack({ok:true});
  });
  socket.on('crew-reminder',(id,ack)=>{
    const {game,player}=locate(socket);
    const target=game?.users.get(id);
    if(!player||player.role!=='survivor'||game.status!=='playing'||game.crossroads||
        !target||target===player||!target.connected||target.bot||target.role!=='survivor'||!canPoint(game,target))
      return fail(ack,'Сейчас напомнить нельзя.');
    if(Date.now()<(socket.data.remindAt||0))return fail(ack,'Подождите 20 секунд.');
    socket.data.remindAt=Date.now()+20000;
    io.to(target.id).emit('crew-reminder');
    if(typeof ack==='function')ack({ok:true});
  });
  require('./briefing')(socket,{locate,io,roomIds,neighbors,fail});
  socket.on('team-signal', (data, ack) => {
    const { game, player } = locate(socket);
    const path = data?.path;
    if (!player || player.role !== 'survivor' || game.status !== 'playing' || game.crossroads ||
        (data?.kind==='door'&&path?.length!==2) || !['door','go','help','danger','ammo','repair','noise','item','meet','reserve','remove','med34','wall34','look34','cancel'].includes(data?.kind) ||
        !Array.isArray(path) || path.length < 1 || path.length > (data.kind==='go'?15:6) ||
        path.some((id,i) => !roomIds.has(id) || (i && !neighbors[path[i-1]].includes(id) && !(data.kind==='go' && passageExits[path[i-1]]?.includes(id)))))
      return fail(ack, 'Укажите комнату или цепочку соседних комнат.');
    if (Date.now() < (socket.data.nextSignal || 0)) return fail(ack, 'Подождите секунду.');
    socket.data.nextSignal = Date.now() + 1000;
    const message = { sender: player.name, kind: data.kind, path, ...(data.plan34===true?{plan34:true}:{}) };
    for (const user of game.users.values()) {
      if (user.connected && user.role === 'survivor') io.to(user.id).emit('team-signal', message);
    }
    if (typeof ack === 'function') ack({ ok: true });
  });
  socket.on('game-pointer', data => sharePointer(socket, data));
  socket.on('game-action', (rawData, callback) => {
    const { game, player } = locate(socket); const data = rawData || {};
    performAction(game,player,data,callback);
  });
  socket.on('leave-game', (_data, callback) => {
    const { game, player } = locate(socket);
    if (game && player) {
      socket.leave(game.code); game.users.delete(player.id); addLog(game, `${player.name} покинул комнату.`);
      if (![...game.users.values()].some(p=>!p.bot)) { closeAudience(game); vault?.clear(game.code); games.delete(game.code); }
      else {
        if (game.hostId === player.id) closeAudience(game);
        if (game.hostId === player.id) game.hostId = [...game.users.values()].filter(p=>!p.bot).sort((a, b) => a.joinedAt - b.joinedAt)[0].id;
        if (game.status === 'playing' && (!game.crossroads || player.role === 'monster' || alive(game).some(hero => hero.controllerId === player.id))) endGame(game, player.role === 'monster' ? 'survivors' : 'monster', `${player.name} покинул партию. Победа присуждена противоположной стороне.`);
        broadcast(game);
      }
      socket.data.gameCode = null;
    }
    if (typeof callback === 'function') callback({ ok: true });
  });
  socket.on('disconnect', () => {
    const { game, player } = locate(socket); if (!game || !player) return;
    for(const u of game.users.values())delete u.approved; player.connected = false;
    council.resetVotes(game);
    player.disconnectedAt = Date.now();
    if (games.has(game.code)) broadcast(game);
  });
});

if(!process.env.MANOR_SIM)server.listen(PORT, HOST, () => console.log(`Шёпот за стеной: http://localhost:${PORT}`));
module.exports = { server, games, simulate };

function startMatch(game,player,callback,confirmHost = false){
    if (!game || game.hostId !== player.id || game.status !== 'lobby') return fail(callback, 'Только создатель комнаты может начать игру.');
    const killer = monster(game), teamControllers = controllers(game);
    if (game.crossroads && teamControllers.length !== 3) return fail(callback, 'Для «На распутье» нужны четыре игрока.');
    if (!killer || teamControllers.length < 1 || teamControllers.length > 3) return fail(callback, 'Нужны один убийца и 1–3 игрока на стороне выживших.');
    const participants = [...game.users.values()];
    const duel = confirmHost && participants.length === 2 && participants.every(p => !p.bot);
    if (!participants.every(p => p.connected && (p.ready || (duel && p === player)))) return fail(callback, 'Все игроки должны быть готовы и на связи.');
    if (game.teamCharacters.length !== 3 || new Set(game.teamCharacters).size !== 3) return fail(callback, 'Выберите ровно трёх разных выживших.');
    if (game.teamCharacters.some(id => !teamControllers.includes(game.owners.get(id))) ||
        teamControllers.some(user => ![...game.owners.values()].includes(user)))
      return fail(callback, 'Распределите героев между всеми выжившими.');
    if(game.lab && ([...game.users.values()].filter(p=>!p.bot).length!==1||game.difficulty||game.plans||game.crossroads))return fail(callback,'Для редактора нужны базовые правила.');
    if (duel) player.ready = true;
    game.sketch48={};game.plans47={};game.wait47=false;game.orders45={};game.roomJournal={};game.breaches={};game.tablePaused=false;council.resetVotes(game);
    game.doorDamage={};game.floorMarks={};game.finds=[];game.editing=!!game.lab;
    game.status = 'playing'; game.phase = 'survivors'; game.round = 1;
    game.killerDeck = makeKillerDeck(killer.character); game.killerDiscard = [];
    killer.position = secret; killer.hand = game.killerDeck.splice(0, 2); game.lastKnownKillerPosition = secret;
    game.players = new Map([[killer.id, killer]]);
    for (const user of teamControllers) { user.heroIds = []; user.activeHeroId = null; }
    game.teamCharacters.forEach(character => {
      const owner = game.owners.get(character);
      const hero = makeHero(character, owner.id);
      game.players.set(hero.id, hero);
      owner.heroIds.push(hero.id); if (!owner.activeHeroId) owner.activeHeroId = hero.id;
    });
    game.matchId=token();game.disclosed43=[];
    startReport(game);
    setupVariants(game, killer);
    addLog(game, `${killerCatalog[killer.character].name} вышел на охоту. Выжившие: ${survivors(game).map(p => characterName(p)).join(', ')}.`, 'danger');
    if (typeof callback === 'function') callback({ ok: true }); broadcast(game);
}
// Evaluate legal alternatives against the position before a successful action.
// Only the completed report receives these notes. No future cards or dice are inspected.
function decisionNote(game,h,d){
 if(game.simulation||!game.report||!h||h.role!=='survivor')return;
 const has=k=>h.inventory.some(c=>c.kind===k);
 const note=(kind,text)=>({kind,text,step:game.report.events.length,hero:h.id,room:h.position});
 if(d.type==='choose-supply'){
   const missed=game.supplyChoices.find((c,i)=>i!==Number(d.choice)&&c.kind==='map');
   if(missed)return note('item','При раздаче можно было взять план здания для Сада'+(h.inventory.length>=maxSlots(h)?', заменив предмет в полном рюкзаке.':'.'));
 }
 if(d.type==='resolve-search'&&!d.keep&&h.pendingSearch?.kind==='map')
   return note('item','План здания можно было оставить для побега через Сад. Для выхода также нужны ключи.');
 if(d.type==='resolve-search'&&!d.keep&&h.pendingSearch?.kind==='key')
   return note('item','Ключ можно было взять без замены предмета. Он не занимает место.');
 if(d.type==='resolve-attack'){
   const gear=h.inventory.filter(c=>c.defense&&(c.kind!=='ammo'||has('revolver')));
   const best=gear.sort((a,b)=>b.defense-a.defense)[0];
   const used=gear.find(c=>c.uid===d.defenseItemId);
   if(best&&best.defense>(used?.defense||0))
     return note('defense',best.name+' давал больше защиты. Разница +'+(best.defense-(used?.defense||0))+' при том же броске.');
 }
 if(game.phase!=='survivors')return;
 if(d.type==='exchange'){
   const item=h.inventory.find(v=>v.uid===d.itemId);
   const target=alive(game).find(v=>v.id===d.targetId);
   if(item&&target){
     const offers=k=>target.inventory.some(c=>c.kind===k);
     const pair=item.kind==='ammo'?'revolver':item.kind==='revolver'?'ammo':null;
     if(pair&&has(pair)&&!offers(pair)&&h.inventory.filter(c=>c.kind===item.kind).length===1)
       return note('trade','Передача разделила револьвер и патроны. Сохранить +4 можно было, оставив обе карты у одного героя.');
     if(item.kind==='lantern'&&h.character==='sofia'&&passageExits[h.position]?.length)
       return note('trade','Перед передачей фонаря София могла воспользоваться тайным проходом без основного действия. Тогда для обмена потребовалась бы новая встреча.');
     if(item.kind==='toolbox'&&h.character==='johnson'&&game.radio.progress<3&&!game.radio.complete)
       return note('trade','Ящик у Джонсона даёт три шестерёнки вместо двух. Альтернатива — оставить ящик инженеру.');
   }
 }
 if(d.type==='finish-free'){
   if(has('sedative')&&h.fear)return note('ability','Можно было снять страх транквилизатором до конца хода.');
   if(h.character==='sofia'&&has('lantern')&&passageExits[h.position]?.length)
     return note('ability','София с фонарём могла пройти в '+roomName(passageExits[h.position][0])+' дополнительным действием.');
   if(!game.crossroads){
     const ally=alive(game).find(a=>a!==h&&a.position===h.position&&a.inventory.length<maxSlots(a)&&
       (has('ammo')&&!has('revolver')&&a.inventory.some(i=>i.kind==='revolver')||
        has('revolver')&&!has('ammo')&&a.inventory.some(i=>i.kind==='ammo')));
     if(ally)return note('trade','В этой комнате '+characterName(ally)+' мог получить комплект для защиты +4. Передача не требует основного действия.');
   }
   if(has('adrenaline')&&neighbors[h.position].some(id=>!game.barricades.has(edgeId(h.position,id))))
     return note('ability','Оставался дополнительный переход с адреналином. Сохранить карту тоже можно.');
 }
 if(d.type!=='move'||!roomIds.has(d.roomId))return;
 if(h.position===radio&&!game.radio.complete&&!game.radio.repairedThisRound&&!h.acted&&
    (game.killerHidden||monster(game).position!==radio)){
   const gears=Math.min(5-game.radio.progress,1+Number(h.skill==='mechanic')+Number(game.reward==='signal'));
   return note('repair','Вместо ухода из С1 был доступен ремонт. Передатчик · '+game.radio.progress+' → '+(game.radio.progress+gears)+' из 5. Ремонт мог создать шум.');
 }
 const limit=h.character==='william'?3:2;
 if(game.crossroads?h.keys>=3:game.keysFound>=5){
   const map=game.crossroads?has('map'):alive(game).some(p=>p.inventory.some(c=>c.kind==='map'));
   const choices=(map?[entrance,secret]:[entrance]).map(id=>pathBetween(game,h.position,id,limit)).filter(Boolean);
   if(!choices.some(path=>path.at(-1)===d.roomId)&&choices.length){
     const path=choices.sort((a,b)=>a.length-b.length)[0];
     if(path.length>1)return note('route','До выхода можно было дойти за этот ход. '+path.map(roomName).join(' → ')+'. Условия проверяются в начале раунда.'+(game.crossroads?'':' Для побега нужна вся команда.'));
   }
 }
 if(h.character==='william'&&d.route?.length===4&&!game.flare){
   const quiet=pathBetween(game,h.position,d.roomId,2);
   if(quiet)return note('route','До той же цели был тихий путь без третьего шага. '+quiet.map(roomName).join(' → ')+'.');
 }
 if(h.character==='sofia'&&passageExits[h.position]?.includes(d.roomId)&&has('lantern'))
   return note('ability','Тайный ход с фонарём позволял Софии сохранить основное действие.');
}
function performAction(game,player,data,callback){
    if (!game || !player || game.status !== 'playing') return fail(callback, 'Игра не идёт.');
    if (paused(game)) return fail(callback,game.tablePaused?'Партия на паузе.':'Пауза до возвращения игроков.');
    if(game.editing)return fail(callback,'Настройте сценарий.');
    // Record accepted choices missing from the public log. Never store raw socket payloads.
    const savePoint=branches.capture(game,player,data,token);
    const reply = callback, round = game.round;
    const actorId = data.type === 'skill' ? data.heroId : data.type === 'resolve-amulet' ?
      game.pendingAmulet?.targetId : player.activeHeroId;
    const actor = player.role === 'monster' ? player : game.players.get(actorId);
    const choice = game.supplyChoices?.[data.choice];
    const receiver=game.players.get(game.equipmentTargetId)||actor;
    const spent=data.type==='resolve-attack'?data.defenseItemId:data.type==='resolve-amulet'&&data.use?game.pendingAmulet?.itemId:data.type==='use-item'?data.itemId:null;
    const review=decisionNote(game,data.type==='choose-supply'?receiver:actor,data);
    const used36=!game.simulation&&spent&&actor?.inventory?.find(c=>c.uid===spent)?.name;
    const event36=game.report?.events.length;
    const offeredCards=[...game.supplyChoices];
    const offered = game.supplyChoices.map(c => c.name).join(', ');
    const found = actor?.pendingSearch;
    const payment = player.hand?.filter(c => Array.isArray(data.paymentIds) && data.paymentIds.includes(c.uid));
    callback = result => {
      if(result?.ok)savePoint?.();
      if (result?.ok && game.report && actor) {
        if(spent)for(const f of game.finds||[])if(f.uid===spent)f.used=true;
        const record=(c,h,kept)=>(game.finds??=[]).push({round,room:h.position,event50:Math.max(0,game.report.events.length-(game.status==='ended'?1:0)),hero:characterName(h),uid:c.uid,name:c.name,kind:c.kind,kept});
        if(data.type==='resolve-search'&&found)record(found,actor,!!data.keep);
        if(data.type==='choose-supply')for(const c of offeredCards)record(c,receiver,c===choice);
        if(!game.study35){
          const labels = {
            'resolve-search': (data.keep ? 'Получено' : 'Сброс') + ' · ' + found?.name,
            'choose-supply': 'Раздача (' + offered + ') · ' + (choice?.name || 'Всё сброшено'),
            'resolve-amulet': data.use ? 'Использован амулет' : 'Отказ от амулета',
            'play-card': payment?.length ? 'Оплата · ' + payment.map(c => c.name).join(', ') : '',
            skill: (actor.role === 'monster' ? killerSkills : heroSkills)[data.skill],
            'choose-equipment-target': 'Открыты карты · ' + game.supplyChoices.map(c => c.name).join(', '),
            'finish-free': 'Ход героя завершён',
            plan: result.message || 'Решение по плану',
            'level-barricade': data.type === 'level-barricade' ? 'Баррикада · ' + roomName(data.fromId) + ' — ' + roomName(data.roomId) : '',
            'choose-reveal-target':result.message,
            'panic-wound': result.message, 'wild-repeat': result.message, 'ghost-search': result.message
          };
          const description = labels[data.type];
          if (description && Object.hasOwn(labels,data.type)) {
            const owner = data.type === 'choose-supply' || data.type === 'choose-equipment-target' ? game.players.get(game.equipmentTargetId) : actor;
            const entry = {round, audience:actor.role==='monster'?'monster':'survivors', step:game.report.routes.length, text:characterName(owner || actor) + ' · ' + description};
            if (data.type==='choose-supply') {
              entry.loot=true;entry.actor=receiver.id;entry.room=receiver.position;
              entry.discarded=offeredCards.filter(c=>c!==choice).map(c=>c.name);
              entry.offeredMap=offeredCards.some(c=>c.kind==='map');
            }
            if (data.type==='resolve-search' && found) {
              entry.loot=true;entry.actor=actor.id;entry.room=actor.position;
              entry.found=found.kind;
              if (!data.keep) entry.discarded=[found.name];
            }
            if (game.status === 'ended') game.report.events.splice(-1,0,entry);
            else game.report.events.push(entry);
          }
        }
      }
      if(result?.ok&&used36&&game.report?.events[event36])Object.assign(game.report.events[event36],{spent36:used36,user37:actor.id});
      if(result?.ok&&actor?.role==='survivor'&&game.orders45?.[actor.id]?.round===game.round&&actor.acted)
        delete game.orders45[actor.id];
      if(result?.ok&&review&&game.report?.events[review.step])game.report.events[review.step].review=review;
      if (typeof reply === 'function') reply(result);
    };
    if (game.phase === 'skills') return chooseSkill(game, player, data, callback);
    if (game.phase === 'plans') return choosePlan(game, player, data, callback);
    if (game.crossroads && player.role === 'survivor' && !alive(game).some(hero => hero.controllerId === player.id))
      return fail(callback, 'Вы наблюдаете за партией.');
    if (game.maniacBarricades && player.role !== 'monster' && !game.pendingAmulet) return fail(callback, 'Маньяк размещает баррикады четвёртого уровня.');
    if (game.pendingAmulet) {
      const { targetId, itemId, amount, source, cause } = game.pendingAmulet;
      const target = game.players.get(targetId);
      if (data.type !== 'resolve-amulet' || player.id !== target.controllerId || typeof data.use !== 'boolean') {
        return fail(callback, 'Дождитесь решения раненого героя.');
      }
      game.pendingAmulet = null;
      if (data.use) {
        game.itemDiscard.push(removeItem(target, itemId));
        addLog(game, `${target.name} показал амулет и предотвратил ранение.`, 'good');
      } else wound(game, target, amount, source, cause, false);
      if (typeof callback === 'function') callback({ ok: true });
      broadcast(game); return;
    }
    if ([data.roomId, data.fromId, data.secondRoomId].some(id => id !== undefined && !roomIds.has(id))) {
      return fail(callback, 'Выберите локацию на поле.');
    }
    if (data.relocateEdges !== undefined && (!Array.isArray(data.relocateEdges) || data.relocateEdges.some(edge => !validEdges.has(edge)))) {
      return fail(callback, 'Выберите проходы с баррикадами на поле.');
    }
    if (player.role === 'monster') handleMonsterAction(game, player, data, callback);
    else {
      if (data.type === 'select-hero') {
        const hero = game.players.get(data.heroId);
        if (!hero || hero.controllerId !== player.id) return fail(callback, 'Этим героем управляет другой игрок.');
        if (game.phase === 'survivors' && game.actingHeroId && player.heroIds.includes(game.actingHeroId) && hero.id !== game.actingHeroId) return fail(callback, 'Сначала завершите ход активного героя.');
        const current = game.players.get(player.activeHeroId);
        if (current?.pendingSearch && current.id !== hero.id) return fail(callback, 'Сначала решите судьбу найденной карты.');
        player.activeHeroId = hero.id;
        if (typeof callback === 'function') callback({ ok: true, message: `Активный герой: ${hero.name}.` });
        broadcast(game); return;
      }
      if (data.type === 'choose-equipment-target' && game.phase === 'equipment-target') {
        const target = alive(game).find(hero => hero.id === data.targetId);
        if (!target) return fail(callback, 'Выберите одного из трёх героев.');
        game.equipmentTargetId = target.id; game.phase = 'equipment';
        game.supplyChoices = game.equipmentDeck.splice(0, Math.min(2, game.equipmentDeck.length));
        focusHero(game, target.id);
        addLog(game, `Экипировка предназначена: ${target.name}.`, 'neutral', 'survivors');
        if (typeof callback === 'function') callback({ ok: true, message: `Теперь выберите карту для ${target.name}.` });
        broadcast(game); return;
      }
      if (data.type === 'choose-defender' && game.pendingAttack) {
        if (!game.pendingAttack.targetIds.includes(data.targetId)) return fail(callback, 'Этот герой уже защитился или не участвует в столкновении.');
        game.pendingAttack.targetIds = [data.targetId, ...game.pendingAttack.targetIds.filter(id => id !== data.targetId)];
        focusHero(game, data.targetId);
        if (typeof callback === 'function') callback({ ok: true, message: `${game.players.get(data.targetId).name} защищается первым.` });
        broadcast(game); return;
      }
      if (data.type === 'resolve-attack' && game.pendingAttack) {
        const target = game.players.get(game.pendingAttack.targetIds[0]);
        if (!target || target.controllerId !== player.id) return fail(callback, 'Защиту бросает игрок, управляющий выбранным героем.');
        resolveAttack(game, callback, target, data); broadcast(game); return;
      }
      if (game.phase === 'equipment' && data.type === 'choose-supply' && player.heroIds.includes(game.equipmentTargetId)) player.activeHeroId = game.equipmentTargetId;
      const hero = game.players.get(player.activeHeroId);
      if (!hero || hero.controllerId !== player.id) return fail(callback, 'Сначала выберите своего активного героя.');
      if (data.actorId && data.actorId !== hero.id) return fail(callback, 'Активный герой сменился. Выберите действие ещё раз.');
      const survivorTurn = game.phase === 'survivors';
      if (survivorTurn && game.actingHeroId && game.actingHeroId !== hero.id) return fail(callback, 'Сначала завершите ход другого героя.');
      const usedItem = hero.inventory.find(card => card.uid === data.itemId);
      handleSurvivorAction(game, hero, data, result => {
        if (result.ok && survivorTurn && game.phase === 'survivors') {
          game.actingHeroId = hero.id;
          if (!['finish-free', 'resolve-search'].includes(data.type)) {
            game.survivorActionCount = (game.survivorActionCount || 0) + 1;
            const label = { move: 'Перемещение', search: 'Поиск', repair: 'Ремонт', exchange: 'Обмен', loot: 'Подбор', 'give-key': 'Передача ключа', 'clear-fear': 'Снять страх',
              'use-item': usedItem?.name, 'secret-step': 'Тайный проход', unbarricade: 'Снять баррикаду', 'marco-resource': 'Возврат предмета' }[data.type];
            const effect = data.type === 'use-item' ? usedItem?.kind : data.type;
            if(['axe','unbarricade','search'].includes(effect))markFloor(game,hero.position,effect==='search'?'drawer':'wood');
            addLog(game, `Раунд ${game.round} · Действие ${game.survivorActionCount} · ${hero.name} — ${label}. ${result.message || ''}`, 'neutral', 'survivors', survivorSounds[effect], hero.id);
            if(!game.study35&&usedItem&&data.type==='use-item')game.log[0].prop29=usedItem.kind;
          }
          advanceSurvivors(game,data.stay50===true?player:undefined);
          if (hero.freeDone || game.phase !== 'survivors') game.actingHeroId = null;
        }
        if (typeof callback === 'function') callback(result);
      });
    }
    broadcast(game);
}
function project(game,player,movement){
    const isMonster = player.role === 'monster';
    const killer = monster(game);
    const activeHero = game.players.get(player.activeHeroId);
    const amuletTarget = game.players.get(game.pendingAmulet?.targetId);
    const actors = game.status === 'lobby' ? [] : [killer, ...survivors(game)].filter(Boolean);
    const others = actors.map(p => ({
      id: p.id, controllerId: p.controllerId || null, name: p.name, role: p.role, character: p.character, characterName: characterName(p),
      ready: p.ready, connected: p.role === 'survivor' ? game.users.get(p.controllerId)?.connected !== false : p.connected,
      escaped: Boolean(p.escaped),
      ...(!isMonster ? { keys: p.keys || 0, silent: p.skill === 'silent', skill: heroSkills[p.skill], spent: p.spent } : {}),
      ...(!isMonster&&p.role==='survivor'&&(!game.crossroads||p.controllerId===player.id)?{
        outlook:defenseStats(game,p),choosing:!!p.pendingSearch
      }:{}),
      hp: p.hp, fear: p.fear, maxSlots: !isMonster && p.role === 'survivor' ? maxSlots(p) : null,
      ...(!isMonster ? { acted: p.acted, freeDone: p.freeDone, escapeAvailable: p.escapeAvailable } : {}),
      ...(isMonster ? { handCount: p.role === 'monster' ? p.hand?.length || 0 : undefined } : { inventory: p.inventory.map(publicItem) }),
      ...(p.role === 'monster' ? { position: game.status === 'ended' || isMonster || !game.killerHidden ? p.position : null }
        : isMonster && game.status !== 'ended' ? {} : { position: p.position })
    }));
    const lobbyPlayers = game.study35?[]:[...game.users.values()].map(user => {
      const characters = game.teamCharacters.filter(id => game.owners.get(id) === user);
      return {
        characters, bot:user.bot||0,proxy:!!user.proxy, pointing: canPoint(game, user),
        id: user.id, name: user.name, role: user.role, ready: user.ready, connected: user.connected,
        character: user.role === 'monster' ? user.character : characters[0],
        characterName: user.role === 'monster' ? killerCatalog[user.character]?.name : characters.map(id => survivorCatalog[id].name.split(' ')[0]).join(' · ') || 'Нет героя'
      };
    });
    const view = {
      breaches:isMonster?game.breaches:undefined,
      doorDamage:isMonster?undefined:game.doorDamage,
      roomJournal:isMonster?undefined:game.roomJournal,
      floorMarks:isMonster?undefined:game.floorMarks,
      chapter:game.chapter,trial:game.trial,tasks:!isMonster&&!game.crossroads?game.tasks:undefined,
      waiting47:!!game.wait47,lab:!!game.lab,editor:game.editing&&game.hostId===player.id?labView(game):null,approved:!!player.approved,
      finds:game.study35||isMonster||game.crossroads?[]:(game.finds||[]).map(f=>{
        const owner=survivors(game).find(h=>h.inventory.some(i=>i.uid===f.uid));
        return {round:f.round,hero:f.hero,name:f.name,status:!f.kept?'Пропущено':f.kind==='key'?'Подобран':owner?characterName(owner):f.used?'Использовано':'Сброшено'};
      }),
      ...variantView(game, player, killer),
      pauseVote:council.pauseView(game,player),
      canTrade:!isMonster&&!game.crossroads&&game.status==='playing'&&council.canTrade(game),
      paused:paused(game), matchId:game.matchId,
      watch:game.hostId===player.id ? game.watch : undefined,
      audience:game.watch?.side,
      code: game.code, hostId: game.hostId, status: game.status, phase: game.phase,
      round: game.round, players: others, lobbyPlayers,
      youId: isMonster ? player.id : activeHero?.id || player.id,
      controllerId: player.id, controllerName: player.name, controlledIds: [...player.heroIds],
      actingHeroId: isMonster ? null : game.actingHeroId || null,
      teamCharacters: [...game.teamCharacters], equipmentTargetId: isMonster ? null : game.equipmentTargetId,
      pendingHandDiscard: isMonster && game.pendingHandDiscard,
      awaitingAmulet: Boolean(amuletTarget),
      pendingAmulet: !isMonster && amuletTarget ? { targetId: amuletTarget.id, controllerId: amuletTarget.controllerId } : null,
      keysFound: game.crossroads ? activeHero?.keys || 0 : game.keysFound, keysRequired: game.crossroads ? 3 : 5,
      radio: isMonster && !game.radio.complete ? { progress: null, complete: false, countdown: null, repairedThisRound: false } : { ...game.radio },
      winner: game.winner, endReason: game.endReason,
      digest: (game.digest||game.log.slice().reverse())
        .filter(e=>e.audience==='all'||e.audience===(isMonster?'monster':'survivors'))
        .map(e=>({round:e.round,text:e.text,sound:e.sound,room:isMonster?e.room:e.teamRoom||e.room})),
      ...(!isMonster&&!game.crossroads&&!game.study35?{orders45:game.orders45||{},plans47:game.plans47||{},sketch48:game.sketch48||{}}:{}),
      nextTasks: !isMonster&&!game.crossroads?game.nextTasks:undefined,
      log: game.log.filter(entry => entry.audience === 'all' || entry.audience === (isMonster ? 'monster' : 'survivors')),
      barricades: [...game.barricades.keys()], barricadeDetails: [...game.barricades].map(([edge, owner]) => ({ edge, owner })),
      barricadeSupply: { survivors: 7 - barricadeCount(game, 'survivors'), monster: 7 - barricadeCount(game, 'monster') },
      traps: isMonster ? [] : [...game.traps], killerHidden: game.killerHidden,
      killerPosition: game.status === 'ended' || isMonster || !game.killerHidden ? killer?.position ?? null : null,
      lastKnownKillerPosition: game.lastKnownKillerPosition,
      ...(!isMonster&&game.status==='playing'?{teamNoise:game.teamNoise||[]}:{}),
      ...(isMonster?{disclosed43:game.disclosed43||[]}:{}),
      noises: !isMonster || game.phase === 'monster' ? game.noises.map(n => ({ ...n })) : [],
      flare: game.flare, pendingSearch: !isMonster ? publicItem(activeHero?.pendingSearch) : null,
      supplyChoices: !isMonster && game.phase === 'equipment' ? game.supplyChoices.map(publicItem) : [],
      ...(isMonster?{huntDeck46:game.killerDeck?.length||0}:{}),
      searchCardsLeft: isMonster ? null : game.searchDeck.length,
      discardCount: isMonster||game.crossroads ? null : game.itemDiscard.length,
      equipmentCardsLeft: isMonster ? null : game.equipmentDeck.length,
      marcoChoices: !isMonster && activeHero?.character === 'marco' ? [...new Set(game.itemDiscard.filter(card => ['adrenaline', 'sedative'].includes(card.kind)).map(card => card.kind))] : [],
      killerActions: game.killerActions, hadCollision: isMonster && Boolean(game.hadCollision), powerPlayed: game.powerPlayed, killerStrength: killer ? strength(game, Boolean(game.pendingAttack)) : 0, killerLevel: game.killerLevel,
      killerCharacter: killer?.character, killerName: killer ? characterName(killer) : null,
      killerLevels: killer ? killerCatalog[killer.character].levels : [],
      hand: isMonster ? (player.hand || []).map(card => ({ ...card, type: card.kind === 'roar' && game.killerLevel >= 4 ? 'instant' : card.type })) : [],
      instinct: isMonster ? game.instinct : null, lastCombat: isMonster && game.lastCombat && game.status !== 'ended' ? { ...game.lastCombat, skill:undefined, shelter:undefined } : game.lastCombat,
      defenseStats: !isMonster && game.pendingAttack?.targetIds.length
        ? defenseStats(game, game.players.get(game.pendingAttack.targetIds[0])) : null,
      pendingAttack: game.pendingAttack ? { targetIds: [...game.pendingAttack.targetIds], targetNames: game.pendingAttack.targetIds.map(id => game.players.get(id)?.name), currentTargetId: game.pendingAttack.targetIds[0], bonus: game.attackBonus } : null,
      pendingRevealTarget: isMonster && game.pendingRevealTarget ? alive(game).map(p => ({ id: p.id, name: p.name })) : null,
      ghostSearchOffer: isMonster && game.ghostSearchOffer, wildRepeatAvailable: isMonster && game.wildRepeatAvailable,
      panicOffer: isMonster && game.panicOffer ? game.players.get(game.panicOffer)?.name : null,
      maniacBarricades: game.maniacBarricades
    };
    if (movement && game.status === 'playing') {
      const { actor, route } = movement;
      const hunter = actor.role === 'monster';
      if (hunter ? isMonster || !game.killerHidden : !isMonster) {
        view.movement = { piece: hunter ? 'killer' : actor.id, route };
      }
    }
    if (game.status === 'ended' && game.report) {
      const { actors, routes, seconds, events } = game.report;
      const outcome={keys:game.keysFound,gears:game.radio.progress,countdown:game.radio.countdown,
        team:survivors(game).map(p=>({id:p.id,hp:p.hp,escaped:!!p.escaped,room:p.position})),
        finds:(game.finds||[]).map(({name,kind,kept,used,hero,room,round,event50})=>({name,kind,kept,used:!!used,hero,room,round,event50}))};
      outcome.finalBags=survivors(game).map(p=>({id:p.id,items:p.inventory.map(c=>c.name)}));
      outcome.remaining={search:game.searchDeck.map(c=>c.name),equipment:game.equipmentDeck.map(c=>c.name)};
      outcome.missed=(game.finds||[]).filter(f=>!f.kept).map(f=>({name:f.name,round:f.round}));
      outcome.mapOwners=survivors(game).filter(p=>p.inventory.some(c=>c.kind==='map')).map(characterName);
      view.series39=series39(game);
      view.report = { actors, routes, seconds, events, sounds:game.report.sounds||[], outcome, fork:branches.finish(game) };
    }
    return view;
}
const {decide}=require('./bot');
const botTimers=new WeakMap();
function botSeat(role,level,character,offlineId) {
  const seat=makePlayer({id:'cpu-'+(offlineId||token().slice(0,10))},role==='monster'?'Бот · охотник':'Бот · команда',role);
  seat.bot=level;seat.ready=true;
  if(role==='monster')seat.character=character;
  return seat;
}
function nextBot(game) {
  const users=[...game.users.values()];
  if(users.some(u=>!u.bot && !u.proxy && canPoint(game,u))) return;
  return users.find(u=>(u.bot || u.proxy) && canPoint(game,u));
}
function botStep(game) {
  const player=nextBot(game);
  if(!player)return;
  const view=project(game,player);
  if(game.simulation&&player.role==="survivor")view.priority39=game.priority39;
  const action=decide(view,player.bot||2,player.botMemory??={});
  if(!action) return {error:'Нет решения '+game.phase};
  let result;
  game.botSteps=(game.botSteps||0)+1;
  performAction(game,player,action,r=>result=r);
  if(!result?.ok && game.status==='playing') {
    if(game.simulation)return {error:action.type+' '+result?.error};
    const fallback=player.role==='monster'?{type:'end-turn'}:{type:'finish-free'};
    performAction(game,player,fallback,r=>result=r);
  }
  return result;
}
function scheduleBot(game) {
  clearTimeout(botTimers.get(game));
  if(game.status!=='playing'||paused(game)||game.editing||!nextBot(game))return;
  botTimers.set(game,setTimeout(()=>{
    if(games.get(game.code)!==game||paused(game)||game.editing||game.status!=='playing')return;
    const r=botStep(game);
    if(r && !r.ok) {
      clearTimeout(botTimers.get(game));
      for(const seat of game.users.values()) if(!seat.bot)io.to(seat.id).emit('cpu-error',r.error);
    }
  },game.fastBots?220:920).unref());
}
function labView(game) {
  return {round:game.round,keys:game.keysFound,progress:game.radio.progress,level:game.killerLevel,
    walls:[...game.barricades.keys()], items:Object.fromEntries(Object.entries(itemCatalog).filter(([id])=>id!=='key').map(([id,c])=>[id,c.name])),
    cards:Object.fromEntries(killerDeckLists[monster(game).character].map(([id])=>[id,killerCatalogCards[id].name])),
    pieces:[...game.players.values()].map(p=>({id:p.id,name:characterName(p),position:p.position,hp:p.hp,fear:p.fear,slots:p.role==='monster'?5:maxSlots(p),
      bag:(p.role==='monster'?p.hand:p.inventory).map(c=>c.kind)}))};
}
function applyLab(game,d) {
  const valid=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
  if(!valid(d.round,1,100)||!valid(d.keys,0,5)||!valid(d.progress,0,5)||!valid(d.level,1,5)||
     !Array.isArray(d.walls)||d.walls.length>7||d.walls.some(e=>!validEdges.has(e))||
     !Array.isArray(d.pieces)||d.pieces.length!==4||new Set(d.pieces.map(p=>p?.id)).size!==4) return false;
  const spec=labView(game);
  for(const row of d.pieces) {
    const p=game.players.get(row?.id);
    if(!p||!roomIds.has(row.position)||!Array.isArray(row.bag))return false;
    const killer=p.role==='monster';
    if(!killer && (!valid(row.hp,1,2)||!valid(row.fear,0,2)))return false;
    if(row.bag.length>(killer?5:maxSlots(p)) ||row.bag.some(k=>typeof k!=='string'||!Object.hasOwn(killer?spec.cards:spec.items,k)))return false;
  }
  for(const row of d.pieces) {
    const p=game.players.get(row.id); p.position=row.position;
    if(p.role==='monster')p.hand=row.bag.map(killerCard);
    else {p.hp=row.hp;p.fear=row.fear;p.inventory=row.bag.map(item);}
  }
  game.round=d.round;game.keysFound=d.keys;game.killerLevel=d.level;
  game.barricades=new Map(d.walls.map(e=>[e,'survivors']));
  game.radio.progress=d.progress;game.radio.complete=d.progress===5;game.radio.countdown=game.radio.complete?5:null;
  game.lastKnownKillerPosition=monster(game).position;
  game.editing=false;startReport(game);addLog(game,'Учебный сценарий. Раунд '+d.round+'.');
  return true;
}
// Practice presets share the regular rules and are isolated from network lobbies.
// Practice uses the normal turn resolver. The objectives only inspect settled actions.
const chapters=[
 {title:'Пробуждение',goal:'Переместитесь и завершите поиск одним героем.',hunter:'maniac',pos:['k1','k1','k1']},
 {title:'Первый шёпот',goal:'Переживите столкновение с Призраком. Привлеките его шумом.',hunter:'ghost',pos:['k2','s1','k1'],enemy:'k2',bag:['sword','whiskey']},
 {title:'Запертая дверь',goal:'Найдите пятый ключ. Начните с поиска в Галерее.',hunter:'maniac',pos:['k2','k3','s2'],keys:4},
 {title:'Последний сигнал',goal:'Завершите ремонт передатчика в Гостиной.',hunter:'ghost',pos:['s1','k3','k1'],gear:2,bag:['toolbox']},
 {title:'Охота',goal:'Доживите всей командой до четвёртого раунда.',hunter:'butcher',pos:['k2','s2','z4'],enemy:'s4',level:3},
 {title:'Тёмный сад',goal:'Сбегите через Сад с планом здания и пятью ключами.',hunter:'butcher',pos:['s5','s4','z3'],keys:5,bag:['map','lantern'],enemy:'k1'},
 {title:'Последняя ночь',goal:'Победите опытного Маньяка всей командой.',hunter:'maniac',pos:['k1','k1','k1'],level:3}
];
function evaluateChapter(game){
 const t=game.chapter;
 if(!t||t.result)return;
 const aliveAll=survivors(game).length===3&&survivors(game).every(h=>h.hp>0);
 const win=aliveAll&&[
   ()=>game.report.actors.some(a=>a.id!=='killer'&&a.steps&&a.finds&&!game.players.get(a.id).pendingSearch),
   ()=>game.report.events.some(e=>e.combat)&&!game.pendingAttack&&!game.pendingAmulet,
   ()=>game.keysFound>=5,()=>game.radio.complete,()=>game.round>=4,
   ()=>game.winner==='survivors'&&/в Саду/.test(game.endReason),
   ()=>game.winner==='survivors'
 ][t.index]();
 if(win)t.result='won';
 else if(game.status==='ended')t.result='lost';
}
const trials={
 walk43:{title:'Первый шаг',goal:'Выберите Анну, перемещение и Галерею К2.',hunter:'maniac',pos:['k1','k1','k1']},
 find43:{title:'Следы в Галерее',goal:'Анной обыщите К2 и оставьте найденную карту.',hunter:'ghost',pos:['k2','k1','k1']},
 guard43:{title:'Лицом к лицу',goal:'Защититесь мечом Анны. Задание учитывает выбор, а не удачу на кубиках.',hunter:'ghost',pos:['k2','k1','s1'],enemy:'k2',bag:['sword']},
 saw43:{title:'Мясник · рёв',goal:'Сыграйте «Рёв бензопилы». Оплатите двумя другими картами и выберите К2, откуда донёсся шум.',hunter:'butcher',hunt:['roar','block','sense'],pos:['k2','s3','z3'],enemy:'k1'},
 flight43:{title:'Призрак · полёт',goal:'Сыграйте «Мимолётный ужас» через К2 в Библиотеку К5. Напугайте Анну на пути.',hunter:'ghost',hunt:['fleeting','sense'],pos:['k2','s3','z3'],enemy:'k1'},
 trace43:{title:'Маньяк · чутьё',goal:'Сыграйте «Методичный поиск». Оплатите его другой картой и проверьте пару К1 и К2.',hunter:'maniac',hunt:['methodical','sense'],pos:['k2','s3','z3'],enemy:'k1'},
 wall39:{title:'Взаперти',goal:'Анной перекройте любой проход у Холла.',hunter:'maniac',pos:['k1','s1','k2'],bag:['barricade']},
 axe39:{title:'Прорубить путь',goal:'Анной снимите доски топором, сохранив основное действие.',hunter:'butcher',pos:['k1','s1','k2'],bag:['axe'],walls:['k1|k2']},
 tunnel39:{title:'Сквозь стену',goal:'Примените фонарь Анны для перехода из С1 в З2.',hunter:'ghost',pos:['s1','s4','k2'],bag:['lantern']},
 pair39:{title:'Одна обойма',goal:'Передайте патроны от Анны Уильяму, у которого есть револьвер.',hunter:'maniac',pos:['k1','k1','k2'],bag:['ammo']},
 radio:{title:'Последний импульс',goal:'Закончите ремонт передатчика за первый раунд.',hunter:'ghost',pos:['s1','k2','s4'],gear:3,bag:['toolbox']},
 gate:{title:'Пять ключей',goal:'В начале второго раунда сбегите через Холл всей командой.',hunter:'maniac',pos:['k2','k3','s2'],keys:5},
 garden:{title:'Тайный выход',goal:'В начале второго раунда сбегите через Сад с планом здания.',hunter:'butcher',pos:['s5','s4','z3'],keys:5,bag:['map','lantern']},
 aid:{title:'Полевой врач',goal:'Вылечите Анну аптечкой Марко за первый раунд.',hunter:'ghost',pos:['k1','s1','k1']}
};
function evaluateTrial(game){
 const t=game.trial;
 if(!t||t.result)return;
 const anna=game.players.get('hero-anna');
 const win=t.id==='walk43'?anna.position==='k2':
   t.id==='find43'?anna.inventory.some(c=>c.kind==='axe'):
   t.id==='guard43'?game.lastCombat?.used.some(n=>/меч/i.test(n)):
   t.id==='saw43'?anna.hp===1&&monster(game).position==='k2':
   t.id==='flight43'?anna.fear>0&&monster(game).position==='k5'&&game.powerPlayed:
   t.id==='trace43'?t.pair43:
   t.id==='wall39'?game.barricades.size>0:
   t.id==='axe39'?!game.barricades.size&&!anna.acted&&!anna.inventory.some(c=>c.kind==='axe'):
   t.id==='tunnel39'?anna.position==='z2':
   t.id==='pair39'?['ammo','revolver'].every(k=>game.players.get('hero-william').inventory.some(c=>c.kind===k)):
   t.id==='radio'?game.radio.complete:t.id==='aid'?game.players.get('hero-anna').hp===2:
   game.winner==='survivors'&&(t.id==='gate'?/Холле/.test(game.endReason):/Саду/.test(game.endReason));
 if(win)t.result='won';
 else if(game.status==='ended'||game.round>1)t.result='lost';
}
const propose53=require('./proposals53')({alive,paused,maxSlots,pathBetween,token});
function setupEdition(socket){
  socket.on('propose53',(data,ack)=>{
    const {game,player}=locate(socket);
    const result=propose53(game,player,data);
    if(!result)return fail(ack,'Предложение недоступно или уже устарело.');
    for(const id of result.users)io.to(id).emit('proposal53',{...result.message,own:id===result.users[0]});
    if(typeof ack==='function')ack({ok:true});
  });
  // Short-lived signals stay on the survivor channel, outside public snapshots and replays.
  council.connect(socket,{locate,io,paused,broadcast,fail,token,roomIds,roomName});
  socket.on('map-ping',(data,ack)=>{
    const {game,player}=locate(socket);
    if(!game||game.status!=='playing'||player.role!=='survivor'||game.crossroads||game.editing)
      return fail(ack,'Сигналы доступны только союзникам.');
    if(socket.data.signalAfter>Date.now())return fail(ack,'Дождитесь следующего сигнала.');
    const now=Date.now();
    const active=(game.signals||[]).filter(s=>s.until>now);
    let signal;
    if(data?.reply){
      signal=active.find(s=>s.id===data.reply);
      if(!signal||signal.owner===player.id||signal.confirmed.includes(player.name)||signal.declined?.includes(player.name))return fail(ack,'Этот сигнал уже закрыт.');
      if(data.decline===true)(signal.declined??=[]).push(player.name);
      else signal.confirmed.push(player.name);
    }else{
      if(!roomIds.has(data?.room)||!['go','help','danger','item','repair','meet','exit','keys','ammo','quiet','block','request','search','thanks','yes','wait'].includes(data?.intent))return fail(ack,'Выберите место и команду.');
      const requested=data.intent==='request'&&alive(game).filter(p=>p.controllerId!==player.id).flatMap(p=>p.inventory).find(c=>c.uid===data.item);
      if(data.intent==='request'&&!requested)return fail(ack,'Выберите предмет союзника.');
      const reaction=['thanks','yes','wait'].includes(data.intent);
      signal={item:requested?requested.name:undefined,id:token().slice(0,12),author:player.name,owner:player.id,room:data.room,intent:data.intent,until:now+(reaction?3500:20000),confirmed:[]};
      active.push(signal);
    }
    game.signals=active.slice(-6);
    socket.data.signalAfter=now+650;
    const {owner,until,...message}=signal;
    for(const user of controllers(game))if(user.connected&&!user.bot)
      io.to(user.id).emit('map-ping',{...message,own:user.id===owner,ttl:until-now,matchId:game.matchId});
    ack?.({ok:true});
  });

 socket.on('create-trial',(data,ack)=>{
   const chapter=Number.isInteger(data?.chapter)&&chapters[data.chapter];
   if(socket.data.gameCode||socket.data.watching||(!chapter&&(typeof data?.id!=='string'||!Object.hasOwn(trials,data.id))))return fail(ack,'Выберите испытание вне комнаты.');
   const spec=chapter||trials[data.id],player=makePlayer(socket,data.name||'Практика',spec.hunt?'monster':'survivor'),game=newGame(code(),player);
   if(spec.hunt)player.character=spec.hunter;
   const rival=botSeat(spec.hunt?'survivor':'monster',spec.level||2,spec.hunter);
   game.lab=true;game.users.set(rival.id,rival);
   balanceHeroes(game);player.ready=rival.ready=true;
   // Do not publish a transient editor or schedule a turn during construction.
   game.simulation=true;
   let started;startMatch(game,player,r=>started=r);
   delete game.simulation;
   if(!started?.ok)return fail(ack,'Не удалось начать испытание.');
   const d=labView(game);
   if(spec.walls)d.walls=spec.walls;
   d.keys=spec.keys||0;d.progress=spec.gear||0;
   for(const p of d.pieces){
     const n=['hero-anna','hero-william','hero-marco'].indexOf(p.id);
     p.position=n<0?(spec.enemy||(!chapter&&data.id==='garden'?'k1':'z5')):spec.pos[n];
     if(n<0&&spec.hunt)p.bag=spec.hunt;
     if(!chapter&&data.id==='radio'&&n===0)p.position='s1';
     if(n===0&&spec.bag)p.bag=spec.bag;
     if(!chapter&&n===1&&data.id==='pair39')p.bag=['revolver'];
     if(n===0&&!chapter&&data.id==='aid')p.hp=1;
   }
   if(!applyLab(game,d))return fail(ack,'Ошибка начальных условий.');
   if(chapter){
     game.chapter={index:data.chapter,title:spec.title,goal:spec.goal};
     if(spec.keys){
       let remove=spec.keys;
       game.searchDeck=game.searchDeck.filter(c=>c.kind!=='key'||remove--<=0);
       game.searchDeck.sort((a,b)=>Number(b.kind==='key')-Number(a.kind==='key'));
     }
   }else {
     game.trial={id:data.id,title:spec.title,goal:spec.goal};
     if(data.id==='find43')game.searchDeck.sort((a,b)=>Number(b.kind==='axe')-Number(a.kind==='axe'));
     if(spec.hunt||data.id==='guard43'){
       makeNoise(game,'k2');beginMonsterPhase(game);
       if(data.id==='guard43')beginAttack(game);
     }
   }
   games.set(game.code,game);socket.join(game.code);socket.data.gameCode=game.code;
   ack?.({ok:true,code:game.code,token:player.session});broadcast(game);
 });
  // Private cooperative intentions. These never enqueue or execute an action.
  socket.on('release47',(d,ack)=>{
    const {game,player}=locate(socket);
    if(typeof ack!=='function')return;
    if(!game?.branch||!game.wait47||game.status!=='playing'||game.hostId!==player?.id||d?.matchId!==game.matchId)return fail(ack,'Только ведущий может продолжить.');
    game.wait47=false;broadcast(game);ack?.({ok:true});
  });
  // Store bounded room IDs, never client-supplied SVG, labels or coordinates.
  socket.on('sketch48',(d,ack)=>{
    if(typeof ack!=='function')return;
    const {game,player}=locate(socket);
    if(!game||game.status!=='playing'||player.role!=='survivor'||game.crossroads||game.study35||
       game.editing||paused(game)||game.matchId!==d?.matchId||game.round!==d.round)
      return fail(ack,'Схема недоступна или раунд сменился.');
    const hero=game.players.get(d.hero);
    const path=d.path;
    if(!hero||hero.controllerId!==player.id||hero.role!=='survivor'||!hero.hp||hero.escaped||
       !['route','meet','danger','wall','hunter','clear'].includes(d.kind)||
       !Array.isArray(path)||path.length>15||path.some(id=>!roomIds.has(id))||
       (d.kind==='route'?path.length<2:d.kind==='wall'?path.length!==2||!neighbors[path[0]].includes(path[1]):
         path.length!==(d.kind==='clear'?0:1)))
      return fail(ack,'Проверьте отметки и выбранного героя.');
    if(socket.data.sketchAt48>Date.now())return fail(ack,'Подождите секунду.');
    socket.data.sketchAt48=Date.now()+200;
    const marks=game.sketch48??={};
    if(d.kind==='clear')delete marks[hero.id];
    else marks[hero.id]=[...(marks[hero.id]||[]).filter(m=>m.round===game.round).slice(-5),
      {round:game.round,kind:d.kind,path:[...path]}];
    for(const u of controllers(game))if(u.connected&&!u.bot)io.to(u.id).emit('sketch48',{matchId:game.matchId,marks});
    vault?.put(game);ack({ok:true});
  });
  socket.on('plan47',(data,ack)=>{
    if(typeof ack!=='function')return;
    const {game,player}=locate(socket);
    if(!game||!player||game.status!=='playing'||player.role!=='survivor'||game.crossroads||game.editing||paused(game)||
       data?.matchId!==game.matchId||data.round!==game.round)
      return fail(ack,'План устарел или недоступен.');
    const h=game.players.get(data.hero);
    if(!h||h.role!=='survivor'||h.controllerId!==player.id||!h.hp||h.escaped)return fail(ack,'Выберите своего героя.');
    if(game.study35||!Array.isArray(data.steps)||data.steps.length!==3||
       data.steps.some(p=>!p||!roomIds.has(p.room)||!['','search','repair','meet','move','escape'].includes(p.task)||
         p.task==='repair'&&p.room!==radio||p.task==='search'&&!manorRooms.find(r=>r.id===p.room)?.search))
       return fail(ack,'Проверьте место поиска или ремонта.');
    if(socket.data.next47>Date.now())return fail(ack,'Подождите секунду.');
    socket.data.next47=Date.now()+250;
    const plans=game.plans47??={};
    plans[h.id]=data.steps.map(({task,room},i)=>({round:game.round+i,task,room})).filter(p=>p.task);
    for(const u of controllers(game))if(u.connected&&!u.bot)io.to(u.id).emit('plan47',{matchId:game.matchId,plans});
    vault?.put(game);ack?.({ok:true});
  });
  socket.on('intent45',(data,ack)=>{
    const {game,player}=locate(socket);
    if(!game||!player||game.status!=='playing'||player.role!=='survivor'||game.crossroads||game.editing||paused(game)||
       data?.matchId!==game.matchId||data.round!==game.round)
      return fail(ack,'План устарел или недоступен.');
    const h=game.players.get(data.hero);
    if(!h||h.role!=='survivor'||h.controllerId!==player.id||!h.hp||h.escaped)return fail(ack,'Выберите своего героя.');
    const {task,path,item:kind}=data;
    if(task!=='clear'){
      if(!['move','search','repair','meet','request'].includes(task)||
         !Array.isArray(path)||!allowedPath(game,h,path,path.at(-1),h.character==='william'?3:2)||
         task==='move'&&path.length<2||task==='repair'&&path.at(-1)!==radio||
         task==='search'&&!manorRooms.some(r=>r.id===path.at(-1)&&r.search)||
         task==='request'&&(typeof kind!=='string'||!Object.hasOwn(itemCatalog,kind)||path.length!==1))
         return fail(ack,'Проверьте маршрут и выбранное действие.');
    }
    const now=Date.now();
    if(socket.data.intentAfter45>now)return fail(ack,'Слишком частые изменения плана.');
    socket.data.intentAfter45=now+200;
    const plans=game.orders45??={};
    if(task==='clear')delete plans[h.id];
    else plans[h.id]={task,path,round:game.round+Number(game.phase!=='survivors'||h.acted),item:task==='request'?itemCatalog[kind].name:null};
    for(const u of controllers(game))if(u.connected&&!u.bot)io.to(u.id).emit('intent45',{matchId:game.matchId,plans});
    vault?.put(game);if(typeof ack==='function')ack({ok:true});
  });
  socket.on('assign-task',(data,ack)=>{
   const {game,player}=locate(socket);
   if(!game||game.status!=='playing'||game.crossroads||player.role!=='survivor'||game.editing)return fail(ack,'Доступно только союзникам.');
   if(data?.round!==undefined&&data.round!==game.round)return fail(ack,'Раунд сменился. Откройте план заново.');
   const hero=game.players.get(data?.hero),path=data?.path;
   if(!hero||hero.role!=='survivor'||!hero.hp||!['repair','meet','guard','search','heal','break','map','exit','clear'].includes(data.task)||
     !Array.isArray(path)||path.length>15||(data.task!=='clear'&&!path.length)||
     path.some((id,i)=>!roomIds.has(id)||(i&&!neighbors[path[i-1]].includes(id)&&!passageExits[path[i-1]]?.includes(id))))return fail(ack,'Проверьте героя и маршрут.');
   if(Date.now()<(socket.data.planAt||0))return fail(ack,'Подождите секунду.');
   socket.data.planAt=Date.now()+450;
   const tasks=data.next?(game.nextTasks??={}):(game.tasks??={});
   if(data.task==='clear')delete tasks[hero.id];
   else tasks[hero.id]={path,task:data.task,author:player.name,round:game.round+(data.next?1:0)};
   ack?.({ok:true});
   for(const u of controllers(game))if(u.connected&&!u.bot)io.to(u.id).emit('task-board',{matchId:game.matchId,tasks:game.tasks,nextTasks:game.nextTasks});
   vault?.put(game);
 });
}
function setupModes(socket) {
  socket.on('set-bots',(d,ack)=>{
    const {game,player}=locate(socket);
    if(!game || game.hostId!==player.id || game.status!=='lobby' || ![0,1,2,3].includes(d?.level) ||
       !Number.isInteger(d.count)||d.count<0||d.count>3||typeof d.hunter!=='string'||!Object.hasOwn(killerCatalog,d.hunter))return fail(ack,'Проверьте параметры ботов.');
    const humans=[...game.users.values()].filter(p=>!p.bot), hunters=humans.filter(p=>p.role==='monster');
    if(d.level && (humans.length-hunters.length+d.count>3||humans.length-hunters.length+d.count===0))return fail(ack,'Доступно три места выживших.');
    if(d.lab && (!d.level||humans.length!==1||game.difficulty||game.crossroads||game.plans||player.role==='monster'&&!d.count))
      return fail(ack,'Для редактора создайте отдельную комнату с ботами и базовыми правилами.');
    for(const seat of game.users.values())if(seat.bot)game.users.delete(seat.id);
    game.lab=!!d.lab;game.fastBots=!!d.fast;
    if(d.level) {
      const insert=role=>{
        const i=role==='monster'?0:controllers(game).filter(p=>p.bot).length+1;
        const level=Array.isArray(d.levels)&&[1,2,3].includes(d.levels[i])?d.levels[i]:d.level;
        const seat=botSeat(role,level,d.hunter);game.users.set(seat.id,seat);};
      if(!hunters.length)insert('monster');
      for(let i=0;i<d.count;i++)insert('survivor');
    }
    for(const p of humans)p.ready=false;
    ack?.({ok:true});broadcast(game);
  });
  socket.on('configure-lab',(d,ack)=>{
    const {game,player}=locate(socket);
    if(!game?.editing||!game.lab||game.hostId!==player.id||game.status!=='playing'||!d||!applyLab(game,d))
      return fail(ack,'Некорректный учебный сценарий.');
    ack?.({ok:true});broadcast(game);
  });
  socket.on('approve-bot',(_,ack)=>{
    const {game,player}=locate(socket);
    if(!game || game.tablePaused || !paused(game))return fail(ack,'Нет паузы для замены игрока.');
    player.approved=true;
    if([...game.users.values()].every(p=>!p.connected||p.bot||p.approved)) {
      for(const seat of game.users.values()) {
        if(!seat.connected)seat.proxy=true;
        delete seat.approved;
      }
    }
    ack?.({ok:true});broadcast(game);
  });
  socket.on('team-request',(d,ack)=>{
    const {game,player}=locate(socket);
    if(!game||game.status!=='playing'||game.crossroads||player.role!=='survivor')return fail(ack,'Только для союзников.');
    const recipient=game.users.get(d?.to);
    if(!recipient||recipient===player||recipient.role!=='survivor'||recipient.bot||!recipient.connected||
        !['heal','wall','repair','meet','ammo','item'].includes(d.kind)||!roomIds.has(d.room)|| Date.now()<(socket.data.requestAfter||0))
      return fail(ack,'Проверьте адресата или подождите.');
    socket.data.requestAfter=Date.now()+2500;
    const from=player.id;
    io.to(recipient.id).timeout(25000).emit('ally-request',{from:player.name,kind:d.kind,room:d.room},(err,res)=>{
      if(locate(socket).game===game)socket.emit('ally-reply',{name:recipient.name,accepted:!err&&res[0]===true});
    });
    ack?.({ok:true});
  });
}

function simulate({priority39,draw39,...opts}={}){
  if(draw39&&!process.env.MANOR_SIM)throw Error('Offline only');
  const previous=serial;
  if(opts.study44)serial=0;
  simDraw39=draw39;
  try{return run39({priority39,...opts})}finally{simDraw39=undefined;if(opts.study44)serial=previous}
}
function run39({priority39,study44,hunter='ghost',level=2,huntLevel=level,team,plans=false,difficulty=0,crossroads=false}={}) {
  const a=botSeat('survivor',level,null,study44&&'a'),k=botSeat('monster',huntLevel,hunter,study44&&'k');
  const game=newGame('SIM0',a);
  Object.assign(game,{simulation:true,priority39,study44,study35:true,plans,difficulty,crossroads});
  game.users.set(k.id,k);
  if(team)game.teamCharacters=team;
  if(crossroads)for(let i=0;i<2;i++){const u=botSeat('survivor',level,null,study44&&'p'+i);game.users.set(u.id,u);}
  balanceHeroes(game);
  for(const u of game.users.values())u.ready=true;
  let r;
  startMatch(game,a,v=>r=v);
  const deal39=priority39&&[game.searchDeck,game.equipmentDeck,game.killerDeck].map(deck=>deck.map(c=>c.kind).join(',')).join('|');
  let opportunity=false,checked=0;
  while(r?.ok&&game.status==='playing'&&game.round<=120&&(game.botSteps||0)<3000){
    if(game.phase==='monster'&&checked!==game.round){
      checked=game.round;
      const people=alive(game);
      opportunity||=crossroads?people.some(p=>p.keys>=3&&(p.position===entrance||p.position===secret&&p.inventory.some(c=>c.kind==='map'))):
        !!(game.keysFound>=5&&people.length&&(people.every(p=>p.position===entrance)||people.every(p=>p.position===secret)&&people.some(p=>p.inventory.some(c=>c.kind==='map'))));
    }
    // With no deal left, escape and plan checks occur too late under the printed deadline.
    // Upper-bound repair even with perfect cooperation. Never assume a bad bot move is forced.
    if(study44==='printed'&&game.phase==='survivors'&&!game.equipmentDeck.length&&!game.radio.complete){
      const team=alive(game);
      const maximum=game.radio.repairedThisRound?0:(team.some(p=>p.character==='johnson')?3:2)
        +Number(team.some(p=>p.skill==='mechanic'))+Number(game.reward==='signal');
      if(game.radio.progress+maximum<5)game.forced44=true;
    }
    r=botStep(game);
  }
  const keysReady=crossroads?survivors(game).some(p=>p.keys>=3):game.keysFound>=5;
  return {wound44:game.firstWound44,forced44:game.forced44,expired44:game.expired44,deal39,winner:game.winner,round:game.round,steps:game.botSteps,reason:game.endReason,
    finds:game.finds||[],opportunity,keysReady,radioReady:game.radio.complete,
    declined:game.finds?.some(f=>f.kind==='map'&&!f.kept),
    neverOffered:!game.finds?.some(f=>f.kind==='map'),
    wonWithKeys:keysReady&&game.winner==='survivors',wonAfterRadio:game.radio.complete&&game.winner==='survivors',
    exhausted:!!game.exhausted,offered:game.finds?.some(f=>f.kind==='map'),
    hall:/через главный вход/.test(game.endReason)||survivors(game).some(p=>p.escaped&&p.position==='k1'),
    garden:/выходу в Саду/.test(game.endReason)||survivors(game).some(p=>p.escaped&&p.position==='z5'),
    radio:game.radio.complete&&game.radio.countdown<=0,
    plan:game.reward,map:game.finds?.some(f=>f.kind==='map'&&f.kept),escaped:survivors(game).filter(p=>p.escaped).length,
    error:game.status==='ended'?undefined:r?.ok?'limit':game.phase+' '+(r?.error||'no player')};
}
