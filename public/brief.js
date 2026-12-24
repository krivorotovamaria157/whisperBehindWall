'use strict';
const verbs38={move:'Перемещение',search:'Обыск',repair:'Ремонт','clear-fear':'Снять страх',unbarricade:'Убрать баррикаду','use-special':'Особое действие',give:'Передать предмет'};
function forecast38(s,rows,byId){
 const loc=new Map(s.players.map(p=>[p.id,p.position]));
 let repaired=s.radio?.repairedThisRound;
 return rows.map(r=>{
   const h=s.players.find(p=>p.id===r.id),at=loc.get(r.id),room=byId(at);
   if(!h?.hp||h.escaped||h.acted||at!==r.path[0])return 'Ход или позиция изменились';
   if(r.type==='move'){
     if(r.path.length===1&&h.character!=='william')return 'Укажите другую комнату';
     if(r.path.some((v,i)=>i&&s.barricades.includes([v,r.path[i-1]].sort().join('|'))))return 'Дверь закрыта';
     loc.set(h.id,r.path.at(-1));
     if(s.killerPosition===r.path.at(-1))return 'Риск встречи с убийцей';
     return r.path.length===4&&!s.flare?'▲ Шум на третьем шаге':'Без шума';
   }
   if(['search','repair'].includes(r.type)&&s.killerPosition===at)return 'Мешает убийца';
   if(r.type==='search')return !room.search?'Нет знака поиска':!s.searchCardsLeft?'Колода пуста':s.flare||h.silent||h.character==='anna'?'Без шума':'▲ Возможен шум';
   if(r.type==='repair'){
     if(!room.radio||s.radio.complete||repaired)return 'Нужен доступный передатчик в С1';
     repaired=true;return s.flare?'Без шума':'▲ Шум';
   }
   if(r.type==='give'){
     if(!h.inventory?.some(c=>c.uid===r.item))return 'Выберите предмет';
     return loc.get(r.to)===at?'В одной комнате · проверьте место в рюкзаке':'Встретьтесь в одной комнате';
   }
   if(r.type==='clear-fear')return h.fear?'Страх → 0':'Нет страха';
   if(r.type==='unbarricade')return s.barricades.some(k=>k.split('|').includes(at))?'Проверьте проход':'Нет баррикад';
   return h.inventory?.some(c=>c.action==='main')?'Проверьте условие предмета':'Нужен предмет';
 });
}
function frames38(report){
 const positions=Object.fromEntries(report.actors.map(a=>[a.id,a.start]));
 let last=positions.killer,step=0,hidden=false;
 return report.events.map(e=>{
   while(step<e.step&&step<report.routes.length){
     const r=report.routes[step++];positions[r.id]=r.route.at(-1);
     if(r.id==='killer')hidden=!!r.hidden;
   }
   if(e.snapshot)hidden=!!e.snapshot.hidden;
   if(!hidden)last=positions.killer;
   return {positions:{...positions},last,hidden,ready:e.snapshot?.readyExit||[]};
 });
}
if(typeof module==='object')module.exports={forecast38,frames38};
if(typeof window!=='undefined')window.installBrief38=({getState,me,isMonster,socket,roomById,esc,movePath,actionNoise,toast,sound})=>{
 const $=q=>document.querySelector(q),board=$('#manor-map'),game=$('#game');
 const make=(tag,id,parent=document.body)=>{const n=document.createElement(tag);n.id=id;parent.append(n);return n};
 const modal=make('dialog','brief38'),badge=make('button','badge38'),view=make('figure','view38'),lens=make('canvas','lens38',view),caption=make('figcaption','caption38',view);
 badge.hidden=view.hidden=true;lens.width=826;lens.height=640;
 const code=id=>roomById(id)?.code||'—',still=()=>document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.matches('.economy,.still-manor')||game.classList.contains('still34');
 const heroes=s=>s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped);
 const coop=s=>s?.status==='playing'&&s.phase==='survivors'&&!s.spectator&&!s.crossroads&&!s.editor&&!isMonster();
 const opts=(pairs,value)=>pairs.map(([k,v])=>'<option value="'+esc(String(k))+'" '+(k===value?'selected':'')+'>'+esc(v)+'</option>').join('');
 const who=id=>getState()?.players?.find(h=>h.id===id)?.characterName||'—';
 let rows=[],proposal,mode='',reaction='k1';
 function page(title,body,key){
   mode=key;modal.innerHTML='<header><b>'+title+'</b><button aria-label="Закрыть" id="close38">×</button></header>'+body;
   $('#close38').onclick=()=>modal.close();
   if(!modal.open)modal.showModal();
 }
 const readGuesses38=(match,name)=>{
   try{return JSON.parse(localStorage.getItem('guess38-'+match+'-'+name)||'{}')||{}}catch{return {}}
 };
 window.tools38=pane=>{
   const live=getState();
   if(!isMonster()&&!live.spectator&&live.matchId&&pane.querySelector('.risk37')){
     const mark=document.createElement('label'),name=live.controllerName,guesses=readGuesses38(live.matchId,name);
     mark.innerHTML='Моя догадка о позиции убийцы · Р'+live.round+'<select id="guess38">'+opts([['','Не отмечено'],...MANOR.rooms.map(r=>[r.id,r.code+' · '+r.name])],guesses[live.round])+'</select><small>Только на этом устройстве. Сравнение в повторе.</small>';
     pane.querySelector('.risk37').after(mark);
     mark.querySelector('select').onchange=e=>{
       if(e.target.value)guesses[live.round]=e.target.value;else delete guesses[live.round];
       try{localStorage.setItem('guess38-'+live.matchId+'-'+name,JSON.stringify(guesses))}catch{toast('Не удалось сохранить отметку')}
     };
   }
   const nav=pane.querySelector('nav');
   for(const [label,fn] of [['План раунда',plan],['Правила хода',rules]]){
     if(fn===plan&&!coop(getState()))continue;
     const b=document.createElement('button');b.textContent=label;b.onclick=()=>{pane.close();fn()};nav.append(b);
   }
 };
 const issue=(s,h)=>({id:h.id,path:[h.position],type:'move'});
 window.mapPlan40=id=>{
   const s=getState();if(!coop(s))return;
   const roster=heroes(s).filter(h=>!h.acted);
   const choices=roster.map(h=>({h,path:movePath(h.position,id,h.character==='william'?3:2)})).filter(a=>a.path.length);
   const selected=choices.find(a=>!s.controlledIds.includes(a.h.id))||choices[0];
   if(!selected)return toast('Никто из свободных героев не достанет до этой комнаты за ход.');
   const {h,path}=selected;
   const type=path.length>1?'move':id==='s1'&&!s.radio.complete?'repair':roomById(id).search?'search':'give';
   rows=[{id:h.id,path,type}];reaction=id;plan();
 };
 function plan(){
   const s=getState();if(!coop(s))return;
   const roster=heroes(s),free=roster.filter(h=>!h.acted);
   const names=roster.map(h=>[h.id,h.characterName.split(' ')[0]]);
   if(!rows.length)rows=free.map(h=>issue(s,h));
   const messages=forecast38(s,rows,roomById),alerts=warnings41(s,rows);
   const team=proposal?'<section><b>'+esc(proposal.name)+' · предложение</b>'+proposal.rows.map((r,i)=>'<p>'+(i+1)+'. '+esc(who(r.id))+' · '+verbs38[r.type]+' · '+r.path.map(code).join(' → ')+(r.type==='give'?' · '+esc(r.label)+' → '+esc(who(r.to)):'')+'</p>').join('')+
    Object.values(proposal.votes).map(v=>esc(v.name)+(v.yes?' ✓ ':' × ')).join(' ')+(proposal.owner!==s.controllerId?'<button data-vote="yes">Согласен</button><button data-vote="no">Другой план</button>':'')+'<button id="copy38">В черновик</button></section>':'';
   page('План раунда '+s.round,team+'<p>Черновик команды. Порядок задаётся стрелками. Каждый ход выполняется вручную. Прогноз учитывает перемещения, но не будущие находки и эффекты предметов.</p>'+
    rows.map((r,i)=>{
     const h=roster.find(a=>a.id===r.id);if(!h)return '';
     const choices=MANOR.rooms.map(a=>[a.id,movePath(h.position,a.id,h.character==='william'?3:2)]).filter(([,p])=>p.length);
     return '<section data-row="'+i+'"><select aria-label="Исполнитель" data-actor40>'+opts(free.filter(a=>a.id===r.id||!rows.some(x=>x.id===a.id)).map(a=>[a.id,who(a.id)]),r.id)+'</select> <button data-up '+(i?'':'disabled')+'>↑</button><button data-down '+(i===rows.length-1?'disabled':'')+'>↓</button><button data-remove>Убрать</button><div><select aria-label="Действие" data-verb>'+opts(Object.entries(verbs38),r.type)+'</select>'+
       (r.type==='move'?'<select aria-label="Назначение" data-dest>'+opts(choices.map(([id,path])=>[id,roomById(id).name+' · '+path.map(code).join(' → ')]),r.path.at(-1))+'</select>':r.type==='give'?'<select aria-label="Предмет" data-item38>'+opts([['','Предмет'],...h.inventory.map(c=>[c.uid,c.name])],r.item)+'</select><select aria-label="Получатель" data-to>'+opts([['','Кому'],...names.filter(([id])=>id!==h.id)],r.to)+'</select>':'')+'</div><small>'+messages[i]+'</small>'+(alerts[i]?'<small class="warn41">⚠ '+alerts[i]+'</small>':'')+'</section>';
    }).join('')+free.filter(h=>!rows.some(r=>r.id===h.id)).map(h=>'<button data-add="'+h.id+'">+ '+esc(h.characterName)+'</button>').join('')+
    '<p><button id="send38" '+(!rows.length?'disabled':'')+'>Предложить команде</button> <output id="status38"></output></p><hr><select id="place38" aria-label="Отметка">'+opts(MANOR.rooms.map(r=>[r.id,r.code+' · '+r.name]),reaction)+'</select><select id="gate41" aria-label="Дверь в комнату">'+opts(MANOR.neighbors[reaction].map(id=>[id,code(id)+' · '+roomById(id).name]),'')+'</select><button id="point41">Показать дверь</button>'+[['danger','Опасно'],['go','Иду сюда'],['help','Нужна помощь']].map(([k,v])=>'<button data-react="'+k+'">'+v+'</button>').join(''),'plan');
   for(const el of modal.querySelectorAll('[data-row]')){
     const i=+el.dataset.row,r=rows[i],h=roster.find(a=>a.id===r.id);
     el.onclick=e=>{
       const b=e.target.closest('button');if(!b)return;
       if(b.hasAttribute('data-remove'))rows.splice(i,1);
       else {const j=i+(b.hasAttribute('data-up')?-1:1);[rows[i],rows[j]]=[rows[j],rows[i]]}
       if(!rows.length){modal.close();return}plan();
     };
     el.onchange=({target:n})=>{
       if(n.hasAttribute('data-actor40')){
         const actor=free.find(a=>a.id===n.value);
         const path=movePath(actor.position,r.path.at(-1),actor.character==='william'?3:2);
         rows[i]=path.length>1?{id:actor.id,path,type:'move'}:issue(s,actor);
       }
       if(n.hasAttribute('data-verb'))rows[i]={...issue(s,h),type:n.value};
       if(n.hasAttribute('data-dest'))r.path=movePath(h.position,n.value,h.character==='william'?3:2);
       if(n.hasAttribute('data-item38'))r.item=n.value;
       if(n.hasAttribute('data-to'))r.to=n.value;
       plan();
     };
   }
   for(const b of modal.querySelectorAll('[data-add]'))b.onclick=()=>{rows.push(issue(s,free.find(h=>h.id===b.dataset.add)));plan()};
   const send=d=>socket.emit('brief38',{...d,round:s.round,match:s.matchId},r=>{if($('#status38'))$('#status38').textContent=r?.ok?'Отправлено':r?.error||'Ошибка связи'});
   $('#send38').onclick=()=>send({rows});
   if($('#copy38'))$('#copy38').onclick=()=>{rows=structuredClone(proposal.rows).filter(r=>free.some(h=>h.id===r.id));plan()};
   for(const b of modal.querySelectorAll('[data-vote]'))b.onclick=()=>send({reply:proposal.id,vote:b.dataset.vote});
   $('#place38').onchange=e=>{reaction=e.target.value;plan()};
   $('#point41').onclick=()=>send({door:{from:reaction,to:$('#gate41').value}});
   for(const b of modal.querySelectorAll('[data-react]'))b.onclick=()=>socket.emit('team-signal',{kind:b.dataset.react,path:[reaction],plan34:true},r=>{if(r?.ok)modal.close();else if($('#status38'))$('#status38').textContent=r?.error});
 }
 badge.onclick=plan;
 socket.on('door41',d=>{
   const s=getState();if(!coop(s)||s.matchId!==d.match||s.round!==d.round)return;
   const xy=MANOR.doorMarks[[d.from,d.to].sort().join('|')];if(!xy)return;
   const label=d.name+' · дверь '+code(d.from)+' ↔ '+code(d.to);
   toast(label);if($('#status38'))$('#status38').textContent=label;
   $('#doorPing41')?.remove();const ping=make('output','doorPing41',board);
   ping.textContent='◎';ping.title=label;
   ping.style.left=xy[0]/4.13+'%';ping.style.top=xy[1]/3.2+'%';
   if(board.orbit39){const pin=board.querySelector('#layer39 [data-place="'+d.to+'"]');pin?.animate([{opacity:1},{opacity:.2},{opacity:1}],{duration:900,iterations:3});ping.hidden=true}
   setTimeout(()=>ping.remove(),3400)
 });
 socket.on('brief38',d=>{
   const s=getState();if(!coop(s)||s.matchId!==d.match||s.round!==d.round)return;
   proposal=d;badge.textContent='План · '+d.name+' · ✓ '+Object.values(d.votes).filter(v=>v.yes).length;badge.hidden=false;
   if(modal.open&&mode==='plan')plan();
 });
 function rules(focus){
   const s=getState(),h=me(),hunter=isMonster();
   const lines=[...document.querySelectorAll('#actions [data-action],#killer-hand [data-card]')];
   if(focus&&lines.includes(focus))lines.unshift(...lines.splice(lines.indexOf(focus),1));
   const pageBy={move:13,search:16,repair:15,'clear-fear':13,unbarricade:14,'use-special':14,'secret-step':14,'keep-search':16,'drop-search':16,defense:18,'finish-free':12,'give-item':12,escape:18};
   const link=p=>'<a target="_blank" rel="noopener" href="https://hobbygames.ru/download/rules/shyopot-za-stenoi-rules.pdf#page='+p+'">Правила · стр. '+p+' ↗</a>';
   const bag=h?.inventory||[],gun=bag.some(c=>c.kind==='revolver');
   const defense=bag.filter(c=>c.defense&&(!(c.kind==='ammo')||gun)).map(c=>c.name+' +'+c.defense);
   const tips=lines.slice(0,20).map(n=>{
     const action=n.dataset.action||'',type=action.split(':')[0],c=s.hand?.find(x=>x.uid===n.dataset.card);
     const name=c?.name||n.querySelector('span:has(small)')?.firstChild?.textContent||n.innerText.split('\n')[0];
     const p=hunter?(c?c.type==='instant'?21:c.type==='planning'?23:22:type==='search'?24:22):pageBy[type]||16;
     const noise=action?actionNoise(action):'';
     const item=type==='use-special'?bag.filter(c=>c.action==='main').map(c=>c.name).join(', '):type==='unbarricade'?'Топор позволяет снять доски дополнительным действием.':type==='repair'?'Ящик с инструментами ускоряет ремонт.':type==='search'?'После обыска решите, оставить ли карту.':'';
     return '<section><strong>'+esc(name||type)+'</strong> · '+(n.disabled?'Недоступно':'Доступно')+'<p>'+esc(n.title||n.querySelector('.card-reason')?.textContent||n.querySelector('small')?.textContent||c?.text||'Выберите цель')+'</p>'+esc(item)+' '+(noise?'▲ '+esc(noise):'')+' '+link(p)+'</section>';
   });
   page('Правила текущего хода','<p>Показаны действия текущей фазы. Нажмите правой кнопкой на карту, чтобы увидеть её первой.</p>'+tips.join('')+
    '<section><b>Защита</b><p>Сложите результат кубиков и бонусы героя, укрытия и предмета. При равенстве с силой атаки защита успешна.</p>'+(!hunter?'Доступные бонусы предметов · '+esc(defense.join(', ')||'—')+' ':'')+link(18)+'</section><p>Обмен · '+link(12)+' · Выходы · '+link(19)+' · Варианты · '+link(27)+'</p>','rules');
 }
 document.addEventListener('contextmenu',e=>{
   const n=e.target.closest('#actions [data-action],#killer-hand [data-card]');
   if(n&&getState()?.status==='playing'){e.preventDefault();e.stopPropagation();rules(n);
     const preview=document.createElement('div');preview.className='zoom24';preview.innerHTML=n.innerHTML;
     modal.querySelector('header').after(preview);
   }
 },true);
 const camera={yaw:.22,pitch:.85,x:206,y:160,range:315,id:'',mode:'auto'};
 board.camera38=camera;
 function syncView(){
   const s=getState(),on=s?.status==='playing'&&!s.paused&&!s.spectator;
   if(!s){view.hidden=true;return}
   const mode=localStorage.getItem('camera36')||'auto';
   board.dataset.view38=camera.mode=mode;
   board.dataset.fps38=localStorage.getItem('fps38')==='60'?'60':'30';
   if(mode==='personal'&&(!camera.id||!s?.players.some(h=>h.id===camera.id&&h.hp&&!h.escaped)))camera.id=isMonster()?'killer':s?.youId;
   view.hidden=!on||!['personal','free'].includes(mode)||!$('#use-volume').checked||!board.classList.contains('volume');
   if(!view.classList.contains(mode)){view.className=mode;shrink.textContent='−'}caption.textContent=mode==='free'?'Вращение · Shift + мышь для сдвига · колесо для масштаба':camera.id==='killer'?s?.killerName:who(camera.id);
   if(view.hidden&&view.dataset.rendered){lens.getContext('2d').clearRect(0,0,lens.width,lens.height);delete view.dataset.rendered}else if(!view.hidden)view.dataset.rendered='1';
 }
 let volume38=false;
 new MutationObserver(()=>{const active=board.classList.contains('volume');if(active!==volume38){volume38=active;syncView()}}).observe(board,{attributes:true,attributeFilter:['class']});
 const shrink=make('button','shrink38',view);
 shrink.textContent='−';shrink.title='Свернуть или развернуть камеру';
 shrink.onclick=()=>{const small=view.classList.toggle('compact38');shrink.textContent=small?'+':'−'};
 const close=make('button','closeLens38',view);close.textContent='×';close.title='Вернуться к общей карте';
 close.onclick=()=>{localStorage.setItem('camera36','tactical');game.dataset.camera36='tactical';syncView()};
 let drag;
 lens.onpointerdown=e=>{if(camera.mode==='free'){drag=[e.clientX,e.clientY];lens.setPointerCapture(e.pointerId)}};
 lens.onlostpointercapture=()=>drag=null;
 const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
 lens.onpointermove=e=>{
   if(!drag)return;
   const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];
   if(e.shiftKey||e.buttons===2){
     const u=Math.cos(camera.yaw),v=Math.sin(camera.yaw);
     camera.x=clamp(camera.x-(dx*u+dy*v)*.55,0,413);camera.y=clamp(camera.y+(dx*v-dy*u)*.55,0,320);
   }else{camera.yaw-=dx*.009;camera.pitch=clamp(camera.pitch+dy*.007,.23,1.52)}
 };
 lens.oncontextmenu=e=>e.preventDefault();
 lens.onwheel=e=>{if(camera.mode==='free'){e.preventDefault();camera.range=clamp(camera.range*Math.exp(e.deltaY*.0012),40,560)}};
 lens.ondblclick=()=>Object.assign(camera,{x:206,y:160,pitch:.85,yaw:.22,range:315});
 window.settings38=pane=>{
   const select=pane.querySelector('#camera36'),s=getState();
   select.add(new Option('Персональная · следить','personal'));select.add(new Option('Свободная · мышь','free'));
   const fields=document.createElement('div');fields.className='config36';
   fields.innerHTML='<label>Следить за<select id="follow38">'+opts(isMonster()?[['killer',s.killerName]]:heroes(s).map(h=>[h.id,h.characterName]),camera.id||s.youId)+'</select></label><label>Лимит 3D<select id="fps38">'+opts([['30','30 кадров/с'],['60','60 кадров/с']],board.dataset.fps38)+'</select></label><label><input id="cursors38" type="checkbox" '+(localStorage.getItem('cursors38')==='0'?'':'checked')+'> Курсоры союзников</label><label><input id="mood38" type="checkbox" '+(localStorage.getItem('mood38')==='0'?'':'checked')+'> Атмосфера и анимация карт</label><label>Сцены боя<select id="pace38">'+$('#scene-speed').innerHTML+'</select></label>';
   select.closest('.config36').after(fields);
   $('#pace38').value=$('#scene-speed').value;
   $('#pace38').onchange=e=>{const n=$('#scene-speed');n.value=e.target.value;n.dispatchEvent(new Event('change'))};
   const change=()=>{
     localStorage.setItem('camera36',select.value);
     camera.id=$('#follow38').value;
     if(['personal','free'].includes(select.value)&&!$('#use-volume').checked){$('#use-volume').checked=true;$('#use-volume').dispatchEvent(new Event('input'))}
     syncView();
   };
   select.addEventListener('change',change);
   $('#follow38').onchange=()=>{select.value='personal';select.dispatchEvent(new Event('change'))};
   $('#fps38').onchange=e=>{localStorage.setItem('fps38',e.target.value);syncView()};
   for(const id of ['cursors38','mood38'])$('#'+id).onchange=e=>{localStorage.setItem(id,Number(e.target.checked));mood(getState());if(id==='cursors38')window.dispatchEvent(new Event('cursors38'))};
 };
 function mood(s){
   const on=localStorage.getItem('mood38')!=='0'&&!still()&&s.status==='playing';
   board.dataset.mood38=on?'1':'0';
   game.dataset.hunt38=isMonster()?s.killerCharacter:'';
   game.classList.toggle('cards38',on);
   board.classList.toggle('rescue38',on&&s.radio?.complete&&s.radio.countdown<=2);
   const keys=s.crossroads?me()?.keys:s.keysFound,crew=s.crossroads?[me()]:heroes(s);
   const unlock=on&&!isMonster()&&keys>=(s.crossroads?3:s.keysRequired);
   board.classList.toggle('unlock38',unlock);
   board.classList.toggle('garden38',unlock&&crew.some(h=>h?.inventory?.some(c=>c.kind==='map')));
   board.style.setProperty('--dread38',String(on?Math.min(.3,(s.killerLevel||0)*.05):0));
 }
 window.replay38=(report,seek,match)=>{
   const guesses=readGuesses38(match.matchId,match.controllerName||match.profile);
   const frames=frames38(report),actors=report.actors;
   const box=document.createElement('section');box.id='director38';
   $('#view25').after(box);
   box.innerHTML='<select id="track38" aria-label="Герой повтора">'+opts([['','Все герои'],...actors.map(a=>[a.id,a.name])],'')+'</select><button id="next38">Следующий ход героя</button><button id="gate38">Окно побега</button><button id="export38">Скачать повтор</button><small id="trace38"></small>';
   window.film40(box,report,frames);window.summary41(box,report,frames,seek);window.timeline42(report,seek,box);
   const track=$('#track38'),side=$('#side25'),slider=$('#replay-step');
   const jump=fn=>{
     const indices=frames.flatMap((f,i)=>fn(f,report.events[i])?[i+1]:[]);
     if(indices.length)seek(indices.find(i=>i>+slider.value)||indices[0]);
   };
   track.onchange=()=>{
     side.value=!track.value?'all':track.value==='killer'?'monster':'survivors';
     side.dispatchEvent(new Event('change'));
   };
   side.addEventListener('change',()=>{
     if(track.value&&side.value!==(track.value==='killer'?'monster':'survivors'))track.value='';
   });
   $('#next38').onclick=()=>jump((f,e)=>e.move&&(!track.value||report.routes[e.step-1]?.id===track.value)&&window.visibleMoment25(e,report.routes,side.value));
   $('#gate38').onclick=()=>jump(f=>f.ready.length);
   $('#gate38').disabled=!frames.some(f=>f.ready.length);
   $('#export38').onclick=()=>{
     const rooms=MANOR.rooms.map(r=>'<text x="'+r.x*413+'" y="'+r.y*320+'">'+esc(r.code)+'</text>').join('');
     const links=MANOR.rooms.flatMap(r=>MANOR.neighbors[r.id].filter(k=>k>r.id).map(k=>'<line x1="'+r.x*413+'" y1="'+r.y*320+'" x2="'+roomById(k).x*413+'" y2="'+roomById(k).y*320+'"/>')).join('');
     const data=frames.map((f,i)=>[report.events[i].round,report.events[i].text,actors.map(a=>[a.name,code(f.positions[a.id]),roomById(f.positions[a.id])?.x,roomById(f.positions[a.id])?.y]),f.hidden?code(f.last):'',f.ready.length]);
     const html='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Шёпот · повтор</title><style>body{margin:auto;max-width:740px;padding:2vw;background:#11201e;color:#ffe9ba;font:17px system-ui}svg{display:block;width:100%;height:50vh}line{stroke:#5a7366}text{fill:#fff;text-anchor:middle;paint-order:stroke;stroke:#12211b;stroke-width:4}input{width:93%}button{padding:9px}</style><h2>Шёпот за стеной · вся партия</h2><svg viewBox="-12 -12 437 344">'+links+rooms+'<g id="dots"></g></svg><p id="event38"></p><input aria-label="Событие" type="range" min="0" value="0" max="'+(frames.length-1)+'" id="step38"><p><button id="prev">←</button> <button id="play">Смотреть</button> <button id="next">→</button></p><div id="list"></div><script>const rows='+JSON.stringify(data).replaceAll('<','\\u003c')+';let timer;function show(i){step38.value=i;const [round,title,people,last,gate]=rows[+step38.value];event38.textContent="Р"+round+" · "+title;dots.replaceChildren();list.textContent=people.map(([name,room,x,y],k)=>{const dot=document.createElementNS("http://www.w3.org/2000/svg","circle");dot.setAttribute("cx",413*x+k*8-12);dot.setAttribute("cy",320*y+10);dot.setAttribute("r",4);dot.setAttribute("fill",["#ffa899","#f9d570","#83d7ca","#b7baff"][k]);dots.append(dot);return name+" · "+room}).join(" / ")+(last?" · Последний контакт "+last:"")+(gate?" · Окно побега":"")}step38.oninput=()=>show(+step38.value);prev.onclick=()=>show(+step38.value-1);next.onclick=()=>show(+step38.value+1);play.onclick=()=>{if(timer){clearInterval(timer);timer=null;play.textContent="Смотреть";return}if(+step38.value===rows.length-1)show(0);play.textContent="Пауза";timer=setInterval(()=>{if(+step38.value===rows.length-1)play.click();else next.click()},1300)};show(0)</script></html>';
     const a=document.createElement('a');a.download='manor-replay.html';a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
   };
   return ()=>{
     const f=frames[+slider.value-1],full=side.value==='all';
     $('#gate38').hidden=$('#export38').hidden=!full;
     const id=track.value;
     const guess=guesses[report.events[+slider.value-1]?.round];
     $('#trace38').textContent=!f?'':full?(guess?'Догадка на раунд · '+code(guess)+' / ':'')+'Последний контакт · '+code(f.last)+' / Фактически · '+code(f.positions.killer)+(f.ready.length?' · Условия выхода выполнены':''):id&&side.value===(id==='killer'?'monster':'survivors')?actors.find(a=>a.id===id).name+' · '+code(f.positions[id]):'';
     if(id)for(const el of document.querySelectorAll('#route-film [data-actor38]'))el.style.opacity=el.dataset.actor38===id?'1':'.45';
   };
 };
 const pile=make('div','pile38');pile.hidden=true;pile.setAttribute('aria-hidden','true');
 let cleanup,held=null;
 function ticket(label,kind,reverse=false){
   if(still()||!game.classList.contains('cards38'))return;
   clearTimeout(cleanup);pile.hidden=false;pile.replaceChildren();pile.className=kind;
   const face=make('div','face38',pile),back=make('div','back38',pile);
   face.textContent=label;back.textContent=kind==='gear'?'⚙':kind==='hunt'?'†':'⚿';
   pile.getAnimations().forEach(a=>a.cancel());
   const role=isMonster()?getState().killerCharacter:'';
   pile.dataset.role=role;
   const source=$(kind==='hunt'?'#killer-hand':kind==='search'?'#actions .item-card':'#deck-dock')?.getBoundingClientRect();
   const dx=source?.width?clamp(source.left+source.width*.5-innerWidth/2,-innerWidth*.42,innerWidth*.42):-innerWidth*.29;
   const dy=source?.height?clamp(source.top-innerHeight*.25,-innerHeight*.17,innerHeight*.49):innerHeight*.41;
   const fly='translate('+dx+'px,'+dy+'px) rotate(-13deg) rotateY(180deg) scale(.65)';
   const seq=[{transform:fly,opacity:1},{transform:'translate(0) rotateY(0)',opacity:1,offset:.44},{transform:'translate(0)',opacity:1,offset:.72},{transform:'translate(70px,40px) rotate(15deg)',opacity:0}];
   if(role==='ghost'){seq[0].filter='blur(12px)';seq[1].filter='blur(0)';seq[3].filter='blur(10px)'}
   if(role==='maniac'){seq[1].transform='rotate(-10deg) scale(1.13)';seq[2].transform='rotate(3deg)'}
   if(role==='butcher'){seq[1].transform='translateY(15px) scale(1.08,.96)';seq[2].transform='translateY(0)'}
   pile.classList.toggle('discard40',reverse);
   if(reverse){
     seq.reverse();seq[1].offset=.28;seq[2].offset=.56;
     seq[3]={transform:'translate('+Math.round(innerWidth*.33)+'px,'+Math.round(innerHeight*.43)+'px) rotate(24deg) rotateY(165deg) scale(.38)',opacity:0};
   }
   pile.animate(seq,{duration:1100,fill:'both'});cleanup=setTimeout(()=>pile.hidden=true,1120);
 }
 function flat(){if(held){held.style.removeProperty('rotate');held.style.removeProperty('--light38');held=null}}
 game.addEventListener('pointermove',e=>{
   const n=e.target.closest('.item-card,.killer-card,.action-btn,.palmCard24');
   if(n!==held)flat();
   if(!n||!game.classList.contains('cards38')||e.pointerType!=='mouse'||n.disabled)return;
   held=n;const r=n.getBoundingClientRect(),x=(e.clientX-r.left)/r.width;
   n.style.rotate='y '+(x-.5)*12+'deg';n.style.setProperty('--light38',x*100+'%');
 });
 game.addEventListener('pointerleave',flat);
 function reset(){rows=[];proposal=null;badge.hidden=true;if(modal.open)modal.close()}
 function clear(){reset();flat();clearTimeout(cleanup);view.hidden=pile.hidden=true;game.classList.remove('cards38');delete game.dataset.hunt38}
 function update(old,s){
   if(s.status!=='playing')return clear();
   if(!old||old.matchId!==s.matchId||old.round!==s.round||old.phase!==s.phase||old.controllerId!==s.controllerId)reset();
   else if(modal.open&&mode==='plan'){rows=rows.filter(r=>heroes(s).some(h=>h.id===r.id&&!h.acted));plan()}
   else if(modal.open&&mode==='rules')rules();
   syncView();mood(s);
   if(old?.status!=='playing'||old.matchId!==s.matchId||s.paused||still())return;
   const used40=!isMonster()&&!s.crossroads&&old.players.flatMap(p=>p.inventory||[]).find(c=>!s.players.some(p=>p.inventory?.some(v=>v.uid===c.uid)));
   if(used40&&!s.pendingSearch&&!s.lastCombat?.used?.includes(used40.name))ticket(used40.name,'gear',true);
   else if(s.pendingSearch&&s.pendingSearch.uid!==old.pendingSearch?.uid)ticket(s.pendingSearch.name,'search');
   else if(s.supplyChoices?.length&&!old.supplyChoices?.length&&!isMonster())ticket('Экипировка × '+s.supplyChoices.length,'gear');
   else if(isMonster()){
     const added=s.hand?.find(c=>!old.hand?.some(a=>a.uid===c.uid)),discard=old.hand?.find(c=>!s.hand?.some(a=>a.uid===c.uid));
     if(s.killerLevel>old.killerLevel)ticket(s.killerName+' · уровень '+s.killerLevel,'hunt');
     else if(added||discard)ticket((added||discard).name,'hunt',!added);
   }else if(old.pendingSearch&&!s.pendingSearch&&!heroes(s).some(h=>h.inventory?.some(c=>c.uid===old.pendingSearch.uid)))ticket('Сброс · '+old.pendingSearch.name,'search',true);
   if(s.radio?.complete&&!old.radio?.complete&&game.classList.contains('cards38')&&sound.enabled)sound.play('radio');
 }
 return {clear,update};
};
