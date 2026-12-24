'use strict';
function risk28(s,room,links){
 if(!room||!s.killerPosition)return 0;
 return s.killerPosition===room?2:links[room]?.includes(s.killerPosition)?1:0;
}
function review28(report){
 const heat={},danger={},notes=[],clashes=[];
 for(const m of report.routes)for(const id of m.route.slice(1))heat[id]=(heat[id]||0)+1;
 for(const e of report.events){
   if(e.review)notes.push(e.review.text);
   if(e.combat){
     clashes.push(e);
     const id=e.combat.room;if(id)danger[id]=(danger[id]||0)+1;
   }
 }
 const saved=clashes.filter(e=>e.combat.defended&&e.combat.lastHeart);
 const leaders=report.actors.filter(h=>h.id!=='killer').map(h=>({name:h.name,score:h.heals+h.repairs+h.guards+h.barriers})).sort((a,b)=>b.score-a.score);
 return {heat,danger,saved:saved.length,leaders:leaders.filter(h=>h.score&&h.score===leaders[0].score),
   key:saved.at(-1)||clashes.at(-1)||report.events.at(-1),notes:[...new Set(notes)]};
}
if(typeof module==='object')module.exports={risk28,review28};
if(typeof window!=='undefined')window.installWatch28=({pending,getState,me,isMonster,canAct,roomById,actionNoise,character,esc,socket,toast,sound})=>{
 const $=q=>document.querySelector(q),game=$('#game'),board=$('#manor-map'),frame=$('#map-frame');
 const create=(parent,tag,id)=>{const n=document.createElement(tag);n.id=id;parent.append(n);return n};
 const plan=create($('#crew27'),'details','plan28'),lines=create(board,'div','lines28');
 const status=create(frame,'div','vision28'),arrival=create(frame,'div','arrival28');
 const analysis=create($('#ending .more-tools'),'button','stats28'),report=create(document.body,'dialog','review28');
 analysis.textContent='Вклад и риски';
 const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body.matches('.economy,.still-manor')&&$('#scene-speed').value!=='off';
 const shared=s=>s?.status==='playing'&&!s.spectator&&!s.crossroads&&!isMonster();
 const short=h=>h.characterName.split(' ')[0];
 const palette=['#ffd585','#80d7ec','#c0ee90'];
 const drafts=new Map(),jobs={move:'Маршрут',repair:'Ремонт',search:'Поиск',guard:'Прикрыть',request:'Нужен предмет',cancel:'Снять задачу'};
 let path=[],selected='',key='',timer;
 const items={ammo:'Коробка патронов',revolver:'Револьвер',herb:'Лекарственное растение',camera:'Фотоаппарат',bandage:'Аптечка',lantern:'Фонарь',map:'План здания',axe:'Топор',sword:'Меч',shortSword:'Короткий меч',sedative:'Транквилизатор',adrenaline:'Адреналин',barricade:'Баррикада',toolbox:'Ящик с инструментами',amulet:'Амулет',trap:'Капкан',flare:'Ракета',fertilizer:'Удобрение',whiskey:'Виски'};
 const options=obj=>Object.entries(obj).map(([v,n])=>'<option value="'+esc(v)+'">'+esc(n)+'</option>').join('');
 const xy=id=>{const r=roomById(id);return [r.x*413,r.y*320]};
 const code=id=>roomById(id).code;
 function trace(ids,color,dash=false){
   const points=ids.map(xy);
   return '<g stroke="'+color+'" fill="none" stroke-width="1.7"><polyline points="'+points.map(p=>p.join(',')).join(' ')+'" '+(dash?'stroke-dasharray="4 3"':'')+'/>'+
     points.map(([x,y],i)=>{
       if(!i)return '<circle cx="'+x+'" cy="'+y+'" r="3"/>';
       const [a,b]=points[i-1];
       return '<path transform="translate('+((a+x)/2)+' '+((b+y)/2)+') rotate('+(Math.atan2(y-b,x-a)*180/Math.PI)+')" d="M-5 -4L1 0 -5 4"/>';
     }).join('')+'</g>';
 }
 function paint(){
   const s=getState();if(!shared(s)){lines.replaceChildren();return}
   const paths=[],rows=[];
   for(const [id,d] of drafts){
     const color=palette[s.teamCharacters.indexOf(id)]||palette[0];
     const h=s.players.find(h=>h.character===id);if(!h)continue;
     rows.push('<div style="color:'+color+'">'+esc(short(h))+' · '+esc(d.item?'Нужно — '+d.item:jobs[d.task])+' '+d.path.map(code).join(' → ')+' · '+esc(d.sender)+'</div>');
     paths.push(trace(d.path,color));
   }
   const svg='<svg viewBox="0 0 413 320" preserveAspectRatio="none">'+paths.join('')+(plan.open?trace(path,'white',true):'')+'</svg>';
   lines.innerHTML=svg;
   window.drawPlans29?.(s,drafts,lines);
   $('#chart28 .ink').innerHTML=svg;
   $('#route28').textContent=path.map(code).join(' → ')||'Отметьте комнаты на схеме';
   $('#notes28').innerHTML=rows.join('');
 }
 function setup(s){
   drafts.clear();path=[];selected=s.teamCharacters.join();
   plan.innerHTML='<summary>План команды · стрелки и запросы</summary><div id="grid28"><div id="chart28"><div class="ink"></div>'+
     MANOR.rooms.map(r=>'<button data-pin="'+r.id+'" title="'+esc(r.name)+'" style="left:'+r.x*100+'%;top:'+r.y*100+'%">'+r.code+'</button>').join('')+
     '</div><div><small>План видят только союзники до конца раунда. У каждого героя одна задача.</small><select aria-label="Герой для задачи" id="who28">'+
     options(Object.fromEntries(s.players.filter(h=>h.role==='survivor').map(h=>[h.character,h.characterName])))+
     '</select><select id="task28" aria-label="Задача">'+options(jobs)+'</select><select id="need28" aria-label="Запросить предмет" hidden>'+options(items)+'</select>'+
     '<p id="route28"></p><button id="undo28">Убрать шаг</button> <button id="send28">Передать команде</button><div id="notes28"></div></div></div>';
   $('#task28').onchange=()=>$('#need28').hidden=$('#task28').value!=='request';
   paint();
 }
 plan.ontoggle=()=>{if($('#chart28'))paint()};
 plan.onclick=e=>{
   const id=e.target.dataset.pin;
   if(id){
     const prev=path.at(-1);
     if(prev===id)return;
     if(path.length>=15||prev&&!MANOR.neighbors[prev].includes(id)&&!MANOR.passageExits[prev]?.includes(id))return toast('Выберите соседнюю комнату или отмените шаг.');
     path.push(id);paint();
   }
   if(e.target.id==='undo28'){path.pop();paint()}
   if(e.target.id==='send28'){
     const task=$('#task28').value;
     socket.emit('sketch28',{hero:$('#who28').value,task,item:$('#need28').value,path:task==='cancel'?[]:path.slice()},r=>{
       if(!r?.ok)return toast(r?.error||'Не удалось передать план');
       path=[];paint();
     });
   }
 };
 socket.on('sketch28',d=>{
   const s=getState();if(!shared(s)||s.round!==d.round)return;
   if(d.task==='cancel')drafts.delete(d.hero);else drafts.set(d.hero,d);
   paint();toast('Команда · '+(d.item||jobs[d.task]));
 });
 function outfit(s){
   const h=me();if(!h?.inventory||isMonster()||s.spectator)return;
   const mates=s.crossroads?[]:s.players.filter(p=>p.role==='survivor'&&p.id!==h.id&&p.hp&&!p.escaped);
   const paired=['ammo','revolver'].every(k=>h.inventory.some(c=>c.kind===k));
   for(const n of document.querySelectorAll('#inventory .inventory-object')){
     const c=h.inventory.find(v=>v.uid===n.querySelector('[data-pointer-item]')?.dataset.pointerItem);
     if(!c)continue;
     const combo=paired&&['ammo','revolver'].includes(c.kind);
     n.classList.toggle('paired28',combo);n.style.order=combo?(c.kind==='ammo'?'-1':'-2'):'';
     const mate=mates.find(p=>c.kind==='ammo'&&p.inventory.some(v=>v.kind==='revolver')||c.kind==='revolver'&&p.inventory.some(v=>v.kind==='ammo')||c.kind==='herb'&&p.hp===1||c.kind==='sedative'&&p.fear||c.kind==='camera'&&p.character==='sofia'||c.kind==='bandage'&&p.character==='marco');
     n.querySelector('.match28')?.remove();
     if(combo||mate){
       const tag=document.createElement('small');tag.className='match28';
       tag.textContent=combo?'Комплект · защита +4':'Пригодится · '+short(mate)+' · '+code(mate.position);
       n.prepend(tag);
     }
   }
 }
 function forecast(e){
   const s=getState(),n=e.target.closest?.('#actions [data-action]:enabled,.map-room.reachable,[data-move-to],#inventory [data-item]:enabled');
   if(!n||s?.status!=='playing'||isMonster()||!canAct()||s.phase!=='survivors'||s.pendingSearch||s.spectator){status.hidden=true;return}
   const h=me(),dest=n.dataset.room||n.dataset.moveTo,action=dest?pending():null;
   const type=n.dataset.action||(dest?action?.type||'move':'use-item'),itemId=n.dataset.item||action?.itemId;
   if(action&&!['move','use-item','unbarricade'].includes(type)){status.hidden=true;return}
   const choices=moves26(s,h,MANOR);
   const step=choices.find(v=>v.type===type&&(!dest||v.data.roomId===dest)&&(!itemId||v.data.itemId===itemId));
   if(!step||!dest&&choices.filter(v=>v.type===type&&(!itemId||v.data.itemId===itemId)).length>1){status.hidden=true;return}
   if(step.free&&h.freeDone){status.hidden=true;return}
   const [next,p]=after26(s,h,step);
   const remaining=moves26(next,p,MANOR).filter(v=>v.free!==step.free&&(v.free?!h.freeDone:!h.acted));
   const risk=risk28(s,p.position,MANOR.neighbors);
   status.textContent=(step.data.route||[p.position]).map(code).join(' → ')+' · '+roomById(p.position).name+' · '+(step.noise?(step.noise==='Возможен шум'?step.noise:'Шум · '+step.noise):type!=='move'&&actionNoise(type)||'Без шума')+
     (risk===2?' · Здесь убийца':risk?' · Убийца рядом':s.killerPosition?'':' · Убийца скрыт')+
     (step.change.choice?' · Сначала выберите карту':remaining.length?' · Затем '+[...new Set(remaining.map(v=>v.name.split(' · ')[0]))].slice(0,3).join(', '):' · Конец хода');
   status.hidden=false;
 }
 for(const ev of ['pointerover','focusin'])document.addEventListener(ev,forecast);
 function capture(type,data){
   const node=Array.from(document.querySelectorAll('#actions [data-action],#actions [data-supply],#inventory [data-item],#killer-hand [data-card]')).find(n=>
     n.dataset.action===type||data.itemId&&n.dataset.item===data.itemId||data.cardId&&n.dataset.card===data.cardId||type==='choose-supply'&&Number(n.dataset.supply)===data.choice);
   if(!node||!motion())return;
   const rect=node.getBoundingClientRect(),name=node.querySelector('span')?.innerText||node.innerText;
   if(!rect.width||!name)return;
   return ()=>{
     const b=frame.getBoundingClientRect(),x=b.x+b.width*.5,y=Math.max(60,Math.min(innerHeight-60,b.y+b.height*.5));
     const card=create(document.body,'div','played28');card.textContent=name.split('\n')[0].slice(0,48);
     card.animate([{transform:'translate('+rect.x+'px,'+rect.y+'px) rotate(7deg)',opacity:.85},{transform:'translate('+(x-70)+'px,'+(y-40)+'px) rotate(-8deg) scale(.8)',opacity:1,offset:.7},{transform:'translate('+(x-70)+'px,'+(y-40)+'px) scale(.47)',opacity:0}],{duration:$('#scene-speed').value==='fast'?360:750,easing:'ease-out'}).onfinish=()=>card.remove();
   };
 }

 const breath=new Audio('/assets/breath28.wav');breath.loop=true;
 function mix(){
   const s=getState();
   const danger=s?.status==='playing'&&!s.paused&&!isMonster()&&!s.spectator?risk28(s,me()?.position,MANOR.neighbors):0;
   board.dataset.danger28=danger;
   const pressure=!s||s.status!=='playing'||s.paused?0:s.pendingAttack?3:Math.min(3,danger+
     (!isMonster()&&(me()?.hp===1||me()?.fear>1)?1:0)+(s.radio.complete&&s.radio.countdown<=2?1:0));
   board.dataset.pressure32=pressure;
   sound.proximity(pressure);
   const fear=s?.status==='playing'&&!s.paused&&!isMonster()&&!s.spectator?Math.min(3,me()?.fear||0):0;
   const wound42=s?.status==='playing'&&!s.paused&&!isMonster()&&!s.spectator&&me()?.hp===1&&!me().escaped;
   breath.playbackRate=wound42?({anna:1.13,marco:.98,william:1.06,sofia:1.1,johnson:.94}[me().character]||1):1;
   breath.volume=Math.min(.28,(s?.pendingAttack?.045:.085)*Math.max(danger,fear*.75,wound42?.68:0))*sound.effectsVolume/100;
   if(document.hidden||!sound.enabled||!breath.volume)breath.pause();
   else if(breath.paused)breath.play().catch(()=>{});
 }
 document.addEventListener('visibilitychange',mix);
 $('#mix-effects').addEventListener('input',()=>queueMicrotask(mix));
 $('#sound-btn').addEventListener('click',()=>queueMicrotask(mix));
 function announce(h,text){
   clearTimeout(timer);
   const portrait=character(h)?.portrait;
   arrival.innerHTML=(portrait?'<img alt="" src="/assets/official/'+esc(portrait)+'.webp">':'')+'<span>'+esc(text)+'</span>';
   arrival.hidden=false;
   timer=setTimeout(()=>arrival.hidden=true,$('#scene-speed').value==='fast'?1150:2300);
 }
 function focus(s){
   if(s.pendingAttack)return s.pendingAttack.currentTargetId;
   if(s.phase==='monster')return 'killer';
   if(s.phase==='equipment')return s.equipmentTargetId;
   return s.actingHeroId||(!isMonster()&&s.phase==='survivors'?s.youId:null);
 }
 function hero(s,id){return s.players.find(p=>id==='killer'?p.role==='monster':p.id===id)}
 function transition(old,s){
   const id=focus(s),h=hero(s,id);
   const fight=s.log.some(e=>e.sound==='combat'&&!old.log.some(v=>v.id===e.id))&&s.lastCombat;
   if(fight||s.pendingAttack&&!old.pendingAttack){
     const target=fight?old.pendingAttack?.currentTargetId:id;
     const defender=hero(s,target);
     if(!defender)return;
     const room=defender.position||s.killerPosition;
     if(motion())board.dispatchEvent(new CustomEvent('impact28',{detail:{room,target:isMonster()?'killer':target,hit:fight&&!fight.defended}}));
     announce(defender,fight?short(defender)+' · '+fight.dice.join(' + ')+' · '+fight.total+' / '+fight.strength+(fight.defended?' · Защита':' · Ранение'):'Столкновение · '+short(defender));
     return;
   }
   if(!h||id===focus(old)||s.spectator)return;
   announce(h,(s.phase==='equipment'?'Экипировка · ':'Ход · ')+h.characterName);
   const piece=board.querySelector('[data-piece="'+CSS.escape(id)+'"]');
   if(s.movement||!piece||!motion()||!document.body.classList.contains('follow')||!h.position||document.querySelector('dialog[open]'))return;
   const box=frame.getBoundingClientRect(),at=piece.getBoundingClientRect();
   const dx=Math.max(-36,Math.min(36,(box.left+box.width/2-at.left)*.16));
   const dy=Math.max(-30,Math.min(30,(box.top+box.height/2-at.top)*.16));
   frame.animate([{translate:'0px 0px',scale:'1'},{translate:dx+'px '+dy+'px',scale:'1.055',offset:.45},{translate:'0px 0px',scale:'1'}],{duration:940,easing:'ease-in-out'});
 }
 analysis.onclick=()=>{
   const s=getState();if(s?.status!=='ended'||!s.report)return;
   const {danger,saved,leaders,key,notes}=review28(s.report);
   const peak=Math.max(0,...Object.values(danger));
   report.innerHTML='<button autofocus>Закрыть</button><h2>Следы партии</h2><p>Командный вклад · '+
     (leaders.length?leaders.map(v=>esc(v.name)).join(', ')+' — '+leaders[0].score:'нет очков')+
     '</p><small>По одному очку за лечение, ремонт, отражённую атаку и работу с баррикадой.</small><p>Защит на последнем здоровье · '+saved+
     '</p><p>Больше всего столкновений · '+(peak?Object.keys(danger).filter(id=>danger[id]===peak).map(id=>roomById(id).name).join(', ')+' ('+peak+')':'не было')+
     '</p><div class="layer31"></div><div class="heat28"></div><small class="scale31"></small><h3>Ключевой эпизод</h3><p>'+esc(key?.text||s.endReason)+'</p>'+
     (s.report.outcome?.missed?.length?'<h3>Пропущенные находки</h3>'+s.report.outcome.missed.map(m=>'<p>Раунд '+m.round+' · '+esc(m.name)+'</p>').join(''):'')+
     (notes.length?'<h3>Другие варианты решений</h3>'+notes.map(n=>'<p>'+esc(n)+'</p>').join(''):'');
   const layers=report.querySelector('.layer31');
   for(const [mode,label] of Object.entries({all:'Все',team:'Выжившие',killer:'Убийца',combat:'Столкновения'})){
     const b=document.createElement('button');layers.append(b);b.textContent=label;b.dataset.reportLayer=mode;
     b.onclick=()=>{
       for(const btn of layers.children)btn.setAttribute('aria-pressed',String(btn===b));
       const counts=reportLayer(s.report,mode),max=Math.max(1,...Object.values(counts));
       report.querySelector('.heat28').innerHTML=MANOR.rooms.map(r=>'<span style="left:'+r.x*100+'%;top:'+r.y*100+'%;background:rgba('+(mode==='team'?'22,115,98,':'181,54,24,')+(.18+.82*(counts[r.id]||0)/max)+')">'+r.code+' · '+(counts[r.id]||0)+'</span>').join('');
       report.querySelector('.scale31').textContent=(mode==='combat'?'Всего столкновений':'Входов в комнаты')+' · '+Object.values(counts).reduce((a,v)=>a+v,0);
     };
   }
   layers.firstChild.click();
   report.querySelector('button').onclick=()=>report.close();report.showModal();
 };
 function clear(){
   if(report.open)report.close();
   clearTimeout(timer);arrival.hidden=status.hidden=analysis.hidden=plan.hidden=true;
   draftReset();plan.open=false;selected=key='';breath.pause();sound.proximity(0);
   delete board.dataset.pressure32;delete board.dataset.danger28;delete game.dataset.look28;
 }
 function draftReset(){path=[];drafts.clear();lines.replaceChildren()}
 function update(old,s){
   status.hidden=true;
   if(s.status!=='playing'){clear();analysis.hidden=s.status!=='ended'||!s.report;return}
   analysis.hidden=true;game.dataset.look28=isMonster()?s.killerCharacter:'team';
   plan.hidden=!shared(s);
   if(!plan.hidden){
     if(selected!==s.teamCharacters.join())setup(s);
     if(key!==s.matchId+'-'+s.round){draftReset();key=s.matchId+'-'+s.round;paint()}
   }else draftReset();
   mix();outfit(s);
   if(old?.status==='playing'&&old.matchId===s.matchId&&!s.editor&&!old.editor)transition(old,s);
 }
 return {capture,update,clear};
};
