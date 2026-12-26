// Match controls by game identity, so different viewport sizes and scroll positions work.
window.installGamePointers = function (socket, getState, secretMove, drawPath) {
  const markers = new Map();
  const areas = { map: '#manor-map', team: '#survivor-list', panel: '.action-panel', history: '#history' };
  const labels = { map: 'Карта', room: 'Локация', action: 'Действие', item: 'Карта', cards: 'Карты', hero: 'Герой', panel: 'Действия', team: 'Команда', history: 'Летопись' };
  const actions = { move: 'Перемещение', search: 'Поиск', repair: 'Ремонт', 'clear-fear': 'Снять страх',
    'end-turn': 'Завершить ход', 'finish-free': 'Завершить ход героя', 'supply-skip': 'Сброс карт',
    'use-special': 'Особое действие', unbarricade: 'Убрать баррикаду' };
  let last = 0, visible = false, trailing;

  function hide() {
    clearTimeout(trailing);
    if (visible && socket.connected) socket.emit('game-pointer', { kind: 'hide' });
    visible = false;
  }
  function send(event, click = false) {
    clearTimeout(trailing);
    const state = getState();
    if (!socket.connected || state?.status !== 'playing') return;
    const user = state.lobbyPlayers.find(p => p.id === state.controllerId);
    const defense52=user?.role==='survivor'&&!state.crossroads&&event.target.closest('#scene47 .choices47 [data-preview25]');
    if (localStorage.getItem("cursors38")==="0" || !user?.pointing || !defense52&&(!event.target.closest('#game') || event.target.closest('textarea,input,dialog,#deduction-panel'))) return hide();
    const now = performance.now();
    if (!click && now - last < 55) {
      trailing = setTimeout(() => send(event), 56 - (now - last));
      return;
    }
    const el = event.target.closest('#manor-map,[data-move-to],[data-hero],[data-team-hero],[data-give],[data-drag],[data-pointer-item],[data-item],[data-supply],[data-preview25],[data-action],#killer-hand,.payment,#survivor-list,.action-panel,#history');
    if (!el) return hide();
    const d = el.dataset;
    const orbitRoom=event.target.closest('#layer39.orbit [data-place]')?.dataset.place;
    if(event.target.closest('#bar39')||el.id==='manor-map'&&document.querySelector('#bar39 select')?.value==='pins')return hide();
    let kind, id;
    if (el.id === 'manor-map' || d.moveTo) {
      if (user.role === 'monster' && (state.killerHidden || secretMove())) return hide();
      kind = d.moveTo||orbitRoom ? 'room' : 'map';
      id = d.moveTo||orbitRoom;
    } else if (d.hero || d.teamHero) {
      kind = 'hero'; id = d.hero || d.teamHero;
    } else if (d.give || d.drag || d.pointerItem || d.item || d.supply !== undefined) {
      kind = 'item'; id = d.give || d.drag || d.pointerItem || d.item || state.supplyChoices[d.supply]?.uid;
    } else if(d.preview25){
      kind='action';id=d.preview25;
    } else if (d.action) {
      kind = 'action'; id = d.action;
    } else {
      kind = Object.keys(areas).find(key => el.matches(areas[key])) || 'cards';
    }
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height) return hide();
    const fraction = n => Math.max(0, Math.min(1, n));
    const x = fraction((event.clientX - box.left) / box.width);
    const y = fraction((event.clientY - box.top) / box.height);
    const hovered = orbitRoom||d.moveTo || event.target.closest('.map-room.reachable')?.dataset.room;
    const trace=el.id==='manor-map'&&el.dataset.trace?.split(',');
    const draft=trace&&hovered&&route21(trace,hovered,3,state.barricades,MANOR.neighbors)||trace;
    const preview = draft?.length>1 ? draft.at(-1) : hovered && !state.crossroads && user.role === 'survivor' &&
      document.querySelector('#route-list [data-move-to="' + CSS.escape(hovered) + '"]') ? hovered : undefined;
    last = now;
    visible = true;
    (click ? socket : socket.volatile).emit('game-pointer', { kind, id, x, y, click, preview, draft, receiver:d.recipient });
  }
  document.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') send(e); }, true);
  document.addEventListener('pointerdown', e => { if (e.button === 0) send(e, true); }, true);
  document.addEventListener('pointerout', e => { if (!e.relatedTarget) hide(); }, true);
  window.addEventListener('blur', hide);

  function remove(id) {
    const marker = markers.get(id);
    if (!marker) return;
    clearTimeout(marker.timer);
    marker.trail?.remove();
    marker.node.remove();
    markers.delete(id);
  }
  function place(marker) {
    const { node, data, name } = marker;
    const { kind, id, x, y } = data;
    const attr = { action: 'action', hero: 'team-hero', item: 'pointer-item', room: 'room' }[kind];
    const selector = attr ? '[data-' + attr + '="' + CSS.escape(id) + '"]' : areas[kind];
    const privatePanel = marker.node.classList.contains('monster') && ['panel','action'].includes(kind);
    const el = !privatePanel && selector && (kind==='room'&&document.querySelector('#layer39.orbit [data-place="'+CSS.escape(id)+'"]')||document.querySelector(selector));
    const box = el && el.getBoundingClientRect();
    const map = kind === 'map' || kind === 'room';
    const bounds = map ? document.querySelector('#map-viewport').getBoundingClientRect() : null;
    const px = box && box.left + box.width * (kind === 'room' ? 0.5 : x);
    const py = box && box.top + box.height * (kind === 'room' ? 0.5 : y);
    const anchored = box?.width && box.height && px >= 0 && px < innerWidth && py >= 0 && py < innerHeight &&
      (!map || (px >= bounds.left && px <= bounds.right && py >= bounds.top && py <= bounds.bottom));
    const fallback = !anchored;
    const index = marker.slot;
    node.classList.toggle('docked', fallback);

    node.classList.toggle('above', anchored && py > innerHeight - 52);
    const item = kind === 'item' && getState().players.flatMap(p => p.inventory || []).find(c => c.uid === id);
    const label = item ? item.name : kind === 'action' && Object.hasOwn(actions, id) ? actions[id] : labels[kind];
    const route=marker.data.route?.map(v=>MANOR.rooms.find(r=>r.id===v)?.code).join(' → ');
    const choice=item?.name||kind==='action'&&actions[id];
    if(choice&&choice!==marker.last41){marker.compare41=marker.last41;marker.last41=choice;marker.at41=performance.now()}
    const prev=choice&&marker.compare41&&performance.now()-marker.at41<2200?marker.compare41+' → ':'';
    node.lastElementChild.textContent=name+(route?' · '+route:choice?' · '+prev+choice:fallback?' · '+label:'');
    // Keep the tip on the target while fitting the name inside narrow viewports.
    const tag = node.lastElementChild;
    const actor=marker.data.actor&&getState().players.find(p=>p.id===marker.data.actor);
    if(actor){
      if(route||choice)tag.append(' · замысел'+(route&&guide45.impact(getState(),actor,marker.data.route).noise?' ▲ Шум':''));
      tag.insertAdjacentHTML('afterbegin',window.photo40(actor.character));
    }
    const width = tag.offsetWidth;
    const offset = px + 13 + width <= innerWidth - 4 ? 13 : Math.max(4 - px, -width - 4);
    tag.style.left = fallback ? '' : offset + 'px';
    node.style.transform = 'translate3d(' + (anchored ? px : 12) + 'px,' + (anchored ? py : 74 + index * 36) + 'px,0)';
  }
  socket.on('game-pointer', data => {
    const state = getState();
    if (state?.status !== 'playing') return;
    const user = state.lobbyPlayers.find(p => p.id === data.playerId);
    if (document.body.classList.contains('noWatch48') || !user?.pointing || data.kind === 'hide') return remove(data.playerId);
    let marker = markers.get(user.id);
    if (!marker) {
      const node = document.createElement('div');
      node.className = 'remote-pointer ' + user.role;
      node.setAttribute('aria-hidden', 'true');
      node.innerHTML = '<svg width="21" height="25" viewBox="0 0 21 25"><path d="M1 1L19 14 11 15 6 23Z" stroke="#131714" stroke-width="1.5" fill="currentColor"/></svg><span></span>';
      if(user.role==='survivor')node.style.color=['#ffe19b','#8cf3cf','#aebaff'][state.lobbyPlayers.filter(p=>p.role==='survivor').indexOf(user)%3];
      document.body.append(node);
      const occupied = new Set([...markers.values()].map(m => m.slot));
      let slot = 0;
      while (occupied.has(slot)) slot++;
      marker = { node, name: user.name, slot };
      markers.set(user.id, marker);
    }
    if (marker.data?.route?.join() !== data.route?.join()) {
      marker.trail?.remove();
      marker.trail = data.route?.length > 1 ? drawPath(data.route, 'ally-route') : null;
    }
    if(data.actor&&data.kind!=='hide'&&!document.body.matches('.still-manor,.economy')&&
       !matchMedia('(prefers-reduced-motion: reduce)').matches&&performance.now()-(marker.dot45||0)>90){
      marker.dot45=performance.now();
      if(marker.node.style.transform&&!marker.node.classList.contains('docked')){
        const dot=document.createElement('i');dot.className='trail45';dot.style.transform=marker.node.style.transform;
        dot.style.background=marker.node.style.color;document.body.append(dot);
        dot.animate([{opacity:.7},{opacity:0}],360).onfinish=()=>dot.remove();
      }
    }
    marker.data = data;
    if (data.click) marker.node.style.transition = 'none';
    else marker.node.style.transition = '';
    place(marker);
    clearTimeout(marker.timer);
    marker.timer = setTimeout(() => remove(user.id), 1600);
    if (data.click) {
      const ring = document.createElement('i');
      const rect = marker.node.getBoundingClientRect();
      ring.className = 'pointer-pulse';
      ring.style.left = rect.left + 'px';
      ring.style.top = rect.top + 'px';
      ring.style.color = getComputedStyle(marker.node).color;
      document.body.append(ring);
      setTimeout(() => ring.remove(), 480);
    }
  });
  window.addEventListener('cursors38',()=>markers.forEach((_,id)=>remove(id)));
  const refresh = () => markers.forEach(place);
  window.addEventListener('scroll', refresh, true);
  window.addEventListener('resize', refresh);
  socket.on('state', next => {
    for (const [id, marker] of markers) {
      const user = next.lobbyPlayers.find(p => p.id === id);
      if (next.status !== 'playing' || !user?.pointing || (user.role === 'monster' && next.killerHidden)) remove(id);
      else { marker.trail?.remove(); marker.data.route = null; place(marker); }
    }
  });
  socket.on('session-replaced', () => markers.forEach((_, id) => remove(id)));
  socket.on('disconnect', () => { hide(); markers.forEach((_, id) => remove(id)); });
};
