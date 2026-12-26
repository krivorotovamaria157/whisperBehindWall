'use strict';
window.installEdition=function({actionNoise,itemNoise,socket,emit,getState,isMonster,me,esc,roomById,toast,sessionKey,sound,walkFrames,pending}){
 const $=sel=>document.querySelector(sel);
 const board=$('#manor-map'),view=$('#map-viewport'),actions=$('#actions');
 const roomName=id=>roomById(id).code+' · '+roomById(id).name;
 const tasks={search:'Обыскать',repair:'Ремонт',meet:'Собраться',guard:'Охранять',heal:'Лечение',break:'Разобрать баррикаду',map:'Взять план при раздаче',exit:'К выходу'};
 const colors=['#90ffe5','#ffce75','#efa6ff'];
 const xy=id=>[roomById(id).x*413,roomById(id).y*320];
 const still=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const trials={
   walk43:['1 · Перемещение','Анной из Холла в Галерею К2.'],
   find43:['2 · Обыск','В К2 найдите топор и оставьте его.'],
   pair39:['3 · Обмен','Передайте патроны от Анны Уильяму.'],
   wall39:['4 · Взаперти','Поставьте баррикаду у Холла.'],
   axe39:['Прорубить путь','Снимите доски топором, сохранив основное действие.'],
   guard43:['5 · Защита','Выберите меч при столкновении с Призраком.'],
   tunnel39:['6 · Сквозь стену','Пройдите из С1 в З2 с фонарём.'],

   radio:['7 · Последний импульс','Установите две шестерёнки за раунд. У Анны есть ящик.'],gate:['8 · Пять ключей','Соберите всех в Холле за один раунд и дождитесь начала следующего.'],garden:['Тайный выход','У команды есть план. Найдите путь в Сад за один раунд.'],saw43:['Мясник · бензопила','Оплатите усиление и раните жертву в К2.'],
   flight43:['Призрак · полёт','Летите через К2 в К5 и вызовите страх.'],
   trace43:['Маньяк · чутьё','Проверьте соседние К1 и К2.'],
   aid:['Полевой врач','Помогите раненой Анне аптечкой Марко в первом раунде.']};
 $('#training').insertAdjacentHTML('afterend','<button id="trials">Обучение и испытания</button>');
 $('#strategy').insertAdjacentHTML('afterend','<button id="orders" hidden>Общий план</button><button id="act-here" hidden>На месте</button>');
 $('#map-frame').insertAdjacentHTML('beforebegin','<div id="mission" hidden role="status"></div><div id="duties" hidden></div>');
 document.body.insertAdjacentHTML('beforeend','<dialog class="atlas" id="brief" aria-labelledby="brief-name"><header><h2 id="brief-name"></h2><button id="dismiss">Закрыть</button></header><section></section></dialog><div id="local-actions" class="atlas" hidden></div>');
 const modal=$('#brief'),page=$('#brief section'),menu=$('#local-actions');
 $('#dismiss').onclick=()=>modal.close();
 function show(title,content){
   $('#brief-name').textContent=title;page.innerHTML=content;
   if(!modal.open)modal.showModal();
 }
 $('#trials').onclick=()=>{
   show('Обучение и испытания','<p>Пройдите восемь уроков по порядку или выберите охоту за любого из трёх убийц. Каждый урок — отдельная партия с ботом. Прогресс хранится на этом устройстве.</p>'+Object.entries(trials).map(([id,[title,body]])=>'<button class="scenario" data-trial="'+id+'"><strong>'+(localStorage.getItem('trial-'+id)?'✓ ':'')+title+'</strong>'+body+'</button>').join('')+'<p role="alert" id="trial-error"></p>');
   for(const b of page.querySelectorAll('button'))b.onclick=async()=>{
     sound.unlock();
     page.querySelectorAll('button').forEach(el=>el.disabled=true);
     const result=await emit('create-trial',{id:b.dataset.trial,name:$('#player-name').value.trim()||'Практика'});
     if(!result?.ok){$('#trial-error').textContent=result?.error||'Нет связи';page.querySelectorAll('button').forEach(el=>el.disabled=false);return;}
     const saved=JSON.stringify({code:result.code,token:result.token});
     localStorage.setItem(sessionKey,saved);sessionStorage.setItem(sessionKey,saved);modal.close();
   };
   window.course49(page,trials);
 };
 const art=new Image();art.className='painting';art.alt='Ночной особняк и сад';art.src='/assets/estate.png';
 board.querySelector('.floorprint').after(art);
 const pref=$('#pref-art');
 function style(){document.body.classList.toggle('painted',pref.checked&&art.naturalWidth>0);}
 pref.checked=localStorage.getItem('estate-art')!=='off';
 pref.onchange=()=>{localStorage.setItem('estate-art',pref.checked?'on':'off');style();};
 art.onload=style;style();
 $('#pref-print').addEventListener('change',()=>{pref.checked=false;pref.onchange();});
 const pawns=$('#pref-pawns');
 pawns.checked=localStorage.getItem('estate-pawns')!=='off';
 pawns.onchange=()=>{document.body.classList.toggle('pawns',pawns.checked);localStorage.setItem('estate-pawns',pawns.checked?'on':'off');};
 pawns.onchange();
 const overlay=document.createElementNS('http://www.w3.org/2000/svg','svg');
 overlay.setAttribute('viewBox','0 0 413 320');overlay.id='team-ink';overlay.setAttribute('aria-hidden','true');board.append(overlay);
 function trace(path,color){
   const pts=path.flatMap((id,i)=>i?walkFrames([path[i-1],id],xy(path[i-1]),xy(id),1,1)?.points.slice(1)||[xy(id)]:[xy(id)]);
   const [x,y]=xy(path.at(-1));
   return '<polyline stroke="'+color+'" stroke-width="2" fill="none" stroke-dasharray="4 2" points="'+pts.join(' ')+'"/><circle cx="'+x+'" cy="'+y+'" r="13" stroke="'+color+'" fill="none"/>';
 }
 function members(s){return s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped);}
 function plans(s){
   const enabled=s.status==='playing'&&!isMonster()&&!s.crossroads&&!s.editor;
   $('#orders').hidden=!enabled;
   const roster=enabled?members(s):[];
   const notes=[];
   overlay.innerHTML=roster.map((p,i)=>{
     const future=s.nextTasks?.[p.id],order=s.tasks?.[p.id];
     if(future)notes.push('<button style="color:'+colors[i]+'" data-duty="'+p.id+'" data-next>Р'+(s.round+1)+' · '+esc(p.characterName.split(' ')[0])+' · '+tasks[future.task]+' → '+roomById(future.path.at(-1)).code+'</button>');
     const ink=future?'<g opacity=".68">'+trace(future.path,colors[i]).replace('4 2','1 3')+'</g>':'';
     if(!order)return ink;
     notes.push('<button style="color:'+colors[i]+'" data-duty="'+p.id+'">'+esc(p.characterName.split(' ')[0])+' · '+tasks[order.task]+' → '+roomById(order.path.at(-1)).code+'</button>');
     return ink+trace(order.path,colors[i]);
   }).join('');
   $('#duties').innerHTML=notes.join('');$('#duties').hidden=!notes.length;
 }
 socket.on('task-board',d=>{
   const s=getState();if(!s||s.matchId!==d.matchId||s.crossroads||isMonster())return;
   s.tasks=d.tasks;s.nextTasks=d.nextTasks;plans(s);
   if(modal.open&&$('#who-plans'))$('#current-orders').innerHTML=orders(s);
 });
 function orders(s){
   return members(s).map(h=>{
     const t=s.tasks?.[h.id],later=s.nextTasks?.[h.id];
     return '<p>'+esc(h.characterName)+' · '+(t?tasks[t.task]+' · '+t.path.map(id=>roomById(id).code).join(' → ')+' · '+esc(t.author):'Нет задания')+(later?'<br>Р'+(s.round+1)+' · '+tasks[later.task]+' · '+later.path.map(id=>roomById(id).code).join(' → ')+' · '+esc(later.author):'')+'</p>';
   }).join('');
 }
 function plan(id,next=false){
   const s=getState();if(!s||s.crossroads||isMonster())return;
   const list=members(s);
   show('Общий план','<div id="current-orders">'+orders(s)+'</div><label>Герой<select id="who-plans">'+list.map(p=>'<option value="'+p.id+'">'+esc(p.characterName)+'</option>').join('')+'</select></label><label>Раунд<select id="order-round"><option>Текущий</option><option>Следующий</option></select></label><label>Задача<select id="job">'+Object.entries(tasks).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><small>Нажимайте соседние комнаты по порядку. Маршрут виден выжившим и служит ориентиром для ботов.</small><div class="sketch"><svg viewBox="0 0 413 320"></svg>'+MANOR.rooms.map(r=>'<button data-way="'+r.id+'" title="'+r.name+'" style="left:'+r.x*100+'%;top:'+r.y*100+'%">'+r.code+'</button>').join('')+'</div><p id="steps"></p><button id="undo-way">Назад</button> <button id="publish-way">Назначить</button> <button id="erase-way">Снять задачу</button><p id="plan-error" role="alert"></p>');
   let route;
   const who=$('#who-plans');
   if(list.some(h=>h.id===id))who.value=id;
   const render=()=>{
     $('#steps').textContent=route.map(roomName).join(' → ')+($('#job').value==='map'?' · План здания встречается в экипировке, в колоде поиска его нет.':'');
     $('.sketch svg').innerHTML=trace(route,'#ffe79d');
     const at=route.at(-1);
     for(const b of page.querySelectorAll('[data-way]')){
       const to=b.dataset.way,wall=s.barricades.includes([at,to].sort().join('|'));
       b.disabled=!(MANOR.neighbors[at].includes(to)||MANOR.passageExits[at]?.includes(to))||route.length===15;
       b.classList.toggle('blocked',!b.disabled&&wall);b.title=roomName(to)+(wall?' · баррикада':'');
       b.onclick=()=>{route.push(to);render();};
     }
   };
   $('#job').onchange=render;
   const when=$('#order-round');when.selectedIndex=next?1:0;
   when.onchange=who.onchange=()=>{
     const now=s.tasks?.[who.value],order=when.selectedIndex?s.nextTasks?.[who.value]:now;
     const start=list.find(h=>h.id===who.value).position;
     route=order?[...order.path]:[when.selectedIndex?now?.path.at(-1)||start:start];
     $('#job').value=order?.task||'search';render();
   };who.onchange();
   $('#undo-way').onclick=()=>{if(route.length>1)route.pop();render();};
   const send=async task=>{
     const r=await emit('assign-task',{task,hero:who.value,path:route,next:!!when.selectedIndex,round:s.round});
     if(r?.ok)modal.close();else if($('#plan-error'))$('#plan-error').textContent=r?.error||'Нет ответа';
   };
   $('#publish-way').onclick=()=>send($('#job').value);
   $('#erase-way').onclick=()=>send('clear');
 }
 $('#orders').onclick=()=>plan(me()?.id);
 $('#duties').onclick=e=>{if(e.target.dataset.duty)plan(e.target.dataset.duty,e.target.hasAttribute('data-next'));};

 let openAfterSwitch;
 function hideMenu(){menu.hidden=true;}
 function contextMenu(anchor){
   const s=getState(),p=me();if(!p||s.status!=='playing'||s.editor)return;
   if(s.paused)return;
   const box=anchor.getBoundingClientRect();
   menu.replaceChildren();
   const title=document.createElement('strong');title.textContent=p.characterName+' · '+roomName(p.position);menu.append(title);
   const options=[...(isMonster()&&!s.pendingHandDiscard?document.querySelectorAll('#killer-hand .killer-card:enabled'):[]),...actions.querySelectorAll('button[data-action]:enabled'),...document.querySelectorAll('#inventory [data-item]:enabled,#inventory [data-give]:enabled')];
   const button=(label,fn)=>{
     const el=document.createElement('button');el.textContent=label;el.onclick=()=>{hideMenu();fn();};menu.append(el);
   };
   for(const node of options){
     if(node.dataset.action==='use-special'&&options.some(n=>n.dataset.item))continue;
     const label=node.dataset.item||node.dataset.give;
     const item=p.inventory?.find(c=>c.uid===label);
     const clone=node.cloneNode(true);
     clone.querySelectorAll('small,kbd,svg').forEach(el=>el.remove());
     if(node.dataset.action==='finish-free'||node.dataset.action==='end-turn')menu.append(document.createElement('hr'));
     button((item?item.name+' · ':'')+clone.textContent.trim(),()=>{
       if(!node.isConnected||node.disabled)return;
       node.click();
       if($('#choice-panels').textContent.trim()){
         if($('#game').classList.contains('map-only'))$('#sheet').click();
         $('#choice-panels').scrollIntoView({block:'nearest'});
       }
     });
     const action=menu.lastElementChild;
     action.source25=node;
      action.className=item?'tool18':'act18';
     const type=node.dataset.action||'';
     const noise=node.dataset.give?'':item?itemNoise(item):actionNoise(type);
     const cost=node.dataset.give?'Передача · доп.':item?item.action==='free'?'Дополнительное':'Основное':
       isMonster()?['move','search'].includes(type)?'1 действие':'':type==='secret-step'&&p.character==='sofia'&&p.inventory.some(c=>c.kind==='lantern')?'Дополнительное':
       ['move','search','repair','unbarricade','clear-fear','secret-step'].includes(type)?'Основное':'';
     if(cost||noise){
       const meta=document.createElement('small');meta.className='cost21'+(noise?' loud':'');
       meta.textContent=[cost,noise?'▲ '+noise:cost&&!isMonster()?'Тихо':''].filter(Boolean).join(' · ');
       action.append(meta);
     }
     if(node.querySelector('svg'))action.prepend(node.querySelector('svg').cloneNode(true));
     if(node.querySelector('small')){
       const hint=document.createElement('small');hint.textContent=node.querySelector('small').textContent;action.append(hint);
     }
   }
    if(!$('#plan32').hidden){
      button('◇ Прогноз хода',()=>$('#plan32').click());
      menu.lastElementChild.source25=$('#plan32');
      menu.lastElementChild.className='planLink32';
    }
    if(!isMonster()&&!s.spectator){
     button('Рюкзак',()=>board.open44('bag'));
     button('Побег',()=>board.open44('goals'));
   }
   button('К панели действий',()=>$('#game').classList.contains('map-only')?$('#sheet').click():$('.action-panel').scrollIntoView({block:'start'}));
   button('Закрыть',hideMenu);
   menu.classList.remove('orbit25');
   const choices=Array.from(menu.querySelectorAll('button'));
   menu.classList.remove('small44');
   if(anchor.matches('.token,[data-place]')&&choices.length>2&&innerWidth>=348&&innerHeight>=382){
     menu.classList.add('orbit25');
     const small=innerWidth<510||innerHeight<450;
     menu.classList.toggle('small44',small);
     const items=choices.slice(0,-2),size=small?5:7;
     let offset=0;
     const more=document.createElement('button');
     if(items.length>size)menu.insertBefore(more,choices.at(-2));
     const arrange=()=>{
       items.forEach((b,i)=>b.hidden=i<offset||i>=offset+size);
       const ring=items.slice(offset,offset+size);
       if(more.isConnected){more.textContent='Ещё · '+(1+offset/size)+'/'+Math.ceil(items.length/size);ring.push(more)}
       ring.forEach((b,i)=>{
       b.classList.add("act18");
       const a=2*Math.PI*i/ring.length;
       b.style.setProperty('--x',Math.round(Math.sin(a)*(small?116:165))+'px');
       b.style.setProperty('--y',Math.round(-Math.cos(a)*(small?123:147))+'px');
       b.title=b.source25?.title||b.textContent;
       });
     };
     more.onclick=()=>{offset=offset+size>=items.length?0:offset+size;arrange();items[offset].focus({preventScroll:true})};arrange();
     menu.hidden=false;
     menu.style.left=Math.max(small?173:238,Math.min(innerWidth-(small?173:238),box.left+box.width/2))+'px';
     menu.style.top=Math.max(small?182:202,Math.min(innerHeight-(small?182:202),box.top+box.height/2))+'px';
     choices[0].focus({preventScroll:true});return;
   }
   menu.hidden=false;menu.style.left=Math.max(6,Math.min(innerWidth-menu.offsetWidth-6,box.right+4))+'px';
   menu.style.top=Math.max(6,Math.min(innerHeight-menu.offsetHeight-6,box.top-22))+'px';
   menu.querySelector('button').focus({preventScroll:true});
 }
 board.radial44=anchor=>{if(anchor&&!pending()&&!getState()?.spectator)contextMenu(anchor)};
 $('#act-here').onclick=e=>contextMenu(e.currentTarget);
 document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))hideMenu();},true);
 document.addEventListener('keydown',e=>{
   if(!menu.hidden||modal.open){
     if(!menu.hidden&&['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.key)){
       const list=[...menu.querySelectorAll('button:not([hidden])')];
       const delta=e.shiftKey||['ArrowUp','ArrowLeft'].includes(e.key)?-1:1;
       list[(list.indexOf(document.activeElement)+delta+list.length)%list.length]?.focus({preventScroll:true});
       e.preventDefault();
     }
     if(e.key==='Escape')hideMenu();
     e.stopImmediatePropagation();
   }
 },true);
 board.addEventListener('click',e=>{
   const current=e.target.closest('.map-room.current:not(.reachable)');
   const piece=e.target.closest('[data-piece]')?.dataset.piece;
   const s=getState();
   if(current&&piece&&piece!==s.youId&&s.controlledIds?.includes(piece)&&!pending()&&!board.classList.contains('planning')){
     const tab=[...document.querySelectorAll('#identity-card [data-hero]:enabled')].find(el=>el.dataset.hero===piece);
     if(tab){
       e.preventDefault();e.stopPropagation();
       openAfterSwitch=piece;tab.click();return;
     }
   }
   const token=e.target.closest('.token[data-piece]')||current?.querySelector(isMonster()?'.killer-token':'.token.self');
   if(!token||!token.matches('.self,.killer-token')||pending()||board.classList.contains('planning')||token.matches('.killer-token')!==isMonster())return;
   e.preventDefault();e.stopPropagation();contextMenu(token);
 },true);
 const panel=$('.action-panel');
 board.closest('#map-frame').insertAdjacentHTML('beforebegin','<div class="pocket-tools"><button id="wide">Карта на весь экран</button><button id="sheet">Действия ↑</button></div>');
 panel.insertAdjacentHTML('afterbegin','<button id="fold">К карте ↓</button>');
 function fold(){panel.classList.remove('sheet-open');}
 $('#sheet').onclick=()=>{panel.classList.add('sheet-open');panel.scrollTop=0;};
 $('#fold').onclick=fold;
 $('#wide').onclick=()=>{
   const wide=$('#game').classList.toggle('map-only');
   $('#wide').textContent=wide?'Вернуться к партии':'Карта на весь экран';
   if(!wide)fold();
 };
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')){fold();if($('#game').classList.contains('map-only'))$('#wide').click();}});
 panel.addEventListener('click',e=>{if(e.target.closest('[data-action],[data-item],[data-card],[data-show-targets]'))requestAnimationFrame(()=>{if(pending())fold();});});
 let distance=0;
 const spread=e=>Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
 view.addEventListener('touchstart',e=>{if(e.touches.length===2)distance=spread(e);},{passive:true});
 view.addEventListener('touchmove',e=>{
   if(!distance||e.touches.length!==2)return;
   if(e.cancelable)e.preventDefault();
   const ratio=spread(e)/distance;
   if(ratio>1.17||ratio<.83){
     if((ratio>1)!==view.classList.contains('is-zoomed'))$('#map-zoom').click();
     distance=0;
   }
 },{passive:false});
 view.addEventListener('touchend',()=>distance=0,{passive:true});
 let hold,suppress=0;
 panel.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='touch')return;
   const card=e.target.closest('.item-card,.killer-card');if(!card)return;
   clearTimeout(hold);
   hold=setTimeout(()=>{
     suppress=Date.now()+650;
     const detail=card.querySelector('.inspect-item');
     if(detail)detail.click();
     else show(card.querySelector('strong').textContent,window.engrave(card.dataset.kind)+'<p>'+esc(card.querySelector('small').textContent)+'</p>');
   },540);
 });
 for(const type of ['pointerup','pointercancel','pointermove'])panel.addEventListener(type,()=>clearTimeout(hold));
 panel.addEventListener('click',e=>{if(e.isTrusted&&Date.now()<suppress){e.preventDefault();e.stopImmediatePropagation();}},true);
 function layout(){
   const s=getState();if(!s||s.status!=='playing')return;
   const regular=['survivors','monster'].includes(s.phase)&&!s.pendingSearch&&!s.pendingAttack&&!s.awaitingAmulet&&actions.querySelector('[data-action="move"]');
   actions.classList.toggle('turn-grid',!!regular);
   actions.querySelectorAll('.group-label').forEach(n=>n.remove());
   if(!regular)return;
   const label=(title,node)=>{
     const l=document.createElement('div');l.className='group-label';l.textContent=title;node.before(l);
   };
   const end=actions.querySelector('[data-action="finish-free"],[data-action="end-turn"]');
   const extra=actions.querySelector('[data-action^="give-key:"],[data-action^="loot:"]');
   const portal=actions.querySelector('[data-action="secret-step"]');
   const free=portal&&me()?.character==='sofia'&&me().inventory?.some(c=>c.kind==='lantern');
   label(isMonster()?'Действия · осталось '+s.killerActions:me()?.acted?'Основное действие выполнено':'Основное действие',actions.firstElementChild);
   if(free)actions.append(portal);
   if(extra||free)label('Дополнительные',extra||portal);
   if(end)actions.append(end);
 }
 function update(old,s){
   hideMenu();plans(s);
   if(openAfterSwitch===s.youId){
     const token=board.querySelector('.token.self');
     if(token)contextMenu(token);
   }
   openAfterSwitch=null;
   const live=s.status==='playing';
   if(!live){fold();$('#game').classList.remove('map-only');$('#wide').textContent='Карта на весь экран';}
   if(modal.open&&(!live||s.matchId!==old?.matchId))modal.close();
   $('#act-here').hidden=!live||!!s.editor;
   const t=s.trial;
   $('#mission').hidden=!t;
   if(t){
     $('#mission').textContent=t.title+' · '+(t.result==='won'?'Задача выполнена':t.result==='lost'?'Срок истёк':t.goal);
     if(t.result==='won')localStorage.setItem('trial-'+t.id,'1');
     if(t.result&&t.result!==old?.trial?.result)toast($('#mission').textContent);
   }
   if(!live)return;
   layout();
   const p=me(),r=roomById(p?.position);
   board.classList.toggle('torchlight',!!p?.inventory?.some(c=>c.kind==='lantern'));
   if(r)board.style.setProperty('--light',r.x*100+'% '+r.y*100+'%');
   if(still()||!old||s.matchId!==old.matchId)return;
   for(const hero of s.players){
     if(old.players.find(h=>h.id===hero.id)?.hp>hero.hp){
       const model=board.querySelector('[data-piece="'+CSS.escape(hero.id)+'"] .model');
       model?.animate([{rotate:'0deg'},{rotate:'-24deg',filter:'sepia(1) saturate(8)'},{rotate:'9deg'},{rotate:'0deg'}],{duration:760});
     }
   }
   const events=s.log.filter(e=>!old.log.some(prev=>prev.id===e.id));
   for(const entry of events){
     const id=entry.actorId;
     const h=id&&s.players.find(h=>h.id===id);
     if(h?.position&&entry.sound&&entry.sound!=='move')animateAction(h.position,entry.sound,h.id);
     if(entry.sound==='roar'&&s.killerPosition)animateAction(s.killerPosition,'roar','killer');
     if(entry.sound==='combat'&&s.lastCombat){
       const c=s.lastCombat;
       const target=s.players.find(h=>h.characterName===c.target);
       const weapon=c.used?.join(' ')||'';
       const site=target?.position||s.killerPosition;
       if(site)animateAction(site,/Револьвер/.test(weapon)?'revolver':/меч/i.test(weapon)?'sword':/Топор/i.test(weapon)?'axe':s.killerCharacter,target?.id);
     }
   }
 }
 function animateAction(id,kind,actor){
   const location=roomById(id);if(!location)return;
   const flash=document.createElement('div');flash.className='vignette '+kind;
   flash.setAttribute('aria-hidden','true');
   flash.style.left=location.x*100+'%';flash.style.top=location.y*100+'%';
   const symbol={repair:'toolbox',heal:'bandage',search:'methodical',exchange:'key',calm:'sedative',butcher:'roar',ghost:'soul',maniac:'shortSword'}[kind]||kind;
   flash.innerHTML='<i></i>'+window.engrave(symbol)+'<em></em>';
   board.append(flash);setTimeout(()=>flash.remove(),1350);
   const pawn=actor&&board.querySelector('[data-piece="'+CSS.escape(actor)+'"] .model');
   if(pawn)pawn.animate([{translate:'-50% 0'},{translate:'-50% -5px'},{translate:'-50% 0'}],{duration:540,easing:'ease-out'});
 }
 return {update,layout,hideMenu};
};
