'use strict';
window.installHouse=({socket,emit,getState,isMonster,me,esc,roomById,sound,movePath,walkFrames,pending,sessionKey,toast,saveKey})=>{
 const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
 const game=$('#game'),board=$('#manor-map'),view=$('#map-viewport');
 const dlg=document.createElement('dialog');dlg.className='atlas night-menu';document.body.append(dlg);
 dlg.onkeydown=e=>e.stopPropagation();
 function open(title,html){
   dlg.innerHTML='<header><h2>'+esc(title)+'</h2><button id="night-close">Закрыть</button></header>'+html+'<p id="night-error" role="alert"></p>';
   $('#night-close').onclick=()=>dlg.close();
   if(!dlg.open)dlg.showModal();
 }
 $('#trials').insertAdjacentHTML('beforebegin','<button id="campaign">Кампания</button><button id="recover">Продолжить на устройстве</button>');
 $('#game-hints').insertAdjacentHTML('afterend','<button class="rules-link" id="desk">Игровой стол</button><button class="rules-link" id="briefing"></button><button class="rules-link" id="transfer">Перенос</button>');
 $('#mission').insertAdjacentHTML('afterend','<div id="quest" hidden role="status"></div>');
 const chapters=['Пробуждение','Первый шёпот','Запертая дверь','Последний сигнал','Охота','Тёмный сад','Последняя ночь'];
 const goals=['Освойте путь в Галерею и поиск','Переживите столкновение с Призраком','Найдите пятый ключ','Отремонтируйте передатчик','Продержитесь три раунда против Мясника','Соберите команду у тайного выхода','Победите опытного Маньяка без потерь'];
 const beaten=i=>localStorage.getItem('chapter-'+i)==='1';
 function failure(msg){if($('#night-error'))$('#night-error').textContent=msg||'Сервер не ответил.'}
 async function enter(event,data){
   const b=all('.night-menu button');b.forEach(n=>n.disabled=true);
   const r=await emit(event,data);b.forEach(n=>n.disabled=false);
   if(!r?.ok){failure(r?.error);return}
   const saved=JSON.stringify({code:r.code,token:r.token});
   sessionStorage.setItem(sessionKey,saved);localStorage.setItem(sessionKey,saved);sessionStorage.removeItem('whisper-replaced-token');
   dlg.close();
 }
 $('#campaign').onclick=()=>{
   open('Семь ночей','<p>Одиночная кампания с ботами. У каждой главы свои начальные условия. Глава открывается после предыдущей. Прогресс хранится на этом устройстве.</p>'+chapters.map((title,i)=>'<button class="chapter" data-chapter="'+i+'" '+(i&&!beaten(i-1)&&!beaten(i)?'disabled':'')+'><strong>'+(beaten(i)?'✓ ':'')+(i+1)+' · '+title+'</strong>'+goals[i]+'</button>').join(''));
   for(const b of all('[data-chapter]'))b.onclick=()=>enter('create-trial',{chapter:+b.dataset.chapter,name:$('#player-name').value.trim()||'Экспедиция'});
 };
 $('#transfer').onclick=async()=>{
   const s=getState();if(!s||s.status!=='playing')return;
   const r=await emit('make-transfer',{});
   if(!r?.ok)return toast(r?.error);
   open('Перенос партии','<p>На другом устройстве нажмите «Продолжить на устройстве» и введите код. Он действует пять минут и передаёт управление вашими героями. Никому его не сообщайте.</p><output id="pin"></output><button id="revoke">Отменить код</button><hr><h3>Резервная копия</h3><p>Сохранение обновляется после ходов. Файл даёт доступ к вашему месту. Храните его у себя. Для восстановления комнаты достаточно одной актуальной копии, остальные участники входят со своими сохранениями.</p><button id="export-seat">Скачать файл партии</button>');
   if(!s.lab&&s.hostId===s.controllerId){
     const bots=s.lobbyPlayers.filter(u=>u.bot);
     if(bots.length){
       const box=document.createElement('section');
       box.innerHTML='<hr><h3>Пригласить вместо бота</h3><p>Друг входит через «Продолжить на устройстве». Код действует пять минут. Ваше место останется у вас.</p>';
       for(const seat of bots){
         const btn=document.createElement('button');
         btn.textContent=seat.role==='monster'?s.killerName:s.players.filter(p=>p.controllerId===seat.id).map(p=>p.characterName).join(' · ');
         btn.onclick=async()=>{
           const res=await emit('make-transfer',{botId:seat.id});
           if(!res?.ok)return failure(res?.error);
           box.querySelector('output').textContent=btn.textContent+' · '+res.pin.match(/.{4}/g).join(' ');
         };
         box.append(btn);
       }
       box.append(document.createElement('output'));$('#revoke').after(box);
     }
   }
   $('#pin').textContent=r.pin.match(/.{4}/g).join(' ');
   $('#revoke').onclick=async()=>{await emit('cancel-transfer',{});dlg.close()};
   $('#export-seat').onclick=()=>{
     const current=getState(),seat=JSON.parse(sessionStorage.getItem(sessionKey)||'null');
     const checkpoint=localStorage.getItem(saveKey(s.code));
     if(!checkpoint||!seat||seat.code!==s.code||current?.matchId!==s.matchId)return failure('Дождитесь сохранения текущего хода.');
     const blob=new Blob([JSON.stringify({checkpoint,code:seat.code,token:seat.token})],{type:'application/json'});
     const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='manor-'+s.code+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
   };
 };
 $('#recover').onclick=()=>{
   open('Продолжить на устройстве','<label>Одноразовый код с другого устройства<input id="seat-pin" autocomplete="off" maxlength="24" placeholder="XXXX XXXX XXXX XXXX"></label><button id="take-seat">Продолжить игру</button><hr><label>Или загрузите сохранённый файл партии<input id="seat-file" type="file" accept=".json"></label><small>Восстановление доступно до семи дней с момента сохранения. При переносе кодом старый файл теряет силу в активной комнате.</small>');
   $('#take-seat').onclick=()=>enter('resume-game',{transfer:$('#seat-pin').value.trim(),name:$('#player-name').value.trim()});
   $('#seat-file').onchange=async e=>{
     try{
       const f=e.target.files[0];if(!f||f.size>990000)throw Error();
       const {code,token,checkpoint}=JSON.parse(await f.text());
       if(!/^[A-Z0-9]{4}$/.test(code)||!/^\w{48}$/.test(token)||typeof checkpoint!=='string')throw Error();
       await enter('resume-game',{code,token,checkpoint});
     }catch{failure('Выберите файл сохранения игры.')}
   };
 };
 const settings=$('#reading');
 settings.insertAdjacentHTML('beforeend','<label><input id="use-volume" type="checkbox"> 3D · особняк и герои</label><label class="scale-row">Наклон камеры<input type="range" min="14" max="51" id="incline" value="34"></label><label class="scale-row">Эффекты страха<input id="dread" type="range" min="0" max="100" value="45"></label><label><input id="auto-ally" type="checkbox"> Следовать за союзником</label><small id="render-info"></small>');
 const volume=$('#use-volume'),angle=$('#incline');
 let stage,loading,failed=false,holdUntil=0;
 function stageOn(){
   return volume.checked&&!failed&&document.body.matches('.figures.pawns.painted:not(.economy)')&&getState()?.status==='playing'&&!game.classList.contains('hidden');
 }
 function fallback(){failed=true;volume.checked=false;board.classList.remove('volume');$('#render-info').textContent='3D недоступно. Включена двумерная карта.';stage?.(null,false)}
 async function sync(){
   const on=stageOn();
   if(!failed)$('#render-info').textContent=on?'Объёмный стол · WebGL 2':volume.checked?'Для 3D включите художественную карту и фигурки, отключите минимум эффектов.':'Облегчённый вид · 2D';
   if(!on){stage?.(null,false);return}
   try{
     if(!stage){
       loading??=import('/stage.mjs?v=34').then(m=>m.makeStage(board,angle,fallback));
       stage=await loading;
     }
     stage(getState(),stageOn());
   }catch{fallback()}
 }
 function desk(on){
   game.classList.toggle('desk',on);
   $('#desk').textContent=on?'Обычный вид':'Игровой стол';
   localStorage.setItem('manor-desk',on?'1':'0');
 }
 desk(localStorage.getItem('manor-desk')==='1');
 $('#desk').onclick=()=>desk(!game.classList.contains('desk'));
 for(const el of [volume,angle,$('#dread'),$('#auto-ally')]){
   const stored=localStorage.getItem('manor-'+el.id);
   if(el.type==='checkbox')el.checked=stored===null?el===volume&&innerWidth>=1100&&!navigator.connection?.saveData:stored==='1';
   else if(stored)el.value=stored;
   el.oninput=()=>{localStorage.setItem('manor-'+el.id,el.type==='checkbox'?Number(el.checked):el.value);stress();sync()};
 }
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
 new MutationObserver(sync).observe(game,{attributes:true,attributeFilter:['class']});
 function stress(){
   const p=me(),s=getState();
   const amount=s?.status==='playing'&&!isMonster()&&p&&$('#stress-pref').checked?Math.min(3,p.fear+Number(p.hp===1)):0;
   game.style.setProperty('--pressure',amount*Number($('#dread').value)/300);
   game.classList.toggle('hurt',!!(amount&&p.hp===1));
 }
 $('#stress-pref').addEventListener('change',stress);
 const mist=document.createElement('div');mist.className='fear-edge';mist.setAttribute('aria-hidden','true');game.append(mist);
 for(const type of ['pointerdown','wheel','touchstart'])view.addEventListener(type,()=>holdUntil=Date.now()+6500,{passive:true});
 function center(id){
   const n=board.querySelector('[data-room="'+id+'"] .room-face');if(!n)return;
   const r=n.getBoundingClientRect(),b=view.getBoundingClientRect();
   view.scrollBy({top:r.top+r.height/2-b.top-view.clientHeight/2,left:r.left+r.width/2-b.left-view.clientWidth/2,behavior:reduced()?'instant':'smooth'});
 }
 board.addEventListener('dblclick',e=>{
   const id=e.target.closest('[data-room]')?.dataset.room;
   if(!id||e.target.closest('.reachable')||pending())return;
   if(!view.classList.contains('is-zoomed'))$('#map-zoom').click();
   setTimeout(()=>center(id),180);
 });
 const reduced=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion:reduce)').matches;

 const ink=document.createElement('div');ink.className='future';board.append(ink);
 const tip=document.createElement('div');tip.className='path-tip';tip.hidden=true;view.before(tip);
 const edge=(a,b)=>[a,b].sort().join('|');
 function clear(){ink.replaceChildren();tip.hidden=true}
 function preview(path){
   clear();if(!path?.length||path.length<2)return;
   const s=getState(),p=me(),r=roomById(path.at(-1)),hunter=isMonster();
   const wall=path.some((id,i)=>i&&s.barricades.includes(edge(path[i-1],id)));
   const loud=!hunter&&path.length>3&&!s.flare;
   const options=hunter?['Поиск в локации']: [
     r.search&&s.searchCardsLeft&&s.killerPosition!==r.id?'Поиск':'',
     r.radio&&!s.radio.complete&&s.killerPosition!==r.id?'Ремонт':'',
     r.secretPassage&&(p.character==='sofia'||p.inventory.some(c=>c.kind==='lantern'))?'Тайный проход':'',
     s.players.some(h=>h.id!==p.id&&h.role==='survivor'&&h.position===r.id&&h.hp&&!h.escaped)?'Обмен':'',
     s.killerPosition===r.id?'Убийца здесь':''
   ].filter(Boolean);
   ink.innerHTML=path.slice(1).map((id,i)=>{
     const room=roomById(id);
     return '<span style="left:'+room.x*100+'%;top:'+room.y*100+'%">'+(i===path.length-2?'<img alt="" src="/assets/official/'+p.character+'.webp">':'')+'<b>'+(i+1)+'</b></span>';
   }).join('');
   tip.textContent=path.map(id=>roomById(id).code).join(' → ')+(loud?' · ▲ шум':'')+(wall?' · баррикада будет снята':'')+(options.length?' · в комнате '+options.join(', '):'');
   tip.hidden=false;
 }
 // Edges in this search represent entire actions, including a separate secret passage.
 function journey(h,end,s){
   const queue=[[h.position,0,[]]],visited=new Set([h.position]),limit=h.character==='william'?3:2;
   const portal=h.character==='sofia'||h.inventory.some(c=>c.kind==='lantern');
   for(const [at,n,route] of queue){
     if(at===end)return [n,route];
     for(const r of MANOR.rooms){
       if(visited.has(r.id))continue;
       const walk=movePath(at,r.id,limit);
       if(!walk.length&&!(portal&&MANOR.passageExits[at]?.includes(r.id)))continue;
       visited.add(r.id);queue.push([r.id,n+1,[...route,r.code]]);
     }
   }
   return null;
 }
 function tactics(s){
   const heroes=s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped&&(!s.crossroads||h.id===s.youId));
   const holder=heroes.find(h=>h.inventory.some(c=>c.kind==='map')),keys=s.crossroads?me().keys:s.keysFound;
   const ways=[['k1','Главный вход'],['z5','Тайный выход'],['s1','Передатчик']];
   const rows=ways.map(([id,label])=>{
     const lines=heroes.map(h=>{
       const [count,steps]=journey(h,id,s)||[];
       return '<tr><td>'+esc(h.characterName.split(' ')[0])+'</td><td>'+(count===undefined?'Путь закрыт':count?steps.join(' → '):'На месте')+'</td><td>'+(count??'—')+'</td></tr>';
     }).join('');
     const ready=keys>=s.keysRequired&&heroes.every(h=>h.position===id)&&heroes.length&&(id!=='z5'||holder);
     const state=id==='s1'?(s.radio.complete?'Спасатели через '+s.radio.countdown+' р.':'Ремонт '+s.radio.progress+'/5 · после вызова ждать 5 раундов'):
       ready?'Готово к началу раунда':('Ключи '+keys+'/'+s.keysRequired+(id==='z5'?' · '+(holder?'план у '+esc(holder.characterName):'нужен план здания'):''));
     return '<article><h3>'+label+' · '+roomById(id).code+'</h3><p>'+state+'</p><table><thead><tr><th>Герой</th><th>Остановки</th><th>Ходов</th></tr></thead><tbody>'+lines+'</tbody></table></article>';
   }).join('');
   open('Пути к спасению','<p>Минимум действий перемещения по текущей карте с учётом баррикад и проходов. Без новых помех, ускорений и бесплатных действий.</p>'+rows+
     (s.routes||[]).map(r=>'<p>'+esc(r.name)+' · '+r.progress+'/'+r.steps.length+' · '+esc(r.reward)+'</p>').join('')+
     heroes.map(h=>'<p>'+esc(h.characterName)+' · '+esc(h.inventory.map(c=>c.name).join(', ')||'Рюкзак пуст')+'</p>').join(''));
 }
 let clues=[],checked=new Set(),memo={},tracking=false;
 const heat=document.createElement('div');heat.className='heat';board.append(heat);
 function showHeat(s){
   heat.replaceChildren();if(!isMonster()||!tracking||s.status!=='playing')return;
   for(const r of MANOR.rooms){
     let score=0;
     for(const c of clues){
       const age=s.round-c.round,path=movePath(c.id,r.id,2,true);
       if(age<4&&path.length)score+=(c.kind==='Контакт'?1.5:1)/(age+1)/path.length;
     }
     if(checked.has(r.id)||!score)continue;
     const el=document.createElement('i');el.style.cssText='left:'+r.x*100+'%;top:'+r.y*100+'%;opacity:'+Math.min(.87,score*.77);
     heat.append(el);
   }
 }
 function hunter(s){
   open('Доска расследования','<p>Только видимый шум и места столкновений. Янтарное свечение показывает близость к уликам за четыре раунда. Это предположение, а не позиция героя.</p><label><input id="trace-mode" type="checkbox" '+(tracking?'checked':'')+'> Тепловая карта</label><p>'+esc(clues.slice(-10).reverse().map(c=>'Р'+c.round+' · '+c.kind+' · '+roomById(c.id).code).join(' / ')||'Улик ещё нет')+'</p><small>Проверенные комнаты исключаются до конца раунда или новой улики. Записи видны только вам.</small>'+
     MANOR.rooms.map(r=>'<div class="clue"><label><input type="checkbox" data-exclude="'+r.id+'" '+(checked.has(r.id)?'checked':'')+'> '+r.code+' '+r.name+'</label><input maxlength="90" placeholder="Заметка" aria-label="Заметка '+r.code+'" data-memo="'+r.id+'"></div>').join(''));
   $('#trace-mode').onchange=e=>{tracking=e.target.checked;showHeat(s)};
   all('[data-exclude]').forEach(n=>n.onchange=()=>{checked[n.checked?'add':'delete'](n.dataset.exclude);showHeat(s)});
   for(const n of all('[data-memo]')){n.value=memo[n.dataset.memo]||'';n.oninput=()=>memo[n.dataset.memo]=n.value}
 }
 $('#briefing').onclick=()=>isMonster()?hunter(getState()):tactics(getState());
 let hovered;
 socket.on('game-pointer',d=>{
   const s=getState();if(!s||s.status!=='playing'||isMonster()||s.crossroads||!$('#observe-pref').checked||!s.lobbyPlayers.some(u=>u.id===d.playerId&&u.role==='survivor'))return;
   clearTimeout(hovered);$('.ally-choice')?.classList.remove('ally-choice');
   const id=d.route?.at(-1);
   const target=id?$('[data-room="'+CSS.escape(id)+'"]'):d.kind==='action'?$('[data-action="'+CSS.escape(d.id)+'"]'):null;
   if(target){
     target.classList.add('ally-choice');hovered=setTimeout(()=>target.classList.remove('ally-choice'),1500);
     if(id&&$('#auto-ally').checked&&Date.now()>holdUntil&&!pending())center(id);
   }
   const panel=$('#ally-watch');
   if(!panel.hidden&&d.actor){
     panel.querySelector('.so-far')?.remove();
     const history=s.log.filter(e=>e.actorId===d.actor&&e.round===s.round).slice(0,3).reverse();
     if(history.length){const n=document.createElement('small');n.className='so-far';n.textContent=history.map(e=>e.text.split(' — ').at(-1)).join(' → ');panel.append(n)}
   }
 });

 let hoverTimer;
 document.addEventListener('pointerover',e=>{
   const face=e.target.closest('#inventory .item-card,#killer-hand .killer-card,#actions .item-card');
   if(!face||face.contains(e.relatedTarget)||e.pointerType==='touch'||reduced())return;
   clearTimeout(hoverTimer);
   hoverTimer=setTimeout(()=>{
     if(!face.isConnected||!face.matches(':hover')||document.querySelector('dialog[open]'))return;
     const r=face.getBoundingClientRect(),large=face.cloneNode(true);
     large.querySelectorAll('button').forEach(n=>n.remove());large.setAttribute('inert','');large.removeAttribute('data-pointer-item');large.removeAttribute('data-card');
     large.classList.remove('just-drawn');large.classList.add('large-face');
     large.style.left=(r.left>312?r.left-296:Math.min(innerWidth-293,r.right+8))+'px';
     document.body.append(large);large.style.top=Math.max(8,Math.min(innerHeight-large.offsetHeight-8,r.top))+'px';
   },640);
 });
 const unzoom=()=>{clearTimeout(hoverTimer);$('.large-face')?.remove()};
 document.addEventListener('pointerout',e=>{const el=e.target.closest('.item-card,.killer-card');if(el&&!el.contains(e.relatedTarget))unzoom()});
 for(const type of ['pointerdown','scroll','dragstart','keydown'])document.addEventListener(type,unzoom,true);
 function trash(node){
   if(reduced()||!node||!node.isConnected)return;
   const r=node.getBoundingClientRect();if(!r.width)return;
   const c=document.createElement('span');c.className='discard-echo';c.textContent=node.querySelector('strong')?.textContent||'Сброс';document.body.append(c);
   c.style.cssText='left:'+r.left+'px;top:'+r.top+'px';
   c.animate([{opacity:1},{opacity:0,transform:'translate(40px,86px) rotate(23deg) scale(.4)'}],{duration:570,fill:'forwards'}).onfinish=()=>c.remove();
 }
 game.addEventListener('click',e=>{
   const el=e.target.closest('[data-action],[data-drop],[data-supply]');if(!el)return;
   if(el.dataset.action==='drop-search'||el.dataset.action==='supply-skip')all('#actions .item-card').forEach(trash);
   else if(el.dataset.drop)trash(el.closest('.inventory-object')?.querySelector('.item-card'));
   else if(el.dataset.supply)all('#actions .item-card').forEach((n,i)=>{if(i!==+el.dataset.supply)trash(n)});
 },true);
 const chronicle=window.installChronicle({$,all,getState,me,isMonster,board,game,open,dlg,esc,roomById,movePath,reduced,sound});
 function update(old,s){
   chronicle(old,s);
   clear();unzoom();
   const fresh=old?.matchId!==s.matchId,live=s.status==='playing';
   if(fresh||!live){dlg.close();checked.clear();memo={};clues=[];tracking=false;holdUntil=0}
   if(dlg.open&&$('#trace-mode')&&old?.round!==s.round)dlg.close();
   $('#briefing').textContent=isMonster()?'Улики':'Пути к спасению';
   $('#transfer').hidden=$('#briefing').hidden=!live||!!s.editor;
   $('#quest').hidden=!s.chapter;
   if(s.chapter){
     const t=s.chapter,won=t.result==='won';
     if(won)localStorage.setItem('chapter-'+t.index,'1');
     $('#quest').textContent='Глава '+(t.index+1)+' · '+t.title+' — '+(won?(t.index===6?'Кампания пройдена':'Выполнено. Следующая глава доступна в меню кампании.'):t.result?'Попробуйте ещё раз':t.goal);
   }
   if(live&&isMonster()){
     if(old?.round!==s.round)checked.clear();
     const add=(uid,id,kind)=>{
       if(id&&!clues.some(c=>c.uid===uid)){clues.push({uid,id,kind,round:s.round});checked.delete(id)}
     };
     for(const n of s.noises)add(n.id,n.roomId,'Шум');
     for(const e of s.log)if(e.sound==='encounter'&&!fresh&&!old?.log.some(x=>x.id===e.id))add(e.id,s.killerPosition,'Контакт');
     clues=clues.filter(c=>s.round-c.round<4);
   }
   if(live&&!fresh&&!reduced()){
     const events=s.log.filter(e=>!old.log.some(o=>o.id===e.id));
     for(const e of events){
       let mode=e.sound,room=e.room;
       if(mode==='combat'&&s.lastCombat){
         const weapons=(s.lastCombat.used||[]).join(' ');
         mode=/револьвер/i.test(weapons)?'smoke':/меч/i.test(weapons)?'slash':'';
         room=s.killerPosition;
       }
       if(!room||!['secret-step','heal','repair','smoke','slash'].includes(mode))continue;
       const r=roomById(room),node=document.createElement('span');
       node.className='closeup '+mode;node.style.left=r.x*100+'%';node.style.top=r.y*100+'%';
       node.setAttribute('aria-hidden','true');
       node.innerHTML=mode==='repair'?'<i>⚙</i><i>⚙</i>':mode==='heal'?'<i>✚</i><i></i>':'<i></i><i></i>';
       board.append(node);setTimeout(()=>node.remove(),1650);
       if(mode==='secret-step'&&s.movement?.route){
         const origin=roomById(s.movement.route[0]),copy=node.cloneNode(true);
         copy.style.left=origin.x*100+'%';copy.style.top=origin.y*100+'%';board.append(copy);
         setTimeout(()=>copy.remove(),1650);
       }
     }
   }
   showHeat(s);stress();sync();
   if(s.movement&&!isMonster()&&s.movement.piece!==s.youId&&s.movement.piece!=='killer'&&$('#auto-ally').checked&&$('#observe-pref').checked&&Date.now()>holdUntil&&!pending())center(s.movement.route.at(-1));
 }
 return {update,clear,preview};
};

