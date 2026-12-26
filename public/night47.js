'use strict';
window.install47=({getState,me,emit,socket,movePath,roomById,esc,isMonster,sound,toast,showRules})=>{
 const $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q));
 const board=$('#manor-map'),dock=$('#dock43'),actions=$('#actions');
 const roomName=id=>roomById(id)?.code+' · '+roomById(id)?.name;
 const tasks={'':'Свободно',move:'Переход',search:'Поиск',repair:'Ремонт',meet:'Встреча',escape:'Побег'};
 const prefs=k=>localStorage.getItem('whisper47-'+k)==='1';
 const motion=()=>!document.body.matches('.economy,.still-manor')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!$('#game').classList.contains('still34');
 const options=(pairs,key)=>pairs.map(([v,label])=>'<option value="'+esc(v)+'" '+(key===v?'selected':'')+'>'+esc(label)+'</option>').join('');
 const panel=(id,tag='aside')=>{
   const n=document.createElement(tag);n.id=id;n.className='panel47';document.body.append(n);n.hidden=true;return n;
 };
 const wait=panel('wait47'),summary=panel('summary47'),scene=panel('scene47','dialog'),event=panel('event47'),hand=panel('hand47','dialog');
 let resume=false,last,trail,timer,fade,draft={},focus,match;
 const close=dialog=>{dialog.close();dialog.hidden=true;dialog.replaceChildren()};
 for(const d of [scene,hand])d.oncancel=()=>close(d);
 function clear(){
   close(scene);close(hand);summary.hidden=event.hidden=wait.hidden=true;
   last=null;trail?.remove();trail=null;draft={};focus=null;match=null;sound.story47(null);
 }
 const risk=(s,h,route)=>{
   if(!route?.length)return '';
   const danger=s.killerPosition,near=danger&&movePath(route.at(-1),danger,1,true).length;
   return [route.length===4&&h.character==='william'&&!s.flare?'Третий шаг создаст шум.':'',
      danger&&route.slice(1).includes(danger)?'Маршрут проходит через убийцу.':near?'Убийца в соседней локации.':
      !danger&&route.at(-1)===s.lastKnownKillerPosition?'Здесь в последний раз видели убийцу.':''].filter(Boolean).join(' ');
 };
 function guard(type,data){
   if(type!=='move'||!prefs('warn')||isMonster()||!me())return true;
   const h=me(),msg=risk(getState(),h,data.route||movePath(h.position,data.roomId,3));
   return !msg||confirm(roomName(data.roomId)+' · '+msg+' Продолжить?');
 }
 function strategy(s){
   const team=s.players.filter(p=>p.role==='survivor'&&p.hp&&!p.escaped);
   const own=team.filter(p=>s.controlledIds.includes(p.id));
   const h=own.find(p=>p.id===focus)||own.find(p=>p.id===s.youId)||own[0];
   const plan=p=>s.plans47?.[p.id]?.filter(t=>t.round>=s.round)||[];
   const shared=team.map(p=>'<p><b>'+esc(p.characterName)+'</b><br>'+ (plan(p).map(t=>'Р'+t.round+' · '+tasks[t.task]+' · '+roomById(t.room).code).join('<br>')||'План не задан')+'</p>').join('');
   if(!h)return shared;
   focus=h.id;
   const steps=draft[h.id]??=Array.from({length:3},(_,i)=>({...plan(h).find(t=>t.round===s.round+i)}));
   let start=h.position;
   const rows=steps.map((t,i)=>{
     const round=s.round+i,task=t.task||'',where=t.room||start;
     const path=movePath(start,where,h.character==='william'?3:2);
     let warning='';
     if(task==='repair'&&where!=='s1')warning='Передатчик в С1';
     else if(task==='repair'&&(s.radio.complete||(!i&&s.radio.repairedThisRound)||team.some(p=>p!==h&&plan(p).some(a=>a.round===round&&a.task==='repair'))))warning='Проверьте доступность ремонта и планы команды';
     else if(task==='search'&&!roomById(where).search)warning='Здесь нет поиска';
     else if(task&&!path.length)warning='За один обычный переход не дойти';
     else if(task&&where!==start&&['repair','search'].includes(task))warning='Заранее выделите ход на переход';
     else if(task&&!i&&h.acted)warning='Основное действие потрачено';
     else if(task)warning=risk(s,h,path);
     if(task)start=where;
     return '<fieldset><legend>Раунд '+round+'</legend><select data-task47="'+i+'" aria-label="Задача">'+options(Object.entries(tasks),task)+'</select><select data-room47="'+i+'" aria-label="Цель">'+options(MANOR.rooms.map(r=>[r.id,roomName(r.id)]),where)+'</select>'+(warning?'<small>'+warning+'</small>':'')+'</fieldset>';
   }).join('');
   return '<section class="plan47"><p>Только для команды · действия выполняются вручную</p><select aria-label="Чей план" id="hero47">'+options(own.map(p=>[p.id,p.characterName]),h.id)+'</select>'+rows+'<button id="save47">Поделиться планом</button>'+shared+'</section>';
 }
 board.pages47=(tab,s,h)=>{
   if(tab==='plan47'&&s.orders45&&!s.spectator)return strategy(s);
   if(tab!=='coach47')return '';
   const info=all('#actions .action-btn').map(n=>'<li><b>'+(n.disabled?'Недоступно · ':'')+esc(n.querySelector('span')?.firstChild?.textContent||n.dataset.action)+'</b><br>'+esc(n.querySelector('small')?.textContent)+'</li>').join('');
   const has=k=>h.inventory?.some(c=>c.kind===k);
   const tip=s.pendingAttack?'При равенстве побеждает защита. Перед броском сравните расход предметов.':
    isMonster()?'Сверяйте шумы с номерами раундов. Положение героя могло измениться.':
    has('revolver')&&!has('ammo')?'Для выстрела нужны патроны у этого героя. Договоритесь об обмене.':
    has('map')?'Для побега через З5 держите план здания при себе.':
    h.acted?'Проверьте дополнительные действия и передайте ход.':'Сначала сравните цель с доступной дальностью перехода.';
   return '<p>'+tip+'</p><button id="rules47">Открыть правила</button> '+(last?'<button id="trace47">Повторить следы</button>':'')+
    (!isMonster()?'<label><input id="warn47" type="checkbox" '+(prefs('warn')?'checked':'')+'> Спрашивать перед рискованным переходом</label>':'')+
    '<p>На телефоне удерживайте комнату для осмотра. В свободной камере сведите два пальца для отдаления.</p><ul>'+info+'</ul>';
 };
 dock.addEventListener('change',e=>{
   const el=e.target;
   if(!el.matches('#hero47,#warn47,[data-task47],[data-room47]'))return;
   e.stopImmediatePropagation();
   if(el.id==='warn47'){localStorage.setItem('whisper47-warn',el.checked?'1':'0');return}
   if(el.id==='hero47')focus=el.value;
   else{
     const i=el.dataset.task47??el.dataset.room47;
     const t=draft[focus][i];
     t.task=$('[data-task47="'+i+'"]').value;t.room=$('[data-room47="'+i+'"]').value;
     if(el.dataset.task47&&t.task==='repair')t.room='s1';
   }
   board.redraw45();
 },true);
 dock.addEventListener('click',async e=>{
   const s=getState();
   if(e.target.id==='trace47')trace();
   if(e.target.id==='rules47'){
     showRules();
     const pattern=s.pendingAttack?/столкнов|атак|защит/i:isMonster()?/убийц/i:/выживш|действ/i;
     const el=all('#rules-dialog details').find(n=>pattern.test(n.querySelector('summary')?.textContent));
     if(el){el.open=true;el.scrollIntoView({block:'nearest'})}
   }
   if(e.target.id==='save47'){
     const steps=draft[focus].map(t=>({task:t.task||'',room:t.room||'k1'}));
     const r=await emit('plan47',{hero:focus,round:s.round,matchId:s.matchId,steps});
     toast(r.ok?'План передан команде':r.error);
   }
 });
 socket.on('plan47',d=>{
   const s=getState();if(!s?.orders45||d.matchId!==s.matchId||s.status!=='playing')return;
   s.plans47=d.plans;if($('#save47'))board.redraw45();
 });
 function waiting(s){
   wait.hidden=!s.waiting47;
   if(wait.hidden)return;
   const host=s.hostId===s.controllerId;
   wait.innerHTML='<h3>Переигровка · пауза</h3>'+(host?'<p>Отправьте другу личный код места. В главном меню он сможет занять его в течение 5 минут.</p>':'Ведущий собирает участников.')+
    s.lobbyPlayers.map(p=>'<p>'+esc(p.characterName)+' · '+(host&&p.bot?'<button data-seat47="'+esc(p.id)+'">Получить код</button>':esc(p.name))+'</p>').join('')+
    (host?'<button id="begin47">Продолжить с текущим составом</button>':'');
 }
 wait.onclick=async e=>{
   const botId=e.target.dataset.seat47;
   if(!botId&&e.target.id!=='begin47')return;
   const r=await emit(botId?'make-transfer':'release47',botId?{botId}:{matchId:getState().matchId});
   if(!r.ok)return toast(r.error);
   if(botId){const code=document.createElement('code');code.textContent=r.pin;e.target.replaceWith(code)}
 };
 function defense(id){
   const s=getState(),p=s.players.find(h=>h.id===id);
   if(!p||id!==s.pendingAttack?.currentTargetId)return;
   const choices=all('#actions [data-action^="defense:"],#actions [data-action="resolve-attack"]');
   if(!choices.length)return;
   scene.innerHTML='<button data-x>Закрыть ×</button><h3>'+esc(p.characterName)+' ⚔ '+esc(s.killerName)+'</h3><div class="frame47"></div><p>'+esc(all('.defense-summary > *').map(el=>el.textContent).join(' · '))+'</p><div class="choices47"></div><p aria-live="polite"></p><button id="confirm47">Подтвердить защиту</button>';
   scene.hidden=false;scene.showModal();
   scene.querySelector('[data-x]').onclick=()=>close(scene);
   let selected;
   choices.forEach((b,i)=>{
     const card=p.inventory?.find(c=>c.uid===b.dataset.action.split(':')[1]);
     const item=document.createElement('button');
     item.dataset.preview25=b.dataset.action;
     item.textContent=(card?(card.kind==='ammo'?'Выстрел':card.name)+' +'+card.defense:'Без предмета')+' · '+b.querySelector('.defense-odds')?.textContent;
     if(card)item.insertAdjacentHTML('afterbegin',window.art49(card.kind));
     scene.querySelector('.choices47').append(item);
     const pick=()=>{
       if(selected===b)return;
       selected=b;
       for(const n of item.parentNode.children)n.setAttribute('aria-pressed',String(n===item));
       const detail=b.querySelector('small').cloneNode(true);
       detail.querySelector('.defense-odds')?.remove();
       const {skill=0,shelter=0,trapBonus=0}=s.defenseStats||{};
       const need=Math.max(0,s.killerStrength-skill-shelter-trapBonus-(card?.defense||0));
       scene.querySelector('[aria-live]').textContent=(need?'На кубиках нужно '+need+' или больше. ':'Бонусов достаточно для защиты. ')+detail.textContent.trim()+' При провале — '+(p.hp===1?'гибель героя':'−1 здоровье')+'.';
       const canvas=document.createElement('canvas');canvas.width=640;canvas.height=360;
       const frame=scene.querySelector('.frame47');
       frame.textContent='Атака '+s.killerStrength+'　⚔　'+p.characterName+' · '+(card?'бонус +'+card.defense:'без предмета');
       window.odds54(frame,s.defenseStats?.diceCount??0,need);
       if(motion()&&window.motion50()&&s.killerCharacter){
         frame.append(canvas);
         board.dispatchEvent(new CustomEvent('duel33',{detail:{canvas,room:p.position,hero:p.character,killer:s.killerCharacter,weapon:card?.kind==='ammo'?'revolver':card?.kind||'',preview47:true,duration:1e9}}));
       }
     };
     item.onclick=item.onfocus=pick;if(!i)pick();
   });
   $('#confirm47').onclick=()=>{
     close(scene);
     if(getState()===s&&selected.isConnected&&!selected.disabled)selected.click();
     else toast('Обстановка изменилась. Выберите защиту заново.');
   };
 }
 actions.addEventListener('click',e=>{if(e.target.dataset.duel47)defense(e.target.dataset.duel47)});

 function trace(){
   if(!last)return;
   trail?.remove();clearTimeout(timer);
   trail=document.createElementNS('http://www.w3.org/2000/svg','svg');
   trail.id='trail47';trail.setAttribute('viewBox','0 0 413 320');trail.setAttribute('aria-hidden','true');
   board.append(trail);paint();
   timer=setTimeout(()=>{trail?.remove();trail=null},4800);
 }
 function paint(){
   if(!trail||!last)return;
   const xy=([x,y])=>board.orbit39?.project42?.(x,y,3)||[x,y,0];
   const out=[];
   let prev;
   last.route.forEach((id,i)=>{
     const r=roomById(id),point=xy([413*r.x,320*r.y]),[x,y,z]=point;
     const key=[last.route[i-1],id].sort().join('|'),gate=i&&MANOR.doorMarks[key];
     const color=last.walls.includes(key)?'#ff826d':last.noise&&i===3?'#ffc249':'#ffedb9';
     if(gate&&Math.abs(z)<1&&Math.abs(prev[2])<1){
       const mid=xy(gate);
       for(const [a,b] of [[prev,mid],[mid,point]]){
         const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.min(24,Math.floor(Math.hypot(dx,dy)/6));
         for(let j=1;j<n;j++)out.push('<ellipse transform="translate('+(a[0]+dx*j/n)+' '+(a[1]+dy*j/n)+') rotate('+Math.atan2(dy,dx)*180/Math.PI+')" cy="'+(j%2?1:-1)+'" rx="1.85" ry=".86" fill="'+color+'"/>');
       }
       if(last.walls.includes(key))out.push('<circle cx="'+mid[0]+'" cy="'+mid[1]+'" r="3" fill="'+color+'"/>');
     }
     if(Math.abs(z)<1)out.push('<g transform="translate('+x+' '+(y+8)+')"><circle r="4" fill="#132023" stroke="'+color+'"/><text y="2" text-anchor="middle" fill="'+color+'" font-size="6">'+(i+1)+'</text></g>');
     prev=point;
   });
   const html=out.join('');if(trail.cache!==html){trail.innerHTML=html;trail.cache=html}
 }
 board.addEventListener('project42',paint);
 function highlight(a,s){
   if(!a||s.paused||s.pendingAttack||s.spectator||!motion()||document.hidden)return;
   const p=s.players.find(h=>h.inventory?.some(c=>!a.players.find(v=>v.id===h.id)?.inventory?.some(old=>old.uid===c.uid)));
   const card=p?.inventory.find(c=>!a.players.find(v=>v.id===p.id)?.inventory?.some(old=>old.uid===c.uid));
   const key=s.keysFound>a.keysFound,radio=s.radio?.progress>a.radio?.progress;
   const trap=s.traps?.find(id=>!a.traps?.includes(id));
   if(!key&&!card&&!radio&&!trap)return;
   const id=radio?'s1':trap||p?.position||a.players.find(v=>v.choosing)?.position;
   const title=key?'Ключ · '+s.keysFound+' / '+s.keysRequired:radio?'Ремонт · '+s.radio.progress+' / 5':trap?'Капкан установлен':card.name;
   const target=$('[data-seat33="'+p?.id+'"]')?.getBoundingClientRect();
   event.innerHTML='<div>'+(card?window.art42?.(card.kind)||'✦':key?'⚿':radio?'⚙':'◇')+'</div><strong>'+esc(title)+'</strong><small>'+esc([p?.characterName,id&&roomName(id)].filter(Boolean).join(' · '))+'</small>';
   event.hidden=false;clearTimeout(fade);
   event.getAnimations().forEach(a=>a.cancel());
   event.animate([{transform:'perspective(450px) rotateY(-95deg) scale(.7)',opacity:0},{transform:'none',opacity:1,offset:.21},{transform:'none',opacity:1,offset:.77},{transform:target?.width?'translate('+(target.x-innerWidth/2)+'px,'+(target.y-innerHeight*.15)+'px) scale(.2)':'translateY(-28px)',opacity:0}],{duration:1630,fill:'forwards'});
   fade=setTimeout(()=>event.hidden=true,1650);
   for(const node of all('.map-room[data-room="'+id+'"],#layer39 [data-place="'+id+'"]'))node.animate([{filter:'brightness(1)'},{filter:'brightness(1.7) drop-shadow(0 0 6px gold)'},{filter:'brightness(1)'}],1200);
 }
 const touch=document.createElement('button');touch.id='touch47';touch.textContent='Карты';$('#bar39').append(touch);
 touch.onclick=()=>{
   const selected=hand.open&&hand.querySelector('nav [aria-pressed=true]')?.textContent;
   const scroll=hand.open?hand.scrollTop:0;
   hand.innerHTML='<button data-x>К карте ×</button><h3>Действия и карты</h3><section></section>';
   hand.querySelector('button').onclick=()=>close(hand);
   const tabs=document.createElement('nav');tabs.id='tabs55';hand.querySelector('section').before(tabs);
   const groups=[['Действия','#actions button'],['Рюкзак','#inventory button'],['Карты убийцы','#killer-hand .killer-card']];
   let first;
   for(const [name,selector] of groups){
     const nodes=all(selector).filter(n=>!n.hidden&&n.textContent.trim()&&!n.closest('[hidden]'));
     if(!nodes.length)continue;
     const tab=document.createElement('button');tabs.append(tab);tab.textContent=name;
     tab.onclick=()=>{
       for(const el of tabs.children)el.setAttribute('aria-pressed',String(el===tab));
       for(const el of hand.querySelector('section').children)el.hidden=el.dataset.tab!==name;
       hand.scrollTop=0;
     };
     first??=tab;
     for(const n of nodes){
     if(n.hidden||!n.textContent.trim()||n.closest('[hidden]'))continue;
     const b=document.createElement('button');
     b.disabled=n.disabled;b.dataset.tab=name;
     const title=n.closest('.inventory-object,.item-card')?.querySelector('strong')?.textContent;
     b.textContent=title?title+' · '+n.textContent:n.innerText||n.textContent;
     const reason=n.dataset.effect52||n.dataset.why55;
     if(reason&&!b.textContent.includes(reason)){const sub=document.createElement('small');sub.textContent=reason;b.append(sub)}
     b.onclick=()=>{close(hand);if(n.isConnected)n.click()};hand.querySelector('section').append(b);
     }
   }
   ([...tabs.children].find(tab=>tab.textContent===selected)||first)?.click();
   hand.hidden=false;if(!hand.open)hand.showModal();
   else hand.scrollTop=scroll;
 };
 let hold,pinch,block=0;
 const span=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
 board.addEventListener('touchstart',e=>{
   clearTimeout(hold);
   const id=e.target.closest('[data-place]')?.dataset.place||e.target.closest('.map-room')?.dataset.room;
   if(e.touches.length===2&&board.orbit39)pinch=[span(e.touches),board.orbit39.range];
   else if(e.touches.length===1&&id)hold=setTimeout(()=>{block=Date.now()+850;board.inspect43(id)},540);
 },{passive:true});
 board.addEventListener('touchmove',e=>{
   clearTimeout(hold);
   if(pinch&&e.touches.length===2&&board.orbit39){
     if(e.cancelable)e.preventDefault();
     board.orbit39.range=Math.max(98,Math.min(710,pinch[1]*pinch[0]/Math.max(1,span(e.touches))));
     board.orbit39.dirty=true;block=Date.now()+650;
   }
 },{passive:false});
 for(const type of ['touchend','touchcancel'])board.addEventListener(type,()=>{clearTimeout(hold);pinch=null});
 for(const type of ['click','pointerup'])board.addEventListener(type,e=>{
   if(Date.now()<block){e.stopImmediatePropagation();e.preventDefault();if(type==='pointerup')e.target.dispatchEvent(new Event('pointercancel',{bubbles:true}))}
 },true);
 function update(a,s){
   if(s.matchId!==match){clear();match=s.matchId;if($('#save47'))board.redraw45()}
   sound.story47(s);
   if(s.status!=='playing'){if(s.status==='ended'){summary.hidden=event.hidden=wait.hidden=true;close(scene);close(hand);trail?.remove();trail=null}return}
   if(scene.open)close(scene);
   if(hand.open){
     if(s.paused||s.waiting47||s.pendingAttack&&!a?.pendingAttack||s.youId!==a?.youId)close(hand);
     else queueMicrotask(()=>{if(hand.open)touch.onclick()});
   }
   if(a?.round!==s.round){draft={};if($('#save47'))board.redraw45()}
   waiting(s);
   const key='last47-'+s.matchId+'-'+(isMonster()?'killer':s.controlledIds?.join('-'));
   const old=sessionStorage.getItem(key),index=s.log?.findIndex(l=>l.id===old);
   if(resume&&old&&index!==0&&!s.spectator&&!s.waiting47){
     summary.hidden=false;
     const active=s.players.find(p=>p.id===s.actingHeroId);
     summary.innerHTML='<h3>Пока вас не было · Р'+s.round+'</h3><b>'+esc(s.phase==='monster'?s.killerName:active?.characterName||({equipment:'Экипировка',survivors:'Выжившие'}[s.phase]||'Выбор действия'))+'</b>'+
       s.log.slice(0,index<0?4:Math.min(4,index)).map(l=>'<p>'+esc(l.text)+'</p>').join('')+'<button>Вернуться в игру</button>';
     summary.querySelector('button').onclick=()=>summary.hidden=true;
   }
   resume=false;
   if(s.log?.length)sessionStorage.setItem(key,s.log[0].id);
   if(last?.piece==='killer'&&!s.killerPosition){last=null;trail?.remove();trail=null}
   if(s.movement?.route.length>1){
     last={...s.movement,walls:a?.barricades||[],noise:s.players.find(p=>p.id===s.movement.piece)?.character==='william'&&!s.flare};
     if(motion())trace();
   }
   if(a?.matchId===s.matchId&&a.status==='playing')highlight(a,s);
 }
 return {guard,update,clear,resuming(){resume=true}};
};
