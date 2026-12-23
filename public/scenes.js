// Presentation only. All live details come from the viewer's own projection.
window.installScenes = function ({ getState, esc, character, roomById, cardFace, walkFrames }) {
  const $ = s => document.querySelector(s);
  const scene = $('#scene'), dialog = $('#inspection'), speed = $('#scene-speed');
  const times = { off: 0, fast: 1050, normal: 1950, film: 3400 };
  speed.value = localStorage.getItem('whisper-scenes') || 'normal';
  let timer, replayTimer;
  const closeScene = () => { clearTimeout(timer); scene.hidden = true; };
  function settings() {
    document.body.classList.toggle('still-manor', speed.value === 'off');
    closeScene();
  }
  settings();
  speed.onchange = () => { localStorage.setItem('whisper-scenes', speed.value); settings(); };
  $('#skip-scene').onclick = closeScene;
  const face = actor => actor ? '<img alt="" src="/assets/official/' + character(actor).portrait + '.webp">' : '';
  const hero = (s,id) => s.players.find(p => p.id === id);
  const killer = s => s.players.find(p => p.role === 'monster');
  function show(type, content) {
    closeScene();
    const length = times[speed.value];
    if (!length || document.hidden || dialog.open) return;
    void scene.offsetWidth;
    scene.className = type;
    scene.style.setProperty('--beat', length + 'ms');
    $('#scene-body').innerHTML = content;
    scene.hidden = false;
    timer = setTimeout(closeScene, length);
  }
  function card(actor, title, detail, type = 'event') {
    show(type, face(actor) + '<div><small>' + esc(actor?.characterName || 'Блэквуд') +
      '</small><strong>' + esc(title) + '</strong><p>' + esc(detail) + '</p></div>');
  }
  function combat(s, c) {
    const target = s.players.find(p => p.characterName === c.target);
    const bonus = c.itemBonus + c.trapBonus;
    const dice = c.dice.map((v,i) => '<b style="--i:' + i + '">' + v + '</b>').join('');
    const verdict = c.defended ? 'Атака отражена' : s.awaitingAmulet ? 'Проверка амулета' : 'Защита пробита';
    show('duel ' + (c.defended ? 'safe' : 'danger'), face(target) + '<div><small>' + esc(c.target) +
      ' · ' + esc(s.killerName) + '</small><div class="roll">' + dice + (bonus ? ' + ' + bonus : '') +
      '</div><p>' + esc([...(c.used || []), c.trapBonus ? 'Капкан' : ''].filter(Boolean).join(' · ')) +
      '</p><strong>' + c.total + ' против ' + c.strength + ' · ' + verdict + '</strong></div>' + face(killer(s)));
  }
  function update(old, s) {
    if (s.status !== 'playing') {
      closeScene();
      if (s.status === 'ended' && old?.status === 'playing' && s.lastCombat &&
          s.log.some(e => e.sound === 'combat' && !old.log.some(prev => prev.id === e.id))) combat(s,s.lastCombat);
      if (dialog.open && (s.status !== 'ended' || old?.status !== 'ended')) dialog.close();
      return;
    }
    const board = $('#manor-map');
    board.style.setProperty('--dread', Math.min(5,s.killerLevel || 1) * .035);
    board.classList.toggle('night-hunt', s.phase === 'monster');
    if (!old || old.code !== s.code || old.controllerId !== s.controllerId) return;
    if (old.status === 'lobby') return card(null, 'Особняк Блэквуд', 'Раунд 1 · ' + s.killerName + ' выходит на охоту', 'chapter');
    const events = s.log.filter(e => !old.log.some(prev => prev.id === e.id));
    if (s.lastCombat && events.some(e => e.sound === 'combat')) return combat(s,s.lastCombat);
    if (!old.radio.complete && s.radio.complete) return card(null,'Помощь вызвана','До спасения раундов · ' + s.radio.countdown,'chapter');
    if (s.killerLevel > old.killerLevel) return card(killer(s),'Уровень ' + s.killerLevel,character(killer(s)).levels[s.killerLevel - 1],'chapter danger');
    if ((!s.crossroads || old.youId === s.youId) && s.keysFound >= s.keysRequired && old.keysFound < s.keysRequired) return card(null,'Ключи собраны','Проверьте условия побега в целях партии','chapter');
    if (s.round !== old.round) return card(null,'Раунд ' + s.round,s.radio.complete ? 'До спасения · ' + s.radio.countdown : 'Ход выживших','chapter');
    if (s.pendingAttack && !old.pendingAttack) return card(killer(s),'Столкновение',s.pendingAttack.targetNames.join(' · '),'danger');
    if (s.phase === 'monster' && old.phase !== 'monster') return card(killer(s),'Ход убийцы','Раунд ' + s.round,'chapter danger');
    // Only infer a transfer when both inventories are visible to this viewer.
    if (!s.crossroads) for (const recipient of s.players) {
      for (const item of recipient.inventory || []) {
        const sender = old.players.find(p => p.id !== recipient.id && p.inventory?.some(c => c.uid === item.uid));
        if (sender) return show('handoff', face(sender) + '<div><small>Передача предмета</small><strong>' +
          esc(item.name) + '</strong><p>' + esc(sender.characterName) + ' → ' + esc(recipient.characterName) + '</p></div>' + face(recipient));
      }
    }
    const action = events.find(e => e.actorId);
    if (action) {
      const actor = hero(s,action.actorId);
      const text = action.text.split(' — ').slice(1).join(' — ');
      const [title,...rest] = text.split('. ');
      const noise = s.noises.some(n => !old.noises.some(o => o.id === n.id));
      return card(actor,title.replace(/\.$/,''), (noise ? '⚠ Шум · ' : '') + (rest.join('. ') || roomById(actor?.position)?.name || ''));
    }
    const e = events.find(e => e.sound);
    if (e) {
      const person = s.players.find(p => e.text.startsWith(p.characterName));
      const played = e.text.match(/разыграл «(.+?)»/);
      if (played) return card(killer(s),played[1],'Карта разыграна','danger');
      return card(person || (['hunter','hunt','reveal'].includes(e.sound) ? killer(s) : null),
        e.sound === 'key' ? 'Найден ключ' : e.sound === 'wound' ? 'Ранение' : 'Раунд ' + s.round,
        e.text.split(' · ').pop(), e.tone === 'danger' ? 'danger' : 'event');
    }
    if (!s.crossroads) for (const p of s.players) {
      const bag = p.inventory || [];
      const added = bag.find(c => !hero(old,p.id)?.inventory?.some(i => i.uid === c.uid));
      if (added) return card(p,added.name,'Предмет получен');
    }
  }

  function open(title, html) {
    closeScene();
    $('#inspection-title').textContent = title;
    $('#inspection-body').innerHTML = html;
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  $('#inspection-close').onclick = () => dialog.close();
  dialog.onclose = () => { clearInterval(replayTimer); $('#inspection-body').replaceChildren(); };
  document.addEventListener('click', event => {
    const item = event.target.closest('#game [data-pointer-item]');
    if (!item || event.target.closest('button:not(.inspect-item)')) return;
    const s = getState(), id = item.dataset.pointerItem;
    const owner = s.players.find(p => p.inventory?.some(c => c.uid === id));
    const obj = [s.pendingSearch,...(s.supplyChoices || []),...(owner?.inventory || [])].find(c => c?.uid === id);
    if (!obj) return;
    const recipient = owner || hero(s,s.phase === 'equipment' ? s.equipmentTargetId : s.youId);
    const pair = { ammo:'revolver', revolver:'ammo' }[obj.kind];
    const linked = recipient?.inventory?.some(c => c.kind === pair);
    const tip = pair ? (linked ? 'Комплект собран' : 'Для комплекта нужен второй предмет') +
      ' · Револьвер и патроны дают +4 при защите. После выстрела расходуются патроны.' :
      obj.kind === 'lantern' ? 'София с фонарём может пройти дополнительно. Проходы соединяют С1 ↔ З2 и С5 ↔ З5.' :
      obj.kind === 'toolbox' ? 'Джонсон устанавливает три шестерёнки вместо двух.' :
      obj.kind === 'map' && !s.crossroads ? 'Тайный выход расположен в Саду (З5).' : '';
    open(obj.name,cardFace(obj,'',!!owner) + '<p>' + esc(owner ? 'В рюкзаке · ' + owner.characterName : 'Получатель · ' + recipient?.characterName) +
      '</p>' + (tip ? '<p class="pair-info">' + esc(tip) + '</p>' : ''));
  });

  $('#report-open').onclick = () => {
    const s = getState(), report = s?.report;
    if (!report || s.status !== 'ended') return;
    const { actors, routes, seconds } = report;
    const table = actors.map(a => '<article>' + face({ character:a.character, role:a.id === 'killer' ? 'monster' : 'survivor' }) +
      '<div><strong>' + esc(a.name) + '</strong><p>Переходы ' + a.steps + ' · Баррикады сняты ' + a.barriers +
      (a.id === 'killer' ? '' : '<br>Находки ' + a.finds + ' · Шум ' + a.noise + ' · Защиты ' + a.guards + ' · Шестерёнки ' + a.gears) + '</p></div></article>').join('');
    open('Итоги партии','<p>Раундов · ' + s.round + ' &nbsp; Время · ' + Math.floor(seconds/60) + ' мин ' + seconds%60 +
      ' с</p><div id="route-film"><svg viewBox="0 0 413 320" aria-hidden="true"></svg></div>' +
      '<p id="replay-caption" role="status"></p><div class="replay-control"><button id="run-replay">Повтор</button>' +
      '<input aria-label="Номер перемещения" id="replay-step" type="range" min="0" max="' + routes.length + '" value="0"></div>' +
      '<div id="scores">' + table + '</div><small>Красный знак † — убийца. Показаны все перемещения, включая тайные. Шум учитывается за каждое срабатывание. Находки — открытые карты поиска.</small>');
    const slider = $('#replay-step'), play = $('#run-replay');
    const locate = id => { const r = roomById(id); return [r.x*413,r.y*320]; };
    function frame() {
      const n = slider.valueAsNumber, move = routes[n-1];
      const positions = new Map(actors.map(a => [a.id,a.start]));
      for (const step of routes.slice(0,n)) positions.set(step.id,step.route.at(-1));
      const actor = move && actors.find(a => a.id === move.id);
      $('#replay-caption').textContent = move ? 'Раунд ' + move.round + ' · ' + actor.name + ' · ' + move.route.map(id => roomById(id).code).join(' → ') : 'Начальные позиции';
      const path = move && walkFrames(move.route, locate(move.route[0]), locate(move.route.at(-1)), 1, 1);
      const track = move ? '<polyline points="' + (path?.points || move.route.map(locate)).join(' ') + '" fill="none" stroke="#ffdb78" stroke-width="4" stroke-dasharray="7 3"/>' : '';
      $('#route-film svg').innerHTML = track + actors.map(a => {
        const pos = positions.get(a.id), [x,y] = locate(pos);
        const group = actors.filter(b => positions.get(b.id) === pos);
        const offset = (group.indexOf(a) - (group.length-1)/2)*21;
        return '<g transform="translate(' + (x+offset) + ' ' + y + ')"><circle r="11" fill="' + (a.id === 'killer' ? '#a92f20' : '#17352c') +
          '" stroke="' + (actor === a ? '#ffdb78' : '#eee4cd') + '" stroke-width="2"/><text y="4" text-anchor="middle" fill="white" font-size="12">' + esc(a.id === 'killer' ? '†' : a.name[0]) + '</text></g>';
      }).join('');
    }
    function stop() { clearInterval(replayTimer); replayTimer = null; play.textContent = 'Повтор'; }
    stop(); frame();
    play.disabled = slider.disabled = !routes.length;
    slider.oninput = () => { stop(); frame(); };
    play.onclick = () => {
      if (replayTimer) return stop();
      if (slider.valueAsNumber === routes.length) slider.value = 0;
      play.textContent = 'Пауза';
      const step = () => { slider.stepUp(); frame(); if (slider.valueAsNumber === routes.length) stop(); };
      replayTimer = setInterval(step, 1250); step();
    };
  };
  return update;
};
