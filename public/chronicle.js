'use strict';
window.installChronicle=({$,all,getState,me,isMonster,board,game,open,dlg,esc,roomById,movePath,reduced,sound})=>{
 const rooms=MANOR.rooms,code=id=>roomById(id)?.code||'—';
 const team=s=>s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped);
 const modes={move:'Перейти',search:'Обыскать',repair:'Ремонт',calm:'Снять страх',passage:'Тайный ход',wait:'Без плана'};
 const extra={none:'Без дополнения',give:'Передать предмет',free:'Применить предмет',passage:'Тайный ход'};
 function options(values,v){return Object.entries(values).map(([id,t])=>'<option value="'+esc(id)+'" '+(id===v?'selected':'')+'>'+esc(t)+'</option>').join('')}
 $('#draft').insertAdjacentHTML('afterend','<button id="whole-round" hidden>Раунд</button>');
 const shelf=$('#whole-round'),entry=document.createElement('div');
 entry.id='plan-note';entry.hidden=true;$('#action-heading').after(entry);
 let plans={},key;
 const range=h=>h.character==='william'?3:2;
 function check(s){
   const people=team(s),repairs=people.filter(h=>plans[h.id]?.main==='repair');
   const end={},issues={},full={};
   for(const h of people){
     const p=plans[h.id];end[h.id]=h.position;issues[h.id]=[];
     if(!p)continue;
     const warn=t=>issues[h.id].push(t),r=h.position;
     const lantern=h.inventory?.some(c=>c.kind==='lantern'),sofia=h.character==='sofia';
     if(p.main==='move'&&!h.acted){
       const path=movePath(r,p.to,range(h));
       if(!path.length||path.length===1&&range(h)<3)warn('Нет допустимого маршрута');
       else {end[h.id]=p.to;if(path.length===4&&!s.flare)warn('▲ Третий шаг создаст шум')}
     }
     if(!h.acted&&p.main==='search'){
       if(!roomById(r)?.search)warn('Искать можно в К2, С4 и З4');
       if(!s.searchCardsLeft)warn('Поиск исчерпан');
     }
     if(!h.acted&&p.main==='repair'){
       if(r!=='s1')warn('Нужна Гостиная');
       if(repairs.filter(a=>!a.acted).length>1||s.radio.repairedThisRound)warn('Только один ремонт за раунд');
       if(s.radio.complete)warn('Ремонт завершён');
     }
     if(!h.acted&&p.main==='calm'&&!h.fear)warn('Нет страха');
     if(!h.acted&&['search','repair'].includes(p.main)&&s.killerPosition===r)warn('Здесь убийца');
     if(p.main==='passage'&&!h.acted||p.extra==='passage'){
       const target=MANOR.passageExits[end[h.id]]?.[0];
       if(!target||!(lantern||sofia))warn('Нет прохода или доступа');
       else if(!!(lantern&&sofia)!==(p.extra==='passage'))warn('У Софии с фонарём проход дополнительный, у остальных основной');
       else end[h.id]=target;
     }
     if(!h.acted&&p.main==='passage'&&p.extra==='passage')warn('Выберите один проход');
     if(p.extra==='free'&&!h.inventory?.some(c=>c.action==='free'))warn('Нет дополнительного предмета');
   }
   for(const h of people){
     const p=plans[h.id];if(p?.extra!=='give'||h.freeDone)continue;
     const target=people.find(a=>a.id===p.other&&a!==h);
     if(!h.inventory?.length)issues[h.id].push('Рюкзак пуст');
     if(!target||end[h.id]!==end[p.other])issues[h.id].push('Запланируйте встречу');
     else if(target.inventory.length+(full[p.other]=(full[p.other]||0)+1)>target.maxSlots)issues[h.id].push('У получателя нет места');
   }
   return {issues,end};
 }
 function reminder(s){
   const h=me(),p=plans[h?.id];
   entry.hidden=!p||h.freeDone||s.status!=='playing'||isMonster()||s.phase!=='survivors'||!h.hp||h.escaped;
   if(entry.hidden)return;
   const {issues,end}=check(s);
   entry.textContent=(h.acted?'Основное выполнено':modes[p.main]+' · '+code(end[h.id]))+' / '+extra[p.extra]+' '+issues[h.id].join(' · ');
 }
 shelf.onclick=()=>{
   const s=getState(),heroes=team(s),locations=Object.fromEntries(rooms.map(r=>[r.id,r.code+' · '+r.name]));
   open('План раунда · '+s.round,'<p>Личный план. Проверка учитывает известные проходы и конечные позиции. Выполняйте действия вручную в нужном порядке.</p>'+
    heroes.map(h=>{
      const p=plans[h.id]||{};
      return '<article class="round-row" data-person="'+h.id+'"><strong>'+esc(h.characterName)+' · '+code(h.position)+'</strong><small>'+esc(h.inventory.map(c=>c.name).join(' · ')||'Рюкзак пуст')+'</small>'+
      '<select aria-label="Основное" '+(h.acted?'disabled':'')+'>'+options(modes,p.main||'wait')+'</select><select aria-label="Куда">'+options(locations,p.to||h.position)+'</select>'+
      '<select aria-label="Дополнительное" '+(h.freeDone?'disabled':'')+'>'+options(extra,p.extra)+'</select><select aria-label="Получатель">'+options(Object.fromEntries(heroes.filter(a=>a!==h).map(a=>[a.id,a.characterName])),p.other)+'</select><output></output></article>'
    }).join('')+'<button id="clear-round">Сбросить план</button><details><summary>События раунда</summary>'+s.log.filter(e=>e.round===s.round).map(e=>'<p>'+esc(e.text)+'</p>').join('')+'</details>');
   const rows=all('.round-row');
   function redraw(save){
     for(const row of rows){
       const [a,b,c,d]=row.querySelectorAll('select');
       b.hidden=a.value!=='move'||a.disabled;d.hidden=c.value!=='give'||c.disabled;
       if(save)plans[row.dataset.person]={main:a.value,to:b.value,extra:c.value,other:d.value};
     }
     const {issues,end}=check(s);
     for(const row of rows){
       const id=row.dataset.person;
       row.querySelector('output').textContent='→ '+code(end[id])+' '+issues[id].join(' · ');
     }
     reminder(s);
   }
   rows.forEach(row=>row.onchange=()=>redraw(true));redraw(false);
   $('#clear-round').onclick=()=>{plans={};shelf.click()};
 };
 const layer=document.createElement('div');layer.className='imprints';layer.ariaHidden='true';board.append(layer);
 function mark(id,kind){
   const r=roomById(id);if(!r||layer.querySelector('[data-mark="'+id+kind+'"]'))return;
   const el=document.createElement('i');el.className=kind;el.dataset.mark=id+kind;
   el.style.left=(r.x+(kind==='blood'?-.046:.05))*100+'%';el.style.top=(r.y+.035)*100+'%';layer.append(el);
 }
 const clean=()=>all('.glimpse').forEach(n=>{n.classList.remove('glimpse');delete n.dataset.clue});
 function hint(e){
   const b=e.target.closest('#actions [data-action],#inventory [data-give],#inventory [data-item]');if(!b)return;
   clean();const s=getState(),h=me();if(!h?.position||s.status!=='playing')return;
   const type=b.dataset.action,side=isMonster();
   for(const n of all('.map-room[data-room]')){
     const id=n.dataset.room,r=roomById(id),here=id===h.position;
     const path=type==='move'?movePath(h.position,id,side?1:range(h),side):[];
     const ally=!side&&team(s).some(p=>p.id!==h.id&&p.position===id);
     let tag=path.length>1?'go':null;
     if(!side&&type==='search'&&r.search)tag=here&&h.character!=='anna'?'noise':'go';
     if(!side&&type==='repair'&&id==='s1')tag='noise';
     if(type==='secret-step'&&MANOR.passageExits[h.position]?.includes(id))tag='go';
     if(here&&b.querySelector('.noise-warning')||path.length===4&&!s.flare)tag='noise';
     if(!side&&s.traps?.includes(id)&&tag==='go')tag='ally';
     if(ally&&(tag||b.dataset.give||b.dataset.item)&&tag!=='noise')tag='ally';
     if(!side&&(id===s.killerPosition))tag='danger';
     if(tag){n.classList.add('glimpse');n.dataset.clue=tag}
   }
 }
 for(const evt of ['focusin','pointerover'])game.addEventListener(evt,hint);
 for(const evt of ['focusout','pointerout'])game.addEventListener(evt,e=>{if(e.target.closest('#inventory,#actions'))clean()});
 function pose(id,type){
   const t=all('.map-room [data-piece]').find(n=>n.dataset.piece===id);if(!t||reduced())return;
   t.dataset.pose=type;clearTimeout(t.poseTimer);t.poseTimer=setTimeout(()=>delete t.dataset.pose,1650);
 }
 function combat(s){
   if(reduced()||$('#scene-speed').value==='off')return;
   const killer=$('.map-room [data-piece="killer"]'),room=killer?.closest('.map-room');
   if(!room)return;
   pose('killer','duel');
   room.querySelectorAll('[data-piece]').forEach(n=>pose(n.dataset.piece,'duel'));
   if(window.browsing23?.()||!$('#pref-camera')?.checked)return;
   const r=room.getBoundingClientRect(),b=board.getBoundingClientRect();
   const origin=(r.x+r.width/2-b.x)+'px '+(r.y+r.height/2-b.y)+'px';
   const f=board.animate([1,1.22,1.22,1].map(scale=>({scale:String(scale),transformOrigin:origin})),{duration:$('#scene-speed').value==='film'?3300:1700,easing:'ease-in-out'});
   const stop=()=>f.cancel();
   $('#skip-scene').addEventListener('click',stop);
   board.addEventListener('pointerdown',stop);board.addEventListener('browse23',stop);
   f.onfinish=f.oncancel=()=>{board.removeEventListener('browse23',stop);$('#skip-scene').removeEventListener('click',stop);board.removeEventListener('pointerdown',stop)};
 }
 function restrictions(s){
   for(const b of all('#actions button:disabled,#inventory button:disabled,#killer-hand button:disabled')){
     const h=me(),a=b.dataset.action,receiver=s.players.find(p=>p.id===b.dataset.recipient);
     let why=b.querySelector('small')?.textContent||b.title;
     if(s.paused)why='Партия на паузе';
     else if(receiver&&receiver.inventory?.length>=receiver.maxSlots)why='Рюкзак получателя полон';
     else if(s.pendingAttack)why='Сначала завершите столкновение';
     else if(s.pendingSearch)why='Решите, что делать с находкой';
     else if(s.phase!==(isMonster()?'monster':'survivors'))why='Сейчас другая фаза. '+$('#phase-title').textContent;
     else if(!isMonster()&&s.actingHeroId&&h?.id!==s.actingHeroId)why='Завершите ход героя · '+s.players.find(p=>p.id===s.actingHeroId)?.characterName;
     else if(h?.freeDone)why='Герой завершил ход';
     else if(a&&h?.acted)why='Основное действие уже потрачено';
     else if(isMonster()&&!s.killerActions)why='Действия убийцы закончились';
     else if(a==='repair'&&s.radio.complete)why='Передатчик уже работает';
     else if(a==='repair'&&s.radio.repairedThisRound)why='В этом раунде уже ремонтировали';
     else if(a==='repair'&&s.killerPosition===h?.position)why='В комнате убийца';
     else if(!isMonster()&&a==='search'&&!s.searchCardsLeft)why='В колоде поиска нет карт';
     else if(b.dataset.item){
       const c=h?.inventory?.find(c=>c.uid===b.dataset.item);
       const reasons={trap:'В комнате уже есть капкан',barricade:'Нет открытого прохода',herb:'Здоровье полное',sedative:'Нет страха',camera:'Нужна София',
         bandage:h.character!=='marco'?'Аптечку применяет Марко':'В комнате нет раненых',
         toolbox:h.position!=='s1'?'Нужна Гостиная':s.radio.complete?'Передатчик работает':s.radio.repairedThisRound?'В этом раунде уже ремонтировали':'В комнате убийца'};
       why=c?.action==='main'&&h.acted?'Основное действие потрачено':reasons[c?.kind]||c?.text;
     }
     if(why){b.title=why;b.setAttribute('aria-description',why)}
   }
 }
 const hour=document.createElement('span');hour.className='night-hour';hour.ariaHidden='true';board.append(hour);
 const intervalBtn=document.createElement('button');intervalBtn.textContent='Обзор раунда';intervalBtn.id='intermission';shelf.after(intervalBtn);
 intervalBtn.onclick=()=>{
   const s=getState();
   open('Пока идёт ход','<p>'+esc($('#phase-title').textContent)+'</p>'+
    (isMonster()?'<button id="review-clues">Доска расследования</button>':team(s).map(h=>'<article><b>'+esc(h.characterName)+' · '+code(h.position)+'</b><p>'+esc(h.inventory.map(c=>c.name).join(' · ')||'Рюкзак пуст')+'</p></article>').join('')+'<button id="review-plan">Распланировать раунд</button><button id="review-signal">Сигнал</button>')+
    '<h3>Раунд '+s.round+'</h3>'+s.log.filter(e=>e.round===s.round).map(e=>'<p>'+esc(e.text)+'</p>').join(''));
   for(const [a,b] of [['review-clues','briefing'],['review-plan','whole-round'],['review-signal','signal']]){
     const el=$('#'+a);if(!el)continue;el.hidden=$('#'+b).hidden;
     el.onclick=()=>{dlg.close();$('#'+b).click()};
   }
 };
 return (old,s)=>{
   const fresh=old?.matchId!==s.matchId,live=s.status==='playing',hunter=isMonster();
   const stamp=s.matchId+'-'+s.round;
   if(key!==stamp||fresh||!live){
     key=stamp;plans={};
     if($('.round-row')||$('#review-plan')||$('#review-clues'))dlg.close();
   }
   if(fresh||!live)layer.replaceChildren();
   clean();entry.hidden=true;
   shelf.hidden=!live||hunter||s.editor||!team(s).length;
   intervalBtn.hidden=!live||!!s.editor||s.phase===(hunter?'monster':'survivors')&&!s.paused&&!s.players.some(h=>h.id===s.actingHeroId&&h.controllerId!==s.controllerId);
   if(!live){sound.setMood('');return}
   reminder(s);restrictions(s);
   const p=me(),combatNow=s.pendingAttack||s.awaitingAmulet;
   sound.setMood(combatNow?'chase':s.radio.complete?'exit':!hunter&&s.keysFound>=s.keysRequired?'key':p?.fear>=2?'fear':s.pendingSearch?'search':'explore');
   const dock=$('#deck-dock');
   if(!hunter&&s.discardCount!=null){
     dock.querySelector('.discard16')?.remove();
     const pile=document.createElement('span');pile.className='discard16';pile.textContent='Сброс · '+s.discardCount;
     pile.style.setProperty('--stack',Math.min(5,s.discardCount)+'px');dock.append(pile);
   }
   if(fresh||!old||old.status!=='playing')return;
   if(s.pendingSearch&&!old.pendingSearch)pose(s.youId,'search');
   if(old.round!==s.round&&!reduced()){
     hour.textContent='Раунд '+s.round;hour.animate([{opacity:0},{opacity:1,offset:.26},{opacity:0}],1600);

   }
   if(!hunter&&old.discardCount!==s.discardCount&&s.discardCount>old.discardCount&&!reduced())
     $('.discard16')?.animate([{transform:'translateY(-13px) rotate(7deg)'},{transform:'none'}],410);
   if(!hunter&&(s.pendingSearch?.uid&&s.pendingSearch.uid!==old.pendingSearch?.uid||s.supplyChoices?.[0]?.uid&&s.supplyChoices[0].uid!==old.supplyChoices?.[0]?.uid)&&!reduced()){
     const src=dock.querySelector(s.pendingSearch?'.search':'.supply')?.getBoundingClientRect();
     all('#actions .item-card').forEach((el,i)=>{
       const r=el.getBoundingClientRect();
       el.animate([{transform:'translate('+(src?.x-r.x||0)+'px,'+Math.max(-260,src?.y-r.y||0)+'px) scale(.16) rotateY(175deg)',filter:'brightness(.2)'},{transform:'perspective(700px) rotateY(90deg) scale(.65)',offset:.45},{transform:'none',filter:'none'}],{duration:570,delay:i*120,fill:'backwards'});
     });
   }
   if(!hunter&&p?.id===old.youId&&['ammo','revolver'].every(k=>p.inventory.some(c=>c.kind===k))&&
     !['ammo','revolver'].every(k=>old.players.find(h=>h.id===p.id)?.inventory?.some(c=>c.kind===k))&&!reduced()){
     for(const c of p.inventory.filter(c=>['ammo','revolver'].includes(c.kind))){
       $('#inventory [data-pointer-item="'+CSS.escape(c.uid)+'"]')?.animate([{translate:(c.kind==='ammo'?'24':'-24')+'px',filter:'brightness(1.7)'},{translate:'0px',filter:'none'}],720);
     }
   }
   for(const edge of old.barricades.filter(k=>!s.barricades.includes(k))){
     const d=MANOR.doorMarks[edge];if(!d||layer.querySelector('[data-edge="'+edge+'"]'))continue;
     const n=document.createElement('i');n.className='chips';n.dataset.edge=edge;n.style.left=100*d[0]/413+'%';n.style.top=100*d[1]/320+'%';layer.append(n);
   }
   for(const h of team(old)){
     const now=s.players.find(a=>a.id===h.id);
     if(now?.position&&now.hp<h.hp)mark(now.position,'blood');
   }
   for(const e of s.log.filter(e=>!old.log.some(v=>v.id===e.id))){
     if(e.sound==='exchange'&&e.actorId&&!reduced()){
       const origin=s.players.find(h=>h.id===e.actorId);
       const dest=team(s).find(h=>h.id!==e.actorId&&h.inventory?.some(c=>origin&&old.players.find(v=>v.id===origin.id)?.inventory?.some(item=>item.uid===c.uid)));
       if(dest)pose(dest.id,'give');
     }
     if(e.actorId&&['repair','search','exchange'].includes(e.sound))pose(e.actorId,e.sound==='exchange'?'give':e.sound);
     if(e.sound==='combat'&&s.lastCombat?.used?.some(v=>/револьвер/i.test(v)))mark(s.killerPosition,'shells');
     if(e.sound==='encounter'||e.sound==='combat')combat(s);
   }
 };
};