window.closingShot=theme=>{
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const gate='<rect x="58" y="12" width="103" height="100" fill="#ffe5ab"/>'+
   repeat(2,i=>'<g class="leaf side'+i+'"><path fill="#392923" d="M'+(58+i*51)+' 12h51v100h-51z"/><path d="M'+(65+i*51)+' 18h37v85h-37z" fill="#5b3a23" stroke="#996139"/></g>');
 const shots={
   shared:'<path fill="#d89152" d="M0 0H110V110H0Z"/><path fill="#341624" d="M110 0H220V110H110Z"/><path fill="#151c23" d="M0 105L110 40L220 105Z"/><circle fill="#fff3ca" cx="69" cy="33" r="20"/>',
   escape:gate+repeat(5,i=>'<g transform="translate('+(65+i*22)+' 64)"><g class="bolt" style="--j:'+i+'"><circle r="6" fill="none" stroke="#ffda73" stroke-width="3"/><path d="M0 5V24H6M0 19H5" stroke="#ffda73" stroke-width="3"/></g></g>'),
   garden:'<path fill="#efb575" d="M5 92Q92 -40 210 92Z"/><circle fill="#fff5aa" cx="113" cy="48" r="20"/><path fill="#12291d" d="M0 110V24L25 1L58 89L80 58L112 110L147 43L160 65L189 0L220 39V110Z"/><g class="gate">'+repeat(10,i=>'<path stroke="#091819" stroke-width="5" d="M'+(50+12*i)+' 22v88"/>')+'<path d="M46 35H165M46 74H165" stroke="#110e08" stroke-width="5"/></g>',
   rescue:'<g class="rescue-car"><path d="M26 92V67L53 55L65 23H151L169 55L193 67V92Z" fill="#1e3239"/><rect x="94" y="15" width="32" height="9" fill="#f3644d"/><path d="M63 53L72 30H144L157 53Z" fill="#668594"/>'+repeat(2,i=>'<circle cx="'+(55+i*110)+'" cy="72" r="12" fill="#ffffdd"/><path fill="#ffffcc55" d="M'+(55+i*110)+' 67l-67 43h134Z"/>')+'</g>',
   evacuation:'<polyline class="evac" fill="none" stroke="#ece097" stroke-width="4" points="10,81 59,28 100,68 154,40 204,12"/>'+repeat(4,i=>'<circle class="beacon" style="--j:'+i+'" fill="#fff0b2" r="8" cx="'+[59,100,154,204][i]+'" cy="'+[28,68,40,12][i]+'"/>'),
   butcher:'<g class="motor" transform="rotate(-17 110 55)"><rect x="68" y="51" width="137" height="28" rx="14" fill="#a99c86" stroke="#231d1b" stroke-dasharray="4 3" stroke-width="7"/><path d="M4 55H29V40H85V89H26V71H4Z" fill="#a54c20"/><path d="M34 38V21H78V39M34 53H68M34 63H68M34 73H68" stroke="#1b1916" stroke-width="6" fill="none"/></g>',
   ghost:repeat(4,i=>'<ellipse class="haze" style="--j:'+i+'" cx="'+(30+i*55)+'" cy="'+(20+19*i)+'" rx="110" ry="25" fill="#b9dded88"/>'),
   maniac:repeat(10,i=>'<rect class="shutter" style="--j:'+i+'" x="'+(14+39*(i%5))+'" y="'+(15+42*Math.floor(i/5))+'" width="25" height="33" fill="#e1ae62"/>')+'<path class="eyes" d="M86 46l14 5M123 51l14-5" stroke="#f98972" stroke-width="3"/>'
 };
 return shots[theme]?'<svg class="last-shot" viewBox="0 0 220 110">'+shots[theme]+'</svg>':'';
};
