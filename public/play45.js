'use strict';
window.install45=function({getState,me,emit,socket,doAction,movePath,reachableRooms,esc,toast,pending,canAct,bandageTargets,canUseItem,sound}){
 const $=q=>document.querySelector(q),board=$('#manor-map'),dock=$('#dock43'),g=window.guide45;
 const draft={task:'move',item:'map'},items={map:'План здания',lantern:'Фонарь',ammo:'Патроны',revolver:'Револьвер',toolbox:'Ящик с инструментами',axe:'Топор',herb:'Растение'};
 const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body.matches('.still-manor,.economy')&&!document.hidden;
 const mine=s=>s.players.filter(h=>g.live(h)&&s.controlledIds?.includes(h.id));
 const option=(name,label,pairs)=>'<label>'+label+'<select data-order45="'+name+'">'+pairs.map(([k,t])=>'<option value="'+esc(k)+'" '+(draft[name]===k?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
 const marks={wood:'Обломки досок',steps:'Следы обуви',lamp:'Погасшая лампа',blood:'Кровь',glass:'Осколки бутылки',window:'Трещины на стекле',fight:'Схватка',chair:'Опрокинутый стул',shell:'Гильза',repair:'Ремонт',drawer:'Обыск'};
 const act=k=>$('#actions [data-action="'+k+'"]:enabled');
 function executable(s,h,o){
   if(!o||o.round!==s.round||h.id!==me()?.id||!canAct()||pending()||s.phase!=='survivors'||g.conflicts(s,h,o,{}).length)return;
   if(o.path.length>1)return act('move')&&reachableRooms({type:'move'}).includes(o.path.at(-1))?'move':null;
   if(['repair','search'].includes(o.task)&&act(o.task))return o.task;
 }
 board.panel45=(tab,s,room)=>{
   if(tab==='room'){
     const list=s.roomJournal?.[room]||[];
     return list.length?'<details><summary>Следы в комнате · '+list.length+'</summary>'+list.map(e=>'<p>Р'+e.round+' · '+(marks[e.kind]||'След')+(e.count>1?' ×'+e.count:'')+'</p>').join('')+'</details>':'';
   }
   if(tab!=='intent'||s.spectator||s.crossroads||!s.orders45)return '';
   const heroes=mine(s),all=s.orders45;
   const h=heroes.find(p=>p.id===draft.hero)||heroes.find(p=>p.id===me()?.id)||heroes[0];
   let html='<small>Видно только команде. Действия выполняются вручную.</small>';
   if(h){
     draft.hero=h.id;
     const paths=MANOR.rooms.map(r=>[r,movePath(h.position,r.id,h.character==='william'?3:2)])
       .filter(([r,p])=>p.length&&(draft.task==='request'?p.length===1:draft.task==='search'?r.search:draft.task==='repair'?r.id==='s1':draft.task==='move'?p.length>1:true));
     const [r,path]=paths.find(([r])=>r.id===draft.room)||paths[0]||[];
     draft.room=r?.id;
     html+=option('hero','Герой',heroes.map(p=>[p.id,p.characterName]))+option('task','Задача',Object.entries(g.titles));
     if(path){
       html+=draft.task==='request'?option('item','Что нужно',Object.entries(items)):option('room','Куда',paths.map(([r])=>[r.id,r.code+' · '+r.name]));
       const round=s.round+Number(s.phase!=='survivors'||h.acted);
       html+='<p>Р'+round+' · '+g.codes(path)+(g.impact(s,h,path).noise?' ▲ Шум':'')+'</p>'+
        g.conflicts(s,h,{path,round,task:draft.task},all).map(t=>'<p class="warn45">'+esc(t)+'</p>').join('')+
        '<button data-send45="save">Поделиться планом</button>';
     }else html+='<p>За один ход не добраться. Выберите промежуточную комнату.</p>';
     if(all[h.id])html+='<button data-send45="clear">Отменить план</button>';
   }
   for(const p of s.players.filter(g.live)){
     const o=all[p.id];if(!o)continue;
     const k=executable(s,p,o);
     html+='<article class="order45"><b>'+esc(g.first(p))+' · Р'+o.round+'</b><p>'+g.titles[o.task]+' · '+esc(o.item||g.codes(o.path))+'</p>'+
      g.conflicts(s,p,o,all).map(t=>'<p class="warn45">'+esc(t)+'</p>').join('')+
      (k?'<button data-execute45="'+esc(p.id)+'">Подтвердить · '+g.titles[k]+'</button>':'')+'</article>';
   }
   return html;
 };
 dock.addEventListener('change',e=>{
   const k=e.target.dataset.order45;if(!k)return;
   draft[k]=e.target.value;board.redraw45();
 },true);
 dock.addEventListener('click',async e=>{
   const d=e.target.closest('button')?.dataset;if(!d?.send45&&!d?.execute45)return;
   const s=getState(),h=mine(s).find(p=>p.id===(d.execute45||draft.hero));
   if(!h||s.paused||s.crossroads||!s.orders45)return;
   if(d.execute45){
     const o=s.orders45[h.id],k=executable(s,h,o);if(!k)return;
     dock.querySelector('[data-op=close]').click();
     if(k==='move')await doAction(k,{roomId:o.path.at(-1),route:o.path});else act(k)?.click();
     return;
   }
   const path=movePath(h.position,draft.room,h.character==='william'?3:2);
   const res=await emit('intent45',{round:s.round,matchId:s.matchId,hero:h.id,path,task:d.send45==='clear'?'clear':draft.task,item:draft.item});
   if(!res?.ok)toast(res?.error||'План не отправлен');
 });
 socket.on('intent45',d=>{
   const s=getState();if(s?.status!=='playing'||!s.orders45||s.matchId!==d.matchId)return;
   const previous=s.orders45;
   s.orders45=d.plans;board.redraw45();
   for(const p of s.players.filter(g.live)){
     const o=d.plans[p.id];
     if(!o||s.controlledIds.includes(p.id)||JSON.stringify(previous[p.id])===JSON.stringify(o))continue;
     toast(g.first(p)+' · '+g.titles[o.task]+' · '+(o.item||g.codes(o.path)));
   }
 });
 const types=['move','escape','unbarricade','secret-step','search','repair','clear-fear'];
 const choices='#actions [data-action]:enabled, #inventory button[data-item]:enabled,#killer-hand button[data-card]:enabled';
 function cards(){
   const s=getState();
   for(const b of document.querySelectorAll(choices)){
     const card=b.dataset.card&&s?.hand?.find(c=>c.uid===b.dataset.card);
     b.draggable=types.includes(b.dataset.action)||!!b.dataset.item||!!(card&&!s.pendingHandDiscard&&!card.cost&&
       ['pursuit','vanish','fatal','threat','block','frenzy','roar','wild','fleeting','methodical'].includes(card.kind));
   }
 }
 const observer=new MutationObserver(cards);
 for(const id of ['#actions','#inventory','#killer-hand'])observer.observe($(id),{childList:true,subtree:true});
 let drag;
 const stop=()=>{drag=null;document.querySelectorAll('.drop45').forEach(n=>n.classList.remove('drop45'))};
 function target(n){
   if(!drag||drag.s!==getState()||!drag.b.isConnected||drag.b.disabled||drag.actor!==me()?.id||drag.s.paused)return;
   const h=me(),{type,itemId}=drag;
   const room=n.closest('[data-place],.map-room'),id=room?.dataset.place||room?.dataset.room;
   const unit=n.closest('[data-piece],[data-seat33]'),who=unit?.dataset.piece||unit?.dataset.seat33;
   if(drag.cardId)return id&&reachableRooms({type:'play-card',cardId:drag.cardId}).includes(id)?{roomId:id}:null;
   if(itemId){
     const c=h.inventory.find(i=>i.uid===itemId);if(!c||!canUseItem(c))return;
     if(c.kind==='bandage')return bandageTargets().some(p=>p.id===who)?{itemId,targetId:who}:null;
     if(!['barricade','axe','adrenaline','whiskey'].includes(c.kind))return who===h.id||id===h.position?{itemId}:null;
   }
   if(type==='secret-step')return MANOR.passageExits[h.position]?.includes(id)?{roomId:id}:null;
   if(['search','repair','clear-fear'].includes(type))return (who===h.id||id===h.position)?{}:null;
   if(id&&reachableRooms({type,itemId}).includes(id))return {roomId:id,itemId};
 }
 document.addEventListener('dragstart',e=>{
   const b=e.target.closest(choices),s=getState();
   if(!b?.draggable||s?.status!=='playing'||s.paused||pending())return;
   drag={b,s,cardId:b.dataset.card,actor:me().id,type:b.dataset.action||'use-item',itemId:b.dataset.item};
   e.dataTransfer.setData('text/plain',b.textContent.trim());
   for(const n of document.querySelectorAll('.map-room,[data-place],[data-seat33],[data-piece]'))if(target(n))n.classList.add('drop45');
 });
 document.addEventListener('dragover',e=>{if(target(e.target))e.preventDefault()});
 document.addEventListener('drop',e=>{
   if(!drag)return;
   const extra=target(e.target),{type,b,cardId,itemId}=drag;stop();e.preventDefault();
   // Preserve the usual prompts when a token must be moved or a second room is needed.
   const s=getState();
   if(extra&&(cardId||itemId&&me().inventory.find(c=>c.uid===itemId)?.kind==='barricade'&&!s.barricadeSupply.survivors)){
     b.click();
     if(!pending()||cardId&&pending().cardId!==cardId)return;
     if(!cardId||(!s.barricadeSupply.monster&&['block','frenzy'].includes(b.dataset.kind)))return;
     $('#map-rooms [data-room="'+extra.roomId+'"]')?.click();return;
   }
   if(extra)doAction(type,extra);else toast('Выберите подсвеченную цель');
 });
 document.addEventListener('dragend',stop);
 function capture(type,extra){
   if(!motion())return;
   const id=extra.itemId||extra.cardId;
   const b=id?[...document.querySelectorAll('#inventory [data-item],#killer-hand [data-card]')].find(n=>(n.dataset.item||n.dataset.card)===id):types.includes(type)&&act(type);
   if(!b?.offsetWidth)return;
   const r=b.getBoundingClientRect(),card=document.createElement('div');
   card.className='played45';card.textContent=b.querySelector('strong')?.textContent||b.innerText.split('\n')[0].slice(0,40);
   Object.assign(card.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
   return ()=>{
     if(!motion())return;
     document.body.append(card);
     card.animate([{transform:'translateY(-8px)'},{transform:'translate(40px,-96px) rotate(14deg) scale(.5)',opacity:0}],{duration:420,easing:'ease-in'}).onfinish=()=>card.remove();
   };
 }
 function update(before,s){
   stop();cards();
   if(!before||s.status!=='playing'||before.matchId!==s.matchId||!motion())return;
   const hurt=s.players.some(p=>p.hp<before.players.find(a=>a.id===p.id)?.hp);
   if(!s.paused&&$('#stress-pref')?.checked&&(hurt||s.radio?.complete&&!before.radio?.complete)){
     const light=document.createElement('div');light.className='surge45';board.append(light);
     light.style.color=hurt?'#b95331':'#7ecac6';
     light.animate([{opacity:0},{opacity:.65,offset:.21},{opacity:.15,offset:.5},{opacity:.36,offset:.68},{opacity:0}],850).onfinish=()=>light.remove();
   }
 }
 function clear(){stop();delete draft.hero;delete draft.room;draft.task='move';document.querySelectorAll('.played45,.surge45').forEach(n=>n.remove())}
 return {capture,update,clear};
};
