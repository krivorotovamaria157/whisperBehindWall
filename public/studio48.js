'use strict';
function odds48(c){
 let counts=[1];
 for(const die of c.dice){
   const next=Array(counts.length+2).fill(0);
   counts.forEach((v,i)=>{for(let n=0;n<3;n++)next[i+n]+=v});
   counts=next;
 }
 const need=c.strength-c.total+c.dice.reduce((a,b)=>a+b,0);
 return Math.round(100*counts.slice(Math.max(0,need)).reduce((a,b)=>a+b,0)/3**c.dice.length);
}
function medals48(report){
 const heroes=report.actors.filter(a=>a.id!=='killer'),awards=[];
 for(const [field,title] of [['guards','Несокрушимый'],['gears','Инженер'],['keys46','Ключник'],['heals','Спаситель'],['quiet48','Тихая тень']]){
   const best=Math.max(...heroes.map(h=>h[field]||0));
   for(const h of heroes)if(best&&h[field]===best)awards.push([h.name,title,best]);
 }
 const hits=report.events.filter(e=>e.combat&&!e.combat.defended).length;
 const killer=report.actors.find(a=>a.id==='killer');
 if(killer&&hits)awards.push([killer.name,'Ночной кошмар',hits]);
 return awards;
}
if(typeof module!=='undefined')module.exports={odds48,medals48};
else{
 window.report48=(r,esc,seek)=>{
   const details=document.createElement('details');details.id='stats48';
   const fights=r.events.filter(e=>e.combat);
   const usage=new Map();
   for(const e of r.events){
     for(const name of new Set([...(e.combat?.used||[]),e.spent36].filter(Boolean))){
       const v=usage.get(name)||{count:0,fights:0,won:0};
       v.count++;if(e.combat){v.fights++;if(e.combat.defended)v.won++}
       usage.set(name,v);
     }
   }
   const heat=MANOR.rooms.map(room=>{
     const count=r.routes.reduce((sum,m)=>sum+m.route.slice(1).filter(id=>id===room.id).length,0);
     const attacks=fights.filter(e=>e.combat.room===room.id).length;
     return {room,count,attacks};
   });
   const max=Math.max(1,...heat.map(v=>v.count));
   details.innerHTML='<summary>Награды, опасные комнаты и баланс</summary><div class="awards48">'+
    medals48(r).map(([name,label,n])=>'<p><b>'+label+' · '+n+'</b><br>'+esc(name)+'</p>').join('')+
    '</div><h3>Карта перемещений</h3><p>Число входов всех участников. Красный контур отмечает столкновения.</p><div class="heat48">'+
    heat.map(({room,count,attacks})=>'<span style="left:'+room.x*100+'%;top:'+room.y*100+'%;background:rgba(207,133,47,'+(.12+.78*count/max)+')" class="'+(attacks?'hit48':'')+'">'+room.code+' · '+count+(attacks?'<br>⚔ '+attacks:'')+'</span>').join('')+
    '</div><h3>Шанс защиты с выбранными бонусами</h3><div class="jumps48"></div><h3>Применённые предметы</h3>'+
    ([...usage].map(([name,u])=>'<p>'+esc(name)+' × '+u.count+(u.fights?' · успешная защита '+u.won+'/'+u.fights:'')+'</p>').join('')||'Применений не зафиксировано')+
    '<h3>Путь к выходу</h3><div class="miss48"></div><h3>Проверка баланса</h3><p>Боты второго уровня · по 200 партий за каждого убийцу, без вариантов правил. Это результаты ботов, а не прогноз для игроков.</p><div class="bots48"></div>';
   window.review50?.(details,r,esc,seek,usage);
   const jump=(cls,label,i)=>{
     const b=document.createElement('button');b.textContent=label;
     b.onclick=()=>{seek(i+1);document.querySelector('#route-film')?.scrollIntoView({block:'nearest'})};
     details.querySelector(cls).append(b);
   };
   r.events.forEach((e,i)=>{
     if(e.combat)jump('.jumps48','Р'+e.round+' · '+e.combat.target+' · '+odds48(e.combat)+'% · '+(e.combat.defended?'отражено':'пробито'),i);
     if(e.review&&/выход|план здания|ключ|побег/i.test(e.review.text))jump('.miss48','Р'+e.round+' · '+e.review.text,i);
   });
   for(const sel of ['.jumps48','.miss48'])if(!details.querySelector(sel).children.length)details.querySelector(sel).textContent='Нет отмеченных событий';
   details.ontoggle=async()=>{
     const box=details.querySelector('.bots48');if(!details.open||box.children.length)return;
     try{
       const rows=await (await fetch('/balance48.json')).json();
       box.replaceChildren();
       for(const row of rows){
         const p=document.createElement('p');
         p.textContent=({butcher:'Мясник',maniac:'Маньяк',ghost:'Призрак'})[row.hunter]+' · побед выживших '+row.wins+'/'+row.games+' · средняя длина '+(row.rounds/row.games).toFixed(1)+' раунда · план здания не выпадал в '+row.unseen+' партиях';
         box.append(p);
       }
     }catch{box.textContent='Не удалось загрузить результаты симуляции'}
   };
   window.chapters54(details,r,seek);
   return details;
 };
 window.install48=({getState,me,emit,socket,movePath,roomById,esc,isMonster,sound,toast,reachableRooms,pending})=>{
 const $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q));
 const board=$('#manor-map'),game=$('#game');
 const make=(tag,id,parent=document.body)=>{const n=document.createElement(tag);n.id=id;parent.append(n);return n};
 const btn=make('button','tools48',$('#bar39'));btn.textContent='Схема';
 const modal=make('dialog','lab48');
 const tip=make('aside','tip48'),ally=make('aside','ally48'),shade=make('div','shade48'),ending=make('aside','film48');
 const colors=['#ffda82','#92efd7','#deb1ff'],labels={route:'Маршрут',danger:'Опасность',hunter:'Где убийца?',meet:'Место встречи',wall:'Баррикада'};
 let path=[],kind='route',ink,observerTimer,beatTimer,filmTimer,level=Number(localStorage.getItem('pulse48')??45),lastSound=0;
 const motion=()=>!document.body.matches('.economy,.still-manor')&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&$('#scene-speed')?.value!=='off';
 const shared=s=>!!s?.sketch48&&!s.spectator&&!s.crossroads&&!isMonster();
 const watch=()=>localStorage.getItem('watch48')!=='off';
 const here=n=>n?.dataset.room||n?.dataset.place||n?.dataset.moveTo;
 const code=id=>roomById(id)?.code;
 const names=ids=>ids.map(code).join(' → ');
 const short=p=>p.characterName.split(' ')[0];
 function clear(){
   modal.close();ink?.remove();ink=null;path=[];
   for(const n of [tip,ally,shade,ending])n.hidden=true;
   clearTimeout(beatTimer);clearTimeout(observerTimer);clearTimeout(filmTimer);
   game.classList.remove('horror48');delete game.dataset.hunt48;
 }
 clear();
 function inventory(s){
   const team=s.players.filter(guide45.live),has=(h,k)=>h.inventory?.some(c=>c.kind===k);
   return team.map(h=>{
     const notes=[];
     const lacking=has(h,'ammo')&&!has(h,'revolver')?'revolver':has(h,'revolver')&&!has(h,'ammo')?'ammo':null;
     if(has(h,'revolver')&&has(h,'ammo'))notes.push('Заряжен · защита +4');
     if(has(h,'map'))notes.push('План для выхода З5');
     if(lacking)notes.push(lacking==='ammo'?'Нужны патроны':'Нужен револьвер');
     for(const other of team.filter(p=>p!==h)){
       const pair=lacking&&has(other,lacking);
       const medic=h.hp===1&&other.character==='marco'&&has(other,'bandage');
       if(!pair&&!medic)continue;
       const way=movePath(h.position,other.position,15);
       notes.push(short(other)+' · '+(pair?'есть вторая часть комплекта':'может перевязать')+' · '+(way.length===1?'вместе':way.length?names(way):'путь перекрыт')+(pair&&h.inventory.length>=h.maxSlots?' · рюкзак полон':''));
     }
     return '<article>'+photo40(h.character)+'<b>'+esc(short(h))+' · '+code(h.position)+'</b><p>'+esc(h.inventory?.map(c=>c.name).join(' · ')||'Пусто')+'</p><small>'+esc(notes.join(' / '))+'</small></article>';
   }).join('');
 }
 function strokes(s,project){
   const result=[];
   const team=s.players.filter(p=>p.role==='survivor');
   for(const [i,h] of team.entries()){
     for(const mark of s.sketch48[h.id]||[]){
       if(mark.round!==s.round)continue;
       const color=mark.kind==='danger'?'#ff8b79':colors[i%3];
       const pts=mark.path.map(id=>{const r=roomById(id);return project(413*r.x,320*r.y,4)});
       if(pts.some(v=>Math.abs(v[2])>1))continue;
       const [x,y]=pts.at(-1),symbol=({danger:'!',route:'➤',hunter:'?',wall:'▥',meet:'◎'})[mark.kind];
       const p=pts.at(-2),angle=mark.kind==='route'?Math.atan2(y-p[1],x-p[0])*180/Math.PI:0;
       result.push('<g stroke="'+color+'" stroke-width="2"><polyline points="'+pts.map(v=>v.slice(0,2).join(',')).join(' ')+'" fill="none" stroke-dasharray="4 2"/><circle cx="'+x+'" cy="'+y+'" r="7" fill="#121c1b"/><text transform="translate('+x+' '+y+') rotate('+angle+')" y="4" text-anchor="middle" fill="'+color+'" font-size="12" stroke="none">'+symbol+'</text></g>');
     }
   }
   return result.join('');
 }
 function paint(){
   const s=getState();if(!shared(s)||s.status!=='playing'||!Object.keys(s.sketch48).length){ink?.remove();ink=null;return}
   if(!ink){
     ink=document.createElementNS('http://www.w3.org/2000/svg','svg');ink.id='ink48';
     ink.setAttribute('viewBox','0 0 413 320');ink.setAttribute('aria-hidden','true');board.append(ink);
   }
   const html=strokes(s,board.orbit39?.project42||((x,y)=>[x,y,0]));
   if(ink.last!==html){ink.innerHTML=html;ink.last=html}
 }
 board.addEventListener('project42',paint);
 function refresh(){
   const s=getState();paint();
   if(!modal.open||!shared(s))return;
   $('#sketch48').innerHTML=strokes(s,(x,y)=>[x,y,0]);
   $('#marks48').textContent=s.players.flatMap(p=>(s.sketch48[p.id]||[]).filter(m=>m.round===s.round).map(m=>short(p)+' · '+labels[m.kind]+' · '+names(m.path))).join(' / ');
 }
 socket.on('sketch48',d=>{
   const s=getState();if(!shared(s)||s.matchId!==d.matchId)return;
   s.sketch48=d.marks;refresh();
 });
 function draft(){
   $('#draft48').textContent=names(path)||'Выберите комнаты на схеме';
   $('#send48').disabled=path.length<(kind==='route'||kind==='wall'?2:1)||getState().paused;
   for(const b of all('[data-mark48]'))b.setAttribute('aria-pressed',String(path.includes(b.dataset.mark48)));
 }
 btn.onclick=()=>{
   const s=getState();if(s?.status!=='playing')return;
   const team=shared(s);
   path=[];
   modal.innerHTML='<button id="close48">Закрыть ×</button><h2>Тактика · Р'+s.round+'</h2>'+
    (team?'<div class="teams48">'+inventory(s)+'</div><h3>Схема команды</h3><p>Видна только выжившим до конца раунда. Отметки не выполняют действий.</p><select aria-label="Вид отметки" id="kind48">'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select><div id="map48"><svg id="sketch48" viewBox="0 0 413 320"></svg>'+
     MANOR.rooms.map(r=>'<button title="'+esc(r.name)+'" data-mark48="'+r.id+'" style="left:'+r.x*100+'%;top:'+r.y*100+'%">'+r.code+'</button>').join('')+'</div><output id="draft48"></output><button id="send48">Показать команде</button><button id="undo48">Назад</button><button id="erase48">Стереть отметки героя</button><p id="marks48"></p>':'')+
    '<h3>Атмосфера</h3><label>Пульс, дыхание и затемнение <input type="range" min="0" max="100" id="pulse48" value="'+level+'"><output>'+level+'%</output></label>'+
    '<label><input id="watch48" type="checkbox" '+(watch()?'checked':'')+'> Показывать курсоры и выбор игроков</label>';
   modal.showModal();modal.scrollTop=0;
   $('#close48').onclick=()=>modal.close();
   $('#pulse48').oninput=e=>{
     level=+e.target.value;localStorage.setItem('pulse48',level);e.target.nextElementSibling.textContent=level+'%';panic(s);
   };
   $('#watch48').onchange=e=>{localStorage.setItem('watch48',e.target.checked?'on':'off');toggleWatch()};
   if(!team)return;
   window.plan54(modal);
   $('#kind48').value=kind;
   $('#kind48').onchange=e=>{kind=e.target.value;path=[];draft()};
   $('#map48').onclick=e=>{
     const id=e.target.dataset.mark48;if(!id)return;
     if(kind!=='route'&&(kind!=='wall'||path.length===2))path=[];
     if(path.at(-1)!==id&&path.length<15)path.push(id);
     draft();
   };
   let stroke=null;
   const map=$('#map48');
   map.onpointerdown=e=>{
     if(kind!=='route'||!e.target.dataset.mark48)return;
     stroke=[e.target.dataset.mark48];
     map.setPointerCapture(e.pointerId);
   };
   map.onpointermove=e=>{
     if(!stroke)return;
     const id=document.elementFromPoint(e.clientX,e.clientY)?.dataset.mark48;
     if(id&&id!==stroke.at(-1)&&stroke.length<15){stroke.push(id);path=stroke.slice();draft()}
   };
   map.onpointercancel=()=>stroke=null;
   map.onpointerup=()=>{
     if(stroke?.length===1&&path.at(-1)!==stroke[0]&&path.length<15){path.push(stroke[0]);draft()}
     stroke=null;
   };
   $('#undo48').onclick=()=>{path.pop();draft()};
   $('#erase48').onclick=$('#send48').onclick=async e=>{
     const clear=e.target.id==='erase48';
     const r=await emit('sketch48',{hero:me().id,matchId:s.matchId,round:s.round,kind:clear?'clear':kind,path:clear?[]:path});
     if(!modal.open)return;
     if(!r.ok){$('#draft48').textContent=r.error;return}
     path=[];draft();$('#draft48').textContent='Отметки обновлены';
   };
   draft();refresh();
 };

 function toggleWatch(){document.body.classList.toggle('noWatch48',!watch());if(!watch()){ally.hidden=true;window.dispatchEvent(new Event('cursors38'))}}
 toggleWatch();
 socket.on('game-pointer',d=>{
   const s=getState();
   if(!shared(s)||!watch()||!d.actor||s.status!=='playing'||s.paused)return;
   const player=s.lobbyPlayers.find(u=>u.id===d.playerId&&u.pointing);
   const h=s.players.find(h=>h.id===d.actor&&h.controllerId===player?.id);
   if(!player||!h)return;
   const intent=window.intent52(d,s,h);
   const action={move:'переход',repair:'ремонт',search:'поиск',exchange:'обмен','clear-fear':'снять страх','end-turn':'завершить ход','secret-step':'тайный проход'};
   const detail=d.route?.length?names(d.route):intent?intent.text:d.kind==='item'?s.players.flatMap(p=>p.inventory||[]).find(c=>c.uid===d.id)?.name:
     d.kind==='room'?roomById(d.id)?.name:d.kind==='action'&&Object.hasOwn(action,d.id)?action[d.id]:'';
   if(!detail)return;
   const key=h.id+detail+d.click;
   if(ally.hidden||ally.dataset.key!==key){
     ally.innerHTML=photo40(h.character)+'<b>'+esc(short(h))+' · '+(d.click?'нажато':'рассматривает')+'</b><br>'+esc(detail);
     const tile=['move','search','repair','clear-fear','use-special','unbarricade','secret-step'].indexOf(intent?.action);
     if(tile>=0){
       const art=document.createElement('i');art.className='intent52';
       art.style.backgroundPosition=tile%3*50+'% '+Math.floor(tile/3)*50+'%';ally.prepend(art);
     }else if(intent?.item)ally.insertAdjacentHTML('afterbegin',window.art49(intent.item)||'');
     if(d.route?.length>1){
       const note=document.createElement('small');note.className='effect52';note.textContent='Цель · '+roomById(d.route.at(-1)).name;ally.append(note);
     }
     window.intent50?.(ally,d,s,h);ally.dataset.key=key;
   }
   ally.hidden=false;clearTimeout(observerTimer);observerTimer=setTimeout(()=>ally.hidden=true,1700);
 });
 function panic(s){
   clearTimeout(beatTimer);
   const h=me();
   const intensity=level/100*(s.pendingAttack?1:!isMonster()&&h?.hp===1?.71:Math.min(.6,(h?.fear||0)*.21));
   shade.hidden=!intensity||s.paused||!motion();
   shade.style.opacity=intensity;
   if(!intensity||s.paused)return;
   function pulse(){
     if(getState()!==s)return;
     if(!document.hidden)sound.play('panic48',0,0,intensity);
     beatTimer=setTimeout(pulse,s.pendingAttack?1080:2240);
   }
   beatTimer=setTimeout(pulse,440);
 }
 function portrait(s){
   for(const n of all('[data-seat33],[data-team-hero],.hero-tab[data-hero],.identity-top')){
     const id=n.dataset.seat33||n.dataset.teamHero||n.dataset.hero||s.youId;
     const p=s.players.find(h=>h.id===id);if(!p)continue;
     n.classList.toggle('spooked48',p.role==='monster'?!!s.pendingAttack||s.phase==='monster':p.hp===1||p.fear>0||p.id===s.pendingAttack?.currentTargetId);
     n.classList.toggle('alive48',motion()&&!s.paused&&(s.pendingAttack?p.id===s.pendingAttack.currentTargetId:s.phase==='monster'?p.role==='monster':p.id===(s.actingHeroId||s.youId)&&p.role==='survivor'));
   }
 }
 function dress(){
   const s=getState();if(s?.status!=='playing')return;
   const cards=all('#inventory .inventory-object,#killer-hand .killer-card');
   cards.forEach((card,i)=>{
     card.style.setProperty('--tilt48',Math.max(-3,Math.min(3,(i-(cards.length-1)/2)*1.6))+'deg');
     const kind=card.querySelector('[data-object26]')?.dataset.object26;
     const other={revolver:'ammo',ammo:'revolver'}[kind];
     card.classList.toggle('pair48',!!other&&!!me()?.inventory?.some(c=>c.kind===other));
   });
 }
 const cardsObserver=new MutationObserver(dress);
 for(const id of ['#inventory','#killer-hand'])cardsObserver.observe($(id),{childList:true,subtree:true});
 const targets='.map-room.reachable,[data-move-to],[data-place].can39,#actions .action-btn,#killer-hand .killer-card,#inventory .inventory-object';
 function preview(e){
   const el=e.target.closest(targets),s=getState();
   if(!el||s?.status!=='playing'||s.paused||el.contains(e.relatedTarget)||e.pointerType==='touch')return;
   const id=here(el),h=me();if(!h)return;
   if(id){
     if(pending()&&pending().type!=='move'||!reachableRooms().includes(id))return;
     const hunter=isMonster(),route=movePath(h.position,id,3,hunter);
     if(!route.length)return;
     const impact=guide45.impact(s,h,route);
     const hunterAt=s.killerPosition||s.lastKnownKillerPosition;
     const near=!hunter&&hunterAt&&movePath(id,hunterAt,1,true).length;
     tip.innerHTML='<b>'+names(route)+'</b><br>'+[
       'Финиш · '+esc(roomById(id).name),impact.dice!=null&&!hunter?'При встрече с Призраком · '+impact.dice+' куб.':'',(route.length-1)+' перех. · '+(impact.noise?'▲ Будет шум':'Тихий путь'),impact.gates.length?'Снос баррикад · '+impact.gates.length:'',
       esc(window.table58.forecast(s,h,route)),window.route50?.(s,h,id,hunter),
       !hunter&&roomById(id)?.search&&s.searchCardsLeft?'Есть место поиска':'',
       near?(s.killerPosition?'Убийца рядом':'Рядом с последней известной позицией убийцы'):'',
       hunter?'−1 действие':'Расход основного действия'].filter(Boolean).join('<br>');
   }else{
     const title=el.querySelector('strong')?.textContent||el.querySelector('span')?.innerText?.split('\n')[0];
     const text=el.querySelector('.card-description,small')?.textContent;
     if(!text)return;
     const item=h.inventory?.find(c=>c.uid===el.querySelector('[data-pointer-item]')?.dataset.pointerItem);
     const hint=item&&guide45.advice(s,h,item,movePath);
     tip.innerHTML=window.art49(item?.kind||el.dataset.kind,!!el.dataset.card)+'<b>'+esc(title)+'</b><br>'+esc(text)+(hint?'<br>'+esc(hint):'')+(el.draggable?'<br>Перетащите на подсвеченную цель':'');
   }
   const summary=el.dataset.effect52;
   if(id&&roomById(id)){
     const photo=document.createElement('div'),i=MANOR.rooms.findIndex(r=>r.id===id);
     photo.className='room55 tip55';photo.style.backgroundPosition=(i%5*25)+'% '+(Math.floor(i/5)*50)+'%';
     tip.prepend(photo);
   }
   if(summary){
     const n=document.createElement('small');n.className='effect52';n.textContent=summary;tip.append(n);
   }
   tip.hidden=false;
   const b=el.getBoundingClientRect();
   tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,b.left))+'px';
   tip.style.top=Math.max(6,b.top>tip.offsetHeight+12?b.top-tip.offsetHeight-9:Math.min(innerHeight-tip.offsetHeight-6,b.bottom+8))+'px';
 }
 for(const type of ['pointerover','focusin'])game.addEventListener(type,preview);
 for(const type of ['pointerout','focusout','pointerdown','dragstart','click'])game.addEventListener(type,e=>{
   if(type==='pointerout'&&e.target.closest(targets)?.contains(e.relatedTarget))return;
   tip.hidden=true;
 });
 window.addEventListener('scroll',()=>tip.hidden=true,true);
 game.addEventListener('click',e=>{
   const card=e.target.closest('#killer-hand .killer-card:enabled,#inventory [data-item]:enabled,#actions .action-btn:enabled');
   if(!card||!motion())return;
   const b=card.getBoundingClientRect();if(!b.width)return;
   const ghost=document.createElement('span');ghost.className='turn48';ghost.textContent=card.querySelector('strong')?.textContent||card.innerText.split('\n')[0];
   Object.assign(ghost.style,{left:b.x+'px',top:b.y+'px',width:b.width+'px',height:b.height+'px'});
   document.body.append(ghost);setTimeout(()=>ghost.remove(),510);
 },true);
 function finale(s){
   const theme=s.winner==='shared'?'shared':/эвакуаци/i.test(s.endReason)||$('#ending').dataset.finale==='evacuation'?'evac':$('#ending').dataset.finale;
   const cuts={
     shared:['Рассвет','Цена спасения','Выживший и убийца побеждают'],
     evac:['План выполнен','Эвакуация','Уцелевшие покидают особняк'],
     escape:['Холл · К1',s.crossroads?'Три замка открыты':'Пять замков открыты','За порогом рассвет'],
     garden:['Сад · З5','Тайный ход найден','Калитка захлопнулась'],
     rescue:['Передатчик · С1','Сигнал принят','Спасатели у ворот'],
     ghost:['Холод в коридоре','Последний шёпот','Дом снова пуст'],
     butcher:['Цепь натянулась','Рёв пилы оборвался','Наступила тишина'],
     maniac:['Тень в дверях','Маска в полумраке','Свет погас']
   }[theme];
   if(!cuts||!motion()||window.motion50&&!window.motion50())return;
   const ms=({fast:1850,normal:3300,film:5200})[$('#scene-speed').value]||0;
   if(!ms)return;
   ending.style.setProperty('--ms52',ms+'ms');
   ending.dataset.theme=theme;
   ending.innerHTML='<div class="shot48">'+window.closingShot(theme==='evac'?'evacuation':theme)+'</div>'+cuts.map((v,i)=>'<strong style="--delay48:'+i*ms*.000327+'s">'+v+'</strong>').join('');
   window.epilogue50?.(ending,s,theme);ending.hidden=false;window.coda52(ending,theme,ms,s);window.table58.finale(ending,s,theme);filmTimer=setTimeout(()=>ending.hidden=true,ms);
 }
 document.addEventListener('pointerdown',()=>ending.hidden=true,true);
 document.addEventListener('keydown',()=>ending.hidden=true,true);
 function update(a,s){
   if(s.status!=='playing'){
     clear();
     if(s.status==='ended'&&a?.status==='playing'&&a.matchId===s.matchId)finale(s);
     return;
   }
   if(a?.matchId!==s.matchId)clear();
   if(a?.round!==s.round||a?.youId!==s.youId||!shared(s)&&$('#sketch48'))modal.close();
   tip.hidden=ally.hidden=true;
   btn.textContent=shared(s)?'Схема':'Эффекты';
   portrait(s);panic(s);dress();refresh();
   if(modal.open&&shared(s)){
     modal.querySelector('.teams48').innerHTML=inventory(s);
     draft();
   }
   const hunting=(s.phase==='monster'||s.pendingAttack)&&!s.paused;
   game.dataset.hunt48=s.killerCharacter;
   game.classList.toggle('horror48',!!hunting&&motion());
   if(!a||s.matchId!==a.matchId||s.paused||document.hidden)return;
   if(hunting&&((s.pendingAttack&&!a.pendingAttack)||s.phase!==a.phase)){
     sound.play(({butcher:'chains48',ghost:'frost48',maniac:'nerves48'})[s.killerCharacter]);
   }
   if(s.movement?.route.length>1&&performance.now()-lastSound>1300){
     sound.play('hinge48',.21);lastSound=performance.now();
   }
 }
 return {clear,update};
 };
}
