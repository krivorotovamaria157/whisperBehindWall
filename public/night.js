'use strict';
// Pure helpers also run under node:test. Inputs are already projected for one seat.
function exitReady(s,h){
 if(!h?.hp||h.escaped||h.role!=='survivor')return false;
 const team=s.crossroads?[h]:s.players.filter(v=>v.role==='survivor'&&v.hp&&!v.escaped);
 return (s.crossroads?h.keys>=3:s.keysFound>=5)&&team.every(v=>v.position===h.position)&&
   (h.position==='k1'||h.position==='z5'&&team.some(v=>v.inventory?.some(c=>c.kind==='map')));
}
function highlights(events){
 const picks=new Map();
 function mark(key,i,title,rank=0){
   if(!picks.has(key)||picks.get(key).rank<=rank)picks.set(key,{i,title,rank});
 }
 let previous;
 events.forEach((e,i)=>{
   const c=e.combat;
   if(c)mark('fight',i,'Бой с минимальным отрывом',-Math.abs(c.total-c.strength));
   if(e.cue==='key'&&!e.text?.includes('Передача ключа')||e.found==='map'&&!e.discarded||e.offeredMap&&!e.discarded?.includes('План здания'))
     mark('item',i,e.cue==='key'?'Найден ключ':'Получен план здания',e.cue==='key'?1:2);
   if(e.discarded?.includes('План здания'))mark('miss',i,'План здания остался в сбросе');
   if(e.cue==='wound'||e.cue==='death')mark('hit',i,'Самый тяжёлый удар',e.cue==='death'?3:e.text?.includes('×2')?2:1);
   if(e.cue==='escape')mark('escape',i,'Побег');
   const f=e.snapshot;
   if(!f)return;
   if(previous?.readyExit?.some(id=>!f.readyExit?.includes(id)&&!f.team.find(p=>p.id===id)?.escaped))
     mark('lost',i,'Условия побега утрачены');
   if(f.progress===5&&previous?.progress<5)mark('radio',i,'Передатчик заработал');
   if(f.team.some(p=>p.hp===1&&p.escaped&&!previous?.team.find(q=>q.id===p.id)?.escaped))
     mark('escape',i,'Побег с последним здоровьем',2);
   previous=f;
 });
 if(events.length)mark('end',events.length-1,'Развязка');
 return [...picks.values()].sort((a,b)=>a.i-b.i).filter((v,i,a)=>v.i!==a[i+1]?.i);
}
if(typeof module!=='undefined')module.exports={exitReady,highlights};
if(typeof window!=='undefined')window.installNight=function({socket,getState,me,isMonster,roomById,esc,itemNoise,movePath,walkFrames,locateRoom}){
 const $=q=>document.querySelector(q),board=$('#manor-map'),frame=$('#map-frame');
 const low=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const opt=(id,text,on=true)=>{
   const label=document.createElement('label'),box=document.createElement('input');
   box.type='checkbox';box.id=id;box.checked=(localStorage.getItem(id)??String(on))==='true';
   box.onchange=()=>localStorage.setItem(id,box.checked);
   label.append(box,' '+text);$('#reading').append(label);return box;
 };
 const effects=opt('cinema18','Погода и сцены действий'),remind=opt('remind18','Подсказки перед завершением хода');
 const observe=opt('watch18','Показывать выбор союзника');
 const label=id=>roomById(id).code+' · '+roomById(id).name;
 const xy=id=>[roomById(id).x*413,roomById(id).y*320];
 const ink=document.createElementNS('http://www.w3.org/2000/svg','svg');
 ink.id='layers18';ink.setAttribute('viewBox','0 0 413 320');ink.setAttribute('aria-hidden','true');board.append(ink);
 $('#map-center').insertAdjacentHTML('beforebegin','<button class="map-zoom" id="layers-btn" aria-expanded="false">Слои</button>');
 frame.insertAdjacentHTML('beforebegin','<div id="layers-panel" hidden></div>');
 const panel=$('#layers-panel'),toggle=$('#layers-btn');
 const modes={search:'Поиск',exit:'Пути к выходам',walls:'Баррикады',noise:'Шум',risk:'Возможный ход',orders:'Задачи'};
 panel.innerHTML=Object.entries(modes).map(([k,v])=>'<button data-layer="'+k+'" aria-pressed="false">'+v+'</button>').join('')+'<button id="layers-reset">Сбросить</button><small></small>';
 const selected=new Set();
 toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',!panel.hidden)};
 panel.onclick=e=>{
   const k=e.target.dataset.layer;
   if(e.target.id==='layers-reset')selected.clear();
   else if(k)selected.has(k)?selected.delete(k):selected.add(k);
   draw(getState());
 };
 function draw(s){
   if(!s||s.status!=='playing')return;
   const h=me(),hunter=isMonster(),at=h?.position;
   const notes=[],g=[],pins=new Map();
   for(const b of panel.querySelectorAll('[data-layer]')){
     const k=b.dataset.layer;
     b.hidden=hunter&&['exit','orders'].includes(k)||k==='orders'&&s.crossroads;
     if(b.hidden)selected.delete(k);
     b.setAttribute('aria-pressed',selected.has(k));
   }
   toggle.textContent=selected.size?'Слои · '+selected.size:'Слои';
   const pin=(id,color,text,r=15)=>{
     const [x,y]=xy(id);
     const slot=pins.get(id)||0;
     if(text!=='·')pins.set(id,slot+1);
     const px=[0,0,-18,18,18,-18][slot%6],py=[-14,18,3,3,16,16][slot%6];
     g.push('<g transform="translate('+x+' '+y+')"><circle r="'+r+'" stroke="'+color+'" stroke-width="1.5" fill="none"/><text x="'+px+'" y="'+py+'" fill="'+color+'">'+esc(text)+'</text></g>');
   };
   if(selected.has('search')){
     const rooms=MANOR.rooms.filter(r=>r.search);
     for(const r of rooms)pin(r.id,'#8effde','✦');
     notes.push(hunter?'Комнаты со знаком поиска':s.searchCardsLeft?'Места поиска · карт осталось '+s.searchCardsLeft:'Колода поиска пуста');
   }
   if(selected.has('exit')&&at){
     for(const id of ['k1','z5']){
       const path=movePath(at,id,20),color=id==='k1'?'#ffcf76':'#bcb3ff';
       const pts=path.flatMap((p,i)=>i?walkFrames([path[i-1],p],xy(path[i-1]),xy(p),1,1)?.points.slice(1)||[xy(p)]:[xy(p)]);
       if(pts.length>1)g.push('<polyline fill="none" stroke="'+color+'" stroke-width="2" stroke-dasharray="4 2" points="'+pts.join(' ')+'"/>');
       pin(id,color,roomById(id).code,19);
       notes.push(roomById(id).name+' · '+(!path.length?'путь закрыт':path.length===1?'вы здесь':(path.length-1)+' перех.')+(id==='z5'?' · нужен план':''));
     }
   }
   if(selected.has('walls')){
     for(const edge of s.barricades){
       const [a,b]=edge.split('|'),[x,y]=xy(a),[u,v]=xy(b);
       const p=walkFrames([a,b],[x,y],[u,v],1,1)?.points;
       const [cx,cy]=p?.[Math.floor(p.length/2)]||[(x+u)/2,(y+v)/2];
       g.push('<text x="'+cx+'" y="'+cy+'" fill="#ff977c">✕</text>');
     }
     notes.push('Баррикады · '+s.barricades.length);
   }
   if(selected.has('noise')){
     const count=new Map();for(const n of s.noises)count.set(n.roomId,(count.get(n.roomId)||0)+1);
     for(const [id,n] of count)pin(id,'#ffe160','▲ '+n,22);
     notes.push('Видимый шум · '+s.noises.length);
   }
   if(selected.has('risk')){
     const source=hunter?s.noises.at(-1)?.roomId:s.killerPosition||s.lastKnownKillerPosition;
     if(source&&roomById(source)){
       pin(source,'#ff8368','?',18);
       for(const id of MANOR.neighbors[source])pin(id,'#ffa78b','·',11);
       notes.push('Гипотеза · соседи '+roomById(source).code+(hunter?' по шуму':' по видимой или последней известной позиции')+' · без учёта карт');
     }else notes.push('Нет видимых ориентиров');
   }
   if(selected.has('orders')){
     for(const p of s.players)for(const [tasks,r] of [[s.tasks,s.round],[s.nextTasks,s.round+1]]){
       const task=tasks?.[p.id];if(!task||!p.hp||p.escaped)continue;
       const dest=task.path.at(-1);
       pin(dest,'#96fff3',p.characterName[0]+r,24);notes.push(p.characterName.split(' ')[0]+' → '+roomById(dest).code+' · Р'+r);
     }
     if(!Object.keys(s.tasks||{}).length&&!Object.keys(s.nextTasks||{}).length)notes.push('Задачи назначаются в «Общем плане»');
   }
   ink.innerHTML=g.join('');panel.querySelector('small').textContent=notes.join('   /   ');
 }
 socket.on('task-board',()=>draw(getState()));

 // Keep action targets and keyboard shortcuts intact when giving advice.
 const tip=document.createElement('aside');tip.id='gear18';tip.hidden=true;tip.setAttribute('role','tooltip');document.body.append(tip);
 const hide=()=>{tip.hidden=true};
 function inspect(e){
   const el=e.target.closest('#inventory .item-card');
   const p=me(),c=p?.inventory?.find(c=>c.uid===el?.dataset.pointerItem);
   if(!el||!c||getState()?.status!=='playing'||isMonster())return hide();
   const text=[],has=k=>p.inventory.some(v=>v.kind===k);
   if(c.kind==='revolver'||c.kind==='ammo')text.push(!has('revolver')?'Нужен револьвер':!has('ammo')?'Нет патронов':'К защите +4 · одна коробка');
   else if(c.defense)text.push('При защите +'+c.defense+(c.kind==='sword'?' · убийца доберёт карту':''));
   else if(c.kind==='map'&&getState().crossroads)text.push('Личный побег через З5 с тремя ключами');
   else if(c.action==='passive')text.push(c.text);
   const row=el.closest('.inventory-object');
   if(row?.querySelector('[data-item]'))text.push(row.querySelector('[data-item]:enabled')?'Можно применить сейчас':'Сейчас недоступно');
   const give=[...row?.querySelectorAll('[data-give]:enabled')||[]].map(b=>getState().players.find(v=>v.id===b.dataset.recipient)?.characterName);
   if(give.length)text.push('Передать · '+give.join(', '));
   if(itemNoise(c))text.push('▲ '+itemNoise(c));
   tip.textContent=[c.name,...text].join('\n');tip.hidden=false;
   const box=el.getBoundingClientRect();
   tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,box.x))+'px';
   tip.style.top=Math.max(6,box.top>tip.offsetHeight+6?box.top-tip.offsetHeight-6:Math.min(innerHeight-tip.offsetHeight-6,box.bottom+6))+'px';
 }
 for(const type of ['pointerover','focusin'])$('#inventory').addEventListener(type,inspect);
 for(const type of ['pointerleave','focusout','pointerdown','dragstart'])$('#inventory').addEventListener(type,hide);
 let scrollFrame=0;
 window.addEventListener('scroll',()=>{
   if(tip.hidden||scrollFrame)return;
   scrollFrame=requestAnimationFrame(()=>{
     scrollFrame=0;
     if(tip.hidden)return;
     const target=$('#inventory .item-card:hover')||$('#inventory .item-card:focus-within');
     if(target)inspect({target});else hide();
   });
 },true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
 function advice(){
   $('#advice18')?.remove();
   const s=getState(),p=me(),end=$('#actions [data-action="finish-free"]:enabled');
   if(!end||!remind.checked||!p||s?.status!=='playing'||isMonster())return;
   const hints=[];
   if(exitReady(s,p))hints.push('Побег в начале раунда · оставайтесь у выхода');
   if(!s.reward&&s.routes?.some(r=>r.locations[r.progress]===p.position))hints.push('Вы на этапе плана');
   if($('#inventory [data-give]:enabled')||$('#actions [data-action^="give-key"]:enabled'))hints.push('Доступна передача');
   if($('#inventory [data-item]:enabled')||$('#actions [data-action="secret-step"]:enabled'))hints.push('Есть дополнительное действие');
   if(hints.length){
     const note=document.createElement('small');note.id='advice18';note.textContent=hints.join(' · ');end.append(note);
   }
 }
 remind.addEventListener('change',advice);
 new MutationObserver(advice).observe($('#actions'),{childList:true});
 $('#history h2').insertAdjacentHTML('afterend','<button id="digest18">Сводка</button>');
 const dialog=document.createElement('dialog');dialog.className='atlas';dialog.id='recap18';document.body.append(dialog);
 function recap(round){
   const s=getState();
   const rows=(s.digest||[]).filter(e=>e.round===round);
   dialog.innerHTML='<header><h2>Раунд '+round+'</h2><button data-close>Закрыть</button></header><section><button data-round="'+(s.round-1)+'" '+(s.round===1?'disabled':'')+'>Прошлый</button> <button data-round="'+s.round+'">Текущий</button>'+
     (rows.map(e=>'<p>'+(e.room?'<button data-locate="'+esc(e.room)+'">'+roomById(e.room).code+' ↗</button> ':'')+esc(e.text)+'</p>').join('')||'<p>Пока нет событий</p>')+'</section>';
   if(!dialog.open)dialog.showModal();
 }
 $('#digest18').onclick=()=>recap(Math.max(1,getState().round-1));
 dialog.onkeydown=e=>e.stopPropagation();
 dialog.onclick=e=>{
   if(e.target.dataset.round)return recap(+e.target.dataset.round);
   if(e.target===dialog||e.target.matches('[data-close],[data-locate]'))dialog.close();
   if(e.target.dataset.locate)locateRoom(e);
 };
 const status=document.createElement('div');status.id='ally18';status.hidden=true;frame.append(status);
 let timer,reset,pan;
 function caption(text){
   if(status.textContent!==text)status.textContent=text;
   status.hidden=false;clearTimeout(timer);timer=setTimeout(()=>status.hidden=true,2800);
 }
 function restore(){
   clearTimeout(reset);
   if(pan){$('#map-viewport').scrollTo({...pan,behavior:'smooth'});pan=null}
 }
 function release(){pan=null;clearTimeout(reset)}
 for(const type of ['wheel','pointerdown','touchstart'])frame.addEventListener(type,release,{passive:true});
 socket.on('game-pointer',d=>{
   const s=getState();
   if(!observe.checked||!$('#pref-follow').checked||!d.actor||s?.status!=='playing'||isMonster()||s.crossroads)return;
   const h=s.players.find(v=>v.id===d.actor&&v.controllerId===d.playerId);
   if(!h)return;
   const name=d.kind==='item'?h.inventory.find(v=>v.uid===d.id)?.name:
     d.kind==='room'&&roomById(d.id)?label(d.id):d.kind==='action'?({move:'Перемещение',search:'Поиск',repair:'Ремонт',unbarricade:'Снять баррикаду','clear-fear':'Снять страх','finish-free':'Завершить ход','secret-step':'Тайный проход'})[d.id]:null;
   if(!name)return;
   caption(h.characterName+' · '+(d.click?'выбор':'смотрит')+' · '+name);
   const v=$('#map-viewport');
   if(!low()&&d.kind==='room'&&d.click&&$('#pref-camera').checked&&v.scrollWidth>v.clientWidth+3){
     pan??={left:v.scrollLeft,top:v.scrollTop};
     const r=roomById(d.id);
     v.scrollTo({left:r.x*v.scrollWidth-v.clientWidth/2,top:r.y*v.scrollHeight-v.clientHeight/2,behavior:'smooth'});
     clearTimeout(reset);reset=setTimeout(restore,2100);
   }
 });
 const attach=window.attachChronicle;
 window.attachChronicle=s=>{
   attach(s);
   const list=highlights(s.report.events);
   const box=document.createElement('details');box.id='moments18';
   box.innerHTML='<summary>Ключевые моменты · '+list.length+'</summary>';
   for(const {i,title} of list){
     const e=s.report.events[i],b=document.createElement('button');
     b.textContent='Р'+e.round+' · '+title;b.title=e.text;
     b.onclick=()=>{
       const seek=$('#replay-step');seek.value=i+1;seek.dispatchEvent(new Event('input'));
       $('#route-film').scrollIntoView({block:'nearest'});
       const pick=$('#fork-point');
       if(pick){
         const n=s.report.fork.points.findLastIndex(p=>p.step<=i);
         if(n>=0)pick.selectedIndex=n;
       }
     };
     box.append(b);
   }
   $('.film-tools').after(box);
 };

 function fx(parent,kind,x,y){
   const el=document.createElement('span');el.setAttribute('aria-hidden','true');
   el.className='night-fx '+kind;el.style.left=x+'%';el.style.top=y+'%';
   parent.append(el);setTimeout(()=>el.remove(),1250);return el;
 }
 function impact(r,kind){if(!r)return;
   const node=fx(board,kind,r.x*100,r.y*100);
   for(let i=0;i<10;i++){
     const shard=document.createElement('i');node.append(shard);
     const angle=i*2.4,speed=18+(i%4)*8;
     shard.animate(Array.from({length:9},(_,j)=>{
       const t=j/8;
       return {opacity:1-t*t,transform:'translate('+Math.cos(angle)*speed*t+'px,'+(Math.sin(angle)*speed*t+(kind==='shot'?-38:40)*t*t)+'px) rotate('+i*t*120+'deg) scale('+(kind==='shot'?1+t*3:1)+')'};
     }),{duration:540+i*54});
   }
 }
 function reveal(){
   const card=$('#actions .item-card');if(!card)return;
   const r=card.getBoundingClientRect();
   const chest=fx(document.body,'drawer',0,0);
   chest.style.left=(r.x+r.width*.5)+'px';chest.style.top=(r.y+r.height*.5)+'px';
   card.animate([{transform:'perspective(500px) rotateY(-98deg) scale(.5)',opacity:.1},{transform:'perspective(500px) rotateY(6deg) scale(1.02)',opacity:1,offset:.81},{transform:'none'}],{duration:500,delay:80,easing:'ease-out'});
 }
 function collect(card){
   const end=card.kind==='key'?$('#objective-note'):$('#inventory [data-pointer-item="'+CSS.escape(card.uid)+'"]')||$('#inventory');
   const a=$('#actions').getBoundingClientRect(),b=end.getBoundingClientRect();
   const ghost=fx(document.body,'found18',0,0);ghost.textContent=card.name;
   const start='translate('+(a.x+30)+'px,'+a.y+'px)';
   ghost.animate([{transform:start+' rotate(-9deg)'},{transform:'translate('+Math.min(innerWidth-100,b.x+b.width*.5)+'px,'+Math.min(innerHeight-40,b.y)+'px) scale(.25)',opacity:0}],{duration:540,easing:'ease-in',fill:'forwards'});
 }
 function clear(){
   hide();release();dialog.close();selected.clear();ink.replaceChildren();panel.hidden=true;toggle.setAttribute('aria-expanded','false');
   status.hidden=true;document.querySelectorAll('.night-fx').forEach(n=>n.remove());board.removeAttribute('data-strike');
 }
 function update(old,s){
   hide();
   if(s.status!=='playing'||old?.matchId!==s.matchId)clear();
   if(s.status!=='playing')return;
   draw(s);advice();
   $('#digest18').textContent=s.round>1?'Сводка · Р'+(s.round-1):'Сводка';
   if(old?.round!==s.round&&old?.matchId===s.matchId&&dialog.open)recap(s.round-1);
   if(!old||s.matchId!==old.matchId||old.status!=='playing')return;
   const events=s.log.filter(e=>!old.log.some(o=>o.id===e.id));
   if(observe.checked&&$('#pref-follow').checked&&!isMonster()&&!s.crossroads){
     const result=events.find(e=>e.audience==='survivors'&&e.actorId&&!s.controlledIds.includes(e.actorId));
     if(result)caption(result.text);
   }
   if(!effects.checked||low()||document.hidden)return;
   if(s.pendingSearch&&s.pendingSearch.uid!==old.pendingSearch?.uid)reveal();
   const c=old.pendingSearch;
   if(c&&!s.pendingSearch&&(s.players.find(p=>p.id===old.youId)?.inventory?.some(v=>v.uid===c.uid)||c.kind==='key'&&events.some(e=>e.sound==='key')))collect(c);
   const id=s.killerPosition,room=roomById(id);
   if(room&&(events.some(e=>e.sound==='roar')||s.pendingAttack&&old.pendingAttack?.currentTargetId!==s.pendingAttack.currentTargetId)){
     const strike=fx(board,'strike18 '+s.killerCharacter,room.x*100,room.y*100);
     strike.innerHTML='<i></i><b></b>';
     board.dataset.strike=s.killerCharacter;
     setTimeout(()=>{if(!board.querySelector('.strike18'))board.removeAttribute('data-strike')},1260);
   }
   if(events.some(e=>e.sound==='combat')&&s.lastCombat?.used?.some(n=>/револьвер/i.test(n)))impact(room,'shot');
   for(const edge of old.barricades)if(!s.barricades.includes(edge)){
     const pt=MANOR.doorMarks[edge];if(pt)impact({x:pt[0]/413,y:pt[1]/320},'chips');
   }
 }
 return {update,clear};
};
