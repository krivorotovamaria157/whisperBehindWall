'use strict';
function loss29(s,p,type,d){
 if(!p?.inventory)return '';
 const bag=p.inventory,spent=bag.find(c=>c.uid===(d.defenseItemId||d.itemId));
 const dropped=bag[d.drop],incoming=type==='choose-supply'?s.supplyChoices?.[d.choice]:type==='resolve-search'&&d.keep?s.pendingSearch:null;
 if(incoming?.kind!=='map'&&(dropped?.kind==='map'||type==='choose-supply'&&s.supplyChoices.some(c=>c.kind==='map')||
   type==='resolve-search'&&!d.keep&&s.pendingSearch?.kind==='map'))return 'План здания уйдёт в сброс. Он нужен для выхода через З5.';
 if(type==='resolve-search'&&!d.keep&&s.pendingSearch?.kind==='key')return 'Ключ не занимает места. Вы его пропустите.';
 const lost=dropped||(['use-item','resolve-attack'].includes(type)&&!spent?.persistent?spent:null);
 const weapon=c=>['axe','sword','shortSword','revolver'].includes(c?.kind);
 if(weapon(lost)&&!weapon(incoming)&&!bag.some(c=>c!==lost&&weapon(c)))return 'Вы потеряете последнее оружие — '+lost.name+'.';
 if(lost?.kind==='ammo'&&bag.some(c=>c.kind==='revolver')&&!bag.some(c=>c!==lost&&c.kind==='ammo')&&incoming?.kind!=='ammo')return 'Это последние патроны для револьвера.';
 return '';
}
function paths29(s,drafts,board){
 const warnings=[];
 let repairs=0;
 for(const [id,d] of drafts){
   const h=s.players.find(h=>h.character===id);
   if(!h)continue;
   if(d.task==='repair')repairs++;
   if(d.path.length&&d.path[0]!==h.position)warnings.push(h.characterName+' начинает в другой комнате.');
   if(d.path.some((r,i)=>i&&s.barricades.includes([r,d.path[i-1]].sort().join('|'))))warnings.push('Маршрут пересекает баррикаду.');
   if(d.task==='search'&&d.path.length&&!board.rooms.find(r=>r.id===d.path.at(-1))?.search)warnings.push('В конце пути нет поиска.');
   if(d.task==='repair'&&d.path.at(-1)!=='s1')warnings.push('Передатчик находится в С1.');
 }
 if(repairs>1||repairs&&s.radio.repairedThisRound)warnings.push('За раунд доступен только один ремонт.');
 return [...new Set(warnings)];
}
function acoustics29(s,from,to,board){
 if(!from||!to)return 0;
 const costs={[from]:0},q=[from];
 for(const r of q)for(const n of board.neighbors[r]||[]){
   const cost=costs[r]+1+(s.barricades.includes([r,n].sort().join('|'))?1.4:0);
   if(cost<(costs[n]??Infinity)){costs[n]=cost;q.push(n)}
 }
 return .63**(costs[to]??Infinity);
}
if(typeof module==='object')module.exports={loss29,paths29,acoustics29};
if(typeof window!=='undefined')window.installStudy=({getState,me,isMonster,roomById,character,esc,socket,toast,doAction,canAct,pending})=>{
 const $=q=>document.querySelector(q),game=$('#game'),board=$('#manor-map'),sound=window.WhisperSound;
 const node=(parent,tag,id)=>{const n=document.createElement(tag);n.id=id;parent.append(n);return n};
 const bar=node(game,'nav','tools29'),panel=node(document.body,'dialog','study29'),layout=$('.game-layout');
 layout.before(bar);
 const roster=node(layout,'aside','people29'),end=node($('#ending .more-tools'),'button','outcome29');
 end.textContent='Разбор маршрутов';
 bar.innerHTML='<button id="mode29">Стол</button><button id="last29">Что произошло?</button><button id="why29">Спросить о правилах</button>';
 const mode=$('#mode29'),hand=$('#hand24'),history=$('#history');
 const anchor=document.createComment('history');history.before(anchor);
 const palm=$('#palm24'),home=document.createComment('hand');palm.before(home);
 const reduced=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion: reduce)').matches||$('#scene-speed').value==='off';
 let table=localStorage.getItem('table29')==='1',revision='',timer,current=[],previous=[],owner='',round=0;
 const consent=new Map();
 const pref=$('#guard29');pref.checked=localStorage.getItem('guard29')!=='0';pref.onchange=()=>localStorage.setItem('guard29',Number(pref.checked));
 function arrange(){
   const on=table&&getState()?.status==='playing'&&innerWidth>=1120&&!game.matches('.wide23,.map-only');
   game.classList.toggle('table29',on);mode.setAttribute('aria-pressed',String(on));
   mode.hidden=innerWidth<1120;roster.hidden=!on;
   if(on&&palm.parentNode!==layout)layout.append(palm);
   if(!on&&palm.parentNode===layout)home.after(palm);
   if(on&&history.parentNode!==layout)layout.append(history);
   if(!on&&history.parentNode===layout)anchor.after(history);
 }
 mode.onclick=()=>{table=!table;localStorage.setItem('table29',Number(table));arrange();if(table&&$('#palm24').hidden)hand.click();else if(!table&&!$('#palm24').hidden)hand.click()};
 window.addEventListener('resize',arrange);
 new MutationObserver(arrange).observe(game,{attributes:true,attributeFilter:['class']});
 function people(s){
   roster.innerHTML='<h3>Участники</h3>'+s.players.map(h=>'<button data-seat="'+esc(h.id)+'"><img alt="" src="/assets/official/'+esc(character(h)?.portrait||'survivor')+'.webp"><b>'+esc(h.characterName)+'</b><small>'+esc(h.role==='monster'?'Сила '+s.killerStrength:h.escaped?'Вышел':h.hp?'♥'.repeat(h.hp)+' · страх '+h.fear:'Погиб')+'</small></button>').join('');
 }
 roster.onclick=e=>{
   const id=e.target.closest('button')?.dataset.seat;if(!id)return;
   const h=getState().players.find(p=>p.id===id);
   const pick=$('#identity-card [data-hero="'+CSS.escape(id)+'"]:enabled');
   if(id!==me()?.id&&pick)return pick.click();
   if(id===me()?.id)return $('#act-here').click();
   toast(h.characterName+' · '+(h.position?roomById(h.position).name:'местоположение скрыто'));
 };
 function show(title,html){
   clearTimeout(timer);
   panel.innerHTML='<button id="dismiss29">Закрыть</button><h2>'+esc(title)+'</h2>'+html;
   $('#dismiss29').onclick=()=>panel.close();if(!panel.open)panel.showModal();
 }
 panel.onclose=()=>clearTimeout(timer);
 function help(){
   const s=getState(),h=me(),r=h?.position&&roomById(h.position);
   const hero=s.players.find(x=>x.id===s.pendingAttack?.currentTargetId)||h;
   const v=hero?.outlook,edges=s.barricades.filter(k=>k.split('|').includes(h?.position));
   const cards=[];
   const add=(q,a,page)=>cards.push({q,a,page});
   if(!isMonster()&&r){
     add('Почему не могу обыскать комнату?',r.name+' · '+(!r.search?'Здесь нет поиска. Перейдите в К2, С4 или З4.':!s.searchCardsLeft?'Колода поиска пуста.':s.killerPosition===r.id?'В комнате убийца.':s.pendingSearch?'Сначала разберите находку.':!canAct()||s.phase!=='survivors'?'Дождитесь следующего основного действия.':'Поиск доступен. Покидать комнату между раундами не требуется.'),16);
     add('Как снять баррикаду топором?',!edges.length?'Сейчас рядом нет перекрытого прохода.':!h.inventory.some(c=>c.kind==='axe')?'Топора в рюкзаке нет. Доски можно снять основным действием.':h.freeDone?'Дополнительное действие уже потрачено.':'Выберите топор в рюкзаке. При одном закрытом проходе цель выбирается автоматически.',14);
     if(v){
       const fear=s.killerCharacter==='ghost'&&!s.pendingAttack&&hero.fear<2&&!(hero.skill?.startsWith('Самообладание')&&!hero.spent);
       const n=Math.max(0,v.diceCount-Number(fear)),base=v.skill+v.shelter+v.trapBonus;
       let sums=[0];for(let j=0;j<n;j++)sums=sums.flatMap(x=>[x,x+1,x+2]);
       const wins=sums.filter(x=>x+base>=s.killerStrength).length;
       add('Как считается шанс защиты?',hero.characterName+' · без оружия при силе '+s.killerStrength+'. Кубиков '+n+(fear?' с учётом страха от Призрака':'')+', бонусы +'+base+'. Из '+sums.length+' равновероятных бросков подходят '+wins+' ('+Math.round(100*wins/sums.length)+'%). Равенство в пользу защиты. Перед атакой сила может измениться.',18);
     }
     const team=s.crossroads?[h]:s.players.filter(p=>p.role==='survivor'&&p.hp&&!p.escaped);
     add('Как сбежать через З5?', 'Ключи '+s.keysFound+'/'+s.keysRequired+'. План здания '+(team.some(p=>p.inventory.some(c=>c.kind==='map'))?'есть':'ещё нужен')+'. В начале раунда в Саду '+(s.crossroads?'должен находиться ваш герой с личными ключами и планом.':'должна стоять вся команда. Достаточно одного плана.')+' Сейчас там '+team.filter(p=>p.position==='z5').length+' из '+team.length+'.',s.crossroads?28:19);
   }
   add('Как работает поиск убийцы?', 'Поиск проверяет текущую комнату. Обнаружение выживших приводит к столкновению. Карты могут давать дополнительные действия.',22);
   add('Что даёт передатчик?', 'После завершения ремонта начинается ожидание помощи. '+(s.radio.complete?'Осталось раундов — '+s.radio.countdown+'.':'В раунде доступен один ремонт.'),15);
   show('Правила в этой ситуации','<input id="ask29" placeholder="Поиск, топор, З5, защита…" aria-label="Найти ответ"><div id="answers29"></div>');
   const draw=()=>{
     const q=$('#ask29').value.toLowerCase();
     const found=cards.filter(c=>!q||q.split(/\s+/).some(w=>w.length>=2&&(c.q+' '+c.a).toLowerCase().includes(w.slice(0,4))));
     $('#answers29').innerHTML=found.map(c=>'<article><b>'+esc(c.q)+'</b><p>'+esc(c.a)+'</p><a target="_blank" rel="noopener" href="https://hobbygames.ru/download/rules/shyopot-za-stenoi-rules.pdf#page='+c.page+'">Правила · стр. '+c.page+'</a></article>').join('')||'Подходящего ответа нет. Попробуйте другое слово.';
   };
   $('#ask29').oninput=draw;draw();
 }
 $('#why29').onclick=help;
 function vote(){
   const n=$('#agree29');if(!n||!getState())return;
   n.textContent='Согласовать план · '+consent.size;
   n.disabled=!revision||consent.has(getState()?.controllerId);
   $('#votes29').textContent=[...consent.values()].join(' · ');
 }
 window.drawPlans29=(s,drafts,layer)=>{
   const notes=$('#notes28');if(!notes)return;
   if(!$('#agree29')){
     notes.insertAdjacentHTML('afterend','<p id="conflict29"></p><button id="agree29"></button><small id="votes29"></small>');
     $('#agree29').onclick=()=>socket.emit('approve29',revision,r=>{if(!r?.ok)toast(r?.error||'Обновите план')});
   }
   $('#conflict29').textContent=paths29(s,drafts,MANOR).join(' ');
   const seen={};
   for(const [id,d] of drafts){
     const at=d.path.at(-1);if(!at)continue;
     const r=roomById(at),h=s.players.find(p=>p.character===id);if(!h)continue;
     const img=document.createElement('img');img.alt='План · '+h.characterName;img.className='shadow29';
     img.src='/assets/official/'+character(h).portrait+'.webp';
     img.style.left=r.x*100+(seen[at]||0)*3+'%';img.style.top=r.y*100+'%';layer.append(img);
     seen[at]=(seen[at]||0)+1;
   }
   vote();
 };
 socket.on('sketch28',d=>{if(getState()?.round!==d.round)return;revision=d.revision;consent.clear();vote()});
 socket.on('approve29',d=>{if(d.revision===revision){consent.set(d.id,d.name);vote()}});

 const code=id=>roomById(id).code;
 const last=$('#last29');
 function remember(old,s,events){
   const route=s.movement?.route?.slice()||[];
   if(!events.length&&!route.length)return;
   const player=s.movement?.piece||events.find(e=>e.actorId)?.actorId||old.actingHeroId||(old.phase==='monster'?'killer':old.phase);
   const id=old.round+'/'+player;
   if(id!==owner){if(current.length)previous=current;current=[];owner=id}
   current.push({route,round:old.round,text:events.map(e=>e.text).join(' · ')||'Перемещение',noise:s.noises.filter(n=>!old.noises.some(v=>v.roomId===n.roomId)).map(n=>n.roomId).filter(Boolean)});
   current=current.slice(-20);last.disabled=false;
 }
 last.onclick=()=>{
   const list=current.slice(),prev=previous.slice();
   show('Что произошло?', '<button id="older29" '+(prev.length?'':'disabled')+'>Предыдущий ход</button> <button id="now29">Последние действия</button><div class="board29"><i hidden></i></div><article id="line29"></article><button id="back29">Назад</button> <button id="next29">Дальше</button>');
   let seq=list;
   function play(i){
     clearTimeout(timer);
     const f=seq[i];if(!f)return;
     const dot=$('.board29 i');dot.getAnimations().forEach(a=>a.cancel());dot.hidden=!f.route.length;
     const path=f.route.map(id=>({left:roomById(id).x*100+'%',top:roomById(id).y*100+'%'}));
     if(path.length){Object.assign(dot.style,path.at(-1));if(!reduced())dot.animate(path,{duration:1750,fill:'both'})}
     $('#line29').textContent='Р'+f.round+' · '+(i+1)+' / '+seq.length+' · '+f.route.map(code).join(' → ')+' '+f.text+(f.noise.length?' · Шум '+f.noise.map(code).join(', '):'');
     $('#back29').disabled=!i;$('#back29').onclick=()=>play(i-1);$('#next29').onclick=()=>play((i+1)%seq.length);
     $('#next29').textContent=i===seq.length-1?'Сначала':'Дальше';
     if(!reduced()&&i<seq.length-1)timer=setTimeout(()=>play(i+1),3300);
   }
   $('#older29').onclick=()=>{seq=prev;play(0)};$('#now29').onclick=()=>{seq=list;play(0)};play(0);
 };
 end.onclick=()=>{
   const s=getState();if(!s.report||s.status!=='ended')return;
   const {events,routes,actors}=s.report,notes=[],positions=Object.fromEntries(actors.map(a=>[a.id,a.start]));
   let previousFrame,ready=false;
   for(const e of events){
     const m=e.move&&routes[e.step-1];
     if(m)positions[m.id]=m.route.at(-1);
     if(e.review)notes.push([e.round,e.review.text]);
     if(e.discarded?.includes('План здания'))notes.push([e.round,e.text+' · План здания ушёл в сброс. С ним открывался вариант через З5.']);
     if(e.snapshot){
       if(!ready&&e.snapshot.readyExit?.length){notes.push([e.round,'Условия выхода собраны. До начала раунда нужно удержать позиции.']);ready=true}
       if(e.snapshot.progress>=(previousFrame?.progress||0)+1&&e.snapshot.progress>=5)notes.push([e.round,'Передатчик заработал. Началось ожидание спасателей.']);
       previousFrame=e.snapshot;
     }
     if(!e.combat)continue;
     const prior=routes.slice(0,e.step).reverse().find(v=>v.id!=='killer'&&v.route.at(-1)===e.combat.room&&v.round===e.round);
     if(!prior||prior.route.length<2)continue;
     const h=actors.find(a=>a.id===prior.id),from=prior.route.at(-2);
     if(h&&prior.route.length>2&&from!==e.combat.room&&positions[h.id]===e.combat.room)
       notes.push([e.round,h.name+' · '+prior.route.map(code).join(' → ')+'. Остановившись в '+code(from)+', герой оказался бы вне комнаты этой атаки. Убийца мог выбрать другой ход.']);
   }
   show('Разбор маршрутов', '<p>По событиям завершённой партии. Возможные решения не гарантируют победу.</p>'+
     (notes.length?notes.map(([r,t])=>'<article><b>Раунд '+r+'</b><p>'+esc(t)+'</p></article>').join(''):'Пока нет подтверждённых альтернатив.')+
     '<article><b>Итог</b><p>'+esc(s.endReason)+'</p></article>');
 };
 function pulse(id,kind,label){
   if(!id||reduced())return;
   const r=roomById(id),n=document.createElement('div');n.className='prop29 '+kind;
   n.style.left=r.x*100+'%';n.style.top=r.y*100+'%';
   n.innerHTML='<i></i><i></i><i></i><b>'+esc(label)+'</b>';board.append(n);
   const drawing={
     blade:'<g class="swing29"><path d="M25 57L57 5 61 19 32 59Z" fill="#ddd"/><path d="M17 44L43 62" stroke="#be8c43" stroke-width="5"/></g>',
     axe:'<g class="swing29"><path d="M30 64L54 11" stroke="#ad7142" stroke-width="6"/><path d="M43 12L64 20 70 8Q55 0 43 12Z" fill="#dbd0b2"/></g>',
     trap:'<path d="M10 55H70" stroke="#999" stroke-width="7"/><g class="jaw29"><path fill="#eee" d="M11 55L11 13 23 23 15 23 23 34 15 34 23 47 15 47 15 55Z"/></g><g transform="translate(80 0) scale(-1 1)"><g class="jaw29"><path fill="#eee" d="M11 55L11 13 23 23 15 23 23 34 15 34 23 47 15 47 15 55Z"/></g></g>',
     shot:'<g class="kick29" fill="#c6bdab"><path d="M8 16H63V22H34L29 32H18L10 48H1L8 30Z"/><circle cx="21" cy="21" r="9" fill="#786958"/><path d="M66 20L78 11 75 20 80 30Z" fill="#ffda79"/></g>',
     bandage:'<rect x="14" y="12" width="48" height="43" rx="8" fill="#f3dfb2"/><path d="M38 18V49M22 33H54" stroke="#aa2519" stroke-width="8"/><path class="thread29" d="M12 47L59 42 13 36 61 29 14 25" stroke="#fff" stroke-width="6" fill="none"/>',
     repair:'<rect x="9" y="4" width="56" height="53" rx="6" fill="#203332" stroke="#bd915e"/><path class="thread29" d="M13 18Q38 50 58 20M14 43Q38 10 57 43" fill="none" stroke="#ed7f46" stroke-width="5"/>',
     camera:'<g class="kick29"><rect x="11" y="16" width="55" height="33" rx="4" fill="#222" stroke="#e1c582"/><circle cx="38" cy="33" r="12" fill="#628283" stroke="#efdbb4" stroke-width="3"/><rect x="48" y="10" width="12" height="8" fill="white"/></g>'
   };
   const art=drawing[kind==='toolbox'?'repair':kind];
   if(art)n.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 80 70">'+art+'</svg>');
   setTimeout(()=>n.remove(),1650);
 }
 function act(old,s,events){
   for(const e of events){
     const id=e.room||s.players.find(h=>h.id===e.actorId)?.position;
     const item=e.prop29||e.sound;
     const caption={axe:'Щепки',trap:'Капкан',repair:'Ремонт',toolbox:'Инструменты',camera:'Фотография',bandage:'Перевязка',herb:'Лечение',adrenaline:'Рывок',whiskey:'Звон стекла',flare:'Вспышка',barricade:'Доски',sedative:'Спокойствие','secret-step':'Тайный ход'}[item];
     if(caption)pulse(id,item,caption);
     if(e.sound==='combat'&&s.lastCombat){
       const at=s.players.find(h=>h.id===old.pendingAttack?.currentTargetId)?.position||s.killerPosition;
       const name=s.lastCombat.used.join(' ');
       if(/револьвер/i.test(name))pulse(at,'shot','Выстрел');
       if(/меч|топор/i.test(name))pulse(at,/меч/i.test(name)?'blade':'axe','Защита');
       if(/удобрени/i.test(name))pulse(at,'powder','Облако порошка');
     }
   }
   if(old.pendingAmulet&&!s.pendingAmulet){
     const survivor=s.players.find(h=>h.id===old.pendingAmulet.targetId);
     if(survivor?.hp&&!survivor.inventory.some(c=>c.kind==='amulet'))pulse(survivor.position,'amulet','Амулет');
   }
   for(const h of s.players.filter(h=>h.role==='survivor'&&!h.hp&&!h.escaped&&old.players.find(p=>p.id===h.id)?.hp)){
     pulse(h.position,'fall',h.characterName);
     if(!isMonster())for(const ally of s.players.filter(p=>p.role==='survivor'&&p.hp&&!p.escaped)){
       const piece=board.querySelector('[data-piece="'+CSS.escape(ally.id)+'"]');
       if(piece&&!reduced())piece.animate([{filter:'grayscale(0)'},{filter:'grayscale(1) brightness(.53)'},{filter:'none'}],{duration:1700});
     }
   }
 }
 const finale=node($('#ending .ending-content'),'div','lastScene29');
 $('#ending-title').after(finale);
 function finish(s){
   const variant=s.winner==='monster'?s.killerCharacter:s.winner==='shared'?'shared':/Саду|потайному/.test(s.endReason)?'garden':/спасения|спасател/i.test(s.endReason)?'rescue':/Холле/.test(s.endReason)?'gate':'team';
   const label={maniac:'Последняя засада',ghost:'Вечный туман',butcher:'Последний рёв',garden:'Тропа через сад',gate:'Двери распахнулись',rescue:'Огни спасателей',team:'Команда спасена',shared:'Вместе до конца'};
   finale.className=variant+(reduced()?' quiet':'');
   const h=s.players.find(p=>p.role==='monster');
   finale.innerHTML='<i></i><i></i><i></i>'+(s.winner==='monster'&&h?'<img alt="" src="/assets/official/'+esc(character(h).portrait)+'.webp">':'')+'<b>'+esc(label[variant]||'Финал')+'</b>';
 }
 function clear(){
   if(panel.open)panel.close();clearTimeout(timer);bar.hidden=end.hidden=true;
   current=[];previous=[];owner='';revision='';consent.clear();last.disabled=true;
   board.querySelectorAll('.prop29,.loot29').forEach(n=>n.remove());arrange();
 }
 function update(old,s){
   if(!old||old.matchId!==s.matchId||s.status==='lobby')clear();
   if(s.round!==round){round=s.round;consent.clear();revision='';vote()}
   bar.hidden=s.status!=='playing'||s.spectator;end.hidden=s.status!=='ended'||!s.report;
   if(old?.status==='playing'&&old.matchId===s.matchId&&!old.editor&&!s.editor){
     const events=s.log.filter(e=>!old.log.some(v=>v.id===e.id)).reverse();
     remember(old,s,events);act(old,s,events);
   }
   if(s.status==='ended'){if(panel.open)panel.close();finish(s)}
   if(s.status==='playing'){
     people(s);if(panel.open&&$('#ask29'))help();
     board.querySelectorAll('.loot29').forEach(n=>n.remove());
     if(s.crossroads&&!isMonster())for(const h of s.players.filter(h=>h.role==='survivor'&&!h.hp&&!h.escaped&&(h.inventory?.length||h.keys)&&h.position)){
       const r=roomById(h.position),n=node(board,'span','loot29-'+h.character);
       n.className='loot29';n.style.left=r.x*100+'%';n.style.top=r.y*100+'%';n.textContent='▣ '+h.inventory.length+(h.keys?' · ключи '+h.keys:'');
     }
   }
   arrange();
 }
 return {clear,update};
};
