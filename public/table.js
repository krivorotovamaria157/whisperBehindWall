// Top-down miniatures face north at rest. The parent token remains the hit target.
window.tableFigure = function(person,bag) {
  const id = person.portrait;
  if (['ghost','maniac','butcher'].includes(id)) return window.hunterFigure(id);
  const coats = ['#378280','#93633e','#526e95','#814957','#91754d'];
  const index = Object.values(window.WHISPER_CONTENT.survivors).indexOf(person);
  const coat = coats[index] || '#507567';
  const gear={
    axe:'M13-7L17-21M12-19L21-17L20-12L12-16Z',revolver:'M14-10V-19H17V-12L20-10',
    sword:'M14-8V-22L16-24L17-12H11',shortSword:'M14-9V-18L16-20L17-12H11',
    lantern:'M11-11H17V-18H11ZM12-18Q14-23 16-18'
  };
  const key=bag?.find(c=>gear[c.kind])?.kind;
  const tool=key?'<path stroke="#fff1bc" stroke-width="1.5" fill="#809499" d="'+gear[key]+'"/>':'';
  const detail=[
    '<path fill="#d2c194" d="M-9 4L-6 15L1 11L7 16L10 4Z"/>',
    '<path fill="#f3c079" d="M-5 3Q-10 10-2 16L2 12L4 5Z"/>',
    '<path fill="#213445" stroke="#688db7" d="M-10-6Q0-17 10-6L12 0H-12Z"/>',
    '<rect x="-9" y="4" width="18" height="10" rx="3" fill="#784523" stroke="#dfaf6c"/><path d="M-5 4V14M5 4V14" stroke="#dbba88"/>',
    '<path fill="none" stroke="#fdd87e" stroke-width="3" d="M-11 0L-5 10M11 0L5 10"/>'
  ][index]||'';
  const hair = ['#4c241a','#b68852','#282022','#713826','#a09380'][index] || '#322922';
  return '<svg class="miniature" aria-hidden="true" viewBox="-20 -20 40 40">' +
    '<ellipse cy="6" rx="16" ry="12" opacity=".38"/><g fill="#382922" stroke="#ddba89" stroke-width=".8"><rect class="boot" x="-9" y="0" rx="3" width="7" height="14"/><rect class="boot other" x="2" y="0" rx="3" width="7" height="14"/></g>' +
    '<g class="shoulders"><path fill="'+coat+'" stroke="#f8d499" stroke-width="1" d="M-14-2Q-13-9 0-7Q13-9 14-2L10 9Q0 15-10 9Z"/>' +
    '<g class="arm left"><path d="M-11 0L-14-6L-14-11" stroke="'+coat+'" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="-14" cy="-12" r="2" fill="#edc292"/></g>' +
    '<g class="arm right"><path d="M11 0L14-6L14-11" stroke="'+coat+'" stroke-width="6" stroke-linecap="round" fill="none"/><circle cx="14" cy="-12" r="2" fill="#edc292"/>'+tool+'</g>' +
    detail+'<ellipse cy="-3" rx="8" ry="9" fill="'+hair+'" stroke="#30231f"/>' +
    '<path d="M-6-9Q0-14 6-9" stroke="#fac891" stroke-width="3" fill="none"/>' +
    '<path d="M-7 6Q0 9 7 6" fill="none" stroke="#edd2a0" stroke-width="1.6"/></g></svg>';
};
window.faceTravel = function(copy,walk) {
  const figure = copy.querySelector('.miniature');
  if (!figure || !walk || document.body.matches('.economy,.still-manor') || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  let previous = 0;
  const angles = walk.points.slice(1).map(([x,y],i) => {
    const [a,b] = walk.points[i];
    let angle = Math.atan2(x-a,b-y)*180/Math.PI;
    while (angle-previous > 180) angle -= 360;
    while (angle-previous < -180) angle += 360;
    previous=angle;
    return angle;
  });
  // Each leg has a pause on the threshold and another at intermediate rooms.
  const keyframes = walk.frames.map(({offset},i)=>({
    offset, transform:'rotate('+angles[Math.min(angles.length-1,Math.floor((i+1)/2))]+'deg)'
  }));
  figure.animate(keyframes,{duration:walk.duration,delay:160,fill:'both'});
};
// Table controls and transient visual cues use only the current viewer's state.
window.installTable = function({ socket, getState, roomById, isMonster, me, movePath, drawPath, turnToken, toast, sound, itemNoise, actionNoise }) {
  const $ = sel => document.querySelector(sel);
  const board = $('#manor-map'), view = $('#map-viewport'), game = $('#game');
  const panel = $('#table-controls'), signals = $('#team-tools'), pathText = $('#signal-path');
  const commands = { go:'Иду сюда',door:'Дверь между комнатами', help:'Нужна помощь', danger:'Опасность', ammo:'Нужны патроны',
    reserve:'Оставьте мне',meet:'Встречаемся',remove:'Сниму баррикаду',cancel:'Снять метку',repair:'Чиню передатчик', noise:'Будет шум', item:'Нужен предмет' };
  const still = () => document.body.matches('.still-manor,.economy') || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const settings = { print:true, camera:true, score:true, figures:true, follow:true, hints:true, economy:false, compact:false, history:false };
  for (const key of Object.keys(settings)) {
    const input = $('#pref-'+key);
    const apply = () => {
      settings[key] = input.checked;
      document.body.classList.toggle(key, input.checked);
    };
    input.checked = (localStorage.getItem('table-'+key) ?? String(settings[key])) === 'true';
    input.onchange = () => { apply(); localStorage.setItem('table-'+key, input.checked); };
    apply();
  }
  $('#full-view').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { toast('Полный экран недоступен в этом браузере.'); }
  };
  document.addEventListener('fullscreenchange', () => {
    $('#full-view').textContent = document.fullscreenElement ? 'Выйти из полного экрана' : 'На весь экран';
  });
  view.addEventListener('wheel', e => {
    if (!e.altKey || !e.deltaY || e.ctrlKey) return;
    e.preventDefault();
    if (view.classList.contains('is-zoomed') !== (e.deltaY < 0)) $('#map-zoom').click();
  }, {passive:false});
  const summary = ids => ids.map(id => roomById(id).code).join(' → ');
  const command = $('#signal-kind');
  for (const [value,name] of Object.entries(commands)) command.add(new Option(name,value));
  let path = [], draft, timer, sent, signalMark;
  function roomAccess() {
    for (const room of board.querySelectorAll('.map-room')) {
      if (signals.open && room.getAttribute('aria-disabled') === 'true') {
        room.dataset.planTab = room.tabIndex;
        room.setAttribute('aria-disabled','false');
        room.tabIndex = 0;
      } else if (!signals.open && room.dataset.planTab !== undefined) {
        room.setAttribute('aria-disabled','true');
        room.tabIndex = Number(room.dataset.planTab);
        delete room.dataset.planTab;
      }
    }
  }
  function reset() {
    roomAccess();
    path = []; draft?.remove(); board.classList.remove('planning');
    pathText.textContent = command.value==='door'?'Выберите комнаты с общей дверью.':'Нажмите или проведите по соседним комнатам (до 6).';
    $('#send-signal').disabled = true;
  }
  function finish() { signals.open = false; reset(); }
  signals.ontoggle = () => {
    reset();
    if (signals.open) {
      panel.open = false;
      board.classList.add('planning');
    }
  };
  panel.ontoggle = () => { if (panel.open) finish(); };
  $('#clear-signal').onclick = () => { reset(); board.classList.add('planning'); };
  $('#cancel-signal').onclick = finish;
  document.addEventListener('keydown', e => {
    if (!signals.open || e.target.closest('dialog,input,textarea,select')) return;
    if (e.key === 'Escape') { e.stopImmediatePropagation(); finish(); }
    else if (/^[1-7]$/.test(e.key)) e.stopImmediatePropagation();
  },true);
  board.addEventListener('click', e => {
    if (!signals.open) return;
    e.stopPropagation(); e.preventDefault();
    const id = e.target.closest('[data-room]')?.dataset.room;
    if (!id) return;
    if (path.at(-1) === id) path.pop();
    else if (path.length >= (command.value==='door'?2:6) || (path.length && !MANOR.neighbors[path.at(-1)].includes(id)))
      return toast('Добавьте соседнюю комнату или начните маршрут заново.');
    else path.push(id);
    draft?.remove();
    draft = drawPath(path,'ally-route');
    pathText.textContent = summary(path) || 'Выберите комнату';
    $('#send-signal').disabled = !path.length;
  },true);
  // Drag across adjacent rooms with a mouse or pen. Touch users can tap in order.
  let ink;
  const redraw=()=>{
    draft?.remove();draft=drawPath(path,'ally-route');
    pathText.textContent=summary(path)||'Выберите комнату';
    $('#send-signal').disabled=!path.length;
  };
  board.addEventListener('pointerdown',e=>{
    if(!signals.open||e.button!==0||e.pointerType==='touch')return;
    const id=e.target.closest('.map-room')?.dataset.room;
    if(id)ink={id,started:false};
  },true);
  board.addEventListener('pointermove',e=>{
    if(!ink||!signals.open||!(e.buttons&1))return;
    const id=document.elementFromPoint(e.clientX,e.clientY)?.closest('.map-room')?.dataset.room;
    const last=ink.started?path.at(-1):ink.id;
    if(!id||!MANOR.neighbors[last].includes(id))return;
    if(!ink.started){path=[last];ink.started=true}
    if(id===path.at(-2))path.pop();
    else if(path.length<(command.value==='door'?2:6))path.push(id);
    redraw();
  },true);
  window.addEventListener('pointerup',()=>{if(ink?.started){
    const block=e=>{e.preventDefault();e.stopImmediatePropagation()};
    board.addEventListener('click',block,{capture:true,once:true});
    setTimeout(()=>board.removeEventListener('click',block,true),0);
  }ink=null},true);
  window.addEventListener('pointercancel',()=>ink=null);
  command.onchange=()=>{reset();board.classList.add('planning');if(command.value==='door')pathText.textContent='Выберите комнаты с общей дверью.'};
  $('#send-signal').onclick = () => {
    if (!path.length || !socket.connected) return;
    if(command.value==='door'&&path.length!==2)return toast('Укажите две комнаты по сторонам двери.');
    socket.timeout(4000).emit('team-signal',{kind:command.value,path}, (err,r) => {
      if (err || !r?.ok) return toast(r?.error || 'Нет ответа от сервера.');
      finish();
    });
  };
  function clearSignal() {
    clearTimeout(timer); sent?.remove(); signalMark?.remove(); $('#team-message').hidden = true;
  }
  socket.on('team-signal', data => {
    if(data.plan34||['med34','wall34','look34'].includes(data.kind))return;
    if (getState()?.status !== 'playing' || isMonster() || getState().crossroads) return;
    clearSignal();
    const pos = roomById(data.path.at(-1)), msg = $('#team-message');
    sent = drawPath(data.path,'ally-route');
    signalMark = document.createElement('span');
    signalMark.className = 'team-mark ' + data.kind;
    signalMark.textContent = data.kind === 'danger' ? '!' : '⚑';
    if(data.kind==='door'){
      const gate=MANOR.doorMarks[[...data.path].sort().join('|')];
      if(gate){signalMark.textContent='↔';signalMark.style.left=gate[0]/4.13+'%';signalMark.style.top=gate[1]/3.2+'%'}
    }
    signalMark.style.left ||= pos.x*100 + '%'; signalMark.style.top ||= pos.y*100 + '%';
    board.append(signalMark);
    msg.hidden = false;
    msg.textContent = data.sender + ' · ' + commands[data.kind] + ' · ' + summary(data.path) + ' · ' + pos.name;
    timer = setTimeout(clearSignal, 9500);
  });
  socket.on('disconnect', () => { finish(); clearSignal(); });
  const hint = $('#consequence');
  let anchor,restoreHint;
  function preview(e) {
    anchor=null;
    const s = getState(), p = s?.status === 'playing' && me();
    hint.hidden = true;
    if (s?.status !== 'playing' || !settings.hints || signals.open || !p) return;
    const target = e.target.closest('[data-action],[data-item],[data-move-to],[data-card],[data-give],[data-supply],.map-room.reachable');
    if (!target || target.disabled) return;
    const {action, item, moveTo,room,give,recipient,supply} = target.dataset, id = moveTo || room;
    const card = p.inventory?.find(c => c.uid === (item || action?.split(':')[1]));
    let text;
    const hand=s.hand.find(c=>c.uid===target.dataset.card);
    if(hand)text=s.pendingHandDiscard?'Сброс без применения · '+hand.name:hand.name+' · Оплата '+hand.cost+' · В руке останется '+Math.max(0,s.hand.length-1-hand.cost)+' до добора · '+hand.text;
    else if(give){
      const ally=s.players.find(h=>h.id===recipient);
      if(ally)text=ally.characterName+' · после передачи '+(ally.inventory.length+1)+'/'+ally.maxSlots+' · '+(ally.inventory.map(c=>c.name).join(', ')||'Сейчас пусто');
    }else if(supply!==undefined){
      const choice=s.supplyChoices[+supply],hero=s.players.find(h=>h.id===s.equipmentTargetId);
      if(choice&&hero)text=choice.name+' → '+hero.characterName+(choice.kind==='key'?' · ключ не занимает место':hero.inventory.length>=hero.maxSlots?' · выберите замену':' · свободно после выбора '+(hero.maxSlots-hero.inventory.length-1))+(s.reward!=='decoy'&&!s.flare&&s.supplyChoices.some(c=>c.noise)?' · ▲ Шум даже при сбросе':'');
    }else if (id && $('#route-list [data-move-to="'+CSS.escape(id)+'"]')) {
      const route = movePath(isMonster()?s.killerPosition:p.position,id,3,isMonster());
      if (!route.length) return;
      const dest = roomById(id);
      text = summary(route) + ' · ' + dest.name + ' · ' + (isMonster()?'1 действие':'Основное действие') +
        (!isMonster() && route.length === 4 && !s.flare ? ' · ⚠ Шум' : '') +
        (!isMonster() && dest.search ? ' · Место поиска' : '') + (dest.radio ? ' · Передатчик' : '');
    } else if (!isMonster() && (action === 'repair' || card?.kind === 'toolbox')) {
      const n = (card ? p.character === 'johnson' ? 3 : 2 : 1) + Number(p.skill?.startsWith('Механик') || false) + Number(s.reward === 'signal');
      const end = Math.min(5,s.radio.progress+n);
      text = 'Ремонт · ' + s.radio.progress + ' → ' + end + '/5' + (card?' · Ящик расходуется':'') +
        (s.flare?'':' · ⚠ Шум') + (end === 5?' · Вызов спасателей':'');
    } else if (!isMonster() && action === 'search') {
      text = 'Открыть карту · Оставить или сбросить' + (p.character === 'anna' || p.silent || s.flare?' · Тихо':' · Возможен шум даже при сбросе');
    } else if (card) {
      const used=card.kind==='sword'?'Убийца доберёт карту':card.persistent?'Останется в рюкзаке':'Расходуется';
      text=[card.name,used,card.action==='free'&&!p.acted?'Основное действие останется':card.action==='main'?'Основное действие будет потрачено':'',itemNoise(card),card.text].filter(Boolean).join(' · ');
    } else if(action){
      const dest=MANOR.passageExits[p.position]?.[0];
      const hint={
        'secret-step':dest&&('Выход · '+roomById(dest).name+(p.character==='sofia'&&p.inventory?.some(c=>c.kind==='lantern')?' · дополнительно':' · основное действие')),
        'clear-fear':'Страх '+p.fear+' → 0 · основное действие',
        'finish-free':'Завершить ход героя. Оставшиеся дополнительные действия пропадут.',
        'end-turn':'Передать ход выжившим после добора и эффектов уровня.',
        'drop-search':'Карта уйдёт в сброс','keep-search':'Взять находку в рюкзак',
        'supply-skip':'Вся предложенная экипировка уйдёт в сброс'
      }[action];
      if(hint)text=[hint,actionNoise(action)].filter(Boolean).join(' · ');
    }
    if(text&&id&&!isMonster()&&s.phase==='survivors'){
      const team=s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped&&(!s.crossroads||h.id===p.id));
      const ready=team.every(h=>h.id===p.id||h.position===id)&&s.keysFound>=s.keysRequired;
      if(ready&&(id==='k1'||id==='z5'&&team.some(h=>h.inventory.some(c=>c.kind==='map'))))text+=' · Возможен побег в начале раунда';
    }
    if (!text) return;
    anchor=target;hint.textContent = text; hint.hidden = false;
    const rect = target.getBoundingClientRect();
    hint.style.left = Math.max(8,Math.min(innerWidth-hint.offsetWidth-8,rect.left))+'px';
    hint.style.top = (rect.top > hint.offsetHeight+12 ? rect.top-hint.offsetHeight-6 : Math.min(innerHeight-hint.offsetHeight-6,rect.bottom+6))+'px';
  }
  for (const type of ['pointerover','focusin']) game.addEventListener(type,preview);
  for (const type of ['pointerout','focusout','click']) game.addEventListener(type,e=>{
    if(e.type!=='click'&&e.relatedTarget instanceof Node&&anchor?.contains(e.relatedTarget))return;
    anchor=null;hint.hidden=true;
  });
  window.addEventListener('scroll',()=>{
    hint.hidden=true;
    clearTimeout(restoreHint);
    if(anchor)restoreHint=setTimeout(()=>{
      if(anchor?.isConnected && anchor.matches(':hover,:focus-visible')){
        const rect=anchor.getBoundingClientRect();
        if(rect.bottom>0&&rect.top<innerHeight)preview({target:anchor});
      }
    },110);
  },true);
  function spark(id, kind, glyph) {
    const room = roomById(id);
    if (!room || still()) return;
    const el = document.createElement('span');
    el.className = 'manor-flash '+kind; el.textContent = glyph;
    el.style.cssText = 'left:'+room.x*100+'%;top:'+room.y*100+'%';
    board.append(el); setTimeout(()=>el.remove(),1450);
  }
  function decks(s) {
    const dock = $('#deck-dock');
    dock.replaceChildren();
    if (isMonster()) { dock.hidden = true; return; }
    dock.hidden = false;
    for (const [kind,label,count] of [['search','Поиск',s.searchCardsLeft],['supply','Экипировка',s.equipmentCardsLeft]]) {
      const pile = document.createElement('span');
      pile.className = 'pile '+kind;
      pile.dataset.empty = String(!count);
      pile.textContent = label+' · '+count;
      dock.append(pile);
    }
    const bag = me()?.inventory || [];
    if (['ammo','revolver'].every(kind=>bag.some(i=>i.kind===kind))) {
      const pair = document.createElement('strong'); pair.textContent='Револьвер + патроны · +4'; dock.append(pair);
      for (const c of bag.filter(i=>['ammo','revolver'].includes(i.kind)))
        $('#inventory [data-pointer-item="'+CSS.escape(c.uid)+'"]')?.classList.add('paired');
    }
  }
  // Drawn cards originate at the matching stack. Removed choices go to the recipient or discard.
  let previous = [];
  game.addEventListener('click', () => {
    for (const card of previous) if (card.node.isConnected) card.rect=card.node.getBoundingClientRect();
  },true);
  function deal(s,old) {
    const cards = [...document.querySelectorAll('#actions .item-card')];
    if (!still() && old?.code === s.code && old.status === 'playing') {
      const pile = $(s.pendingSearch ? '.pile.search' : '.pile.supply')?.getBoundingClientRect();
      if (pile) for (const c of cards.filter(c=>c.classList.contains('just-drawn'))) {
        const rect=c.getBoundingClientRect();
        c.style.setProperty('--deal-x',Math.max(-180,Math.min(180,pile.x-rect.x))+'px');
        c.style.setProperty('--deal-y',Math.max(-185,Math.min(185,pile.y-rect.y))+'px');
      }
      for (const {uid,rect,name} of previous) {
        if (cards.some(c=>c.dataset.pointerItem===uid) || !rect.width || rect.bottom < 0 || rect.top > innerHeight) continue;
        const owner = s.players.find(p=>p.inventory?.some(c=>c.uid===uid));
        const icon = document.createElement('span');
        icon.className='fleeting-card'; icon.textContent=name;
        icon.style.top=rect.top+'px'; icon.style.left=rect.left+'px';
        document.body.append(icon);
        const dest = (owner ? $('[data-team-hero="'+CSS.escape(owner.id)+'"]') : $('#deck-dock'))?.getBoundingClientRect();
        const x = dest?.width ? dest.left-rect.left : 90;
        const y = dest?.width ? dest.top-rect.top : -95;
        icon.animate([{}, {transform:'translate('+x+'px,'+y+'px) rotate('+(owner?0:34)+'deg) scale(.25)',opacity:0}],{duration:480,easing:'ease-in',fill:'forwards'}).finished.then(()=>icon.remove());
      }
    }
    previous = cards.map(c=>({node:c,uid:c.dataset.pointerItem,rect:c.getBoundingClientRect(),name:c.querySelector('strong').textContent}));
  }
  let focus;
  return function update(old,s) {
    anchor=null;hint.hidden=true;
    const playing=s.status==='playing';
    signals.hidden=!playing || isMonster() || s.crossroads || !!s.spectator;
    if (signals.hidden || old?.code !== s.code) { finish(); clearSignal(); }
    game.dataset.hunter=s.killerCharacter || '';
    sound.setHunter(s.killerCharacter, s.phase==='monster');
    if (!playing) { previous=[]; focus=null; return; }
    roomAccess(); decks(s); deal(s,old);
    const active=turnToken();
    if (!still() && settings.follow && focus!==active && active && !signals.open && old?.status==='playing') {
      const token=board.querySelector('.map-room [data-turn]');
      if (token && !token.classList.contains('in-transit') && view.scrollWidth>view.clientWidth) {
        const rect=token.getBoundingClientRect(), frame=view.getBoundingClientRect();
        view.scrollBy({left:rect.x-frame.x-view.clientWidth/2,top:rect.y-frame.y-view.clientHeight/2,behavior:still()?'instant':'smooth'});
      }
    }
    focus=active;
    if (old?.status!=='playing' || still()) return;
    if (s.radio.progress > old.radio.progress && old.radio.progress!==null) spark('s1','repair','⚙');
    if (s.radio.complete && !old.radio.complete) spark('s1','beam','◉');
    if (s.killerPosition && old.killerHidden && !s.killerHidden) spark(s.killerPosition,'manifest','✧');
    const events=s.log.filter(e=>!old.log.some(prev=>prev.id===e.id));
    if (!isMonster() && events.some(e=>e.sound==='key')) {
      const recipient = old.phase === 'equipment' ? old.equipmentTargetId : old.actingHeroId || old.youId;
      spark(s.players.find(p=>p.id===recipient)?.position,'key','');
    }
    const actor=events.find(e=>e.actorId);
    if (actor && ['search','repair','exchange'].includes(actor.sound)) {
      const piece = board.querySelector('.map-room [data-piece="'+CSS.escape(actor.actorId)+'"]');
      piece?.classList.add('working');
      setTimeout(()=>piece?.classList.remove('working'),900);
    }
    for (const p of s.players) if (p.hp < old.players.find(o=>o.id===p.id)?.hp) spark(p.position,'blood','−'+(old.players.find(o=>o.id===p.id).hp-p.hp));
  };
};
