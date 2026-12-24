// Uses the projected view exclusively. A concealed hunter never seeds a route.
function reach27(start,steps,neighbors){
   const distance=new Map();
   if(start&&neighbors[start]){
     distance.set(start,0);
     for(const [id,d] of distance)if(d<steps)
       for(const next of neighbors[id])if(!distance.has(next))distance.set(next,d+1);
   }
   return distance;
}
function chance27(count,bonus,power){
   let sums=[0];
   for(let j=0;j<count;j++)sums=sums.flatMap(n=>[n,n+1,n+2]);
   return Math.round(100*sums.filter(x=>x+bonus>=power).length/sums.length);
}
if(typeof module==='object')module.exports={reach27,chance27};
if(typeof window!=='undefined')window.installCrew=({getState,me,isMonster,canUseFreeAction,canAct,roomById,doAction,esc,socket,toast,cardFace})=>{
 const $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q));
 function el(tag,id,parent){
   const node=document.createElement(tag);node.id=id;parent.append(node);return node;
 }
 const bar=el('details','crew27',$('#game'));
 $('#game .game-layout').before(bar);
 bar.innerHTML='<summary></summary><div id="crewBody27"></div>';
 const body=$('#crewBody27'),summary=bar.querySelector('summary');
 const follow=el('canvas','follow27',$('#map-frame'));follow.width=440;follow.height=341;
 follow.dataset.on=localStorage.getItem('follow27')||'1';
 const roster=s=>s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped);
 const first=h=>esc(h.characterName.split(' ')[0]);
 const active=s=>s.pendingAttack?.currentTargetId||s.pendingAmulet?.targetId||(s.phase==='equipment'?s.equipmentTargetId:s.actingHeroId);
 let threat=false,steps=2;
 function heat(s){
   const start=s?.killerPosition||s?.lastKnownKillerPosition;
   const distance=reach27(threat&&start&&!isMonster()&&s.status==='playing'?start:null,steps,MANOR.neighbors);
   for(const node of all('#map-rooms .map-room')){
     const d=distance.get(node.dataset.room);
     if(d==null)delete node.dataset.heat;
     else node.dataset.heat=d;
   }
 }
 new MutationObserver(()=>{if(threat)heat(getState())}).observe($('#map-rooms'),{childList:true});
 function odds(h,s){
   const v=h.outlook;if(!v)return '';
   const pending=h.id===s.pendingAttack?.currentTargetId;
   const ghost=!pending&&s.killerCharacter==='ghost'&&h.fear<2&&!(h.skill?.startsWith('Самообладание')&&!h.spent);
   const count=Math.max(0,v.diceCount-Number(ghost)),bonus=v.skill+v.shelter+v.trapBonus;
   const choices=[{name:'Без предмета',defense:0},...h.inventory.filter(c=>c.defense&&(c.kind!=='ammo'||h.inventory.some(x=>x.kind==='revolver')))];
   const power=s.killerStrength;
   return '<section><b>'+first(h)+' · '+count+' куб. '+(ghost?'после страха ':'')+'</b><small>'+
     [v.skill&&'Навык +'+v.skill,v.shelter&&'Укрытие +1',v.trapBonus&&'Капкан +2'].filter(Boolean).join(' · ')+'</small>'+
     choices.map(c=>{
       const pct=chance27(count,bonus+c.defense,power);
       return '<div class="pct27" style="--pct:'+pct+'%">'+(c.kind==='ammo'?'Револьвер':esc(c.name))+' <strong>'+pct+'%</strong></div>';
     }).join('')+'</section>';
 }
 function transfer(s){
   const h=me();
   if(!h?.inventory||s.spectator)return '';
   return roster(s).filter(p=>p!==h&&p.id!==h.id&&p.position===h.position).map(p=>{
     const allowed=canUseFreeAction()&&p.inventory.length<p.maxSlots;
     const bag=(hero,give)=>'<section '+(!give&&allowed?'data-bag="'+esc(p.id)+'"':'')+'><b>'+first(hero)+' · свободно '+(hero.maxSlots-hero.inventory.length)+'</b>'+
       hero.inventory.map(c=>{
         const pair=(c.kind==='ammo'&&p.inventory.some(x=>x.kind==='revolver'))||(c.kind==='revolver'&&p.inventory.some(x=>x.kind==='ammo'));
         return '<button class="gift27" '+(give&&allowed?'draggable="true" data-send="'+esc(c.uid)+'" data-to="'+esc(p.id)+'"':'disabled')+'>'+esc(c.name)+(give&&pair?' · комплект ✓':'')+'</button>';
       }).join('')+'</section>';
     return '<details><summary>Передача · '+first(h)+' → '+first(p)+'</summary><small>'+(!canUseFreeAction()?'Нужно дополнительное действие.':!allowed?'Рюкзак заполнен.':'Перетащите предмет вправо или нажмите на него.')+'</small><div class="bags27">'+bag(h,true)+bag(p,false)+'</div></details>';
   }).join('');
 }
 function render(s){
   const team=!isMonster()&&!s.spectator&&!s.crossroads;
   const heroes=roster(s),target=active(s);
   const chip=(label,on,done)=>'<span class="'+(on?'now':done?'done':'')+'">'+label+'</span>';
   const stage=s.pendingAttack||s.awaitingAmulet?'fight':s.phase;
   const order=['plans','skills','survivors','equipment-target','equipment','monster','fight','escape'];
   summary.innerHTML='<b>Р'+s.round+'</b>'+(!team?chip('Команда',stage==='survivors',order.indexOf(stage)>2):
     heroes.map(h=>chip(first(h),stage==='survivors'&&(target||s.youId)===h.id,h.acted&&h.freeDone)).join(''))+
     [['Карты','equipment'],['Убийца','monster'],['Бой','fight'],['Р'+(s.round+1),'escape']].map(([label,key])=>chip(label,stage.startsWith(key),order.indexOf(stage)>order.indexOf(key))).join('')+'<em>Тактика</em>';
   const open=Array.from(body.querySelectorAll('details'),n=>n.open);
   const where=s.killerPosition||s.lastKnownKillerPosition;
   body.innerHTML='<label><input id="camera27" type="checkbox" '+(follow.dataset.on==='1'?'checked':'')+'> Камера за спиной · 3D</label>'+
     s.lobbyPlayers.filter(p=>team||p.id===s.controllerId||p.role==='monster').map(p=>{
       const h=heroes.find(x=>x.controllerId===p.id&&x.choosing);
       const label=!p.connected?'Нет связи':h?'Изучает находку':!p.pointing?'Готов':stage==='equipment'?'Выбирает предмет':stage==='fight'?'Выбирает защиту':'Выбирает действие';
       return '<div>'+esc(p.name)+' · '+label+(team&&p.role==='survivor'&&p.connected&&!p.bot&&p.pointing&&p.id!==s.controllerId?' <button data-remind="'+esc(p.id)+'">Напомнить</button>':'')+'</div>';
     }).join('')+
     (isMonster()||s.spectator?'':(where?'<div><button id="heat27" aria-pressed="'+threat+'">'+(threat?'Скрыть угрозу':'Угроза на карте')+'</button> <select aria-label="Шаги убийцы" id="steps27"><option value="1">1 шаг</option><option value="2">2 шага</option></select><small>'+(s.killerPosition?'От позиции':'От последней отметки')+' · '+roomById(where).code+'. Обычные шаги без карт. За пределами зоны тоже возможна атака.</small></div>':'')+
     '<details><summary>Защита против силы '+s.killerStrength+'</summary><small>Оценка при указанной силе. Навыки убийцы и ранения перед атакой могут изменить исход.</small><div class="forecast27">'+heroes.filter(h=>!s.crossroads||h.id===s.youId).map(h=>odds(h,s)).join('')+'</div></details>'+transfer(s));
   body.querySelectorAll('details').forEach((n,i)=>n.open=!!open[i]);
   if($('#steps27'))$('#steps27').value=steps;
   heat(s);
 }
 socket.on('crew-reminder',()=>toast('Союзник ждёт вашего решения.'));
 body.onchange=e=>{
   if(e.target.id==='camera27'){follow.dataset.on=Number(e.target.checked);localStorage.setItem('follow27',follow.dataset.on)}
   if(e.target.id==='steps27'){steps=Number(e.target.value);heat(getState())}
 };
 function send(n){if(n?.isConnected&&!n.disabled)doAction('exchange',{itemId:n.dataset.send,targetId:n.dataset.to})}
 body.onclick=e=>{
   const n=e.target.closest('button');if(!n)return;
   if(n.id==='heat27'){threat=!threat;render(getState())}
   if(n.dataset.remind)socket.emit('crew-reminder',n.dataset.remind,r=>toast(r?.ok?'Напоминание отправлено':r?.error||'Сейчас нельзя напомнить'));
   if(n.dataset.send)send(n);
 };
 let drag;
 body.ondragstart=e=>{drag=e.target.closest('[data-send]');if(drag){e.dataTransfer.setData('text/plain',drag.textContent);drag.closest('.bags27').classList.add('aim')}};
 body.ondragover=e=>{if(drag&&e.target.closest('[data-bag]')?.dataset.bag===drag.dataset.to)e.preventDefault()};
 body.ondrop=e=>{if(drag&&e.target.closest('[data-bag]')?.dataset.bag===drag.dataset.to){e.preventDefault();send(drag)}};
 body.ondragend=()=>{drag=null;body.querySelector('.aim')?.classList.remove('aim')};

 function why(n){
   const s=getState(),a=n.dataset.action,h=me();
   if(s.paused)return 'Дождитесь возобновления партии.';
   if(s.pendingAttack)return 'Сначала завершите столкновение.';
   if(isMonster()){
     if(a==='ghost-search'||a==='panic-wound')return 'Для сброса нужно карт в руке — '+(a==='ghost-search'?2:3)+'.';
     if(a==='stalk-attack')return 'Нужно активное столкновение.';
     return s.phase!=='monster'?'Дождитесь хода убийцы.':s.killerActions<1?'Действия закончились. Завершите ход.':'Сначала завершите текущий выбор.';
   }
   if(s.pendingSearch)return 'Оставьте или сбросьте находку.';
   if(s.phase!=='survivors')return 'Дождитесь фазы выживших.';
   if(!h?.hp||h.escaped)return 'Выберите живого героя в особняке.';
   if(s.actingHeroId&&s.actingHeroId!==h.id)return 'Дождитесь завершения хода союзника.';
   if(n.dataset.give)return canUseFreeAction()?'У получателя нет свободного места.':'Требуется свободное дополнительное действие.';
   if(n.dataset.item){
     const c=h.inventory.find(x=>x.uid===n.dataset.item);
     if(c?.action==='free'&&h.freeDone)return 'Дополнительное действие уже потрачено.';
     if(c?.kind==='bandage')return 'Нужны Марко, раненый герой в его комнате и основное действие.';
     if(c?.kind==='herb'&&h.hp===2)return 'Лечение доступно после ранения.';
     if(c?.kind==='sedative'&&!h.fear)return 'Нужен хотя бы один жетон страха.';
     if(c?.kind==='camera'&&h.character!=='sofia')return 'Передайте камеру Софии.';
     if(c?.kind==='trap'&&s.traps.includes(h.position))return 'Здесь уже стоит капкан. Выберите другую комнату.';
     if(c?.kind==='barricade')return 'Нужны свободная дверь и действие для установки.';
     if(c?.kind==='axe')return 'Нужны баррикада у вашей комнаты и доступное действие.';
     if(c?.kind==='toolbox')return 'Нужна Гостиная без убийцы и доступный ремонт передатчика.';
   }
   if(!canAct())return 'Основное действие недоступно. Дождитесь следующего хода героя.';
   if(['search','repair'].includes(a)&&s.killerPosition===h.position)return 'В комнате убийца. Дождитесь его ухода.';
   if(a==='search')return !s.searchCardsLeft?'Колода поиска пуста.':'Ищите в Галерее, Кладовой или Оранжерее.';
   if(a==='repair')return s.radio.complete?'Передатчик уже исправен.':s.radio.repairedThisRound?'В этом раунде уже чинили. Повторите в следующем.':'Перейдите в Гостиную (С1).';
   if(a==='clear-fear')return 'Требуется хотя бы один жетон страха.';
   if(a==='unbarricade')return 'У этой комнаты нет закрытого прохода.';
   if(a==='use-special')return 'Найдите предмет с особым действием и выполните его условия.';
   if(a?.startsWith('loot:'))return 'Освободите место в рюкзаке.';
   return n.title||'Проверьте условия применения предмета.';
 }
 const tip=el('aside','reason27',document.body);tip.hidden=true;
 const disabled='#actions button:disabled,#inventory button:disabled';
 function explain(e){
   const n=e.target.closest?.(disabled);
   tip.hidden=!n;if(!n)return;
   const box=n.getBoundingClientRect();
   tip.textContent=why(n);tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,box.left))+'px';
   tip.style.top=(box.top>tip.offsetHeight+12?box.top-tip.offsetHeight-6:box.bottom+6)+'px';
   clearTimeout(tip.timer);tip.timer=setTimeout(()=>tip.hidden=true,4000);
 }
 document.addEventListener('pointerover',explain,true);
 document.addEventListener('pointerdown',explain,true);
 document.addEventListener('scroll',()=>tip.hidden=true,true);
 const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body.matches('.economy,.still-manor')&&$('#scene-speed').value!=='off';
 const duration=()=>({fast:600,film:1750}[$('#scene-speed').value]||1060);
 function fly(html,frames,delay=0){
   const n=document.createElement('div');n.className='shot27';n.setAttribute('aria-hidden','true');
   n.innerHTML=html;document.body.append(n);
   n.animate(frames,{duration:duration(),delay,fill:'both',easing:'ease-in-out'}).onfinish=()=>n.remove();
 }
 function present(old,s){
   if(s.spectator||!motion()||old?.status!=='playing'||s.matchId!==old.matchId||document.hidden)return;
   const events=s.log.filter(e=>!old.log.some(o=>o.id===e.id));
   const battle=events.some(e=>e.sound==='combat')&&s.lastCombat;
   const used=battle?.used?.join(' ')||'';
   const kind=/револьвер/i.test(used)?'revolver':/меч/i.test(used)?'sword':/топор/i.test(used)||events.some(e=>e.sound==='axe')?'axe':events.some(e=>e.sound==='heal'&&/аптечк/i.test(e.text))?'bandage':'';
   if(kind){
     const label={revolver:'Выстрел',sword:'Удар мечом',axe:'Взмах топора',bandage:'Перевязка'}[kind];
     const art=kind==='sword'?'<svg viewBox="0 0 90 90"><path fill="#efd499" d="M12 72L26 58 16 48 20 44 31 54 68 13 83 7 76 23 36 59 46 69 42 73 32 64 18 79Z"/></svg>':'<img alt="" src="/assets/'+(kind==='axe'?'official/item-axe.webp':'items/'+kind+'.jpg')+'">';
     fly('<div class="prop27 '+kind+'">'+art+'</div><b>'+label+'</b>',[
       {opacity:0,transform:'scale(.64)'},{opacity:1,transform:'scale(1.05)',offset:.21},
       {opacity:1,transform:'scale(1)',offset:.76},{opacity:0,transform:'scale(.91)'}]);
   }
   if(isMonster())return;
   const draw=s.pendingSearch&&!old.pendingSearch&&events.some(e=>e.sound==='search');
   const deal=s.phase==='equipment'&&old.phase!=='equipment';
   const cards=draw?[s.pendingSearch]:deal?s.supplyChoices:old.pendingSearch&&!s.pendingSearch&&old.youId===s.youId?[old.pendingSearch]:old.phase==='equipment'&&s.phase!=='equipment'?old.supplyChoices:[];
   const hero=s.players.find(h=>h.id===(deal?s.equipmentTargetId:old.phase==='equipment'?old.equipmentTargetId:old.youId));
   if(!hero||!cards.length)return;
   const center=n=>{const b=n?.getBoundingClientRect();return b?.width&&b.bottom>0&&b.top<innerHeight?[b.left+b.width/2,b.top+b.height/2]:null};
   const spot=center($('[data-piece="'+CSS.escape(hero.id)+'"]'))||[innerWidth*.32,innerHeight*.45];
   const pos=(x,y,r,k)=>'translate('+x+'px,'+y+'px) rotateY('+r+'deg) scale('+k+')';
   const base=[innerWidth*.5,innerHeight*.44],home=draw?spot:[innerWidth*.15,innerHeight*.8];
   if(draw||deal)fly('<div class="'+(draw?'drawer27':'deck27')+'"><i></i></div><b>'+(draw?'Поиск':'Экипировка')+'</b>',[
     {transform:pos(...home,0,.4),opacity:0},{transform:pos(...home,0,1),opacity:1,offset:.22},
     {transform:pos(...home,0,1),opacity:1,offset:.5},{transform:pos(...home,0,.7),opacity:0}]);
   cards.forEach((card,i)=>{
     const keep=hero.inventory?.some(v=>v.uid===card.uid)||card.kind==='key'&&(s.keysFound>old.keysFound||hero.keys>old.players.find(h=>h.id===hero.id)?.keys);
     const mid=[base[0]+(i-(cards.length-1)/2)*119,base[1]];
     const dest=draw||deal?spot:keep?center($('#inventory'))||spot:[innerWidth*.93,innerHeight*.82];
     fly('<div class="face27">'+cardFace(card)+'</div><div class="back27">✦</div><b>'+(draw||deal?first(hero):keep?(card.kind==='key'?'Ключ получен':'В рюкзак'):'Сброс')+'</b>',[
       {opacity:0,transform:pos(...(draw||deal?home:mid),draw||deal?180:0,.5)},
       {opacity:1,transform:pos(...mid,draw||deal?180:0,.92),offset:.26},
       {opacity:1,transform:pos(...mid,0,1),offset:.54},
       {opacity:1,transform:pos(...mid,0,1),offset:.72},
       {opacity:0,transform:pos(...dest,0,.16)}],(draw||deal?duration()*.28:0)+i*90);
   });
 }

 const film=el('dialog','film27',document.body);
 const play=el('button','play27',$('#ending .more-tools'));play.textContent='Фильм партии';
 let reel=[],index=0,timer;
 function compile(s){
   const events=s.report?.events||[];
   const selected=new Set();
   for(const test of [e=>e.move,e=>e.combat,e=>e.found||e.cue==='key',e=>e.cue==='heal'||/спас|отступ|сбеж/i.test(e.text),e=>e.cue==='repair']){
     const list=events.filter(test);
     if(list.length){selected.add(list[0]);selected.add(list.at(-1))}
   }
   const cuts=events.filter(e=>selected.has(e)&&e.text!==s.endReason);
   cuts.push({text:s.endReason,round:s.round,final:true});
   return cuts;
 }
 function show(i){
   clearTimeout(timer);
   const s=getState(),e=reel[i];if(!e||!s?.report)return;
   index=i;
   const route=e.move?s.report.routes[e.step-1]:null;
   const points=(route?.route||[]).map(id=>roomById(id));
   const frame=film.querySelector('article');
   frame.innerHTML='<small>Раунд '+e.round+' · '+(i+1)+' / '+reel.length+'</small><div class="frame27"><i></i></div><b>'+
     (e.final?'Финал':e.combat?(e.combat.defended?'Атака отражена':'Ранение')+' · '+e.combat.total+' / '+e.combat.strength:points.length?points.map(p=>p.code).join(' → '):'Особняк')+
     '</b><p>'+esc(e.text||'')+'</p>';
   const view=frame.querySelector('div'),dot=view.querySelector('i');
   const ms=duration()*2.55;
   if(points.length){
     const path=points.map(p=>({left:p.x*100+'%',top:p.y*100+'%'}));
     Object.assign(dot.style,path.at(-1));if(motion())dot.animate(path,{duration:ms*.81,fill:'both'});
   }else{
     dot.hidden=true;
     if(motion())view.animate([{transform:'scale(1)'},{transform:'scale(1.09)'}],{duration:ms,fill:'both'});
   }
   film.querySelector('[data-prev]').disabled=!i;
   film.querySelector('[data-next]').textContent=i===reel.length-1?'Сначала':'Дальше';
   if(motion()&&i<reel.length-1&&!film.paused)timer=setTimeout(()=>show(i+1),ms);
 }
 play.onclick=()=>{
   film.innerHTML='<article></article><footer><button data-prev>Назад</button><button data-pause>Пауза</button><button data-next>Дальше</button><button data-close>Закрыть</button></footer>';
   film.paused=false;film.querySelector('[data-pause]').hidden=!motion();
   film.showModal();show(0);
 };
 film.onclick=e=>{
   const d=e.target.dataset;
   if('close'in d)film.close();
   if('next'in d)show((index+1)%reel.length);
   if('prev'in d)show(index-1);
   if('pause'in d){
     film.paused=!film.paused;e.target.textContent=film.paused?'Продолжить':'Пауза';
     if(film.paused){clearTimeout(timer);film.getAnimations({subtree:true}).forEach(a=>a.pause())}
     else show(index);
   }
 };
 film.onclose=()=>clearTimeout(timer);
 function clear(){
   if(film.open)film.close();clearTimeout(timer);reel=[];threat=false;
   bar.hidden=tip.hidden=play.hidden=true;bar.open=false;body.replaceChildren();
   follow.classList.remove('on');all('.shot27').forEach(n=>n.remove());heat(null);
 }
 function update(old,s){
   tip.hidden=true;
   if(s.status==='ended'){
     clear();if(s.report){reel=compile(s);play.hidden=false}
     return;
   }
   if(s.status!=='playing')return clear();
   bar.hidden=false;play.hidden=true;render(s);present(old,s);
 }
 return {update,clear};
};
