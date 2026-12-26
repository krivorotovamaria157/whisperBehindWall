'use strict';
window.installRound=({socket,emit,getState,sessionKey,esc,isMonster,me,roomById,toast,doAction,sound})=>{
 const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
 const game=$('#game'),board=$('#manor-map'),bar=$('.table-bar');
 const make=(tag,id,parent)=>{const n=document.createElement(tag);n.id=id;parent.append(n);return n};
 const btn=(id,parent,label)=>{const n=make('button',id,parent);n.textContent=label;return n};
 const latency=make('small','ping17',$('#connection'));
 let lastRoom;
 async function probe(){
   if(!socket.connected)return;
   const start=performance.now();
   try{
     await socket.timeout(4000).emitWithAck('latency',{});
     const ms=Math.round(performance.now()-start);
     latency.textContent=ms+' мс';latency.classList.toggle('slow',ms>350);
     latency.title=ms>350?'Большая задержка. Дождитесь ответа на ход.':'Задержка до сервера';
   }catch{latency.textContent=socket.connected?'…':''}
 }
 socket.on('connect',probe);socket.on('disconnect',()=>latency.textContent='');
 setInterval(()=>{if(!document.hidden)probe()},16000);
 const focus=btn('focus17',$('.game-help'),'Фокус'),more=btn('tools17',bar,'Ещё');
 const hand=make('section','hand17',$('.game-layout'));
 const cards=[$('#inventory'),$('#killer-hand')],anchors=cards.map(n=>{const anchor=document.createComment('hand');n.before(anchor);return anchor});
 const column=$('.map-column'),viewport=$('#map-viewport');
 function fit(){
   if(!game.classList.contains('simple17'))return;
   const offset=viewport.getBoundingClientRect().top-column.getBoundingClientRect().top+column.scrollTop;
   const width=Math.max(388,(column.clientHeight-offset-9)*413/320);
   game.style.setProperty('--board17',Math.floor(width)+'px');
 }
 const observer=new ResizeObserver(fit);
 for(const n of [column,bar,$('.map-caption'),$('#move-routes'),$('#map-frame')])observer.observe(n);
 const wide=matchMedia('(min-width:1100px) and (min-height:720px)');
 let simple=localStorage.getItem('table-focus17')==='1';
 function layout(){
   const on=simple&&wide.matches&&getState()?.status==='playing';
   game.classList.toggle('simple17',!!on);
   focus.textContent=simple?'Полный вид':'Фокус';focus.setAttribute('aria-pressed',String(simple));
   bar.classList.toggle('lean17',simple);
   hand.hidden=!on;
   if(on)requestAnimationFrame(fit);
   cards.forEach((card,i)=>{
     if(on&&card.parentNode!==hand)hand.append(card);
     else if(!on&&card.parentNode===hand)anchors[i].after(card);
   });
 }
 focus.onclick=()=>{simple=!simple;localStorage.setItem('table-focus17',String(+simple));layout()};
 wide.addEventListener('change',layout);
 bar.prepend(more);
 more.onclick=()=>{const v=bar.classList.toggle('extra17');more.textContent=v?'Свернуть':'Ещё';more.setAttribute('aria-expanded',String(v))};
 const guide=make('aside','coach17',$('#map-frame'));bar.after(guide);
 const check=document.createElement('label');
 check.innerHTML='<input type="checkbox" id="teach17"> Объяснять новые ситуации';
 $('#table-controls .tool-sheet')?.append(check);
 const pref=check.firstChild;
 pref.checked=localStorage.getItem('coach17')!=='off';
 pref.onchange=()=>{localStorage.setItem('coach17',pref.checked?'on':'off');shown=null;teach(getState())};
 const lessons={
   search:'Поиск доступен в К2, С4 и З4. Если остались карты, в следующем раунде можно искать здесь снова.',
   danger:'В комнате убийца. Обыск и ремонт заблокированы до его ухода.',
   passage:'Тайный ход сразу ведёт на другой конец. София с фонарём может пройти дополнительным действием.',
   escape:'В Холле достаточно пяти ключей. Для выхода в Саду нужен ещё и план здания. Соберите команду до начала раунда.',
   block:'При одной соседней баррикаде снятие выполняется сразу. Если их несколько, выберите проход.',
   noise:'Жёлтый треугольник отмечает шум. Когда наступит ход убийцы, он увидит шумные комнаты.',
   fight:'Сравните защиту с силой атаки. При равенстве побеждает защитник. Кнопка «Сцена боя» открывает выбор оружия и бросок.',
   hunt:'В «Уликах» можно отметить предполагаемую позицию и наметить путь жертвы.',
   supply:'Экипировку получает только выбранный герой. Сравните карты с его рюкзаком до выбора.'
 };
 let shown;
 function teach(s){
   if(s.status!=='playing'||!pref.checked||s.editor){guide.hidden=true;return}
   const h=me();
   const id=s.pendingAttack?'fight':isMonster()?'hunt':s.phase==='equipment'?'supply':
    !s.crossroads&&s.keysFound>=5?'escape':h?.position===s.killerPosition?'danger':
    s.barricades.some(k=>k.split('|').includes(h?.position))?'block':
    MANOR.passageExits[h?.position]&&(h.character==='sofia'||h.inventory.some(c=>c.kind==='lantern'))?'passage':
    roomById(h?.position)?.search?'search':s.noises.length?'noise':null;
   if(shown===id&&!guide.hidden)return;
   shown=id;guide.hidden=true;
   if(!id||localStorage.getItem('coach17-'+id))return;
   guide.textContent=lessons[id];guide.hidden=false;
   const ok=btn('lesson-ok',guide,'Понятно');
   ok.onclick=()=>{localStorage.setItem('coach17-'+id,'1');guide.hidden=true};
 }
 const modal=make('dialog','arena17',document.body);
 modal.className='night-menu atlas';
 modal.onkeydown=e=>e.stopPropagation();
 let attackKey,selection;
 function arena(s){
   const attack=s.pendingAttack,hero=s.players.find(h=>h.id===attack?.currentTargetId);
   const preview=$('.standoff');
   const owns=!!hero&&hero.controllerId===s.controllerId&&s.defenseStats&&!s.awaitingAmulet;
   if(!owns||!preview||s.status!=='playing'){modal.close();attackKey=null;return}
   const key=s.matchId+s.round+hero.id+s.log.find(e=>e.sound==='encounter')?.id;
   if(key!==attackKey){attackKey=key;selection='';modal.close()}
   const trigger=btn('arena-open',preview,'Сцена боя');
   const show=()=>{
     const d=s.defenseStats,base=d.skill+d.shelter+d.trapBonus;
     const choices=all('#actions .guard-card').map(b=>hero.inventory.find(c=>'defense:'+c.uid===b.dataset.action)).filter(Boolean);
     modal.innerHTML='<header><h2>Столкновение · '+esc(roomById(hero.position).name)+'</h2><button id="fold-duel">К карте</button></header>'+
       '<div class="versus">'+preview.querySelector('img:last-of-type').outerHTML+'<div><b>'+esc(hero.characterName)+'</b><p>Здоровье '+hero.hp+'/2</p><strong>против</strong><p>'+esc(s.killerName)+' · сила '+s.killerStrength+'</p></div>'+preview.querySelector('img').outerHTML+'</div>'+
       '<div class="weapons17"></div><div id="gear-duel19"></div><p id="math17" aria-live="polite"></p><button class="primary-btn" id="roll17">Бросить кубики</button>';
     $('#fold-duel').onclick=()=>modal.close();
     function select(c){
       selection=c?.uid||'';
       const art=$('#gear-duel19');
       const item=c&&[...document.querySelectorAll('#inventory .item-card')].find(v=>v.dataset.pointerItem===c.uid);
       art.replaceChildren();
       if(item){
         const face=item.querySelector('.item-art').cloneNode(true);
         art.append(face,c.kind==='ammo'?'Выстрел · одна коробка патронов':c.name+(c.persistent?' · останется у вас':' · в сброс'));
       }
       const bonus=base+(c?.defense||0),n=d.diceCount;
       const {wins,total,need,pct:odds}=odds21(n,bonus,s.killerStrength);
       $('#math17').textContent='Кубики × '+n+' + '+bonus+' против '+s.killerStrength+' · шанс защиты '+odds+'%. '+(c?.text||'Предметы останутся у вас.');
       const note=document.createElement('strong');
       const risk=hero.hp>1?'ранение':s.crossroads?'гибель героя':'гибель героя и поражение команды';
       note.textContent='Страх '+hero.fear+' · сумма на кубиках от '+need+' · '+wins+' из '+total+' исходов. '+(wins===total?'Успех гарантирован.':'При провале — '+risk+'.');
       $('#math17').append(note);
       all('.weapons17 button').forEach(b=>b.setAttribute('aria-pressed',String(b.value===selection)));
     }
     for(const c of [null,...choices]){
       const b=document.createElement('button');b.value=c?.uid||'';
       b.textContent=c?(c.kind==='ammo'?'Револьвер и патроны':c.name)+' +'+c.defense:'Без предмета';
       const value=odds21(d.diceCount,base+(c?.defense||0),s.killerStrength).pct;
       const row=document.createElement('span');row.className='rate21';
       row.innerHTML='<meter min="0" max="100" value="'+value+'"></meter> '+value+'%';
       b.append(row);
       b.onclick=()=>select(c);$('.weapons17').append(b);
     }
     select(choices.find(c=>c.uid===selection));
     $('#roll17').onclick=async e=>{
       e.currentTarget.disabled=true;modal.close();
       await doAction('resolve-attack',selection?{defenseItemId:selection}:{});
     };
     if(!modal.open)modal.showModal();
   };
   trigger.onclick=show;if(modal.open)show();
 }
 function bag(s){
   const inv=$('#inventory');
   if(isMonster()||!me()?.inventory)return;
   const incoming=inv.querySelector('.new-option');
   if(incoming&&!inv.querySelector(".compare17")){
     const rows=me().inventory.map(c=>'<div><strong>'+esc(c.name)+'</strong> · '+esc(c.text)+'</div>').join('');
     incoming.insertAdjacentHTML('afterend','<details class="compare17"><summary>Сравнить с текущими картами</summary>'+rows+'</details>');
   }
   for(const el of all('#inventory .item-card[data-pointer-item]')){
     const c=me().inventory.find(c=>c.uid===el.dataset.pointerItem);
     if(!c)continue;
     const pair=c.kind==='ammo'?'revolver':c.kind==='revolver'?'ammo':null;
     if(pair&&me().inventory.some(v=>v.kind===pair)){el.classList.add('pair17');el.title='Комплект готов · защита +4'}
     el.tabIndex=0;
   }
 }
 // Reuse the same action buttons so drag targets never bypass turn validation.
 let drag;
 $('#inventory').addEventListener('dragstart',e=>{
   const t=e.target.closest('[data-drag],[data-pointer-item]');
   drag=t?.dataset.drag||t?.dataset.pointerItem;
   const c=me()?.inventory?.find(c=>c.uid===drag);
   if(!c||!['axe','barricade','adrenaline','whiskey'].includes(c.kind))return;
   if(!all('#inventory [data-item]:enabled').some(n=>n.dataset.item===drag))return;
   const start=me().position;
   for(const room of all('.map-room[data-room]')){
     const id=room.dataset.room,k=[start,id].sort().join('|');
     if(!MANOR.neighbors[start].includes(id))continue;
     if(c.kind==='barricade'&&!MANOR.doorMarks[k])continue;
     if(c.kind!=='whiskey'&&getState().barricades.includes(k)!==(c.kind==='axe'))continue;
     room.classList.add('target17');
   }
 });
 const clearDrag=()=>{drag=null;all('.target17').forEach(el=>el.classList.remove('target17'))};
 document.addEventListener('dragend',clearDrag);
 board.addEventListener('dragover',e=>{if(drag&&e.target.closest('.target17')&&!e.target.closest('[data-piece]'))e.preventDefault()});
 board.addEventListener('drop',e=>{
   const room=e.target.closest('.target17');
   if(!drag||!room||e.target.closest('[data-piece]')||e.dataTransfer.getData('application/x-manor-item')!==drag)return;
   e.preventDefault();const uid=drag;clearDrag();doAction('use-item',{itemId:uid,roomId:room.dataset.room});
 });
 const intel=make('div','intel17',board);
 let route=[],history=[],guesses={},omit=new Set();
 const roomName=id=>roomById(id)?.code||'—';
 function trace(){
   intel.replaceChildren();
   if(!isMonster()||getState()?.status!=='playing')return;
   const point=(id,label,kind)=>{
     const r=roomById(id);if(!r)return;
     const el=document.createElement('span');el.className=kind;el.textContent=label;
     el.style.left=r.x*100+'%';el.style.top=(r.y-.047)*100+'%';intel.append(el);
   };
   const line=document.createElementNS('http://www.w3.org/2000/svg','svg');
   line.setAttribute('viewBox','0 0 413 320');
   const path=document.createElementNS(line.namespaceURI,'polyline');
   path.setAttribute('points',route.map(id=>roomById(id)).map(r=>[r.x*413,r.y*320].join(',')).join(' '));
   line.append(path);intel.append(line);
   route.forEach((id,i)=>point(id,i+1,'way'));
   for(const [h,id] of Object.entries(guesses))if(id&&!omit.has(id))point(id,h[0]+'?','guess');
 }
 function investigation(){
   const s=getState();if(!isMonster()||!$('#trace-mode'))return;
   const panel=document.createElement('details');panel.id='deduce17';panel.innerHTML='<summary>Версии и маршрут</summary><p>Личные гипотезы. Цифры на плане показывают порядок переходов, знак вопроса — вашу догадку.</p>';
   const optionList=()=>MANOR.rooms.map(r=>'<option value="'+r.id+'">'+r.code+' · '+r.name+'</option>').join('');
   for(const hero of s.players.filter(h=>h.role==='survivor')){
     const label=document.createElement('label');label.textContent=hero.characterName;
     const sel=document.createElement('select');sel.innerHTML='<option value="">Неизвестно</option>'+optionList();
     sel.value=guesses[hero.characterName]||'';
     sel.onchange=()=>{guesses[hero.characterName]=sel.value;trace()};label.append(sel);panel.append(label);
   }
   const next=make('select','leg17',panel);
   next.setAttribute('aria-label','Предполагаемый переход');
   const add=btn('append17',panel,'Добавить переход'),clear=btn('forget17',panel,'Очистить');
   const label=make('p','prediction17',panel);
   function refresh(){
     next.innerHTML=optionList();
     const from=route.at(-1),to=from?MANOR.neighbors[from].filter(id=>!s.barricades.includes([id,from].sort().join('|'))):MANOR.rooms.map(r=>r.id);
     if(from&&MANOR.passageExits[from])to.push(...MANOR.passageExits[from]);
     const score=id=>history.filter(h=>s.round-h.round<4).reduce((n,h)=>n+(h.id===id?3:MANOR.neighbors[h.id].includes(id)?1:0)/(s.round-h.round+1),0);
     const possible=to.filter(id=>!omit.has(id)).sort((a,b)=>score(b)-score(a));
     for(const o of [...next.options])o.disabled=!possible.includes(o.value);
     next.value=possible[0]||'';add.disabled=!possible.length||route.length>=12;
     label.textContent=route.map(roomName).join(' → ')+(history.length?' · По шуму за четыре раунда: '+(possible.filter(id=>score(id)>0).slice(0,3).map(roomName).join(', ')||'нет данных'):'');
     trace();
   }
   add.onclick=()=>{if(next.value)route.push(next.value);refresh()};
   clear.onclick=()=>{route=[];guesses={};for(const sel of panel.querySelectorAll('label select'))sel.value='';refresh()};
   for(const n of all('[data-exclude]'))n.addEventListener('change',()=>{omit[n.checked?'add':'delete'](n.dataset.exclude);refresh()});
   const log=make('div','trail17',panel);
   for(const n of new Set(history.map(e=>e.round).reverse())){
     const row=document.createElement('p');row.textContent='Р'+n+' · '+history.filter(e=>e.round===n).map(e=>roomName(e.id)).join(' / ');log.append(row);
   }
   $('#trace-mode').closest('label').after(panel);refresh();
 }
 $('#briefing').addEventListener('click',investigation);
 const attach=window.attachChronicle;
 const types={move:'Перемещение',search:'Поиск',repair:'Ремонт',exchange:'Обмен','resolve-search':'Выбор находки','choose-supply':'Выбор экипировки','choose-equipment-target':'Получатель экипировки','use-item':'Предмет',unbarricade:'Убрать баррикаду','resolve-attack':'Защита','play-card':'Карта убийцы','secret-step':'Тайный ход','select-hero':'Смена героя','finish-free':'Завершить ход','end-turn':'Конец хода',escape:'Отступление','skip-escape':'Остаться','clear-fear':'Снять страх',plan:'План',skill:'Навык','resolve-amulet':'Амулет'};
 window.attachChronicle=s=>{
   attach(s);
   const fork=s.report.fork;if(!fork?.points.length)return;
   const panel=document.createElement('details');panel.id='fork17';
   panel.innerHTML='<summary>Что было бы, если…</summary><p>Сыграйте заново с момента перед решением. Вы займёте место того, кто принимал решение. Остальные места займут боты. Карты сохраняют порядок, кубики бросаются заново.</p><small>Переход закроет ваше место в завершённой комнате. Оригинальный отчёт останется в истории. Доступны последние 500 решений до перезапуска, часа бездействия или заполнения памяти сервера.</small>';
   const pick=make('select','fork-point',panel);pick.setAttribute('aria-label','Решение');
   fork.points.forEach((p,i)=>{
     const a=s.report.actors.find(v=>v.id===p.piece);
     pick.add(new Option('Р'+p.round+' · '+(a?.name||'Команда')+' · '+(types[p.type]||p.type)+' · '+roomName(p.room),i));
   });
   const seek=$('#replay-step');
   const follow=()=>{const i=fork.points.findLastIndex(p=>p.step<=Number(seek.value));pick.selectedIndex=Math.max(0,i)};
   seek.addEventListener('input',follow);panel.ontoggle=()=>{if(panel.open)follow()};
   const jump=make('select','jump47',panel);
   jump.setAttribute('aria-label','Перейти к раунду');
   jump.add(new Option('К началу раунда…',''));
   for(const round of new Set(fork.points.map(p=>p.round)))jump.add(new Option('Раунд '+round,round));
   jump.onchange=()=>{if(jump.value){pick.selectedIndex=fork.points.findIndex(p=>p.round===+jump.value);pick.onchange();jump.value=''}};
   const friends=make('label','invite47',panel);
   friends.innerHTML='<input type="checkbox"> Пригласить друзей вместо ботов · начать на паузе';
   const start=btn('fork-start',panel,'Создать отдельную партию'),status=make('p','fork-status',panel);
   start.onclick=async()=>{
     start.disabled=true;
     const r=await emit('branch-game',{matchId:s.matchId,friends47:friends.firstChild.checked,key:fork.key,index:Number(pick.value),name:$('#player-name').value||'Игрок'});
     if(!r?.ok){start.disabled=false;status.textContent=r?.error||'Проверьте соединение';return}
     const auth=JSON.stringify({code:r.code,token:r.token});
     sessionStorage.setItem(sessionKey,auth);localStorage.setItem(sessionKey,auth);
     sessionStorage.removeItem('whisper-replaced-token');
     window.history.replaceState(null,'',location.pathname+'?room='+r.code);
     $('dialog#inspection')?.close();$('#companion')?.close?.();
   };
   const preview=make('p','before26',panel);
   const detail=()=>{
     const point=fork.points[Number(pick.value)];
     const e=s.report.events[point.step];
     const who=s.report.actors.find(a=>a.id===point.piece);
     preview.textContent='До решения · '+(who?.name||'Игрок')+' · '+roomName(point.room)+' · '+(e?.move?s.report.routes[e.step-1]?.route.map(roomName).join(' → '):e?.text||types[point.type]||point.type);
   };
   pick.onchange=()=>{seek.value=fork.points[Number(pick.value)].step;seek.dispatchEvent(new Event('input'));detail()};
   const again=btn('retry26',$('#view25'),'Переиграть отсюда');
   again.onclick=()=>{follow();detail();panel.open=true;start.scrollIntoView({block:'center'});start.focus({preventScroll:true})};
   panel.ontoggle=()=>{if(panel.open){follow();detail()}};
   seek.addEventListener('input',detail);
   $('#film-details').before(panel);
 };
 const observe=new MutationObserver(()=>{if(getState()?.status==='playing'&&($('#inventory .item-card:not([tabindex])')||$('#inventory .new-option')&&!$('.compare17')))bag(getState())});
 observe.observe($('#inventory'),{childList:true});
 return (old,s)=>{
   layout();
   if(s.matchId!==lastRoom||s.status!=='playing'){history=[];route=[];guesses={};omit.clear();intel.replaceChildren();shown=null;lastRoom=s.matchId}
   teach(s);arena(s);
   if(s.status!=='playing')return;
   if(isMonster()){
     if(old?.round!==s.round)omit.clear();
     for(const n of s.noises)if(!history.some(h=>h.uid===n.id)){
       history.push({id:n.roomId,uid:n.id,round:s.round});omit.delete(n.roomId);
     }
     trace();
   }else bag(s);
 };
};
