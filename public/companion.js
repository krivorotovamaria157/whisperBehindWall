// Silhouette, weapon and eye line remain distinguishable at the smallest token size.
window.hunterFigure = function(id) {
  const designs = {
    ghost: `<path fill="#123046" stroke="#9befff" stroke-width="2" d="M5 53Q11 39 5 28L14 30Q11 5 32 1Q50 4 51 24L60 16Q61 30 55 38L62 48 48 45 53 60 39 53 31 63 22 49 12 58 16 42Z"/>
      <g class="shroud" fill="#bceff5"><path d="M9 33Q17 5 31 3Q52 8 52 35L41 49 42 39 31 55 26 39 13 46 22 32Z"/>
      <path d="M18 29Q23 11 32 9Q45 13 46 29L33 43Z" fill="#061a2b"/>
      <path fill="#eaffff" d="M21 21L30 24 28 28 23 26ZM42 21L34 24 35 28 41 25ZM29 35Q32 24 35 35L32 39Z"/></g>
      <path d="M5 13Q1 23 12 31M58 6Q49 12 56 24" fill="none" stroke="#95eefa" stroke-width="3"/> `,
    butcher: `<path d="M5 57L3 36Q10 25 21 24L25 12 42 13 44 24Q59 27 61 39L58 57Z" fill="#58241c" stroke="#ffb57d" stroke-width="2"/>
      <path fill="#e1ba86" d="M16 24L21 23 25 35H42L47 24 51 28 47 59H17Z"/>
      <path fill="#8d2416" d="M29 36H42L39 49 35 41 32 55Z"/>
      <path fill="#dca373" stroke="#210f0e" stroke-width="3" d="M21 14Q23 0 34 3Q51 2 47 21L41 31 26 30Z"/>
      <path d="M23 13L34 16 46 12 44 22 40 31 27 30 23 20Z" fill="#261818"/>
      <path d="M26 17L31 19M41 17L36 19M29 25H39" stroke="#ffb781" stroke-width="3"/>
      <g class="weapon"><path d="M9 5L18 6 16 32 10 54 5 52 10 30 0 26 1 4Z" fill="#e8e4d7" stroke="#241410" stroke-width="2"/><path d="M1 4L6 4 4 27 0 26Z" fill="#b92b19"/><circle cx="13" cy="10" r="2" fill="#261716"/></g>`,
    maniac: `<path fill="#251b1b" stroke="#ff9940" stroke-width="2" d="M4 54L8 30 16 28 10 16 16 17 14 6 23 9 29 1 35 7 44 3 48 16 44 28 56 31 60 54Z"/>
      <path fill="#da6722" d="M11 35L18 30 31 50 42 30 55 37 50 58 12 58Z"/>
      <path d="M18 14L30 8 43 14 40 31 31 38 20 30Z" fill="#e7d6a5" stroke="#231411" stroke-width="2"/>
      <path d="M20 17L29 21 26 24 21 23ZM41 17L32 21 35 24 40 23ZM25 28H37L31 35Z" fill="#2c1712"/>
      <g class="weapon"><path d="M23 48L56 16Q64 15 62 25L33 56Z" fill="#bcb8ae" stroke="#211510" stroke-width="4"/><path class="teeth" d="M23 48L56 16Q64 15 62 25L33 56" fill="none" stroke="#fff4cc" stroke-width="3" stroke-dasharray="4 3"/>
      <path d="M10 50V38H21L28 44M22 40L38 55" stroke="#171515" stroke-width="5" fill="none"/><rect x="7" y="46" width="24" height="13" rx="3" fill="#fb8623" stroke="#32150c" stroke-width="3"/></g>`
  };
  return '<svg class="miniature predator '+id+'" aria-hidden="true" viewBox="0 0 64 64">'+designs[id]+'</svg>';
};
window.installManor = function({getState,roomById,sound,isMonster,me}) {
  const $ = sel=>document.querySelector(sel), board=$('#manor-map');
  const layer=document.createElement('div');
  layer.className='weather'; layer.setAttribute('aria-hidden','true');
  layer.innerHTML='<i class="hearth"></i><i class="curtain"></i><i class="rain"></i><i class="storm"></i><i class="lamp"></i><i class="pendulum"></i><i class="transmitter"></i>';
  board.append(layer);
  const reduce=()=>document.body.matches('.economy,.still-manor') || matchMedia('(prefers-reduced-motion:reduce)').matches;
  const art={
    gunshot:'<path fill="#eee2be" d="M3 19H48V27H29L21 42H10L14 27H3Z"/><circle fill="#594f48" cx="21" cy="24" r="6"/><path class="flash" fill="#ffdb78" d="M48 22L57 11 55 20 69 22 55 25 58 35Z"/><rect class="shell" x="25" y="13" width="9" height="4" fill="#ffd974"/>',
    steel:'<path fill="#f3eadc" d="M12 40L52 3 48 17 17 45Z"/><path stroke="#dfae54" stroke-width="5" d="M7 32L24 48M3 53L16 40"/><path stroke="#fffddb" fill="none" d="M5 8Q56-3 58 39"/>',
    trap:'<path class="jaw" fill="#c6bea8" d="M3 10L10 19 15 10 20 19 25 10 30 19 35 10 40 19 45 10 50 19 58 10 55 26H5Z"/><path fill="#baafa0" d="M3 50L10 40 15 50 20 40 25 50 30 40 35 50 40 40 45 50 50 40 58 50 55 33H5Z"/>',
    search:'<rect x="7" y="26" width="47" height="25" rx="3" fill="#885437"/><rect class="lid" x="7" y="16" width="47" height="13" fill="#c58949"/><rect class="find" x="22" y="19" width="16" height="24" fill="#fae6ab"/><path d="M11 34H50" stroke="#352014" stroke-width="5"/>',
    heal:'<path fill="#b5f7c7" d="M24 7H36V24H53V36H36V53H24V36H7V24H24Z"/>'
  };
  function fx(kind,id,delay=0) {
    const room=roomById(id);
    if (!room || reduce()) return;
    const node=document.createElement('div');
    node.className='prop '+kind;
    node.style.cssText='left:'+room.x*100+'%;top:'+room.y*100+'%;--wait:'+delay+'ms';
    node.innerHTML='<svg viewBox="0 0 64 60">'+art[kind]+'</svg>';
    board.append(node); setTimeout(()=>node.remove(),delay+1350);
  }
  let pulse;
  return function update(old,s) {
    clearInterval(pulse);
    const hero=s.status==='playing' && !isMonster() && me();
    const fear=hero?.fear || 0;
    $('#game').dataset.stress=hero && hero.hp>0 && $('#stress-pref').checked && !reduce() ?
      String(Math.min(3,fear+Number(hero.hp===1))) : '0';
    if ($('#game').dataset.stress!=='0') pulse=setInterval(()=>{
      if (!document.hidden && $('#stress-pref').checked && !$('#game').classList.contains('hidden') && !reduce())
        sound.play(hero.hp===1?'heartbeat':fear>=2?'breath':'heartbeat');
    },hero.hp===1?4600:fear>=2?5400:7800);
    if (s.status!=='playing') return;
    const radio=$('.transmitter');
    radio.hidden=s.radio.progress===null;
    radio.textContent='⚙'.repeat(Math.min(5,s.radio.progress)) || 'ϟ';
    radio.classList.toggle('on',s.radio.complete);
    if (old?.status!=='playing') return;
    for (const e of s.log.filter(e=>!old.log.some(prev=>prev.id===e.id))) {
      const actor=s.players.find(p=>p.id===e.actorId);
      if (e.sound==='search') fx('search',actor?.position);
      if (e.sound==='combat' && s.lastCombat) {
        const c=s.lastCombat, pos=s.players.find(p=>p.characterName===c.target)?.position || s.killerPosition;
        if (c.trapBonus) fx('trap',pos,150);
        if (c.used.includes('Револьвер')) fx('gunshot',pos,490);
        else if (c.used.some(name=>/меч|топор/i.test(name))) fx('steel',pos,490);
      }
    }
    for (const p of s.players) if (p.hp>old.players.find(q=>q.id===p.id)?.hp) fx('heal',p.position);
  };
};
window.installCompanion = function({socket,emit,getState,me,isMonster,roomById,esc,toast,doAction,movePath,turnHint,canAct,sound}) {
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const catalog=window.WHISPER_CONTENT;
  const dialog=$('#companion'), body=$('#companion-body');
  function open(title,html) {
    $('#companion-heading').textContent=title;
    body.innerHTML=html;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
  }
  $('#companion-close').onclick=()=>dialog.close();
  const options=['stress','observe','confirm-move','confirm-items','confirm-decisions'];
  for (const id of options) {
    const input=$('#'+id+'-pref');
    input.checked=(localStorage.getItem('pref-'+id) ?? String(input.defaultChecked))==='true';
    input.onchange=()=>{
      localStorage.setItem('pref-'+id,input.checked);
      if (id==='stress' && !input.checked) $('#game').dataset.stress='0';
      if (id==='observe' && !input.checked) $('#ally-watch').hidden=true;
    };
  }
  const watch=/^#watch=([A-Z0-9]{4})\.([a-f0-9]{48})$/.exec(location.hash);
  async function connectWatch() {
    $('#landing').classList.add('hidden');
    $('#auditorium').hidden=false;
    const r=await emit('watch-game',{code:watch[1],key:watch[2]});
    if (!r?.ok) $('#audience-body').textContent=r?.error || 'Нет связи';
  }
  const phaseNames={survivors:'Выжившие',monster:'Убийца',equipment:'Раздача', 'equipment-target':'Экипировка',skills:'Навыки',plans:'План',escape:'Отступление',ended:'Финал'};
  let lastFrame57, directing57=false, cut57;
  function showFrame57(s,previous){
    clearTimeout(cut57);
    const body=$('#audience-body'), map=body.querySelector('.watch-map');
    const toggle=document.createElement('button'), skip=document.createElement('button');
    toggle.id='watch-director57';skip.id='watch-skip57';
    skip.hidden=true;skip.textContent='Пропустить';
    const reset=()=>{
      clearTimeout(cut57);map.style.transform='';skip.hidden=true;
      map.querySelectorAll('.featured57').forEach(n=>n.classList.remove('featured57'));
    };
    skip.onclick=reset;
    function direct(old){
      reset();
      toggle.setAttribute('aria-pressed',String(directing57));
      toggle.textContent=directing57?'Режиссёр включён':'Включить режиссёра';
      if(!directing57||s.paused||s.status!=='playing')return;
      const visible=s.actors.filter(a=>a.position&&!a.escaped);
      const actor=visible.find(a=>{
        const prior=old?.actors.find(b=>b.role===a.role&&b.character===a.character);
        return prior&&(prior.position!==a.position||prior.hp!==a.hp);
      })||(!old||old.phase!==s.phase?visible.find(a=>a.role===(s.phase==='monster'?'monster':'survivor')):null);
      if(!actor)return;
      const pin=map.children[visible.indexOf(actor)];
      pin.classList.add('featured57');
      map.style.transformOrigin=pin.style.left+' '+pin.style.top;
      map.style.transform='scale(1.42)';
      skip.hidden=false;
      cut57=setTimeout(reset,3100);
    }
    const frame=document.createElement('div');frame.style.overflow='hidden';
    map.before(toggle,skip,frame);frame.append(map);
    toggle.onclick=()=>{directing57=!directing57;direct()};
    direct(previous);
  }
  socket.on('watch-frame',s=>{
    if (!watch) return;
    const visible=s.actors.filter(a=>a.position && !a.escaped);
    $('#audience-body').innerHTML='<p>Раунд '+s.round+' · '+(s.paused?'Пауза':phaseNames[s.phase] || 'Игра')+
      ' · '+(s.side==='team'?'Вид выживших':'Общая информация')+'</p><div class="watch-map">'+visible.map(a=>{
        const pos=roomById(a.position), group=visible.filter(q=>q.position===a.position);
        return '<span class="'+a.role+'" title="'+esc(a.name)+'" style="left:'+(pos.x*100+(group.indexOf(a)-(group.length-1)/2)*5)+'%;top:'+pos.y*100+'%">'+
          (a.role==='monster'?window.hunterFigure(a.character):esc(a.name[0]))+'</span>';
      }).join('')+'</div><p>'+visible.map(a=>esc(a.name)+' · '+roomById(a.position).code).join(' / ')+'</p>'+
      (s.report?'<button id="audience-film">Смотреть повтор</button>':'')+
      '<ol>'+s.log.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>';
    showFrame57(s,lastFrame57);lastFrame57=s;
    if (s.report) $('#audience-film').onclick=()=>window.showMatchReport(s);
  });
  socket.on('watch-closed',()=>{ $('#audience-body').textContent='Хозяин закрыл просмотр.'; });
  $('#change-audience').onclick=async()=>{
    const r=await emit('allow-watch',{side:$('#audience-side').value});
    if (!r.ok) toast(r.error);
  };
  $('#copy-audience').onclick=async()=>{
    try { await navigator.clipboard.writeText($('#watch-link').value); toast('Ссылка зрителя скопирована'); }
    catch { $('#watch-link').select(); }
  };
  $('#rematch').onclick=async()=>{
    const choice=$('#again-mode')?.value;
    const r=choice?.startsWith('agree:')?await new Promise(resolve=>socket.timeout(31000).emit('rematch',{mode:'agree',id:choice.slice(6)},(e,r)=>resolve(e?{error:'Время согласования истекло'}:r))):await emit('rematch',{mode:choice});
    if (!r.ok) toast(r.error);
  };
  socket.on('rotate39',(name,answer)=>answer(window.confirm('В следующей партии убийцей станет '+name+'. Согласны на обмен ролями?')));
  socket.on('role-trade',(name,answer)=>{
    if (typeof answer==='function') answer(window.confirm(name+' предлагает поменяться ролями. Играть за убийцу?'));
  });
  $('#pass-hunter').onclick=async()=>{
    const r=await new Promise(resolve=>socket.timeout(34000).emit('pass-hunter',{id:$('#new-hunter').value},(err,res)=>resolve(err?{error:'Время ожидания истекло'}:res)));
    if (!r.ok) toast(r.error);
  };
  function latency() {
    if (!socket.connected || watch || document.hidden) return;
    const at=performance.now();
    socket.timeout(3500).emit('latency',{},e=>{
      const ms=Math.round(performance.now()-at);
      $('#ping').textContent=e?'Нет ответа':(ms<170?'Хорошая связь':ms<400?'Средняя задержка':'Высокая задержка')+' · '+ms+' мс';
    });
  }
  setInterval(latency,15000);
  $('#compare').onclick=()=>{
    const s=getState();
    open('Сравнение персонажей',Object.entries({...catalog.survivors,...catalog.killers}).map(([id,c])=>
      '<article class="compare-row"><img src="/assets/official/'+c.portrait+'.webp" alt=""><div><strong>'+esc(c.name)+
      (s.teamCharacters.includes(id) || id===s.killerCharacter?' ✓':'')+'</strong><p>'+esc(c.ability || 'Сила '+c.strength)+' · '+esc(c.text)+'</p></div></article>').join(''));
  };
  const saveKey=code=>'whisper-save-'+code;
  socket.on('checkpoint',({code,data})=>{
    try { localStorage.setItem(saveKey(code),data); }
    catch { toast('Недостаточно места для резервной копии в браузере.'); }
  });
  const historyKey='whisper-archive-v1';
  function archive() {
    try {return JSON.parse(localStorage.getItem(historyKey)||'[]');} catch {return [];}
  }
  function remember(s) {
    if (!s.report || !s.matchId || archive().some(g=>g.matchId===s.matchId)) return;
    const {report,matchId,round,winner,killerCharacter,crossroads,endReason,status}=s;
    if(s.lab)return;
    window.ledger.collect(s);
    const record={profile:s.controllerName,mine:isMonster()?['killer']:s.controlledIds,report,matchId,round,winner,killerCharacter,crossroads,endReason,status,at:Date.now()};
    window.profile37?.([record,...archive()]);
    const games=[record,...archive()].slice(0,30);
    while (games.length) {
      try { localStorage.setItem(historyKey,JSON.stringify(games)); return; }
      catch { games.pop(); }
    }
    toast('История заполнена. Повтор доступен на экране итогов.');
  }
  function analytics() {
    const games=archive();
    const matches=games.filter(g=>!/покинул партию|присуждена противоположной/i.test(g.endReason));
    const rate=(list,side)=>list.length?Math.round(list.filter(g=>g.winner===side).length/list.length*100)+'%':'—';
    const events=matches.flatMap(g=>g.report.events);
    const deaths=matches.flatMap(g=>{
      const seen=new Set(), rounds=[];
      for (const e of g.report.events) for (const p of e.snapshot?.team || []) {
        if (p.hp===0 && !seen.has(p.id)) {seen.add(p.id);rounds.push(e.round);}
      }
      return rounds;
    });
    const count=re=>matches.filter(g=>re.test(g.endReason)).length;
    const items=new Map();
    for (const e of events) for (const name of e.discarded || []) {
      items.set(name,(items.get(name)||0)+1);
    }
    const freq=[...items].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,n])=>esc(name)+' × '+n).join(', ');
    open('История и баланс','<p>До 30 последних партий в этом браузере. Прерванные игры доступны для просмотра и исключены из расчётов.</p>'+
      '<div class="numbers"><b>'+matches.length+'<small>Завершено</small></b><b>'+rate(matches,'survivors')+'<small>Выжившие</small></b><b>'+
      (matches.length?(matches.reduce((n,g)=>n+g.round,0)/matches.length).toFixed(1):'—')+'<small>Раундов в среднем</small></b></div>'+
      Object.entries(catalog.killers).map(([id,c])=>{
        const list=matches.filter(g=>g.killerCharacter===id);
        return '<p>'+c.name+' · победы '+rate(list,'monster')+' · игр '+list.length+'</p>';
      }).join('')+'<p>Главный вход · '+count(/главный вход/i)+' / Тайный выход · '+count(/потайному выходу/i)+' / Спасатели · '+count(/служба спасения/i)+
      ' / Общая победа · '+matches.filter(g=>g.winner==='shared').length+'</p><p>План здания при поиске · '+events.filter(e=>e.found==='map').length+
      ' / при раздаче · '+events.filter(e=>e.offeredMap).length+'<br>Частые сбросы · '+(freq||'—')+'<br>Смертельные ранения по раундам · '+(deaths.join(', ')||'—')+'</p>'+
      games.map((g,i)=>'<button class="past" data-past="'+i+'">'+new Date(g.at).toLocaleDateString('ru-RU')+' · '+esc(catalog.killers[g.killerCharacter].name)+' · '+g.round+' раундов<br>'+esc(g.endReason)+' ↗</button>').join(''));
    for (const b of $$('[data-past]')) b.onclick=()=>{dialog.close();window.showMatchReport(games[b.dataset.past]);};
  }
  $('#archive').onclick=analytics; $('#end-archive').onclick=analytics;
  function checks(title,rows) {
    return '<h3>'+title+'</h3>'+rows.map(([ok,text])=>'<p class="'+(ok?'pass':'missing')+'">'+(ok?'✓ ':'✕ ')+esc(text)+'</p>').join('');
  }
  function guide(clicked) {
    const s=getState(), hero=me(), active=canAct(), room=roomById(hero.position);
    const why=clicked?.dataset?.action;
    const block=why?'<p class="missing">'+esc(clicked.innerText.split('\n').slice(0,2).join(' · '))+'</p>':'';
    if (isMonster()) return open('Проверка действий',block+ '<p>'+esc(turnHint())+'</p>'+checks('Охота',[
      [s.phase==='monster','Фаза убийцы'],[!s.pendingAttack,'Нет незавершённого столкновения'],[!s.pendingHandDiscard,'Лимит карт соблюдён'],
      [s.killerActions>0,'Осталось действий · '+s.killerActions]])+
      s.hand.map(c=>checks(esc(c.name),[[s.hand.length-1>=c.cost,'Стоимость · '+c.cost+' других карт'],[!s.powerPlayed || c.type!=='power','Усиление доступно']])).join(''));
    const team=s.players.filter(p=>p.role==='survivor' && p.hp && !p.escaped);
    const party=s.crossroads?[hero]:team;
    const here=s.killerPosition!==hero.position;
    const ready=active && s.phase==='survivors' && !s.pendingSearch && !s.paused;
    open('Проверка действий · '+hero.characterName,block+'<p>'+esc(turnHint())+'</p>'+
      checks('Ход героя',[[s.phase==='survivors','Фаза выживших'],[!hero.acted,'Основное действие ещё не потрачено'],
        [!s.actingHeroId || s.actingHeroId===hero.id,'Другой герой не выполняет действие'],[!s.paused,'Все участники на связи']])+
      checks('Поиск',[[ready,'Есть основное действие'],[!!room?.search,'Место поиска — К2, С4 или З4'],[here,'В комнате нет видимого убийцы'],[s.searchCardsLeft>0,'Осталось карт поиска · '+s.searchCardsLeft]])+
      '<p>В следующем раунде можно снова искать в этой комнате.</p>'+
      checks('Передатчик',[[ready,'Есть основное действие'],[!!room?.radio,'Вы в Гостиной (С1)'],[here,'Комната свободна от видимого убийцы'],[!s.radio.repairedThisRound,'В этом раунде ещё не чинили'],[!s.radio.complete,'Ремонт ещё нужен']])+
      checks('Другие действия',[[hero.fear>0,'Есть страх, который можно снять'],
        [MANOR.neighbors[hero.position]?.some(id=>s.barricades.includes([id,hero.position].sort().join('|'))),'Рядом есть баррикада'],
        [!!MANOR.passageExits[hero.position] && (hero.character==='sofia' || hero.inventory.some(c=>c.kind==='lantern')),'Тайный проход и фонарь или способность Софии']])+
      checks('Побег в начале раунда',[[s.keysFound>=s.keysRequired,'Ключи · '+s.keysFound+' / '+s.keysRequired],[party.every(p=>p.position==='k1'),'Главный выход · '+(s.crossroads?'герой':'команда')+' в Холле (К1)']])+
      checks('Второй путь с теми же ключами',[[party.every(p=>p.position==='z5'),'Сад (З5)'],[party.some(p=>p.inventory.some(c=>c.kind==='map')),'План здания в рюкзаке']])+
      '<p>По готовности дождитесь проверки в начале раунда.</p>');
  }
  $('#rule-check').onclick=guide;
  // Disabled native buttons retain keyboard semantics. Offer a separate explanation by pointer.
  $('#actions').addEventListener('pointerdown',e=>{
    if (e.target.closest('.action-btn:disabled') && !dialog.open) guide(e.target.closest('.action-btn'));
  },true);
  function confirmAction(type,data) {
    const s=getState(), p=me();
    if (!s || s.status!=='playing' || s.paused) return false;
    const losing=window.risk43?.(s,p,type,data)||window.loss29?.(s,p,type,data)||window.warning35?.(s,p,type,data);
    if(losing&&document.querySelector('#guard29')?.checked)
      return window.confirm(losing+' Продолжить?');
    const moving=['move','secret-step','escape'].includes(type);
    const item=['use-item','exchange','play-card','resolve-attack','resolve-amulet'].includes(type);
    const decision=['choose-supply','resolve-search','end-turn','finish-free','choose-hand-discard','plan','skill'].includes(type);
    if (!(moving && $('#confirm-move-pref').checked || item && $('#confirm-items-pref').checked || decision && $('#confirm-decisions-pref').checked)) return true;
    const labels={move:'Перемещение',escape:'Отступление','secret-step':'Тайный проход','use-item':'Использовать предмет',exchange:'Передать предмет',
      'play-card':'Разыграть карту','resolve-attack':'Бросить кубики защиты','resolve-amulet':data.use?'Применить амулет':'Принять ранение',
      'choose-supply':data.choice<0?'Сбросить карты':'Взять экипировку','resolve-search':data.keep?'Оставить находку':'Сбросить находку',
      'end-turn':'Завершить ход убийцы','finish-free':'Завершить ход героя','choose-hand-discard':'Сбросить карту',plan:'Выбрать план',skill:'Выбрать навык'};
    const lines=[labels[type]];
    if (moving && data.roomId) {
      const start=isMonster()?s.killerPosition:p.position;
      const path=type==='move'?data.route||movePath(start,data.roomId,3,isMonster()):[start,data.roomId];
      lines.push(path.map(id=>roomById(id).code).join(' → '));
      if (!isMonster() && path.length===4 && !s.flare) lines.push('⚠ Будет шум');
      if (type==='move') lines.push(isMonster()?'Стоимость · 1 действие':'Будет потрачено основное действие');
    }
    const card=p.inventory?.find(c=>c.uid===(data.itemId || data.defenseItemId)) || s.hand?.find(c=>c.uid===data.cardId) || s.supplyChoices?.[data.choice] || s.pendingSearch;
    if (card) lines.push(card.name,card.text);
    if(type==='use-item'&&card){
      lines.push('Карта уйдёт в сброс.');
      if(card.kind==='axe')lines.push('Проход откроется.');
      lines.push(card.action==='free'?'Дополнительное действие. Основное '+(p.acted?'уже выполнено.':'останется доступно.'):'Основное действие.');
    }
    if (data.paymentIds?.length) lines.push('Оплата · '+s.hand.filter(c=>data.paymentIds.includes(c.uid)).map(c=>c.name).join(', '));
    if (item && data.roomId) lines.push('Цель · '+roomById(data.roomId).name);
    if (data.targetId) lines.push(s.players.find(q=>q.id===data.targetId)?.characterName);
    if (data.drop!==undefined) lines.push('Сброс · '+p.inventory?.[data.drop]?.name);
    return window.confirm(lines.filter(Boolean).join('\n')+'\n\nПодтвердить действие?');
  }
  function bag() {
    const inv=$('#inventory'), p=me();
    if (!p?.inventory || isMonster() || !inv.querySelector('.inventory-title')) return;
    const slots=document.createElement('div');
    slots.className='pockets';
    const orderKey='bag-'+getState().matchId+'-'+p.id;
    let order=JSON.parse(localStorage.getItem(orderKey)||'[]');
    order=Array.from({length:p.maxSlots},(_,i)=>p.inventory.some(c=>c.uid===order[i])?order[i]:null);
    for(const c of p.inventory)if(!order.includes(c.uid))order[order.indexOf(null)]=c.uid;
    let selected=-1;
    const arrange=document.createElement('button');arrange.className='arrange19';arrange.type='button';
    arrange.textContent='Переложить';arrange.setAttribute('aria-pressed','false');
    arrange.onclick=()=>{
      selected=-1;
      const active=arrange.getAttribute('aria-pressed')!=='true';
      arrange.setAttribute('aria-pressed',active);arrange.textContent=active?'Выберите предмет':'Переложить';sort();
    };
    function swap(a,b){
      if(a<0||b<0||b>=order.length)return;
      [order[a],order[b]]=[order[b],order[a]];
      localStorage.setItem(orderKey,JSON.stringify(order));selected=-1;
      arrange.textContent='Переложить';arrange.setAttribute('aria-pressed','false');sort();
    }
    const ammo=p.inventory.some(c=>c.kind==='ammo');
    function sort() {
      slots.replaceChildren();
      for (let i=0;i<p.maxSlots;i++) {
        const c=p.inventory.find(o=>o.uid===order[i]), slot=document.createElement('button');
        slot.dataset.slot=i; slot.type='button';
        slot.textContent=c?c.name:'＋'; slot.title=c?c.text:'Свободное место';
        if (c) {
          const face=inv.querySelector('[data-pointer-item="'+CSS.escape(c.uid)+'"]');
          if (face) {
            face.parentElement.style.order=i;
            face.draggable=true;
            const pic=face.querySelector('.item-art').cloneNode(true);
            slot.prepend(pic);slot.draggable=true;slot.dataset.drag=c.uid;
            slot.onclick=()=>face.querySelector('.inspect-item').click();
          }
          if (c.persistent || c.action==='passive') slot.classList.add('permanent');
          if (c.kind==='revolver' && ammo) slot.append(' · заряжен');
        }
        if(c){
          slot.classList.toggle('useful19',!!inv.querySelector('[data-item="'+CSS.escape(c.uid)+'"]:enabled'));
          if(['ammo','revolver'].includes(c.kind)&&ammo&&p.inventory.some(v=>v.kind==='revolver'))slot.classList.add('kit19');
        }
        if(arrange.getAttribute('aria-pressed')==='true'){
          slot.disabled=!c&&selected<0;
          slot.setAttribute('aria-pressed',String(selected===i));
          slot.onclick=()=>{
            if(selected<0){selected=i;arrange.textContent='Куда переложить?';sort()}
            else swap(selected,i);
          };
        }
        slots.append(slot);
      }
    }
    sort(); inv.querySelector('.inventory-title').after(slots);if(p.inventory.length)inv.querySelector('.inventory-title').append(arrange);
    const targets=p.inventory.length && [...new Set([...inv.querySelectorAll('[data-give]:enabled')].map(b=>b.dataset.recipient))];
    if (targets?.length) {
      const strip=document.createElement('div');strip.className='handover';
      strip.textContent='Передать · выберите героя или перетащите предмет';
      const review=document.createElement('div');review.className='pouch';review.hidden=true;
      function inspect(id,choose){
        const ally=getState().players.find(q=>q.id===id);
        if(!ally)return;
        review.hidden=false;
        review.innerHTML='<strong>'+esc(ally.characterName)+' · свободно '+(ally.maxSlots-ally.inventory.length)+'/'+ally.maxSlots+'</strong><p>'+esc(ally.inventory.map(c=>c.name).join(' · ')||'Рюкзак пуст')+'</p>';
        if(!choose)return;
        const buttons=[...inv.querySelectorAll('[data-give]:enabled')].filter(el=>el.dataset.recipient===id);
        const label=document.createElement('small');label.textContent='Выберите предмет для передачи';review.append(label);
        for(const c of p.inventory){
          const give=buttons.find(b=>b.dataset.give===c.uid);
          if(!give)continue;
          const offer=document.createElement('button');offer.type='button';
          offer.textContent='Передать · '+c.name;
          offer.dataset.pointerItem=c.uid;offer.dataset.recipient=id;
          offer.onclick=e=>{e.stopPropagation();if(give.isConnected&&!give.disabled)give.click();};
          review.append(offer);
        }
        const close=document.createElement('button');close.textContent='Закрыть';close.onclick=()=>review.hidden=true;review.append(close);
      }
      for (const id of targets) {
        const b=document.createElement('button'); b.dataset.receiver=id;
        const who=getState().players.find(q=>q.id===id);
        b.textContent=who.characterName+' · '+who.inventory.length+'/'+who.maxSlots;
        b.onfocus=b.onmouseenter=b.ondragenter=()=>inspect(id,false);
        b.onclick=()=>inspect(id,true);
        strip.append(b);
      }
      slots.after(strip,review);
    }
    inv.ondragstart=e=>{
      const src=e.target.closest('[data-drag],[data-pointer-item]');
      if (!src) return;
      e.dataTransfer.setData('application/x-manor-item',src.dataset.drag || src.dataset.pointerItem);
      e.dataTransfer.effectAllowed='move';
    };
    inv.ondragover=e=>{if(e.target.closest('[data-slot],[data-receiver]'))e.preventDefault();};
    inv.ondrop=e=>{
      e.preventDefault();
      const dest=e.target.closest('[data-slot],[data-receiver]'), uid=e.dataTransfer.getData('application/x-manor-item');
      if (!dest || !order.includes(uid) || me()?.id!==p.id) return;
      if (dest.dataset.receiver) {
        const give=inv.querySelector('[data-give="'+CSS.escape(uid)+'"][data-recipient="'+CSS.escape(dest.dataset.receiver)+'"]:enabled');
        if (give) give.click(); return;
      }
      swap(order.indexOf(uid),Number(dest.dataset.slot));
    };
  }
  let watchTimer;
  socket.on('game-pointer',d=>{
    const s=getState(), panel=$('#ally-watch');
    const ally=s?.lobbyPlayers.find(u=>u.id===d.playerId);
    if (!$('#observe-pref').checked || s?.status!=='playing' || isMonster() || s.crossroads || ally?.role!=='survivor') return;
    if (d.kind==='hide') { panel.hidden=true;return; }
    const uid=d.kind==='item'?d.id:d.kind==='action'&&/^(defense|special-item):/.test(d.id)?d.id.split(':')[1]:null;
    const card=uid&&[...s.players.flatMap(p=>p.inventory||[]),...s.supplyChoices,s.pendingSearch].find(c=>c?.uid===uid);
    const actor=s.players.find(h=>h.controllerId===d.playerId&&(h.id===s.actingHeroId||h.id===s.pendingAttack?.currentTargetId||h.inventory?.some(c=>c.uid===uid)))||s.players.find(h=>h.id===d.actor);
    const portrait=actor&&window.WHISPER_CONTENT.survivors[actor.character]?.portrait;
    const dest=s.players.find(p=>p.id===d.receiver);
    const route=d.route?.map(id=>roomById(id).code).join(' → ');
    const action=d.kind==='action' && {repair:'Ремонт передатчика',search:'Поиск',move:'Перемещение',unbarricade:'Снять баррикаду','resolve-attack':'Защита без предмета','finish-free':'Завершить ход','secret-step':'Тайный проход','clear-fear':'Снять страх','keep-search':'Взять находку','drop-search':'Сбросить находку','supply-skip':'Отказаться от экипировки',escape:'Отступление'}[d.id];
    if (!card && !action && !route) {panel.hidden=true;return;}
    panel.hidden=false;
    panel.innerHTML=(card?window.engrave(card.kind):portrait?'<img alt="" src="/assets/official/'+portrait+'.webp">':'')+'<small>'+esc(ally.name)+(actor?' · '+esc(actor.characterName):'')+(d.click?' · выбор':' · рассматривает')+'</small><strong>'+esc(card?.name || route || action)+'</strong><span>'+
      esc(dest?'Передать · '+dest.characterName+' · свободно '+(dest.maxSlots-dest.inventory.length):card?.text || (route && d.route.length===4 && !s.flare?'⚠ Третий переход создаст шум':'Выбор ещё не подтверждён'))+'</span>';
    clearTimeout(watchTimer);watchTimer=setTimeout(()=>panel.hidden=true,1900);
  });
  const practice={
    survivor:[
      ['Анна в Холле. Перейдите в Галерею для поиска.','k1','К2','К1','З5'],
      ['В Галерее есть знак поиска. Найдите предмет.','k2','Искать','Чинить','Лечить'],
      ['Нашли аптечку. Оставьте её.','k2','В рюкзак','Сбросить'],
      ['Уильям в той же комнате. Передайте ему аптечку.','k2','Передать Уильяму','Сбросить'],
      ['Новый раунд. Уильям идёт на три шага. Что произойдёт без сигнальной ракеты?','z4','Появится шум','Тихий ход'],
      ['У прохода есть опасность. Как закрыть его досками?','s4','Применить баррикаду','Применить фонарь'],
      ['Столкновение. У вас револьвер и патроны. Выберите усиление защиты.','s4','Патроны +4','Один револьвер +4'],
      ['Джонсон в Гостиной с ящиком. Установлено 2 из 5 шестерёнок. Завершите ремонт без навыков.','s1','Использовать ящик','Обычный ремонт'],
      ['Другой путь. У команды 5 ключей, плана нет. Соберите всех в начале раунда у выхода.','k1','К1','З5']
    ],
    ghost:[['Вы Призрак. Цель за баррикадой. Какой у вас тип движения?','z5','Полёт','Спринт Уильяма'],['Выберите действие для обнаружения выживших в своей локации.','k2','Поиск','Ремонт'],['При столкновении кто выбирает защиту?','k2','Выжившие','Призрак']],
    maniac:[['Вы Маньяк. Что помогает устроить засаду?','s5','Скрытое перемещение','Ремонт передатчика'],['Ваша позиция скрыта. Что видят противники?','z2','Последнее известное место','Ваш точный путь'],['Разыгрываете платную карту. Что идёт на оплату?','z2','Другие карты руки','Ключи команды']],
    butcher:[['Вы Мясник. Выберите цель хода рядом с шумом.','z4','Проверить место шума','Собирать ключи'],['Вы пришли на место. Как найти выживших?','z4','Поиск','Чинить'],['Сила 5. Выживший набрал 5 защиты. Что произошло?','z4','Удар отражён','Получено ранение']]
  };
  function lesson(role,i=0) {
    const row=practice[role][i];
    if (!row) {
      open('Тренировка завершена','<p>Все задания выполнены. Можно переходить к партии.</p><button id="another">Другой персонаж</button>');
      $('#another').onclick=training;return;
    }
    const [task,id,correct,...wrong]=row, r=roomById(id);
    const answers=[...wrong];answers.splice((i+1)%row.slice(2).length,0,correct);
    const chooseRoom=answers.every(a=>MANOR.rooms.some(q=>q.code===a));
    const lessonChoices=answers.map(a=>{
      const dest=MANOR.rooms.find(q=>q.code===a);
      const style=chooseRoom?' style="left:'+dest.x*100+'%;top:'+dest.y*100+'%"':'';
      return '<button class="lesson-answer"'+style+'>'+esc(a)+'</button>';
    }).join('');
    const marker=role==='survivor'?r.code:window.hunterFigure(role);
    open('Тренировка · '+(i+1)+' / '+practice[role].length,
      '<div class="watch-map"><span style="left:'+r.x*100+'%;top:'+r.y*100+'%">'+marker+'</span>'+(chooseRoom?lessonChoices:'')+'</div><p>'+esc(task)+'</p>'+
      (chooseRoom?'':lessonChoices)+'<p id="lesson-note" role="status"></p>');
    for (const b of $$('.lesson-answer')) b.onclick=()=>{
      if (b.textContent===correct) {sound.play('select');lesson(role,i+1);}
      else { b.disabled=true;$('#lesson-note').textContent='Попробуйте ещё раз. '+task; }
    };
  }
  function training() {
    open('Тренировка','<p>Учебные ситуации на карте. Решения не влияют на сетевую партию.</p>'+
      Object.keys(practice).map(id=>'<button class="lesson-choice" data-lesson="'+id+'">'+(catalog.killers[id]?.name || 'Выжившие')+'</button>').join(''));
    for (const b of $$('[data-lesson]')) b.onclick=()=>lesson(b.dataset.lesson);
  }
  $('#training').onclick=training;
  const visuals=window.installManor({getState,roomById,sound,isMonster,me});
  function update(old,s) {
    const host=s.hostId===s.controllerId;
    if (old?.status!==s.status) {dialog.close();$('#ally-watch').hidden=true;}
    $('#rematch').hidden=!host;
    $('#pause-notice').hidden=!s.paused;
    if(s.pauseVote?.active)$('#pause-notice').textContent='Пауза по соглашению игроков.';
    else if (s.paused) $('#pause-notice').textContent='Пауза · ждём '+s.lobbyPlayers.filter(p=>!p.connected).map(p=>p.name).join(', ')+'. Вернитесь с того же браузера.';
    $('#spectator-config').hidden=!host || s.status!=='playing';
    $('#audience-side option[value="team"]').disabled=isMonster() || s.crossroads;
    $('#watch-invite').hidden=!s.watch;
    if (s.watch) $('#watch-link').value=location.origin+location.pathname+'#watch='+s.code+'.'+s.watch.key;
    $('#watch-status').textContent=s.audience?'Открыт просмотр · '+(s.audience==='team'?'вид выживших':'общий'):'';
    if (s.status==='lobby') {
      if (old?.status!=='lobby') latency();
      $('#trade-role').hidden=!isMonster() || s.lobbyPlayers.length<2;
      $('#new-hunter').replaceChildren(...s.lobbyPlayers.filter(p=>p.role==='survivor').map(p=>new Option(p.name,p.id)));
    }
    if (s.status==='ended') { localStorage.removeItem(saveKey(s.code));remember(s); }
    if (s.status==='playing') {
      for (const p of s.players.filter(q=>q.role==='survivor')) {
        const el=$('[data-team-hero="'+CSS.escape(p.id)+'"]');
        if (el) el.classList.toggle('injured',p.hp===1);
      }
    }
    visuals(old,s);
  }
  return {watch,connectWatch,update,confirmAction,saveKey,bag};
};
