(()=>{
'use strict';
const $=q=>document.querySelector(q);
const enabled=k=>localStorage.getItem(k)!=='off';
const motion=()=>enabled('film50')&&!document.body.matches('.economy,.still-manor')&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&$('#scene-speed')?.value!=='off'&&$('#cinema18')?.checked!==false;
window.motion50=motion;
function sync(){
 document.body.classList.toggle('quiet50',!enabled('film50'));
 $('#manor-map')?.classList.toggle('safe50',enabled('scale50'));
}
sync();
window.settings50=n=>{
 for(const [key,title] of [['autoHero50','После хода выбирать следующего героя'],['film50','Кинематографические эффекты'],['scale50','Снижать детализацию при падении FPS'],['foley50','Записанные звуки действий'],['score50','Дополнительная музыка напряжения']]){
   const label=document.createElement('label'),input=document.createElement('input');
   input.type='checkbox';input.id=key;input.checked=enabled(key);
   input.onchange=()=>{localStorage.setItem(key,input.checked?'on':'off');sync();window.dispatchEvent(new Event('mix50'))};
   label.append(input,' '+title);n.append(label);
 }
 const meter=document.createElement('small');meter.id='meter50';meter.textContent='Частота кадров измеряется в открытой вкладке игры';n.append(meter);
};
window.route50=(s,h,id,hunter)=>{
 if(hunter)return 'Проверьте остаток действий перед поиском';
 const ally=s.players.some(p=>p.role==='survivor'&&p.id!==h.id&&p.hp&&!p.escaped&&p.position===id&&p.inventory?.length<p.maxSlots);
 return [!h.freeDone&&ally&&h.inventory?.length?'Можно передать предмет':'',
   !h.freeDone&&h.inventory?.some(c=>c.kind==='bandage')&&s.players.some(p=>p.hp===1&&!p.escaped&&(p.id===h.id||p.position===id))?'Есть цель для бинта':'',
   id==='k1'?'Главный вход':id==='z5'?'Тайный выход':'',
   'Обыск и ремонт требуют отдельного действия'].filter(Boolean).join('<br>');
};
window.intent50=(n,d,s,h)=>{
 const note=document.createElement('small');
 const route=d.route;
 const noise=route?.length>1&&window.guide45?.impact?.(s,h,route)?.noise;
 note.textContent=(route?.length>1?(route.length-1)+' перех. · '+(noise?'▲ Шум · ':''):'')+(d.click?'Выбор игрока':'Решение ещё не принято');
 n.append(note);
};
window.epilogue50=(film,s,theme)=>{
 const cast=document.createElement('div');cast.className='cast50';
 for(const p of s.players.filter(p=>p.role==='survivor')){
   const n=document.createElement('span');n.innerHTML=window.photo40(p.character);
   n.append(p.characterName.split(' ')[0]+' · '+(!p.hp?'†':p.escaped?'побег':s.winner==='survivors'?'спасение':'в живых'));cast.append(n);
 }
 film.append(cast);
};
window.review50=(details,r,esc,seek,usage)=>{
 window.timeline51(details,r,esc,seek);
 const n=document.createElement('section');n.className='review50';
 n.innerHTML='<h3>Переломные моменты</h3><small>Нажмите на событие, чтобы перейти к нему в повторе.</small>';
 const jump=(title,i)=>{
   if(!r.events[i])return;
   const b=document.createElement('button');b.textContent='Р'+r.events[i].round+' · '+title;
   b.onclick=()=>{seek(i+1);$('#route-film')?.scrollIntoView({block:'nearest'})};n.append(b);
 };
 const rounds=new Map();let best,near,ready;
 r.events.forEach((e,i)=>{
   if(e.combat||e.cue==='wound'){
     const v=rounds.get(e.round)||{i,value:0};v.value+=e.cue==='wound'?2:1;rounds.set(e.round,v);
     if(e.combat?.defended){
       const odds=odds48(e.combat);
       if(!best||odds<best.odds)best={i,odds,target:e.combat.target};
     }
   }
   const f=e.snapshot;if(!f)return;
   if(f.readyExit?.length&&!ready)ready={i};
   const v=Math.max(Math.min(f.keys||0,5),Math.min(f.progress||0,5));
   if(!near||v>near.v)near={i,v,keys:f.keys,gears:f.progress};
 });
 const worst=[...rounds.values()].sort((a,b)=>b.value-a.value)[0];
 if(worst)jump('Самый опасный раунд · столкновение +1, ранение +2 · '+worst.value,worst.i);
 if(best)jump('Защита с наименьшим шансом · '+best.target+' · '+best.odds+'%',best.i);
 if(ready)jump('Условия выхода выполнены · проверьте начало следующего раунда',ready.i);
 else if(near?.v)jump('Максимальный прогресс · ключи '+near.keys+' · ремонт '+near.gears,near.i);
 const top=[...usage].sort((a,b)=>b[1].won-a[1].won||b[1].count-a[1].count)[0];
 if(top)jump('Лидер по успешным защитам и применениям · '+top[0]+' × '+top[1].count,r.events.findIndex(e=>e.combat?.used?.includes(top[0])||e.spent36===top[0]));
 const maps=r.outcome?.finds?.filter(f=>f.kind==='map'&&Number.isInteger(f.event50))||[];
 for(const f of maps)jump('Схема здания · '+f.hero+' · '+(MANOR.rooms.find(x=>x.id===f.room)?.name||'раздача')+' · '+(f.kept?'взята':'отказ'),f.event50);
 const remaining=r.outcome?.remaining;
 if(remaining){
   const deck=document.createElement('details');deck.innerHTML='<summary>Что осталось в колодах</summary>';
   for(const [label,cards] of [['Поиск',remaining.search],['Экипировка',remaining.equipment]]){
     const p=document.createElement('p');p.textContent=label+' · '+(cards?.join(', ')||'пусто');deck.append(p);
   }
   n.append(deck);
 }
 details.querySelector('summary').after(n);
};
window.install50=({getState,me,isMonster,esc,roomById,sound,pending})=>{
 const board=$('#manor-map'),game=$('#game'),inv=$('#inventory');
 const reel=document.createElement('aside');reel.id='result50';reel.hidden=true;reel.setAttribute('role','status');document.body.append(reel);
 let timer,drag;
 const skip=()=>{clearTimeout(timer);reel.hidden=true};
 reel.onclick=skip;
 document.addEventListener('keydown',e=>{if(e.key==='Escape')skip()});
 window.addEventListener('mix50',()=>{if(!motion()){skip();if($('#film48'))$('#film48').hidden=true}});
 function result(c){
   if(!motion()||!c?.dice)return;
   skip();reel.hidden=false;reel.classList.toggle('win50',!!c.defended);
   const base=c.total-c.dice.reduce((a,b)=>a+b,0);
   reel.innerHTML='<button aria-label="Пропустить">×</button><b>'+esc(c.target)+' · атака '+c.strength+'</b><div>'+c.dice.map((d,i)=>'<i style="--delay:'+i*65+'ms">'+d+'</i>').join('')+' + '+base+' = '+c.total+'</div><strong>'+(c.defended?'Удар отражён':'Защита пробита')+'</strong>';
   timer=setTimeout(skip,2350);
 }
 function capture(type,data){
   if(['select-hero','choose-defender'].includes(type))return;
   const id=type==='resolve-attack'&&data.defenseItemId?'defense:'+data.defenseItemId:type;
   const el=$('#actions [data-action="'+CSS.escape(id)+'"]:enabled')||data.itemId&&$('#inventory [data-item="'+CSS.escape(data.itemId)+'"]')?.closest('.inventory-object');
   if(!el||!motion()||!el.getClientRects().length)return;
   const box=el.getBoundingClientRect(),name=el.querySelector('strong,b')?.textContent||el.innerText.split('\n')[0],art=el.querySelector('.art41,.pic49')?.cloneNode();
   return ()=>{
     if(getState()?.status!=='playing'||!motion())return;
     const n=document.createElement('div');n.className='release50';n.setAttribute('aria-hidden','true');
     Object.assign(n.style,{left:box.x+'px',top:box.y+'px',width:box.width+'px',height:Math.min(box.height,170)+'px'});
     if(art)n.append(art);n.append(name);document.body.append(n);
     const pile=$('#game [data-deck="discard"]')?.getBoundingClientRect();
     const anim=n.animate([{opacity:.95},{transform:'translateY(-42px) rotate(-4deg) scale(1.05)',offset:.32},{transform:'translate('+((pile?.x||innerWidth*.22)-box.x)+'px,'+((pile?.y||innerHeight*.65)-box.y)+'px) scale(.14) rotate(-16deg)',opacity:0}],{duration:540,easing:'ease-in-out'});
     anim.onfinish=anim.oncancel=()=>n.remove();
   };
 }
 const recipient=e=>e.target.closest('[data-hero49],[data-seat33]')?.getAttribute('data-hero49')||e.target.closest('[data-seat33]')?.dataset.seat33;
 const give=id=>drag&&id&&[...inv.querySelectorAll('[data-give]:enabled')].find(b=>b.dataset.give===drag&&b.dataset.recipient===id);
 function unmark(){drag=null;game.querySelectorAll('.drop50').forEach(n=>n.classList.remove('drop50'))}
 inv.addEventListener('dragstart',e=>{
   drag=e.target.closest('.inventory-object')?.querySelector('[data-pointer-item]')?.dataset.pointerItem;
   if(!drag||pending())return unmark();
   for(const n of game.querySelectorAll('[data-hero49],[data-seat33]'))if(give(n.dataset.hero49||n.dataset.seat33))n.classList.add('drop50');
 },true);
 game.addEventListener('dragover',e=>{if(give(recipient(e)))e.preventDefault()},true);
 game.addEventListener('drop',e=>{
   const b=give(recipient(e));unmark();
   if(b){e.preventDefault();e.stopImmediatePropagation();b.click()}
 },true);
 document.addEventListener('dragend',unmark,true);
 inv.addEventListener('pointerover',e=>{
   const k=e.target.closest('.inventory-object')?.querySelector('[data-object26]')?.dataset.object26;
   if(!['ammo','revolver'].includes(k))return;
   for(const n of inv.querySelectorAll('[data-object26=ammo],[data-object26=revolver]'))n.classList.add('pair50');
 });
 inv.addEventListener('pointerleave',()=>inv.querySelectorAll('.pair50').forEach(n=>n.classList.remove('pair50')));
 function clear(){skip();unmark();document.querySelectorAll('.release50').forEach(n=>n.remove());sound.scene50?.('menu')}
 function update(a,s){
   if(s.status!=='playing')return clear();
   const hunter=isMonster(),alive=s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped);
   const close=!hunter&&s.killerPosition&&alive.some(p=>p.position===s.killerPosition||MANOR.neighbors[p.position]?.includes(s.killerPosition));
   const mood=s.paused?'pause':s.pendingAttack?'duel':alive.length===1?'alone':s.phase==='escape'||s.radio?.complete?'escape':close||hunter&&s.phase==='monster'?'danger':'roam';
   sound.scene50?.(mood);
   if(a?.status==='playing'&&a.code===s.code&&s.lastCombat&&s.log.find(e=>e.sound==='combat')?.id!==a.log.find(e=>e.sound==='combat')?.id)result(s.lastCombat);
   if(!hunter&&!s.spectator){
     for(const marker of board.querySelectorAll('[data-left50]'))delete marker.dataset.left50;
     for(const h of alive){
       const n=board.querySelector('.map-room .token[data-piece="'+CSS.escape(h.id)+'"]');
       if(!n)continue;
       n.dataset.left50=s.phase!=='survivors'?'':h.freeDone?'✓':h.acted?'+':'1';
       const seat=$('[data-seat33="'+CSS.escape(h.id)+'"]');
       seat?.classList.toggle('ready50',s.phase==='survivors'&&!h.freeDone);
     }
   }
   const h=me();
   if(h?.inventory&&!hunter){
     const combo=['revolver','ammo'].every(k=>h.inventory.some(c=>c.kind===k));
     inv.classList.toggle('loaded50',combo);
     for(const n of inv.querySelectorAll('.inventory-object:has([data-give]:enabled)'))n.draggable=true;
   }
 }
 return {capture,update,clear};
};
})();