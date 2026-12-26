'use strict';
(function(root){
 const held=['sword','shortSword','axe','revolver','lantern'];
 function held55(p,prefer){
   const bag=p?.inventory||[];
   if(held.includes(prefer)&&bag.some(c=>c.kind===prefer))return prefer;
   return bag.find(c=>held.includes(c.kind))?.kind;
 }
 function status55(p){
   if(p.escaped)return 'Спасён';
   if(!p.hp)return 'Погиб';
   if(p.freeDone)return 'Ход окончен';
   return p.acted?'Доп. действие':'Основное и доп.';
 }
 function forecast55(s,h,key,disabled,noise,card){
   if(!s||!h)return '';
   const hunter=h.role==='monster';
   if(disabled){
     if(s.paused)return 'Партия приостановлена';
     if(s.pendingAttack)return 'Сначала завершите столкновение';
     if(hunter)return s.phase!=='monster'?'Сейчас ходят выжившие':!s.killerActions?'Действия закончились':'Завершите текущий выбор';
     if(s.phase!=='survivors')return 'Дождитесь фазы выживших';
     if(h.freeDone||h.acted)return h.freeDone?'Ход завершён':'Основное действие потрачено';
     if(s.actingHeroId&&s.actingHeroId!==h.id)return 'Сначала завершите ход другого героя';
     if(key==='search'&&!s.searchCardsLeft)return 'Колода поиска пуста';
     if(['search','repair'].includes(key)&&s.killerPosition===h.position)return 'Здесь находится убийца';
     if(key==='repair'&&s.radio?.complete)return 'Передатчик уже работает';
     if(key==='repair'&&s.radio?.repairedThisRound)return 'В этом раунде уже ремонтировали';
     return '';
   }
   if(hunter)return key==='end-turn'?'Оставшиеся действия сгорят':'';
   const free=key==='secret-step'&&h.character==='sofia'&&h.inventory?.some(c=>c.kind==='lantern');
   if(['move','repair','search','clear-fear','use-special','special-item','unbarricade','secret-step'].includes(key)){
     const remain=free?(h.acted?'Затем завершите ход':'Основное сохранится'):h.freeDone?'Ход завершится':'Останется доп. действие';
     return [free?'Дополнительное':'Основное',card?.persistent?'Предмет сохраняется':'',!noise&&key!=='use-special'?'Без шума':'',remain].filter(Boolean).join(' · ');
   }
   if(key==='finish-free')return 'До следующего раунда герой больше не действует';
   return '';
 }
 function direction55(dx,dy,yaw){
   const d=Math.hypot(dx,dy)||1;
   return [(dx*Math.cos(yaw)+dy*Math.sin(yaw))/d,(dy*Math.cos(yaw)-dx*Math.sin(yaw))/d];
 }
 if(typeof module!=='undefined'){module.exports={held55,status55,forecast55,direction55};return}
 Object.assign(root,{held55,forecast55,direction55});
 const $=q=>document.querySelector(q);
 const add=(parent,tag,id,label)=>{
   const node=document.createElement(tag);if(id)node.id=id;
   if(label)node.textContent=label;parent.append(node);return node;
 };
 const room=id=>MANOR.rooms.find(r=>r.id===id);
 const motion=()=>!document.body.matches('.economy,.quiet50,.still-manor')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&$('#scene-speed')?.value!=='off';
 function tile(el,id){
   const n=MANOR.rooms.findIndex(r=>r.id===id);
   if(n<0)return;
   el.classList.add('room55');el.style.backgroundPosition=(n%5*25)+'% '+(Math.floor(n/5)*50)+'%';
 }
 root.install55=({getState,me,isMonster,canAct,reachableRooms})=>{
   const game=$('#game'),board=$('#manor-map'),bar=$('#bar39');
   const overview=add(bar,'button','overview55','Обзор'),folio=add(bar,'button','folio55','Досье');
   const sheet=add(document.body,'dialog','sheet55');
   sheet.setAttribute('aria-label','Персонажи и комнаты');
   const sorting=add($('#drawer53'),'button','order55','Сначала доступные');
   const headphones=add($('#opts54'),'label'),audio=add(headphones,'input','ears55');
   audio.type='checkbox';audio.checked=localStorage.getItem('ears55')==='on';headphones.append(' Наушники · объёмное звучание');
   audio.onchange=()=>{
     localStorage.setItem('ears55',audio.checked?'on':'off');
     const toggle=$('#toggle-space');
     if(audio.checked&&toggle&&!toggle.checked)toggle.click();
   };
   const banner=add(document.body,'aside','phase55');banner.hidden=true;
   banner.setAttribute('role','status');
   board.held55=new Map();
   let order=localStorage.getItem('order55')==='on',chosen,place,timer,restoreOrbit=false;
   const roster=s=>s.players.filter(h=>h.role==='monster'||h.role==='survivor');
   function sort(){
     sorting.textContent=order?'Обычный порядок':'Сначала доступные';
     const actions=[...document.querySelectorAll('#actions>.action-btn')];
     const fan=game.classList.contains('fan33')&&!$('#actions [data-action="cancel-pending"]');
     for(const a of actions){
       a.style.order=fan&&order&&a.disabled?'2':'';
       a.classList.toggle('blocked55',a.disabled&&!!a.dataset.why55);
     }
     if(fan){
       const visible=actions.filter(a=>!a.hidden);
       if(order)visible.sort((a,b)=>Number(a.disabled)-Number(b.disabled));
       visible.forEach((a,i)=>a.style.setProperty('--fan55',String(i-(visible.length-1)/2)));
     }
   }
   sorting.onclick=()=>{
     const cards=[...document.querySelectorAll('#actions>.action-btn')],old=cards.map(n=>n.getBoundingClientRect().left);
     order=!order;localStorage.setItem('order55',order?'on':'off');sort();
     if(motion())cards.forEach((n,i)=>n.animate([{translate:old[i]-n.getBoundingClientRect().left+'px 0'},{translate:'0 0'}],{duration:285,easing:'ease-out'}));
   };
   function photo(p){
     const n=document.createElement('span');
     n.innerHTML=window.photo40(p.character);
     const row=p.escaped?4:p.hp<=1?3:p.fear>0?Math.min(3,p.fear)-1:-1;
     const col=['anna','william','marco','sofia','johnson'].indexOf(p.character);
     if(row>=0&&col>=0)n.firstChild.style.background="url('/assets/portraits51.webp') "+col*25+'% '+row*25+'% / 500% 500%';
     return n.innerHTML;
   }
   function paintSheet(){
     const s=getState();if(!s||s.status!=='playing')return sheet.close();
     const people=roster(s),h=people.find(p=>p.id===chosen)||me()||people[0];
     if(!h)return;
     const hunter=h.role==='monster',loc=hunter?s.killerPosition:h.position;
     const allowed=!isMonster()&&!s.spectator&&(!s.crossroads||h.controllerId===s.controllerId);
     const carry=allowed?h.inventory||[]:[];
     const id=place||loc;
     const scroll=sheet.scrollTop;
     sheet.replaceChildren();
     const header=add(sheet,'header');add(header,'strong','','Досье особняка');
     add(header,'button','close55','К карте ×').onclick=()=>sheet.close();
     const cast=add(sheet,'nav','cast55');
     for(const p of people){
       const b=add(cast,'button');b.innerHTML=photo(p);
       add(b,'b','',p.characterName.split(' ')[0]);
       if(p.role==='survivor'){
         add(b,'small','',isMonster()?'Выживший':status55(p));
         if(p.hp===1&&!p.escaped)add(b,'em','','♥ 1 · Ранение');
       }else add(b,'small','',s.phase==='monster'?'Охота':'Ожидание');
       b.dataset.cast=p.id;b.setAttribute('aria-pressed',String(p===h));
       b.onclick=()=>{chosen=p.id;place=null;paintSheet()};
     }
     const main=add(sheet,'div','profile55'),view=add(main,'div','view55');
     if(id)tile(view,id);
     if(!place){
       const face=add(view,'div','face55');face.innerHTML=photo(h);
       face.classList.add('ready');
       if(motion()&&(hunter||h.hp))face.classList.add('alive55');
     }
     const info=add(main,'div','bio55');
     add(info,'small','',id?room(id).code+' · '+room(id).name:'Местоположение скрыто');
     add(info,'h2','',place?room(id).name:h.characterName);
     if(place){
       const r=room(id);
       add(info,'p','',[r.search?'Здесь можно искать предметы':'Без знака обыска',id===MANOR.radio?'Передатчик':'',id===MANOR.secret?'Тайный выход':''].filter(Boolean).join(' · '));
       root.journey56(info,h,id);
       add(info,'h3','','Соседние локации');
       for(const next of MANOR.neighbors[id]){
         const blocked=s.barricades.includes([id,next].sort().join('|'));
         add(info,'button','',(blocked?'▥ ':'')+room(next).code+' · '+room(next).name).onclick=()=>{place=next;paintSheet()};
       }
       if(MANOR.passageExits[id])add(info,'p','','Тайный ход → '+MANOR.passageExits[id].map(v=>room(v).code).join(', '));
     }else if(hunter){
       add(info,'p','','Уровень '+s.killerLevel+' · Сила '+s.killerStrength);
       add(info,'p','',s.killerLevels?.[s.killerLevel-1]||'');
     }else{
       add(info,'p','','Здоровье '+h.hp+'/2 · Страх '+h.fear+' · '+(h.escaped?'В безопасности':h.hp===0?'Нет в живых':h.fear>=2?'В панике':h.hp===1?'Ранение':'Без ранений'));
       if(allowed){
         add(info,'h3','','Рюкзак · '+carry.length+'/'+h.maxSlots);
         for(const c of carry){
           const row=add(info,'div');row.className='object55';row.innerHTML=window.art49(c.kind);
           add(row,'b','',c.name);
           if(held.includes(c.kind)){
             const active=held55(h,board.held55.get(h.id))===c.kind;
             const b=add(row,'button','',active?'В руке':'Показать в руке');b.disabled=active;
             b.onclick=()=>{board.held55.set(h.id,c.kind);paintSheet()};
           }
         }
         if(carry.some(c=>held.includes(c.kind)))add(info,'small','','Предмет в руке меняет только вид фигурки на вашем экране.');
         const available=[...document.querySelectorAll('#inventory [data-give]:enabled')].filter(n=>n.dataset.recipient===h.id);
         if(available.length)add(info,'h3','','Передать от '+me().characterName);
         for(const n of available){
           const c=me().inventory.find(x=>x.uid===n.dataset.give);
           if(c)add(info,'button','','Передать · '+c.name).onclick=()=>{sheet.close();if(n.isConnected&&!n.disabled)n.click()};
         }
       }
     }
     const strip=add(sheet,'div','rooms55');
     for(const r of MANOR.rooms){
       const b=add(strip,'button');tile(b,r.id);b.dataset.site=r.id;b.title=r.name;
       b.setAttribute('aria-label',r.name);b.setAttribute('aria-pressed',String(id===r.id));add(b,'span','',r.code);
       b.onclick=()=>{place=r.id;paintSheet()};
     }
     sheet.scrollTop=scroll;
   }
   function open(id,site){
     chosen=id;place=site;paintSheet();if(!sheet.open)sheet.showModal();
   }
   folio.onclick=()=>open(me()?.id);
   // Selecting a portrait opens the close-up. The rest of the seat retains its normal action.
   game.addEventListener('click',e=>{
     const seat=e.target.closest('#seats33 [data-seat33] .photo40');
     if(seat&&!e.shiftKey&&e.detail===1){
       e.stopPropagation();open(seat.closest('[data-seat33]').dataset.seat33);
     }
   },true);
   const overlay=add(board,'div','layer55');overlay.hidden=true;overlay.setAttribute('aria-hidden','true');
   function draw(){
     if(!board.overview55)return;
     const s=getState(),hero=me();if(!s||!hero)return;
     overlay.replaceChildren();
     add(overlay,'span','key55','Зелёный · путь   ▥ баррикада   ◆ вещи   ⌕ поиск');
     const moves=canAct()&&['survivors','monster'].includes(s.phase)&&(!isMonster()||s.killerActions>0)?reachableRooms({type:'move'}):[];
     for(const r of MANOR.rooms){
       const row=add(overlay,'div');row.style.left=r.x*100+'%';row.style.top=r.y*100+'%';
       row.className='node55'+(moves.includes(r.id)?' way55':'')+(s.killerPosition===r.id?' threat55':'');
       const people=roster(s).filter(p=>p.role==='monster'?s.killerPosition===r.id:!isMonster()&&p.position===r.id&&p.hp&&!p.escaped);
       add(row,'b','',r.code+' '+[r.search?'⌕':'',r.id===MANOR.radio?'⚙':'',r.id===MANOR.secret?'⚿':'',s.traps?.includes(r.id)?'▲':''].filter(Boolean).join(' '));
       if(people.length)add(row,'small','',people.map(p=>p.characterName.split(' ')[0]).join(' · '));
       if(!isMonster()&&!s.crossroads&&!s.spectator){
         const items=people.flatMap(p=>p.inventory||[]);if(items.length)add(row,'small','','◆ '+items.length);
       }
     }
     for(const edge of s.barricades){
       const gate=MANOR.doorMarks[edge];if(!gate)continue;
       const n=add(overlay,'i','','▥');n.style.left=gate[0]/4.13+'%';n.style.top=gate[1]/3.2+'%';
     }
   }
   function tactical(on){
     if(on){restoreOrbit=!!board.orbit39;if(restoreOrbit)$('#open39').click()}
     board.overview55=on;game.classList.toggle('tactic55',on);overlay.hidden=!on;
     overview.setAttribute('aria-pressed',String(on));overview.textContent=on?'Карта':'Обзор';
     if(on)draw();
     else{
       overlay.replaceChildren();
       if(restoreOrbit&&!board.orbit39&&getState()?.status==='playing')$('#open39').click();
       restoreOrbit=false;
     }
   }
   overview.onclick=()=>tactical(!board.overview55);
   $('#open39').addEventListener('click',()=>{if(board.overview55&&board.orbit39){restoreOrbit=false;tactical(false)}});
   board.addEventListener('dblclick',e=>{
     if(!board.overview55)return;
     const id=e.target.closest('.map-room')?.dataset.room;
     if(id&&!e.target.closest('.reachable'))open(me()?.id,id);
   });
   const phase={survivors:'Ход выживших',monster:'Начало охоты',escape:'Отступление','equipment-target':'Кому достанется экипировка?',equipment:'Выбор экипировки'};
   function clear(){
     if(sheet.open)sheet.close();
     if(board.overview55)tactical(false);
     clearTimeout(timer);banner.hidden=true;board.held55.clear();
   }
   function update(a,s){
     if(s.status!=='playing'){clear();return}
     if(a?.matchId!==s.matchId||a?.controllerId!==s.controllerId)clear();
     if(sheet.open)paintSheet();
     draw();sort();
     const clash=s.pendingAttack&&!a?.pendingAttack;
     if(a?.status==='playing'&&a.matchId===s.matchId&&(clash||s.phase!==a.phase||s.round!==a.round)&&!s.paused&&motion()){
       const name=clash?'Столкновение':phase[s.phase];if(!name)return;
       clearTimeout(timer);banner.hidden=false;banner.textContent='Раунд '+s.round+'   ·   '+name;
       banner.dataset.kind=clash?'clash':s.phase;
       const ms=1550/(window.pace44||1);
       banner.getAnimations().forEach(x=>x.cancel());
       banner.animate([{opacity:0,translate:'0 -8px'},{opacity:1,translate:'0 0',offset:.17},{opacity:1,offset:.77},{opacity:0}],{duration:ms,fill:'both'});
       timer=setTimeout(()=>banner.hidden=true,ms);
     }
   }
   return {update,clear,open};
 };
})(typeof window==='undefined'?{}:window);
