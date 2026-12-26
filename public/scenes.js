// Presentation only. All live details come from the viewer's own projection.
window.installScenes = function ({ inspectTargets, getState, esc, character, roomById, cardFace, walkFrames, sound }) {
  const $ = s => document.querySelector(s);
  const scene = $('#scene'), dialog = $('#inspection'), speed = $('#scene-speed');
  const times = { off: 0, fast: 1050, normal: 1950, film: 3150 };
  const duelLength=()=>({off:0,fast:1700,normal:3300,film:4600})[speed.value];
  speed.value = localStorage.getItem('whisper-scenes') || 'normal';
  const quick=document.createElement('button');quick.id='quick44';quick.textContent='×2';quick.title='Ускорить столкновение вдвое';document.body.append(quick);quick.hidden=true;
  let speedAt=Infinity,until=0;
  scene.clock44=now=>now+Math.max(0,now-speedAt);
  quick.onclick=()=>{
    speedAt=performance.now();quick.hidden=true;
    for(const a of scene.getAnimations({subtree:true}))a.updatePlaybackRate(2);
    clearTimeout(timer);timer=setTimeout(closeScene,Math.max(0,until-speedAt)/2);
  };
  let beats39=[],timer, replayTimer, lastType, lastAt=0;
  const closeScene = () => { quick.hidden=true; scene.querySelector(".beats39")?.remove();clearTimeout(timer);beats39.forEach(clearTimeout);beats39=[];scene.hidden=true;delete scene.dataset.beat39; };
  function settings() {
    document.body.classList.toggle('still-manor', speed.value === 'off');
    closeScene();
  }
  settings();
  speed.onchange = () => { localStorage.setItem('whisper-scenes', speed.value); settings(); };
  $('#skip-scene').onclick = ()=>{closeScene();document.querySelectorAll('.faceoff.impact').forEach(n=>n.remove())};
  const face = actor => actor ? '<img alt="" src="/assets/official/' + character(actor).portrait + '.webp">' : '';
  const hero = (s,id) => s.players.find(p => p.id === id);
  const killer = s => s.players.find(p => p.role === 'monster');
  function show(type, content) {
    closeScene();
    const repeat=lastType===type&&Date.now()-lastAt<9000&&!type.startsWith('duel')&&$('#game').classList.contains('use-pace');
    lastType=type;lastAt=Date.now();
    const length=type.startsWith('duel')?duelLength():repeat?Math.min(times[speed.value],890):times[speed.value];
    if (!length || document.hidden || dialog.open) return;
    void scene.offsetWidth;
    scene.className = type;
    if(type.startsWith('duel'))scene.setAttribute('aria-label','Столкновение · '+getState().killerName);else scene.removeAttribute('aria-label');
    scene.style.setProperty('--beat', length + 'ms');
    $('#scene-body').innerHTML = content;
    scene.hidden = false;
    quick.hidden=true;speedAt=Infinity;until=performance.now()+length;
    if(type.startsWith('duel')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const strip=document.createElement('output');strip.className='beats39';
      const steps52=document.createElement('div');steps52.className='steps52';steps52.setAttribute('aria-hidden','true');
      for(const name of ['Атака','Защита','Бросок','Исход']){
        const el=document.createElement('span');el.textContent=name;steps52.append(el);
      }
      $('#scene-body').append(steps52);scene.append(strip);
      const old=scene.querySelectorAll('.beats39');if(old.length>1)old[0].remove();
      const attacker=getState().killerCharacter;
      strip.dataset.hunter=attacker;
      const stages=['Сближение',({butcher:'Запуск пилы',maniac:'Выпад',ghost:'Проявление'})[attacker]||'Атака',type.includes('shot')?'Револьвер':type.includes('steel')?'Клинок':'Защита','Кубики','Удар',type.includes('safe')?'Отражено':'Ранение','Итог'];
      const stage=i=>{scene.dataset.beat39=i;strip.textContent=stages[i];if(i===2&&type.includes('shot'))sound.play('reload45',0,-.25);if(i===4&&scene.dataset.trap45==='1')sound.play('jaw45',0,.23)};
      const rect=scene.getBoundingClientRect();
      quick.style.left=Math.max(6,Math.min(innerWidth-56,(innerWidth-scene.offsetWidth)/2+7))+'px';
      quick.style.bottom=Math.min(innerHeight-48,Math.max(8,parseFloat(getComputedStyle(scene).bottom)||innerHeight-rect.bottom)+6)+'px';
      quick.hidden=false;
      const start=scene.start52=performance.now();
      stage(0);
      function tick(now){
        if(!strip.isConnected||scene.hidden)return;
        const t=(scene.clock44(now)-start)/length;
        const beat=[.13,.31,.47,.65,.79,.94].filter(at=>t>=at).length;
        if(+scene.dataset.beat39!==beat)stage(beat);
        const part=t<.31?0:t<.47?1:t<.79?2:3;
        if(steps52.dataset.part!==String(part)){
          steps52.dataset.part=part;
          Array.from(steps52.children).forEach((el,i)=>el.className=i===part?'on':i<part?'done':'');
        }
        const terms=scene.querySelectorAll('.sum19 span');
        terms.forEach((v,i)=>v.classList.toggle('earned48',t>=.59+.24*i/terms.length));
        if(t<1)requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
    timer = setTimeout(closeScene, length);
  }
  function card(actor, title, detail, type = 'event') {
    show(type, face(actor) + '<div><small>' + esc(actor?.characterName || 'Блэквуд') +
      '</small><strong>' + esc(title) + '</strong><p>' + esc(detail) + '</p></div>');
  }
  function combat(s, c) {
    const target = s.players.find(p => p.characterName === c.target);
    const site=roomById(s.killerPosition||target?.position);
    scene.style.setProperty('--clash-site',site?site.x*100+'% '+site.y*100+'%':'center');
    const bonus = c.itemBonus + c.trapBonus;
    const diceSum=c.dice.reduce((a,b)=>a+b,0);
    const gear=bonus-(c.skill||0)-(c.shelter||0)-c.trapBonus;
    // Keep unrevealed skills grouped in the hunter projection.
    const steps=['Кубики '+diceSum,gear&&((c.skill==null?'Бонус':'Предмет')+' +'+gear),c.skill&&'Навык +'+c.skill,c.shelter&&'Укрытие +'+c.shelter,c.trapBonus&&'Капкан +'+c.trapBonus];
    const breakdown = [c.skill && 'Навык +' + c.skill, c.shelter && 'Укрытие +' + c.shelter,
      c.trapBonus && 'Капкан +' + c.trapBonus, ...(c.used || []).map(x=>/патрон/i.test(x)?x+' · израсходованы':x)].filter(Boolean);
    const weapon = c.used?.some(name => /Револьвер/.test(name)) ? 'shot' :
      c.used?.some(name => /меч|топор/i.test(name)) ? 'steel' : '';
    const dice = c.dice.map((v,i) => '<b style="--i:' + i + '">' + v + '</b>').join('');
    const verdict = c.defended ? 'Атака отражена' : s.awaitingAmulet ? 'Проверка амулета' : 'Защита пробита';
    scene.dataset.trap45=c.trapBonus?'1':'0';
    show('duel ' + weapon + ' ' + (c.defended ? 'safe' : 'danger'), face(target) + '<div><small>' + esc(c.target) +
      ' · ' + esc(s.killerName) + '</small><div class="roll">' + dice + (bonus ? ' + ' + bonus : '') +
      '</div><div class="sum19">'+steps.filter(Boolean).map((text,i)=>'<span style="--i:'+i+'">'+esc(text)+'</span>').join('')+'</div><p>' + breakdown.map((v,i)=>'<span class="tally" style="--n:'+i+'">'+esc(v)+'</span>').join(' · ') +
      '</p><strong>' + c.total + ' против ' + c.strength + ' · ' + verdict + '</strong></div>' + face(killer(s)));
    if(target&&!scene.hidden&&scene.classList.contains('duel')){
      const track=document.createElement('div');track.className='balance34';
      const bar=document.createElement('i'),threshold=document.createElement('b');
      const scale=Math.max(1,c.total,c.strength);
      bar.style.width=100*c.total/scale+'%';threshold.style.left=100*c.strength/scale+'%';
      track.title='Защита '+c.total+' · атака '+c.strength;
      track.append(bar,threshold);scene.querySelector('.sum19').after(track);
      const canvas=document.createElement('canvas');canvas.className='arena33';canvas.width=516;canvas.height=400;
      canvas.setAttribute('aria-hidden','true');$('#scene-body').prepend(canvas);
      $('#manor-map').dispatchEvent(new CustomEvent('duel33',{detail:{canvas,start52:scene.start52,clock44:scene.clock44,room:target.position,hero:target.character,killer:killer(s).character,
        weapon:weapon==='shot'?'revolver':weapon==='steel'?(c.used.some(v=>/топор/i.test(v))?'axe':'sword'):'',defended:c.defended,fallen:!c.defended&&target.hp===0&&!s.awaitingAmulet,trap:!!c.trapBonus,duration:duelLength()}}));
    }
    if(!scene.hidden&&scene.classList.contains('duel'))window.throwDice?.(scene.querySelector('.roll'),c.dice,duelLength(),(i)=>sound.play('tap-die',0,i%2?.28:-.28));
  }
  function finale(s) {
    const reason = s.endReason || '';
    const theme = /покинул|отключил/i.test(reason) ? 'farewell' :
      s.winner === 'monster' ? s.killerCharacter :
      /эвакуац/i.test(reason) ? 'evacuation' : /потайному|в Саду/i.test(reason) ? 'garden' :
      /служба спасения|спасатели прибыли/i.test(reason) ? 'rescue' : s.winner === 'shared' ? 'shared' : 'escape';
    const titles = { garden:'За садовой калиткой',evacuation:'Последний сигнал',escape:'Дверь в рассвет', rescue:'Свет над особняком', ghost:'Последний шёпот',
      butcher:'Звон цепей', maniac:'Последний рёв', shared:'Цена побега', farewell:'Занавес' };
    const ending = $('#ending');
    ending.dataset.finale = theme;
    if(ending.querySelector('.final-art')?.dataset.beat!==s.matchId)ending.querySelector('.eyebrow').textContent = (titles[theme] || 'Партия окончена') + ' · Раунд ' + s.round;
    if (!ending.querySelector('.final-art')) {
      const art = document.createElement('span');
      art.className = 'final-art';
      art.setAttribute('aria-hidden','true');
      ending.prepend(art);
    }
    const art=ending.querySelector('.final-art');
    if(art.dataset.beat!==s.matchId){
      art.dataset.beat=s.matchId;
      art.innerHTML='<i class="film-light"></i><i class="film-shadow"></i>'+window.closingShot(theme);
      const caption=document.createElement('span');caption.className='film-line';
      caption.textContent=({garden:'Калитка открывается. За ней уже светает.',evacuation:'Последняя отметка на плане. Команда успела.',escape:'Замок щёлкает. Впереди рассвет.',rescue:'В окнах вспыхивают огни спасателей.',ghost:'Шёпот стихает. Дом снова пуст.',butcher:'Последнее эхо пилы замирает за дверью.',maniac:'В темноте остались только два красных огня.',shared:'Рассвет увидели не все.'})[theme]||'';
      ending.querySelector('.eyebrow').append(caption);
    }
  }
  function update(old, s) {
    if (s.status === 'ended') finale(s);
    if (s.status !== 'playing') {
      closeScene();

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
    const targets=inspectTargets(item);
    open(obj.name,cardFace(obj,'',!!owner) + '<p>' + esc(owner ? 'В рюкзаке · ' + owner.characterName : 'Получатель · ' + recipient?.characterName) +
      '</p>' + (targets?'<p class="pair-info">'+esc(targets)+'</p>':'') + (tip ? '<p class="pair-info">' + esc(tip) + '</p>' : ''));
  });

  $('#report-open').onclick = () => window.showMatchReport(getState());
  window.showMatchReport = s => {
    const report = s?.report;
    if (!report || s.status !== 'ended') return;
    const { actors, routes, seconds, events } = report;
    const medals = a => [a.guards >= 2 && 'Щит команды', a.gears >= 2 && 'Инженер',
      a.finds >= 3 && 'Следопыт', a.barriers >= 2 && 'Разрушитель',
      a.id !== 'killer' && !a.noise && a.steps >= 3 && 'Тихий как тень',
      a.id === 'killer' && a.steps >= 6 && 'Преследователь'].filter(Boolean).join(' · ');
    const table = actors.map(a => '<article>' + face({ character:a.character, role:a.id === 'killer' ? 'monster' : 'survivor' }) +
      '<div><strong>' + esc(a.name) + '</strong><div class="medals">' + medals(a) + '</div><p>Переходы ' + a.steps + ' · Баррикады сняты ' + a.barriers +
      (a.id === 'killer' ? '' : '<br>Находки ' + a.finds + ' · Шум ' + a.noise + ' · Защиты ' + a.guards + ' · Шестерёнки ' + a.gears) + '</p></div></article>').join('');
    open('Итоги партии','<p>Раундов · ' + s.round + ' &nbsp; Время · ' + Math.floor(seconds/60) + ' мин ' + seconds%60 +
      ' с</p><div id="route-film"><svg viewBox="0 0 413 320" aria-hidden="true"></svg></div>' +
      '<p id="replay-caption" role="status"></p><div class="replay-control"><button id="run-replay">Повтор</button>' +
      '<input aria-label="Событие партии" id="replay-step" type="range" min="0" max="' + events.length + '" value="0"></div>' +
      '<div id="view25"><select aria-label="Ракурс повтора" id="side25"><option value="all">Вся партия</option><option value="survivors">Глазами выживших</option><option value="monster">Глазами убийцы</option></select>'+
      '<button id="prev25" aria-label="Предыдущее действие">←</button><button id="next25" aria-label="Следующее действие">→</button><button id="fight25">К столкновению</button></div><div id="duel25" hidden></div>'+
      '<div class="film-tools"><select id="film-rate" aria-label="Скорость повтора"><option value="0.5">×0,5</option><option value="1" selected>×1</option><option value="2">×2</option><option value="4">×4</option></select>' +
      '<select aria-label="Перейти к событию" id="film-index"><option value="0">Начало партии</option>' +
      events.map((e,i) => '<option value="' + (i+1) + '">' + e.round + ' · ' + esc(e.text.slice(0,84)) + '</option>').join('') + '</select></div>' +
      '<details id="film-details"><summary>Состояние партии после действия</summary><div id="film-stats"></div></details>' +
      window.ledger.summary(s,esc)+'<div id="scores">' + table + '</div><small>Красный знак † — убийца. Показаны все перемещения, включая тайные. Шум учитывается за каждое срабатывание. Находки — открытые карты поиска.</small>');
    const {rounds,notes,loot}=review36(report);
    const jumps=rows=>rows.map(v=>'<button data-moment="'+v.step+'"><b>Р'+v.round+(v.actor?' · '+esc(v.actor):'')+'</b> '+esc(v.text)+
       (v.discarded?.length?'<small>В сброс · '+esc(v.discarded.join(', '))+'</small>':'')+'</button>').join('');
    // Archived and spectator replays have a report but no live player projection.
    const last=events.slice().reverse().find(e=>e.snapshot)?.snapshot;
    const final=report.outcome;
    const progress=final?.gears??last?.progress??s.radio?.progress;
    const gates=(final?.team||[]).filter(p=>p.hp&&!p.escaped&&p.room).map(h=>{
      const owners=final.mapOwners||[];
      const hero=actors.find(a=>a.id===h.id);
      const hasMap=s.crossroads?owners.includes(hero?.name):owners.length>0;
      const dist=id=>distance36(h.room,id,MANOR.neighbors,last?.barriers||s.barricades||[]);
      const routes=[dist('k1'),...(hasMap?[dist('z5')]:[])].filter(n=>n!=null);
      return esc(hero?.name||'Герой')+' · '+(routes.length?Math.min(...routes)+' шаг.':'проход закрыт');
    });
    const detail=$('#film-details');
    detail.insertAdjacentHTML('beforebegin','<div id="seek36"><label>Раунд <select id="round36"><option value="0">Начало</option>'+
       [...rounds].map(([r,n])=>'<option value="'+n+'">'+r+'</option>').join('')+'</select></label><button id="find36">К картам</button></div>'+
       '<details id="loot36"><summary>Взятые, пропущенные и применённые карты · '+loot.length+'</summary>'+jumps(loot)+'</details>'+
       '<details id="review36"><summary>Разбор решений · '+notes.length+'</summary><p>Другие доступные действия в момент выбора. Итог мог остаться прежним.</p>'+
       (progress!=null?'<p>До ремонта · '+Math.max(0,5-progress)+' ⚙</p>':'')+
       (gates.length?'<p>До ближайшего выхода по открытым дверям в конце партии, без учёта ключей и тайных ходов<br>'+gates.join('<br>')+'</p>':'')+
       (jumps(notes)||'<p>Дополнительных вариантов не зафиксировано.</p>')+'</details>');
    window.attachChronicle?.(s);
    const slider = $('#replay-step'), play = $('#run-replay');
    const locate = id => { const r = roomById(id); return [r.x*413,r.y*320]; };
    let currentFrame;
    const snapshots = events.map(e => currentFrame = e.snapshot || currentFrame);
    const index=document.createElement('details');index.id='index44';
    $('#view25').after(index);
    const marks=window.manor44.moments(events);
    index.innerHTML='<summary>Ключевые моменты · '+marks.length+'</summary>';
    for(const row of marks){
      const b=document.createElement('button');
      b.textContent='Р'+row.round+' · '+({fight:'Бой',option:'Альтернатива',exit:'Выход'})[row.kind]+' · '+row.text;
      b.onclick=()=>{seek25(row.at);$('#route-film').scrollIntoView({block:'nearest'})};index.append(b);
    }
    const awards46=window.table46.report(report,esc);index.after(awards46);const stats48=window.report48(report,esc,i=>seek25(i));awards46.after(stats48);
    const analysis=guide45.review(report),summary=document.createElement('details');
    summary.id='review45';index.after(summary);
    summary.innerHTML='<summary>Разбор решений по раундам</summary>';
    function line45(text,at){
      const n=document.createElement(at?'button':'p');n.textContent=text;
      if(at)n.onclick=()=>{seek25(at);$('#route-film').scrollIntoView({block:'nearest'})};
      summary.append(n);
    }
    if(analysis.loud)line45('Больше всего шума · '+analysis.loud.name+' ×'+analysis.loud.noise);
    if(analysis.unused.length)line45('Остались на руках · '+analysis.unused.join(' / '));
    if(analysis.missed)line45('Альтернативы маршрута и ремонта · '+analysis.missed);
    for(const [id,count] of analysis.rooms)line45(guide45.codes([id])+' · решений для разбора '+count,events.findIndex(e=>e.review?.room===id)+1);
    const analysisRows=new Map();
    for(const row of analysis.rows){
      if(!analysisRows.has(row.at))analysisRows.set(row.at,[]);
      analysisRows.get(row.at).push(row);
    }
    let lastRound;
    for(const [i,e] of events.entries()){
      if(e.round&&e.round!==lastRound){lastRound=e.round;line45('Раунд '+e.round,i+1)}
      for(const row of analysisRows.get(i+1)||[])line45(row.text,row.at);
    }
    index.hidden=!marks.length;
    let focus38;
    function frame() {
      const event = events[slider.valueAsNumber-1], n = event?.step || 0;
      const side=$('#side25').value, mode=side==='monster', full=side==='all';
      const allowed=window.visibleMoment25(event,routes,side);
      $('#round36').value=rounds.get(event?.round)||0;
      index.hidden=!full||!marks.length;summary.hidden=!full;awards46.hidden=stats48.hidden=!full;
      $('#review36').hidden=$('#loot36').hidden=!full;
      $('#find36').disabled=!full||!loot.length;
      const move=(full||(allowed&&event?.move))?routes[n-1]:null;
      const duel=$('#duel25');
      duel.hidden=!allowed||!event?.combat;
      duel.replaceChildren();
      if(!duel.hidden){
        const c=event.combat;
        duel.innerHTML='<strong>'+esc(c.target||'Защита')+'</strong>'+c.dice.map((v,i)=>'<i style="--d:'+i+'">'+esc(String(v))+'</i>').join('')+'<b>'+esc(String(c.total))+' / '+esc(String(c.strength))+' · '+(c.defended?'Отбито':'Прорыв')+'</b>';
      }
      if(full&&!duel.hidden){
        const c=event.combat,again=document.createElement('button');
        again.textContent='Повторить бросок';duel.append(again);
        again.onclick=()=>{
          stop();const roll=document.createElement('div');roll.className='roll';
          roll.innerHTML=c.dice.map(v=>'<b>'+Number(v)+'</b>').join('');
          const info=document.createElement('strong');
          info.textContent=c.target+' · '+(c.used?.join(' + ')||'Без предметов')+' · '+c.total+' / '+c.strength;
          duel.replaceChildren(roll,info,again);
          window.throwDice?.(roll,c.dice,2500,()=>sound.play('tap-die'));
        };
      }
      $('#prev25').disabled=!slider.valueAsNumber;
      $('#next25').disabled=slider.valueAsNumber>=events.length;
      $('#film-index').value = slider.value;
      const snapshot = snapshots[slider.valueAsNumber-1];
      $('#film-stats').textContent = mode ? 'Уровень '+(snapshot?.level??1)+' · Источники шума '+(snapshot?.noises?.map(id=>roomById(id).code).join(', ')||'—') : snapshot ? [
        'Уровень убийцы ' + snapshot.level + ' · Передатчик ' + snapshot.progress + '/5 · Баррикады ' + snapshot.barriers.length +
          (s.crossroads ? '' : ' · Ключи ' + snapshot.keys),
        ...snapshot.team.map(p => actors.find(a=>a.id===p.id).name + ' · ' +
          (p.escaped ? 'Побег' : 'Здоровье ' + p.hp + ' · Страх ' + p.fear) +
          (s.crossroads ? ' · Ключи ' + p.keys : '') + ' · ' + (p.bag.join(', ') || 'Пустой рюкзак'))
      ].join('\n') : 'Начальные позиции';
      const positions = new Map(actors.map(a => [a.id,a.start]));
      for (const step of routes.slice(0,n)) positions.set(step.id,step.route.at(-1));
      const actor = move && actors.find(a => a.id === move.id);
      $('#replay-caption').textContent = move ? 'Раунд ' + move.round + ' · ' + actor.name + ' · ' + move.route.map(id => roomById(id).code).join(' → ') : 'Начальные позиции';
      if (event && !event.move) {
        const c = event.combat;
        $('#replay-caption').textContent = 'Раунд ' + event.round + ' · ' + event.text +
          (c && full ? ' Кубики [' + c.dice.join(', ') + '] · Бонус +' + (c.itemBonus+c.trapBonus) + ' ' + c.used.join(' · ') : '');
      }
      if(!allowed)$('#replay-caption').textContent='Раунд '+event.round+' · Скрыто для этой стороны';
      const path = move && walkFrames(move.route, locate(move.route[0]), locate(move.route.at(-1)), 1, 1);
      const trace36=event?.move&&move&&line35(move.route,MANOR.rooms,MANOR.doorMarks).split(' ').map(p=>p.split(',').map(Number));
      const track = move ? '<polyline points="' + (path?.points || move.route.map(locate)).join(' ') + '" fill="none" stroke="#ffdb78" stroke-width="4" stroke-dasharray="7 3"/>' : '';
      const barriers = (snapshot?.barriers || []).map(edge => {
        const gate = MANOR.doorMarks[edge];
        return gate ? '<path stroke="#f98943" stroke-width="4" transform="translate('+gate[0]+' '+gate[1]+') rotate('+gate[2]+')" d="M-9-3L9 3M-9 3L9-3"/>' : '';
      }).join('');
      const visible=actors.filter(a=>full||(mode?a.id==='killer':a.id!=='killer'||!(event?.move&&routes[n-1]?.hidden||snapshot?.hidden)));
      const noise=mode?(snapshot?.noises||[]).map(id=>{
        const [x,y]=locate(id);
        return '<circle cx="'+x+'" cy="'+y+'" r="14" fill="#ffc15442" stroke="#ffd774" stroke-width="2"/>';
      }).join(''):'';
      $('#route-film svg').innerHTML = barriers + noise + track + visible.map(a => {
        const status = snapshot?.team.find(p=>p.id===a.id);
        if (status?.escaped) return '';
        const pos = positions.get(a.id), [x,y] = locate(pos);
        const group = visible.filter(b => positions.get(b.id) === pos);
        const offset = (group.indexOf(a) - (group.length-1)/2)*21;
        let anim='';
        if(trace36&&actor===a&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body.matches('.economy,.still-manor')){
          const points=trace36.map(([u,v])=>(u-x-offset)+' '+(v-y));points[points.length-1]='0 0';
          anim='<animateTransform attributeName="transform" type="translate" additive="sum" values="'+points.join(';')+'" dur="'+(1.7/Number($('#film-rate').value))+'s" calcMode="paced"/>';
        }
        return '<g data-actor38="'+esc(a.id)+'" transform="translate(' + (x+offset) + ' ' + y + ')">'+anim+'<circle r="11" fill="' + (a.id === 'killer' ? '#a92f20' : '#17352c') +
          '" stroke="' + (actor === a ? '#ffdb78' : '#eee4cd') + '" stroke-width="2"/><text y="4" text-anchor="middle" fill="white" font-size="12">' + esc(a.id === 'killer' ? '†' : status?.hp === 0 ? '×' : a.name[0]) + '</text></g>';
      }).join('');
      focus38?.();
    }
    function stop() { clearInterval(replayTimer); replayTimer = null; play.textContent = 'Повтор'; }
    const seek25=i=>{stop();slider.value=i;frame()};
    window.table58.review(index,report,seek25);
    focus38=window.replay38(report,seek25,s);
    $('#round36').onchange=e=>seek25(+e.target.value);
    $('#find36').onclick=()=>seek25((loot.find(v=>v.step>slider.valueAsNumber)||loot[0]).step);
    $('#prev25').onclick=()=>seek25(slider.valueAsNumber-1);
    $('#next25').onclick=()=>seek25(slider.valueAsNumber+1);
    $('#fight25').disabled=!events.some(e=>e.combat);
    $('#fight25').onclick=()=>{
      const i=events.findIndex((e,j)=>j>=slider.valueAsNumber&&e.combat);
      seek25(1+(i<0?events.findIndex(e=>e.combat):i));
    };
    $('#side25').onchange=()=>{
      const side=$('#side25').value;
      for(const [i,e] of events.entries())$('#film-index').options[i+1].textContent=e.round+' · '+(window.visibleMoment25(e,routes,side)?e.text.slice(0,84):'Скрыто');
      stop();frame();
    };
    stop(); frame();
    play.disabled = slider.disabled = !events.length;
    $('#film-index').onchange = e => { stop(); slider.value = e.target.value; frame(); };
    $('#film-rate').onchange = () => { if (replayTimer) { stop(); play.click(); } };
    dialog.querySelectorAll('[data-moment]').forEach(b=>b.onclick=()=>{
      stop();slider.value=b.dataset.moment;frame();$('#route-film').scrollIntoView({block:'nearest'});
    });
    slider.oninput = () => { stop(); frame(); };
    play.onclick = () => {
      if (replayTimer) return stop();
      if (slider.valueAsNumber === events.length) slider.value = 0;
      play.textContent = 'Пауза';
      const step = () => { slider.stepUp(); frame(); if (slider.valueAsNumber === events.length) stop(); };
      replayTimer = setInterval(step, 2400 / Number($('#film-rate').value)); step();
    };
  };
  return update;
};