// Export only board coordinates, character types and public combat totals.
// No socket identifiers, room credentials, chat, user names or arbitrary log text.
(()=>{
 const $=q=>document.querySelector(q),rooms=MANOR.rooms,idx=id=>rooms.findIndex(r=>r.id===id);
 const names=['anna','marco','william','sofia','johnson','maniac','ghost','butcher'];
 function pack({actors,events,routes}){
   const order=[...actors].sort((a,b)=>Number(a.id==='killer')-Number(b.id==='killer'));
   const pieces=order.map(a=>[names.indexOf(a.character),idx(a.start)]);
   const frames=[];let step=0;
   for(const e of events){
     while(step<e.step&&step<routes.length){
       const m=routes[step++],i=order.findIndex(a=>a.id===m.id);
       if(i>=0)frames.push([m.round,0,i,+!!m.hidden,...m.route.map(idx)]);
     }
     if(e.combat)frames.push([e.round,1,e.combat.total,e.combat.strength]);
     if(e.snapshot){
       const v=e.snapshot;
       frames.push([e.round,2,idx(v.hunter),+!!v.hidden,...order.slice(0,3).map(a=>{
         const h=v.team.find(p=>p.id===a.id);return h?.escaped?-1:h?.hp??2;
       }),...(v.noises||[]).map(idx)]);
     }
   }
   frames.push([events.at(-1)?.round||1,3]);
   return [pieces,frames];
 }
 function analyse(s){
   const {actors,routes,outcome:o}=s.report;
   if(!o?.remaining)return '';
   const pos=Object.fromEntries(actors.map(a=>[a.id,a.start])),last={},near=[];
   for(const m of routes){
     const other=last[m.route.at(-1)];
     if(other&&other.round===m.round&&(other.id==='killer')!==(m.id==='killer'))near.push('Р'+m.round+' · '+rooms[idx(m.route.at(-1))]?.code);
     last[pos[m.id]]=m;pos[m.id]=m.route.at(-1);
   }
   const list=arr=>arr.join(', ')||'—';
   const search=actors.filter(a=>a.id!=='killer').reduce((n,a)=>n+a.finds,0);
   const costs=['k1','z5'].map(goal=>{
     const dist={[goal]:0},q=[goal];
     for(const a of q)for(const b of MANOR.neighbors[a])if(dist[b]==null){dist[b]=dist[a]+1;q.push(b)}
     const team=o.team.filter(h=>h.hp&&!h.escaped);
     const turns=team.reduce((n,h)=>n+Math.ceil(dist[h.room]/(h.id==='hero-william'?3:2)),0);
     return rooms[idx(goal)].name+' · '+turns;
   });
   const map=[['поиск',o.remaining.search],['экипировка',o.remaining.equipment]].map(([k,a])=>{
     const i=a.findIndex(v=>/план здания|схема здания/i.test(v));return i>=0?k+' №'+(i+1):'';
   }).filter(Boolean);
   const d=document.createElement('details');d.id='autopsy';d.innerHTML='<summary>Разбор решений и колод</summary>';
   for(const t of ['Открыто карт поиска · '+search,'План здания · '+(map.join(', ')||o.mapOwners.join(', ')||'вне оставшихся колод и рюкзаков'),
     'Пропущенные карты · '+list(o.missed.map(c=>'Р'+c.round+' '+c.name)),
     'Остаток поиска по порядку · '+list(o.remaining.search),'Остаток экипировки · '+list(o.remaining.equipment),
     'Вход в комнату, которую в этом раунде покинула другая сторона · '+near.length+' · '+list(near),
     'Оценка действий перемещения до выхода · '+costs.join(' / ')+'. Только обычные переходы живых героев, без баррикад, предметов и тайных ходов. Ключи и ожидание нового раунда сюда не входят.']){
     const p=document.createElement('p');p.textContent=t;d.append(p);
   }
   $('#film-details').after(d);
 }
 function validate(data){
   const [pieces,frames]=data;
   if(!Array.isArray(pieces)||pieces.length!==4||!Array.isArray(frames)||!frames.length||frames.length>6000)throw Error();
   for(const row of [...pieces,...frames])if(!Array.isArray(row)||row.length>40||row.some(x=>!Number.isInteger(x)||x< -1||x>100000))throw Error();
   if(pieces.some(([a,r])=>!names[a]||!rooms[r])||frames.some(f=>![0,1,2,3].includes(f[1])||
      f[1]===0&&(!pieces[f[2]]||f.length<6||f.slice(4).some(i=>!rooms[i]))||
      f[1]===2&&(f.length<7||!rooms[f[2]]||f.slice(7).some(i=>!rooms[i]))))throw Error();
 }
 function screen(data){
   validate(data);
   const [pieces,frames]=data;
   const d=document.createElement('dialog');d.className='night-menu atlas cinema16';
   d.innerHTML='<header><h2>Хроника особняка</h2><button>Закрыть</button></header><div class="film-tools"><select aria-label="Ракурс" id="angle16"><option value="all">Вся карта</option><option value="team">Выжившие</option><option value="hunter">Убийца</option></select><select id="round16" aria-label="Раунд"></select><select aria-label="Скорость" id="rate16"><option value="1">×1</option><option value="2">×2</option><option value="4">×4</option></select></div><div class="cine-map"></div><output></output><input type="range" min="0" value="0" aria-label="Момент повтора" id="seek16"><div class="film-tools"><button id="run16">Старт</button><button id="duel16">Столкновение</button><button id="share16">Копировать ссылку</button></div><small>В ссылке будут маршруты обеих сторон и результаты защит. Ракурсы показывают видимые фигуры и шум. Полный журнал доступен в исходном отчёте.</small>';
   document.body.append(d);
   const get=q=>d.querySelector(q),map=get('.cine-map'),seek=get('#seek16'),view=get('#angle16'),round=get('#round16'),play=get('#run16');
   seek.max=frames.length;
   for(const n of new Set(frames.map(f=>f[0])))round.add(new Option('Раунд '+n,n));
   const name=i=>{const k=names[pieces[i][0]];return (window.WHISPER_CONTENT.survivors[k]||window.WHISPER_CONTENT.killers[k])?.name||k};
   let timer;
   function draw(){
     const p=pieces.map(v=>v[1]),side=view.value;
     let hp=[2,2,2],hidden=false,noise=[],f;
     for(let i=0;i<+seek.value;i++){
       f=frames[i];
       if(f[1]===0){p[f[2]]=f.at(-1);if(f[2]===3)hidden=!!f[3]}
       if(f[1]===2){p[3]=f[2];hidden=!!f[3];hp=f.slice(4,7);noise=f.slice(7)}
     }
     round.value=f?.[0]||1;
     const show=i=>i===3?side!=='team'||!hidden:side!=='hunter'&&hp[i]>=0;
     const route=f?.[1]===0&&show(f[2])?f.slice(4):[];
     const msg=route.length?name(f[2])+' · '+route.map(id=>rooms[id].code).join(' → '):f?.[1]===1?'Защита '+f[2]+' против '+f[3]:f?.[1]===3?'Финал':f?.[1]===0?'Скрытый ход':'Позиции';
     get('output').textContent='Р'+round.value+' · '+msg;
     map.replaceChildren();
     const dot=(id,t,c,dx=0)=>{
       const n=document.createElement('span');n.className=c;n.textContent=t;
       n.style.left=rooms[id].x*100+dx+'%';n.style.top=rooms[id].y*100+'%';map.append(n);return n;
     };
     route.slice(0,-1).forEach((id,i)=>dot(id,i+1,'way16',-4));
     noise.forEach(id=>dot(id,'▲','noise16',4));
     p.forEach((id,i)=>{
       if(!show(i))return;
       const group=p.map((v,j)=>v===id&&show(j)?j:-1).filter(j=>j>=0);
       const dx=(group.indexOf(i)-(group.length-1)/2)*4.7;
       const n=dot(id,hp[i]===0?'×':name(i)[0],i===3?'foe16':'hero16',dx);n.title=name(i);
       if(route.length&&i===f[2]&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
         n.animate(route.map(v=>({left:rooms[v].x*100+dx+'%',top:rooms[v].y*100+'%'})),{duration:900/+get('#rate16').value});
     });
   }
   function stop(){clearTimeout(timer);timer=null;play.textContent='Старт'}
   function step(){
     if(+seek.value>=frames.length)return stop();
     seek.stepUp();draw();timer=setTimeout(step,1250/+get('#rate16').value);
   }
   play.onclick=()=>{if(timer)return stop();if(+seek.value>=frames.length)seek.value=0;play.textContent='Пауза';step()};
   round.onchange=()=>{stop();seek.value=frames.findIndex(f=>f[0]===+round.value)+1;draw()};
   seek.oninput=view.onchange=()=>{stop();draw()};
   get('#duel16').disabled=!frames.some(f=>f[1]===1);
   get('#duel16').onclick=()=>{stop();let i=frames.findIndex((f,i)=>i>=+seek.value&&f[1]===1);if(i<0)i=frames.findIndex(f=>f[1]===1);seek.value=i+1;draw()};
   get('#share16').onclick=async()=>{
     const url=location.origin+location.pathname+'#film16='+encodeURIComponent(JSON.stringify(data));
     try{await navigator.clipboard.writeText(url);get('#share16').textContent='Скопировано'}catch{prompt('Ссылка на повтор',url)}
   };
   get('header button').onclick=()=>d.close();
   d.onclose=()=>{stop();d.remove()};
   d.onkeydown=e=>e.stopPropagation();draw();d.showModal();
 }
 window.attachChronicle=s=>{
   analyse(s);
   const btn=document.createElement('button');btn.id='perspective16';btn.textContent='Ракурсы и ссылка на повтор';
   $('#film-details').before(btn);
   btn.onclick=()=>{try{screen(pack(s.report))}catch{btn.textContent='Недостаточно данных для ракурсов'}};
 };
 function fromURL(){
   if(!location.hash.startsWith('#film16=')||location.hash.length>300000)return;
   try{screen(JSON.parse(decodeURIComponent(location.hash.slice(8))))}catch{console.warn('Повтор повреждён')}
 }
 window.addEventListener('load',fromURL);window.addEventListener('hashchange',fromURL);
})();
