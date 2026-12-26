'use strict';
(function(){
const protect43=(cards=[])=>cards.filter(c=>['axe','sword','shortSword','fertilizer'].includes(c.kind)||c.kind==='ammo'&&cards.some(i=>i.kind==='revolver'));
function risk43(s,h,type,d,route){
 if(!h?.inventory||h.role!=='survivor')return '';
 const bag=h.inventory;
 const lost=bag[d.drop]||bag.find(c=>d.itemId&&c.uid===d.itemId&&['use-item','exchange'].includes(type)||d.defenseItemId&&c.uid===d.defenseItemId&&type==='resolve-attack'&&!c.persistent);
 if(lost?.kind==='map'&&type!=='exchange'||type==='resolve-search'&&!d.keep&&s.pendingSearch?.kind==='map'||
    type==='choose-supply'&&s.supplyChoices?.some((c,i)=>c.kind==='map'&&i!==d.choice))return 'План здания нужен для выхода через Сад. Вы его потеряете.';
 if(lost){
   const after=bag.filter(c=>c!==lost);
   if(lost.kind==='ammo'&&bag.some(c=>c.kind==='revolver')&&!after.some(c=>c.kind==='ammo'))return 'Револьвер останется без патронов.';
   if(protect43(bag).length&&!protect43(after).length)return 'У героя не останется предметов для защиты.';
 }
 if(type==='resolve-attack'&&!d.defenseItemId&&bag.some(c=>c.kind==='revolver')&&!bag.some(c=>c.kind==='ammo'))return 'Без патронов револьвер не прибавит силы к защите.';
 if(['move','secret-step','escape','use-item'].includes(type)&&d.roomId&&d.roomId!==h.position&&
   (type!=='use-item'||['adrenaline','whiskey'].includes(lost?.kind))){
   const team=s.crossroads?[h]:s.players.filter(p=>p.role==='survivor'&&p.hp&&!p.escaped);
   if((s.crossroads?h.keys:s.keysFound)>=s.keysRequired&&team.every(p=>p.position===h.position)&&
     (h.position==='k1'||h.position==='z5'&&team.some(p=>p.inventory.some(c=>c.kind==='map'))))return 'Побег возможен в начале раунда. Вы собираетесь уйти от выхода.';
   if(type==='move'&&!s.flare&&h.character==='william'&&(d.route||route(h.position,d.roomId,3)).length===4)return 'Третий шаг Уильяма создаст шум в конце пути.';
 }
 return '';
}
function plan43(s,h,dest,path,hunt=false,quiet=false){
 if(!dest||!h?.position)return null;
 const full=path(h.position,dest,20,hunt);
 const direct=path(h.position,dest,20,true);
 const walls=direct.slice(1).map((r,i)=>[direct[i],r].sort().join('|')).filter(e=>s.barricades.includes(e));
 const steps=[],width=h.character==='william'&&!quiet?3:2;
 const budget=hunt?2:width;
 let round=s.round+Number(hunt?s.phase==='monster'&&s.killerActions===0:h.acted||s.phase!=='survivors');
 for(let i=0;i<full.length-1&&steps.length<3;round++){
   const n=hunt&&!steps.length&&s.phase==='monster'&&s.killerActions?s.killerActions:budget;
   const rooms=full.slice(i,i+n+1);
   steps.push({round,rooms,noise:!hunt&&rooms.length===4&&!(s.flare&&round===s.round),
    danger:!hunt&&!!s.killerPosition&&rooms.slice(1).includes(s.killerPosition)});
   i+=rooms.length-1;
 }
 const living=s.crossroads?[h]:s.players.filter(p=>p.role==='survivor'&&p.hp&&!p.escaped);
 const missing=[];
 if(!hunt&&['k1','z5'].includes(dest)){
   const n=s.keysRequired-(s.crossroads?h.keys:s.keysFound);
   if(n>0)missing.push('Ключей не хватает · '+n);
   if(dest==='z5'&&!living.some(p=>p.inventory?.some(c=>c.kind==='map')))missing.push('Нужен план здания из экипировки');
   const left=living.filter(p=>p!==h&&p.position!==dest).length;
   if(left)missing.push('Ещё героев у выхода нужно · '+left);
 }
 return {steps,walls,missing,blocked:!full.length,arrived:h.position===dest,beyond:steps.length===3&&steps.at(-1).rooms.at(-1)!==dest};
}
function traces43(rows,filter){
 const byRoom=new Map();
 for(const r of rows)if(!filter||String(r.round)===filter)byRoom.set(r.roomId,r);
 return [...byRoom.values()];
}
if(typeof module==='object'){module.exports={risk43,plan43,traces43,protect43};return}
window.installField43=function({getState,me,isMonster,roomById,movePath,reachableRooms,specialItems,actionNoise,toast,esc,socket,cardRestriction,doAction,leaveGame}){
 const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
 const board=$('#manor-map'),game=$('#game'),bar=$('#bar39');
 const add=(tag,id,parent=document.body)=>{const a=document.createElement(tag);a.id=id;parent.append(a);return a};
 const tool=add('button','field43',bar),dock=add('aside','dock43'),hint=add('aside','hint43'),layer=add('div','traces43',board);
 const lesson=add('button','course43',bar),activity=add('output','active43',bar);
 const line=document.createElementNS('http://www.w3.org/2000/svg','svg');
 line.id='line43';line.setAttribute('viewBox','0 0 413 320');line.setAttribute('aria-hidden','true');board.append(line);
 let segments=[];
 const cut=add('figure','cut43');cut.innerHTML='<canvas width="620" height="480"></canvas><figcaption></figcaption>';
 let pref={},match='',filter='',room='',hintNode,cutTimer,allyTimer,oldView,focusTimer;
 const code=id=>roomById(id)?.code||'—',name=id=>code(id)+' · '+roomById(id)?.name;
 const heroes=s=>s.players.filter(h=>h.role==='survivor');
 const save=()=>{try{sessionStorage.setItem('field43',JSON.stringify({match,...pref}))}catch{}};
 const mark=(a,on)=>a.setAttribute('aria-pressed',String(!!on));
 const button=(k,label,on)=>'<button data-op="'+k+'" '+(on==null?'':'aria-pressed="'+!!on+'"')+'>'+label+'</button>';
 const options=(rows,value)=>rows.map(([k,n])=>'<option value="'+esc(k)+'" '+(k===value?'selected':'')+'>'+esc(n)+'</option>').join('');
 const hunt=()=>isMonster()&&!getState()?.spectator;
 const team=s=>!s.crossroads&&!s.spectator&&!isMonster()&&s.lobbyPlayers.some(u=>u.role==='survivor'&&u.id!==s.controllerId&&!u.bot);
 const today=()=>me()?.position||getState()?.killerPosition||'k1';
 const edge=(a,b)=>[a,b].sort().join('|');
 const lessonIds=['walk43','find43','pair39','wall39','guard43','tunnel39','radio','gate','saw43','flight43','trace43'];
 const actionLabel=n=>{const el=n.querySelector('span')?.cloneNode(true);el?.querySelectorAll('small,.noise-warning,svg').forEach(e=>e.remove());return el?.textContent.trim()||n.title};
 const title={butcher:'Мясник · расправа',ghost:'Призрак · страх',maniac:'Маньяк · засада'};
 dock.hidden=hint.hidden=lesson.hidden=activity.hidden=cut.hidden=true;
 dock.setAttribute('aria-label','Тактика и осмотр');hint.setAttribute('role','tooltip');
 tool.hidden=true;tool.title='Осмотр локации и план на три раунда · Alt + щелчок по комнате';
 function quietHint(){hint.hidden=true;hintNode=null}
 function peek(node){
   const s=getState(),h=me();
   if(!h||s?.status!=='playing'||s.spectator||hintNode===node||!dock.hidden&&innerWidth<740)return;
   const t=node.dataset.action||'',id=t.split(':')[0],hunter=isMonster();
   const card=s.hand?.find(c=>c.uid===node.dataset.card);
   const desc=node.querySelector('small')?.textContent||'';
   const label=card?.name||actionLabel(node);
   const lines=[];
   if(card){
     lines.push(card.text,'Стоимость · '+card.cost+' других карт',cardRestriction(card));
   }else{
     if(node.disabled)lines.push(s.paused?'Игра на паузе':s.phase!==(hunter?'monster':'survivors')?'Сейчас другой этап хода':s.actingHeroId&&s.actingHeroId!==h.id?'Ход другого героя':hunter&&!s.killerActions?'Основные действия закончились':'Недоступно');
     lines.push(desc);
     if(!hunter&&!(id==='move'&&/без шума/.test(desc))&&['move','search','repair','clear-fear','unbarricade','use-special'].includes(id))lines.push(actionNoise(t)?'▲ '+actionNoise(t):id==='use-special'?'Шум зависит от предмета':'Без шума');
     if(id==='use-special')lines.push(...specialItems().map(c=>c.name+' · '+c.text));
     if(id==='secret-step')lines.push(name(MANOR.passageExits[h.position][0]));
     if(id==='search'&&!hunter)lines.push('План здания выпадает только при раздаче экипировки');
     if(id==='resolve-attack'&&h.inventory?.some(c=>c.kind==='revolver')&&!h.inventory.some(c=>c.kind==='ammo'))lines.push('Револьвер без патронов');
   }
   if(!node.disabled&&(card||['move','escape','unbarricade'].includes(id))){
     const targets=reachableRooms(card?{type:'play-card',cardId:card.uid}:{type:id});
     if(targets.length)lines.push('Цели · '+targets.map(r=>code(r)+(id==='move'&&!hunter&&!s.flare&&movePath(h.position,r,3).length===4?' ▲':'')).join('  '));
   }
   hintNode=node;hint.hidden=false;
   hint.innerHTML='<strong>'+esc(label||'Действие')+'</strong>'+lines.filter(Boolean).map(l=>'<div>'+esc(l)+'</div>').join('');
   const rect=node.getBoundingClientRect();
   hint.style.left=Math.max(6,Math.min(innerWidth-hint.offsetWidth-6,rect.left+(rect.width-hint.offsetWidth)/2))+'px';
   hint.style.top=Math.max(4,rect.top>hint.offsetHeight+12?rect.top-hint.offsetHeight-8:Math.min(innerHeight-hint.offsetHeight-4,rect.bottom+8))+'px';
 }
 for(const evt of ['pointerover','focusin'])game.addEventListener(evt,e=>{
   const n=e.target.closest('#actions [data-action],#killer-hand [data-card]');
   if(n&&e.pointerType!=='touch')peek(n);else quietHint();
 });
 for(const evt of ['pointerleave','focusout','click'])game.addEventListener(evt,quietHint);
 function paint(){
   const project=board.orbit39?.project42;
   for(const {node,points} of segments){
     const paths=points.map(([x,y])=>project?project(x,y,3):[x,y,0]);
     node.setAttribute('points',paths.some(a=>Math.abs(a[2])>1)?'':paths.map(([x,y])=>x.toFixed(1)+','+y.toFixed(1)).join(' '));
   }
   for(const pin of layer.children){
     const r=roomById(pin.dataset.key);
     const [x,y,z]=project?project(r.x*413,r.y*320,4):[r.x*413,r.y*320,0];
     pin.hidden=z>=1||z< -1||x<0||y<0||x>413||y>320;
     pin.style.left=x/4.13+'%';pin.style.top=y/3.2+'%';
   }
 }
 board.addEventListener('project42',paint);
 function tracePath(plan){
   segments=[];line.replaceChildren();
   for(const [i,step] of (plan?.steps||[]).entries()){
     const points=step.rooms.flatMap((id,n)=>{
       const r=roomById(id),door=n&&MANOR.doorMarks[edge(step.rooms[n-1],id)];
       return [...(door?[door]:[]),[413*r.x,320*r.y]];
     });
     const node=document.createElementNS(line.namespaceURI,'polyline');
     node.setAttribute('stroke',step.noise?'#ff8b67':['#ffe294','#6fe5d6','#ccadff'][i]);
     if(plan.steps.length>1)node.setAttribute('stroke-dasharray','5 2');
     if(step.p&&plan.steps.length>1)node.setAttribute('transform','translate('+(i-1)*1.6+' '+(i-1)*1.6+')');
     segments.push({node,points});line.append(node);
   }
   paint();
 }
 function sounds(s){
   layer.replaceChildren();
   if(!hunt()||!pref.noise)return;
   const sorted=traces43(s.disclosed43||[],filter);
   for(const r of sorted){
     const el=document.createElement('span');el.dataset.key=r.roomId;el.className=r.round===s.round?'hot43':'';
     el.textContent=(r.flare?'✹':'▲')+' Р'+r.round;
     el.style.opacity=Math.max(.37,1-.16*(s.round-r.round));layer.append(el);
   }
   paint();
 }
 function restore(){
   clearInterval(focusTimer);
   if(board.close43&&board.orbit39){
     if(oldView)Object.assign(board.orbit39,oldView,{dirty:true});
     else $('#open39').click();
   }
   board.close43=false;oldView=null;
 }
 function zoom(id){
   const r=roomById(id);if(!r)return;
   room=id;pref.room=id;save();
   const c=board.orbit39;
   if(!board.close43)oldView=c?{x:c.x,y:c.y,yaw:c.yaw,pitch:c.pitch,range:c.range}:null;
   board.close43=true;
   if(!c)$('#open39').click();
   clearInterval(focusTimer);
   let count=0;
   function focus(){
     if(!board.close43||++count>60){clearInterval(focusTimer);return}
     if(!board.orbit39)return;
     Object.assign(board.orbit39,{x:r.x*413,y:r.y*320,range:119,pitch:.94,yaw:.03,dirty:true});
     clearInterval(focusTimer);
   }
   focusTimer=setInterval(focus,100);focus();
 }
 function close(){
   tracePath();dock.hidden=true;mark(tool,false);restore();pref.open=false;save();
 }
 function show(tab=pref.tab||'room'){
   if(tab!=='room')restore();
   pref.tab=tab;pref.open=true;dock.hidden=false;mark(tool,true);save();draw();
 }
 function inspect(id){
   if(!roomById(id))return;
   zoom(id);show('room');
 }
 board.addEventListener('click',e=>{
   const n=e.target.closest('.map-room');
   if(n&&e.altKey){e.preventDefault();e.stopImmediatePropagation();inspect(n.dataset.room)}
 },true);
 board.inspect43=inspect;
 board.open44=show;board.redraw45=draw;
 tool.onclick=()=>dock.hidden?show():close();
 lesson.onclick=()=>show('course');
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dock.hidden&&!document.querySelector('dialog[open]'))close()});
 function route(s,h,id){
   const p=plan43(s,h,id,movePath,hunt(),pref.quiet);
   if(!p)return '';
   const path=p.steps.map(({round,rooms,noise,danger})=>'<li><b>Р'+round+'</b> '+rooms.map(code).join(' → ')+(noise?' <em>▲ шум</em>':'')+(danger?' <em>Убийца</em>':'')+'</li>').join('');
   return '<ol>'+path+'</ol>'+(p.arrived?'Вы на месте':p.blocked?'Прохода нет. Нужен демонтаж или обход.':p.beyond?'Цель дальше трёх раундов':'')+
    (p.walls.length?'<p>Баррикады · '+p.walls.map(e=>e.split('|').map(code).join('–')).join(', ')+(hunt()?' · снос при движении':p.blocked?'':' · маршрут в обход')+'</p>':'')+
    p.missing.map(t=>'<p>'+t+'</p>').join('')+(!hunt()&&id==='s1'&&!s.radio.complete?'<p>Осталось шестерёнок · '+(5-s.radio.progress)+' · ремонт создаёт шум</p>':'');
 }
 function draw(){
   const s=getState(),h=me();if(dock.hidden||s?.status!=='playing'||!h)return;
   const tab=pref.tab,foe=hunt(),group=team(s);
   if(!roomById(room))room=today();
   const pos=today(),people=heroes(s);
   const tabs=[['coach47','Помощник'],...(s.orders45&&!foe&&!s.spectator?[['plan47','Стратегия']]:[]),['room','Осмотр'],['plan','Маршрут'],['timeline','Хроника'],...(!foe&&!s.spectator?[['goals','Побег'],['bag','Рюкзак'],...(s.orders45?[['intent','Замысел']]:[])]:[]),...(foe?[['noises','Шумы'],['cards','Охота']]:group?[['team','Команда']]:[]),...(s.trial?[['course','Урок']]:[])];
   tracePath(tab==='plan'?plan43(s,h,pref[h.id]||'s1',movePath,foe,pref.quiet):null);
   let html='<header><b>'+(foe?title[s.killerCharacter]:'Особняк')+'</b>'+button('close','Закрыть ×')+'</header><nav>'+tabs.map(([k,n])=>button(k,n,k===tab)).join('')+'</nav>';
   const rooms=(key,id)=>'<select aria-label="Локация" data-choose="'+key+'">'+options(MANOR.rooms.map(r=>[r.id,name(r.id)]),id)+'</select>';
   if(tabs.some(([id])=>id===tab))html+=board.pages44?.(tab,s,h,room)||'';
   html+=board.pages47?.(tab,s,h)||'';
   html+=board.panel45?.(tab,s,room)||'';
   if(tab==='timeline'){
     const selected=pref.filter46||'';
     html+='<label>Тип события<select data-choose="filter46">'+options([['','Все события'],...Object.entries(story46.filters)],selected)+'</select></label>';
     const noise=(foe?s.disclosed43:s.teamNoise)||[];
     const entries=selected==='noise'?noise.map(n=>({round:n.round,room:n.roomId,text:n.reason|| (n.flare?'Петарда':'Раскрытый шум')})).sort((a,b)=>b.round-a.round):
       (s.digest||[]).filter(e=>!selected||story46.category(e)===selected).reverse();
     if(!entries.length)html+='<p>Таких событий пока нет.</p>';
     let prev;
     for(const e of entries){
       if(prev!==e.round)html+='<h3>Раунд '+e.round+'</h3>';
       prev=e.round;
       html+='<article class="event46">'+(roomById(e.room)?button('room-'+e.room,code(e.room)+' ↗'):'')+esc(e.text)+'</article>';
     }
   }
   if(tab==='goals'&&!foe&&!s.spectator){
     const id=pref.gate46||'z5',gate=story46.exit(s,h,id,movePath);
     html+='<section class="exit46"><b>Сбор у выхода</b><div>'+button('gate46-k1','К1 · Холл',id==='k1')+button('gate46-z5','З5 · Сад',id==='z5')+'</div>'+
       '<p>Ключи '+gate.keys+'/'+s.keysRequired+(id==='z5'?' · План здания '+(gate.owner?'у героя '+esc(gate.owner.characterName):'не найден'):'')+'</p>'+
       gate.rows.map(({p,rooms,steps,turns,blocked},i)=>'<p style="--ink46:'+['#ffe294','#6fe5d6','#ccadff'][i]+'">'+esc(p.characterName)+' · '+(steps<0?'путь перекрыт':steps===0?'на месте':steps+' перех. · действий '+turns+(blocked.length?' · в обход':''))+'<br>'+guide45.codes(rooms)+'</p>').join('')+
       (gate.ready?'<b>Условия собраны</b>':'')+button('routes46',pref.routes46?'Скрыть маршруты':'Показать маршруты',!!pref.routes46)+'<small>Обычные переходы без предметов и тайных ходов</small></section>';
     if(pref.routes46)tracePath({steps:gate.rows});
   }
   if(tab==='room'){
     const target=roomById(room);
     const here=s.players.filter(p=>p.position===room&&p.hp!==0&&!p.escaped);
     const exits=MANOR.neighbors[room];
     html+=rooms('room',room)+button('zoom','Крупно · 3D')+button('home','К герою')+
      '<p>'+esc(here.map(p=>p.characterName).join(' · ')||'Нет видимых фигур')+'</p>'+
      '<strong>Проходы</strong><div>'+exits.map(id=>button('room-'+id,(s.barricades.includes(edge(room,id))?'▥ ':'→ ')+code(id))).join('')+'</div>'+
      (exits.some(id=>s.barricades.includes(edge(room,id)))?'<small>▥ Установлена баррикада</small>':'')+
      (target.search?'<p>Обыск · план здания ищите в экипировке</p>':'')+
      (target.radio?'<p>Передатчик · '+(s.radio.progress??'?')+'/5</p>':'');
     if(room===pos){
       const acts=all('#actions button[data-action]:enabled').filter(n=>['move','search','repair','unbarricade','secret-step','clear-fear','use-special','finish-free'].includes(n.dataset.action));
       html+='<strong>Здесь</strong><div>'+acts.map(n=>button('act-'+n.dataset.action,esc(actionLabel(n)))).join('')+(acts.length?'':'Ожидайте хода')+'</div>';
     }else{
       html+=route(s,h,room);
       if($('#actions [data-action="move"]:enabled')&&reachableRooms({type:'move'}).includes(room))html+=button('go','Перейти в '+code(room));
       html+=button('goal','Проложить путь');
     }
   }else if(tab==='plan'){
     const dest=pref[h.id]||'s1';
     html+='<p>'+esc(h.characterName)+' · из '+code(pos)+'</p>'+rooms('goal',dest)+
       (!foe&&h.character==='william'?button('quiet','По два шага',pref.quiet):'')+
       route(s,h,dest)+button('view','Осмотреть цель')+
       '<p>До трёх раундов по открытым переходам. Пересчёт после каждого хода. Тайные проходы и предметы выбираются отдельно.</p>';
     if(group&&s.phase==='survivors')html+=button('vote','План команды');
   }else if(tab==='noises'&&foe){
     const rows=s.disclosed43||[],rounds=Array.from(new Set(rows.map(r=>r.round))).reverse();
     html+=button('noise','На карте',pref.noise)+'<select data-choose="filter" aria-label="Фильтр шума">'+options([['','Все раунды'],...rounds.map(n=>[String(n),'Раунд '+n])],filter)+'</select><p>▲ Объявленный шум · ✹ Петарда скрывает все источники. На карте видна последняя отметка в комнате.</p>'+
      rows.filter(r=>!filter||String(r.round)===filter).reverse().map(r=>button('track-'+r.roomId,'Р'+r.round+' · '+(r.flare?'✹ Петарда ':'▲ ')+code(r.roomId))).join('')+
      (!rows.length?'Шумы ещё не объявлены':'');
   }else if(tab==='cards'&&foe){
     html+='<p>Сила '+s.killerStrength+' · действий '+s.killerActions+'/2</p>'+people.map(p=>'<div>'+esc(p.characterName)+' · '+(p.escaped?'Сбежал':p.hp?'♥ '+p.hp+' · страх '+p.fear:'Погиб')+'</div>').join('')+
       s.hand.map(c=>'<article><b>'+esc(c.name)+' · сброс '+c.cost+'</b><p>'+esc(c.text)+'</p>'+esc(cardRestriction(c)||'Можно разыграть')+'</article>').join('');
   }else if(tab==='team'&&group){
     html+=s.lobbyPlayers.filter(p=>p.role==='survivor').map(u=>'<article><b>'+esc(u.name)+'</b> · '+(!u.connected?'Нет связи':u.ready?'Готов':'В игре')+'<div>'+esc(u.characterName)+'</div></article>').join('');
     if(s.phase==='survivors')html+=button('vote','Голосование по плану');
     if(s.canTrade)html+=button('pass','Передать героя по согласию');
   }else if(tab==='course'&&s.trial){
     const t=s.trial;
     html+='<h3>'+esc(t.title)+'</h3><p>'+esc(t.goal)+'</p>';
     if(t.result)html+='<b>'+(t.result==='won'?'✓ Выполнено':'Попробуйте ещё раз')+'</b><p>'+button('again','Повторить')+(t.result==='won'&&lessonIds[lessonIds.indexOf(t.id)+1]&&lessonIds.includes(t.id)?button('next','Следующий урок'):'')+'</p>';
   }
   html+='<footer>'+button('style','Настройки')+button('warn','Предупреждения',!!$('#guard29')?.checked)+'</footer>';
   const scroll=dock.scrollTop;dock.innerHTML=html;dock.scrollTop=scroll;
 }
 dock.onchange=e=>{
   const value=e.target.value;
   switch(e.target.dataset.choose){
     case 'filter46':pref.filter46=value;break;
     case 'filter':filter=value;sounds(getState());break;
     case 'room':zoom(value);break;
     case 'goal':pref[me().id]=value;break;
   }
   save();draw();
 };
 dock.onclick=async e=>{
   const key=e.target.closest('button')?.dataset.op;if(!key)return;
   const s=getState(),h=me();
   if(key.startsWith('gate46-')||key==='routes46'){
     if(key==='routes46')pref.routes46=!pref.routes46;else pref.gate46=key.slice(7);
     save();draw();return;
   }
   if(key==='style')return $('#style44').click();
   if(key==='close')return close();
   if(key==='home')return inspect(today());
   if(key==='zoom')return inspect(room);
   if(key.startsWith('room-'))return inspect(key.slice(5));
   if(key.startsWith('act-')){
     const b=$('#actions [data-action="'+key.slice(4)+'"]:enabled');
     if(b){close();b.click()}return;
   }
   if(key==='go'){
     if(!$('#actions [data-action="move"]:enabled')||!reachableRooms({type:'move'}).includes(room))return;
     close();return doAction('move',{roomId:room});
   }
   if(key==='goal'||key.startsWith('track-')){pref[h.id]=key==='goal'?room:key.slice(6);return show('plan')}
   if(key==='view')return inspect(pref[h.id]||'s1');
   if(key==='vote'||key==='pass'){close();$(key==='vote'?'#badge38':'#team32').click();return}
   if(key==='again'||key==='next'){
     const id=key==='again'?s.trial.id:lessonIds[lessonIds.indexOf(s.trial.id)+1];
     close();await leaveGame();if(getState())return;
     $('#trials').click();$('#brief [data-trial="'+id+'"]')?.click();return;
   }
   if(key==='warn')$('#guard29')?.click();
   else if(key==='quiet')pref.quiet=!pref.quiet;
   else if(key==='noise'){pref.noise=!pref.noise;sounds(s)}
   else return show(key);
   save();draw();
 };
 function cutscene(a,s){
   if(!board.classList.contains('volume')||s.status!=='playing'||a?.matchId!==s.matchId||!a?.players||a.status!=='playing'||document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion: reduce)').matches||$('#scene-speed')?.value==='off')return;
   const fresh=s.log.filter(e=>!a.log.some(i=>i.id===e.id));
   const struck=heroes(s).filter(p=>a.players.some(q=>q.id===p.id&&q.hp>p.hp));
   if(!struck.length||fresh.some(e=>e.sound==='combat')||!fresh.some(e=>e.sound==='wound'))return;
   const p=struck[0],killer=s.killerCharacter;
   const canvas=cut.querySelector('canvas'),duration=({fast:1300,normal:2350,film:3500})[$('#scene-speed').value]||2350;
   canvas.classList.remove('ready');canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
   cut.querySelector('figcaption').textContent=title[killer]+' · '+struck.map(q=>q.characterName.split(' ')[0]+' −'+(a.players.find(i=>i.id===q.id).hp-q.hp)+' ♥').join(' · ');
   cut.hidden=false;clearTimeout(cutTimer);cutTimer=setTimeout(()=>cut.hidden=true,duration+100);
   board.dispatchEvent(new CustomEvent('duel33',{detail:{hero:p.character,killer,canvas,duration,defended:false,room:killer==='butcher'?s.killerPosition:null,weapon:''}}));
 }
 socket.on('game-pointer',d=>{
   const s=getState();if(s?.status!=='playing'||!team(s)||!d.actor||localStorage.getItem('cursors38')==='0')return;
   const ally=heroes(s).find(p=>p.id===d.actor&&p.controllerId!==s.controllerId);
   if(!ally||!['action','item','cards','room'].includes(d.kind))return;
   activity.textContent=ally.characterName.split(' ')[0]+' · '+(d.kind==='room'?'выбирает путь':'выбирает карту');
   activity.hidden=false;clearTimeout(allyTimer);allyTimer=setTimeout(()=>activity.hidden=true,1800);
 });
 function clear(){
   tool.hidden=true;
   if(!match)return;
   tracePath();restore();quietHint();dock.hidden=activity.hidden=lesson.hidden=cut.hidden=true;
   clearTimeout(cutTimer);clearTimeout(allyTimer);layer.replaceChildren();delete game.dataset.hunter43;
   match='';filter=room='';pref={};
 }
 function update(a,s){
   if(s.status!=='playing'||s.spectator||!me())return clear();
   if(match!==s.matchId){
     clear();match=s.matchId;
     let cached;try{cached=JSON.parse(sessionStorage.getItem('field43'))}catch{}
     pref=cached?.match===match?cached:{};
     room=pref.room||today();dock.hidden=!pref.open;mark(tool,pref.open);
     if(pref.open&&pref.tab==='room'&&pref.room)zoom(room);
   }
   if(isMonster())game.dataset.hunter43=s.killerCharacter;else delete game.dataset.hunter43;
   tool.textContent=hunt()?'Охота':'Осмотр';
   tool.hidden=false;lesson.hidden=!s.trial;
   if(s.trial){
     lesson.textContent=s.trial.result==='won'?'✓ Дальше':'Урок';
     if((a?.trial?.id!==s.trial.id&&!pref.tab)||s.trial.result&&!a?.trial?.result)show('course');
   }
   if(team(s)&&a?.matchId===s.matchId)for(const u of s.lobbyPlayers){
     if(u.role==='survivor'&&u.connected&&a.lobbyPlayers.some(p=>p.id===u.id&&!p.connected))toast(u.name+' снова в игре');
   }
   if(a?.youId!==s.youId&&!board.close43&&a?.matchId===s.matchId)room=today();
   quietHint();sounds(s);draw();cutscene(a,s);
 }
 window.risk43=(s,h,t,d)=>risk43(s,h,t,d,movePath);
 return {update,clear};
};
})();
