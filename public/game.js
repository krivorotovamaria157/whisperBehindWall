/* Клиент показывает только персональную проекцию. Правила проверяются сервером. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const CONTENT = window.WHISPER_CONTENT;
  const serverUrl = window.WHISPER_CONFIG?.serverUrl || undefined;
  const inviteCode = (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  const socket = io(serverUrl, { reconnectionDelayMax: 4000, transports: serverUrl ? ['polling'] : ['polling', 'websocket'] });
  let state = null, entryMode = 'create', pendingAction = null, supplyChoice = null;
  let toastTimer, lastLogId = null, notesCode = null;
  const icons = {
    keep: '<path d="M4 13v7h16v-7M7 8l5 5 5-5M12 13V3"/>',
    discard: '<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
    passage: '<path d="M4 20V4h10v16M7 17l4 2V6L7 5zM15 12h6m-3-3 3 3-3 3"/>',
    tools: '<path d="m4 20 9-10-2-2-9 10zM9 6l4-4 5 2 3 4-2 2-4-3-2 2z"/>',
    lantern: '<path d="M3 9h6v6H3zM9 9l5-3v12l-5-3M17 8l4-2m-4 6h5m-5 4 4 2"/>',
    adrenaline: '<path d="m3 21 4-4m-2-1 9-9 4 4-9 9zM12 5l7 7m-3-5 3-3m-2-2 5 5"/>',
    shortSword: '<path d="m4 20 5-5m-4-2 6 6m-3-6 7-8 5-1-2 5-8 7"/>',
    sword: '<path d="m3 21 5-5m-4-3 7 7m-4-8L18 2h4l-1 4L11 16m-1-3L20 4"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9H4zm12-1c1.3 1 2 2.3 2 4s-.7 3-2 4m3-11c2.2 1.8 3 4.4 3 7s-.8 5.2-3 7"/>', mute: '<path d="M4 9v6h4l5 4V5L8 9H4zm12 0l6 6m0-6l-6 6"/>',
    move: '<path d="M4 17h13M13 5l4 4-4 4M5 5v12"/>', search: '<circle cx="10" cy="10" r="6"/><path d="M15 15l5 5M7 10h6M10 7v6"/>',
    radio: '<rect x="3" y="7" width="18" height="13" rx="1"/><path d="M7 7l10-4M7 11h7M7 15h5"/><circle cx="17" cy="15" r="2"/>',
    attack: '<path d="M5 19L19 5M14 5h5v5M4 14l6 6M3 21l3-3"/>', fear: '<path d="M12 3c-5 0-8 4-8 9v8h16v-8c0-5-3-9-8-9ZM9 11h.01M15 11h.01M9 16q3-3 6 0"/>',
    barricade: '<path d="M4 5h16v4H4zM4 15h16v4H4zM7 9v6M17 9v6"/>', wait: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>', card: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M8 7h8M8 11h8M8 15h5"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3 8-8 10-5-2-8-5-8-10V6l8-3z"/><path d="M8 12l3 3 5-6"/>', person: '<circle cx="12" cy="8" r="4"/><path d="M5 21c0-5 2-8 7-8s7 3 7 8"/>'
  };
  const icon = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.move}</svg>`;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const controller = () => state?.lobbyPlayers.find(player => player.id === state.controllerId);
  const me = () => state?.players.find(player => player.id === state.youId);
  const heroById = id => state?.players.find(player => player.id === id);
  const isMonster = () => controller()?.role === 'monster';
  const roomById = id => MANOR.rooms.find(room => room.id === id);
  function pan39(id,ear,gain){
    const from=roomById(id),to=roomById(ear),yaw=$('#manor-map').orbit39?.yaw||0;
    return gain*((from.x-(to?.x??.5))*Math.cos(yaw)+(from.y-(to?.y??.5))*Math.sin(yaw)*320/413);
  }
  const edgeId = (a, b) => [a, b].sort().join('|');
  const character = player => (player?.role === 'monster' ? CONTENT.killers : CONTENT.survivors)[player?.character];
  const toast = message => { if (!message) return; const el = $('#toast'); el.textContent = message; el.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 4200); };
  function emit(event, data) {
    if (!socket.connected) return Promise.resolve({ ok: false, error: 'Нет связи с сервером.' });
    return new Promise(resolve => socket.timeout(10000).emit(event, data, (error, response) => {
      if (error || !response?.ok) sound.play('error');
      else if (['select-role', 'select-character', 'assign-hero', 'set-variants'].includes(event)) sound.play('select');
      resolve(error ? { ok: false, temporary: true, error: 'Ответ сервера не получен. Проверьте подключение.' } : response);
    }));
  }
  function setScreen(id) { if(id!=='game'){sound.mix41("menu");const n=$(".shot41");if(n)n.hidden=true} if (id !== 'game') { studio57.clear();studio56.clear();studio55.clear();studio54.clear();studio53.clear();studio51.clear();studio50.clear();studio49.clear();studio48.clear();night47.clear();play45.clear();experience44.clear();field43.clear();board39.clear();brief38.clear();immersive.clear();detail36.clear();tactics.clear();evening.clear();screen33.clear();tableSession.clear();atmosphere.clear();study.clear();watch28.clear();crew.clear();salon.clear();lantern.clear();night.clear();studio.clear();focus21.clear();mansion.clear();hall.clear();sound.combatMix(false);  $('#local-actions')?.setAttribute('hidden',''); $('#scene').hidden = true; $('#inspection').close(); } sound.setGame(id === 'game' && state?.status === 'playing'); $$('.screen').forEach(screen => screen.classList.toggle('hidden', screen.id !== id)); $('#leave-btn').classList.toggle('hidden', id === 'landing'); if (id !== 'game') $('#ending').classList.add('hidden'); }
  const sound = window.WhisperSound;
  const volumeSlider = $('#music-volume');
  const mixer = $('#audio-mix');
  const musicMix = $('#mix-music'), effectsMix = $('#mix-effects');
  function showVolume() {
    volumeSlider.value = sound.volume;
    volumeSlider.setAttribute('aria-valuetext', sound.volume + '%');
    $('#music-percent').textContent = sound.volume + '%';
    musicMix.value = sound.volume;
    effectsMix.value = sound.effectsVolume;
    for (const input of [musicMix, effectsMix]) {
      input.setAttribute('aria-valuetext', input.value + '%');
      document.getElementById(input.id + '-percent').value = input.value + '%';
    }
    $('#mix-test').disabled = !sound.enabled || !sound.effectsVolume;
    $('#mix-muted').hidden = sound.enabled;
  }
  volumeSlider.addEventListener('input', () => {
    sound.setVolume(volumeSlider.valueAsNumber);
    showVolume();
  });
  musicMix.addEventListener('input', () => { sound.setVolume(musicMix.valueAsNumber); showVolume(); });
  effectsMix.addEventListener('input', () => { sound.setEffectsVolume(effectsMix.valueAsNumber); showVolume(); });
  $('#mix-test').addEventListener('click', () => sound.play('move'));
  document.addEventListener('click', event => {
    if (mixer.open && !mixer.contains(event.target)) mixer.open = false;
  });
  document.addEventListener('keydown', event => {
    if (mixer.open && event.key === 'Escape') {
      event.preventDefault();
      mixer.open = false;
      mixer.querySelector('summary').focus();
    }
  }, true);
  function updateSoundButton() {
    volumeSlider.disabled = !sound.enabled || !sound.musicEnabled;
    musicMix.disabled = volumeSlider.disabled;
    effectsMix.disabled = !sound.enabled;
    showVolume();
    const music = $('#music-btn');
    music.disabled = !sound.enabled;
    music.title = sound.musicEnabled ? 'Выключить музыку' : 'Включить музыку';
    music.setAttribute('aria-pressed', String(sound.musicEnabled));
    const button = $('#sound-btn');
    button.innerHTML = icon(sound.enabled ? 'sound' : 'mute');
    button.title = sound.enabled ? 'Выключить звук' : 'Включить звук';
    button.setAttribute('aria-label', button.title);
  }

  // Only react to changes in this player's projection. A fresh snapshot is silent.
  function playChanges(before, next) {
    sound.combatMix(!!next.pendingAttack&&next.status==='playing');
    if (!before || before.code !== next.code || before.controllerId !== next.controllerId) return;
    if (next.status === 'lobby') {
      if (before.lobbyPlayers.length !== next.lobbyPlayers.length) sound.play('ready');
      else if (next.lobbyPlayers.some(p => p.ready && !before.lobbyPlayers.find(old => old.id === p.id)?.ready)) sound.play('ready');
      return;
    }
    if (before.status === 'lobby' && next.status === 'playing') return sound.play('start');
    if (before.status !== 'playing') return;
    if (before.phase === 'skills' && next.phase === 'survivors') sound.play('round');

    const cues = new Set();
    const previousIds = new Set(before.log.map(entry => entry.id));
    for (const entry of next.log.slice().reverse()) {
      if (!previousIds.has(entry.id) && entry.sound === 'combat') {
        cues.add('dice');
        const weapons = next.lastCombat?.used || [];
        if (weapons.includes('Револьвер')) cues.add('gunshot');
        else if (weapons.some(name=>/меч|топор/i.test(name))) cues.add('steel');
        if (next.lastCombat?.trapBonus) cues.add('trap');
        cues.add(next.lastCombat?.defended ? 'defend' : 'wound');
        continue;
      }
      if (entry.sound && !previousIds.has(entry.id)) cues.add(entry.sound);
    }
    const removed = before.barricades.some(edge => !next.barricades.includes(edge));
    const built = next.barricades.some(edge => !before.barricades.includes(edge));
    if (built) cues.add('build');
    else if (removed) cues.add('break');

    if (next.status === 'ended') {
      const won = isMonster() ? ['monster', 'shared'].includes(next.winner)
        : next.winner !== 'monster' && (!next.crossroads || me()?.hp > 0);
      cues.add(won ? 'victory' : 'defeat');
    } else {
      if (next.players.some(player => player.fear > before.players.find(old => old.id === player.id)?.fear)) cues.add('fear');
      if (next.phase === 'equipment-target' && before.phase !== next.phase && !isMonster()) cues.add('select');
      if (next.phase === 'equipment' && before.phase !== next.phase && !isMonster()) cues.add('deal');
      if (next.phase === 'plans' && before.phase !== next.phase && !isMonster()) cues.add('plan');
      if (next.phase === 'monster' && before.phase !== next.phase) cues.add('monster');
      if (next.round !== before.round) cues.add(next.radio.complete ? 'countdown' : 'round');
      if (next.killerLevel > before.killerLevel) cues.add('level');
      if (!before.radio.complete && next.radio.complete) cues.add('radio');
      if (next.noises.some(n => !before.noises.some(old => old.id === n.id))) cues.add('noise');
    }
    // Leave room for the outcome after an impact, especially during a long rev.
    const delays = new Map();
    let delay = 0;
    if(next.phase==='monster'&&before.phase!=='monster'&&next.killerCharacter==='maniac'&&$('#hunter24').checked)cues.add('scrape35');
    for (const cue of cues) {
      if (cue === 'wound' && delays.has('roar')) delay = Math.max(delay, delays.get('roar') + .8);
      delays.set(cue, delay);
      // Only spatialize a source present in this team's state.
      const source=next.log.find(e=>e.sound===cue&&!previousIds.has(e.id));
      const actor=next.players.find(p=>p.id===source?.actorId);
      const noise = next.noises.find(n => !before.noises.some(old => old.id === n.id));
      const origin = cue === 'noise' ? noise?.roomId :
        ['scrape35','victory','defeat','round','level','plan','radio','countdown'].includes(cue) ? null :
        source?.room || actor?.position || next.movement?.route.at(-1) || (next.phase === 'monster'||['gunshot','defend','dice','steel'].includes(cue) ? next.killerPosition : null);
      const ear=me()?.position;
      const relative=ear&&$('#game').classList.contains('use-space');
      const pan=origin?pan39(origin,relative?ear:null,1.65):0;
      const path=ear&&origin?movePath(ear,origin,15,true):[];
      const walls=path.filter((r,i)=>i&&next.barricades.includes(edgeId(path[i-1],r))).length;
      const spatial=ear&&origin&&$('#game').classList.contains('use-space')?{steps:Math.max(0,path.length-1),walls,room:origin,ear}:null;
      sound.play(cue, delay, pan, Object.keys(CONTENT.survivors).indexOf(actor?.character),spatial);
      delay += cue === 'dice' ? .48 : cue === 'roar' ? .55 : cue === 'axe' ? .3 : .13;
    }
    if (!document.body.matches('.economy,.still-manor')) window.playMapEffects(before, next, cues, delays);
  }

  function playChoice(type, data) {
    switch (type) {
      case 'skill': sound.play(type); break;
      case 'plan': sound.play(data.plan === 'skip' ? 'select' : 'plan'); break;
      case 'resolve-search': sound.play(data.keep ? 'exchange' : 'discard'); break;
      case 'choose-supply': sound.play(data.choice < 0 ? 'discard' : 'exchange'); break;
      case 'choose-hand-discard': sound.play('discard'); break;
      case 'escape': sound.play('move'); break;
      case 'resolve-amulet': if (data.use) sound.play('defend'); break;
      case 'select-hero': case 'choose-defender': case 'finish-free':
      case 'skip-escape': case 'choose-reveal-target':
        sound.play('select'); break;
      case 'ghost-search': sound.play('hunt'); break;
      case 'wild-repeat': sound.play('wild'); break;
    }
  }
  function setEntryMode(mode) { entryMode = mode; const creating = mode === 'create'; $('#create-tab').classList.toggle('active', creating); $('#join-tab').classList.toggle('active', !creating); $('#create-tab').setAttribute('aria-selected', creating); $('#join-tab').setAttribute('aria-selected', !creating); $('#join-code-wrap').classList.toggle('hidden', creating); $('#enter-btn').innerHTML = creating ? 'Создать комнату <span>→</span>' : 'Войти по коду <span>→</span>'; $('#form-error').textContent = ''; }
  const sessionKey = 'whisper-session';
  function forgetSession(saved) {
    sessionStorage.removeItem(sessionKey);
    if (localStorage.getItem(sessionKey) === saved) localStorage.removeItem(sessionKey);
  }
  async function enterGame(event) {
    event.preventDefault(); const name = $('#player-name').value.trim(), role = $('input[name="role"]:checked').value, roomCode = $('#room-code').value.trim().toUpperCase();
    if (!name) return $('#form-error').textContent = 'Представьтесь, прежде чем войти.';
    if (entryMode === 'join' && roomCode.length !== 4) return $('#form-error').textContent = 'Введите четырёхзначный код комнаты.';
    $('#form-error').textContent = ''; $('#enter-btn').disabled = true;
    const response = await emit(entryMode === 'create' ? 'create-game' : 'join-game', { name, role, code: roomCode }); $('#enter-btn').disabled = false;
    if (!response?.ok) return $('#form-error').textContent = response?.error || 'Сервер не ответил. Проверьте подключение.';
    const saved = JSON.stringify({ code: response.code, token: response.token });
    sessionStorage.setItem(sessionKey, saved);
    localStorage.setItem(sessionKey, saved);
    sound.unlock();
  }
  $('#variants').addEventListener('change', async () => {
    const response = await emit('set-variants', {
      difficulty: Number($('#difficulty').value),
      crossroads: $('#crossroads').checked,
      plans: $('#plans').checked
    });
    if (!response.ok) { toast(response.error); renderLobby(); }
  });
  let previousRoster;
  function renderOwners() {
    const panel = $('#hero-owners');
    const team = state.lobbyPlayers.filter(p => p.role === 'survivor');
    panel.hidden = isMonster() || team.length < 2;
    if (panel.hidden) { panel.replaceChildren(); return; }
    if (state.teamCharacters.length !== 3) {
      panel.textContent = 'Сначала выберите трёх героев в разделе «Команда выживших».';
      return;
    }
    const label = p => p.id === state.controllerId ? 'Вы' : p.name;
    const name = id => CONTENT.survivors[id].name.split(' ')[0];
    const focus = document.activeElement?.dataset.assign;
    panel.innerHTML = '<h3>Кто кем играет</h3>' + state.teamCharacters.map(id => {
      const owner = team.find(p => p.characters.includes(id));
      const mine = owner.id === state.controllerId;
      const options = team.filter(p => p !== owner && (mine || p.id === state.controllerId)).map(p => {
        const swaps = owner.characters.length === 1 ? p.characters : [null];
        return swaps.map(hero => '<option value="' + esc(p.id) + ':' + (hero || '') + '" data-to="' + esc(p.id) + '" data-swap="' + (hero || '') + '">' +
          esc(label(p)) + (hero ? ' ↔ ' + esc(name(hero)) : ' · передача') + '</option>').join('');
      }).join('');
      return '<label class="hero-owner' + (mine ? ' mine' : '') + '"><img alt="" src="/assets/official/' +
        CONTENT.survivors[id].portrait + '.webp"><span>' + esc(name(id)) + '</span>' +
        '<select data-assign="' + id + '" data-from="' + esc(owner.id) + '" aria-label="Кто играет за персонажа ' +
        esc(CONTENT.survivors[id].name) + '"><option value="">' + esc(label(owner)) + '</option>' + options + '</select></label>';
    }).join('') + '<p>Выберите игрока рядом с героем. ↔ означает обмен на указанного героя.</p>';
    if (focus) panel.querySelector('[data-assign="' + focus + '"]')?.focus({ preventScroll: true });
  }

  $('#hero-owners').addEventListener('change', async event => {
    const select = event.target;
    if (!select.value) return;
    const response = await emit('assign-hero', {
      character: select.dataset.assign, from: select.dataset.from, to: select.selectedOptions[0].dataset.to,
      swap: select.selectedOptions[0].dataset.swap || null
    });
    if (!response?.ok) { renderOwners(); toast(response?.error || 'Не удалось передать героя'); }
  });

  function renderLobby() {
    renderOwners();
    $('#game-hints').open = false;
    const user = controller();
    setScreen('lobby'); $('#lobby-code').textContent = state.code; $('#player-count').textContent = `${state.lobbyPlayers.length} / 4`;
    $('#lobby-players').innerHTML = state.lobbyPlayers.map(player => `<div class="lobby-player"><img class="lobby-avatar" src="/assets/official/${(character(player)?.portrait || 'survivor')}.webp" alt=""><div><strong>${esc(player.name)}${player.id === state.hostId ? ' · хозяин' : ''}</strong><small>${esc(player.characterName)}${player.connected ? '' : ' · нет связи'}</small></div><span class="ready-badge ${player.ready ? '' : 'waiting'}">${player.ready ? 'Готов' : 'Ожидание'}</span></div>`).join('');
    $$('[data-lobby-role]').forEach(button => button.classList.toggle('selected', button.dataset.lobbyRole === user.role)); $('#ready-btn').innerHTML = user.ready ? 'Отменить готовность <span>×</span>' : 'Я готов <span>✓</span>';
    const host = state.hostId === state.controllerId; $('#start-btn').classList.toggle('hidden', !host);
    $('#difficulty').value = state.difficulty;
    $('#crossroads').checked = state.crossroads;
    $('#plans').checked = state.plans;
    $$('#variants input, #variants select').forEach(input => input.disabled = !host);
    const count = state.difficulty - 1;
    $('#skill-help').textContent = !state.difficulty ? 'Базовые способности персонажей. Выберите уровень, чтобы добавить навыки.' :
      'Каждый герой тайно выбирает 1 из 2. ' + (count ? `Убийца выбирает ${count} из ${count * 2}. Его навыки видны всем.` : 'Убийца играет без навыков.');
    const start = lobbyStart(state);
    $('#start-guide').textContent = start.message;
    $('#duel-role').style.outline = start.needsKiller ? '2px solid #e6bf78' : '';
    $('#start-btn').disabled = !start.enabled;
    $('#start-btn').textContent = start.confirmHost ? 'Готов и начать →' : 'Начать партию →';
    const catalog = isMonster() ? CONTENT.killers : CONTENT.survivors;
    $('#character-heading').textContent = isMonster() ? 'Выбор убийцы' : 'Команда выживших';
    const picker = $('#character-picker');
    const focused = document.activeElement?.dataset.character;
    const previous = new Set(Array.from(document.querySelectorAll('.character-card.selected')).map(card => card.dataset.character));
    const full = !isMonster() && state.teamCharacters.length === 3;
    $('#character-hint').textContent = isMonster() ? 'У каждого убийцы своя сила, колода и пять уровней' : `Выбрано ${state.teamCharacters.length}/3 · ${full ? "Для замены сначала уберите одного героя" : "Выберите трёх героев"}`;
    const markup = Object.entries(catalog).map(([id, data]) => {
      const selected = isMonster() ? user.character === id : state.teamCharacters.includes(id);
      return `<button class="character-card ${selected ? 'selected' : ''}" data-character="${id}" aria-pressed="${selected}" ${full && !selected ? "disabled" : ""}><span class="character-art">${window.photo40(id)}</span>${selected ? '<span class="roster-check" aria-hidden="true">✓</span>' : ""}<span class="character-copy"><span class="character-title">${esc(data.title)}${isMonster() ? ` · сила ${data.strength}` : ''}</span><strong>${esc(data.name)}</strong><b>${esc(data.ability || 'Особая колода')}</b><small>${esc(data.text)}</small><em>${isMonster() ? (selected ? 'Выбран' : 'Выбрать') : selected ? 'В команде · убрать' : full ? 'Команда полна' : '+ В команду'}</em></span></button>`;
    }).join('');
    if (previousRoster !== markup) {
      previousRoster = markup;
      picker.innerHTML = markup;
      for (const card of picker.children) {
        if (previous.size && card.classList.contains('selected') && !previous.has(card.dataset.character)) card.classList.add('new-pick');
        if (card.dataset.character === focused) card.focus({ preventScroll: true });
      }
    }
  }
  function renderConnections() { $('#connection-lines').innerHTML = MANOR.links.map(([a, b]) => { const one = roomById(a), two = roomById(b); return `<line x1="${one.x * 500}" y1="${one.y * 300}" x2="${two.x * 500}" y2="${two.y * 300}"/>`; }).join(''); }
  function currentPosition() { return isMonster() ? state.killerPosition : me()?.position; }
  const doorEdges = new Set(MANOR.doors.map(([a, b]) => edgeId(a, b)));
  function openDoors(room) {
    return MANOR.neighbors[room].filter(next => doorEdges.has(edgeId(room, next)) && !state.barricades.includes(edgeId(room, next)));
  }
  const myHeroTurn = () => me()?.hp && !me().escaped && (!state.actingHeroId || state.actingHeroId === state.youId);
  function canAct() {
    if (state?.status !== 'playing' || state.paused || state.awaitingAmulet || state.maniacBarricades) return false;
    if (isMonster()) return state.phase === 'monster' && !state.pendingHandDiscard && !state.pendingAttack && !state.pendingRevealTarget;
    if (state.phase === 'equipment-target') return true;
    if (state.phase === 'equipment') return heroById(state.equipmentTargetId)?.controllerId === state.controllerId;
    return state.phase === 'survivors' && myHeroTurn() && me() && !me().acted;
  }
  function turnHint() {
    if (state.status === 'ended') return 'Партия завершена';
    if (state.awaitingAmulet || state.pendingAttack) return 'Столкновение · см. панель действий';
    if (state.phase === 'escape') return 'Выжившие выбирают отступление';
    if (state.phase.startsWith('equipment')) return 'Выжившие выбирают экипировку';
    if (state.phase === 'survivors') {
      if (isMonster()) return 'Ход выживших · ожидайте экипировки и передачи хода';
      if (!myHeroTurn() && !heroById(state.actingHeroId)) return 'Ожидание хода команды';
      if (!myHeroTurn()) return `Сейчас ходит ${heroById(state.actingHeroId).characterName}`;
      if (me().acted && !me().freeDone) return 'Можно применить предмет, обменяться или завершить ход героя';
      const next = state.players.find(p => p.role === 'survivor' && !p.freeDone);
      return next ? `Остался ход: ${next.characterName}` : 'Команда завершила действия';
    }
    return isMonster() ? 'Завершите выбор в панели действий' : 'Ход убийцы';
  }
  function canUseFreeAction() { return state?.status === 'playing' && !state.paused && !isMonster() && state.phase === 'survivors' && !state.pendingSearch && myHeroTurn() && !me().freeDone; }
  function bandageTargets() {
    return state.players.filter(player => player.role === 'survivor' && player.position === me().position && player.hp === 1);
  }
  function canUseItem(card) {
    const hero = me();
    if(card.kind==='axe'&&!MANOR.neighbors[hero.position]?.some(id=>state.barricades.includes(edgeId(hero.position,id))))return false;
    if (card.kind === 'trap' && state.traps.includes(hero.position)) return false;
    if (card.kind === 'barricade' && !openDoors(hero.position).length) return false;
    if (card.kind === 'herb' && hero.hp === 2) return false;
    if (card.kind === 'sedative' && !hero.fear) return false;
    if (card.kind === 'camera' && hero.character !== 'sofia') return false;
    if (card.kind === 'bandage' && (hero.character !== 'marco' || !bandageTargets().length)) return false;
    if (card.kind === 'toolbox' && (hero.position !== 's1' || state.radio.complete || state.radio.repairedThisRound || state.killerPosition === hero.position)) return false;
    return card.action === 'free' ? canUseFreeAction() : state.phase === 'survivors' && !state.pendingSearch && canAct() && card.action === 'main';
  }
  // Match server pathBetween's room order, including ties between shortest routes.
  function movePath(start, destination, limit, ignoreBarricades = false) {
    const queue = [[start]], seen = new Set([start]);
    while (queue.length) {
      const path = queue.shift(), id = path.at(-1);
      if (id === destination) return path;
      if (path.length > limit) continue;
      for (const next of MANOR.neighbors[id] || []) {
        if (seen.has(next) || (!ignoreBarricades && state.barricades.includes(edgeId(id, next)))) continue;
        seen.add(next);
        queue.push([...path, next]);
      }
    }
    return [];
  }
  function distance(start, destination, limit, ignoreBarricades = false) {
    return movePath(start, destination, limit, ignoreBarricades).length - 1;
  }
  function reachableRooms(action = pendingAction) {
    const start = currentPosition(); if (!start || state.awaitingAmulet || ['equipment', 'equipment-target'].includes(state.phase) || state.pendingSearch || state.pendingHandDiscard) return [];
    if (!action) {
      if (isMonster()) return canAct() && state.killerActions > 0 && !state.pendingAttack && !state.pendingRevealTarget ? MANOR.neighbors[start] : [];
      return canAct() ? MANOR.rooms.filter(room => room.id !== start && distance(start, room.id, me().character === 'william' ? 3 : 2) > 0).map(room => room.id) : [];
    }
    if (action.type === 'unbarricade') return MANOR.neighbors[start].filter(id => state.barricades.includes(edgeId(start, id)));
    if (action.type === 'escape') return state.phase === 'escape' && me()?.escapeAvailable ? MANOR.neighbors[start].filter(id => !state.barricades.includes(edgeId(start, id))) : [];
    if (action.type === 'wild-repeat') return MANOR.rooms.filter(room => room.id !== start && distance(start, room.id, 2, true) > 0).map(room => room.id);
    if (action.type === 'level-barricade') return action.step === 'second' ? openDoors(action.fromId) : MANOR.rooms.map(room => room.id).filter(id => openDoors(id).length);
    if (action.type === 'use-item') {
      const card = me().inventory.find(item => item.uid === action.itemId); if (!card) return [];
      if (card.kind === 'barricade') return openDoors(start);
      if (card.kind === 'axe') return MANOR.neighbors[start].filter(id => state.barricades.includes(edgeId(start, id)));
      if (card.kind === 'adrenaline') return MANOR.neighbors[start].filter(id => !state.barricades.includes(edgeId(start, id)));
      return MANOR.neighbors[start].filter(id => card.kind === 'whiskey' || !state.barricades.includes(edgeId(start, id)));
    }
    if (action.type === 'play-card') {
      const card = state.hand.find(item => item.uid === action.cardId); if (!card) return [];
      if (['block', 'frenzy'].includes(card.kind)) return openDoors(start);
      if (card.kind === 'pursuit') return [...MANOR.neighbors[start]];
      if (card.kind === 'methodical') return action.step === 'second' ? MANOR.neighbors[action.roomId] : MANOR.rooms.map(room => room.id);
      const limits = { vanish: 2, fatal: 2, threat: 2, stalk: 2, roar: 1, wild: 2, fleeting: 4 };
      const limit = limits[card.kind]; if (!limit) return [];
      return MANOR.rooms.filter(room => { const steps = distance(start, room.id, limit, true); return steps >= (['wild', 'fleeting'].includes(card.kind) ? 1 : 0) && steps <= limit; }).map(room => room.id);
    }
    if (action.type === 'move') return isMonster() ? MANOR.neighbors[start] : MANOR.rooms.filter(room => { const steps = distance(start, room.id, me().character === 'william' ? 3 : 2); return steps >= (me().character === 'william' ? 0 : 1); }).map(room => room.id);
    return [];
  }
  const jumpBar = $('.game-jumps');
  const jumpTargets = [...jumpBar.querySelectorAll('button')];
  const jumpTarget = id => document.getElementById(id === 'cards' ? (isMonster() ? 'killer-hand' : 'inventory') : id);
  function updateJumpDetails(turn, player, room) {
    const killer = isMonster();
    const counts = killer ? [state.hand.length, 5] : [player.inventory.length, player.maxSlots];
    const chooseCard = state.pendingHandDiscard || supplyChoice !== null;
    const action = !turn.mine ? 'Ждём' : turn.label.startsWith('Ваш ход') ? 'Ваш ход' :
      state.pendingAttack ? 'Защита' : 'Выбор';
    const labels = {
      'identity-card': character(player).name.split(' ')[0],
      'action-heading': chooseCard && turn.mine ? '→ Карты' : action,
      cards: counts.join('/'),
      'map-frame': player.escaped ? 'Выход' : room?.code || '—',
      history: 'Раунд ' + state.round
    };
    for (const button of jumpTargets) {
      const id = button.dataset.jump;
      button.querySelector('small').textContent = labels[id];
      button.classList.toggle('needs-input', turn.mine && id === (chooseCard ? 'cards' : 'action-heading'));
    }
  }
  let jumpFrame;
  function refreshJumpBar() {
    if (jumpFrame) return;
    jumpFrame = requestAnimationFrame(() => {
      jumpFrame = null;
      if (!jumpBar.offsetHeight) return;
      const threshold = jumpBar.getBoundingClientRect().bottom + 40;
      let current = jumpTargets[0];
      for (const button of jumpTargets) {
        const section = jumpTarget(button.dataset.jump);
        if (section.getBoundingClientRect().top <= threshold) current = button;
      }
      if (window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2) current = jumpTargets.at(-1);
      if (current.hasAttribute('aria-current')) return;
      jumpBar.querySelector('[aria-current]')?.removeAttribute('aria-current');
      current.setAttribute('aria-current', 'location');
    });
  }
  window.addEventListener('scroll', refreshJumpBar, { passive: true });
  window.addEventListener('resize', refreshJumpBar);
  if (window.ResizeObserver) new ResizeObserver(refreshJumpBar).observe($('.game-layout'));
  function jumpToSection(id) {
    if (!jumpBar.offsetHeight) return;
    $('#toast').classList.remove('visible');
    const target = jumpTarget(id);
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start', behavior });
    if (id === 'map-frame') centerPosition(behavior);
  }
  jumpBar.addEventListener('click', event => {
    const button = event.target.closest('[data-jump]');
    if (button) jumpToSection(button.dataset.jump);
  });
  const mapView = $('#map-viewport');
  const mapPan = $('#map-pan'), mapRange = $('#map-range');
  function syncMapPan() {
    const limit = mapView.scrollWidth - mapView.clientWidth;
    mapPan.hidden = limit <= 1;
    if (mapPan.hidden) return;
    const left = Math.round(mapView.scrollLeft);
    mapRange.value = Math.round(left / limit * 100);
    mapRange.style.setProperty('--extent', Math.round(mapView.clientWidth / mapView.scrollWidth * 100) + '%');
    const side = left <= 1 ? 'Левый край' : left >= limit - 1 ? 'Правый край' : mapRange.value + '%';
    mapRange.setAttribute('aria-valuetext', side);
    $('#pan-left').disabled = left <= 1;
    $('#pan-right').disabled = left >= limit - 1;
  }
  mapView.addEventListener('scroll', syncMapPan, { passive: true });
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(syncMapPan);
    observer.observe(mapView);
    observer.observe($('#manor-map'));
  } else window.addEventListener('resize', syncMapPan);
  mapRange.addEventListener('input', () => {
    mapView.scrollLeft = (mapView.scrollWidth - mapView.clientWidth) * mapRange.valueAsNumber / 100;
  });
  for (const [id, direction] of [['pan-left', -1], ['pan-right', 1]]) {
    $('#' + id).addEventListener('click', () => {
      mapView.scrollBy({ left: direction * mapView.clientWidth * .72,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });
  }
  function centerPosition(behavior = 'instant') {
    trackingPiece = null;
    const room = $('.map-room.current');
    if (!room) return;
    const target = room.querySelector(isMonster() ? '.killer-token' : '.token.self') || room.querySelector('.room-face');
    const box = target.getBoundingClientRect(), view = mapView.getBoundingClientRect();
    mapView.scrollBy({ left: box.left + box.width / 2 - view.left - mapView.clientWidth / 2,
      top: box.top + box.height / 2 - view.top - mapView.clientHeight / 2, behavior });
  }
  if (window.ResizeObserver) {
    let lastWidth = 0;
    new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      if (width && width !== lastWidth && !pan && state) centerPosition();
      lastWidth = width;
    }).observe(mapView);
  }
  $('#map-center').addEventListener('click', () =>
    centerPosition(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'));
  $('#map-zoom').addEventListener('click', event => {
    const zoomed = mapView.classList.toggle('is-zoomed');
    event.currentTarget.setAttribute('aria-pressed', String(zoomed));
    event.currentTarget.querySelector('span').textContent = zoomed ? 'Уменьшить' : 'Увеличить';
    centerPosition();
  });

  // Let the browser pan touch gestures. Capture mouse drags only after the click threshold.
  let pan = null;
  mapView.addEventListener('pointerdown', event => {
    if ($('#team-tools').open || event.pointerType !== 'mouse' || event.button !== 0 || !event.target.closest('#manor-map')) return;
    if (mapView.scrollWidth <= mapView.clientWidth && mapView.scrollHeight <= mapView.clientHeight) return;
    pan = { id: event.pointerId, x: event.clientX, y: event.clientY, left: mapView.scrollLeft, top: mapView.scrollTop };
  });
  window.addEventListener('pointermove', event => {
    if (pan?.id !== event.pointerId) return;
    if (!(event.buttons & 1)) return endPan();
    const dx = event.clientX - pan.x, dy = event.clientY - pan.y;
    if (!pan.dragging) {
      if (Math.hypot(dx, dy) < 6) return;
      pan.dragging = true;
      mapView.setPointerCapture(event.pointerId);
      mapView.classList.add('panning');
    }
    mapView.scrollTo(pan.left - dx, pan.top - dy);
  });
  function endPan() {
    pan = null;
    mapView.classList.remove('panning');
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    window.addEventListener(type, event => { if (pan?.id === event.pointerId) endPan(); });
  }
  window.addEventListener('blur', endPan);
  function turnToken() {
    if (state.status !== 'playing') return null;
    if (state.awaitingAmulet) return state.pendingAmulet?.targetId;
    if (state.pendingAttack) return state.pendingAttack.currentTargetId;
    if (state.phase === 'monster' || state.maniacBarricades) return 'killer';
    if (isMonster()) return null;
    if (state.phase === 'equipment') return state.equipmentTargetId;
    if (state.phase === 'escape') return me()?.escapeAvailable ? state.youId : null;
    if (state.phase === 'survivors') return state.actingHeroId || (myHeroTurn() && !me().freeDone ? state.youId : null);
    return null;
  }

  // Rooms are clipped to their floor plans. Move a temporary copy above them.
  // Read only visible pieces, including their current position mid-animation.
  const models=['sofia','anna','william','marco','johnson','butcher','ghost','maniac'];
  function pieceFace(person, badge, bag) {
    const n=models.indexOf(person.portrait);
    const model=n<0?'':'<span aria-hidden="true" class="model '+person.portrait+'" style="background-position:'+((n%4)*100/3)+'% '+(n>3?100:0)+'%"></span>';
    return `${window.tableFigure(person,bag)}${model}<span class="piece-face" aria-hidden="true"><img src="/assets/official/${person.portrait}.webp" alt=""></span><b>${esc(badge)}</b>`;
  }

  // The garden has three open borders, separate from the barricadable doors.
  const gardenCrossings = { 'z1|z2':[160,284], 'z2|z3':[257,283], 'z3|z5':[365,213] };
  function walkFrames(route, start, end, sx, sy, obstacles) {
    const points = [start];
    const frames = [];
    let elapsed = 0;
    function frame([x,y]) {
      frames.push({ offset:elapsed, transform:`translate(${(x - end[0])*sx}px,${(y - end[1])*sy}px)` });
    }
    frame(start);
    for (let i = 1; i < route.length; i++) {
      const edge = edgeId(route[i-1], route[i]);
      const gate = MANOR.doorMarks[edge] || gardenCrossings[edge];
      if (!gate) return null; // A secret passage has no intervening rooms.
      const room = roomById(route[i]);
      const stop = i === route.length - 1 ? end : [room.x * 413, room.y * 320];
      const last = points[points.length - 1];
      for (const [from,to] of [[last,gate],[gate,stop]]) {
        const space=roomById(route[to===gate?i-1:i]);
        const furniture=[1,-1].map(side=>[space.x*413+side*space.w*93,space.y*320+side*space.h*95,9]);
        const bend=obstacles&&window.bend37(from,to,[...obstacles,...furniture]);
        if(bend){
          const ms=Math.min(440,Math.max(200,Math.hypot(to[0]-from[0],to[1]-from[1])*5+60));
          for(const t of [.25,.5,.75]){
            const q=[0,1].map(j=>(1-t)**2*from[j]+2*(1-t)*t*bend[j]+t*t*to[j]);
            elapsed+=ms/4;frame(q);points.push(q);
          }
          elapsed+=ms/4;
        }else elapsed += Math.max(170, Math.min(420, Math.hypot(to[0]-from[0], to[1]-from[1])*5));
        if(to===gate&&obstacles&&doorEdges.has(edge)){
          // Slow down within reach of the latch without moving the doorway anchor.
          const prev=points.at(-1),d=Math.hypot(to[0]-prev[0],to[1]-prev[1]);
          if(d>4){
            const fraction=Math.min(.58,7/d),slot=elapsed-frames.at(-1).offset;
            elapsed-=slot*fraction;
            const approach=[0,1].map(j=>to[j]+(prev[j]-to[j])*fraction);
            frame(approach);points.push(approach);
            elapsed+=64;frame(approach);elapsed+=slot*fraction+48;
          }
        }
        frame(to);
        points.push(to.slice(0,2));
        if (to === gate) { frames.at(-1).gate=points.length-1; elapsed += 65; frame(to); }
      }
      if (i < route.length - 1) { elapsed += 160; frame(stop); }
    }
    for (const item of frames) item.offset /= elapsed;
    return { frames, duration:elapsed/(window.pace44||1), points };
  }

  function clearRoutePreview() {
    $('.route-preview')?.remove();
    $('#last-move [aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    $('.map-room.located')?.classList.remove('located');
    clearTimeout(locateTimer);
  }
  function previewRoute(button) {
    const stops = [...$('#last-move').querySelectorAll('[data-stop]')].map(el => el.dataset.stop);
    button.setAttribute('aria-pressed', 'true');
    drawPath(stops, 'route-preview');
  }
  function drawPath(stops, style) {
    if (stops.length < 2) return;
    const center = id => {
      const room = roomById(id);
      return [room.x * 413, room.y * 320];
    };
    // A plan can contain a shortcut, whereas live movement must use real doorways.
    const path = style==='ally-route' ? {points:[center(stops[0]), ...stops.slice(1).flatMap((to,i)=>{
      const from=stops[i];
      return walkFrames([from,to],center(from),center(to),1,1)?.points.slice(1)||[center(to)];
    })]} : walkFrames(stops, center(stops[0]), center(stops[stops.length-1]), 1, 1);
    if (!path) return;
    const trail = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    trail.setAttribute('points', path.points.join(' '));
    trail.setAttribute('class', 'walk-trail ' + style);
    $('#connections').append(trail);
    return trail;
  }

  function showMovement(movement) {
    const line = $('#last-move');
    if (movement || state.status !== 'playing' || line.dataset.game !== state.code) clearRoutePreview();
    if (state.status !== 'playing' || line.dataset.game !== state.code) {
      line.replaceChildren();
      line.dataset.game = state.code;
    }
    if (!movement) return;
    const { piece, route } = movement;
    const name = piece === 'killer' ? state.killerName : heroById(piece)?.characterName;
    line.innerHTML = `<header><strong aria-live="polite">Маршрут · ${esc(name)}</strong><small>Показать на карте</small></header>
      <div class="travel-stops">${route.map((id, i) => {
        const room = roomById(id);
        const title = room.code + ' ' + esc(room.name);
        return `<button type="button" data-stop="${id}" aria-pressed="false" aria-label="Показать на карте: ${i+1}. ${title}">
          <b aria-hidden="true">${i+1}</b><span>${title}</span></button>`;
      }).join('')}</div>`;
  }

  let trackingPiece;
  $('#manor-map').addEventListener('browse23',()=>trackingPiece=null);
  function trackWalk(copy) {
    trackingPiece = copy;
    const tick = () => {
      if (!copy.isConnected || trackingPiece !== copy) return;
      const view = mapView.getBoundingClientRect(), box = copy.getBoundingClientRect();
      // Keep space ahead of the token, without scrolling the surrounding page.
      const shift = (center, size) => {
        const margin = Math.min(95, size / 3);
        return center < margin ? center - margin : Math.max(0, center - size + margin);
      };
      const left = shift(box.left + box.width/2 - view.left, mapView.clientWidth);
      const top = shift(box.top + box.height/2 - view.top, mapView.clientHeight);
      if (left || top) mapView.scrollBy({left:left*.46, top:top*.46, behavior:'instant'});
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  for (const type of ['pointerdown', 'wheel', 'keydown']) {
    mapView.addEventListener(type, () => { trackingPiece = null; }, { passive:true });
  }

  function updateRooms(markup, movement) {
    const board = $('#map-rooms');
    const animate = state.status === 'playing' && board.dataset.game === state.code &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches && board.animate;
    const origin = board.getBoundingClientRect();
    const sx = origin.width / 413, sy = origin.height / 320;
    const center = box => [(box.left + box.width/2 - origin.left)/sx, (box.top + box.height/2 - origin.top)/sy];
    const previous = new Map();
    if (animate && sx && sy) {
      for (const piece of board.querySelectorAll('.map-room [data-piece]')) {
        previous.set(piece.dataset.piece, { room:piece.closest('.map-room').dataset.room, local:piece.classList.contains("self") || (isMonster() && piece.dataset.piece === "killer"), point:center(piece.getBoundingClientRect()) });
      }
    }
    board.dataset.game = state.code;
    // Leave active animations attached when another player's update redraws the rooms.
    board.querySelectorAll('.map-room').forEach(room => room.remove());
    board.insertAdjacentHTML('afterbegin', markup);
    const pieces = new Map([...board.querySelectorAll('.map-room [data-piece]')].map(p => [p.dataset.piece,p]));
    const tails=new Map();
    for (const copy of board.querySelectorAll('.moving-piece')) {
      const target = pieces.get(copy.dataset.piece);
      // Chain projected moves of the same piece without delaying authoritative state.
      const id=copy.dataset.piece;
      if(animate&&target&&movement?.piece===id&&movement.route[0]===copy.dataset.destination&&
        movement.route.at(-1)!==copy.dataset.destination&&copy.travel26){
        copy.dataset.destination=movement.route.at(-1);
        tails.set(id,copy.travel26);
      }else if (animate && target && target.closest('.map-room').dataset.room === copy.dataset.destination) {
        target.classList.add('in-transit');
      } else {
        copy.getAnimations().forEach(animation => animation.cancel());
        copy.remove();
      }
    }
    for (const [id,piece] of pieces) {
      const from = previous.get(id);
      if (!from || piece.classList.contains('in-transit')) continue;
      const destination = piece.closest('.map-room').dataset.room;
      const to = piece.getBoundingClientRect(), end = center(to);
      const dx = (from.point[0]-end[0])*sx, dy = (from.point[1]-end[1])*sy;
      if (Math.hypot(dx,dy) < 1) continue;
      const route = movement?.piece === id ? movement.route : null;
      const walking = route && route[0] === from.room && route[route.length-1] === destination
        ? walkFrames(route, from.point, end, sx, sy,id==='killer'&&state.killerCharacter==='ghost'?null:
          [...previous].filter(([key])=>key!==id).map(([,p])=>p.point)) : null;
      const copy = piece.cloneNode(true);
      copy.classList.add('moving-piece');
      copy.dataset.destination = destination;
      copy.setAttribute('aria-hidden', 'true');
      copy.style.left = (to.left - origin.left) + 'px';
      copy.style.top = (to.top - origin.top) + 'px';
      copy.style.width = to.width + 'px';
      copy.style.height = to.height + 'px';
      board.append(copy);
      piece.classList.add('in-transit');
      let release;
      const match43=state.matchId;
      copy.travel26=new Promise(resolve=>{release=resolve});
      const run=()=>{
      if(!copy.isConnected||!state||state.matchId!==match43){copy.remove();release();return}
      copy.removeAttribute('data-wait26');
      let trail;
      if(walking){
        const [a,b]=walking.points;
        copy.heading53=Math.atan2(b[0]-a[0],b[1]-a[1]);
        walking.frames[0].easing='ease-in';
        walking.frames[walking.frames.length-2].easing='ease-out';
      }
      if(walking)mansion.trail(walking.points,id==='killer'&&state.killerCharacter==='ghost',walking.duration);
      if (walking && route.length > 1) {
        trail = document.createElementNS('http://www.w3.org/2000/svg','polyline');
        trail.setAttribute('points', walking.points.join(' '));
        trail.setAttribute('class','walk-trail');
        $('#connections').append(trail);
      }
      const tunnel46=!walking&&MANOR.passageExits[from.room]?.includes(destination)&&!document.body.matches('.economy,.still-manor')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
      if(tunnel46)copy.dataset.tunnel46='1';
      const origin46='translate('+dx+'px,'+dy+'px)';
      const frames = tunnel46?[
        {offset:0,transform:origin46,opacity:1},{offset:.45,transform:origin46+' scale(.25)',opacity:0},
        {offset:.55,transform:'scale(.25)',opacity:0},{offset:1,transform:'scale(1)',opacity:1}
      ]:walking ? walking.frames : from.room === destination
        ? [{transform:`translate(${dx}px,${dy}px)`},{transform:'translate(0,0)'}]
        : [{opacity:0,transform:'scale(.7)'},{opacity:1,transform:'scale(1)'}];
      const motion = copy.animate(frames, { duration:tunnel46?1100:walking?.duration || 240, delay:walking ? 160 : 0, fill:'backwards', easing:walking ? 'linear' : 'ease-out' });
      if(walking){
        // Use the animation clock so interrupted paths do not leave delayed footsteps behind.
        const gates=walking.frames.filter(f=>f.gate);
        let next=0;
        function crossing(){
          if(!state||state.matchId!==match43){motion.cancel();return}
          if(!copy.isConnected||motion.playState==='finished'||motion.playState==='idle')return;
          const time=motion.currentTime-160;
          const frame=gates[next];
          if(frame){
            const left=frame.offset*walking.duration-time;
            if(left<260&&!copy.dataset.gate){
              const door=MANOR.doorMarks[edgeId(route[next],route[next+1])];
              if(door&&(id!=='killer'||state.killerCharacter!=='ghost')){
                copy.dataset.gate=walking.points[frame.gate].join(',');
                copy.dataset.approach=walking.points[frame.gate-1].join(',');
              }
              if(id!=='killer'||state.killerCharacter!=='ghost')mansion.door(MANOR.doorMarks[edgeId(route[next],route[next+1])]);
            }
            if(left<=0){
              const room=roomById(route[++next]);
              if($('#game').classList.contains('use-space')&&(id!=='killer'||state.killerCharacter!=='ghost'))
                {
                const ear=me()?.position,path=ear?movePath(ear,room.id,15,true):[];
                const walls=path.filter((r,i)=>i&&state.barricades.includes(edgeId(path[i-1],r))).length;
                if(copy.dataset.gate)sound.play('hinge45',0,pan39(room.id,ear,1.3),0,{steps:Math.max(0,path.length-1),walls,room:room.id,ear});
                sound.play('floor-'+room.id,0,pan39(room.id,ear,1.3),id==='killer'?5:Object.keys(CONTENT.survivors).indexOf(state.players.find(p=>p.id===id)?.character),{steps:Math.max(0,path.length-1),walls,room:room.id,ear});
                }
              delete copy.dataset.gate;delete copy.dataset.approach;
            }
          }
          if(next<gates.length)requestAnimationFrame(crossing);
        }
        requestAnimationFrame(crossing);
      }
      window.faceTravel(copy,walking); window.animateWalk(copy,walking);
      if (walking && !window.browsing23() && document.body.classList.contains('camera') && document.body.classList.contains('follow')) trackWalk(copy);
      motion.onfinish = motion.oncancel = () => {
        if (trackingPiece === copy) {
          trackingPiece = null;
          if (copy.isConnected && state?.status === 'playing') {
            lastMapFocus = '';
            followPosition(currentPosition());
          }
        }
        trail?.remove();
        copy.remove();
        if(!state||state.matchId!==match43){release();return}
        const target = board.querySelector(`.map-room [data-piece="${CSS.escape(id)}"]`);
        if (target?.closest('.map-room').dataset.room === destination&&!board.querySelector('.moving-piece[data-piece="'+CSS.escape(id)+'"]'))target.classList.remove('in-transit');
        release();
      };
      };
      if(tails.has(id)){copy.dataset.wait26='';tails.get(id).then(run)}
      else run();
    }
  }

  // Centre and width of each printed nameplate in board coordinates.
  const plates = {
    s1:[49,79,54], s2:[176,98,57], s3:[255,55,53], s4:[336,75,53], s5:[270,190,51],
    k1:[49,174,48], k2:[52,245,53], k3:[176,147,58], k4:[180,206,56], k5:[180,249,56],
    z1:[116,300,66], z2:[222,298,59], z3:[332,298,54], z4:[251,248,60], z5:[366,201,38]
  };
  let previousRoomsMarkup;
  const routes = $('#move-routes');
  const routeList = $('#route-list');
  let guideTarget;
  function clearMoveGuide() {
    guideTarget = null; $('#manor-map').walk40=null; house.clear();
    $('.move-guide')?.remove();
  }
  function guideMove(event) {
    if (event.pointerType === 'touch') return;
    const target = event.target.closest('.map-room.reachable, [data-move-to]');
    if (!target || (event.type === 'pointermove' && (guideTarget === target || !event.movementX && !event.movementY))) return;
    if (event.type === 'pointerout' && target.contains(event.relatedTarget)) return;
    clearMoveGuide();
    if (event.type === 'pointerout' || event.type === 'focusout' || routes.classList.contains('hidden')) return;
    const id = target.dataset.room || target.dataset.moveTo;
    if (!routeList.querySelector('[data-move-to="' + id + '"]')) return;
    guideTarget = target;
    const path=movePath(currentPosition(), id, 3, isMonster());
    drawPath(path,'move-guide');house.preview(path);$('#manor-map').walk40=path;
  }
  for (const parent of [routeList, $('#map-rooms')]) {
    for (const type of ['pointermove','pointerout','focusin','focusout']) parent.addEventListener(type, guideMove);
  }
  routes.addEventListener('toggle', clearMoveGuide);
  function renderRoutes(position, reachable) {
    clearMoveGuide();
    const moves = canAct() && (!pendingAction || pendingAction.type === 'move') ? reachable : [];
    routes.classList.toggle('hidden', !moves.length);
    if (!moves.length) {
      routes.open = false;
      routeList.replaceChildren();
      return;
    }
    $('#route-summary').textContent = `Куда пойти? · Вариантов: ${moves.length}`;
    const html = moves.map(id => ({
      room: roomById(id),
      path: movePath(position, id, 3, isMonster())
    })).sort((a, b) => a.path.length - b.path.length).map(({ room, path }) => {
      const steps = path.length - 1;
      const via = steps > 1 ? '<small class="via-rooms">через ' + path.slice(1,-1).map(id => roomById(id).code).join(' → ') + '</small>' : '';
      const noisy = steps === 3 && !state.flare;
      const blocked = isMonster() && state.barricades.includes(edgeId(position, room.id));
      const effect = blocked ? 'Снести баррикаду' : noisy ? warning('Шум') + ' Шум' : '';
      const length = steps ? steps + (steps === 1 ? ' шаг' : ' шага') : 'Остаться';
      return `<button type="button" class="route-option zone-${room.zone}" data-move-to="${room.id}">
        <b>${room.code}</b><span>${esc(room.name)}<small>${length}${effect ? ' · ' + effect : ''}</small>${via}</span>
      </button>`;
    }).join('');
    if (routeList.innerHTML !== html) routeList.innerHTML = html;
  }
  routeList.addEventListener('click', event => {
    const id = event.target.closest('[data-move-to]')?.dataset.moveTo;
    if (!id || !canAct() || (pendingAction && pendingAction.type !== 'move') || !reachableRooms().includes(id)) return;
    routes.open = false;
    $('#map-rooms').querySelector(`[data-room="${id}"]`)?.click();
  });

  // Only follow the local selection. Other players' updates must preserve manual panning.
  let lastMapFocus = '';
  function followPosition(position) {
    const key = [state.code, state.youId, position].join('/');
    if (lastMapFocus === key) return;
    lastMapFocus = key;
    if (window.browsing23() || !document.body.classList.contains('follow') || trackingPiece?.isConnected || !position || state.status !== 'playing' || pan?.dragging) return;
    const room = $('.map-room.current');
    const piece = room?.querySelector(isMonster() ? '.killer-token' : '.token.self');
    if (!piece) return;
    const view = mapView.getBoundingClientRect();
    const fits = element => {
      const box = element.getBoundingClientRect();
      return box.left >= view.left + 6 && box.right <= view.left + mapView.clientWidth - 6 &&
        box.top >= view.top + 6 && box.bottom <= view.top + mapView.clientHeight - 6;
    };
    if (fits(piece) && fits(room.querySelector('.room-name'))) return;
    centerPosition(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
  }

  const legend = $('#map-legend');
  function renderLegend() {
    const supply = state.barricadeSupply;
    const sighting = Boolean($('.killer-token.last-seen'));
    const key = [supply.survivors, supply.monster, sighting].join('/');
    if (legend.dataset.key === key) return;
    legend.dataset.key = key;
    const label = (symbol, title) => `<span class="legend-item">${icon(symbol, 'legend-noise')}${title}</span>`;
    const endpoint = id => {
      const room = roomById(id);
      return `<button type="button" data-locate="${id}" aria-label="Показать на плане: ${room.code} ${room.name}"><b>${room.code}</b> ${room.name}</button>`;
    };
    const pairs = MANOR.rooms.filter(room => room.secretPassage && room.zone === 'blue').map(room =>
      `<div class="passage-pair"><strong>${room.secretPassage}</strong>${endpoint(room.id)}<span aria-hidden="true">↔</span>${endpoint(MANOR.passageExits[room.id][0])}</div>`);
    const wasOpen = legend.querySelector('details')?.open;
    legend.innerHTML = `<div class="legend-signs"><span class="legend-zones" title="К — красная зона, С — синяя, З — зелёная" aria-label="Красная, синяя и зелёная зоны"><i class="zone-dot red"></i>К<i class="zone-dot blue"></i>С<i class="zone-dot green"></i>З</span>
      ${label('search', 'Поиск')}${label('radio', 'Передатчик')}${label('tools', 'Склад')}${label('sound', 'Шум')}
      <span class="legend-item">${warning('Действие создаст шум')}Будет шум</span>
      ${sighting ? '<span class="legend-item"><b>?</b> Последняя известная позиция убийцы</span>' : ''}
    </div>
    <div class="mark-list"><span><b class="safe">●</b> Доступно</span><span><b class="risk">!</b> Убийца</span><span><b class="friend">♟</b> Союзник</span><span><b class="gear">◆</b> Предмет</span><span><b class="shortcut">⇆</b> Выход прохода</span></div>
    <div class="legend-reserve">Баррикады <span>Выжившие <b>${supply.survivors}/7</b></span><span>Убийца <b>${supply.monster}/7</b></span></div>
    <details class="passage-guide" ${wasOpen ? "open" : ""}><summary>${icon('passage','legend-noise')}Тайные проходы</summary>
      <p>Нажмите на название, чтобы найти комнату на плане без перемещения.</p>
      ${pairs.join('')}
    </details>`;
  }
  let locateTimer;
  function locateRoom(event) {
    const button = event.target.closest('[data-locate],[data-stop],[data-goal]');
    if (!button) return;
    const wasPressed = button.getAttribute('aria-pressed') === 'true';
    clearRoutePreview();
    if (wasPressed) return;
    trackingPiece = null;
    if (button.dataset.stop) previewRoute(button);
    const room = $('#map-rooms').querySelector(`[data-room="${button.dataset.locate || button.dataset.stop || button.dataset.goal}"]`);
    const face = room.querySelector('.room-face').getBoundingClientRect();
    const view = mapView.getBoundingClientRect();
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    mapView.scrollIntoView({block:'nearest', behavior});
    mapView.scrollBy({ left:face.left + face.width / 2 - view.left - mapView.clientWidth / 2,
      top:face.top + face.height / 2 - view.top - mapView.clientHeight / 2, behavior });
    room.classList.add('located');
    locateTimer = setTimeout(clearRoutePreview, button.dataset.stop ? 5000 : 3000);
  }
  $('#map-frame').addEventListener('click', locateRoom);
  const hints = $('#game-hints');
  function closeHints() {
    hints.open = false;
    hints.querySelector('summary').focus({preventScroll:true});
  }
  $('#objective-note').addEventListener('click', event => {
    if (event.target.closest('[data-goal]')) closeHints();
    locateRoom(event);
  });
  document.addEventListener('click', event => {
    if (hints.open && !hints.contains(event.target)) hints.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && hints.open) {
      event.preventDefault();
      closeHints();
    }
  }, true);

  function renderMapPrompt(reachable) {
    const action = pendingAction;
    const card = action?.cardId && state.hand?.find(value => value.uid === action.cardId);
    const item = action?.itemId && me().inventory?.find(value => value.uid === action.itemId);
    const twoRooms = action?.type === 'level-barricade' || card?.kind === 'methodical';
    let hint;
    if (!action) {
      hint = !canAct() ? turnHint() : reachable.length ? 'Нажмите на золотую локацию или выберите её из списка.' : 'Выберите действие в панели действий';
    } else if (twoRooms) {
      const first = roomById(action.fromId || action.roomId);
      const title = card?.name || 'Баррикада';
      hint = first ? `${title} · 2/2 · ${first.code} → выберите соседнюю комнату` : `${title} · 1/2 · выберите первую комнату`;
    } else if (action.type === 'choose-sense') {
      hint = 'Выберите зону в панели действий';
    } else if (action.type === 'play-card' && card) {
      hint = card.kind === 'stalk' ? 'Слежка · выберите текущую комнату или цель в пределах 2 шагов' : reachable.length ? `«${card.name}»: выберите золотую цель` : `«${card.name}»: проверьте условия в панели действий`;
    } else if (item) {
      hint = item.kind === 'axe' ? 'Выберите комнату за баррикадой' : `«${item.name}»: выберите золотую цель`;
    } else {
      const instructions = {
        move: 'Выберите комнату на плане или в списке.',
        escape: 'Отступление · выберите соседнюю комнату',
        unbarricade: 'Выберите комнату за баррикадой',
        'wild-repeat': 'Дикая ярость · выберите цель повтора'
      };
      hint = instructions[action.type] || 'Завершите выбор в панели действий';
    }
    $('#map-instruction').textContent = hint;
    $('#map-cancel').hidden = !action || (!reachable.length && !twoRooms);
  }
  function cancelTarget() {
    const action = pendingAction;
    if (!action) return;
    pendingAction = null;
    renderMap();
    renderActions();
    const section = action.cardId || action.itemId ? 'cards' : 'action-heading';
    if (section !== 'cards') jumpToSection(section);
    const source = action.cardId ? $('[data-card="' + action.cardId + '"]') :
      action.itemId ? $('[data-item="' + action.itemId + '"]') : $('[data-action="' + (action.action || action.type) + '"]');
    source?.focus({ preventScroll: true });
    if (source && section === 'cards') {
      source.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }
  $('#map-cancel').addEventListener('click', cancelTarget);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && $('[data-cancel-swap]') &&
        !$('dialog[open]') && !event.target.matches('input,textarea,select')) {
      event.preventDefault();
      return setReplacement(null);
    }
    if (event.key === 'Escape' && !event.defaultPrevented && $('.payment') && !$('dialog[open]') &&
        !event.target.matches('textarea,select,input:not([data-cost-choice])')) {
      event.preventDefault();
      return cancelTarget();
    }
    if (event.key !== 'Escape' || event.defaultPrevented || $('#map-cancel').hidden ||
        event.target.matches('input,textarea,select') || $('dialog[open]') || state?.status !== 'playing') return;
    event.preventDefault();
    cancelTarget();
  });
  function renderMap() {
    const turn = turnToken();
    const marker = id => 'data-piece="' + esc(id) + '"' + (turn === id ? ' data-turn="active"' : '');
    const position = currentPosition(), reachable = reachableRooms();
    $('#map-center').disabled = !position;
    renderRoutes(position, reachable);
    $('#barricade-lines').innerHTML = state.barricadeDetails.map(({ edge, owner }) => {
      const [x, y, angle] = MANOR.doorMarks[edge];
      return `<g class="${owner}" transform="translate(${x} ${y}) rotate(${angle})"><title>Баррикада ${owner === 'monster' ? 'убийцы' : 'выживших'}</title><path d="M-9-3 9 3M-9 3 9-3"/><rect x="-12" y="-2" width="24" height="4"/></g>`;
    }).join('');
    const roomsMarkup = MANOR.rooms.map(room => {
      const tokens = [], visibleNames = [];
      const killer = CONTENT.killers[state.killerCharacter];
      if (state.killerPosition === room.id) visibleNames.push(state.killerName);
      else if (!isMonster() && !state.killerPosition && state.lastKnownKillerPosition === room.id) visibleNames.push('Последняя известная позиция убийцы');
      if (!isMonster() || state.status === 'ended') {
        state.players.filter(p => p.role === 'survivor' && !p.escaped && p.position === room.id).forEach(player => {
          visibleNames.push(player.characterName);
          tokens.push(`<span ${marker(player.id)} class="token ${player.hp === 0 ? 'dead' : player.hp === 1 ? 'wounded' : ''} ${player.id === state.youId ? 'self' : ''}" title="${esc(player.characterName)}${player.hp === 0 ? ' · смертельное ранение' : player.hp === 1 ? ' · ранен' : ''}">${pieceFace(character(player), player.hp ? player.characterName[0] : '×',player.inventory)}</span>`);
        });
        if (state.killerPosition === room.id) tokens.push(`<span ${marker("killer")} class="token killer-token" title="Убийца">${pieceFace(killer, '△')}</span>`);
        if (!state.killerPosition && state.lastKnownKillerPosition === room.id) tokens.push(`<span class="token killer-token last-seen" title="Последняя известная позиция убийцы">${pieceFace(killer, '?')}</span>`);
        if (state.traps.includes(room.id)) tokens.push('<span class="room-token" title="Капкан">⌁</span>');
      } else if (state.killerPosition === room.id) tokens.push(`<span ${marker("killer")} class="token killer-token" title="Вы">${pieceFace(killer, '△')}</span>`);
      const noiseCount = state.noises.filter(noise => noise.roomId === room.id).length;
      if (noiseCount) tokens.push(`<span class="noise-marker" title="Шум: ${noiseCount}">${icon('sound')}${noiseCount > 1 ? `<b>×${noiseCount}</b>` : ''}</span>`);
      const features = [room.search && ['search', 'Поиск'], room.radio && ['radio', 'Передатчик'],
        room.entrance && ['move', 'Главный вход'], room.secret && ['move', 'Потайной выход'],
        room.secretPassage && ['passage', 'Проход ' + room.secretPassage],
        room.id === 'z3' && ['tools', 'Склад инструментов · только в варианте «Есть план!»']].filter(Boolean);
      const noisyMove = reachable.includes(room.id) && !isMonster() && !state.flare &&
        ((!pendingAction || pendingAction.type === 'move') && me().character === 'william' && distance(position, room.id, 3) === 3 ||
          pendingAction?.type === 'use-item' && me().inventory.some(card => card.uid === pendingAction.itemId && card.kind === 'whiskey'));
      const available = reachable.includes(room.id);
      const localMenu = !available && position === room.id && !pendingAction && !state.editor && state.status==='playing' && !state.spectator;
      const moving = available && (!pendingAction || pendingAction.type === 'move');
      const path = moving ? movePath(position, room.id, 3, isMonster()) : [];
      const hints = [position === room.id && 'Вы здесь', localMenu && 'Открыть доступные действия', available && 'доступная цель',
        moving && (path.length === 1 ? 'остаться' : 'шагов: ' + (path.length - 1)),
        path.length > 2 && 'через ' + path.slice(1,-1).map(id => roomById(id).code).join(', '),
        moving && isMonster() && state.barricades.includes(edgeId(position, room.id)) && 'снести баррикаду',
        noisyMove && 'будет шум'].filter(Boolean);
      const flags = features.map(([symbol, label]) => `<span title="${label}">${icon(symbol)}${symbol === 'search' ? 'Поиск' : symbol === 'tools' ? 'Склад' : symbol === 'passage' ? '<b class="passage-mark">' + room.secretPassage + '</b>' : ''}</span>`).join('');
      const points = MANOR.outlines[room.id];
      const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
      const left = Math.min(...xs), top = Math.min(...ys);
      const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
      const shape = points.map(([x, y]) => `${100*(x-left)/width}% ${100*(y-top)/height}%`).join(',');
      const [cx, cy, plate] = plates[room.id];
      const label = `--label-x:${100*(cx-left)/width}%;--label-y:${100*(cy-top)/height}%;--plate:${100*plate/width}%`;
      const geometry = `left:${left/413*100}%;top:${top/320*100}%;width:${width/413*100}%;height:${height/320*100}%;clip-path:polygon(${shape})`;
      const face = `left:${100*((room.x-room.w/2)*413-left)/width}%;top:${100*((room.y-room.h/2)*320-top)/height}%;width:${room.w*413/width*100}%;height:${room.h*320/height*100}%`;
      return `<button class="map-room zone-${room.zone} ${reachable.includes(room.id) ? 'reachable' : ''} ${position === room.id ? 'current' : ''}" style="${geometry}" data-room="${room.id}" tabindex="${available || localMenu ? 0 : -1}" aria-disabled="${!available && !localMenu}" aria-label="${esc(room.code)} ${esc(room.name)} ${features.map(([, label]) => label).join(', ')}${visibleNames.length ? ', ' + esc(visibleNames.join(', ')) : ''}${noiseCount ? ', шум: ' + noiseCount : ''}${hints.length ? ', ' + esc(hints.join(', ')) : ''}"><svg class="room-edge" viewBox="${left} ${top} ${width} ${height}" preserveAspectRatio="none" aria-hidden="true"><polygon points="${points.join(' ')}"/></svg><span class="room-name" style="${label}"><span class="room-code">${noisyMove ? warning("Здесь будет шум") : ""}${room.code}</span>${esc(room.name)}</span><span class="room-face" style="${face}"><span class="floor20" aria-hidden="true">${Object.keys(state.floorMarks?.[room.id]||{}).map(k=>({wood:'╱╲',blood:'●',lamp:'✧',chair:'▰',fight:'✷',steps:'⠢',shell:'⁍',drawer:'▱'})[k]).join('')}</span><span class="room-flags">${flags}</span><span class="token-layer">${tokens.join('')}</span></span></button>`;
    }).join('');
    if (roomsMarkup !== previousRoomsMarkup) {
      updateRooms(roomsMarkup, state.movement);
      previousRoomsMarkup = roomsMarkup;
    }
    showMovement(state.movement);
    followPosition(position);
    renderMapPrompt(reachable);
    const here = position && roomById(position);
    const actor = isMonster() ? state.killerName : me().characterName;
    $('#board-name').textContent = state.status === 'ended' ? `Финал · ${state.killerName} — ${roomById(state.killerPosition).name}`
      : here ? `${actor} · ${here.code} · ${here.name}` : 'План особняка';
    renderLegend();
  }
  function warning(text) {
    return `<b class="noise-warning" title="${esc(text)}" role="img" aria-label="${esc(text)}">▲</b>`;
  }
  function itemNoise(card) {
    if (card?.kind === 'flare') return 'Шум переносится к убийце';
    if (state.flare) return '';
    if (card?.kind === 'whiskey') return 'Шум в выбранной соседней комнате';
    return ['herb', 'camera', 'toolbox'].includes(card?.kind) ? 'Шум в вашей комнате' : '';
  }
  function drawNoise(card) {
    if (!card?.noise || state.flare) return false;
    if (state.pendingSearch) return me().character !== 'anna' && !me().silent;
    return state.reward !== 'decoy';
  }
  function specialItems() {
    return me().inventory.filter(card => card.action === 'main' && canUseItem(card));
  }
  function actionNoise(type) {
    if (isMonster()) return '';
    if (type.startsWith('special-item:')) return itemNoise(me().inventory.find(card => card.uid === type.split(':')[1]));
    if (type === 'use-special') {
      const items = specialItems();
      return items.length === 1 ? itemNoise(items[0]) : '';
    }
    if (state.flare) return '';
    if (type === 'repair') return 'Ремонт создаёт шум';
    if (type === 'move' && me().character === 'william') return 'Шум только на третьем шаге';
    if (type === 'search' && me().character !== 'anna' && !me().silent) return 'Возможен шум, если попадётся шумная карта';
    if (['keep-search','drop-search'].includes(type) && drawNoise(state.pendingSearch)) return 'Шум при любом выборе';
    if (type === 'supply-skip' && state.supplyChoices.some(drawNoise)) return 'Шум при любом выборе';
    return '';
  }
  function actionButton(type, name, detail, iconName, options = {}) {
    const action=type.split(':')[0];
    const tiles={move:0,escape:0,search:isMonster()?13:1,repair:2,'level-barricade':3,unbarricade:4,'clear-fear':5,'secret-step':6,exchange:7,'give-key':7,'keep-search':7,'use-special':8,defense:9,'resolve-attack':9,'end-turn':10,'skip-escape':10,'cancel-pending':10,'drop-search':10,'ghost-search':13,'wild-repeat':14,'panic-wound':15};
    let tile=tiles[action]??11;
    if(action==='defense'||action==='special-item'){
      const kind=me()?.inventory?.find(c=>c.uid===type.split(':')[1])?.kind;
      tile=({ammo:12,revolver:12,axe:4,lantern:8,herb:5,toolbox:2,barricade:3})[kind]??tile;
    }
    const art41=isMonster()&&['search','move','ghost-search','wild-repeat','panic-wound'].includes(action)?({butcher:6,maniac:7,ghost:8})[state.killerCharacter]:['move','search','repair','clear-fear','use-special','unbarricade'].indexOf(action);
    const tile50=isMonster()?({move:0,search:7,'ghost-search':7,'end-turn':8})[action]:({'secret-step':6,'finish-free':8})[action]??(art41>=0?art41:undefined);
    const artwork=tile50!==undefined?'<i class="art41 face50" aria-hidden="true" style="--art41:'+tile50%3*50+'% '+Math.floor(tile50/3)*50+'%"></i>':art41>=0?'<i class="art41" aria-hidden="true" style="--art41:'+art41%3*50+'% '+Math.floor(art41/3)*50+'%"></i>':window.etch37(action)||'<i class="art23" aria-hidden="true" style="background-position:'+((tile%4)*100/3)+'% '+(Math.floor(tile/4)*100/3)+'%"></i>';
    if(!isMonster()&&['move','search','repair','clear-fear','use-special','unbarricade'].includes(action)){
      if(options.disabled&&me()?.acted)detail='Основное действие потрачено';
      else if(options.disabled&&action==='repair'&&state.killerPosition===me()?.position)detail='Убийца в этой локации';
      else if(options.disabled&&action==='search'&&!state.searchCardsLeft)detail='Колода поиска пуста';
      else if(options.disabled&&action==='repair'&&state.radio.complete)detail='Передатчик уже работает';
      else if(options.disabled&&action==='repair'&&state.radio.repairedThisRound)detail='Уже чинили в этом раунде';
      else if(!options.disabled)detail='1 действие · '+detail;
    }
    const noise = actionNoise(type);
    const activeItems52=type==='use-special'&&!options.disabled?specialItems():[];
    const preview52=window.consequence52(state,me(),type,options.disabled,noise,activeItems52.length===1?activeItems52[0]:null);
    const why55=window.forecast55(state,me(),action,options.disabled,noise,activeItems52.length===1?activeItems52[0]:null);
    if(options.disabled&&why55)detail=why55;
    const stamp52=tile50!==undefined&&!options.disabled&&preview52.cost?'<em class="cost52">'+esc(preview52.cost)+'</em>':'';
    if (noise && !options.disabled) {
      name = warning(noise) + name;
      if (type === 'search') detail += ' · возможен шум';
    }
    return `<button class="action-btn ${options.danger ? 'danger' : ''} ${options.selected ? 'selected' : ''}" data-action="${type}" ${options.key ? `aria-keyshortcuts="${options.key}"` : ""} data-why55="${esc(why55||detail)}" data-effect52="${esc([preview52.line,why55].filter(Boolean).join(' · '))}" title="${esc(detail)}" ${options.disabled ? 'disabled' : ''}>${artwork}${stamp52}${icon(iconName)}<span>${name}<small>${detail}</small></span>${options.key ? `<kbd>${options.key}</kbd>` : ''}</button>`; }
  function cardFace(card, extra = '', inventory = false) {
    const noise = inventory ? itemNoise(card) : drawNoise(card) ? 'Шум при любом выборе' : '';
    if (state.crossroads && card.kind === 'key') card = { ...card, text: 'Личный ключ. Соберите три для побега. Место в рюкзаке не занимает.' };
    if (card.kind === 'map') card = { ...card, text: state.crossroads
      ? 'Соберите 3 личных ключа и начните раунд в Саду (З5) с планом в своём рюкзаке.'
      : 'Соберите 5 ключей и начните раунд всей командой в Саду (З5). План нужен одному из героев.' };
    const official = { key: 'item-key', toolbox: 'item-toolbox', fertilizer: 'item-fertilizer', axe: 'item-axe', herb: 'item-herb', map: 'manor-board' };
    const pictogram = ['adrenaline', 'barricade', 'sword', 'shortSword', 'lantern'].includes(card.kind);
    const art = official[card.kind] ? `/assets/official/${official[card.kind]}.webp` : `/assets/items/${card.kind}.jpg`;
    const category = card.action === 'free' ? 'Дополнительное действие' : card.action === 'main' ? 'Особое действие' : card.action === 'defense' ? `Защита${card.defense ? ` +${card.defense}` : ''}` : card.kind === 'key' ? (state.crossroads ? 'Личный ключ' : 'Общий ключ') : 'Постоянный предмет';
    return `<div data-object26="${esc(card.kind)}" data-frame="${card.action||card.kind}" data-pointer-item="${esc(card.uid)}" class="item-card ${card.kind === 'key' ? 'key-card' : ''}"><div class="item-art" ${pictogram||art42(card.kind) ? '' : `style="background-image:url('${art}')"`} role="img" aria-label="Иллюстрация: ${esc(card.name)}">${window.art49(card.kind)||art42(card.kind)||(pictogram ? window.etching26(card.kind) : '')}</div><div class="item-copy"><span class="card-kind">${noise ? warning(noise) + noise + ' · ' : ''}${category}</span><strong>${esc(card.name)}</strong><p class="card-description">${esc(card.text)}</p>${extra}<button type="button" class="inspect-item" aria-haspopup="dialog" aria-label="Подробнее · ${esc(card.name)}">Подробнее ↗</button></div></div>`;
  }
  function advice45(hero,card){
    const text=guide45.advice(state,hero,card,movePath);
    return text?'<small class="tip45">'+esc(text)+'</small>':'';
  }
  function renderPending() {
    if (state.pendingSearch) {
      const needsSpace = me().inventory.length >= me().maxSlots && state.pendingSearch.kind !== 'key';
      $('#actions').innerHTML = `${cardFace(state.pendingSearch,advice45(me(),state.pendingSearch))}${actionButton('keep-search', 'Оставить карту', needsSpace ? 'Затем выберите заменяемый предмет в рюкзаке' : 'Забрать находку', 'keep', { key: '1' })}${actionButton('drop-search', 'Сбросить', drawNoise(state.pendingSearch) ? 'При сбросе тоже будет шум' : 'Без шума', 'discard', { key: '2' })}`;
    } else if (state.phase === 'equipment-target') {
      $('#actions').innerHTML = isMonster()
        ? '<p class="supply-intro">Экипировка выживших</p><p class="special-note">Команда выбирает получателя. Карты и инвентари героев скрыты от вас.</p>'
        : `<p class="supply-intro">Шаг 1 · получатель экипировки</p><p class="special-note">Сначала выберите героя. Только после этого откроются две карты; отмеченная карта создаст шум в его локации.</p>${state.players.filter(player => player.role === 'survivor').map(target => actionButton(`equip:${target.id}`, target.characterName, `${target.hp}/2 здоровья · инвентарь ${target.inventory.length}/${target.maxSlots}`, 'person')).join('')}`;
    } else if (state.phase === 'equipment') {
      const target = heroById(state.equipmentTargetId), ownsTarget = target?.controllerId === state.controllerId;
      const cards = state.supplyChoices.map(card => cardFace(card)).join('');
      $('#actions').innerHTML = `<p class="supply-intro">Карты для ${esc(target?.characterName || 'героя')} ${isMonster() ? '' : '· осталось: ' + state.equipmentCardsLeft}</p>${ownsTarget ? state.supplyChoices.map((card, index) => `${cardFace(card,advice45(target,card))}<button class="action-btn ${supplyChoice === index ? 'selected' : ''}" data-supply="${index}">${icon('keep')}<span>${state.supplyChoices.some(drawNoise) ? warning("Шум у получателя при любом выборе") : ""}Взять «${esc(card.name)}»<small>${target.inventory.length >= target.maxSlots && card.kind !== 'key' ? 'Потребуется заменить предмет' : state.supplyChoices.length === 1 ? 'Забрать последнюю карту' : 'Одна карта, другая будет сброшена'}</small></span></button>`).join('') + actionButton('supply-skip', state.supplyChoices.length === 1 ? 'Сбросить карту' : 'Сбросить обе', state.supplyChoices.some(drawNoise) ? 'Шум у получателя при любом выборе' : 'Без шума', 'discard') : `${cards}<p class="special-note">Выбор карты выполняет игрок, управляющий получателем.</p>`}`;
    }
  }
  function setReplacement(choice) {
    const previous = supplyChoice;
    supplyChoice = choice;
    renderActions();
    if (choice !== null) return focusChoice($('#inventory'));
    const source = previous === -2 ? '[data-action="keep-search"]' :
      typeof previous === 'number' ? '[data-supply="' + previous + '"]' :
      '[data-action="marco:' + previous.kind + '"]';
    const button = $('#actions ' + source);
    if (!button || button.disabled) return focusChoice($('#action-heading'));
    button.focus({ preventScroll: true });
    button.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  function renderReplacement() {
    const incoming = supplyChoice === -2 ? state.pendingSearch?.name :
      typeof supplyChoice === 'number' ? state.supplyChoices[supplyChoice]?.name :
      supplyChoice.kind === 'adrenaline' ? 'Адреналин' : 'Транквилизатор';
    const hero = me();
    const incomingCard = supplyChoice===-2 ? state.pendingSearch : typeof supplyChoice==='number' ? state.supplyChoices[supplyChoice] : null;
    $('#inventory').innerHTML = `<div class="swap-heading">
      ${incomingCard?'<div class="new-option">Новая карта · '+cardFace(incomingCard)+'</div>':''}
      <strong>Рюкзак полон · ${esc(hero.characterName)} · ${hero.inventory.length}/${hero.maxSlots}</strong>
      <p>Чтобы взять «${esc(incoming)}», выберите одну карту для сброса.</p>
      <button type="button" data-cancel-swap aria-keyshortcuts="Escape">Назад без замены · Esc</button></div>
      <div class="inventory-items">${hero.inventory.map((card, index) =>
        `<div class="inventory-object">${cardFace(card, '', true)}${card.kind==='revolver'?rounds58:''}<div class="item-controls">
          ${incomingCard?'<small class="delta32">'+esc(compare32(hero,card,incomingCard))+'</small>':''}
          <button data-drop="${index}">Сбросить «${esc(card.name)}» и взять «${esc(incoming)}»</button>
        </div></div>`).join('')}</div>`;
  }
  function renderInventory() {
    if (isMonster()) { $('#inventory').innerHTML = ''; return; }
    if (supplyChoice !== null) return renderReplacement();
    const kit=kit32(me().inventory);
    const ammo58=window.table58.ammo(me().inventory);
    const rounds58=ammo58===null?'':'<span class="ammo58 '+(!ammo58?'empty58':'')+'">'+'<i aria-hidden="true"></i>'.repeat(ammo58)+(ammo58?'Карт патронов · '+ammo58:'Нет патронов')+'</span>';
    const hint=kit.loaded?'Револьвер + патроны · защита +4, расходуются патроны':
      me().inventory.some(c=>c.kind==='ammo')?'Для патронов нужен револьвер':
      me().inventory.some(c=>c.kind==='revolver')?'Для выстрела нужны патроны':'';
    const colocated = state.players.filter(p => p.role === 'survivor' && p.id !== state.youId && p.hp && !p.escaped && p.position === me().position);
    $('#inventory').innerHTML = `<div class="inventory-title">Карты активного героя · ${esc(me().characterName)} · ${me().inventory.length}/${me().maxSlots}</div>${hint?'<small class="combo32">'+hint+'</small>':''}<div class="inventory-items">${me().inventory.length ? me().inventory.map((card, index) => `<div class="inventory-object ${kit.loaded&&['revolver','ammo'].includes(card.kind)?'comboPiece32':''}">${cardFace(card, '', true)}<div class="item-controls">${['main', 'free'].includes(card.action) ? `<button data-item="${card.uid}" ${!canUseItem(card) ? 'disabled' : ''}>${itemNoise(card) ? warning(itemNoise(card)) : ''}${card.action === 'free' ? 'Применить' : 'Особое действие'}</button>` : ''}${colocated.map(target => `<button data-give="${card.uid}" data-recipient="${target.id}" ${!canUseFreeAction() || target.inventory.length >= target.maxSlots ? 'disabled' : ''}>Передать · ${esc(target.characterName)}</button>`).join('')}</div></div>`).join('') : '<span class="muted">Пусто</span>'}</div>`;
  }
  function effectiveType(card) { return card.kind === 'roar' && state.killerLevel >= 4 ? 'instant' : card.type; }
  function cardRestriction(card) {
    if (state.awaitingAmulet) return 'Ждём решения об амулете';
    if (state.pendingHandDiscard) return '';
    if (state.maniacBarricades) return 'Сначала разместите баррикады';
    if (state.pendingAttack) {
      if (card.kind !== 'stalk') return 'Недоступна во время защиты';
      return state.pendingAttack.bonus > 0 ? 'Атака уже усилена' : '';
    }
    if (state.phase !== 'monster') return 'Дождитесь хода убийцы';
    if (state.pendingRevealTarget) return 'Сначала выберите жертву';
    if (state.wildRepeatAvailable) return 'Сначала повторите «Дикую ярость»';
    const type = effectiveType(card);
    const planning = type === 'planning' || type === 'hybrid';
    if (planning && state.hadCollision) return 'После столкновения планирование закрыто';
    if (state.hand.length - 1 < card.cost) return `Для оплаты есть ${state.hand.length - 1} из ${card.cost} карт`;
    if (planning && state.killerActions > 0 && !state.powerPlayed) {
      return state.killerActions === 1 ? 'Осталось выполнить одно действие' : 'После двух действий или усиления';
    }
    if (!planning && (state.killerActions < 2 || state.powerPlayed)) {
      return type === 'power' ? 'Только вместо двух действий' : 'Только до действий и усиления';
    }
    return '';
  }
  const sigils = {
    instant: '<path d="M14 2 4 14h7l-1 8 10-13h-7z"/>',
    power: '<path d="m3 12 9-9 9 9-9 9zM8 12l4-4 4 4m-8 4 4-4 4 4"/>',
    planning: '<path d="M2 12Q12 -2 22 12 12 26 2 12ZM12 1v3m0 16v3"/><circle cx="12" cy="12" r="3"/>',
    hybrid: '<path d="m12 2 9 10-9 10L3 12zM12 2v20M3 12h18"/><circle cx="12" cy="12" r="5"/>',
    attack: '<path d="M9 3 3 17M15 5 8 21M21 5l-6 14"/>'
  };
  function renderKillerHand() {
    if (!isMonster()) { $('#killer-hand').innerHTML = ''; return; }
    $('#killer-hand').innerHTML = `<div class="inventory-title">${state.pendingHandDiscard ? 'Новая карта уровня · нажмите на одну карту руки, чтобы сбросить её' : `Колода: ${esc(state.killerName)} · ${state.hand.length}/5 карт · уровень ${state.killerLevel}`}</div><div class="killer-cards">${state.hand.map(card => { const type = effectiveType(card), restriction = cardRestriction(card); return `<button class="killer-card type-${type} ${pendingAction?.cardId === card.uid ? 'selected' : ''}" data-card="${card.uid}" data-kind="${card.kind}" ${restriction ? 'disabled' : ''}>${window.art49(card.kind,true)||window.engrave(card.kind)}<span class="killer-card-meta"><b><svg viewBox="0 0 24 24" aria-hidden="true">${sigils[type] || sigils.attack}</svg>${esc(CONTENT.typeNames[type])}</b><i>Цена ${card.cost}</i></span><strong>${state.pendingHandDiscard ? 'Сбросить · ' : ''}${esc(card.name)}</strong><small>${esc(card.text)}</small>${restriction ? '<span class="card-reason">' + esc(restriction) + '</span>' : ''}</button>`; }).join('')}</div>${state.instinct ? `<div class="instinct"><strong>Результат поиска</strong><br>${esc(state.instinct)}</div>` : ''}<details class="killer-levels"><summary>Способности уровней · сейчас ${state.killerLevel}/5</summary><ol>${state.killerLevels.map((text, index) => `<li class="${index < state.killerLevel ? 'unlocked' : ''}"><b>${index + 1}</b> ${esc(text)}</li>`).join('')}</ol></details>`;
  }
  function defenseOptions(target, items) {
    const { diceCount, skill, shelter, trapBonus } = state.defenseStats;
    const base = skill + shelter + trapBonus;
    // Each die has three equally likely faces. Count all sums, including ties.
    let sums = [0];
    for (let i = 0; i < diceCount; i++) sums = sums.flatMap(n => [n, n + 1, n + 2]);
    function chance(extra) {
      const wins = sums.filter(n => n + base + extra >= state.killerStrength).length;
      return '<b class="defense-odds">Шанс ' + Math.round(100 * wins / sums.length) + '%</b>';
    }
    const modifiers = [skill && 'Навык +' + skill, shelter && 'Укрытие +1', trapBonus && 'Капкан +2'].filter(Boolean);
    const heading = `<div class="defense-summary"><strong>${esc(target.characterName)} · сила атаки ${state.killerStrength}</strong>
      <span>Кубиков: ${diceCount} · на каждом 0, 1 или 2</span>
      ${modifiers.length ? '<span>' + modifiers.join(' · ') + '</span>' : ''}
      <span>При равенстве защита успешна.</span></div>`;
    const choices = items.map(card => {
      const label = card.kind === 'ammo' ? 'Револьвер + патроны' : esc(card.name);
      const detail = card.kind === 'axe' ? 'При защите топор сбрасывается.' : esc(card.text);
      return actionButton('defense:' + card.uid, label + ' · +' + card.defense, chance(card.defense) + detail, 'shield');
    });
    choices.push(actionButton('resolve-attack', 'Защищаться без предмета',
      chance(0) + (trapBonus ? 'Капкан сработает автоматически.' : 'Бросить кубики без расхода предметов.'), 'shield', { danger: items.length > 0 }));
    const bare39=sums.filter(n=>n+base>=state.killerStrength).length;
    const compare=[{name:'Без предмета',defense:0},...items].map(c=>{
      const pct=Math.round(100*sums.filter(n=>n+base+c.defense>=state.killerStrength).length/sums.length);
      const cost=!c.kind?'Без затрат':c.kind==='sword'?'Убийца берёт карту':c.kind==='ammo'?'Расход патронов':c.persistent?'Остаётся':'Сброс';
      const gain=Math.round(100*(sums.filter(n=>n+base+c.defense>=state.killerStrength).length-bare39)/sums.length);
      return '<tr><th>'+esc(c.name)+(gain?' · +'+gain+' п.п.':'')+'</th><td><meter min="0" max="100" value="'+pct+'"></meter> '+pct+'%</td><td>'+cost+'</td></tr>';
    }).join('');
    return heading+'<button type="button" data-duel47="'+esc(target.id)+'">Сцена защиты · выбрать снаряжение</button>'+(items.length?'<details class="odds"><summary>Сравнить защиту и расход</summary><p>При успехе убийца теряет до двух карт из колоды. При провале — '+(target.hp===1?'гибель героя':'−1 здоровье')+'. Бонус указан относительно защиты без предмета.</p><table>'+compare+'</table></details>':'') + choices.join('');
  }

  function renderSpecialActions() {
    if (state.crossroads && !isMonster() && (!me().hp || me().escaped)) {
      $('#actions').innerHTML = '<p class="special-note">Наблюдение за партией</p>';
      return true;
    }
    if (state.phase === 'skills') {
      $('#actions').innerHTML = state.drafts.map(draft =>
        `<p class="draft-row">${esc(draft.name)} · выберите навык</p>` +
        draft.cards.map(card => actionButton(`skill:${draft.id}:${card.id}`, card.text.split(' · ')[0], card.text.split(' · ')[1], 'card')).join('')
      ).join('') || '<p class="special-note">Ждём выбора остальных игроков.</p>';
      return true;
    }
    if (state.phase === 'plans') {
      $('#actions').innerHTML = state.planOwner ? state.routes.filter(route => route.ready).map(route =>
        actionButton('plan:' + route.id, route.name, state.routes.some(other => other !== route && other.progress)
          ? 'Сменить план и потерять прежний прогресс' : 'Отметить следующий этап', 'card')).join('') +
        actionButton('plan:skip', 'Пропустить', 'Сохранить текущий прогресс', 'wait') :
        '<p class="special-note">Команда выбирает этап плана.</p>';
      return true;
    }
    if (state.maniacBarricades && !state.pendingHandDiscard) {
      $('#actions').innerHTML = isMonster()
        ? actionButton('level-barricade', 'Поставить баррикаду', `Четвёртый уровень · осталось ${state.maniacBarricades}. Выберите две комнаты с общей дверью.`, 'barricade')
        : '<p class="special-note">Маньяк размещает баррикады четвёртого уровня.</p>';
      return true;
    }
    if (state.phase === 'escape') {
      $('#actions').innerHTML = !isMonster() && me()?.escapeAvailable
        ? actionButton('escape', 'Отступить', 'Выберите соседнюю локацию на плане', 'move', { selected: pendingAction?.type === 'escape' })
          + actionButton('skip-escape', 'Остаться на месте', 'Завершить отступление этого героя', 'wait')
        : '<p class="special-note">Участники столкновения решают, куда отступить.</p>';
      return true;
    }
    if (state.awaitingAmulet) {
      const offer = state.pendingAmulet;
      const owner = offer && offer.controllerId === state.controllerId;
      $('#actions').innerHTML = owner
        ? `<p class="supply-intro">${esc(heroById(offer.targetId).characterName)} получает ранение</p>`
          + actionButton('use-amulet', 'Сбросить амулет', 'Предотвратить ранение', 'shield')
          + actionButton('keep-amulet', 'Принять ранение', 'Оставить амулет в рюкзаке', 'person')
        : '<p class="special-note">Команда выживших решает, как принять эффект.</p>';
      return true;
    }
    if (state.pendingHandDiscard) {
      $('#actions').innerHTML = `<p class="supply-intro">Лимит руки превышен после карты уровня</p><p class="special-note">Нажмите на любую карту в вашей руке ниже, чтобы сбросить именно её. Затем продолжится добор.</p>`; return true;
    }
    if (state.pendingRevealTarget) {
      $('#actions').innerHTML = `<p class="supply-intro">Скрытая угроза раскрыта</p><p class="special-note">Выберите жертву, которая получит страх. Затем выполнится бесплатный поиск.</p>${state.pendingRevealTarget.map(target => actionButton(`reveal:${target.id}`, target.name, 'Внушить страх этой жертве', 'fear', { danger: true })).join('')}`; return true;
    }
    if (state.pendingAttack) {
      const pending = state.pendingAttack;
      if (isMonster()) $('#actions').innerHTML = `<p class="supply-intro">Столкновение · бонус силы +${pending.bonus}</p><p class="special-note">Защищается ${esc(pending.targetNames[0])}. Вы можете разыграть атакующий вариант «Слежки». Защитника и предмет выбирает команда выживших.</p>`;
      else {
        const target = heroById(pending.currentTargetId), ownsTarget = target?.controllerId === state.controllerId;
        const defenderChoice = pending.targetIds.length > 1 ? `<p class="special-note">Команда выбирает следующего защитника:</p>${pending.targetIds.map(id => { const hero = heroById(id); return actionButton(`defender:${id}`, hero.characterName, `${hero.hp}/2 здоровья · страх ${hero.fear} · защищаться первым`, 'person'); }).join('')}` : '';
        const defenseItems = ownsTarget ? target.inventory.filter(card => ['fertilizer', 'sword', 'shortSword', 'axe'].includes(card.kind) || (card.kind === 'ammo' && target.inventory.some(item => item.kind === 'revolver'))) : [];
        const defense = ownsTarget ? defenseOptions(target, defenseItems) : `<p class="special-note">Сейчас защищается ${esc(target?.characterName)}. Его игрок выбирает защитную карту.</p>`;
        $('#actions').innerHTML = `<p class="supply-intro">Столкновение · выбор команды</p>${defenderChoice}${defense}`;
      }
      return true;
    }
    if (pendingAction?.type === 'play-card') {
      const card = state.hand.find(value => value.uid === pendingAction.cardId);
      if (card) {
        $('#actions').innerHTML = `<p class="supply-intro">Розыгрыш «${esc(card.name)}»</p><p>${esc(card.text)}</p>` + actionButton('cancel-pending', 'Отменить выбор', 'Вернуться к действиям убийцы', 'wait');
        return true;
      }
    }
    if (pendingAction?.type === 'discard-cost') {
      $('#actions').innerHTML = `<p class="supply-intro">Выберите ${pendingAction.cost} карты руки для сброса</p><p class="special-note">Отметьте карты в появившейся панели под действиями, затем подтвердите.</p>${actionButton('cancel-pending', 'Отменить', 'Не сбрасывать карты', 'wait')}`; return true;
    }
    if (pendingAction?.type === 'choose-sense') {
      $('#actions').innerHTML = `<p class="supply-intro">Чутьё · выберите зону</p>${['red', 'blue', 'green'].map(zone => actionButton(`sense:${zone}`, { red: 'Красная зона', blue: 'Синяя зона', green: 'Зелёная зона' }[zone], 'Узнать имена жертв, кроме Анны', 'search')).join('')}${actionButton('cancel-pending', 'Отменить', 'Вернуться к картам', 'wait')}`; return true;
    }
    if (pendingAction?.type === 'choose-stalk') {
      $('#actions').innerHTML = `<p class="supply-intro">Слежка · выберите вариант</p>${actionButton('stalk-attack', 'Атакующая · +1 к силе', state.pendingAttack ? 'Применить к текущей атаке' : 'Доступно только во время столкновения', 'attack', { danger: true, disabled: !state.pendingAttack })}${actionButton('stalk-plan', 'Планирование · скрытность ×0–2', 'Перемещение и раскрытие в следующем ходу', 'card', { disabled: Boolean(state.pendingAttack) })}${actionButton('cancel-pending', 'Отменить', 'Вернуться к картам', 'wait')}`; return true;
    }
    if (pendingAction?.type === 'choose-special') {
      $('#actions').innerHTML = specialItems().map(card =>
        actionButton('special-item:' + card.uid, esc(card.name), esc(card.text), 'card')
      ).join('') + actionButton('cancel-pending', 'Назад к действиям', 'Не использовать предмет', 'wait');
      return true;
    }
    if (pendingAction?.type === 'choose-bandage') {
      const targets = bandageTargets();
      $('#actions').innerHTML = `<p class="supply-intro">Аптечка Марко · выберите пациента</p>${targets.map(target => actionButton(`bandage:${target.id}`, target.name, 'Вылечить одно ранение', 'person')).join('')}${actionButton('cancel-pending', 'Отменить', 'Не использовать аптечку', 'wait')}`; return true;
    }
    return false;
  }
  function playPendingCard(extra = {}) {
    const action = { ...pendingAction, ...extra }, card = state.hand.find(value => value.uid === action.cardId);
    if (!card) return false;
    if ((action.paymentIds || []).length !== card.cost) { toast(`Выберите ровно ${card.cost} других карт для оплаты.`); return false; }
    return doAction('play-card', action);
  }
  function focusChoice(target) {
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start', behavior });
  }
  function paymentPanel() {
    const discard = pendingAction?.type === 'discard-cost';
    const card = state.hand?.find(value => value.uid === pendingAction?.cardId);
    if (!discard && !card?.cost) return '';
    const field = discard ? 'discardIds' : 'paymentIds';
    const cost = discard ? pendingAction.cost : card.cost;
    const selected = pendingAction[field] || [];
    const needsTarget = !discard && ['vanish', 'fatal', 'threat', 'frenzy', 'roar', 'wild', 'methodical'].includes(card.kind);
    const title = discard ? (pendingAction.action === 'ghost-search' ? 'Поиск Призрака' : 'Паника → ранение') : 'Оплата «' + esc(card.name) + '»';
    const choices = state.hand.filter(value => value !== card).map(value =>
      `<label class="card-choice">
        <input type="checkbox" data-cost-choice="${field}" value="${value.uid}" ${selected.includes(value.uid) ? 'checked' : ''}>
        <span>${esc(value.name)}<small>${esc(CONTENT.typeNames[effectiveType(value)])} · Цена ${value.cost}</small>
        <span class="choice-effect">${esc(value.text)}</span></span>
      </label>`).join('');
    return `<div class="choice-panel payment" data-cost="${cost}">
      <strong role="status">${title} · <span data-count></span></strong>
      ${card ? '<p class="payment-effect">' + esc(card.text) + '</p>' : ''}
      <p>${cost === 1 ? 'Выберите одну карту для сброса. Чтобы заменить её, нажмите на другую.' : 'Выберите карты для сброса. Чтобы заменить карту, сначала снимите с неё отметку.'} Цена и эффекты сброшенных карт не учитываются.</p>
      ${choices}
      <div class="payment-controls"><button type="button" data-cancel-payment>Отмена</button>
      <button class="choice-confirm" ${discard ? 'data-pay-discard' : needsTarget ? 'data-show-targets' : 'data-confirm-card'}>
        ${discard ? 'Сбросить выбранные карты' : needsTarget ? 'Выбрать цель на карте' : 'Оплатить и разыграть'}
      </button></div></div>`;
  }
  function updatePayment() {
    const panel = $('#choice-panels .payment');
    if (!panel) return;
    const cost = Number(panel.dataset.cost);
    const count = panel.querySelectorAll('input:checked').length;
    panel.querySelector('[data-count]').textContent = count + '/' + cost;
    for (const input of panel.querySelectorAll('input')) input.disabled = cost > 1 && !input.checked && count >= cost;
    const confirm = panel.querySelector('.choice-confirm');
    confirm.dataset.readyLabel ||= confirm.textContent.trim();
    confirm.disabled = count !== cost;
    confirm.textContent = confirm.disabled ? 'Выберите ещё ' + (cost - count) + (cost - count === 1 ? ' карту' : ' карты') : confirm.dataset.readyLabel;
  }
  function renderChoicePanels() {
    const paymentHtml = paymentPanel();
    let relocationHtml = '';
    let owner = null, required = 0;
    if (pendingAction?.type === 'use-item' && me()?.inventory.find(card => card.uid === pendingAction.itemId)?.kind === 'barricade') { owner = 'survivors'; required = 1; }
    if (pendingAction?.type === 'level-barricade') { owner = 'monster'; required = 1; }
    if (pendingAction?.type === 'play-card') {
      const card = state.hand.find(value => value.uid === pendingAction.cardId);
      if (['block', 'frenzy'].includes(card?.kind)) { owner = 'monster'; required = 1; }
      if (card?.kind === 'stop') { owner = 'monster'; required = openDoors(currentPosition()).length; }
    }
    if (owner && state.barricadeSupply[owner] < required) {
      const needed = Math.max(0, required - state.barricadeSupply[owner]), selected = pendingAction.relocateEdges || [];
      const options = state.barricadeDetails.filter(value => value.owner === owner).map(value => `<option value="${value.edge}" ${selected.includes(value.edge) ? 'selected' : ''}>${value.edge.split('|').map(id => roomById(id).code).join(' — ')}</option>`).join('');
      relocationHtml = `<div class="choice-panel"><strong>Запас баррикад пуст · переставьте ${needed}</strong><p>Выберите ${needed} существующих жетонов вашей стороны. Они будут убраны со старых проходов.</p><select multiple data-relocation size="${Math.min(7, Math.max(3, needed + 1))}">${options}</select></div>`;
    }
    $('#choice-panels').innerHTML = paymentHtml + relocationHtml;
    updatePayment();
  }
  function heroStatus(hero) {
    if (hero.escaped) return 'Спасён';
    if (!hero.hp) return 'Погиб';
    if (state.status === 'ended' || isMonster()) return '';
    if (state.pendingAttack?.currentTargetId === hero.id) return 'Защита';
    if (state.phase === 'escape' && hero.escapeAvailable) return 'Отход';
    if (state.phase === 'equipment' && state.equipmentTargetId === hero.id) return 'Карты';
    if (state.phase !== 'survivors') return 'Ожидание';
    if (hero.freeDone) return 'Ход окончен';
    if (hero.acted) return 'Доп. действие';
    return hero.id === turnToken() ? 'Ходит' : 'Ждёт хода';
  }

  function vitals(hero) {
    return `<span class="vitals"><span aria-label="Здоровье ${hero.hp} из 2"><i aria-hidden="true">◆</i> ${hero.hp}/2</span><span>Страх ${hero.fear}</span></span>`;
  }

  function heroTabs() {
    if (isMonster()) return '';
    const locked = state.controlledIds.includes(state.actingHeroId);
    return `<div class="hero-switch" aria-label="Ваши герои">${state.controlledIds.map(id => {
      const hero = heroById(id), data = character(hero), selected = id === state.youId;
      return `<button class="hero-tab ${selected ? 'selected' : ''}" aria-pressed="${selected}" data-hero="${id}"
        ${locked && id !== state.actingHeroId ? 'disabled' : ''} title="Переключиться: ${esc(hero.characterName)}">
        <span class="team-art">${window.photo40(hero.character)}</span>
        <span><b>${esc(data.name.split(' ')[0])}</b>${vitals(hero)}<em>${heroStatus(hero)}</em></span>
      </button>`;
    }).join('')}</div>`;
  }

  function teamCard(hero) {
    const owner = state.lobbyPlayers.find(user => user.id === hero.controllerId)?.name || 'Команда';
    const location = state.status === 'ended' ? roomById(hero.position)?.name : '';
    const detail = [heroStatus(hero), location, state.crossroads && !isMonster() ? 'Ключей ' + hero.keys : ''].filter(Boolean).join(' · ');
    return `<div data-team-hero="${esc(hero.id)}" class="mini-player ${!isMonster() && hero.id === turnToken() ? 'acting' : ''}">
      <div class="mini-head"><span class="team-art">${window.photo40(hero.character)}</span>
        <div><b title="${esc(hero.characterName)}">${esc(hero.characterName.split(' ')[0])}</b><small title="${esc(owner)}">${esc(owner)}</small></div>
      </div>${vitals(hero)}${detail ? `<div class="hero-detail">${esc(detail)}</div>` : ''}
    </div>`;
  }

  function actionPrompt(player, active) {
    const killer = isMonster();
    const prompt = (mine, label, waiting) => ({ mine: Boolean(mine), label: mine ? label : waiting });
    if (state.paused) return prompt(false,'','Партия на паузе');
    if (state.status === 'ended') return prompt(false, '', 'Партия завершена');
    if (!killer && state.crossroads && (!player.hp || player.escaped)) return prompt(false, '', 'Вы наблюдаете');
    if (state.phase === 'skills') return prompt(state.drafts.length, 'Выберите навык', 'Игроки выбирают навыки');
    if (state.phase === 'plans') return prompt(state.planOwner, 'Выберите этап', 'Команда выбирает этап');
    if (state.pendingHandDiscard) return prompt(killer, 'Сбросьте карту', 'Убийца сбрасывает карты');
    if (state.maniacBarricades) return prompt(killer, 'Поставьте баррикаду', 'Убийца ставит баррикады');
    if (state.phase === 'escape') return prompt(!killer && player.escapeAvailable, 'Отступить или остаться?', 'Выжившие отступают');
    if (state.awaitingAmulet) return prompt(state.pendingAmulet?.controllerId === state.controllerId, 'Применить амулет?', 'Выжившие решают');
    if (state.pendingRevealTarget) return prompt(killer, 'Выберите жертву', 'Ход убийцы');
    if (state.pendingAttack) {
      const target = heroById(state.pendingAttack.currentTargetId);
      if (!killer && target?.controllerId === state.controllerId) return prompt(true, 'Выберите защиту');
      return prompt(!killer && state.pendingAttack.targetIds.length > 1, 'Выберите защитника', 'Столкновение');
    }
    if (supplyChoice !== null) return prompt(true, 'Выберите карту для сброса');
    if (state.pendingSearch) return prompt(true, 'Оставить находку?');
    if (state.phase === 'equipment-target') return prompt(!killer, 'Выберите получателя', 'Команда выбирает героя');
    if (state.phase === 'equipment') {
      const target = heroById(state.equipmentTargetId);
      return prompt(active, 'Взять карту или сбросить?', killer ? 'Выжившие выбирают карту' : 'Выбирает ' + target.characterName);
    }
    if (killer) return prompt(active, 'Ваш ход · действий ' + state.killerActions + '/2', 'Ход выживших');
    if (state.phase === 'monster') return prompt(false, '', 'Ход убийцы');
    if (pendingAction?.type === 'choose-special') return prompt(true, 'Выберите один предмет');
    if (active) return prompt(true, 'Ваш ход · ' + player.characterName);
    if (canUseFreeAction()) return prompt(true, 'Бесплатное действие или конец хода');
    const actor = heroById(state.actingHeroId);
    return prompt(false, '', actor ? 'Ходит ' + actor.characterName : 'Ход команды');
  }

  function escapeObjectives(player) {
    const solo = state.crossroads;
    const living = state.players.filter(hero => hero.role === 'survivor' && hero.hp && !hero.escaped);
    const group = solo ? living.filter(hero => hero === player) : living;
    const keys = solo ? player.keys : state.keysFound;
    const enough = keys >= state.keysRequired;
    const holder = group.find(hero => hero.inventory.some(card => card.kind === 'map'));
    const row = (id, label, detail, ready) => {
      const room = roomById(id);
      return `<button type="button" class="escape-goal${ready ? ' ready' : ''}" data-goal="${id}" title="Показать на карте без перемещения">
        <b>${room.code}</b><span>${label}<small>${detail}</small></span><i aria-hidden="true">${ready ? '✓' : '⌖'}</i></button>`;
    };
    const exit = (id, secret) => {
      const count = group.filter(hero => hero.position === id).length;
      const together = group.length > 0 && count === group.length;
      const position = solo ? (together ? 'Вы здесь' : 'Доберитесь сюда') : `Героев здесь: ${count}/${group.length}`;
      const map = holder ? (solo ? 'План у вас' : 'План — ' + esc(holder.characterName.split(' ')[0])) : 'Нужен план здания';
      return row(id, secret ? 'Сад · потайной выход' : 'Холл · главный вход',
        position + (secret ? ' · ' + map : ''), enough && together && (!secret || holder));
    };
    const radio = state.radio;
    const rescue = radio.complete ? 'До спасения раундов: ' + radio.countdown :
      `Шестерёнки: ${radio.progress}/5 · затем ждать 5 раундов`;
    const exits = group.length ? `<strong>${solo ? 'На распутье · личные ключи' : 'Ключи команды'} · ${keys}/${state.keysRequired}</strong>
      ${exit(MANOR.entrance, false)}${exit(MANOR.secret, true)}` : '';
    return `<div class="escape-goals">${exits}
      ${row(MANOR.radio, 'Гостиная · передатчик', rescue, radio.complete && radio.countdown <= 0)}
      <small>${solo ? 'Для побега нужны 3 личных ключа.' : 'Для побега нужны 5 ключей и вся команда у одного выхода.'} Проверка в начале раунда.</small>
      <small>Нажмите, чтобы найти комнату без перемещения.</small>
      ${solo ? '<small>Ремонт даёт карту поиска. Вещи погибших можно забрать в их комнате.</small>' : ''}
    </div>`;
  }

  function renderActions() {
    const player = me(), active = canAct(), data = character(player);
    const room = roomById(player.position);
    const location = player.escaped ? 'Покинул особняк' : room ? room.code + ' · ' + room.name : '';
    $('#identity-card').innerHTML = `${heroTabs()}
      <div class="identity">
        <div class="identity-top">
          ${isMonster() ? '<span class="role-portrait">'+window.photo40(player.character)+'</span>' : ''}
          <div>
            <span class="role-label">${esc(location)}</span>
            <h2>${esc(data.name)}</h2>
            <small>${esc(data.title)} · ${esc(state.controllerName)}</small>
          </div>
        </div>
        <p class="identity-ability"><strong>${esc(data.ability || 'Особая колода')}</strong> · ${esc(data.text)}</p>
        ${isMonster() ? '<div class="hp"><span>Основные действия</span><strong>' + state.killerActions + ' / 2</strong></div>' : ''}
      </div>`;
    const turn = actionPrompt(player, active);
    $('.action-panel').classList.toggle('your-turn', turn.mine);
    $('#action-status').textContent = turn.label;
    updateJumpDetails(turn, player, room);
    const special = renderSpecialActions();
    if (isMonster()) {
      $('#objective-note').innerHTML = `<strong>Одна смерть — ваша победа</strong><br>Мгновенные карты → усиление ИЛИ два действия → планирование. Стоимость оплачивается другими картами.`;
      if (!special) $('#actions').innerHTML = [
        actionButton('move', 'Перемещение', 'Одна соседняя локация · сносит баррикаду', 'move', { disabled: !active || state.killerActions < 1, selected: pendingAction?.type === 'move', key: '1' }),
        actionButton('search', 'Поиск в локации', 'Обнаружить и атаковать всех здесь · 1 действие', 'search', { disabled: !active || state.killerActions < 1, danger: true, key: '2' }),
        actionButton('end-turn', 'Завершить ход', 'После обычных действий или вместо планирования', 'wait', { disabled: !active, key: '3' }),
        ...(state.ghostSearchOffer ? [actionButton('ghost-search', 'Поиск Призрака', 'Сбросить 2 карты после «Мимолётного ужаса»', 'search', { danger: true, disabled: state.hand.length < 2 })] : []),
        ...(state.wildRepeatAvailable ? [actionButton('wild-repeat', 'Повторить ярость', 'Снова перемещение ×1–2 и поиск', 'attack', { danger: true, selected: pendingAction?.type === 'wild-repeat' })] : []),
        ...(state.panicOffer ? [actionButton('panic-wound', 'Паника → ранение', `${esc(state.panicOffer)} · сбросить 3 карты`, 'attack', { danger: true, disabled: state.hand.length < 3 })] : [])
      ].join('');
    } else {
      const room = roomById(player.position), atRadio = room.id === MANOR.radio;
      const killerHere = state.killerPosition === player.position;
      const lantern = player.inventory.some(card => card.kind === 'lantern');
      const items = specialItems();
      const freePassage = player.character === 'sofia' && lantern;
      const passage = MANOR.passageExits[player.position];
      const adjacentBarricades = MANOR.neighbors[player.position].filter(id => state.barricades.includes(edgeId(player.position, id)));
      $('#objective-note').innerHTML = escapeObjectives(player);
      if (!special) $('#actions').innerHTML = [
        actionButton('move', 'Перемещение', player.character === 'william' ? state.flare ? 'До 3 локаций · шум скрыт' : 'До 3 локаций · третий шаг создаёт шум' : 'До 2 локаций · без шума', 'move', { disabled: !active, selected: pendingAction?.type === 'move', key: '1' }),
        actionButton('search', 'Обыскать комнату', killerHere ? 'Убийца в этой локации' : room.search ? `Взять карту поиска · осталось ${state.searchCardsLeft}` : 'Здесь нет знака поиска', 'search', { disabled: !active || killerHere || !room.search || state.searchCardsLeft < 1, key: '2' }),
        actionButton('repair', 'Починить передатчик', atRadio ? `${state.radio.progress}/5 · 1 раз за раунд` : 'Только в гостиной (С1)', 'radio', { disabled: !active || killerHere || !atRadio || state.radio.complete || state.radio.repairedThisRound, key: '3' }),
        actionButton('clear-fear', 'Справиться со страхом', player.fear ? `Убрать все жетоны страха: ${player.fear}` : 'Страха пока нет', 'fear', { disabled: !active || !player.fear, key: '4' }),
        actionButton('use-special', 'Особое действие', items.length > 1 ? 'Выбрать предмет · доступно ' + items.length : items.length ? 'Применить «' + esc(items[0].name) + '»' : 'Нужен применимый предмет в рюкзаке', 'card', { disabled: !active || !items.length, key: '5' }),
        actionButton('unbarricade', 'Убрать баррикаду', adjacentBarricades.length===1 ? 'Сразу снять · '+roomById(adjacentBarricades[0]).code : adjacentBarricades.length ? `Доступных проходов: ${adjacentBarricades.length} · выберите на плане` : 'Рядом нет баррикад — действие недоступно', 'barricade', { disabled: !active || !adjacentBarricades.length, selected: pendingAction?.type === 'unbarricade', key: '6' }),
        ...(passage && (player.character === 'sofia' || lantern) ? [actionButton('secret-step', 'Тайный проход', `${freePassage ? 'Дополнительное' : 'Основное'} действие · выход в ${roomById(passage[0]).code}`, 'move', { disabled: !(freePassage ? canUseFreeAction() : active) })] : []),
        ...(state.marcoChoices.map(kind => actionButton(`marco:${kind}`, `Вернуть: ${kind === 'adrenaline' ? 'Адреналин' : 'Транквилизатор'}`, 'Особое действие Марко · карта из сброса', 'card', { disabled: !active })))
      ].join('');
      if (!special && player.acted && !player.freeDone && state.phase === 'survivors' && !state.pendingSearch) $('#actions').insertAdjacentHTML('beforeend', actionButton('finish-free', 'Завершить ход героя', 'Можно сначала применить бесплатный предмет или обменяться', 'wait', { key: '7' }));
    }
    if(!isMonster()&&player.acted&&canUseFreeAction()&&!special){
      const extra=player.inventory.some(c=>c.action==='free'&&canUseItem(c));
      const exchange=state.players.some(p=>p.role==='survivor'&&p.id!==player.id&&p.hp&&!p.escaped&&p.position===player.position&&p.inventory.length<p.maxSlots&&player.inventory.length);
      const freeTunnel=player.character==='sofia'&&player.inventory.some(c=>c.kind==='lantern')&&MANOR.passageExits[player.position];
      const finish=$('#actions [data-action="finish-free"]');
      if(finish&&!extra&&!exchange&&!freeTunnel&&!state.crossroads){
        finish.classList.add('finish43');finish.querySelector('small').textContent='Дополнительных действий нет';
      }
    }
    if (state.pendingSearch || ['equipment', 'equipment-target'].includes(state.phase)) renderPending();
    if (state.crossroads && !isMonster() && canUseFreeAction() && !special) {
      const nearby = state.players.filter(hero => hero.role === 'survivor' && hero !== player && !hero.escaped && hero.position === player.position);
      for (const hero of nearby) {
        const controls = [];
        if (hero.hp && player.keys) controls.push(actionButton('give-key:' + hero.id, 'Передать ключ', hero.name, 'card'));
        if (!hero.hp) {
          if (hero.keys) controls.push(actionButton('loot:' + hero.id + ':key', 'Забрать ключ', hero.name, 'card'));
          for (const item of hero.inventory) controls.push(actionButton(`loot:${hero.id}:${item.uid}`, 'Забрать ' + item.name, hero.name, 'card', { disabled: player.inventory.length >= player.maxSlots }));
        }
        $('#actions').insertAdjacentHTML('beforeend', controls.join(''));
      }
    }
    $('#survivor-list').innerHTML = `<div class="inventory-title">Команда из трёх героев · второе ранение смертельно</div>${state.players.filter(p => p.role === 'survivor').map(teamCard).join('')}`;
    renderChoicePanels(); renderInventory(); renderKillerHand(); edition.layout();
    if(state.status==='playing')companion.bag();
    $('#deduction-panel').classList.toggle('hidden', !isMonster());
  }
  function renderCombat() {
    const panel = $('#combat-result');
    const combat = state.lastCombat;
    panel.classList.toggle('hidden', !combat);
    if (!combat) { delete panel.dataset.roll; panel.replaceChildren(); return; }
    const roll = JSON.stringify([state.code, state.round, state.log.find(e => e.sound === 'combat')?.id, combat]);
    if (panel.dataset.roll === roll) return;
    panel.dataset.roll = roll;
    const { defended, target, dice, itemBonus, trapBonus, total, strength } = combat;
    panel.classList.toggle('defended', defended);
    panel.innerHTML = `<div class="verdict">${icon(defended ? 'shield' : 'attack')}
      <div><span>${esc(target)}</span><strong>${defended ? 'Атака отражена' : 'Ранение'}</strong></div></div>
      <div class="dice-row" aria-label="Бросок защиты">
        ${dice.map((value, i) => `<span class="die" style="--i:${i}">${value}</span>`).join('')}
        ${itemBonus ? `<span>Бонус +${itemBonus}</span>` : ''}
        ${trapBonus ? `<span>Капкан +${trapBonus}</span>` : ''}
      </div>
      <div class="combat-score"><span>Защита <b>${total}</b></span><span>Сила <b>${strength}</b></span></div>`;
  }

  const logIcons = {
    move: 'move', hunter: 'move', hunt: 'search', search: 'search', combat: 'attack',
    repair: 'radio', noise: 'sound', fear: 'fear', build: 'barricade', break: 'tools',
    escape: 'passage', heal: 'person', deal: 'card', defend: 'shield', trap: 'shield'
  };
  function renderHistory() {
    const list = $('#log-items');
    const session = JSON.stringify([state.code, state.controllerId]);
    if (list.dataset.session !== session) {
      list.replaceChildren();
      list.dataset.session = session;
      delete list.dataset.events;
    }
    const ids = JSON.stringify([state.round, ...state.log.map(entry => entry.id)]);
    if (list.dataset.events === ids) return;
    list.dataset.events = ids;
    const rounds = new Map();
    for (const entry of state.log) {
      if (!rounds.has(entry.round)) rounds.set(entry.round, []);
      rounds.get(entry.round).push(entry);
    }
    for (const section of [...list.children]) {
      if (!rounds.has(Number(section.dataset.round))) section.remove();
    }
    let previous = null;
    for (const [round, entries] of rounds) {
      let section = list.querySelector('[data-round="' + round + '"]');
      if (!section) {
        section = document.createElement('details');
        section.className = 'log-round';
        section.dataset.round = round;
        section.innerHTML = '<summary><strong></strong><span></span></summary><div class="log-entries"></div>';
        section.open = round >= state.round - 1;
        list.insertBefore(section, previous ? previous.nextSibling : list.firstChild);
      }
      previous = section;
      const current = round === state.round;
      if (!current && round < state.round - 1 && !section.dataset.archived) {
        if (!section.contains(document.activeElement)) section.open = false;
        section.dataset.archived = 'true';
      }
      section.classList.toggle('current', current);
      section.querySelector('strong').textContent = 'Раунд ' + round;
      section.querySelector('summary span').textContent = 'Событий: ' + entries.length;
      const body = section.querySelector('.log-entries');
      const key = entries.map(entry => entry.id).join(',');
      if (body.dataset.events === key) continue;
      body.dataset.events = key;
      body.innerHTML = entries.map(entry => {
        const symbol = logIcons[entry.sound] || (entry.tone === 'danger' ? 'fear' : 'wait');
        const text = entry.text.replace(/^Раунд \d+ · /, '');
        return `<div data-event="${esc(entry.id)}" class="log-item ${entry.tone}">${icon(symbol)}<span>${esc(text)}</span></div>`;
      }).join('');
    }
    const latest = state.log[0]?.text || '';
    if ($('#log-latest').textContent !== latest) $('#log-latest').textContent = latest;
  }

  function renderGame() {
    setScreen('game'); $('#phase-title').textContent = state.phase === 'escape' ? 'Отступление после столкновения' : state.phase === 'monster' ? 'Ход убийцы' : state.phase === 'equipment-target' ? 'Выбор получателя экипировки' : state.phase === 'equipment' ? 'Экипировка' : state.phase === 'survivors' ? (isMonster() ? 'Выжившие действуют' : 'Ход выживших') : 'Партия окончена';
    $('#round-number').textContent = state.round; $('#key-count').textContent = state.crossroads && isMonster() ? '? / 3' : `${state.keysFound} / ${state.keysRequired}`; $('#radio-count').textContent = state.radio.complete ? `спасение: ${state.radio.countdown}` : state.radio.progress === null ? '? / 5' : `${state.radio.progress} / 5`; $('#radio-count').title = state.radio.progress === null ? 'Убийца не видит ход ремонта даже в гостиной. Его присутствие мешает чинить передатчик.' : '';
    $('#strength-count').textContent = state.killerStrength;
    $('#game').classList.toggle('finished', state.status === 'ended');
    $('[data-jump="identity-card"] span').textContent = isMonster() ? 'Убийца' : 'Герои';
    renderMap(); renderActions();
    const info = [];
    if (state.phase === 'skills' || state.phase === 'plans') {
      $('#phase-title').textContent = state.phase === 'skills' ? 'Выбор навыков' : 'Проверка плана';
    }

    if (state.crossroads) {
      if (isMonster()) $('#objective-note').textContent = 'На распутье · убейте двух героев для победы. Три жертвы дают звание «Непобедимый».';
      if (state.first) info.push('Жетон первого игрока · ' + heroById(state.first).name);
      if (!isMonster() && (!me().hp || me().escaped)) info.push(me().escaped ? 'Вы сбежали. Наблюдайте за партией.' : 'Ваш герой погиб. Вы наблюдаете за партией.');
    }
    const group = (title, kind, entries) => entries.length
      ? '<section class="variant-group ' + kind + '"><h3>' + title + '</h3>' + entries.join('') + '</section>' : '';
    const skillRow = (skill, owner = '', spent = false) => {
      const [name, detail] = skill.split(' · ');
      return '<p><strong>' + (owner ? esc(owner) + ' · ' : '') + esc(name) + '</strong>' +
        (spent ? ' (использовано)' : '') + '<br>' + esc(detail) + '</p>';
    };
    const skills = isMonster() ? [] : state.players.filter(hero => hero.skill)
      .map(hero => skillRow(hero.skill, hero.name, hero.spent));
    const plans = isMonster() ? [] : state.routes.map(route => {
      const steps = route.steps.map((name, i) => i < route.progress ? '✓ ' + esc(name) :
        i === route.progress ? '<b>▷ ' + esc(name) + '</b>' : esc(name)).join(' → ');
      return '<p><strong>' + esc(route.name) + ' · ' + route.progress + '/' + route.steps.length +
        '</strong><br>' + steps + '<br>' + esc(route.reward) + '</p>';
    });
    $('#variant-info').innerHTML = info.map(text => '<p>' + esc(text) + '</p>').join('') +
      group('Навыки выживших', 'hero-skills', skills) +
      group('Навыки убийцы', 'killer-skills', state.killerSkills.map(skill => skillRow(skill))) +
      group('Планы выживших', 'hero-plans', plans);
    renderHistory();
    renderCombat();
    const newest = state.log[0]; if (newest && lastLogId && newest.id !== lastLogId && newest.tone === 'danger') { const frame = $('#map-frame'); frame.classList.remove('shake'); void frame.offsetWidth; frame.classList.add('shake'); } if (newest) lastLogId = newest.id;
    if (notesCode !== state.code) { notesCode = state.code; $('#deduction-notes').value = localStorage.getItem(`whisper-notes-${state.code}`) || ''; }
    if (state.status === 'ended') {
      $('#ending').dataset.winner = state.winner;
      $('#ending .eyebrow').textContent = 'Финал · Раунд ' + state.round;
      $('#ending-title').textContent = state.winner === 'shared' ? 'Совместная победа' : state.winner === 'survivors' ? 'Победа выживших' : `Победа убийцы · ${state.killerName}`; $('#ending-reason').textContent = state.endReason; $('#ending').classList.remove('hidden'); } else $('#ending').classList.add('hidden');
  }
  function render() { if (!state) return; if (state.status === 'lobby') renderLobby(); else renderGame(); }
  async function doAction(type, extra = {}) {
    if(state?.paused){toast('Партия на паузе');return false}
    if (!night47.guard(type,extra)||!companion.confirmAction(type,extra)) return false;
    const ctx39={hunter:isMonster(),id:me()?.character,round:state.round,at:me()?.position,kind:me()?.inventory?.find(c=>c.uid===extra.itemId)?.kind};
    const flight45=play45.capture(type,extra);
    const commitCard=watch28.capture(type,extra);
    const effect=director.played(type,extra);
    const release53=studio53.capture(type,extra);
    const release50=studio50.capture(type,extra);
    const response = await emit('game-action', { ...extra, type, actorId: me()?.id,stay50:localStorage.getItem('autoHero50')==='off' });
    if(response?.ok){release50?.();release53?.()}
    if (!response?.ok) { toast(response?.error || 'Действие не выполнено.'); return false; }
    if (type !== 'select-hero' && (type !== 'search' || isMonster())) toast(response.message);
    if(type==='exchange'||type==='choose-supply'||type==='resolve-search'&&extra.keep||ctx39.kind==='whiskey'){
      const room=extra.roomId||ctx39.at,ear=me()?.position;
      if(room&&ear){
        const path=movePath(ear,room,15,true);
        sound.play(ctx39.kind==='whiskey'?'shards45':'bag45',0,pan39(room,ear,1.3),0,{room,steps:Math.max(0,path.length-1),walls:path.filter((r,i)=>i&&state.barricades.includes(edgeId(path[i-1],r))).length});
      }
    }
    flight45?.();effect?.();commitCard?.();board39.record(type,ctx39);
    playChoice(type, extra); pendingAction = null; supplyChoice = null; return true;
  }
  function inviteUrl(code) { const url = new URL(location.href); url.search = code ? `?room=${code}` : ''; return url.toString(); }
  async function leaveGame() { const response = await emit('leave-game', {}); if (!response?.ok) return toast(response?.error); if (state?.code) localStorage.removeItem(companion.saveKey(state.code)); forgetSession(sessionStorage.getItem(sessionKey)); history.replaceState(null, '', inviteUrl('')); state = null; pendingAction = null; supplyChoice = null; lastLogId = null; notesCode = null; setScreen('landing'); }
  function selectMapAction(action) {
    const hero=me();
    if(!isMonster()&&(action.type==='unbarricade'||action.type==='use-item'&&hero.inventory.some(c=>c.uid===action.itemId&&c.kind==='axe'))){
      const exits=MANOR.neighbors[hero.position].filter(id=>state.barricades.includes(edgeId(hero.position,id)));
      if(!exits.length)return toast('Рядом нет баррикад.');
      if(exits.length===1)return doAction(action.type,{...action,roomId:exits[0]});
    }
    if(!isMonster()&&action.type==='use-item'&&hero.inventory.some(c=>c.uid===action.itemId&&c.kind==='barricade')){
      const doors=openDoors(hero.position);
      if(doors.length===1)return doAction(action.type,{...action,roomId:doors[0]});
    }
    // Only collapse choices initiated by a player. Card payment and optional decisions stay explicit.
    if(!pendingAction && ['move','escape','use-item','wild-repeat'].includes(action.type)){
      const choices=reachableRooms(action);
      if(choices.length===1 && !(action.type==='move'&&choices[0]===currentPosition()))return doAction(action.type,{...action,roomId:choices[0]});
    }
    pendingAction = pendingAction?.type === action.type && pendingAction?.cardId === action.cardId ? null : action; supplyChoice = null; renderMap(); renderActions();
    if (pendingAction && reachableRooms().length) jumpToSection('map-frame');
  }
  socket.on('connect', async () => {
    $('#connection').classList.add('online'); $('#connection span').textContent = 'На связи';
    if (companion.watch) return companion.connectWatch();
    const saved = sessionStorage.getItem(sessionKey) || localStorage.getItem(sessionKey);
    if (!saved) return;
    let session;
    try { session = JSON.parse(saved); } catch { forgetSession(saved); return; }
    if (!session?.code || !session.token) { forgetSession(saved); return; }
    if (sessionStorage.getItem('whisper-replaced-token') === session.token) return;
    const requestedRoom = new URLSearchParams(location.search).get('room')?.toUpperCase();
    if (requestedRoom && session.code !== requestedRoom) return;
    night47.resuming();
    const response = await emit('resume-game', {...session,checkpoint:localStorage.getItem(companion.saveKey(session.code))});
    if (response?.ok) sessionStorage.setItem(sessionKey, saved);
    else if (response?.temporary && socket.connected) atmosphere.timeout();
    else if (socket.connected) {
      forgetSession(saved);
      state = null;
      pendingAction = null;
      supplyChoice = null;
      setScreen('landing');
      if (requestedRoom) { setEntryMode('join'); $('#room-code').value = requestedRoom; }
      $('#form-error').textContent = response?.error || 'Комната уже закрыта.';
    }
  });
  socket.on('session-replaced', () => {
    const saved = sessionStorage.getItem(sessionKey);
    if (saved) {
      try { sessionStorage.setItem('whisper-replaced-token', JSON.parse(saved).token); } catch {}
    }
    const code = state?.code;
    state = null; pendingAction = null; supplyChoice = null;
    setScreen('landing');
    if (code) { setEntryMode('join'); $('#room-code').value = code; }
    $('#form-error').textContent = 'Игра продолжена в другой вкладке.';
  });
  // Restore an unsubmitted choice only while the board, hand and decision still match.
  function decisionKey(s){
    if(s?.status!=='playing')return;
    const h=s.players.find(p=>p.id===s.youId);
    return JSON.stringify([s.matchId,s.round,s.phase,h?.character,h?.position,h?.acted,h?.freeDone,s.actingHeroId,
      s.killerActions,s.barricades,s.pendingAttack,s.pendingHandDiscard,s.pendingSearch?.uid,
      s.supplyChoices.map(c=>c.uid),s.hand.map(c=>c.uid),h?.inventory?.map(c=>c.uid),s.log[0]?.id]);
  }
  let interrupted;
  socket.on('disconnect', () => {
    interrupted=interrupted||{key:decisionKey(state),action:pendingAction,choice:supplyChoice};
    pendingAction = null; supplyChoice = null; $('#connection').classList.remove('online'); $('#connection span').textContent = 'Нет связи'; });
  socket.on('connect_error', () => { $('#connection').classList.remove('online'); $('#connection span').textContent = 'Нет связи'; });
  socket.on('state', next => {
    director.halt();
    const before = state;
    evening.beforeUpdate(before,next);
    if(before?.status==='playing' && next.status==='playing' && next.youId!==before.youId)pendingAction=null;
    if (next.youId !== before?.youId || next.phase !== before?.phase || next.status !== before?.status || next.pendingSearch?.uid !== before?.pendingSearch?.uid) supplyChoice = null;
    state = next;
    if(interrupted){
      if(interrupted.key&&interrupted.key===decisionKey(next)){
        pendingAction=interrupted.action;supplyChoice=interrupted.choice;
      }
      interrupted=null;
    }
    if (next.pendingAttack && !before?.pendingAttack) $('#toast').classList.remove('visible');
    if (state.status === 'ended' || (pendingAction?.type === 'choose-special' && (state.youId !== before?.youId || !canAct() || state.pendingSearch))) pendingAction = null;
    if (!before || before.code !== next.code || next.status === 'lobby') {
      document.querySelectorAll('.action-fx,.flight-echo').forEach(node => node.remove());
    }
    if (state.status === 'lobby') { lastMapFocus = ''; previousRoomsMarkup = null; delete $('#map-rooms').dataset.game; }
    if (state.status === 'lobby') history.replaceState(null, '', inviteUrl(state.code));
    render();

    if (next.status === 'playing' && before?.status === 'playing' && before.code === next.code) {
      // Only animate newly dealt cards, never a redraw or hero switch.
      if (isMonster()) {
        const oldHand = new Set((before.hand || []).map(card => card.uid));
        for (const card of $$('.killer-card')) {
          if (!oldHand.has(card.dataset.card)) card.classList.add('just-drawn');
        }
      } else if ((next.pendingSearch && next.pendingSearch.uid !== before.pendingSearch?.uid) ||
                 (next.phase === 'equipment' && before.phase !== 'equipment')) {
        for (const card of $$('#actions .item-card')) card.classList.add('just-drawn');
      }
    }
    companion.update(before,next);
    updateTable(before, next);
    expansion(before,next);
    director.render(before,next);
    edition.update(before,next);
    updatePlay(before,next);updateCast(before,next);
    updateScenes(before, next);house.update(before,next);
    roundTools(before,next);night.update(before,next);studio.update(before,next);journal.update(next);focus21.update(before,next);mansion.update(before,next,hall.update(before,next));lantern.update(before,next);salon.update(before,next);crew.update(before,next);watch28.update(before,next);study.update(before,next);atmosphere.update(before,next);tableSession.update(before,next);screen33.update(before,next);evening.update(before,next);tactics.update(before,next);detail36.update(before,next);immersive.update(before,next);brief38.update(before,next);board39.update(before,next);
    window.update41(before,next,sound);next42(before,next);field43.update(before,next);experience44.update(before,next);play45.update(before,next);night47.update(before,next);studio48.update(before,next);studio49.update(before,next);studio50.update(before,next);studio51.update(before,next);studio53.update(before,next);studio54.update(before,next);studio55.update(before,next);studio56.update(before,next);studio57.update(before,next);window.table46.update(before,next);
    playChanges(before, next);
    delete next.movement;
  });
  $('#entry-form').addEventListener('submit', enterGame); $('#create-tab').addEventListener('click', () => setEntryMode('create')); $('#join-tab').addEventListener('click', () => setEntryMode('join'));
  $('#room-code').addEventListener('input', event => { event.target.value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
  $('#ready-btn').addEventListener('click', async () => { const response = await emit('toggle-ready', {}); if (!response?.ok) $('#lobby-error').textContent = response?.error || 'Ошибка'; });
  $('#start-btn').addEventListener('click', async () => { const response = await emit('start-game', { ready: lobbyStart(state).confirmHost === true }); if (!response?.ok) $('#lobby-error').textContent = response?.error || 'Ошибка'; });
  $$('[data-lobby-role]').forEach(button => button.addEventListener('click', async () => { $('#lobby-error').textContent = ''; const response = await emit('select-role', { role: button.dataset.lobbyRole }); if (!response?.ok) $('#lobby-error').textContent = response?.error || 'Роль занята'; }));
  $('#character-picker').addEventListener('click', async event => { const button = event.target.closest('[data-character]'); if (!button || button.disabled) return; const response = await emit('select-character', { character: button.dataset.character }); if (!response?.ok) $('#lobby-error').textContent = response?.error || 'Персонаж недоступен'; else $('#lobby-error').textContent = ''; });
  $('#identity-card').addEventListener('click', event => { const button = event.target.closest('[data-hero]'); if (button) doAction('select-hero', { heroId: button.dataset.hero }); });
  $('#choice-panels').addEventListener('change', event => {
    if (!pendingAction) return;
    if (event.target.matches('[data-cost-choice]')) {
      const field = event.target.dataset.costChoice;
      const panel = event.target.closest('.payment');
      if (panel.dataset.cost === '1' && event.target.checked) {
        for (const other of panel.querySelectorAll('[data-cost-choice]:checked')) {
          if (other !== event.target) other.checked = false;
        }
      }
      pendingAction[field] = $$('#choice-panels [data-cost-choice]:checked').filter(input => input.dataset.costChoice === field).map(input => input.value);
      updatePayment();
    }
    if (event.target.matches('[data-relocation]')) { pendingAction.relocateEdges = [...event.target.selectedOptions].map(option => option.value); }
  });
  $('#choice-panels').addEventListener('click', event => {
    if (event.target.closest('[data-cancel-payment]')) return cancelTarget();
    if (event.target.closest('[data-confirm-card]')) playPendingCard(pendingAction?.drop24?{roomId:pendingAction.drop24}:{});
    if (event.target.closest('[data-pay-discard]') && pendingAction?.type === 'discard-cost' && pendingAction.discardIds.length === pendingAction.cost) {
      doAction(pendingAction.action, { discardIds: pendingAction.discardIds });
    }
    if (event.target.closest('[data-show-targets]')) {
      if(pendingAction?.drop24){
        const id=pendingAction.drop24;delete pendingAction.drop24;
        if(reachableRooms().includes(id))return $('#map-rooms').querySelector('[data-room="'+id+'"]').click();
      }
      focusChoice($('#map-frame'));
      centerPosition(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
    }
  });
  $('#map-rooms').addEventListener('click', event => {
    if(hall.roomClick(event))return;
    const button = event.target.closest('[data-room]'); if (!button || state.status === 'ended') return;
    const roomId = button.dataset.room; if (!reachableRooms().includes(roomId)) return toast(`${roomById(roomId).name}: эта локация сейчас недоступна.`);
    if (pendingAction?.type === 'play-card') {
      const card = state.hand.find(item => item.uid === pendingAction.cardId);
      if (card.kind === 'methodical' && pendingAction.step === 'first') { pendingAction = { ...pendingAction, step: 'second', roomId }; renderMap(); renderActions(); return; }
      if (card.kind === 'methodical' && pendingAction.step === 'second') return playPendingCard({ secondRoomId: roomId });
      return playPendingCard({ roomId });
    }
    if (pendingAction?.type === 'level-barricade' && pendingAction.step !== 'second') { pendingAction = { ...pendingAction, step: 'second', fromId: roomId }; renderMap(); renderActions(); return; }
    if (pendingAction) return doAction(pendingAction.type, { ...pendingAction, roomId });
    doAction('move', { roomId });
  });
  $('#actions').addEventListener('click', event => {
    const row39=event.target.closest('.odds tr');
    if(row39){
      const ids=[...$('#actions').querySelectorAll('[data-action^="defense:"]')];
      const chosen=row39.rowIndex?ids[row39.rowIndex-1]:$('#actions [data-action="resolve-attack"]');
      for(const b of [...ids,$('#actions [data-action="resolve-attack"]')])b?.classList.toggle('picked39',b===chosen);
      chosen?.focus();return;
    }
    const supply = event.target.closest('[data-supply]');
    if (supply) { const choice = Number(supply.dataset.supply); if (me().inventory.length >= me().maxSlots && state.supplyChoices[choice].kind !== 'key') { setReplacement(choice); } else doAction('choose-supply', { choice }); return; }
    const button = event.target.closest('[data-action]'); if (!button || button.disabled) return; const type = button.dataset.action;
    const [variant, targetId, value] = type.split(':');
    if (variant === 'skill') return doAction('skill', { heroId: targetId, skill: value });
    if (variant === 'plan') return doAction('plan', { plan: targetId });
    if (variant === 'loot' || variant === 'give-key') return doAction(variant, { targetId, itemId: value });
    if (type === 'use-amulet' || type === 'keep-amulet') return doAction('resolve-amulet', { use: type === 'use-amulet' });
    if (type === 'cancel-pending') { pendingAction = null; renderMap(); renderActions(); return; }
    if (type.startsWith('equip:')) return doAction('choose-equipment-target', { targetId: type.slice(6) });
    if (type.startsWith('defender:')) return doAction('choose-defender', { targetId: type.slice(9) });
    if (type.startsWith('defense:')) return doAction('resolve-attack', { defenseItemId: type.slice(8) });
    if (type === 'ghost-search' || type === 'panic-wound') {
      pendingAction = { type: 'discard-cost', action: type, cost: type === 'ghost-search' ? 2 : 3, discardIds: [] };
      renderMap(); renderActions(); focusChoice($('.payment')); return;
    }
    if (type.startsWith('reveal:')) return doAction('choose-reveal-target', { targetId: type.slice(7) });
    if (type.startsWith('sense:')) return playPendingCard({ zone: type.slice(6) });
    if (type.startsWith('bandage:')) return doAction('use-item', { itemId: pendingAction.itemId, targetId: type.slice(8) });
    if (type.startsWith('marco:')) {
      const kind = type.slice(6); if (me().inventory.length >= me().maxSlots) { setReplacement({ type: 'marco-resource', kind }); } else doAction('marco-resource', { kind }); return;
    }
    if (type === 'stalk-attack') return playPendingCard({ mode: 'attack' });
    if (type === 'stalk-plan') { pendingAction = { ...pendingAction, type: 'play-card', mode: 'planning' }; renderMap(); renderActions(); jumpToSection('map-frame'); return; }
    if (type === 'keep-search') { const needsSpace = me().inventory.length >= me().maxSlots && state.pendingSearch.kind !== 'key'; return needsSpace ? setReplacement(-2) : doAction('resolve-search', { keep: true }); }
    if (type === 'drop-search') return doAction('resolve-search', { keep: false });
    if (type === 'supply-skip') return doAction('choose-supply', { choice: -1 });
    if (type === 'use-special' || variant === 'special-item') {
      const items = specialItems();
      if (type === 'use-special' && items.length > 1) {
        pendingAction = { type: 'choose-special' };
        renderMap(); renderActions(); jumpToSection('action-heading');
        return;
      }
      const card = variant === 'special-item' ? items.find(item => item.uid === targetId) : items[0];
      if (card) $('#inventory').querySelector('[data-item="' + card.uid + '"]')?.click();
      return;
    }
    if (type === 'secret-step') {
      const roomId = MANOR.passageExits[me().position]?.[0];
      if (!roomId) return;
      pendingAction = null;
      button.disabled = true;
      doAction(type, { roomId }).finally(() => { button.disabled = false; });
      return;
    }
    if (['move', 'unbarricade', 'escape'].includes(type)) return selectMapAction({ type });
    if (type === 'wild-repeat') return selectMapAction({ type });
    if (type === 'level-barricade') return selectMapAction({ type, step: 'first' });
    doAction(type);
  });
  $('#inventory').addEventListener('click', event => {
    if (event.target.closest('[data-cancel-swap]')) return setReplacement(null);
    const drop = event.target.closest('[data-drop]'); if (drop) { const index = Number(drop.dataset.drop); if (supplyChoice === -2) return doAction('resolve-search', { keep: true, drop: index }); if (typeof supplyChoice === 'object' && supplyChoice) return doAction(supplyChoice.type, { ...supplyChoice, drop: index }); if (supplyChoice !== null) return doAction('choose-supply', { choice: supplyChoice, drop: index }); }
    const give = event.target.closest('[data-give]');
    if (give && !give.disabled) return doAction('exchange', { itemId: give.dataset.give, targetId: give.dataset.recipient });
    const button = event.target.closest('[data-item]'); if (!button || button.disabled) return; const card = me().inventory.find(item => item.uid === button.dataset.item);
    if (['barricade', 'whiskey', 'adrenaline', 'axe'].includes(card.kind)) { selectMapAction({ type: 'use-item', itemId: card.uid }); }
    else if (card.kind === 'bandage') { const targets = bandageTargets(); if (targets.length > 1) { pendingAction = { type: 'choose-bandage', itemId: card.uid }; renderMap(); renderActions(); jumpToSection('action-heading'); } else if (targets.length) doAction('use-item', { itemId: card.uid, targetId: targets[0].id }); }
    else doAction('use-item', { itemId: card.uid });
  });
  $('#killer-hand').addEventListener('click', event => {
    const button = event.target.closest('[data-card]'); if (!button || button.disabled) return; const card = state.hand.find(value => value.uid === button.dataset.card);
    if (state.pendingHandDiscard) {
      if (window.confirm(`Сбросить «${card.name}» без применения эффекта?`)) doAction('choose-hand-discard', { cardId: card.uid });
      return;
    }
    if (card.kind === 'stalk' && state.pendingAttack) {
      pendingAction = { type: 'play-card', mode: 'attack', cardId: card.uid, paymentIds: [] };
      if (!card.cost) return playPendingCard();
    } else if (card.kind === 'sense') pendingAction = { type: 'choose-sense', cardId: card.uid };
    else if (card.kind === 'stalk') pendingAction = { type: 'choose-stalk', cardId: card.uid };
    else if (['pursuit', 'vanish', 'fatal', 'threat', 'block', 'frenzy', 'roar', 'wild', 'fleeting', 'methodical'].includes(card.kind) || card.cost > 0) pendingAction = { type: 'play-card', cardId: card.uid, paymentIds: [], step: card.kind === 'methodical' ? 'first' : undefined };
    else return doAction('play-card', { cardId: card.uid, paymentIds: [] });
    renderMap(); renderActions();
    if ($('.payment')) focusChoice($('.payment'));
    else if (pendingAction.type === 'play-card' && reachableRooms().length) jumpToSection('map-frame');
    else jumpToSection('action-heading');
  });
  const rules = $('#rules-dialog');
  function showRules() {
    const options = [];
    if (state) {
      options.push(state.crossroads ? 'На распутье' : 'Командная игра');
      if (state.plans) options.push('Есть план!');
      if (state.difficulty) options.push('Навыки · ' + $('#difficulty').options[state.difficulty].text);
    }
    $('#rules-options').textContent = state ? options.join(' · ') : 'Базовые правила и варианты партии';
    for (const section of rules.querySelectorAll('details')) section.open = false;
    rules.showModal();
    rules.scrollTop = 0;
  }
  for (const id of ['rules-btn', 'game-rules', 'lobby-rules']) $('#' + id).addEventListener('click', showRules);
  $('#close-rules').addEventListener('click', () => rules.close());
  rules.addEventListener('click', event => { if (event.target === rules) rules.close(); });
  $('#music-btn').addEventListener('click', () => {
    sound.setMusic(!sound.musicEnabled);
    updateSoundButton();
  });
  $('#sound-btn').addEventListener('click', () => {
    sound.setEnabled(!sound.enabled);
    updateSoundButton();
  });
  $('#copy-code').addEventListener('click', async () => { const link = inviteUrl(state.code); try { await navigator.clipboard.writeText(link); toast('Ссылка-приглашение скопирована. Отправьте её другим игрокам.'); } catch { toast(`Ссылка-приглашение: ${link}`); } });
  $('#deduction-notes').addEventListener('input', event => { if (state) localStorage.setItem(`whisper-notes-${state.code}`, event.target.value.slice(0, 2000)); });
  const requestLeave = () => { if (!state) return; if (state.status === 'playing' && !window.confirm('Покинуть начатую партию? Это завершит игру для всех.')) return; leaveGame(); };
  $('#leave-btn').addEventListener('click', requestLeave); $('#home-btn').addEventListener('click', requestLeave); $('#restart-btn').addEventListener('click', leaveGame);
  document.addEventListener('keydown', event => {
    if (!/^[1-7]$/.test(event.key) || event.defaultPrevented || event.repeat || event.isComposing ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        state?.status !== 'playing' || $('#inspection').open || $('#companion').open || $('#atlas').open || $('#brief').open || $('.night-menu').open || $('.play-picker').open || !$('#local-actions').hidden || supplyChoice !== null || rules.open || mixer.open || $('.payment') ||
        !$('#ending').classList.contains('hidden') || event.target.closest('input,textarea,select,[contenteditable]')) return;
    // Extra actions (e.g. a secret passage) must never inherit another button's number.
    const button = $('#actions [aria-keyshortcuts="' + event.key + '"]:enabled');
    if (!button) return;
    event.preventDefault();
    button.click();
  });
  document.addEventListener('pointerdown', sound.unlock);
  document.addEventListener('keydown', sound.unlock, true);
  if (inviteCode.length === 4) { $('#room-code').value = inviteCode; setEntryMode('join'); }
  const companion = window.installCompanion({socket,emit,getState:()=>state,me,isMonster,roomById,esc,toast,doAction,movePath,turnHint,canAct,sound});
  const director=window.installDirector({getState:()=>state,me,isMonster,esc,roomById,sound,character});
  const expansion=window.installExpansion({socket,emit,getState:()=>state,me,isMonster,esc,roomById,toast,walkFrames,sound});
  const edition=window.installEdition({actionNoise,itemNoise,socket,emit,getState:()=>state,isMonster,me,esc,roomById,toast,sessionKey,sound,walkFrames,pending:()=>pendingAction});
  const updateTable = window.installTable({ socket, getState: () => state, roomById, isMonster, me, movePath, drawPath, turnToken, toast, sound, itemNoise, actionNoise });
  const updatePlay=window.installPlay({socket,emit,getState:()=>state,me,isMonster,esc,roomById,toast,sound,canAct,pending:()=>pendingAction,locateRoom,movePath,actionNoise,actionPrompt});
  const updateCast=window.installCast({roomById,sound});
  const house=window.installHouse({socket,emit,getState:()=>state,isMonster,me,esc,roomById,sound,movePath,walkFrames,pending:()=>pendingAction,sessionKey,toast,saveKey:companion.saveKey});
  const roundTools=window.installRound({socket,emit,getState:()=>state,sessionKey,esc,isMonster,me,roomById,toast,doAction,sound});
  const night=window.installNight({socket,getState:()=>state,me,isMonster,roomById,esc,itemNoise,movePath,walkFrames,locateRoom});
  const journal=window.installJournal({getState:()=>state,me,isMonster,esc,roomById,toast,doAction,sessionKey,emit,pending:()=>pendingAction,cancelTarget,canAct,socket});
  const studio=window.installStudio({getState:()=>state,me,isMonster,esc,roomById,itemNoise,actionNoise,movePath,pending:()=>pendingAction,sound});
  const focus21=window.installFocus21({socket,me,getState:()=>state,isMonster,drawPath,canAct,pending:()=>pendingAction,doAction,roomById,esc,toast});
  const mansion=window.installMansion({getState:()=>state,me,isMonster,socket,esc,roomById,sound});
  const hall=window.installHall({getState:()=>state,me,character,esc,isMonster,socket,doAction,reachableRooms,targets:reachableRooms,canAct,pending:()=>pendingAction,toast,sound});
  const crew=window.installCrew({getState:()=>state,me,isMonster,canUseFreeAction,canAct,roomById,doAction,esc,socket,toast,cardFace});
  const watch28=window.installWatch28({pending:()=>pendingAction,getState:()=>state,me,isMonster,canAct,roomById,actionNoise,character,esc,socket,toast,sound});
  const study=window.installStudy({getState:()=>state,me,isMonster,roomById,character,esc,socket,toast,doAction,canAct,pending:()=>pendingAction});
  const salon=window.installSalon({getState:()=>state,me,isMonster,canUseFreeAction,roomById,movePath,doAction,character,esc,socket,toast});
  const lantern=window.installLantern({getState:()=>state,me,character,heroStatus,isMonster,socket,roomById,movePath,drawPath,reachableRooms,actionNoise,itemNoise,pending:()=>pendingAction,esc});
  const tableSession=window.installSession({getState:()=>state,me,isMonster,emit,socket,toast,esc,roomById,movePath});
  const atmosphere=window.installAtmosphere({getState:()=>state,isMonster,roomById,socket,emit,toast,me});
  const updateScenes = window.installScenes({inspectTargets:hall.inspectTargets, getState: () => state, esc, character, roomById, cardFace, walkFrames, sound });
  window.installGamePointers(socket, () => state, () =>
    ['vanish', 'fatal', 'threat', 'stalk'].includes(state.hand?.find(card => card.uid === pendingAction?.cardId)?.kind), drawPath);
  const screen33=window.installScreen33({getState:()=>state,me,isMonster,esc,roomById,character,toast});
  const evening=window.installEvening({getState:()=>state,me,esc,isMonster,socket,roomById,movePath,reachableRooms,toast,sound});
  const tactics=window.installTactics({icon,getState:()=>state,me,isMonster,esc,roomById,canAct,pending:()=>pendingAction,doAction,cardRestriction,character,sound});
  const detail36=window.installDetail36({getState:()=>state,me,isMonster,roomById,drops:hall.drops,sound,esc,character,closeup:evening.closeup});
  const immersive=window.installImmersive({getState:()=>state,me,isMonster,esc,roomById,sound,reachableRooms});
  const brief38=window.installBrief38({getState:()=>state,me,isMonster,socket,roomById,esc,movePath,actionNoise,toast,sound});
  const board39=window.installBoard39({getState:()=>state,me,isMonster,socket,roomById,esc,movePath,toast});
  window.installChapter41();
  const field43=window.installField43({getState:()=>state,me,isMonster,roomById,movePath,reachableRooms,specialItems,actionNoise,toast,esc,socket,cardRestriction,doAction,leaveGame});
  const next42=window.installNight42({getState:()=>state,me,isMonster,movePath,roomById,socket,toast,esc});
  window.installPrefs44();
  window.installStudy44();
  const experience44=window.installExperience44({getState:()=>state,me,isMonster,movePath,roomById,reachableRooms,emit,socket,toast,esc,sound,pending:()=>pendingAction});
  const play45=window.install45({getState:()=>state,me,emit,socket,doAction,movePath,reachableRooms,esc,toast,pending:()=>pendingAction,canAct,bandageTargets,canUseItem,sound});
  const night47=window.install47({getState:()=>state,me,emit,socket,movePath,roomById,esc,isMonster,sound,toast,showRules});
  const studio51=window.install51({getState:()=>state,me,isMonster,esc,roomById});
  const studio50=window.install50({getState:()=>state,me,isMonster,esc,roomById,sound,pending:()=>pendingAction});
  const studio49=window.install49({getState:()=>state,me,doAction,esc,isMonster,pending:()=>pendingAction});
  const studio48=window.install48({getState:()=>state,me,emit,socket,movePath,roomById,esc,isMonster,sound,toast,reachableRooms,pending:()=>pendingAction});
  const studio53=window.install53({getState:()=>state,me,emit,socket,esc,roomById,movePath,toast});
  const studio54=window.install54({getState:()=>state,me,isMonster,walkFrames,movePath,reachableRooms,canAct,pending:()=>pendingAction,socket,emit,toast});
  const studio57=window.install57({getState:()=>state,me,sound,toast,pending:()=>pendingAction});
  const studio56=window.install56({getState:()=>state,me,emit,movePath,roomById,toast});
  const studio55=window.install55({getState:()=>state,me,isMonster,canAct,reachableRooms});
  updateSoundButton(); renderConnections();
})();
