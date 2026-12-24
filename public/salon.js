'use strict';
// A draft is a projection of known facts. Never draw cards or predict dice locally.
// Etched miniatures for the five equipment cards without full-size art.
function etching26(kind){
 const drawings={
   adrenaline:'<g transform="rotate(32 54 42)"><path d="M54 63v17M39 21h30M54 22V10M45 10h18" stroke="#e9ddbb" stroke-width="3"/><rect x="43" y="23" width="22" height="40" rx="4" fill="#9bc7ba"/><path fill="#8d3525" d="M46 35h16v24H46z"/><path d="M46 31h9m-9 7h6m-6 7h9m-9 7h6M50 25v32" stroke="#fbe8c5"/></g>',
   barricade:'<path d="M21 71V12h66v59" fill="#1b1512" stroke="#956643" stroke-width="6"/><g fill="#9e6843" stroke="#ebbf7e"><path d="M8 15l93 29-4 14L4 29z"/><path d="M8 55l88-37 6 13-88 38z"/></g><path d="M15 59l76-32M32 63l48-21M25 29l17 5m31 9l18 6" stroke="#5b3722" stroke-width="2"/><g fill="#1c1b19"><circle cx="23" cy="56" r="3"/><circle cx="85" cy="30" r="3"/><circle cx="25" cy="27" r="3"/><circle cx="85" cy="45" r="3"/></g>',
   lantern:'<path d="M42 20Q27 -1 54 5Q81 -1 66 20M38 31Q25 51 39 63M70 31Q83 51 69 63" fill="none" stroke="#b88d55" stroke-width="4"/><path fill="#b88749" d="M31 30L45 16h18l14 14zM35 62h38l5 11H30z"/><rect x="40" y="32" width="28" height="29" rx="6" fill="#fbad44"/><path d="M55 35Q58 47 63 50Q65 62 52 60Q36 56 55 35" fill="#ffffcd"/><path d="M38 31l31 31m0-31L38 62" stroke="#5c4027" stroke-width="2"/>',
   sword:'<path fill="#dedfd5" d="M31 52L80 8l17-4-7 16-47 44z"/><path d="M38 58L93 8 44 64Z" fill="#738d9b"/><path d="M36 58L17 76" stroke="#8f5935" stroke-width="9"/><path d="M24 42L51 70M14 71L22 79" stroke="#e2bb70" stroke-width="6"/>',
   shortSword:'<path d="M46 50L83 12 96 10 92 25 58 61Z" fill="#a5bec7"/><path d="M46 50L95 11 55 57Z" fill="#fff3cd"/><path d="M51 55L22 72" stroke="#a85534" stroke-width="10"/><path d="M39 43L62 66M17 65L27 79" stroke="#d7bb79" stroke-width="6"/><path d="M28 63l6 9m2-14l5 10m3-14l4 9" stroke="#432418" stroke-width="3"/>'
 };
 return '<svg class="etch26" aria-hidden="true" viewBox="0 0 108 84"><path fill="#12221f" d="M0 0h108v84H0z"/><circle cx="54" cy="42" r="36" fill="#283a32" stroke="#756441"/><circle cx="54" cy="42" r="32" fill="none" stroke="#b39453" stroke-dasharray="1 4"/>'+drawings[kind]+'</svg>';
}
function gate26(s,p,id){
 const group=s.players.filter(h=>h.role==='survivor'&&h.hp>0&&!h.escaped&&(!s.crossroads||h.id===p.id));
 const missing=group.filter(h=>h.position!==id);
 const holder=group.find(h=>h.inventory?.some(c=>c.kind==='map'));
 const keys=s.crossroads?p.keys:s.keysFound,required=s.crossroads?3:5;
 return {missing,holder,keys,required,ready:!!group.length&&!missing.length&&keys>=required&&(id!=='z5'||!!holder)};
}
function exit26(s,p,id,esc){
 if(id==='s1')return '<b>Передатчик · '+s.radio.progress+'/5</b><p>'+(s.radio.complete?'До спасения · '+s.radio.countdown+' раундов':s.radio.repairedThisRound?'В этом раунде уже чинили.':'Один ремонт за раунд. После запуска дождитесь спасателей.')+'</p>';
 const g=gate26(s,p,id);
 return '<b>'+(g.ready?'Готово к побегу':'Условия побега')+'</b><p>'+(g.keys>=g.required?'✓':'○')+' Ключи · '+g.keys+'/'+g.required+
   (id==='z5'?'<br>'+(g.holder?'✓ План · '+esc(g.holder.characterName):'○ Нужен план здания'):'')+
   '<br>'+(g.missing.length?'○ Должны прийти · '+g.missing.map(h=>esc(h.characterName)).join(', '):'✓ Все на месте')+'</p><small>Проверка в начале раунда.</small>';
}
const edge26=(a,b)=>[a,b].sort().join('|');
function moves26(s,p,board){
 const list=[],at=p.position,here=board.rooms.find(r=>r.id===at),doors=board.neighbors[at]||[];
 const blocked=(a,b)=>s.barricades.includes(edge26(a,b));
 const add=(name,type,data={},free=false,change={},noise='')=>{
   if(p.acted&&!free)return;
   list.push({name,type,data,free,change,noise:s.flare?'':noise});
 };
 const code=id=>board.rooms.find(r=>r.id===id).code;
 const paths=[[at]],seen=new Set([at]);
 for(const path of paths){
   if(path.length>(p.character==='william'?3:2))continue;
   for(const id of board.neighbors[path.at(-1)]){
     if(seen.has(id)||blocked(path.at(-1),id))continue;
     seen.add(id);const route=path.concat(id);paths.push(route);
     add('Идти · '+route.map(code).join(' → '),'move',{roomId:id,route},false,{position:id},route.length===4?'Третий шаг':'');
   }
 }
 const repair=at==='s1'&&!s.radio.complete&&!s.radio.repairedThisRound&&s.killerPosition!==at;
 if(repair)add('Ремонт','repair',{},false,{repair:true,choice:s.crossroads&&s.searchCardsLeft>0},'Ремонт');
 if(here.search&&s.searchCardsLeft&&s.killerPosition!==at)add('Поиск','search',{},false,{choice:true},p.character!=='anna'&&!p.silent?'Возможен шум':'');
 if(p.fear)add('Снять страх','clear-fear',{},false,{fear:0});
 for(const id of doors)if(blocked(at,id))add('Снять доски · '+code(id),'unbarricade',{roomId:id},false,{open:edge26(at,id)});
 const lamp=p.inventory.some(c=>c.kind==='lantern');
 const passage=board.passageExits[at]?.[0];
 if(passage&&(lamp||p.character==='sofia'))add('Тайный ход · '+code(passage),'secret-step',{roomId:passage},lamp&&p.character==='sofia',{position:passage});
 const nearby=s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped&&h.position===at);
 for(const c of p.inventory){
   const use=(suffix='',data={},change={},noise='')=>add(c.name+suffix,'use-item',{itemId:c.uid,...data},c.action==='free',change,noise);
   if(c.kind==='toolbox'&&repair)use('',{},{repair:true,choice:s.crossroads&&s.searchCardsLeft>0},'Ремонт');
   if(c.kind==='herb'&&p.hp===1)use('',{},{hp:2},'Лечение');
   if(c.kind==='sedative'&&p.fear)use('',{},{fear:0});
   if(c.kind==='camera'&&p.character==='sofia')use('',{}, {},'Фотоаппарат');
   if(c.kind==='trap'&&!s.traps.includes(at))use();
   if(c.kind==='flare')use('',{},{flare:true},'Перенос шума');
   for(const id of doors){
     const key=edge26(at,id),to=' · '+code(id),arg={roomId:id};
     if(c.kind==='adrenaline'&&!blocked(at,id))use(to,arg,{position:id});
     if(c.kind==='axe'&&blocked(at,id))use(to,arg,{open:key});
     if(c.kind==='whiskey')use(to,arg,{},'Шум в '+code(id));
     if(c.kind==='barricade'&&!blocked(at,id)&&board.doorMarks[key])use(to,arg,{close:key});
   }
   for(const h of nearby){
     if(c.kind==='bandage'&&p.character==='marco'&&h.hp===1)use(' · '+h.characterName,{targetId:h.id},h.id===p.id?{hp:2,fear:0}:{});
     if(h.id!==p.id&&h.inventory.length<h.maxSlots)add('Передать · '+c.name+' → '+h.characterName,'exchange',{targetId:h.id,itemId:c.uid},true);
   }
 }
 return list;
}
function after26(s,p,step){
 const h={...p,acted:p.acted||!step.free,inventory:p.inventory.filter(c=>c.uid!==step.data.itemId)};
 for(const key of ['fear','hp','position'])if(step.change[key]!=null)h[key]=step.change[key];
 const state={...s,players:s.players.map(v=>v.id===p.id?h:v),flare:s.flare||step.change.flare,
   barricades:s.barricades.filter(k=>k!==step.change.open)};
 if(step.change.close)state.barricades.push(step.change.close);
 return [state,h];
}
function key26(step){return JSON.stringify([step.type,step.data])}
function fresh26(old,next){
 if(!old||old.matchId!==next.matchId||old.status!=='playing'||next.status!=='playing'||old.frame26>=next.frame26)return [];
 const seen=new Set(old.log.map(e=>e.id));
 return next.log.filter(e=>!seen.has(e.id)&&e.sound).reverse();
}
if(typeof module!=='undefined')module.exports={gate26,after26,moves26,key26,fresh26};
if(typeof window!=='undefined')window.installSalon=({getState,me,isMonster,canUseFreeAction,roomById,doAction,character,esc,socket,toast})=>{
 const $=q=>document.querySelector(q),game=$('#game'),board=$('#manor-map');
 const still=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion: reduce)').matches||$('#scene-speed').value==='off';
 function button(parent,name,click,id){
   const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=click;if(id)b.id=id;parent.append(b);return b;
 }
 const bar=document.createElement('nav');bar.id='bar26';bar.hidden=true;
 bar.setAttribute('aria-label','Быстрые действия');
 $('.game-layout').before(bar);
 const turn=document.createElement('strong');bar.append(turn);
 const controls=document.createElement('div');controls.id='controls26';
 bar.before(controls);controls.append($('#wideStats23'),bar);
 const wide=$('#wide23'),hand=$('#hand24');
 const anchors=[wide,hand].map(b=>{const mark=document.createComment(b.id);b.before(mark);return mark});
 function integrate(on){
   if(on){
     if(wide.parentNode!==bar){bar.insertBefore(wide,turn.nextSibling);bar.append(hand)}
   }else [wide,hand].forEach((b,i)=>anchors[i].after(b));
 }
 const plan=button(bar,'Спланировать',()=>open('plan'),'plan26');
 const gates=button(bar,'Выходы',()=>open('exit'),'gates26');
 const noises=button(bar,'▲ Шум',()=>open('noise'),'noise26');
 const fight=button(bar,'Столкновение',()=>showFight(),'battle26');
 const dock=button(game,'Карты',()=>hand.click(),'cards26');
 dock.hidden=true;
 const observer=new IntersectionObserver(([entry])=>{
   dock.hidden=entry.isIntersecting||bar.hidden;
 });
 observer.observe(bar);
 const dialog=document.createElement('dialog');dialog.id='salon26';document.body.append(dialog);
 dialog.innerHTML='<header><h2></h2><button type="button">Закрыть ×</button></header><section></section>';
 const body=dialog.querySelector('section');
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.addEventListener('keydown',e=>e.stopPropagation());
 const title=t=>{dialog.querySelector('h2').textContent=t;body.replaceChildren();if(!dialog.open)dialog.showModal()};
 const seenNoise=[];
 const focus=id=>{
   dialog.close();
   const n=board.querySelector('.map-room[data-room="'+id+'"]');
   n?.scrollIntoView({block:'center',inline:'center'});
   if(n&&!still())n.animate([{outline:'4px solid #ffc965'},{outline:'4px solid transparent'}],{iterations:2,duration:850});
 };
 let awaiting=null,autoFight=localStorage.getItem('auto26')==='yes',lastDuel,quietFight=false;
 const pref=document.createElement('label');
 pref.innerHTML='<input id="auto26" type="checkbox"> Разворачивать столкновения';
 $('#table-controls .tool-sheet').append(pref);
 $('#auto26').checked=autoFight;
 $('#auto26').onchange=e=>{autoFight=e.target.checked;localStorage.setItem('auto26',autoFight?'yes':'no')};
 function open(page){
   const s=getState(),p=me();if(s.status!=='playing'||s.spectator)return;
   dialog.dataset.page=page;
   if(page==='plan')return compose(s,p);
   if(page==='exit'&&!isMonster()){
     title('Пути к спасению');
     for(const id of ['k1','z5','s1']){
       const r=roomById(id),el=document.createElement('article');
       el.className='check26';el.innerHTML='<h3>'+esc(r.code+' · '+r.name)+'</h3>'+exit26(s,p,id,esc);
       body.append(el);button(el,'На карте',()=>focus(id));
     }
   }else if(page==='noise'){
     title('Шум · раунд '+s.round);
     const events=isMonster()?seenNoise:s.teamNoise||[];
     const active=s.noises.map(n=>roomById(n.roomId).code);
     body.innerHTML='<p>Сейчас на карте · '+(active.join(', ')||'нет жетонов')+'</p>'+
       (s.flare&&!isMonster()?'<p>Петарда заменяет шумы раунда одним сигналом у убийцы.</p>':'')+
       '<small>'+(isMonster()?'Только жетоны, показанные вам с момента подключения.':'Последние события команды. Повторный шум в комнате не добавляет жетон.')+'</small>';
     for(const e of events){
       const h=s.players.find(v=>v.id===e.actor);
       button(body,'Р'+e.round+' · '+roomById(e.roomId).code+' · '+(h?h.characterName+' · ':'')+(e.reason||'Сигнал')+(e.repeat?' · повтор':''),()=>focus(e.roomId));
     }
   }
 }
 function compose(s,p){
   if(!canUseFreeAction()||s.paused||s.pendingAttack)return;
   title('План хода · '+p.characterName);
   const options=moves26(s,p,MANOR);
   body.innerHTML='<label>1 · Начать с<select id="first26"></select></label><label>2 · Затем<select id="second26"></select></label><div class="forecast26"></div><small>План виден только вам. Каждый шаг подтверждается отдельно. При поиске сначала решите судьбу находки.</small>';
   const a=$('#first26'),b=$('#second26'),out=body.querySelector('.forecast26');
   const label=v=>(v.free?'Доп.':'Осн.')+' · '+v.name;
   const fill=(el,list)=>list.forEach((v,i)=>el.add(new Option(label(v),i)));
   fill(a,options);
   let second=[];
   const run=button(body,'Выполнить первый шаг',async()=>{
     const first=options[a.value],then=second[b.value];
     if(getState()!==s||!first)return dialog.close();
     run.disabled=true;
     awaiting=then?{step:then,actor:p.id,round:s.round,match:s.matchId}:null;
     dialog.close();
     if(!await doAction(first.type,first.data))dismiss();
   },'run26');
   if(!options.length){out.textContent='Доступных сочетаний нет.';run.disabled=true;return}
   function predict(){
     let h=p,v=s;
     out.replaceChildren();
     for(const step of [options[a.value],second[b.value]].filter(Boolean)){
       [v,h]=after26(v,h,step);
       const line=document.createElement('p');
       line.textContent=label(step)+(step.change.position?'':' · '+roomById(h.position).code)+(step.noise?' · ▲ '+step.noise:'')+(step.data.itemId?' · −1 карта':'')+(step.change.choice?' · выбор карты':'');
       out.append(line);
     }
     out.append('Итог · '+roomById(h.position).name+' · здоровье '+h.hp+'/2 · страх '+h.fear+' · в рюкзаке '+h.inventory.length+'/'+p.maxSlots);
   }
   a.onchange=()=>{
     const first=options[a.value];
     second=first.change.choice?[]:moves26(...after26(s,p,first),MANOR).filter(step=>step.free!==first.free);
     b.replaceChildren(new Option('Без второго шага',''));fill(b,second);
     b.disabled=!second.length;predict();
   };
   b.onchange=predict;a.onchange();
 }
 const next=document.createElement('div');next.id='pending26';bar.after(next);next.hidden=true;
 function dismiss(){awaiting=null;next.hidden=true;next.replaceChildren()}
 function propose(s){
   if(!awaiting)return;
   const {actor,round,match,step}=awaiting;
   if(match!==s.matchId||actor!==s.youId||round!==s.round||!canUseFreeAction()||s.paused||s.pendingAttack)return dismiss();
   const actual=moves26(s,me(),MANOR).find(v=>key26(v)===key26(step));
   if(!actual){dismiss();return toast('Положение изменилось. Второй шаг отменён.')}
   next.replaceChildren();next.hidden=false;
   button(next,'2 · '+actual.name,()=>{dismiss();if(getState()===s)doAction(actual.type,actual.data)},'continue26');
   button(next,'Отменить второй шаг',dismiss);
   next.scrollIntoView({block:'nearest'});
 }
 function showFight(){
   const s=getState(),c=lastDuel,attack=s.pendingAttack;
   if(!attack&&!c)return;
   dialog.dataset.page='duel';title(attack?'Столкновение':'Исход столкновения');
   const hero=s.players.find(h=>h.id===attack?.currentTargetId)||s.players.find(h=>h.name===c?.target||h.characterName===c?.target);
   const killer=s.players.find(h=>h.role==='monster');
   const face=h=>h?'<figure><img alt="" src="/assets/official/'+esc(character(h).portrait)+'.webp"><figcaption>'+esc(h.characterName)+'</figcaption></figure>':'';
   body.innerHTML='<div class="versus26">'+face(hero)+'<strong>⚔<br>'+esc(String(attack?s.killerStrength:c.strength))+'</strong>'+face(killer)+'</div>';
   if(c){
     const result=document.createElement('div');result.className='result26';
     result.innerHTML='<span>'+esc(c.target)+' · '+esc(c.used?.join(' · ')||'Без предмета')+'</span><div>'+c.dice.map((d,i)=>'<b style="--i:'+i+'">'+Number(d)+'</b>').join('')+'</div><strong>'+c.total+' / '+c.strength+' · '+(c.defended?'Атака отражена':'Защита не удалась')+'</strong>';
     body.append(result);
   }
   if(attack){
     const buttons=Array.from(document.querySelectorAll('#actions [data-action]:enabled')).filter(n=>/^(defender:|defense:|resolve-attack)/.test(n.dataset.action));
     if(!buttons.length)body.append('Выбор делает защитник. Закройте сцену для просмотра поля и доступных карт.');
     for(const n of buttons)button(body,n.innerText,()=>{
       if(!n.isConnected||n.disabled)return;
       dialog.close();quietFight=false;n.click();
     });
   }
   button(body,'К полю · пропустить',()=>{quietFight=true;dialog.close()});
 }
 dialog.addEventListener('cancel',()=>{quietFight=true});
 dialog.querySelector('button').addEventListener('click',()=>quietFight=true);
 const cue=document.createElement('div');cue.id='cue26';cue.hidden=true;$('#map-viewport').append(cue);
 const queue=[];let timer;
 function stop(){clearTimeout(timer);timer=null;queue.length=0;cue.hidden=true;board.querySelectorAll('.wave26').forEach(n=>n.remove())}
 function play(){
   if(timer||!queue.length)return;
   if(document.hidden||still())return stop();
   const event=queue.shift();
   if(event.room){
     const n=document.createElement('i'),r=roomById(event.room);
     n.className='wave26'+(event.noise?' sound26':'');n.style.left=r.x*100+'%';n.style.top=r.y*100+'%';
     board.append(n);setTimeout(()=>n.remove(),1040);
   }
   cue.textContent=event.text;cue.hidden=false;
   const duration=queue.length>3?330:$('#scene-speed').value==='fast'?540:1050;
   cue.animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'none',offset:.2},{opacity:1}],{duration});
   timer=setTimeout(()=>{timer=null;cue.hidden=true;play()},duration);
 }
 function record(old,s){
   const fresh=fresh26(old,s);
   if(!old||old.status!=='playing'||old.matchId!==s.matchId||s.paused||old.frame26>=s.frame26)return;
   for(const e of fresh)queue.push({text:e.text,room:e.room});
   for(const n of s.noises.filter(n=>!old.noises.some(v=>v.id===n.id))){
     if(isMonster()){seenNoise.unshift({...n,round:s.round});if(seenNoise.length>32)seenNoise.pop()}
     queue.push({room:n.roomId,text:'▲ Шум · '+roomById(n.roomId).name,noise:true});
   }
   if(queue.length>12)queue.splice(0,queue.length-12);
   play();
 }
 function inventory(){
   const p=me(),s=getState();
   if(!p||!s||isMonster()||s.spectator||s.status!=='playing')return;
   const has=(h,k)=>h.inventory.some(c=>c.kind===k);
   const nearby=s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped&&p.position===h.position);
   for(const n of document.querySelectorAll('#inventory .inventory-object')){
     const el=n.querySelector('[data-pointer-item]'),c=p.inventory.find(v=>v.uid===el?.dataset.pointerItem);
     if(!c)continue;
     const other=({ammo:'revolver',revolver:'ammo'})[c.kind];
     const hints=[];
     if(other&&has(p,other))hints.push('Комплект · защита +4');
     if(c.kind==='toolbox')hints.push((p.position==='s1'?'Ремонт':'В С1')+' · '+(p.character==='johnson'?3:2)+' баз. шестерёнки');
     if(c.kind==='bandage'&&p.character==='marco')for(const h of nearby)if(h.hp===1)hints.push('Лечение · '+h.characterName);
     if(c.kind==='herb'&&p.hp===1)hints.push('Лечение · +1 здоровье');
     for(const b of n.querySelectorAll('[data-give]:enabled')){
       const h=nearby.find(v=>v.id===b.dataset.recipient);
       if(h&&(other&&has(h,other)&&!has(h,c.kind)||c.kind==='toolbox'&&h.character==='johnson'||c.kind==='herb'&&h.hp===1||c.kind==='bandage'&&h.character==='marco')){
         b.classList.add('pair26');b.title='Полезная передача · '+h.characterName;
         hints.push('Подходит · '+h.characterName);
       }
     }
     if(hints.length&&!n.querySelector('.tip26')){
       const label=document.createElement('span');label.className='tip26';label.textContent=hints.join(' / ');el.after(label);
     }
   }
 }
 new MutationObserver(inventory).observe($('#inventory'),{childList:true});
 document.addEventListener('pointermove',e=>{
   const n=e.target.closest('.item-card,.palmCard24,.killer-card');if(!n||still())return;
   const r=n.getBoundingClientRect();n.style.setProperty('--glint',Math.round((e.clientX-r.left)*100/r.width)+'%');
 },{passive:true});
 function clear(){
   stop();dismiss();integrate(false);dock.hidden=true;dialog.close();lastDuel=null;quietFight=false;bar.hidden=true;seenNoise.length=0;
   game.removeAttribute('data-light26');
 }
 function update(old,s){
   if(s.status!=='playing'||old?.matchId!==s.matchId)clear();
   if(s.status!=='playing'||s.spectator||s.editor)return;
   if(dialog.open&&dialog.dataset.page!=='duel')dialog.close();
   game.dataset.light26=s.killerCharacter;
   bar.hidden=false;integrate(true);
   turn.textContent='Р'+s.round+' · '+(me()?.characterName||$('#phase-title').textContent);
   plan.hidden=isMonster()||!canUseFreeAction()||!!s.paused||!!s.pendingAttack;
   gates.hidden=isMonster();noises.textContent='▲ Шум · '+s.noises.length;
   if(s.pendingAttack&&!old?.pendingAttack){quietFight=false;lastDuel=null}
   const impact=fresh26(old,s).some(e=>e.sound==='combat');
   if(impact)lastDuel=s.lastCombat;
   fight.hidden=!s.pendingAttack&&!lastDuel;
   if(dialog.open&&dialog.dataset.page==='duel'||autoFight&&!quietFight&&!still()&&!$('dialog[open]')&&(s.pendingAttack||impact))showFight();
   propose(s);inventory();record(old,s);
 }
 socket.on('disconnect',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 $('#skip-scene').addEventListener('click',stop);
 return {update,clear};
};
