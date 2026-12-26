'use strict';
// A route is an ordered list of actual open edges, not just its destination.
function options24(start,end,limit,walls,graph){
 const found=[];
 function visit(path){
   const here=path.at(-1);
   if(here===end){if(path.length>1)found.push(path);return}
   if(path.length>limit)return;
   for(const to of graph[here]||[])if(!path.includes(to)&&!walls.includes([here,to].sort().join('|')))visit([...path,to]);
 }
 visit([start]);return found.sort((a,b)=>a.length-b.length);
}
function analysis24(report,graph){
 const count={},near=[],steps=new Map(report.actors.map(a=>[a.id,a.start]));
 const record=(id,room)=>{if(!room)return;const row=count[room]??={killer:0,team:0};row[id==='killer'?'killer':'team']++};
 for(const [id,room] of steps)record(id,room);
 const out=new Set();
 const frames=report.events.filter(e=>e.snapshot);
 let index=0;
 for(const [i,m] of report.routes.entries()){
   while(frames[index]?.step<=i){
     for(const h of frames[index++].snapshot.team||[])if(!h.hp||h.escaped)out.add(h.id);
   }
   for(const room of m.route.slice(1))record(m.id,room);
   steps.set(m.id,m.route.at(-1));
   const at=steps.get('killer');
   for(const [id,r] of steps)if(id!=='killer'&&!out.has(id)&&(id===m.id||m.id==='killer')&&graph[at]?.includes(r)){
     near.push({id,r,at,round:m.round});
   }
 }
 return {count,near,ready:frames.find(e=>e.snapshot.readyExit?.length),
   leaders:['gears','guards','heals','finds'].map(key=>{
    const people=report.actors.filter(a=>a.id!=='killer');
    const best=Math.max(...people.map(a=>a[key]||0));
    return {key,best,names:people.filter(a=>a[key]===best).map(a=>a.name)};
   }).filter(l=>l.best)};
}
function badges24(g){
 const {actors,outcome}=g.report,team=actors.filter(h=>h.id!=='killer'),mine=actors.filter(h=>g.mine.includes(h.id));
 const hunter=g.mine.includes('killer'),escaped=outcome?.team||[];
 const won=hunter?['monster','shared'].includes(g.winner):g.crossroads?
    escaped.some(h=>g.mine.includes(h.id)&&h.hp>0)&&g.winner!=='monster':g.winner==='survivors';
 const fair=!/покинул|отключил|сдался/i.test(g.endReason||'');
 const badges=[];
 if(fair&&won&&!hunter&&mine.length&&mine.every(h=>h.noise===0))badges.push(0);
 if(fair&&won&&!hunter&&escaped.filter(h=>h.hp>0).length===1&&escaped.some(h=>g.mine.includes(h.id)&&h.hp>0&&(h.escaped||/ключ|потайно/i.test(g.endReason))))badges.push(1);
 if(mine.some(h=>h.gears>=5)&&!team.some(h=>h.gears>0&&!mine.includes(h)))badges.push(2);
 if(mine.some(h=>h.guards>=3))badges.push(3);
 if(fair&&hunter&&won&&team.every(h=>!h.guards))badges.push(4);
 return {badges,won};
}
if(typeof module!=='undefined')module.exports={badges24,options24,analysis24};
if(typeof window!=='undefined')window.installHall=({getState,me,character,esc,isMonster,socket,doAction,reachableRooms,targets,canAct,pending,toast,sound})=>{
 const $=q=>document.querySelector(q),all=q=>Array.from(document.querySelectorAll(q));
 const game=$('#game'),board=$('#manor-map'),rooms=MANOR.rooms,room=id=>rooms.find(r=>r.id===id);
 const still=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion:reduce)').matches||$('#scene-speed').value==='off';
 const panel=document.createElement('dialog');panel.id='hall24';document.body.append(panel);
 panel.innerHTML='<header><h2></h2><button aria-label="Закрыть" type="button">Закрыть ×</button></header><section></section>';
 const body=panel.querySelector('section');
 panel.querySelector('button').onclick=()=>panel.close();
 function show(page,title,html){
   panel.dataset.page=page;panel.querySelector('h2').textContent=title;body.innerHTML=html;
   if(!panel.open)panel.showModal();panel.scrollTop=0;
 }
 function button(el,id,name,click){
   const b=document.createElement('button');b.type='button';b.id=id;b.textContent=name;b.onclick=click;el.append(b);return b;
 }
 function portrait(p){
   const art=character(p)?.portrait;
   return art?'<img class="face24" alt="" src="/assets/official/'+esc(art)+'.webp">':'';
 }
 function rememberBadges(g){
   if(!g.profile||!g.mine?.length||!g.report?.actors)return [];
   const key='hall24-earned-'+g.profile;
   const now=badges24(g).badges;
   try{
     const total=[...new Set([...JSON.parse(localStorage.getItem(key)||'[]'),...now])];
     localStorage.setItem(key,JSON.stringify(total));return total;
   }catch{return now}
 }
 const gallery=['Тише воды','Последняя надежда','Инженер','Неуловимый','Идеальная охота'];
 const desc=['Победить за выживших без шума своих героев','Сбежать единственным оставшимся в живых','Поставить пять шестерёнок одним героем','Защититься трижды за одного героя','Победить за убийцу без успешных защит команды'];
 function profile(name){
   let records=[];try{records=JSON.parse(localStorage.getItem('whisper-archive-v1')||'[]').filter(g=>g.mine?.length&&g.report?.actors)}catch{}
   const names=[...new Set(records.map(g=>g.profile))];if(!names.includes(name))name=names[0];
   const list=records.filter(g=>g.profile===name),earned=new Set(),stats=new Map();
   let wins=0;
   for(const g of list){
     const result=badges24(g);if(result.won)wins++;rememberBadges(g).forEach(i=>earned.add(i));
     for(const a of g.report.actors.filter(a=>g.mine.includes(a.id))){
       const row=stats.get(a.name)||[0,0,0,0];row[0]++;row[1]+=a.steps||0;row[2]+=a.guards||0;row[3]+=a.gears||0;stats.set(a.name,row);
     }
   }
   show('profile','Личное дело','<p>По локальному архиву этого браузера · до 30 последних партий, включая тренировочные.</p>'+
    (names.length?'<select aria-label="Имя игрока">'+names.map(n=>'<option>'+esc(n)+'</option>').join('')+'</select>':'<p>Завершите партию, чтобы открыть статистику.</p>')+
    '<p>Победы '+wins+' / '+list.length+' · Достижения '+earned.size+' / 5</p><div class="tiles24">'+gallery.map((x,i)=>'<article class="'+(earned.has(i)?'gold24':'')+'"><b>'+(earned.has(i)?'★ ':'☆ ')+x+'</b><p>'+desc[i]+'</p></article>').join('')+'</div>'+
    [...stats].map(([n,[g,s,d,r]])=>'<p><b>'+esc(n)+'</b> · партий '+g+' · шагов '+s+' · защит '+d+' · шестерёнок '+r+'</p>').join('')+
    list.map((g,i)=>'<button data-review="'+i+'">'+new Date(g.at).toLocaleDateString('ru')+' · '+g.round+' р. · '+(badges24(g).won?'Победа':'Поражение')+'</button>').join(''));
   const select=body.querySelector('select');if(select){select.value=name;select.onchange=()=>profile(select.value)}
   for(const b of body.querySelectorAll('[data-review]'))b.onclick=()=>review(list[b.dataset.review]);
 }
 function review(g,side='killer'){
   const r=g.report,{count,near,leaders,ready}=analysis24(r,MANOR.neighbors);
   const max=Math.max(1,...Object.values(count).map(c=>c[side])),labels={finds:'Поиск',guards:'Защита',heals:'Помощь',gears:'Ремонт'};
   show('report','По следам партии','<button id="switch24">Показать '+(side==='killer'?'выживших':'убийцу')+'</button> <strong>'+(side==='killer'?'Убийца':'Выжившие')+'</strong> · посещения, включая старт и проходы'+
    '<div class="heat24">'+rooms.map(r=>{const n=count[r.id]?.[side]||0;return '<button data-heat="'+r.id+'" style="left:'+r.x*100+'%;top:'+r.y*100+'%;background:rgba(193,62,18,'+(.12+.88*n/max)+')" title="'+esc(r.name)+'">'+r.code+' · '+n+'</button>'}).join('')+'</div><output id="detail24">Выберите комнату для просмотра маршрутов.</output>'+
    '<h3>В соседних комнатах · '+near.length+'</h3>'+near.slice(-5).map(v=>'<p>Р'+v.round+' · '+esc(r.actors.find(a=>a.id===v.id)?.name||'Герой')+' в '+room(v.r).code+' · убийца в '+room(v.at).code+'</p>').join('')+
    '<h3>Вклад в партию</h3>'+leaders.map(l=>'<p>'+labels[l.key]+' · '+esc(l.names.join(', '))+' · '+l.best+'</p>').join('')+
    '<p>'+(ready?'В раунде '+ready.round+' уже были выполнены условия выхода. Побег проверяется в начале раунда.':'В записи нет момента с выполненными условиями выхода.')+'</p>'+
    r.events.filter(e=>e.review?.text).slice(-5).map(e=>'<p>Р'+e.round+' · '+esc(e.review.text)+'</p>').join('')+
    Object.entries(r.outcome?.remaining||{}).map(([k,v])=>'<details><summary>'+(k==='search'?'Поиск':'Экипировка')+' · осталось '+v.length+'</summary>'+esc(v.join(' · '))+'</details>').join(''));
   $('#switch24').onclick=()=>review(g,side==='killer'?'team':'killer');
   for(const b of all('[data-heat]'))b.onclick=()=>{
     const id=b.dataset.heat;
     $('#detail24').textContent=room(id).name+' · '+(r.routes.filter(m=>(side==='killer')===(m.id==='killer')&&m.route.includes(id)).map(m=>'Р'+m.round+' '+m.route.map(k=>room(k).code).join(' → ')).join(' / ')||'Нет перемещений');
   };
   button(body,'back24','К профилю',()=>profile(g.profile));
 }
 $('#player-name').after(button(document.createDocumentFragment(),'profile24','Профиль и достижения',()=>profile($('#player-name').value)));
 const reportBtn=button($('#ending .more-tools'),'review24','Карта партии',()=>review(getState()));
 const lens=button($('#map-frame .map-tools'),'lens24','Комната',()=>inspect(isMonster()?getState().killerPosition:me()?.position||'k1'));
 lens.className='map-zoom';lens.title='Двойной щелчок по комнате открывает крупный план';
 const notes={repair:'Иду ремонтировать',ammo:'Нужны патроны',reserve:'Оставьте мне',meet:'Встречаемся',remove:'Сниму баррикаду'};
 const signals=new Map();
 function paintSignals(){
   all('.flag24').forEach(n=>n.remove());
   const rows=new Map();
   for(const [name,v] of signals){
     const n=document.createElement('span'),r=room(v.id);n.className='flag24';
     const i=rows.get(v.id)||0;rows.set(v.id,i+1);
     n.textContent=name+' · '+notes[v.kind];n.style.cssText='left:'+r.x*100+'%;top:calc('+r.y*100+'% + '+(17+i*17)+'px)';
     board.append(n);
   }
 }
 socket.on('team-signal',d=>{
   if(d.plan34)return;
   const s=getState();if(!s||s.status!=='playing'||s.crossroads||isMonster()||s.spectator||!room(d?.path?.at(-1)))return;
   if(d.kind==='cancel')signals.delete(d.sender);
   else if(notes[d.kind])signals.set(d.sender,{kind:d.kind,id:d.path.at(-1)});
   paintSignals();
 });
 function paths(id){
   const s=getState(),p=me();
   if(!p||s.spectator||isMonster()||s.phase!=='survivors'||!canAct()||s.pendingSearch||s.pendingAttack||pending()&&pending().type!=='move')return [];
   return options24(p.position,id,p.character==='william'?3:2,s.barricades,MANOR.neighbors);
 }
 function explain(path){
   const r=room(path.at(-1));
   return path.map(k=>room(k).code).join(' → ')+' · шагов '+(path.length-1)+' · '+(path.length===4&&!getState().flare?'▲ Шум':'тихо')+' · основное действие'+(r.search?' · здесь есть поиск':'');
 }
 function inspect(id){
   const s=getState(),r=room(id);if(!r||s.status!=='playing')return;
   const people=s.players.filter(p=>p.position===id&&p.hp!==0&&!p.escaped);
   const routes=paths(id);
   const marks=Object.keys(s.floorMarks?.[id]||{}).map(k=>({blood:'Следы крови',wood:'Щепки',drawer:'Открытый шкаф',steps:'Следы',fight:'Бой',shell:'Гильза',lamp:'Разбитая лампа',chair:'Опрокинутая мебель'})[k]).filter(Boolean);
   const canSignal=!isMonster()&&!s.spectator&&!s.crossroads;
   const actions=!s.spectator&&me()?.position===id?all('#actions button[data-action]:enabled').filter(n=>['repair','search','clear-fear','secret-step','unbarricade','use-special'].includes(n.dataset.action)):[];
   show('room',r.code+' · '+r.name,'<div class="detail24"><canvas width="840" height="420"></canvas></div><div class="row24">'+people.map(p=>'<span>'+portrait(p)+esc(p.characterName)+'</span>').join('')+'</div><p>'+esc(marks.join(' · '))+'</p><div id="near24"></div><div id="paths24"></div><div id="calls24"></div><div id="do24"></div>');
   panel.dataset.room=id;
   const events=s.roomJournal?.[id]||[];
   if(events.length){
     const names={blood:'Ранение',wood:'Разбита баррикада',drawer:'Поиск',steps:'Проход',fight:'Стычка',shell:'Выстрел',lamp:'Разбита лампа',chair:'Перевёрнут стул',repair:'Ремонт'};
     const timeline=document.createElement('details');timeline.className='history32';
     timeline.innerHTML='<summary>История комнаты · '+events.length+'</summary><ol>'+
       events.map(e=>'<li>Раунд '+e.round+' · '+esc(names[e.kind]||e.kind)+(e.count>1?' ×'+e.count:'')+'</li>').join('')+'</ol>';
     body.querySelector('.detail24').after(timeline);
   }
   if(!isMonster()&&!s.spectator&&['k1','z5','s1'].includes(id)){
     const list=document.createElement('section');list.className='check26';
     list.innerHTML=window.exit26(s,me(),id,esc);
     body.querySelector('.detail24').after(list);
   }
   const canvas=body.querySelector('canvas'),ctx=canvas.getContext('2d');
   const crop=img=>{
     if(!img.width)return;
     const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
     const dx=Math.min(.45,Math.max(.26,r.w*1.25)),dy=dx*w/h/2;
     ctx.drawImage(img,Math.max(0,Math.min(1-dx,r.x-dx/2))*w,Math.max(0,Math.min(1-dy,r.y-dy/2))*h,dx*w,dy*h,0,0,840,420);
   };
   const img=board.querySelector('.board-image');
   if(img.complete&&img.naturalWidth)crop(img);
   if(board.classList.contains('volume'))board.dispatchEvent(new CustomEvent('photo24',{detail:{ctx,x:r.x,y:r.y,width:Math.max(.26,r.w*1.25)}}));
   for(const to of MANOR.neighbors[id]){
     const closed=s.barricades.includes([id,to].sort().join('|'));
     button($('#near24'),'',(closed?'▥ ':'')+room(to).code+' '+room(to).name,()=>inspect(to)).title=closed?'Баррикада · посмотреть комнату':'Посмотреть комнату';
   }
   for(const path of routes)button($('#paths24'),'','Идти · '+explain(path),()=>{
     if(getState()!==s||!paths(id).some(x=>x.join()===path.join()))return panel.close();
     panel.close();doAction('move',{roomId:id,route:path});
   });
   if(isMonster()&&reachableRooms().includes(id)&&!pending())button($('#paths24'),'','Переместиться · 1 действие',()=>{panel.close();doAction('move',{roomId:id})});
   if(canSignal){
     $('#calls24').innerHTML='<h3>Сообщить команде до конца раунда</h3>';
     for(const [kind,name] of Object.entries({...notes,cancel:'Снять метку'})){
       button($('#calls24'),'',name,()=>socket.timeout(4000).emit('team-signal',{kind,path:[id]},(err,v)=>{
         if(err||!v?.ok){toast(v?.error||'Нет связи');return}
         panel.close();
       }));
     }
   }
   for(const n of actions)button($('#do24'),'',n.innerText.split('\n')[0],()=>{panel.close();if(n.isConnected)n.click()});
 }
 let delayed;
 function roomClick(e){
   if(e.defaultPrevented||!e.isTrusted||!e.detail||e.button!==0||pending()||board.classList.contains('tracking21')||$('#team-tools').open)return false;
   const id=e.target.closest('[data-room]')?.dataset.room;
   if(!id||getState()?.status!=='playing')return false;
   if(delayed?.id===id){
     clearTimeout(delayed.timer);delayed=null;inspect(id);return true;
   }
   if(delayed){clearTimeout(delayed.timer);delayed=null}
   const node=e.target.closest('[data-room]'),s=getState();
   delayed={id,timer:setTimeout(()=>{delayed=null;if(s===getState()&&node.isConnected&&!pending()&&!panel.open)node.click()},260)};
   return true;
 }
 const hint=document.createElement('output');hint.id='cost24';hint.hidden=true;$('#map-viewport').after(hint);
 board.addEventListener('pointerover',e=>{
   const id=e.target.closest('.map-room')?.dataset.room;
   const list=id?paths(id):[];
   hint.hidden=!list.length;
   if(list.length)hint.textContent=explain(list[0])+(list.length>1?' · вариантов '+list.length+' (двойной щелчок)':'');
 });
 board.addEventListener('pointerleave',()=>hint.hidden=true);
 let drag;
 const cardSelector='.inventory-object .item-card,.killer-card,#actions .action-btn[data-action]';
 const palm=document.createElement('section');palm.id='palm24';palm.hidden=true;game.append(palm);
 const handBtn=button($('#map-frame .map-tools'),'hand24','Карты',()=>toggle(palm.hidden));handBtn.className='map-zoom';
 const proxy=new WeakMap();
 function toggle(on){
   palm.hidden=!on;handBtn.setAttribute('aria-expanded',String(on));palm.replaceChildren();
   if(on)deal();
 }
 function deal(){
   if(palm.hidden)return;
   palm.replaceChildren();button(palm,'pack24','Свернуть ×',()=>toggle(false));
   const strip=document.createElement('div');palm.append(strip);
   const list=all('#actions .action-btn[data-action],#inventory .inventory-object .item-card,#killer-hand .killer-card');
   if(!list.length)strip.textContent='Сейчас нет доступных карт.';
   for(const [i,n] of list.entries()){
     const b=button(strip,'','',()=>{
       if(!n.isConnected)return;toggle(false);
       if(n.matches('.item-card'))n.querySelector('.inspect-item')?.click();else n.click();
     });
     b.className='palmCard24';b.style.setProperty('--tilt',Math.min(10,Math.max(-10,(i-(list.length-1)/2)*3))+'deg');
     const art=n.querySelector('.art23,.item-art,svg')?.cloneNode(true);
     if(art){art.removeAttribute('id');b.append(art)}
     const label=document.createElement('strong');
     label.textContent=n.querySelector('strong')?.textContent||Array.from(n.querySelector('span')?.childNodes||[]).filter(v=>v.nodeType===3).map(v=>v.textContent).join('')||n.innerText;
     b.append(label);
     const small=document.createElement('small');small.textContent=n.querySelector('.card-reason,.card-kind,small')?.textContent||'';
     if(n.querySelector('.noise-warning'))label.prepend('▲ ');
     b.append(small);
     b.source25=n;
      if(n.dataset.action)b.dataset.preview25=n.dataset.action;
      const uid=n.dataset.pointerItem||n.querySelector('[data-pointer-item]')?.dataset.pointerItem||n.closest('[data-drag]')?.dataset.drag;
      if(uid)b.dataset.pointerItem=uid;
      b.disabled=!!n.disabled;b.draggable=!b.disabled;proxy.set(b,n);
   }
 }
 new MutationObserver(deal).observe($('.action-panel'),{childList:true,subtree:true});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.open)toggle(false)});
 function source(e){return proxy.get(e.target.closest('.palmCard24'))||e.target.closest(cardSelector)}
 function cancel(){
   if(drag?.node.isConnected&&!still())drag.node.animate([{translate:'0 -8px'},{translate:'0 0'}],{duration:190});
   dragHint.hidden=true;unmark();
   drag=null;all('.target24').forEach(n=>n.classList.remove('target24'));
 }
 function fan(){
   for(const selector of ['.inventory-object .item-card','.killer-card','#actions .action-btn[data-action]']){
     const list=all(selector);
     list.forEach((node,i)=>{
       node.style.setProperty('--tilt24',Math.max(-5,Math.min(5,(i-(list.length-1)/2)*1.6))+'deg');
       node.draggable=!node.disabled;
     });
   }
 }
 new MutationObserver(fan).observe($('.action-panel'),{childList:true,subtree:true});
 game.addEventListener('keydown',e=>{
   if(e.key!==' '||!e.shiftKey||e.repeat)return;
   const node=source(e);if(!node)return;
   e.preventDefault();e.stopPropagation();
   node.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));
 },true);
 game.addEventListener('contextmenu',e=>{
   const card=source(e);if(!card)return;
   e.preventDefault();e.stopPropagation();
   if(card.matches('.item-card')&&card.querySelector('.inspect-item'))return card.querySelector('.inspect-item').click();
   show('card',card.querySelector('strong')?.textContent||'Действие','<div class="zoom24">'+card.innerHTML+'</div>');
 },true);
 function drops(node){
   const result=new Map(),s=getState();if(!s||s.status!=='playing'||s.spectator||node.disabled||pending()||s.paused)return result;
   const add=(selector,fn)=>all(selector).forEach(n=>result.set(n,fn));
   const byRoom=(id,fn)=>{
     add('.map-room[data-room="'+CSS.escape(id)+'"]',fn);
     if(board.orbit39)add('#layer39.orbit [data-place="'+CSS.escape(id)+'"]',fn);
   };
   const actor=me();if(!actor)return result;
   if(node.matches('.item-card')){
     const parent=node.closest('.inventory-object');
     for(const n of parent.querySelectorAll('[data-give]:enabled')){
       const id=CSS.escape(n.dataset.recipient);
       add('[data-team-hero="'+id+'"],.map-room [data-piece="'+id+'"],[data-hero="'+id+'"],[data-seat33="'+id+'"]',()=>n.click());
     }
     const use=parent.querySelector('[data-item]:enabled');
     if(use){
       const item=actor.inventory.find(c=>c.uid===use.dataset.item);
       if(['adrenaline','barricade','axe','whiskey'].includes(item?.kind)){
         for(const id of targets({type:'use-item',itemId:item.uid}))byRoom(id,()=>doAction('use-item',{roomId:id,itemId:item.uid}));
       }else if(item?.kind==='bandage'){
          for(const h of s.players.filter(h=>h.role==='survivor'&&h.hp===1&&h.position===actor.position&&!h.escaped)){
            const id=CSS.escape(h.id);
            add('[data-team-hero="'+id+'"],.map-room [data-piece="'+id+'"],[data-hero="'+id+'"],[data-seat33="'+id+'"]',()=>doAction('use-item',{itemId:item.uid,targetId:h.id}));
          }
          byRoom(actor.position,()=>use.click());
        }else byRoom(actor.position,()=>use.click());
     }
   }else if(node.dataset.card){
     const c=s.hand.find(v=>v.uid===node.dataset.card);
     if(!c||s.pendingHandDiscard)return result;
     if(['pursuit','vanish','fatal','threat','block','frenzy','roar','wild','fleeting','methodical'].includes(c.kind)){
       for(const id of targets({type:'play-card',cardId:c.uid,step:'first'}))byRoom(id,()=>{
         node.click();if(c.cost&&pending()?.cardId===c.uid){pending().drop24=id;toast('Выбрано '+room(id).code+' · подтвердите оплату');return}if(pending()?.cardId===c.uid&&reachableRooms().includes(id))$('.map-room[data-room="'+id+'"]').click();
       });
     }else byRoom(actor.position,()=>node.click());
   }else if(['move','unbarricade','escape'].includes(node.dataset.action)){
     const type=node.dataset.action;
     for(const id of targets({type}))byRoom(id,()=>doAction(type,{roomId:id}));
   }else if(['search','repair','clear-fear','secret-step','use-special'].includes(node.dataset.action))byRoom(actor.position,()=>node.click());
   for(const [target,fn] of [...result]){
     if(target.dataset.seat33)add('#round49 [data-hero49="'+CSS.escape(target.dataset.seat33)+'"]',fn);
   }
   return result;
 }
 const dragHint=document.createElement('div');
 dragHint.className='drag31';dragHint.hidden=true;document.body.append(dragHint);
 function unmark(){all('.preview31,.over31').forEach(n=>n.classList.remove('preview31','over31'))}
 function describeTargets(list){
   const names=new Set();
   for(const n of list.keys()){
     const site=n.dataset.room||n.dataset.place;
     if(site)names.add(room(site).code+' · '+room(site).name);
     else{
       const p=getState().players.find(h=>h.id===(n.dataset.hero||n.dataset.teamHero||n.dataset.piece||n.dataset.hero49||n.dataset.seat33));
       if(p)names.add(p.characterName);
     }
   }
   return [...names].join(', ');
 }
 function inspectTargets(node){
   if(!node.closest('.inventory-object'))return '';
   const list=drops(node),names=describeTargets(list);
   if(names)return 'Цели для применения или передачи сейчас — '+names;
   const obj=me()?.inventory?.find(c=>c.uid===node.dataset.pointerItem);
   return obj?.action==='defense'?'Защита доступна при столкновении.':
     obj?.action==='passive'?'Действует автоматически при выполнении условий.':'Сейчас нет доступных целей.';
 }
 function preview(e){
   if(drag)return;
   const n=source(e);if(!n||n.contains(e.relatedTarget))return;
   unmark();drops(n).forEach((_,target)=>target.classList.add('preview31'));
 }
 for(const evt of ['pointerover','focusin'])game.addEventListener(evt,preview);
 for(const evt of ['pointerout','focusout'])game.addEventListener(evt,e=>{
   if(!drag&&source(e)&&!source(e).contains(e.relatedTarget))unmark();
 });
 game.addEventListener('dragstart',e=>{
   unmark();
   const node=source(e);if(!node)return;
   const list=drops(node);if(!list.size){e.preventDefault();return}
   drag={node,list,state:getState()};e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','Карта');
   list.forEach((_,n)=>n.classList.add('target24'));
   dragHint.textContent='Перетащите на подсвеченную цель · '+new Set([...list.keys()].map(n=>n.dataset.room||n.dataset.place||n.dataset.hero||n.dataset.teamHero||n.dataset.piece||n.dataset.hero49||n.dataset.seat33)).size;
   dragHint.hidden=false;
   // Keep the board within reach when the hand starts below the fold.
   if([...list.keys()].some(n=>n.dataset.room)){
     const rect=board.getBoundingClientRect();
     if(rect.top<0||rect.bottom>innerHeight)requestAnimationFrame(()=>{
       if(drag?.node===node)board.scrollIntoView({block:'center',behavior:'instant'});
     });
   }
 });
 function target(e){let n=e.target;while(n&&drag){if(drag.list.has(n))return drag.list.get(n);n=n.parentElement}}
 game.addEventListener('dragover',e=>{
   if(!drag)return;
   const n=e.target.closest('.target24');
   if(n===drag.over&&drag.over!==undefined){if(n)e.preventDefault();return}
   drag.over?.classList.remove('over31');drag.over=n;
   if(!n||!target(e)){dragHint.textContent='Отпустите вне цели для отмены';return}
   e.preventDefault();n.classList.add('over31');
   dragHint.textContent='Цель · '+describeTargets(new Map([[n,true]]));
 });
 game.addEventListener('drop',e=>{
   if(!drag)return;if(e.defaultPrevented){cancel();return}e.preventDefault();
   const fn=target(e),ok=drag.node.isConnected&&drag.state===getState()&&!pending();cancel();if(ok&&fn){toggle(false);fn()}
 });
 document.addEventListener('dragend',cancel);
 const mix=$('#mix22');
 mix.insertAdjacentHTML('beforeend','<label><input id="intro24" type="checkbox"> Вступление</label><label><input id="hunter24" type="checkbox"> Звуки убийцы</label><label>Диалоги <input type="range" min="0" max="100" id="talk24" aria-label="Громкость диалогов"></label>');
 for(const id of ['intro24','hunter24','talk24']){
   const n=$('#'+id),val=localStorage.getItem(id);
   if(n.type==='range')n.value=val??55;else n.checked=val!=='0';
   n.oninput=()=>{localStorage.setItem(id,n.type==='range'?n.value:Number(n.checked));levels()};
 }
 const cast=["johnson","marco","william","sofia","anna"],script=[["Держи, пригодится.","Спасибо, выручаешь.","Я помогу, потерпи.","Уже легче, спасибо.","Ты здесь?","Да, я рядом."],["Возьми, это тебе.","Спасибо, друг.","Дай перевяжу.","Спасибо за помощь.","Всё в порядке?","Пока да."],["Лови!","То, что нужно!","Держись!","Спасибо тебе!","Ты как?","Живой!"],["Возьми это.","Пригодится, спасибо.","Не двигайся.","Полегчало.","Ты в порядке?","Да, идём."],["Держи!","Спасибо большое.","Я помогу.","Уже лучше.","Ты тут?","Да, тут."]];
 const voice=new Audio(),hunter=new Audio();
 let lineTimer,lastLine=0,lastHunter=-Infinity,previousLine='',lastScene='',introMotion;
 function levels(){
   const base=sound.enabled&&!document.hidden?1:0;
   voice.volume=base*$('#talk24').value/100;const s=getState();
   hunter.volume=base*sound.effectsVolume/100*(s?.pendingAttack?.19:({ghost:.26,butcher:.22,maniac:.24})[s?.killerCharacter]||.25);
   hunter.playbackRate=({ghost:.88,butcher:1.04,maniac:.95})[s?.killerCharacter]||1;
   if(!base||!$('#talk22').checked||!voice.volume)voice.pause();
   if(!base||!$('#hunter24').checked)hunter.pause();
 }
 const line=document.createElement('span');line.id='speech24';line.hidden=true;$('#map-frame').append(line);
 function silence(){
   clearTimeout(lineTimer);voice.onended=null;voice.pause();hunter.pause();line.hidden=true;
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()});
 for(const id of ['#mix-effects','#sound-btn','#talk22','#captions22'])$(id).addEventListener(id==='#sound-btn'?'click':'input',()=>{
   levels();if(!$('#captions22').checked)line.hidden=true;
 });
 const responses=[["Вот что завалялось","Крепкая штука","Это ещё послужит","В дело пойдёт","Не успел я","Помянем потом","Одним меньше","Держимся за своих","Выстоял","Крепко стою","Не пробил","Удар выдержал","Связка полная","Пятый на месте","Ключи собраны","Все пять здесь","Выход близко","Ещё немного работы","На финишной прямой","Дотянем до двери","Остался рывок"],["Смотрите, целое","Как вовремя","Возьму с собой","Полезная находка","Я опоздал","Уже не помочь","Не уберёг","Как же так","Я в порядке","Только царапина","Меня не задело","Можно выдохнуть","Пятый ключ у нас","Собрали комплект","Пять, всё верно","Больше не ищем ключи","Почти у цели","Дышите ровно","Ещё один шаг","Выберемся вместе","Не отставайте"],["Ух ты, беру","Гляньте сюда","Вот так повезло","Это мне пригодится","Только не это","Мы теряем своих","Какой кошмар","Нас всё меньше","Ушёл от удара","Мимо меня","Ха, обошлось","Вот это поворот","Пять, я проверил","Вот и последний","Все ключи в сборе","Есть пятый","Уже почти там","Давайте быстрее","Рванём к выходу","Налегке до двери","Ещё чуть-чуть"],["Есть зацепка","Беру улику","Нашла кое-что","Это оставим","Мы потеряли бойца","Слишком поздно","Запомним это место","Сомкните ряды","Удар отбит","Защита сработала","Я на ногах","Всё под контролем","Комплект собран","Ключей ровно пять","Последний найден","Связка готова","До выхода немного","Близко, осторожно","Не теряем темп","По плану, вперёд","Почти выбрались"],["Что тут у нас","Ой, нашла","Спрячу пока","Заберу на удачу","Это моя вина","Я не верю","Нам будет вас не хватать","Здесь стало тише","Я цела","Меня пронесло","Отбилась","Даже не верится","У нас все пять","Последний ключик","Пятый, слышите","Все ключи наши","Почти на воле","Я уже вижу выход","Только бы успеть","Скоро домой","Мы так близко"]];
 const rotation=new Map();
 const short37={"anna":["Ключ!","Мне больно…","Он здесь!","Помощь близко!"],"sofia":["Ключ у меня.","Меня задело.","Назад!","Я слышу сирену."],"william":["Есть ключ!","Я ранен!","Бежим!","За нами едут!"],"marco":["Вот и ключ.","Нужна повязка.","Осторожно!","Нас услышали!"],"johnson":["Нашёл ключ.","Зацепило…","Берегись!","Уже близко."]};
 const more37=[["Есть находка!","Заберу это.","Механизм ожил.","Ещё шестерёнка!","Нужны патроны.","Спасибо за помощь.","Проход закрыт.","Путь свободен.","Тайный ход!","Уже лучше.","К выходу!","Осталась одна!"],["Что-то есть.","Пригодится.","Почти готово.","Есть контакт!","Патроны есть?","Спасибо, друг.","Доски на месте.","Можно пройти.","Сюда, скорее.","Полегчало.","Пора уходить.","Ещё одна нужна."],["Ого!","Беру с собой.","Заработало!","Так, крутим.","Нужны патроны!","Спасибо тебе!","Закрыто!","Готово, идём!","Тут проход!","Я в порядке.","Бежим к двери!","Ещё одну!"],["Смотри-ка.","Оставлю себе.","Сигнал пошёл.","Всё по плану.","Дайте патроны.","Спасибо.","Здесь не пройдут.","Проход открыт.","За мной.","Стало легче.","На выход!","Осталась одна."],["Нашла!","Это мне нужно.","Нас услышат!","Вроде держится.","Где патроны?","Ты меня спас!","Я закрыла.","Теперь пройдём.","Тайная дверь!","Уже не болит.","К двери, живо!","Последняя осталась!"]];
 function react(old,s,events){
   if(old.editor||isMonster()||s.crossroads||s.pendingAttack||s.status!=='playing'||!$('#talk24').valueAsNumber||
     !$('#talk22').checked&&!$('#captions22').checked)return false;
   const before=h=>old.players.find(p=>p.id===h.id);
   const alive=s.players.filter(p=>p.role==='survivor'&&p.hp&&!p.escaped);
   const injured=alive.find(p=>p.hp<before(p)?.hp);
   const alarm=alive.find(p=>s.killerPosition&&p.position===s.killerPosition&&before(p)?.position!==old.killerPosition);
   const lost=s.players.some(p=>p.role==='survivor'&&!p.hp&&before(p)?.hp);
   const defended=events.some(e=>e.sound==='combat')&&s.lastCombat?.defended;
   const keys=s.keysFound>=s.keysRequired&&old.keysFound<s.keysRequired;
   const close=s.radio?.progress>=4&&old.radio?.progress<4||s.radio?.countdown===1&&old.radio?.countdown!==1;
   const find=old.pendingSearch&&!s.pendingSearch&&alive.find(p=>p.inventory.some(c=>c.uid===old.pendingSearch.uid));
   if(lastLine>Date.now()||document.hidden||s.spectator)return false;
   const gain=alive.find(p=>p.inventory?.some(c=>['map','ammo'].includes(c.kind)&&!before(p)?.inventory?.some(a=>a.uid===c.uid)));
   const key=s.keysFound>old.keysFound,radio=s.radio?.complete&&!old.radio?.complete;
   const finalGear46=s.radio.progress===4&&old.radio.progress<4;
   const discovered46=gain?.inventory.find(c=>c.kind==='map'&&!before(gain)?.inventory.some(a=>a.uid===c.uid));
   const action46=events.find(e=>e.actorId&&['build','break','axe','secret-step','heal','repair'].includes(e.sound));
   if(!action46&&!lost&&!defended&&!keys&&!close&&!find&&!gain&&!key&&!radio&&!injured&&!alarm)return false;
   const h=injured||alarm||(defended&&alive.find(p=>p.id===old.pendingAttack?.currentTargetId))||gain||find||alive.find(p=>p.id===action46?.actorId)||alive.find(p=>p.id===old.youId)||alive[0];
   const i=cast.indexOf(h?.character);if(i<0)return false;
   const start=lost?4:defended?8:keys?12:close?16:0;
   const k=i+'-'+start,slot=rotation.get(k)??Math.floor(Math.random()*(start===16?5:4));
   rotation.set(k,(slot+1)%(start===16?5:4));
   clearTimeout(lineTimer);voice.onended=null;voice.pause();lastLine=Date.now()+5500;
   let clip=22+start+slot,caption=responses[i][start+slot];
   const event=injured?'hurt':alarm?'alarm':lost||defended||keys?'':radio?'signal':s.radio?.countdown===1&&close?'last':key?'key':gain?'gear':'';
   if(event){
     const choices={hurt:[1],alarm:[2],key:[0,4],gear:[5,4,22,25],signal:[3,7],last:[3,38,42]}[event];
     const tag=h.character+event,j=rotation.get(tag)||0;
     clip=choices[j];rotation.set(tag,(j+1)%choices.length);
     caption=clip<4?short37[h.character][clip]:clip<16?more37[i][clip-4]:responses[i][clip-22];
   }
   if(!injured&&!alarm&&!lost&&!defended&&!keys&&!radio){
     const slot46=finalGear46?15:discovered46?12:key?0:({build:10,break:11,axe:11,'secret-step':12,heal:13,repair:7})[action46?.sound];
     if(slot46!=null){
       clip=discovered46&&!finalGear46?5:slot46;
       caption=(discovered46&&!finalGear46?'План здания · ':'')+(clip<4?short37[h.character][clip]:more37[i][clip-4]);
     }
   }
   line.textContent=h.characterName+' · «'+caption+'»';
   line.hidden=!$('#captions22').checked;
   lineTimer=setTimeout(()=>line.hidden=true,3200);
   if(voice.volume&&$('#talk22').checked){
     voice.src='/assets/voices/'+h.character+clip+'.wav';
     voice.play().catch(()=>{});
   }
   return true;
 }
 const replies28=[["Патронов не хватает","У меня есть запас","Прикройте меня","Держу проход","Слышите шаги","Тихо, я рядом"],["Нужны патроны","Я поделюсь","Мне нужна помощь","Я с тобой","Он совсем близко","Дыши ровнее"],["Чем заряжать будем","Патроны у меня","Сможешь прикрыть","Да, я здесь","Он уже рядом","Без паники"],["Мне нужны патроны","Могу дать патроны","Прикройте спину","Я прикрою","Он близко","Тише, без шума"],["У меня нет патронов","У меня есть патроны","Побудь со мной","Я тебя не брошу","Слышишь, он рядом","Не двигайся"]];
 function conversation(old,s,events){
   if(!old||old.status!=='playing'||old.matchId!==s.matchId||s.spectator||s.editor||document.hidden)return false;
   levels();
   if($('#hunter24').checked&&hunter.volume&&performance.now()-lastHunter>10000&&
     (s.phase==='monster'&&old.phase!=='monster'||s.pendingAttack&&!old.pendingAttack||isMonster()&&s.movement?.piece==='killer'||s.killerPosition&&!old.killerPosition)){
     const i=['ghost','butcher','maniac'].indexOf(s.killerCharacter);
     if(i>=0){lastHunter=performance.now();hunter.src='/assets/hunt24-'+i+'.wav';hunter.play().catch(()=>{})}
   }
   // Chain only recorded lines belonging to heroes in the same visible room.
   if(!isMonster()&&!s.crossroads&&!s.paused&&!s.pendingAttack&&lastLine<Date.now()&&
      ($('#talk22').checked||$('#captions22').checked)&&!old.editor){
     const heroes=s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped&&h.position);
     const alarm=s.killerPosition&&s.killerPosition!==old.killerPosition&&heroes.find(h=>h.position===s.killerPosition);
     const final=s.radio?.countdown===1&&old.radio?.countdown!==1;
     const near=s.radio?.progress===4&&old.radio?.progress!==4;
     const a=alarm||((final||near)&&heroes.find(h=>heroes.some(b=>b!==h&&b.position===h.position)));
     const b=a&&heroes.find(h=>h!==a&&h.position===a.position);
     if(a&&b){
       const lines57=alarm?[47,48]:final?[3,14]:[15,46];
       const subtitle57=(h,n)=>n>=43?replies28[cast.indexOf(h.character)][n-43]:n<4?short37[h.character][n]:more37[cast.indexOf(h.character)][n-4];
       lastLine=Date.now()+12000;
       const play57=(h,i)=>{
         clearTimeout(lineTimer);voice.onended=null;voice.pause();
         const current=getState();
         if(document.hidden||current?.matchId!==s.matchId||current.status!=='playing'||current.pendingAttack||current.paused||
            current.crossroads||current.controllerId!==s.controllerId||!current.players.some(p=>p.id===h.id&&p.hp&&p.position===a.position&&!p.escaped)){
           line.hidden=true;return;
         }
         const clip=lines57[i];
         line.textContent=h.characterName+' · «'+subtitle57(h,clip)+'»';line.hidden=!$('#captions22').checked;
         const next=()=>{clearTimeout(lineTimer);voice.onended=null;if(i===0)play57(b,1);else line.hidden=true};
         lineTimer=setTimeout(next,3100);
         if(voice.volume&&$('#talk22').checked){
           voice.src='/assets/voices/'+h.character+clip+'.wav';
           voice.onended=()=>{clearTimeout(lineTimer);lineTimer=setTimeout(next,290)};
           voice.play().catch(()=>{});
         }
       };
       play57(a,0);return true;
     }
   }
   if(react(old,s,events))return true;
   if(isMonster()||s.crossroads||s.pendingAttack||lastLine>Date.now()||s.phase!=='survivors')return false;
   const roster=s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped);
   const get=id=>roster.find(h=>h.id===id),prior=p=>old.players.find(h=>h.id===p.id);
   const event=events.find(e=>e.actorId&&['exchange','heal'].includes(e.sound));
   const a=get(event?.actorId||s.movement?.piece);if(!a)return false;
   const partners=roster.filter(h=>h!==a&&a.position===h.position&&prior(h));
   const slot=event?.sound==='exchange'?0:event?2:4;
   const b=partners.find(h=>slot===0?h.inventory?.some(c=>!prior(h).inventory?.some(i=>i.uid===c.uid)):slot===2?prior(h).hp<h.hp:prior(a)?.position!==a.position);
   if(!b||previousLine===a.id+b.id+slot||!$('#talk24').valueAsNumber||!$('#talk22').checked&&!$('#captions22').checked)return false;
   previousLine=a.id+b.id+slot;lastLine=Date.now()+14000;
   const has=(p,k)=>p.inventory.some(c=>c.kind===k);
   const variation=slot!==4?null:has(a,'revolver')&&!has(a,'ammo')&&has(b,'ammo')?0:
     s.killerPosition&&MANOR.neighbors[a.position]?.includes(s.killerPosition)?4:a.hp===1||a.fear?2:null;
   function say(h,j){
     const idx=cast.indexOf(h.character);if(idx<0)return;
     line.textContent=h.characterName+' · «'+(variation===null?script[idx][j]:replies28[idx][variation+j-slot])+'»';line.hidden=!$('#captions22').checked;
     clearTimeout(lineTimer);
     const advance=()=>{clearTimeout(lineTimer);voice.onended=null;if(j===slot)say(b,j+1);else line.hidden=true};
     if(voice.volume&&$('#talk22').checked){
       voice.src='/assets/voices/'+h.character+(variation===null?j+16:43+variation+j-slot)+'.wav';
       voice.onended=()=>{clearTimeout(lineTimer);lineTimer=setTimeout(advance,340)};
       voice.play().catch(()=>{});
     }
     lineTimer=setTimeout(advance,2700);
   }
   say(a,slot);return true;
 }
 const clash=document.createElement('section');clash.id='clash24';clash.hidden=true;$('#actions').before(clash);
 let lastRoll,frameTimer;
 function combat(s,events){
   const attack=s.pendingAttack;
   if(events.some(e=>e.sound==='combat')&&s.lastCombat){
     lastRoll=s.lastCombat;clearTimeout(frameTimer);
     frameTimer=setTimeout(()=>{lastRoll=null;if(!getState()?.pendingAttack)clash.hidden=true},7200);
   }
   const result=lastRoll;
   const opponent=s.players.find(h=>h.role==='monster');
   const hero=s.players.find(h=>h.id===attack?.currentTargetId)||s.players.find(h=>h.name===result?.target||h.characterName===result?.target);
   if((!attack&&!result)||!opponent){clash.hidden=true;return}
   clash.hidden=false;
   clash.innerHTML='<div class="duo24"><div>'+(hero?portrait(hero):'')+esc(attack?.targetNames?.[0]||result?.target||'')+'</div><b>⚔ '+s.killerStrength+'</b><div>'+portrait(opponent)+esc(s.killerName)+'</div></div>';
   const pick=all('#actions [data-action^="defense:"],#actions [data-action="resolve-attack"]');
   if(attack&&pick.length){
     const row=document.createElement('div');clash.append(row);
     for(const n of pick)button(row,'',n.querySelector('span')?.firstChild?.textContent||n.innerText,()=>{
       if(!n.isConnected||n.disabled)return;
       row.querySelectorAll('button').forEach(b=>b.disabled=true);n.click();
       setTimeout(()=>row.querySelectorAll('button').forEach(b=>b.disabled=false),1600);
     });
   }
   if(result){
     const part=document.createElement('div');part.className='roll24';clash.append(part);
     const values=result.dice||[],sum=values.reduce((a,b)=>a+b,0);
     const bonus=result.total-sum;
     const die=v=>'<i>'+[v,1,0,2,1,0].map((x,i)=>'<em style="--n:'+i+'">'+x+'</em>').join('')+'</i>';
     const mods=[['Навык',result.skill],['Укрытие',result.shelter],['Капкан',result.trapBonus]];
     mods.push([result.used?.join(' + ')||'Бонус',bonus-mods.reduce((n,[,x])=>n+(x||0),0)]);
     part.innerHTML='<strong>'+esc(result.target)+'</strong><div>'+values.map(die).join('')+'</div>'+
       mods.filter(([,v])=>v).map(([m,v],i)=>'<span style="--i:'+i+'">'+esc(m)+' +'+v+' </span>').join('')+
       '<b>'+result.total+' / '+result.strength+' · '+(result.defended?'Атака отражена':'Защита не удалась')+'</b>';
     const skip=()=>part.getAnimations({subtree:true}).forEach(a=>a.finish());
     if(still()||!events.some(e=>e.sound==='combat'))part.classList.add('instant24');
     else{button(part,'','Сразу',skip);button(part,'','×2',()=>part.getAnimations({subtree:true}).forEach(a=>a.playbackRate=2))}
   }
 }
 const opening=document.createElement('aside');opening.id='opening24';opening.hidden=true;$('#map-frame').append(opening);
 let openTimer;
 function endIntro(){clearTimeout(openTimer);opening.hidden=true;introMotion?.cancel();introMotion=null}
 board.addEventListener('browse23',endIntro);board.addEventListener('pointerdown',endIntro);
 function intro(s){
   if(still()||!$('#intro24').checked||s.editor||s.spectator||s.trial||s.round!==1)return;
   opening.hidden=false;
   opening.innerHTML='<strong>Особняк Блэквуд</strong><div>'+s.players.map(h=>'<span>'+portrait(h)+esc(h.characterName)+'<small>'+esc(h.skill?.name||character(h)?.title||'')+'</small></span>').join('')+'</div>';
   button(opening,'skip24','Пропустить',endIntro);
   if($('#pref-camera').checked&&!window.browsing23?.())introMotion=board.animate([{transform:'scale(1.38) translateX(10%)'},{transform:'scale(1.2) translateX(-8%)'},{transform:'none'}],{duration:2800,easing:'ease-in-out'});
   openTimer=setTimeout(endIntro,2900);
 }
 function clear(){
   endIntro();silence();cancel();toggle(false);$('#finalDice24')?.remove();clearTimeout(delayed?.timer);delayed=null;
   panel.close();signals.clear();paintSignals();lastRoll=null;lastLine=0;lastHunter=-Infinity;previousLine='';
   clearTimeout(frameTimer);clash.hidden=hint.hidden=true;
 }
 function update(old,s){
   unmark();if(drag)cancel();
   reportBtn.hidden=!(s.status==='ended'&&s.report?.actors);
   if(s.status!=='playing'){
     clear();
     if(s.status==='ended'&&!s.spectator&&s.report?.actors){
       if(old?.status==='playing'&&s.winner==='survivors'&&!isMonster()&&!s.crossroads&&!document.hidden&&s.radio.complete&&s.radio.countdown<=0){
         const rescued=s.players.find(p=>p.role==='survivor'&&p.hp&&s.controlledIds.includes(p.id));
         if(rescued){levels();if(voice.volume&&$('#talk22').checked){
           voice.src='/assets/voices/'+rescued.character+'3.wav';voice.play().catch(()=>{});
         }}
       }
       rememberBadges({...s,profile:s.controllerName,mine:isMonster()?['killer']:s.controlledIds});
       if(old?.status==='playing'&&s.lastCombat&&s.log.some(e=>e.sound==='combat'&&!old.log.some(v=>v.id===e.id))){
         combat(s,[{sound:'combat'}]);
         const result=clash.querySelector('.roll24');
         if(result){reportBtn.parentElement.before(result);result.id='finalDice24'}
         clash.hidden=true;
       }
     }
     return false;
   }
   if(lastScene!==s.matchId){clear();lastScene=s.matchId;if(old?.status==='lobby'||!old&&s.round===1)intro(s)}
   if(s.round!==old?.round){signals.clear();paintSignals()}
   if(s.movement||s.phase!==old?.phase)hint.hidden=true;
   if(panel.open&&panel.dataset.page==='room')panel.close();
   if(old?.status==='playing'&&old.phase!==s.phase||s.movement||s.pendingAttack)endIntro();
   if(s.pendingAttack){toggle(false);voice.pause();clearTimeout(lineTimer);line.hidden=true}
   const events=s.log.filter(e=>!old?.log?.some(v=>v.id===e.id));
   combat(s,events);
   for(const el of all('[data-team-hero],[data-hero]')){
      const h=s.players.find(p=>p.id===(el.dataset.teamHero||el.dataset.hero));
      if(!h)continue;
      el.classList.toggle('injured24',h.hp===1);el.classList.toggle('scared24',!!h.fear);
      el.classList.toggle('danger24',!!s.killerPosition&&s.killerPosition===h.position);
   }
   return conversation(old,s,events);
 }
 return {update,clear,roomClick,inspectTargets,drops};
};
