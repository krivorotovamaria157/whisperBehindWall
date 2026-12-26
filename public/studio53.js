'use strict';
window.install53=({getState,me,emit,socket,esc,roomById,movePath,toast})=>{
 const $=s=>document.querySelector(s),game=$('#game'),board=$('#manor-map'),bar=$('#tool33');
 function add(parent,tag,id,label=''){
   const n=document.createElement(tag);if(id)n.id=id;n.textContent=label;parent.append(n);return n;
 }
 const menu=add(bar,'button','more53','Ещё ▾'),drawer=add(document.body,'div','drawer53');
 drawer.hidden=true;menu.setAttribute('aria-controls',drawer.id);
 for(const id of ['roster33','plan33','talk33','rules33'])drawer.append($('#'+id));
 const focus=add(drawer,'button','focus53','Погружение');
 const actions=add(bar,'button','hand53','Действия'),bag=add(bar,'button','bag53','Рюкзак');
 const team=add(bar,'button','team53','Предложить');
 const narrow=add(document.body,'button','narrow53','Предложить союзнику');
 const panel=add(document.body,'section','panel53'),response=add(document.body,'aside','response53');
 panel.hidden=response.hidden=team.hidden=narrow.hidden=true;
 response.setAttribute('aria-live','polite');
 function toggle(on){
   drawer.hidden=!on;menu.setAttribute('aria-expanded',String(on));
   if(on)drawer.style.right=Math.max(8,innerWidth-menu.getBoundingClientRect().right)+'px';
 }
 menu.onclick=()=>toggle(drawer.hidden);
 drawer.onclick=()=>toggle(false);
 const immersive=()=>game.matches('.screen33.focus53');
 function immerse(on){
   game.classList.toggle('focus53',on);
   game.classList.remove('showHand53','showBag53','fold33','log33');
   focus.textContent=on?'Обычный стол':'Погружение';
   if(on)toast('Нажмите на героя или «Действия». Esc вернёт обычный стол.');
   window.dispatchEvent(new Event('resize'));
 }
 focus.onclick=()=>immerse(!immersive());
 actions.onclick=()=>game.classList.toggle('showHand53');
 let timer;
 function openBag(){clearTimeout(timer);game.classList.add('showBag53');game.classList.remove('log33','fold33')}
 function hideBag(){clearTimeout(timer);timer=setTimeout(()=>game.classList.remove('showBag53'),360)}
 bag.onpointerenter=bag.onfocus=bag.onclick=openBag;
 bag.onpointerleave=bag.onblur=hideBag;
 const tray=$('.action-panel');
 tray.addEventListener('pointerenter',()=>clearTimeout(timer));tray.addEventListener('pointerleave',hideBag);
 tray.addEventListener('focusin',()=>clearTimeout(timer));tray.addEventListener('focusout',hideBag);
 const film=add(document.body,'section','tour53');film.hidden=true;
 let endFilm;
 function stop(){clearTimeout(endFilm);film.hidden=true;film.replaceChildren();delete board.tour53}
 function intro(s){
   if(s.lab||s.spectator||document.body.matches('.economy,.quiet50,.still-manor')||
     matchMedia('(prefers-reduced-motion: reduce)').matches||$('#scene-speed')?.value==='off'||!$('#cinema18')?.checked)return;
   stop();
   const duration=5200/(window.pace44||1);
   film.style.setProperty('--time53',duration+'ms');
   film.innerHTML='<canvas width="1120" height="620"></canvas><div><small>ШЁПОТ ЗА СТЕНОЙ</small><h2>Особняк · Ночь первая</h2><section>'+
     s.players.map((p,i)=>'<figure style="--i:'+i+'">'+window.photo40(p.character)+'<figcaption>'+esc(p.characterName)+'</figcaption></figure>').join('')+
     '</section><p>'+(s.crossroads&&me()?.role==='survivor'?'Личная цель · три ключа и план здания. Доберитесь до Сада.':s.youId===s.players.find(p=>p.role==='monster')?.id?'Сорвите побег. Используйте шум, чтобы найти выживших.':'Почините передатчик или найдите тайный выход. Берегитесь шума.')+'</p></div><button>Пропустить · Esc</button>';
   film.hidden=false;film.onclick=stop;
   board.tour53={canvas:film.querySelector('canvas'),start:performance.now(),duration};
   endFilm=setTimeout(stop,duration);
 }
 document.addEventListener('pointerdown',e=>{
   if(!film.hidden&&!film.contains(e.target))stop();
   if(!drawer.contains(e.target)&&e.target!==menu)toggle(false);
   if(!panel.contains(e.target)&&e.target!==team&&e.target!==narrow)panel.hidden=true;
   if(immersive()&&e.target.closest('[data-piece],[data-hero49],[data-seat33]')){
     game.classList.add('showHand53');
     const key=e.target.closest('[data-piece]')?.dataset.piece;
     if(key&&getState()?.controlledIds?.includes(key)&&key!==me()?.id&&!$('#actions [data-action="cancel-pending"]')){
       $('#identity-card [data-hero="'+CSS.escape(key)+'"]:enabled')?.click();
     }
   }
 },true);
 document.addEventListener('keydown',e=>{
   if(!film.hidden){stop();if(e.key==='Escape')return}
   if(e.key!=='Escape')return;
   if(!panel.hidden||!drawer.hidden){panel.hidden=true;toggle(false)}
   else if(immersive()&&!$('dialog[open]'))immerse(false);
 });
 const teamMates=s=>s.players.filter(h=>h.role==='survivor'&&h.connected&&h.hp&&!h.escaped&&h.controllerId!==s.controllerId);
 function compose(){
   const s=getState(),hero=me();
   if(!hero||hero.role!=='survivor')return;
   const allies=teamMates(s);
   panel.hidden=false;
   panel.innerHTML='<button data-close aria-label="Закрыть">×</button><b>'+esc(hero.characterName)+' · Предложение</b><label>Союзник<select></select></label><div></div><small>Ответ виден только вам двоим. Действие выполняется отдельно по правилам хода.</small>';
   panel.querySelector('[data-close]').onclick=()=>panel.hidden=true;
   const select=panel.querySelector('select'),list=panel.querySelector('div');
   allies.forEach(h=>select.add(new Option(h.characterName,h.id)));
   select.onchange=()=>{
     const h=allies.find(p=>p.id===select.value);if(!h)return;
     list.innerHTML=window.photo40(h.character)+'<strong>Предложить предмет</strong>';
     const send=async data=>{
       const r=await emit('propose53',{from:hero.id,to:h.id,matchId:s.matchId,...data});
       if(r.ok)panel.hidden=true;else toast(r.error);
     };
     const reason=h.position!==hero.position?'Нужно встретиться в одной комнате':h.inventory.length>=h.maxSlots?'Рюкзак заполнен':hero.inventory.length?'':'Нет предметов';
     if(reason)add(list,'small','reason53',reason);
     else for(const c of hero.inventory){
       const b=document.createElement('button');b.innerHTML=window.art49(c.kind)+esc(c.name);b.onclick=()=>send({kind:'item',uid:c.uid});list.append(b);
     }
     const dest=add(list,'select','dest53');dest.setAttribute('aria-label','Пункт назначения');
     for(const r of MANOR.rooms){
       const path=movePath(h.position,r.id,15);
       if(path?.length>1)dest.add(new Option(path.map(x=>roomById(x).code).join(' → ')+' · '+r.name,r.id));
     }
     const route=add(list,'button','route53',dest.length?'Предложить маршрут':'Нет открытых путей');
     route.disabled=!dest.length;route.onclick=()=>send({kind:'route',room:dest.value});
   };
   select.onchange();select.focus();
 }
 team.onclick=narrow.onclick=compose;
 const timers=new Map();
 function remove(id){clearTimeout(timers.get(id));timers.delete(id);document.getElementById('offer'+id)?.remove();response.hidden=!response.childElementCount}
 socket.on('proposal53',p=>{
   const s=getState();if(!s||s.matchId!==p.matchId||s.status!=='playing'||s.round!==p.round)return;
   const from=s.players.find(h=>h.id===p.from),to=s.players.find(h=>h.id===p.to);
   if(!from||!to||![from.controllerId,to.controllerId].includes(s.controllerId))return;
   remove(p.id);response.hidden=false;
   const n=add(response,'div','offer'+p.id),answered=typeof p.accepted==='boolean';
   n.innerHTML=window.photo40((p.own?to:from).character)+'<b>'+esc(from.characterName)+' → '+esc(to.characterName)+'</b><p>'+esc(p.item||p.path.map(id=>roomById(id).code).join(' → '))+'</p>';
   if(answered||p.own)add(n,'small','',answered?(p.accepted?'Принято · выполните действие в свой ход':'Отклонено'):'Ждём ответ · 20 с');
   else for(const accept of [true,false]){
     const b=add(n,'button','',accept?'Принять':'Отказаться');
     b.onclick=async()=>{const r=await emit('propose53',{matchId:s.matchId,reply:p.id,accept});if(!r.ok){remove(p.id);toast(r.error)}};
   }
   if(p.accepted&&p.own&&p.item)add(n,'button','','Передать').onclick=()=>{
     const give=[...document.querySelectorAll('#inventory [data-give]:enabled')].find(b=>b.dataset.give===p.uid&&b.dataset.recipient===p.to);
     if(!give||me()?.id!==p.from)return toast('Передайте предмет в свой ход через рюкзак');
     remove(p.id);give.click();
   };
   timers.set(p.id,setTimeout(()=>remove(p.id),answered?5000:20000));
 });
 function clear(){
   stop();panel.hidden=narrow.hidden=team.hidden=true;toggle(false);
   for(const id of timers.keys())remove(id);
   if(game.classList.contains('focus53'))immerse(false);
   delete board.item53;
 }
 let loaded=false;
 function update(before,s){
   if(s.status!=='playing'){clear();return}
   if(before?.status==='lobby'&&before.code===s.code)intro(s);
   if(s.round!==before?.round||s.matchId!==before?.matchId)for(const id of timers.keys())remove(id);
   panel.hidden=true;
   const h=me();
   team.hidden=narrow.hidden=!!(s.crossroads||s.paused||s.spectator||!h?.hp||h.escaped||h.role!=='survivor'||!teamMates(s).length);
   if(immersive()&&(s.pendingAttack||s.pendingSearch||s.phase==='equipment'))game.classList.add('showHand53');
 }
 function preload(){
   if(loaded||navigator.connection?.saveData)return;
   loaded=true;
   for(const name of ['actions52','items49','hunter49','portraits51','manor42']){
     const image=new Image();image.fetchPriority='low';image.src='/assets/'+name+'.webp';image.decode().catch(()=>{});
   }
 }
 $('#enter-btn').addEventListener('click',preload);
 function capture(type,data){
   const h=me(),s=getState();
   let kind=type==='repair'?type:type==='use-item'?h?.inventory?.find(c=>c.uid===data.itemId)?.kind:
     type==='choose-supply'?s?.supplyChoices?.[data.choice]?.kind:type==='resolve-search'&&data.keep?s?.pendingSearch?.kind:null;
   if(kind==='toolbox')kind='repair';
   if(!h||!['bandage','medkit','heal','herb','ammo','trap','repair','revolver'].includes(kind))return;
   return ()=>{if(getState()?.matchId===s.matchId)board.item53={kind,id:type==='choose-supply'?s.equipmentTargetId:h.id,start:performance.now(),duration:1430/(window.pace44||1)}};
 }
 return {update,clear,capture};
};
