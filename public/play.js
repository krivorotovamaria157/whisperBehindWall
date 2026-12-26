'use strict';
window.installPlay=function({socket,emit,getState,me,isMonster,esc,roomById,toast,sound,canAct,pending,locateRoom,movePath,actionNoise,actionPrompt}){
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 const board=$('#manor-map'),game=$('#game'),inv=$('#inventory'),log=$('#history');
 const reduced=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const mk=(name,cls,parent)=>{const n=document.createElement(name);n.className=cls;parent.append(n);return n};
 const key='estate-control-';
 const anchor=document.createComment('history');log.before(anchor);
 $('#spectator-config').insertAdjacentHTML('beforebegin','<fieldset id="reading"><legend>Мой стол</legend></fieldset>');
 const opts=$('#reading');
 for(const [id,title,min,max,base] of [['panel','Панель, пикселей',320,510,390],['cards','Размер карт, %',80,125,100],['pieces','Фигурки, %',75,132,100]]){
   const label=mk('label','scale-row',opts);
   label.innerHTML=title+' <output></output><input type="range" min="'+min+'" max="'+max+'" id="size-'+id+'">';
   const input=label.querySelector('input');input.value=localStorage.getItem(key+id)||base;
   input.oninput=()=>{label.querySelector('output').value=input.value;game.style.setProperty('--user-'+id,input.value+(id==='panel'?'px':'%'));localStorage.setItem(key+id,input.value)};
   input.oninput();
 }
 for(const [id,title,on] of [['dock','Летопись под действиями',false],['small','Для ноутбука',false],['marks','Метки возможностей',true],['chime','Сигнал вашего хода',true],['pace','Быстрее повторные сцены',true],['weather','Погода и следы',true],['space','Акустика комнат',true]]){
   const label=mk('label','',opts);
   label.innerHTML='<input id="toggle-'+id+'" type="checkbox"> '+title;
   const check=label.firstChild;check.checked=localStorage.getItem(key+id)===null?on:localStorage.getItem(key+id)==='1';
   check.onchange=()=>{
     game.classList.toggle('use-'+id,check.checked);localStorage.setItem(key+id,check.checked?'1':'0');
     if(id==='dock'){if(check.checked)$('.action-panel').append(log);else anchor.after(log)}
   };check.onchange();
 }
 const tools=$('#orders'), names={search:'Ищи здесь',go:'Иду сюда',help:'Мне нужна помощь',danger:'Здесь опасно',item:'Нужен предмет',repair:'Я ремонтирую',meet:'Встречаемся здесь',exit:'Бежим к выходу'};
 tools.insertAdjacentHTML('afterend','<button id="signal" hidden>Сигнал</button><button id="draft" hidden>Следующий ход</button>');
 $('#map-frame').insertAdjacentHTML('beforebegin','<div id="signals" aria-live="polite" role="status"></div><div id="draft-card" hidden></div>');
 const menu=mk('dialog','atlas play-picker',document.body);
 menu.addEventListener('keydown',e=>e.stopPropagation());
 const close=()=>menu.close();
 function ask(title,content){
   menu.innerHTML='<header><h2>'+esc(title)+'</h2><button id="picker-x">Закрыть</button></header>'+content;
   $('#picker-x').onclick=close;
   if(!menu.open)menu.showModal();
 }
 const rooms=()=>MANOR.rooms.map(r=>'<option value="'+r.id+'">'+esc(r.code+' · '+r.name)+'</option>').join('');
 function ping(id,wheel=false){
   if($('#signal').hidden||!getState())return;
   const items=getState().players.filter(p=>p.role==='survivor'&&p.hp&&!p.escaped&&p.controllerId!==getState().controllerId).flatMap(p=>p.inventory.map(c=>'<option value="'+esc(c.uid)+'">'+esc(p.characterName+' · '+c.name)+'</option>'));
   const extra={keys:'Ищем ключи',ammo:'Нужны патроны',quiet:'Не шумите',block:'Я поставлю баррикаду',request:'Передайте мне'};
   const commands=wheel?['go','danger','keys','repair','help','ammo','exit','quiet'].map(k=>[k,({...names,...extra})[k]]):Object.entries({...names,...extra}).filter(([k])=>k!=='request'||items.length);
   ask('Сообщить команде','<label>Где<select id="ping-place">'+rooms()+'</select></label><div class="commands">'+commands.map(([k,v])=>'<button data-ping="'+k+'">'+v+'</button>').join('')+'</div>'+(!wheel&&items.length?'<label>Предмет для запроса<select id="ping-item">'+items.join('')+'</select></label>':'')+'<small>'+(wheel?'Другие команды и запрос предмета — в меню «Сигнал». ':'')+'Видно только союзникам в течение 20 секунд.</small>');
   menu.classList.toggle('wheel17',wheel);
   menu.onclose=()=>menu.classList.remove('wheel17');
   if(wheel)all('[data-ping]').forEach((b,i)=>{
     const angle=i*Math.PI/4;
     b.style.left=50+34*Math.sin(angle)+'%';b.style.top=50-35*Math.cos(angle)+'%';
   });
   $('#ping-place').value=id;
   all('[data-ping]').forEach(b=>b.onclick=async()=>{
     const r=await emit('map-ping',{room:$('#ping-place').value,intent:b.dataset.ping,item:$('#ping-item')?.value});
     if(r?.ok)close();else toast(r?.error);
   });
 }
 document.addEventListener('contextmenu',e=>{
   if(e.defaultPrevented||$('#signal').hidden||isMonster()||getState()?.crossroads)return;
   const node=e.target.closest('[data-seat33],[data-hero],[data-place]');
   if(!node)return;
   const id=node.dataset.place||getState()?.players.find(p=>p.role==='survivor'&&p.id===(node.dataset.seat33||node.dataset.hero))?.position;
   if(id&&roomById(id)){e.preventDefault();ping(id,true)}
 });
 $('#signal').onclick=()=>ping(me().position);
 board.addEventListener('contextmenu',e=>{const room=e.target.closest('[data-room]');if(room&&!$('#signal').hidden){e.preventDefault();ping(room.dataset.room,true)}});
 function at(room,cls){
   const r=roomById(room),n=mk('div',cls,board);n.setAttribute('aria-hidden','true');
   n.style.left=r.x*100+'%';n.style.top=r.y*100+'%';return n;
 }
 socket.on('map-ping',d=>{
   const s=getState();if(!s||s.status!=='playing'||s.matchId!==d.matchId||isMonster()||s.crossroads)return;
   const gesture=({thanks:'♡ Спасибо',yes:'✓ Согласен',wait:'Ⅱ Подожди'})[d.intent];
   let line=$('#signal-'+d.id);
   if(!line){
     line=mk('div','signal-line',$('#signals'));line.id='signal-'+d.id;
     const dot=at(d.room,'signal-dot '+d.intent);dot.textContent=gesture?.[0]||({danger:'!',search:'⌕',go:'➜',help:'✚',repair:'⚙'})[d.intent]||'◎';
      if(gesture&&!reduced())dot.animate([{scale:.4},{scale:1.28,offset:.6},{scale:1}],{duration:380});
     setTimeout(()=>{dot.remove();line.remove()},d.ttl);
     if(!d.own)sound.play('select');
   }
   if(gesture){line.textContent=d.author+' · '+gesture;return}
   line.textContent=d.author+' · '+(names[d.intent]||({keys:'Ищем ключи',quiet:'Не шумите',ammo:'Нужны патроны',block:'Я поставлю баррикаду',request:'Передайте мне · '+d.item})[d.intent])+' · '+roomById(d.room).code+(d.confirmed.length?' · ✓ '+d.confirmed.join(', '):'');
   if(d.declined?.length)line.append(' · ✕ '+d.declined.join(', '));
   if(!d.own&&!d.confirmed.includes(s.controllerName)&&!d.declined?.includes(s.controllerName)){
     const b=mk('button','',line);b.textContent='Понял';b.onclick=async()=>{const r=await emit('map-ping',{reply:d.id});if(!r?.ok)toast(r.error)};
     const no=mk('button','decline19',line);no.textContent='Не могу';no.onclick=async()=>{const r=await emit('map-ping',{reply:d.id,decline:true});if(!r?.ok)toast(r.error)};
   }
 });
 let draft,turn;
 const draftActions={move:'Перемещение',repair:'Ремонт',search:'Поиск','clear-fear':'Снять страх','use-special':'Особое действие','secret-step':'Тайный проход'};
 $('#draft').onclick=()=>{
   const s=getState(),heroes=s.players.filter(h=>s.controlledIds.includes(h.id)&&h.hp&&!h.escaped);
   ask('Следующий ход','<p>Личная заметка. Когда наступит ход героя, проверьте доступность и подтвердите действие сами.</p><label>Герой<select id="draft-person">'+heroes.map(h=>'<option value="'+esc(h.id)+'">'+esc(h.characterName)+'</option>').join('')+'</select></label><label>Действие<select id="draft-action">'+Object.entries(draftActions).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><label id="draft-where">Цель<select id="draft-to">'+rooms()+'</select></label><button id="draft-ok">Запомнить</button>');
   $('#draft-person').value=me().id;
   $('#draft-action').onchange=e=>$('#draft-where').hidden=e.target.value!=='move';
   $('#draft-ok').onclick=()=>{draft={hero:$('#draft-person').value,action:$('#draft-action').value,to:$('#draft-to').value};close();showDraft()};
 };
 function showDraft(){
   const s=getState(),line=$('#draft-card');line.hidden=!draft;
   if(!draft)return;
   const h=s.players.find(h=>h.id===draft.hero),moving=draft.action==='move';
   const ready=me()?.id===draft.hero&&s.phase==='survivors'&&!pending()&&!s.pendingSearch&&$('#actions [data-action="'+draft.action+'"]:enabled')&&(!moving||$('.reachable[data-room="'+draft.to+'"]'));
   line.innerHTML=esc(h?.characterName)+' · '+draftActions[draft.action]+(moving?' → '+roomById(draft.to).code:'')+' <button id="run-draft" '+(ready?'':'disabled')+'>'+(ready?'Проверить и выполнить':'Пока недоступно')+'</button> <button id="undo-draft">Отменить</button>';
   $('#undo-draft').onclick=()=>{draft=null;showDraft()};
   $('#run-draft').onclick=()=>{
     if(!confirm('Подтвердить действие героя?'))return;
     const b=moving?$('.reachable[data-room="'+draft.to+'"]'):$('#actions [data-action="'+draft.action+'"]:enabled');
     if(!b)return toast('Обстановка изменилась');
     draft=null;showDraft();b.click();
   };
 }
 const codes={move:'Следы',combat:'Столкновение',roar:'Бензопила',repair:'Ремонт',search:'Поиск',exchange:'Обмен',heal:'Лечение',fear:'Страх',axe:'Топор',wound:'Ранение',hunter:'Охота'};
 log.addEventListener('click',e=>{if(e.target.closest('[data-locate]'))locateRoom(e)});
 function journal(s){
   for(const node of all('.log-item[data-event]:not(.enhanced)')){
     const e=s.log.find(e=>e.id===node.dataset.event);if(!e)continue;
     node.classList.add('enhanced');
     const actor=s.players.find(h=>h.id===e.actorId||(['hunter','hunt','reveal'].includes(e.sound)&&h.role==='monster'));
     if(actor?.character&&/^[a-z]+$/.test(actor.character)){
       const img=new Image();img.src='/assets/official/'+actor.character+'.webp';img.alt=actor.characterName;node.prepend(img);
     }
     if(e.room){
       const b=mk('button','log-spot',node);b.dataset.locate=e.room;b.textContent=(codes[e.sound]||'Карта')+' · '+roomById(e.room).code;b.title='Показать место события';
     }
   }
 }
 let dragging;
 function give(uid,id){return inv.querySelector('[data-give="'+CSS.escape(uid)+'"][data-recipient="'+CSS.escape(id)+'"]:enabled')}
 const findCard=uid=>me()?.inventory?.find(c=>c.uid===uid);
 const dropTarget=e=>e.target.closest('[data-drag],[data-pointer-item],[data-piece]');
 function clearDrag(){dragging=null;all('.drop-ready').forEach(n=>n.classList.remove('drop-ready'))}
 inv.addEventListener('dragstart',e=>{
   const el=dropTarget(e);if(!el)return;
   dragging=el.dataset.drag||el.dataset.pointerItem;
   for(const p of all('.map-room [data-piece]'))if(give(dragging,p.dataset.piece))p.classList.add('drop-ready');
   for(const n of all('#inventory [data-drag],#inventory [data-pointer-item]')){
     if(findCard(dragging)?.kind==='ammo'&&findCard(n.dataset.drag||n.dataset.pointerItem)?.kind==='revolver')n.classList.add('drop-ready');
   }
 });
 document.addEventListener('dragend',clearDrag);
 game.addEventListener('dragover',e=>{if(dragging&&dropTarget(e)?.matches('.drop-ready'))e.preventDefault()});
 game.addEventListener('drop',e=>{
   const el=dropTarget(e);
   if(!dragging||!el?.matches('.drop-ready')||dragging!==e.dataTransfer.getData('application/x-manor-item'))return;
   e.preventDefault();e.stopPropagation();
   const uid=dragging;clearDrag();
   if(el.dataset.piece){give(uid,el.dataset.piece)?.click();return}
   const defense=$('[data-action="defense:'+CSS.escape(uid)+'"]:enabled');
   if(defense){defense.focus();defense.scrollIntoView({block:'center'});toast('Для выстрела подтвердите защиту револьвером.')}
   else{
     const slot=inv.querySelector('[data-drag="'+CSS.escape(uid)+'"]');
     if(slot)slot.classList.add('prepared');
     el.classList.add('prepared');sound.play('exchange');
     toast('Револьвер готов. Патроны расходуются только при защите.');
   }
 },true);
 function bag(){
   const p=me();if(!p?.inventory||isMonster())return;
   for(const el of all('#inventory .item-card[data-pointer-item]')){
     const c=findCard(el.dataset.pointerItem);if(!c||el.querySelector('.uses'))continue;
     const count=p.inventory.filter(i=>i.kind==='ammo').length;
     const n=mk('small','uses',el.querySelector('.item-copy'));
     n.textContent=c.kind==='revolver'?'Патроны · '+count:c.kind==='ammo'?(p.inventory.some(i=>i.kind==='revolver')?'1 выстрел · готово':'1 выстрел · нужен револьвер'):c.kind==='sword'?'Остаётся · убийца берёт карту':c.persistent||['passive','permanent'].includes(c.action)?'Остаётся у героя':c.kind==='key'?'Ключ для выхода':'Одно применение';
   }
 }
 new MutationObserver(()=>{bag();showDraft()}).observe(inv,{childList:true});
 function hints(s){
   if(!s||s.status!=='playing'||s.editor){all('.tactical').forEach(n=>n.remove());return;}
   const p=me();if(!p?.position)return;
   for(const node of all('.map-room')){
     const id=node.dataset.room;
     const danger=!isMonster()&&s.killerPosition===id;
     const ally=!isMonster()&&s.players.some(h=>h.role==='survivor'&&h.id!==p.id&&h.hp&&!h.escaped&&h.position===id);
     const passage=!isMonster()&&(p.character==='sofia'||p.inventory.some(c=>c.kind==='lantern'))&&MANOR.passageExits[p.position]?.includes(id);
     const use=!isMonster()&&(id===p.position&&!!$('#inventory [data-item]:enabled')||id==='s1'&&!s.radio.complete&&p.inventory.some(c=>c.kind==='toolbox'));
     const noise=node.querySelector('.noise-warning')||id===p.position&&!!$('#actions .action-btn:enabled .noise-warning');
     const marks=[[danger,'!','Убийца здесь','risk'],[passage,'⇆','Выход тайного прохода','shortcut'],[ally,'♟','Союзник','friend'],[use,'◆','Предмет','gear'],[noise,'▲','Возможен шум','loud'],[node.matches('.reachable'),'•','Доступная цель','safe']];
     let spot=node.querySelector('.tactical');if(!spot)spot=mk('span','tactical',node.querySelector('.room-name'));
     spot.innerHTML=marks.filter(m=>m[0]).map(([,v,title,c])=>'<i title="'+title+'" class="'+c+'">'+v+'</i>').join('');
   }
 }
 let raf;
 const refresh=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{const s=getState();if(s?.status==='playing'){hints(s);showDraft()}})};
 new MutationObserver(refresh).observe($('#map-rooms'),{childList:true});
 new MutationObserver(refresh).observe($('#actions'),{childList:true});
 const title=document.title;
 let blink;
 function stopBlink(){clearInterval(blink);document.title=title}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)stopBlink()});
 $('#toggle-chime').addEventListener('change',stopBlink);

 return (old,s)=>{
   const live=s.status==='playing'&&!s.editor;
   if(!live||old?.matchId!==s.matchId){
     draft=null;turn=null;menu.close();$('#signals').replaceChildren();all('.signal-dot').forEach(n=>n.remove());document.title=title;
   }
   game.dataset.side=isMonster()?'hunter':'team';
   $('#signal').hidden=!live||s.spectator||isMonster()||!!s.crossroads;
   $('#draft').hidden=!live||isMonster()||!me()?.hp||!!me()?.escaped;
   showDraft();if(!live)all('.tactical').forEach(n=>n.remove());if(s.status==='lobby'){stopBlink();return}
   journal(s);bag();refresh();
   const next=live&&!s.paused&&actionPrompt(me(),canAct()).mine?[s.round,s.phase,s.youId,s.pendingAttack?.currentTargetId||'',s.pendingSearch?.uid||''].join('-'):'';
   if(next&&next!==turn&&turn!==null&&game.classList.contains('use-chime')){
     sound.play('ready');
     stopBlink();
     if(document.hidden){
       document.title='Ваш ход · '+title;
       if(!reduced())blink=setInterval(()=>{document.title=document.title===title?'Ваш ход · '+title:title},1100);
     }
     const id=isMonster()?'killer':s.pendingAttack?.currentTargetId||s.youId;
     const piece=board.querySelector('.map-room [data-piece="'+CSS.escape(id)+'"]');
     if(piece&&!reduced()){piece.classList.add('flagTurn32');setTimeout(()=>piece.classList.remove('flagTurn32'),1800)}
     const label=$('#action-heading');if(label&&!reduced())label.animate([{filter:'brightness(1.6)'},{filter:'none'}],{duration:900});
   }
   if(!next)stopBlink();
   turn=next;
 };
};
