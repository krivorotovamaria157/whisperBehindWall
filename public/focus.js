'use strict';
function odds21(n,bonus,strength){
 let sums=[0];
 for(let i=0;i<n;i++)sums=sums.flatMap(v=>[v,v+1,v+2]);
 const wins=sums.filter(v=>v+bonus>=strength).length;
 return {wins,total:sums.length,pct:Math.round(100*wins/sums.length),need:Math.max(0,strength-bonus)};
}
function synergy21(kind,h){
 const has=k=>h.inventory?.some(v=>v.kind===k);
 return ({ammo:has('revolver')&&'Револьвер · +4',revolver:has('ammo')&&'Патроны · +4',
 lantern:h.character==='sofia'&&'Бесплатный проход',toolbox:h.character==='johnson'&&'Ремонт ×3',
 bandage:h.character==='marco'&&'Лечение союзника',sedative:h.fear>0&&'Снять страх',
 herb:h.hp===1&&'Лечение',map:h.position==='z5'&&'Тайный выход'})[kind]||'';
}
function route21(route,id,limit,walls,neighbors){
 if(route.length>limit||route.includes(id)||!neighbors[route.at(-1)]?.includes(id)||
   walls.includes([route.at(-1),id].sort().join('|')))return null;
 return [...route,id];
}
if(typeof module!=='undefined')module.exports={odds21,synergy21,route21};
if(typeof window!=='undefined')window.installFocus21=({socket,me,getState,isMonster,drawPath,canAct,pending,doAction,roomById,esc,toast})=>{
 const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
 const board=$('#manor-map'),game=$('#game'),frame=$('#map-frame');
 const low=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const cinema=()=>!low()&&$('#cinema18').checked;
 const label=id=>roomById(id).code;
 const enabled=()=>!getState()?.editor&&getState()?.status==='playing'&&!getState().spectator&&!isMonster()&&getState().phase==='survivors'&&canAct()&&!getState().paused&&!getState().pendingSearch&&(!pending()||pending().type==='move');
 const routeButton=document.createElement('button');routeButton.id='trace21';routeButton.textContent='Маршрут';routeButton.className='map-zoom';
 $('#layers-btn').before(routeButton);
 const strip=document.createElement('div');strip.id='route21';strip.hidden=true;
 strip.innerHTML='<output aria-live="polite"></output><button id="undo21">Назад</button><button id="go21">Идти</button><button aria-label="Закрыть маршрут" id="stop21">×</button>';
 frame.querySelector('.map-caption').after(strip);
 let route,trail,startKey,locked=false;
 const identity=()=>[getState()?.matchId,getState()?.round,me()?.id,me()?.position,getState()?.barricades.join(',')].join(':');
 function stop(){
   delete board.dataset.trace;
   route=null;strip.hidden=true;trail?.remove();board.classList.remove('tracking21');
   routeButton.setAttribute('aria-pressed','false');
   all('.next21').forEach(el=>el.classList.remove('next21'));
 }
 const extend=id=>route21(route,id,me().character==='william'?3:2,getState().barricades,MANOR.neighbors);
 function paint(){
   board.dataset.trace=route.join(',');
   trail?.remove();trail=drawPath(route,'user21');
   for(const b of all('#map-rooms [data-room]'))b.classList.toggle('next21',!!extend(b.dataset.room));
   strip.querySelector('output').textContent=route.map(label).join(' → ')+(route.length===1?' · выберите соседнюю комнату':route.length===4&&!getState().flare?' · ▲ шум':' · тихо');
   $('#go21').disabled=locked||route.length===1;$('#undo21').disabled=locked||route.length===1;
 }
 routeButton.onclick=()=>{
   if(route)return stop();
   if(!enabled())return toast('Завершите текущий выбор.');
   startKey=identity();route=[me().position];strip.hidden=false;
   routeButton.setAttribute('aria-pressed','true');board.classList.add('tracking21');paint();
   strip.scrollIntoView({block:'nearest'});
 };
 $('#undo21').onclick=()=>{if(route.length>1)route.pop();paint()};
 $('#stop21').onclick=stop;
 $('#go21').onclick=async()=>{
   if(!enabled()||identity()!==startKey)return stop();
   if(locked||route.length<2)return;
   locked=true;paint();
   try{if(await doAction('move',{roomId:route.at(-1),route:[...route]}))stop()}
   finally{locked=false;if(route)paint()}
 };
 frame.addEventListener('click',e=>{
   const id=e.target.closest('.map-room')?.dataset.room;
   if(!route||!id)return;
   e.stopImmediatePropagation();e.preventDefault();
   if(!enabled()||identity()!==startKey)return stop();
   if(locked)return;
   const next=extend(id);
   if(!next)return toast('Выберите соседнюю подсвеченную комнату или отмените шаг.');
   route=next;paint();
 },true);
 document.addEventListener('keydown',e=>{if(route&&e.key==='Escape'){stop();e.stopImmediatePropagation()}},true);
 document.addEventListener('pointerdown',e=>{if(route&&!board.contains(e.target)&&!strip.contains(e.target)&&e.target!==routeButton)stop()},true);

 const watch=document.createElement('aside');watch.id='watch21';watch.hidden=true;frame.append(watch);
 let timer,watchKey;
 function hide(){clearTimeout(timer);watch.hidden=true;watch.replaceChildren();watchKey=null}
 socket.on('game-pointer',d=>{
   const s=getState();
   if(!d.actor||s?.status!=='playing'||isMonster()||s.crossroads||!$('#observe-pref').checked||!$('#pref-follow').checked||d.kind==='hide')return hide();
   const h=s.players.find(v=>v.id===d.actor&&v.controllerId===d.playerId);
   if(!h)return hide();
   const c=d.kind==='item'&&h.inventory?.find(v=>v.uid===d.id);
   const recipient=d.receiver&&s.players.find(p=>p.id===d.receiver)?.characterName;
   const name=d.kind==='action'&&({'use-special':'Особое действие',escape:'Отступление','finish-free':'Завершить ход',move:'Перемещение',repair:'Ремонт',search:'Поиск',unbarricade:'Разобрать баррикаду','clear-fear':'Снять страх','secret-step':'Тайный проход'})[d.id];
   const path=d.route?.length>1&&d.route.map(label).join(' → ');
   if(!c&&!name&&!path)return hide();
   const key=[d.actor,d.kind,d.id,d.click,path,recipient].join('/');
   if(key!==watchKey){
     watchKey=key;watch.hidden=false;
     watch.innerHTML='<small>'+esc(h.characterName)+(d.click?' · выбирает':' · рассматривает')+'</small>'+
      (c?window.engrave(c.kind):'')+'<b>'+esc(c?.name||name||path)+'</b><span>'+esc(recipient?'Передать → '+recipient:c?.text||(path?roomById(d.route.at(-1)).name:'Решение ещё можно изменить'))+'</span>';
   }
   clearTimeout(timer);timer=setTimeout(hide,2200);
 });
 for(const id of ['#observe-pref','#pref-follow'])$(id).addEventListener('change',hide);
 const inv=$('#inventory');
 function inventory(){
   if(isMonster()||!me())return;
   for(const b of inv.querySelectorAll('[data-give]')){
     const c=me().inventory.find(v=>v.uid===b.dataset.give),h=getState().players.find(v=>v.id===b.dataset.recipient);
     if(!c||!h)continue;
     const tip=b.disabled?'':synergy21(c.kind,h);
     b.classList.toggle('pair21',!!tip);
     if(tip&&!b.querySelector('small')){
       const small=document.createElement('small');small.textContent='✦ '+tip;b.append(small);
     }
   }
   for(const el of inv.querySelectorAll('.item-card')){
     const c=me().inventory.find(v=>v.uid===el.dataset.pointerItem);
     if(!c)continue;
     const tip=synergy21(c.kind,me());
     if(tip&&!el.querySelector('.match21')){
       const m=document.createElement('small');m.className='match21';m.textContent='✦ '+tip;el.querySelector('.item-copy')?.append(m);
     }
   }
 }
 inv.addEventListener('dragstart',e=>{
   const uid=e.target.closest('[data-drag],[data-pointer-item]')?.dataset;
   for(const b of inv.querySelectorAll('[data-give]:enabled'))if(b.dataset.give===(uid?.drag||uid?.pointerItem)){
     const token=all('.map-room [data-piece]').find(el=>el.dataset.piece===b.dataset.recipient);
     if(token&&b.matches('.pair21'))token.classList.add('partner21');
   }
 });
 document.addEventListener('dragend',()=>all('.partner21').forEach(n=>n.classList.remove('partner21')));
 const quality=document.createElement('label');
 quality.innerHTML='<input id="auto21" type="checkbox"> Автоматически снижать нагрузку 3D <small></small>';
 $('#reading').append(quality);
 const auto=quality.firstChild,info=quality.lastChild;auto.checked=localStorage.getItem('auto21')!=='0';
 auto.onchange=()=>{localStorage.setItem('auto21',auto.checked?'1':'0');board.classList.remove('lite21');info.textContent=''};
 board.addEventListener('quality21',()=>info.textContent=['',' · среднее качество',' · облегчённый режим'][board.dataset.auto33]||'');
 const fx=document.createElement('div');fx.className='weather21';board.append(fx);
 $('#cinema18').addEventListener('change',()=>{if(!cinema()){fx.hidden=true;action?.remove();board.classList.remove('clash21')}});
 let action;
 function accent(room,kind){
   if(!room||!cinema())return;
   const r=roomById(room);if(!r)return;
   action?.remove();const el=action=document.createElement('div');el.className='prop21 '+kind;
   el.style.left=r.x*100+'%';el.style.top=r.y*100+'%';
   el.innerHTML=window.engrave(kind)+(kind==='revolver'?'<i></i><em></em>':kind==='toolbox'?'<b>⚙</b><i>⚙</i>':kind==='bandage'||kind==='herb'?'<b>+</b>':'');
   board.append(el);setTimeout(()=>el.remove(),1050);
 }
 function clear(){hide();stop();action?.remove();fx.hidden=true;board.classList.remove('clash21');delete board.dataset.haunt}
 return {clear,update(old,s){
   routeButton.hidden=!enabled();
   if(route){if(!enabled()||identity()!==startKey)stop();else paint()}
   if(s.status!=='playing'){clear();return}
   if(old?.phase!==s.phase||old?.youId!==s.youId||old?.log?.[0]?.id!==s.log?.[0]?.id)hide();
   inventory();
   const hunter=s.players.find(h=>h.role==='monster');
   fx.hidden=!cinema();board.dataset.haunt=hunter?.character||'';
   if(!cinema()||!old||old.matchId!==s.matchId)return;
   const entries=s.log.filter(e=>!old.log.some(v=>v.id===e.id));
   const combat=entries.some(e=>e.sound==='combat')&&s.lastCombat;
   if(combat){
     const gear=combat.used?.join(' ')||'';
     const item=/револьвер/i.test(gear)?'revolver':/меч/i.test(gear)?'sword':/топор/i.test(gear)?'axe':/удобрение/i.test(gear)?'fertilizer':null;
     if(item)accent(s.killerPosition,item);
     if(!window.browsing23?.()&&$('#pref-camera').checked&&s.killerPosition){
       const r=roomById(s.killerPosition);
       const layer=board.querySelector('.dollhouse')||board.querySelector('#map-rooms');
       if(layer&&board.querySelector('.dollhouse')&&board.classList.contains('volume')){
         const zoom=layer.animate([{scale:'1'},{scale:'1.16',offset:.36},{scale:'1'}],{duration:790,easing:'ease-in-out'});
         layer.style.transformOrigin=r.x*100+'% '+r.y*100+'%';
         const cancel=()=>zoom.cancel();
         board.addEventListener('browse23',cancel);
         const release=()=>{board.removeEventListener('browse23',cancel);frame.removeEventListener('pointerdown',cancel);if(!layer.getAnimations().length)layer.style.transformOrigin=''};
         zoom.onfinish=release;zoom.oncancel=release;
         frame.addEventListener('pointerdown',cancel,{once:true});
       }
     }
   }else{
     const e=entries.find(x=>x.actorId&&['repair','heal','camera','trap','axe','adrenaline','whiskey','calm','flare'].includes(x.sound));
     const h=e&&s.players.find(v=>v.id===e.actorId);
     if(h){
       const previous=old.players.find(v=>v.id===h.id);
       const spent=previous?.inventory?.find(c=>!h.inventory?.some(v=>v.uid===c.uid));
       if(spent||e.sound==='repair')accent(h.position,spent?.kind||'toolbox');
     }
   }
   if(entries.some(e=>['combat','encounter','roar','hunter','wound'].includes(e.sound))){
     board.classList.remove('clash21');void board.offsetWidth;board.classList.add('clash21');
   }
 }};
};
