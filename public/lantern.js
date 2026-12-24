'use strict';
// A restricted camera never infers an unseen move from the previous route.
function visibleMoment25(e,routes,side){
  if(!e||side==='all')return true;
  if(e.move){
    const step=routes[e.step-1];
    return !!step&&(side==='monster'?step.id==='killer':step.id!=='killer'||!step.hidden);
  }
  return e.audience?e.audience===side||e.audience==='all':!!e.combat;
}
function pressure25(s,hero,hunter,near){
  if(s.status!=='playing')return 0;
  const injury=!hunter&&hero?.hp===1;
  return Math.min(1,s.round/20+(near?.45:0)+(injury?.26:0)+(s.radio.complete||s.keysFound>=4?.25:0));
}
if(typeof module!=='undefined')module.exports={visibleMoment25,pressure25};
if(typeof window!=='undefined')window.installLantern=({getState,me,character,heroStatus,isMonster,socket,roomById,movePath,drawPath,reachableRooms,actionNoise,itemNoise,pending,esc})=>{
 const $=q=>document.querySelector(q),game=$('#game'),board=$('#manor-map');
 const rail=document.createElement('details');
 rail.id='crew25';rail.hidden=true;
 rail.innerHTML='<summary>Отряд</summary><div></div>';
 $('#map-frame').before(rail);
 rail.open=localStorage.getItem('crew25')!=='closed';
 rail.ontoggle=()=>localStorage.setItem('crew25',rail.open?'open':'closed');
 const strip=rail.lastElementChild;
 // Keep the standard header interactive without repeating the roster above the board.
 const roster=$('#survivor-list');
 function locate25(e){
   const id=e.target.closest('[data-team-hero]')?.dataset.teamHero;
   if(!id||rail.hidden)return;
   if(e.type==='keydown'){
     if(!['Enter',' '].includes(e.key))return;
     e.preventDefault();e.stopPropagation();
   }
   strip.querySelector('[data-crew="'+CSS.escape(id)+'"]')?.click();
 }
 roster.addEventListener('click',locate25);
 roster.addEventListener('keydown',locate25);
 const orders=new Map();
 function crew(){
   const s=getState();
   rail.hidden=!s||s.status!=='playing'||isMonster()||s.spectator||!!s.editor||s.crossroads;
   strip.replaceChildren();
   if(rail.hidden)return;
   for(const h of s.players.filter(h=>h.role==='survivor')){
     const b=document.createElement('button'),r=h.position&&roomById(h.position);
     b.type='button';b.dataset.crew=h.id;b.classList.toggle('chosen',s.youId===h.id);
     const items=h.inventory?.map(c=>c.name).join(' · ')||'Без предметов';
     const status=heroStatus(h),order=orders.get(h.id);
     b.disabled=!r||!!h.escaped;
     b.innerHTML='<img alt="" src="/assets/official/'+character(h).portrait+'.webp"><span><strong>'+esc(h.characterName.split(' ')[0])+' · '+esc(r?.code||'—')+'</strong><em>'+('♥'.repeat(h.hp||0))+' '+esc(status)+'</em><small>'+esc(items)+'</small><small class="intent25"></small></span>';
     b.title=h.characterName+' · '+items+' · '+status;
     const tile=roster.querySelector('[data-team-hero="'+CSS.escape(h.id)+'"]');
     if(tile&&!b.disabled){
       tile.setAttribute('role','button');tile.tabIndex=0;
       tile.title='Показать на карте · '+b.title;
       tile.querySelector('.kit25')?.remove();
       const kit=document.createElement('small');kit.className='kit25';
       kit.textContent=(r?.code||'—')+' · '+items;
       tile.append(kit);
     }
     b.querySelector('.intent25').textContent=order||'';
     b.onclick=()=>{
       const tab=$('#identity-card [data-hero="'+CSS.escape(h.id)+'"]:enabled');
       if(tab&&h.id!==s.youId&&!pending()&&!s.pendingAttack)tab.click();
       const n=board.querySelector('.map-room[data-room="'+h.position+'"]');
       n?.scrollIntoView({block:'nearest',inline:'center',behavior:still()?'instant':'smooth'});
       if(!still())n?.animate([{outline:'3px solid #ffdb86'},{outline:'3px solid transparent'}],{duration:900,iterations:2});
     };
     strip.append(b);
   }
 }
 const still=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion: reduce)').matches||$('#scene-speed').value==='off';
 let followTimer,followPath;
 function forget(){
   clearTimeout(followTimer);orders.clear();followPath?.remove();
   roster.querySelectorAll('[data-intent25]').forEach(n=>delete n.dataset.intent25);
   strip.querySelectorAll('.intent25').forEach(n=>n.textContent='');
 }
 socket.on('game-pointer',d=>{
   const s=getState();
   if(rail.hidden||!s||!$('#observe-pref').checked||!$('#pref-follow').checked||d.kind==='hide')return forget();
   const h=s.players.find(v=>v.id===d.actor&&v.controllerId===d.playerId);
   if(!h)return;
   const c=d.kind==='item'&&h.inventory?.find(v=>v.uid===d.id);
   const name=d.kind==='action'&&({move:'Идти',search:'Обыск',repair:'Ремонт',unbarricade:'Снять доски','secret-step':'Тайный ход','clear-fear':'Снять страх','use-special':'Предмет'})[d.id];
   const message=d.route?.length>1?d.route.map(i=>roomById(i).code).join(' → '):c?.name||name;
   if(!message||typeof message!=='string')return;
   forget();orders.set(h.id,message);
   const label=strip.querySelector('[data-crew="'+CSS.escape(h.id)+'"] .intent25');
   if(label)label.textContent='◇ '+message;
   const tile=roster.querySelector('[data-team-hero="'+CSS.escape(h.id)+'"]');
   if(tile)tile.dataset.intent25='◇ '+message;
   if(d.route?.length>1)followPath=drawPath(d.route,'ally-route');
   followTimer=setTimeout(forget,2600);
 });
 for(const key of ['#observe-pref','#pref-follow'])$(key).addEventListener('change',forget);
 const note=document.createElement('output');note.id='cost25';note.hidden=true;$('#map-viewport').append(note);
 let marks=[];
 function clean(){note.hidden=true;marks.forEach(n=>n?.remove());marks=[]}
 const selector='#actions [data-action],.palmCard24,#local-actions button,#inventory [data-item],#killer-hand [data-card]';
 function preview(e){
   const b=e.target.closest(selector);
   if(!b||e.relatedTarget instanceof Node&&b.contains(e.relatedTarget))return;
   clean();
   const node=b.source25||b,s=getState(),p=me();
   if(!s||s.status!=='playing'||s.spectator||s.paused||node.disabled||!p?.position||!node.isConnected)return;
   const type=node.dataset.action,uid=node.dataset.item||node.dataset.pointerItem;
   const item=p.inventory?.find(c=>c.uid===uid);
   const card=s.hand?.find(c=>c.uid===node.dataset.card);
   const from=p.position,monster=isMonster();
   let paths=[],cost='',noise='';
   if(type==='move'){
     paths=reachableRooms({type}).filter(id=>id!==from).map(id=>movePath(from,id,3,monster)).filter(a=>a.length);
     cost=monster?'−1 действие':'Основное действие';
   }else if(type==='secret-step'){
     paths=(MANOR.passageExits[from]||[]).map(id=>[from,id]);cost=node.title.split(' · ')[0];
   }else if(type==='unbarricade'||type==='escape'){
     paths=reachableRooms({type}).map(id=>[from,id]);cost=type==='escape'?'Отступление':'Снять баррикаду · основное';
   }else if(item){
     const use=node.closest('.inventory-object')?.querySelector('[data-item]:enabled');
     if(!use)return;
     if(['whiskey','axe','barricade','adrenaline'].includes(item.kind))paths=reachableRooms({type:'use-item',itemId:item.uid}).map(id=>[from,id]);
     cost=item.name+' · '+(item.action==='free'?'дополнительное':'основное');noise=itemNoise(item);
   }else if(card){
     cost=card.name+' · сброс '+(card.cost||0);
     paths=reachableRooms({type:'play-card',cardId:card.uid,step:'first'}).map(id=>[from,id]);
   }else if(['repair','search','clear-fear'].includes(type)){
     cost=type==='repair'?'Ремонт · основное':type==='search'?(monster?'Поиск · −1 действие':'Поиск · осталось '+s.searchCardsLeft):'Снять страх · основное';
   }else return;
   if(type)noise=actionNoise(type);
   for(const path of paths.length?paths:[[from]]){
     const id=path.at(-1),r=roomById(id);
     const loud=type==='move'?path.length===4&&!s.flare:!!noise;
     if(type==='move'||type==='secret-step')marks.push(drawPath(path,'ally-route'));
     const mark=document.createElement('span');mark.className='goal25'+(loud?' loud':'');
     mark.textContent=(loud?'▲ ':'')+r.code+(type==='move'?' · '+(path.length-1):'');
     mark.style.left=r.x*100+'%';mark.style.top=r.y*100+'%';board.append(mark);marks.push(mark);
   }
   note.textContent=cost+(noise?' · ▲ '+noise:'');note.hidden=false;
 }
 for(const evt of ['pointerover','focusin'])document.addEventListener(evt,preview);
 for(const evt of ['pointerout','focusout'])document.addEventListener(evt,e=>{
   const b=e.target.closest(selector);if(b&&(!(e.relatedTarget instanceof Node)||!b.contains(e.relatedTarget)))clean();
 });
 for(const evt of ['pointerdown','dragstart','keydown'])document.addEventListener(evt,clean,true);
 function clear(){forget();clean();rail.hidden=true;strip.replaceChildren();board.querySelectorAll('.attack25').forEach(n=>n.remove())}
 function update(old,s){
   clear();crew();
   if(s.status!=='playing'||old?.matchId!==s.matchId||still())return;
   if(!s.pendingAttack||!s.killerPosition)return;
   if(old.pendingAttack&&old.pendingAttack.currentTargetId===s.pendingAttack.currentTargetId)return;
   const r=roomById(s.killerPosition),fx=document.createElement('div');
   fx.className='attack25 '+s.killerCharacter;fx.setAttribute('aria-hidden','true');
   fx.style.left=r.x*100+'%';fx.style.top=r.y*100+'%';
   fx.innerHTML='<i></i><i></i><i></i>';
   board.append(fx);setTimeout(()=>fx.remove(),1450);
 }
 socket.on('disconnect',clear);
 new MutationObserver(()=>{if(!rail.hidden)crew()}).observe(roster,{childList:true});
 return {update,clear};
};
