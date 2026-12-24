'use strict';
function path34(s,h,path){
 const dest=path.at(-1),warnings=[],steps=path.length-1;
 if(s.killerPosition&&path.includes(s.killerPosition))warnings.push('На пути убийца');
 if(s.lastKnownKillerPosition&&!s.killerPosition&&path.includes(s.lastKnownKillerPosition))warnings.push('Здесь видели убийцу');
 if(!h.acted&&!h.freeDone){
   if(h.character==='sofia'&&h.inventory?.some(c=>c.kind==='lantern')&&globalThis.MANOR?.passageExits?.[dest])warnings.push('Фонарь · тайный проход');
   if(h.inventory?.some(c=>c.action==='free'))warnings.push('Проверьте бесплатные предметы');
   if(h.inventory?.length&&s.players.some(p=>p.id!==h.id&&p.role==='survivor'&&p.position===dest&&p.hp&&!p.escaped&&p.inventory?.length<p.maxSlots))warnings.push('Рядом получатель для обмена');
 }
 return {steps,noise:h.character==='william'&&steps===3&&!s.flare?dest:null,warnings};
}
function atlas34(r,round,who){
 const moves=r.routes.filter(v=>(!round||round===v.round)&&(!who||v.id===who));
 const visits={},noises={},battles={};
 const add=(m,id)=>{if(id)m[id]=(m[id]||0)+1};
 for(const m of moves)m.route.slice(1).forEach(id=>add(visits,id));
 const sounds=(r.sounds||[]).filter(n=>(!round||n.round===round)&&(!who||who===n.actor));
 sounds.forEach(n=>add(noises,n.roomId));
 const name=r.actors.find(a=>a.id===who)?.name;
 const events=r.events.filter(e=>(!round||e.round===round)&&(!who||e.actor===who||e.review?.hero===who||e.combat&&(who==='killer'||e.combat.target===name)));
 events.forEach(e=>add(battles,e.combat?.room));
 return {moves,visits,noises,sounds,battles,events};
}
function ending34(s){
 if(/покинул|вышел из игры|отключил|сдался/i.test(s.endReason))return 'leave';
 if(s.winner==='monster')return 'hunt';
 if(s.crossroads)return 'solo';
 if(/передатчик|служба спасения/i.test(s.endReason))return 'radio';
 if(/потайно|Саду/i.test(s.endReason))return 'garden';
 if(/Эвакуация/i.test(s.endReason))return 'plan';
 return 'door';
}
if(typeof module==='object')module.exports={atlas34,path34,ending34};
if(typeof window!=='undefined')window.installEvening=({getState,me,esc,isMonster,socket,roomById,movePath,reachableRooms,toast,sound})=>{
 const $=q=>document.querySelector(q),game=$('#game'),board=$('#manor-map'),rooms=MANOR.rooms;
 const add=(p,tag,id,label='')=>{const n=document.createElement(tag);n.id=id;n.textContent=label;p.append(n);return n};
 const dialog=add(document.body,'dialog','evening34'),notice=add(document.body,'div','notice34');
 notice.hidden=true;notice.setAttribute('role','status');
 const cinema=add(game,'figure','film34'),lens=add(cinema,'canvas','lens34'),cap=add(cinema,'figcaption','caption34');
 cinema.hidden=true;lens.width=516;lens.height=400;
 const settings=add($('#tools29'),'button','options34','Режиссура');
 const quick=add($('#tool33'),'button','quick34','Камера · план');
 $('#exit33').before(quick);
 const replay=add($('#ending .more-tools'),'button','atlas34','Карта партии');
 const epilogue=add($('#ending .ending-content'),'div','epilogue34');$('#ending-reason').after(epilogue);
 const preview=add(board,'div','preview34');
 const options={lens:1,follow:false,remind:true,motion:true,foley:true};
 for(const k in options){const v=localStorage.getItem('evening34-'+k);if(v!=null)options[k]=k==='lens'?Math.min(3,Math.max(0,+v||0)):v==='1'}
 const motion=()=>options.motion&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body.matches('.economy,.still-manor')&&$('#cinema18').checked;
 const coop=s=>s?.status==='playing'&&!s.spectator&&!s.crossroads&&!isMonster();
 let noticeId,focusId,dragged,tip,route=[],lastShot='',nextBeat=0;
 function tell(msg,ms=3500){
   clearTimeout(noticeId);notice.textContent=msg;notice.hidden=false;
   noticeId=setTimeout(()=>notice.hidden=true,ms);
 }
 const mode36=()=>localStorage.getItem('camera36')||'auto';
 const following=()=>options.follow||mode36()==='film';
 function skip36(){
   clearTimeout(focusId);cinema.hidden=true;board.dispatchEvent(new Event('skip36'));
 }
 cinema.title='Закрыть крупный план';
 cinema.onclick=skip36;
 board.addEventListener('pointerdown',skip36);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')skip36()});
 function closeup(id,label,time=1700){
   if(mode36()==='tactical')return;
   if(['personal','free'].includes(board.dataset.view38)||!motion()||!options.lens||!id||getState()?.paused||!board.classList.contains('volume'))return;
   clearTimeout(focusId);cap.textContent=label;
   board.dispatchEvent(new CustomEvent('portrait34',{detail:{id,level:mode36()==='film'?3:options.lens,time}}));
   focusId=setTimeout(()=>cinema.hidden=true,time);
 }
 function preferences(){
   const s=getState();
   dialog.innerHTML='<header><h2>Камера и подсказки</h2><button autofocus>Закрыть</button></header>'+
    '<label>Приближение <select data-pref="lens">'+['Выключено','Общий план','Средний план','Крупный план'].map((l,i)=>'<option value="'+i+'" '+(options.lens===i?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+
    Object.entries({follow:'Следить за союзниками',remind:'Напоминать о доступных действиях',motion:'Дополнительные анимации',foley:'Шаги по разным покрытиям'}).map(([k,v])=>'<label><input type="checkbox" data-pref="'+k+'" '+(options[k]?'checked':'')+'> '+v+'</label>').join('')+
    (coop(s)?'<button id="mark34">Отметить маршрут для команды</button>':'');
   dialog.querySelector('header button').onclick=()=>dialog.close();
   dialog.onchange=e=>{const n=e.target,k=n.dataset.pref;if(!k)return;
     options[k]=k==='lens'?Number(n.value):n.checked;localStorage.setItem('evening34-'+k,Number(options[k]));
     if(!options.motion||!options.lens)cinema.hidden=true;
     game.classList.toggle('still34',!options.motion);
     if(k==='remind'){
       const button=$('#actions [data-action=finish-free]');
       if(button){
         const text='Можно сначала применить бесплатный предмет или обменяться';
         button.title=text;button.classList.remove('remind34');
         const small=button.querySelector('small');if(small)small.textContent=text;
         hints(getState());
       }
     }
   };
   if($('#mark34'))$('#mark34').onclick=()=>{route=[];planner()};
   dialog.showModal();
 }
 settings.onclick=quick.onclick=preferences;
 const marks={go:'Я иду сюда',med34:'Нужна аптечка',look34:'Ищи здесь',wall34:'Поставь баррикаду',meet:'Встречаемся здесь',cancel:'Снять отметку'};
 function planner(){
   const s=getState();if(!coop(s))return dialog.close();
   dialog.innerHTML='<header><h2>Маршрут команды</h2><button>Закрыть</button></header><p>Выберите комнаты по порядку. Убийца не увидит отметку.</p>'+
    '<div class="plan34">'+rooms.map(r=>'<button data-point="'+r.id+'" style="left:'+100*r.x+'%;top:'+100*r.y+'%" aria-pressed="'+route.includes(r.id)+'">'+(route.includes(r.id)?route.indexOf(r.id)+1+' · ':'')+r.code+'</button>').join('')+'</div>'+
    '<p>'+esc(route.map(id=>roomById(id).name).join(' → ')||'Начните с любой комнаты')+'</p><button id="back34">Шаг назад</button>'+
    Object.entries(marks).map(([k,v])=>'<button data-send="'+k+'" '+(!route.length&&k!=='cancel'?'disabled':'')+'>'+v+'</button>').join('');
   dialog.querySelector('header button').onclick=()=>dialog.close();
   $('#back34').onclick=()=>{route.pop();planner()};
   for(const n of dialog.querySelectorAll('[data-point]'))n.onclick=()=>{
     const id=n.dataset.point;if(route.includes(id))route=route.slice(0,route.indexOf(id)+1);
     else if(!route.length||MANOR.neighbors[route.at(-1)].includes(id))route.push(id);
     else return tellInDialog('Выберите соседнюю комнату');
     planner();
   };
   function tellInDialog(msg){dialog.querySelector('p').textContent=msg}
   for(const n of dialog.querySelectorAll('[data-send]'))n.onclick=()=>{
     if(!coop(getState()))return dialog.close();
     const kind=n.dataset.send,path=kind==='go'?route:[route.at(-1)||me().position];
     socket.emit('team-signal',{kind,path,plan34:true},r=>{if(r?.ok){dialog.close();tell('Команда получила отметку')}else tellInDialog(r?.error||'Не удалось поставить отметку')});
   };
 }
 const signals=new Map();
 function removeMark(id){const row=signals.get(id);if(row){clearTimeout(row.timer);row.el.remove();signals.delete(id)}}
 socket.on('team-signal',d=>{
   if(!d.plan34||!coop(getState())||!Object.hasOwn(marks,d.kind))return;
   removeMark(d.sender);if(d.kind==='cancel')return;
   const el=add(board,'div','');el.className='signal34';
   const pts=d.path.map(id=>roomById(id)),end=pts.at(-1);
   el.innerHTML='<svg viewBox="0 0 413 320"><polyline points="'+pts.map(p=>p.x*413+','+p.y*320).join(' ')+'"/></svg>';
   const flag=add(el,'span','',d.sender+' · '+marks[d.kind]);flag.style.left=Math.max(16,Math.min(84,end.x*100))+'%';flag.style.top=Math.max(4,end.y*100-7)+'%';
   signals.set(d.sender,{el,timer:setTimeout(()=>removeMark(d.sender),14000)});
 });
 socket.on('game-pointer',d=>{
   if(!options.follow||!coop(getState())||!d.actor||d.kind==='hide'||document.hidden)return;
   const p=getState().players.find(h=>h.id===d.actor&&h.role==='survivor');if(!p)return;
   const label=d.route?.length>1?'Маршрут · '+d.route.map(id=>roomById(id).code).join(' → '):d.kind==='item'?'Рассматривает предмет':d.kind==='room'?'Осматривает '+roomById(d.id).name:d.kind==='action'?'Выбирает действие':'';
   if(!label||lastShot===label+p.id)return;
   lastShot=label+p.id;tell(p.characterName+' · '+label,2100);closeup(p.id,label,2100);
 });
 function trace(id){
   const h=me(),s=getState();
   if(!h||isMonster()||s?.spectator||!reachableRooms({type:'move'}).includes(id))return;
   const path=movePath(h.position,id,h.character==='william'?3:2);if(path.length<2)return;
   const r=path34(s,h,path),pts=path.map(roomById);
   preview.innerHTML='<svg viewBox="0 0 413 320"><polyline points="'+pts.map(p=>p.x*413+','+p.y*320).join(' ')+'"/>'+pts.slice(1).map((p,i)=>'<text x="'+p.x*413+'" y="'+(p.y*320-10)+'">'+(i+1)+'</text>').join('')+'</svg>';
   const line=[pts.map(p=>p.code).join(' → '),r.steps+' шаг.',r.noise?'▲ Шум в '+roomById(r.noise).code:'Без шума',...r.warnings];
   add(preview,'strong','',line.join(' · '));
 }
 const cardSelector='.action-btn,.inventory-object .item-card,.killer-card';
 game.addEventListener('pointermove',e=>{
   const n=e.target.closest(cardSelector);if(!n||!motion()||e.pointerType!=='mouse'||n.disabled)return;
   const rect=n.getBoundingClientRect();
   n.style.setProperty('--pitch34',(e.clientY-rect.top-rect.height/2)/rect.height*-13+'deg');
   n.style.setProperty('--yaw34',(e.clientX-rect.left-rect.width/2)/rect.width*15+'deg');
 });
 game.addEventListener('dragstart',e=>{dragged=e.target.closest(cardSelector);if(dragged)dragged.classList.add('carried34')});
 game.addEventListener('dragover',e=>{
   const id=e.target.closest('.map-room')?.dataset.room;
   if(dragged?.dataset.action==='move'&&id!==tip){tip=id;preview.replaceChildren();if(id)trace(id)}
 });
 function reset(){dragged?.classList.remove('carried34');dragged=null;tip=null;preview.replaceChildren()}
 document.addEventListener('dragend',reset);game.addEventListener('drop',reset);
 game.addEventListener('pointerover',e=>{
   if(dragged||getState()?.status!=='playing'||isMonster())return;
   const id=e.target.closest('.map-room')?.dataset.room;
   if(id&&$('#actions [data-action=move].selected')&&tip!==id){tip=id;preview.replaceChildren();trace(id)}
   if(e.target.closest('[data-action=move]:enabled')&&!preview.children.length){
     const targets=reachableRooms({type:'move'}),h=me();
     for(const dest of targets){
       const p=roomById(dest),path=movePath(h.position,dest,3);if(path.length<2)continue;
       const n=add(preview,'b','',path.length-1+(path34(getState(),h,path).noise?' ▲':''));
       n.style.left=p.x*100+'%';n.style.top=p.y*100+'%';
     }
   }
 });
 game.addEventListener('pointerout',e=>{const n=e.target.closest('.map-room,[data-action=move]');if(!dragged&&n&&!n.contains(e.relatedTarget))reset()});

 function discard(n){
   if(!n||!motion())return;
   const box=n.getBoundingClientRect();if(!box.width)return;
   const copy=n.cloneNode(true);copy.removeAttribute('id');copy.inert=true;copy.classList.add('discard34');
   copy.style.cssText='left:'+box.left+'px;top:'+box.top+'px;width:'+box.width+'px;height:'+box.height+'px';
   document.body.append(copy);
   const anim=copy.animate([{transform:'scale(1)'},{transform:'translateY(-28px) rotate(5deg)',offset:.32},{transform:'translate(70px,-70px) rotate(19deg) scale(.5)',opacity:0}],{duration:540});
   anim.onfinish=anim.oncancel=()=>copy.remove();
 }
 function hints(s){
   if(!options.remind||isMonster()||s.spectator||s.paused||s.phase!=='survivors')return;
   const button=$('#actions [data-action=finish-free]:enabled');if(!button)return;
   const h=me(),tips=[];
   if($('#inventory [data-give]:enabled'))tips.push('можно передать предмет');
   if($('#inventory [data-item]:enabled'))tips.push('доступен предмет');
   if($('#actions [data-action=secret-step]:enabled'))tips.push('тайный проход');
   if($('#actions [data-action^="marco:"]:enabled'))tips.push('способность Марко');
   const living=s.players.filter(p=>p.role==='survivor'&&p.hp&&!p.escaped);
   const team=s.crossroads?[h]:living;
   if(s.keysFound>=s.keysRequired&&team.length&&(team.every(p=>p.position==='k1')||team.every(p=>p.position==='z5')&&team.some(p=>p.inventory?.some(c=>c.kind==='map'))))tips.push('выполнены условия выхода');
   if(tips.length){
     const n=button.querySelector('small');if(n)n.textContent=tips.join(' · ');
     button.title=tips.join(' · ');button.classList.add('remind34');
   }
 }
 function atlas(){
   const s=getState();if(s?.status!=='ended'||!s.report)return;
   const r=s.report;let site='';
   dialog.innerHTML='<header><h2>Следы в особняке</h2><button autofocus>Закрыть</button></header>'+
   '<select aria-label="Раунд" id="round34"><option value="0">Все раунды</option>'+Array.from({length:s.round},(_,i)=>'<option value="'+(i+1)+'">Раунд '+(i+1)+'</option>').join('')+'</select>'+
   '<select aria-label="Персонаж" id="who34"><option value="">Все персонажи</option>'+r.actors.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join('')+'</select>'+
   '<select aria-label="Слой" id="layer34"><option value="visits">Перемещения</option><option value="noises">Шум</option><option value="battles">Столкновения</option></select>'+
   '<div class="columns34"><div class="plan34"></div><article></article></div>';
   dialog.querySelector('header button').onclick=()=>dialog.close();
   function draw(){
     const layer=$('#layer34').value,who=$('#who34').value,round=Number($('#round34').value);
     const data=atlas34(r,round,who),m=data[layer],peak=Math.max(1,...Object.values(m));
     const map=dialog.querySelector('.plan34');
     map.innerHTML='<svg viewBox="0 0 413 320">'+(layer==='visits'?data.moves.map(v=>'<polyline stroke="'+(v.id==='killer'?'#ff785f':'#9de9d5')+'" points="'+v.route.map(roomById).map(p=>p.x*413+','+p.y*320).join(' ')+'"/>').join(''):'')+'</svg>'+
       rooms.map(p=>'<button data-site="'+p.id+'" aria-pressed="'+(p.id===site)+'" title="'+esc(p.name)+'" style="left:'+p.x*100+'%;top:'+p.y*100+'%;box-shadow:0 0 22px 10px rgba(255,130,38,'+(m[p.id]||0)/peak+')">'+p.code+' · '+(m[p.id]||0)+'</button>').join('');
     map.querySelectorAll('button').forEach(n=>n.onclick=()=>{site=site===n.dataset.site?'':n.dataset.site;draw()});
     const rows=[];
     const line=(round,text)=>rows.push('<p>Р'+round+' · '+esc(text)+'</p>');
     if(layer==='visits')for(const v of data.moves)if(!site||v.route.slice(1).includes(site))line(v.round,r.actors.find(a=>a.id===v.id)?.name+' · '+v.route.map(id=>roomById(id).code).join(' → '));
     if(layer==='noises')for(const v of data.sounds)if(!site||v.roomId===site)line(v.round,roomById(v.roomId).name+' · '+(v.reason||'Шум')+' · '+(r.actors.find(a=>a.id===v.actor)?.name||''));
     if(layer==='battles')for(const e of data.events)if(e.combat&&(!site||e.combat.room===site))line(e.round,e.text);
     const finds=data.events.filter(e=>e.loot&&(!site||e.room===site));
     const turn=data.events.find(e=>e.review?.text&&(!site||e.room===site))||data.events.find(e=>e.combat&&(!site||e.combat.room===site));
     dialog.querySelector('article').innerHTML='<h3>'+(site?esc(roomById(site).name)+' · '+(m[site]||0):'Все комнаты')+'</h3>'+(rows.join('')||'Событий нет')+
      '<h3>Находки и раздачи</h3>'+(finds.map(e=>'<p>Р'+e.round+' · '+esc(e.text)+(e.discarded?.length?'<br>Не взяли · '+esc(e.discarded.join(', ')):'')+'</p>').join('')||'Нет карт')+
      (turn?'<h3>Важное решение</h3>'+esc(turn.review?.text||turn.text):'')+
      '<h3>За всю партию</h3>'+r.actors.filter(a=>!who||who===a.id).map(a=>'<p>'+esc(a.name)+' · '+(a.gears?'Механик · ⚙ '+a.gears:a.guards?'Защитник · '+a.guards:a.heals?'Медик · '+a.heals:a.finds?'Следопыт · '+a.finds:'Шагов · '+a.steps)+'</p>').join('');
   }
   dialog.onchange=draw;draw();dialog.showModal();
 }
 replay.onclick=atlas;
 function end(s){
   replay.hidden=!s.report;
   const k=ending34(s);
   window.finale37?.(k,s);
   const [label,icon]={hunt:[s.killerName+' остаётся в особняке','☠'],radio:['Сигнал принят · спасение','◉'],garden:['Потайной выход открыт','⚿'],door:['Двери Холла открыты','⚿'],solo:['На распутье · судьбы героев','↗'],plan:['Эвакуация','✦'],leave:['Партия прервана','']}[k];
   epilogue.hidden=k==='leave';epilogue.className=k;
   epilogue.innerHTML='<i>'+icon+'</i><strong>'+esc(label)+'</strong><small>'+esc(s.players.filter(p=>p.role==='survivor').map(p=>p.characterName.split(' ')[0]+' · '+(p.escaped?'сбежал':p.hp?roomById(p.position)?.code||'жив':'погиб')).join(' / '))+'</small>';
   if(k!=='leave'){
     const film=add(epilogue,'div','cast34');
     const actors=k==='hunt'?s.players.filter(p=>p.role==='monster'):s.players.filter(p=>p.role==='survivor'&&(p.escaped||p.hp));
     const art=window.WHISPER_CONTENT;
     for(const [i,p] of actors.entries()){
       const face=add(film,'img','');
       face.src='/assets/official/'+(p.role==='monster'?art.killers:art.survivors)[p.character].portrait+'.webp';
       face.alt=p.characterName;face.style.setProperty('--delay',i*240+'ms');
     }
     if(motion())epilogue.classList.add('play34');
   }
 }
 function clear(){
   reset();dialog.close();cinema.hidden=notice.hidden=epilogue.hidden=true;
   clearTimeout(noticeId);clearTimeout(focusId);for(const id of signals.keys())removeMark(id);
   lastShot='';nextBeat=0;
 }
 function update(old,s){
   if(s.status!=='playing'){
     if(s.status==='ended'&&(old?.status!=='ended'||old.matchId!==s.matchId)){clear();end(s)}
     else if(s.status!=='ended')clear();
     return;
   }
   game.classList.toggle('still34',!options.motion);
   if(old?.matchId!==s.matchId||old?.status!=='playing'){clear();hints(s);return}
   if(old.round!==s.round)for(const id of signals.keys())removeMark(id);
   reset();hints(s);
   if(s.paused||s.spectator){cinema.hidden=true;return}
   const h=me(),before=old.players.find(p=>p.id===h?.id);
   if(!h)return;
   if(following()&&coop(s)&&!s.paused){
     const ally=s.players.find(p=>p.role==='survivor'&&p.id!==h.id&&p.id===s.actingHeroId&&p.controllerId!==s.controllerId);
     if(ally&&ally.id!==old.actingHeroId){
       tell(ally.characterName+' · '+(ally.acted?'Дополнительное действие':'Ход союзника'));
       closeup(ally.id,ally.characterName);
     }
   }
   const fight=s.log.some(e=>e.sound==='combat'&&!old.log.some(o=>o.id===e.id));
   if(fight)cinema.hidden=true;
   if(before?.hp===2&&h.hp===1&&!isMonster()&&!document.hidden&&Date.now()>nextBeat){sound.play('heartbeat');nextBeat=Date.now()+3200}
   if(fight)return;
   const m=s.movement;
   if(h.id!==old.youId&&!isMonster())lastShot='';
   if(m&&m.route.length>1&&(m.piece===h.id||m.piece==='killer'||following())){
     closeup(m.piece,m.route.map(id=>roomById(id).name).join(' → '),1250+460*m.route.length);
   }else if(!isMonster()&&before?.inventory){
     const lost=before.inventory.find(c=>!h.inventory.some(v=>v.uid===c.uid));
     if(lost){closeup(h.id,h.characterName+' · '+lost.name)}
     else if(h.id!==old.youId)closeup(h.id,h.characterName);
   }
 }
 function beforeUpdate(old,s){
   if(old?.status!=='playing'||old.matchId!==s.matchId||old.youId!==s.youId||!motion())return;
   const items=a=>a.players.find(p=>p.id===s.youId)?.inventory||[],now=items(s);
   items(old).forEach((item,i)=>{if(!now.some(c=>c.uid===item.uid))discard(document.querySelectorAll('#inventory .inventory-object .item-card')[i])});
   for(const c of old.hand||[])if(!s.hand?.some(v=>v.uid===c.uid))discard($('#killer-hand [data-card="'+CSS.escape(c.uid)+'"]'));
 }
 return {update,clear,beforeUpdate,closeup};
};
