'use strict';
function recommendations36(s,h){
 if(!h?.hp||h.escaped||h.role!=='survivor'||s.spectator||s.paused)return [];
 const team=s.players.filter(v=>v.role==='survivor'&&v.hp&&!v.escaped&&(!s.crossroads||v.id===h.id));
 const has=(p,k)=>p.inventory?.find(c=>c.kind===k);
 const tips=[],owner=team.find(p=>has(p,'map'));
 if(s.keysFound>=s.keysRequired){
   tips.push({text:owner?'План здания держит '+owner.characterName+' · доступны Холл и Сад.':'Ключи собраны · путь через Холл открыт.'});
 }
 for(const kind of ['ammo','revolver']){
   const other=kind==='ammo'?'revolver':'ammo',item=has(h,kind);
   if(!item||has(h,other))continue;
   for(const p of team)if(p!==h&&has(p,other)&&!has(p,kind)&&p.position===h.position&&p.inventory.length<p.maxSlots)
     tips.push({item:item.uid,target:p.id,text:'Передать «'+item.name+'» · '+p.characterName+' получит защиту +4'});
 }
 if(!s.radio.complete&&has(h,'toolbox')&&h.character==='johnson')tips.push({text:'Ящик Джонсона · до трёх шестерёнок за одно действие в С1.'});
 if(has(h,'lantern')&&h.character==='sofia'&&['s1','s5','z2','z5'].includes(h.position))tips.push({text:'Фонарь · тайный проход доступен как дополнительное действие.'});
 return tips;
}
function review36(report){
 const rounds=new Map(),notes=[],loot=[];
 report.events.forEach((e,i)=>{
   if(!rounds.has(e.round))rounds.set(e.round,i+1);
   if(e.review)notes.push({step:i+1,round:e.round,text:e.review.text,actor:report.actors.find(a=>a.id===e.review.hero)?.name||''});
   if(e.loot||e.spent36)loot.push({step:i+1,round:e.round,text:e.spent36?'Применено · '+e.spent36:e.text,discarded:e.discarded||[]});
 });
 return {rounds,notes,loot};
}
function distance36(from,to,graph,walls){
 const q=[[from,0]],seen=new Set([from]);
 for(const [id,n] of q){
   if(id===to)return n;
   for(const v of graph[id]||[])if(!seen.has(v)&&!walls.includes([id,v].sort().join('|'))){
     seen.add(v);q.push([v,n+1]);
   }
 }
 return null;
}
if(typeof module==='object')module.exports={recommendations36,review36,distance36};
if(typeof window!=='undefined')window.installDetail36=({getState,me,isMonster,roomById,drops,sound,esc,character,closeup})=>{
 const $=q=>document.querySelector(q),game=$('#game'),board=$('#manor-map');
 const add=(parent,tag,id)=>{const n=document.createElement(tag);n.id=id;parent.append(n);return n};
 const hint=add(board,'div','effect36'),duel=add(document.body,'section','duel36');
 hint.hidden=duel.hidden=true;
 const tips=add(document.body,'button','tip36');tips.hidden=true;
 const moving=()=>!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body.matches('.economy,.still-manor')&&!game.classList.contains('still34');
 const cards='#actions .action-btn,#inventory .inventory-object .item-card,#killer-hand .killer-card';
 let current=null;
 function unlight(){
   current=null;hint.hidden=true;hint.replaceChildren();
   game.querySelectorAll('.aim36').forEach(n=>n.classList.remove('aim36'));
   delete game.dataset.look36;
 }
 function preview(e){
   const n=e.target.closest(cards),s=getState();
   if(!n||n===current||s?.status!=='playing'||s.paused||s.spectator||e.pointerType==='touch'||!me())return;
   unlight();current=n;
   const h=me(),a=n.dataset.action,c=h.inventory?.find(c=>c.uid===n.dataset.pointerItem),hunter=isMonster();
   const targets=drops(n);
   for(const v of targets.keys())v.classList.add('aim36');
   const point=id=>board.querySelector('[data-room="'+id+'"]')?.classList.add('aim36');
   const name=id=>roomById(id)?.code;
   const here=hunter?s.killerPosition:h.position;
   const pos=n.getBoundingClientRect();
   game.dataset.look36=pos.left<innerWidth*.5?'left':'right';
   let text='';
   if(n.disabled||(!targets.size&&n.dataset.card))return;
   if(a==='move')text=hunter?'Соседняя комната · 1 действие':h.character==='william'&&!s.flare?'До 3 переходов · третий шаг создаёт шум':'Доступные переходы без шума';
   if(a==='search')text=hunter?'Проверить текущую комнату':'Обыск · осталось '+s.searchCardsLeft+(s.flare||h.silent||h.character==='anna'?' · без шума':' · возможен шум');
   if(a==='secret-step'){
     const end=MANOR.passageExits[here]?.[0];
     if(end){point(end);text=name(here)+' → '+name(end)+' · тайный проход'}
   }
   if(a==='unbarricade'||c?.kind==='axe'&&n.parentElement.querySelector('[data-item]:enabled'))text='Можно снять баррикаду · '+[...targets.keys()].filter(v=>v.dataset.room).map(v=>name(v.dataset.room)).join(', ');
   if(a==='repair'||c?.kind==='toolbox'&&n.parentElement.querySelector('[data-item]:enabled')){
     const count=(c?h.character==='johnson'?3:2:1)+Number(h.skill?.startsWith('Механик')||false)+Number(s.reward==='signal');
     text='Передатчик · '+s.radio.progress+' → '+Math.min(5,s.radio.progress+count)+' / 5'+(!s.flare?' · ▲ шум':'');
   }
   if(c?.kind==='bandage'&&n.parentElement.querySelector('[data-item]:enabled'))text='Лечение · '+s.players.filter(p=>p.hp===1&&!p.escaped&&p.position===here).map(p=>p.characterName).join(', ');
   if(c){
     const give=[...n.parentElement.querySelectorAll('[data-give]:enabled')].map(b=>s.players.find(p=>p.id===b.dataset.recipient)?.characterName);
     if(give.length)text+=(text?' · ':'')+'Передать · '+give.join(', ');
   }
   if(hunter&&n.dataset.kind==='roar'&&s.killerPosition){text='Рёв бензопилы · радиус 1 · '+[...targets.keys()].map(v=>name(v.dataset.room)).join(' · ')}
   else if(hunter&&n.dataset.card&&targets.size)text='Цели · '+[...targets.keys()].map(v=>name(v.dataset.room)).filter(Boolean).join(' · ');
   if(text){hint.textContent=text;hint.hidden=false}
 }
 for(const event of ['pointerover','focusin'])game.addEventListener(event,preview);
 for(const event of ['pointerout','focusout'])game.addEventListener(event,e=>{if(current&&!current.contains(e.relatedTarget))unlight()});
 game.addEventListener('dragstart',unlight);
 game.addEventListener('click',unlight,true);
 function advice(s){
   tips.hidden=true;tips.onclick=null;
   if(isMonster()||localStorage.getItem('advice36')==='0'||s.pendingAttack||s.pendingSearch||s.phase!=='survivors')return;
   const list=recommendations36(s,me());
   const give=v=>[...document.querySelectorAll('#inventory [data-give]:enabled')].find(n=>n.dataset.give===v.item&&n.dataset.recipient===v.target);
   const v=list.find(v=>v.item&&give(v))||list.find(v=>!v.item);
   if(!v)return;
   tips.textContent=v.text;tips.hidden=false;
   tips.onclick=()=>{if(s!==getState())return;if(v.item)give(v)?.click();else tips.hidden=true};
   tips.title=v.item?'Передать предмет':'Скрыть подсказку';
 }
 function encounter(s){
   duel.hidden=true;duel.replaceChildren();
   const target=s.players.find(h=>h.id===s.pendingAttack?.currentTargetId),enemy=s.players.find(h=>h.role==='monster');
   if(!target||!enemy||s.paused||s.awaitingAmulet||s.spectator)return;
   const picks=[...document.querySelectorAll('#actions [data-action^="defense:"],#actions [data-action="resolve-attack"]')];
   const image=h=>'<img alt="" src="/assets/official/'+esc(character(h).portrait)+'.webp">';
   duel.innerHTML='<header>'+image(enemy)+'<div>'+esc(enemy.characterName)+' · ⚔ '+s.killerStrength+'<br><b>'+esc(target.characterName)+'</b></div>'+image(target)+'</header><p></p><footer></footer>';
   duel.hidden=false;
   const line=$('#duel36 p'),reset=()=>line.textContent=picks.length?'Выберите защиту · ничья в пользу героя':'Ожидаем решения игрока';
   reset();
   for(const n of picks){
     const item=target.inventory?.find(v=>'defense:'+v.uid===n.dataset.action);
     const b=add($('#duel36 footer'),'button','');b.disabled=n.disabled;
     b.textContent=(item?item.name+' +'+item.defense:'Без предмета')+' · '+(n.querySelector('.defense-odds')?.textContent||'');
     b.onfocus=b.onmouseenter=()=>{const d=s.defenseStats;if(!d)return;
       const need=Math.max(0,s.killerStrength-d.skill-d.shelter-d.trapBonus-(item?.defense||0));
       line.textContent=(need>2*d.diceCount?'Не хватит даже максимального броска':need?'Нужно на кубиках · '+need+' из '+2*d.diceCount:'Защита гарантирована')+(item&&!item.persistent?' · карта уйдёт в сброс':'');
     };
     b.onblur=b.onmouseleave=reset;
     b.onclick=()=>{if(s===getState()&&n.isConnected&&!n.disabled)n.click()};
   }
   const hide=add(duel,'button','hide36');hide.textContent='×';hide.title='Свернуть сцену';hide.onclick=()=>duel.hidden=true;
 }
 function clear(){unlight();duel.hidden=tips.hidden=true;duel.replaceChildren();tips.onclick=null;sound.focus36(1)}
 function update(old,s){
   unlight();game.dataset.camera36=localStorage.getItem('camera36')||'auto';
   if(s.status!=='playing'){clear();return}
   encounter(s);advice(s);
   const first=old?.matchId!==s.matchId||old?.status!=='playing',h=me();
   const events=first?[]:s.log.filter(e=>!old.log.some(o=>o.id===e.id));
   const attack=s.pendingAttack||events.some(e=>e.sound==='combat');
   const level=s.paused||s.spectator ? 1 : attack ? .45 : s.radio.complete ? .88 : s.phase==='monster' ? .76 : .59;
   sound.focus36(localStorage.getItem('mix36')==='0'?1:level);
   for(const n of game.querySelectorAll('[data-seat33]')){
     const p=s.players.find(p=>p.id===n.dataset.seat33);if(!p)continue;
     n.dataset.health36=p.hp??2;n.dataset.fear36=Math.min(3,p.fear||0);
     if(!first&&p.hp===0&&old.players.some(v=>v.id===p.id&&v.hp))n.classList.add('fall36');
   }
   if(first&&s.status==='playing'&&navigator.connection?.saveData!==true){
     const warm=()=>{if(getState()?.matchId!==s.matchId)return;
       for(const kind of ['axe','toolbox','herb','key']){
         const img=new Image();img.src='/assets/official/item-'+kind+'.webp';img.decode().catch(()=>{});
       }
     };
     if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:3500});else setTimeout(warm,1000);
   }
   if(first||!moving()||s.paused||s.spectator)return;
   if(!attack&&!s.movement&&$('#cinema18').checked){
     const cue=events.find(e=>e.actorId&&['repair','search','axe','build','heal','exchange','unbarricade','break','roar'].includes(e.sound));
     const p=cue&&s.players.find(p=>p.id===cue.actorId&&p.position);
     if(!p&&s.killerPosition&&events.some(e=>e.sound==='roar'))closeup('killer','Рёв бензопилы',1650);
     if(p)closeup(p.role==='monster'?'killer':p.id,p.characterName+' · '+({search:'Обыск',repair:'Ремонт',heal:'Лечение',exchange:'Передача',axe:'Топор',build:'Баррикада',break:'Разрушение',roar:'Рёв бензопилы',unbarricade:'Разбор'})[cue.sound],1650);
   }
   if(h&&old.youId===s.youId){
     const before=old.players.find(p=>p.id===h.id)?.inventory||[];
     for(const n of game.querySelectorAll('#inventory [data-pointer-item],#killer-hand [data-card]')){
       const id=n.dataset.pointerItem||n.dataset.card;
       if(!(n.dataset.card?old.hand||[]:before).some(c=>c.uid===id))n.classList.add('deal36');
     }
   }
 }
 game.addEventListener('preferences36',()=>{const s=getState();if(s?.status==='playing')update(s,s)});
 return {clear,update};
};
