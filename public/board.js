'use strict';
function path39(points){
 return points.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ');
}
const lessons39=[
 ['move','Перемещение','Выберите движение и подсвеченную соседнюю комнату.'],
 ['search','Обыск','Войдите в комнату с поиском, затем обыщите её.'],
 ['resolve-search','Находка','Оставьте предмет или откажитесь от него.'],
 ['use-item','Предмет','Примените доступный предмет из инвентаря.'],
 ['exchange','Передача','В одной комнате передайте вещь союзнику со свободным местом.'],
 ['barricade','Баррикада','Перекройте свободный дверной проём.'],
 ['unbarricade','Разбор','Уберите доски в своей комнате.'],
 ['secret-step','Переход','Пройдите из С1 в З2 или из С5 в З5 либо обратно.'],
 ['repair','Рация','В Гостиной выполните ремонт один раз за раунд.'],
 ['resolve-attack','Защита','Сравните шансы и решите, тратить ли снаряжение.'],
 ['escape-k1','Холл','Соберите ключи и завершите побег через главный вход.'],
 ['escape-z5','Сад','С ключами и схемой здания завершите тайный побег.'],
 ['rescue','Спасатели','Закончите ремонт и продержитесь до прибытия помощи.'],
 ['ghost','Призрак','Сыграйте карту Призрака в подходящую фазу.'],
 ['butcher','Мясник','Сыграйте карту Мясника в подходящую фазу.'],
 ['maniac','Маньяк','Сыграйте карту Маньяка в подходящую фазу.'],
 ['plan','Планы','В варианте с планами выберите план команды.'],
 ['give-key','На распутье','В соответствующем варианте передайте ключ.']
];
if(typeof module!=='undefined')module.exports={lessons39,path39};
else window.installBoard39=({getState,me,isMonster,socket,roomById,esc,movePath,toast})=>{
 const $=q=>document.querySelector(q),board=$('#manor-map'),rooms=MANOR.rooms;
 const panel=document.createElement('div'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 panel.id='bar39';svg.id='layer39';svg.setAttribute('viewBox','0 0 413 320');
 svg.innerHTML=rooms.map(r=>'<g data-place="'+r.id+'"><polygon/><text text-anchor="middle" paint-order="stroke"></text></g>').join('')+'<polyline/>';
 board.append(svg,panel);panel.hidden=true;
 const cells=Array.from(svg.querySelectorAll('g'),(el,i)=>({el,r:rooms[i],shape:el.firstChild,label:el.lastChild}));
 const options=[['','Слои'],['move','Ход'],['danger','Угроза'],['search','Обыск'],['gate','Выходы'],['sound','Шумы'],['plan','Планы'],['barrier','Обход'],['pins','Следы']];
 panel.innerHTML='<button id="open39" title="Повернуть всё поле в 3D">3D</button><button id="in39" hidden aria-label="Приблизить">+</button><button id="out39" hidden aria-label="Отдалить">−</button><button id="reset39" hidden title="Вернуть обзор всего поля">↺</button><select aria-label="Слой карты">'+options.map(([id,n])=>'<option value="'+id+'">'+n+'</option>').join('')+'</select><button id="plan40" hidden aria-pressed="false" title="Предложить союзнику ход в выбранную комнату">План</button><button id="learn39" title="Практика и наблюдение" aria-label="Практика и наблюдение">◎</button><output hidden></output>';
 const layer=panel.querySelector('select'),note=panel.querySelector('output');
 const marks=new Map(),noise=new Map(),checks=new Map(),seen=new Set();
 let enable39=false;
 let identity='',route=[],drag,lastClick=0,follow='',allyTimer,activeLesson='',hintTimer,hoverRoute=[];
 const initial=()=>({x:206.5,y:160,pitch:1.04,yaw:.04,range:477,paint,dirty:true});
 function paint(project=(x,y)=>[x,y,0]){
   if(board.orbit39)board.orbit39.project42=project;
   if(board.querySelector('.mark42,#ink48,#trail47,#traces43 span,#line43 polyline,#preview44 span,#call44:not([hidden])'))board.dispatchEvent(new Event('project42'));
   for(const {r,shape,label,el} of cells){
     const outline=MANOR.outlines[r.id].map(([x,y])=>project(x,y));
     const [x,y,z]=project(r.x*413,r.y*320,2);
     el.style.display=z>=1||z< -1||outline.some(a=>a[2]>1)?'none':'';
     shape.setAttribute('points',path39(outline));
     label.setAttribute('x',x);
     const under=board.orbit39?.range<240&&label.dataset.occupied==='1'&&y<296;
     label.setAttribute('y',under?y+18:y-9);
   }
   const waypoints=(hoverRoute.length?hoverRoute:route).flatMap((id,i,ids)=>{
     const r=roomById(id);if(!r)return [];
     const door=i&&MANOR.doorMarks[[ids[i-1],id].sort().join('|')];
     return [...(door?[project(door[0],door[1],1)]:[]),project(r.x*413,r.y*320,2)];
   });
   svg.lastChild.setAttribute('points',path39(waypoints));
 }
 function refresh(){
   const s=getState();if(s?.status!=='playing')return;
   const mode=layer.value,h=me(),hunter=isMonster(),at=h?.position,known=s.killerPosition||s.lastKnownKillerPosition;
   const open=!!board.orbit39;
   svg.classList.toggle('orbit',open);
   svg.style.display=open||mode||hoverRoute.length?'block':'none';
   const hasMap=!hunter&&s.players.some(p=>p.hp&&!p.escaped&&(!s.crossroads||p.id===h?.id)&&p.inventory?.some(c=>c.kind==='map'));
   route=[];
   const plans=Object.values(s.tasks||{}).flatMap(t=>t.path||[]);
   if(mode==='gate'&&at&&!hunter){
     const exits=['k1',...(hasMap?['z5']:[])].map(id=>movePath(at,id,15)).filter(a=>a.length).sort((a,b)=>a.length-b.length);
     route=exits[0]||[];
   }
   if(mode==='pins')for(const id of marks.keys()){
     if(!route.length)route.push(id);
     else route.push(...movePath(route.at(-1),id,15,true).slice(1));
   }
   for(const {r,el,label} of cells){
     const id=r.id,here=at===id,can=board.querySelector('.map-room[data-room="'+id+'"]')?.classList.contains('reachable');
     const path=at?movePath(at,id,15):[];
     let tag='',warn=false;
     if(mode==='move'&&can)tag=path.length>1?'+'+(path.length-1):'✓';
     if(mode==='danger'&&!hunter&&known&&(known===id||MANOR.neighbors[known].includes(id))){
       warn=true;tag=known===id?(s.killerPosition?'!':'?'):'±';
     }
     if(mode==='search'&&r.search)tag='⌕';
     if(mode==='gate'&&!hunter&&['z5','k1','s1'].includes(id))tag=id==='s1'?'⚙ '+(s.radio.progress??'?')+'/5':id==='z5'&&!hasMap?'Схема?':s.keysFound+'/'+s.keysRequired;
     if(mode==='sound'&&noise.has(id))tag='◖ '+(s.round-noise.get(id))+'р';
     if(mode==='plan'&&plans.includes(id))tag='◆';
     if(mode==='barrier'&&at&&!here){
       const direct=movePath(at,id,15,true).length;
       if(path.length>direct||!path.length){warn=true;tag=path.length?'+'+(path.length-direct):'×'}
     }
     if(mode==='pins'&&checks.has(id))tag='✓Р'+checks.get(id);
     if(mode==='pins'&&marks.has(id))tag+=' ?Р'+marks.get(id);
     const visible=s.players.filter(p=>p.position===id&&!p.escaped&&(p.role==='monster'?s.killerPosition===id:p.hp));
     label.dataset.occupied=visible.length?'1':'0';
     label.textContent=(open||tag)?r.code+(tag?' '+tag:'')+(open&&visible.length?' · '+(visible.length>1?visible.length:visible[0].characterName?.split(' ')[0]||'◆'):''):'';
     el.setAttribute('class',[warn?'red39':'',tag?'hot39':'',open&&can?'can39':'',open&&here?'here39':''].join(' '));
   }
   if(open)board.orbit39.dirty=true;else paint();
 }
 const speak=t=>{note.hidden=false;note.textContent=t;clearTimeout(hintTimer);hintTimer=setTimeout(()=>note.hidden=true,4400)};
 function toggle(on){
   if(on&&!board.classList.contains('volume')){
     const volume=$('#use-volume');
     if(!volume.checked){
       enable39=true;volume.checked=true;volume.dispatchEvent(new Event('input'));
       setTimeout(()=>{if(enable39){enable39=false;speak('Для 3D нужны художественная карта, фигурки и WebGL.')}},6000);
       if(!board.classList.contains('volume')){speak('Подготовка 3D-поля…');return}
     }
     if(!board.classList.contains('volume')){speak('Включите художественную карту, фигурки и 3D в настройках.');return}
   }
   enable39=false;
   board.orbit39=on?initial():null;
   board.classList.toggle('full39',on);$('#open39').textContent=on?'2D':'3D';$('#reset39').hidden=$('#in39').hidden=$('#out39').hidden=!on;
   if(on)speak('Тяните для поворота · Shift для сдвига · колесо для масштаба');
   refresh();
 }
 $('#open39').onclick=()=>toggle(!board.orbit39);
 for(const [id,k] of [['in',.76],['out',1.31]])$('#'+id+'39').onclick=()=>{
   const c=board.orbit39;if(c){c.range=clamp(c.range*k,98,710);c.dirty=true}
 };
 $('#reset39').onclick=()=>Object.assign(board.orbit39,initial());
 layer.onchange=()=>{
   refresh();const t={pins:'Нажимайте комнаты для личного маршрута. Повторный клик снимает отметку.',danger:'Последняя известная позиция и соседние комнаты. Скрытые ходы не учитываются.',barrier:'Дополнительные шаги из-за баррикад. × означает нет пути.',sound:'Сколько раундов прошло с момента шума.',gate:'Кратчайший путь к выходу с учётом схемы. Проверьте ключи.',plan:'Комнаты на маршрутах команды.'}[layer.value];if(t)speak(t);
 };
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 svg.onwheel=e=>{const c=board.orbit39;if(!c)return;e.preventDefault();e.stopPropagation();c.range=clamp(c.range*Math.exp(e.deltaY*.0012),98,710);c.dirty=true};
 svg.onpointerdown=e=>{
   if(e.button!==0)return;
   e.stopPropagation();drag={x:e.clientX,y:e.clientY,id:e.target.closest('g')?.dataset.place,move:false};
   svg.setPointerCapture(e.pointerId);
 };
 svg.onpointermove=e=>{
   const c=board.orbit39;if(!drag||!c)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(!drag.move&&Math.hypot(dx,dy)<4)return;
   drag.move=true;drag.x=e.clientX;drag.y=e.clientY;
   if(e.shiftKey){
     const k=c.range/svg.clientHeight;
     c.x=clamp(c.x-k*(dx*Math.cos(c.yaw)-dy*Math.sin(c.yaw)),0,413);
     c.y=clamp(c.y-k*(dy*Math.cos(c.yaw)+dx*Math.sin(c.yaw)),0,320);
   }else{c.yaw-=dx*.009;c.pitch=clamp(c.pitch+dy*.007,.4,1.51)}
   c.dirty=true;
 };
 svg.onpointercancel=()=>drag=null;
 svg.onpointerover=e=>{
   if(drag||layer.value==='pins'||follow)return;
   const node=e.target.closest('.can39');
   const start=me()?.position;
   if(!node||!start)return;
   const target=node.dataset.place;
   if(!isMonster()&&(!layer.value||layer.value==='move')&&getState().phase==='survivors'&&
     document.querySelector('#route-list [data-move-to="'+target+'"]')){
     hoverRoute=movePath(start,target,me().character==='william'?3:2);board.walk40=hoverRoute;refresh();
   }
 };
 svg.onpointerout=e=>{
   board.walk40=null;
   if(follow)return;
   if(hoverRoute.length){hoverRoute=[];refresh()}
 };
 const planBtn=$('#plan40');
 function planning(on){
   board.classList.toggle('plan40',on);planBtn.setAttribute('aria-pressed',String(on));
   if(on){layer.value='';refresh();speak('Выберите комнату. Затем укажите героя и действие в черновике.')}
 }
 planBtn.onclick=()=>planning(!board.classList.contains('plan40'));
 function offer(id){planning(false);window.mapPlan40(id)}
 function pin(id){
   if(marks.has(id))marks.delete(id);else marks.set(id,getState().round);
   refresh();
 }
 board.addEventListener('click',e=>{
   const id=e.target.closest('.map-room')?.dataset.room;
   if(id&&board.classList.contains('plan40')){e.preventDefault();e.stopPropagation();return offer(id)}
   if(id&&e.isTrusted&&layer.value==='pins'){e.preventDefault();e.stopPropagation();pin(id)}
 },true);
 svg.onpointerup=e=>{
   const d=drag;drag=null;if(!d?.id||d.move||Date.now()-lastClick<250)return;
   lastClick=Date.now();
   if(board.look49?.(d.id))return;
   if(e.altKey&&board.inspect43)return board.inspect43(d.id);
   if(board.classList.contains('plan40'))return offer(d.id);
   if(layer.value==='pins')return pin(d.id);
   const btn=board.querySelector('.map-room[data-room="'+d.id+'"]');
   if(btn?.classList.contains('reachable'))btn.click();
   else if(btn?.matches('.current')&&board.radial44)(board.circle44||board.radial44)(svg.querySelector('[data-place="'+d.id+'"]'));
   else {const r=roomById(d.id);speak(r.code+' · '+r.name);if(board.orbit39)Object.assign(board.orbit39,{x:r.x*413,y:r.y*320,dirty:true})}
 };
 new MutationObserver(()=>{if(enable39&&board.classList.contains('volume'))toggle(true);if(board.orbit39&&!board.classList.contains('volume'))toggle(false)}).observe(board,{attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>{if(layer.value||board.orbit39)refresh()}).observe($('#map-rooms'),{childList:true});

 const dialog=document.createElement('dialog');dialog.id='practice39';document.body.append(dialog);
 const done=new Set();
 try{for(const key of JSON.parse(localStorage.getItem('lessons39')||'[]'))if(lessons39.some(a=>a[0]===key))done.add(key)}catch{}
 function complete(id){
   if(!id||!lessons39.some(a=>a[0]===id))return;
   done.add(id);try{localStorage.setItem('lessons39',JSON.stringify([...done]))}catch{}
   if(activeLesson===id){toast('Практика выполнена · '+lessons39.find(a=>a[0]===id)[1]);activeLesson=''}
 }
 $('#learn39').onclick=()=>{
   const s=getState();
   const friends=!s.crossroads&&!isMonster()?s.lobbyPlayers.filter(p=>p.role==='survivor'&&p.id!==s.controllerId&&!p.bot):[];
   dialog.innerHTML='<header><strong>Практика · '+done.size+' / '+lessons39.length+'</strong><button>Закрыть</button></header>'+
   (friends.length?'<label>Наблюдать за союзником <select><option value="">Свободная камера</option><option value="active46">Активный союзник</option>'+friends.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')+'</select></label>':'')+
   '<p>Выберите цель для подсказки. Успехи сохраняются на устройстве между партиями. Для тренировки используйте главы и испытания с ботами.</p>'+
   lessons39.map(([id,n,t])=>'<button data-lesson="'+id+'" aria-pressed="'+(activeLesson===id)+'">'+(done.has(id)?'✓ ':'')+n+'<small>'+t+'</small></button>').join('');
   dialog.querySelector('header button').onclick=()=>dialog.close();
   dialog.querySelectorAll('[data-lesson]').forEach(n=>n.onclick=()=>{
     activeLesson=n.dataset.lesson;dialog.close();speak(n.querySelector('small').textContent);
     if(['move','search'].includes(activeLesson)){layer.value=activeLesson;refresh()}
   });
   const select=dialog.querySelector('select');
   if(select){select.value=follow;select.onchange=()=>{follow=select.value;hoverRoute=[];refresh()}}
   dialog.showModal();
 };
 socket.on('game-pointer',d=>{
   const s=getState();if(!follow||s?.status!=='playing'||isMonster()||s.crossroads||(follow==='active46'?s.actingHeroId&&s.actingHeroId!==d.actor:d.playerId!==follow)||localStorage.getItem('cursors38')==='0')return;
   clearTimeout(allyTimer);
   hoverRoute=d.route||[];
   if(d.kind==='hide'){hoverRoute=[];note.hidden=true;return refresh()}
   const p=s.lobbyPlayers.find(p=>p.id===d.playerId);
   if(!p?.pointing)return;
   const item=s.players.flatMap(p=>p.inventory||[]).find(c=>c.uid===d.id);
   const recipient=s.players.find(p=>p.id===d.receiver);
   const defense=d.kind==='action'&&d.id?.startsWith('defense:')&&s.players.flatMap(p=>p.inventory||[]).find(c=>c.uid===d.id.slice(8));
   const name=defense?'Защита · '+defense.name+' +'+defense.defense:d.id==='resolve-attack'?'Защита без предмета':item?.name||document.querySelector('[data-action="'+CSS.escape(String(d.id))+'"]')?.innerText.split('\n')[0]||({action:'Выбор действия',item:'Предмет',hero:'Герой',map:'Карта',room:'Комната',cards:'Карты'})[d.kind];
   const dest=roomById(hoverRoute.at(-1)||d.preview);
   if(dest&&board.orbit39)Object.assign(board.orbit39,{x:dest.x*413,y:dest.y*320,dirty:true});
   const hero=s.players.find(a=>a.id===d.actor);
   if(hero&&hoverRoute.length>1){
     const risk=guide45.impact(s,hero,hoverRoute);
     speak(hero.characterName+' · '+guide45.codes(hoverRoute)+(risk.noise?' ▲ Шум':'')+' · ожидает подтверждения');
   }else speak(p.name+' · '+(name||'Выбор')+(recipient?' → '+recipient.characterName:dest?' → '+dest.name:''));
   refresh();allyTimer=setTimeout(()=>{hoverRoute=[];refresh()},1700);
 });
 const recap=document.createElement('details');recap.id='series39';$('#ending .ending-content').append(recap);
 function finish(s){
   if(!s.report||s.spectator){recap.hidden=true;return}
   recap.hidden=false;
   const {actors,routes}=s.report;
   const report=actors.filter(a=>a.id!=='killer');
   const pins=[...marks].map(([id,round])=>{
     const names=report.filter(a=>(routes.filter(r=>r.id===a.id&&r.round<=round).at(-1)?.route.at(-1)||a.start)===id).map(a=>esc(a.name));
     return 'Р'+round+' · '+roomById(id).name+' · '+(names.join(', ')||'никого');
   });
   const modes=$('#again-mode');
   if(modes&&s.hostId===s.controllerId){
     modes.querySelectorAll('[value^="agree:"]').forEach(o=>o.remove());
     for(const p of s.lobbyPlayers.filter(p=>p.role==='survivor'&&!p.bot&&p.connected))modes.add(new Option('По согласию · '+p.name,'agree:'+p.id));
   }
   const series=s.series39||[],score=k=>series.filter(r=>r.winner===k).length;
   recap.innerHTML='<summary>Серия · выжившие '+score('survivors')+' / убийца '+score('monster')+' / совместно '+score('shared')+'</summary>'+
    series.map((r,i)=>'<p>№'+(i+1)+' · '+esc(r.hunter)+' · '+r.round+' раундов · '+r.steps+' шагов команды · '+r.guards+' защит · '+esc(r.reason)+'</p>').join('')+
    (pins.length?'<h4>Мои отметки и позиции в конце раунда</h4>'+pins.join('<br>'):'')+
    '<p>Организатор может выбрать «По согласию» и имя нового убийцы. В лобби новый убийца выбирает персонажа.</p>';
   if(!isMonster()&&s.winner!=='monster'){
     if(/главн.*вход/.test(s.endReason))complete('escape-k1');
     if(/в Саду/.test(s.endReason))complete('escape-z5');
     if(s.radio.complete&&s.radio.countdown<=0)complete('rescue');
   }
 }
 function clear(){
   identity='';noise.clear();marks.clear();checks.clear();seen.clear();follow='';hoverRoute=[];activeLesson='';
   clearTimeout(allyTimer);clearTimeout(hintTimer);note.hidden=true;dialog.close();layer.value='';toggle(false);panel.hidden=true;svg.style.display='none';
 }
 function update(old,s){
   if(s.status==='ended'){if(old?.status!=='ended')finish(s);clear();return}
   if(s.status!=='playing')return clear();
   if(identity!==s.matchId){clear();identity=s.matchId}
   panel.hidden=false;
   planBtn.hidden=!!(isMonster()||s.spectator||s.crossroads||s.editor||s.paused||s.phase!=='survivors');
   planning(false);board.walk40=null;
   if(follow==='active46'&&!s.crossroads&&!isMonster()&&s.movement&&board.orbit39&&!s.paused){
     const ally=s.players.find(p=>p.id===s.movement.piece&&p.controllerId!==s.controllerId&&p.role==='survivor');
     const dest=ally&&roomById(ally.position);
     if(dest)Object.assign(board.orbit39,{x:dest.x*413,y:dest.y*320,dirty:true});
   }
   for(const n of s.noises||[])if(!seen.has(n.id)){noise.set(n.roomId,s.round);seen.add(n.id)}
   refresh();
 }
 function record(type,ctx){
   if(ctx.hunter&&type==='search'){checks.set(ctx.at,ctx.round);refresh()}
   if(ctx.hunter&&type==='play-card')complete(ctx.id);
   if(ctx.kind==='barricade'&&type==='use-item')complete('barricade');
   if(ctx.kind==='axe'&&type==='use-item')complete('unbarricade');
   if(!ctx.hunter&&lessons39.some(a=>a[0]===type))complete(type);
 }
 return {clear,update,record};
};
