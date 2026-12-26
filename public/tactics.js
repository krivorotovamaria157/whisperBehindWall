'use strict';
function line35(path,rooms,doors){
 return path.flatMap((id,i)=>{
   const p=rooms.find(r=>r.id===id);
   const gate=i&&doors[[path[i-1],id].sort().join('|')];
   return [...(gate?[gate.slice(0,2).join(',')]:[]),p.x*413+','+p.y*320];
 }).join(' ');
}
function walks35(start,max,graph,walls){
 const paths=[],blocked=new Set(walls);
 function extend(path){
   paths.push(path);
   if(path.length>max)return;
   for(const to of graph[path.at(-1)]||[]){
     if(path.includes(to)||blocked.has([to,path.at(-1)].sort().join('|')))continue;
     extend([...path,to]);
   }
 }
 extend([start]);return paths;
}
function opportunities35(s,p){
 if(!p||!p.hp||p.escaped||s.keysFound<s.keysRequired)return false;
 const team=s.crossroads?[p]:s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped);
 return !!team.length&&(team.every(h=>h.position==='k1')||
   team.every(h=>h.position==='z5')&&team.some(h=>h.inventory?.some(v=>v.kind==='map')));
}
function warning35(s,p,type,d){
 if(!p?.inventory||p.role!=='survivor')return '';
 if(type==='finish-free'&&opportunities35(s,p))return 'Условия побега выполнены. Выход проверяется в начале раунда. Вы завершаете ход героя.';
 if(type==='choose-supply'&&s.supplyChoices.some(c=>c.kind==='key')&&s.supplyChoices[d.choice]?.kind!=='key')
   return 'Вы пропустите ключ. Он не занимает место в рюкзаке.';
 const used=p.inventory.find(c=>c.uid===(d.itemId||d.defenseItemId));
 if(['use-item','resolve-attack'].includes(type)&&used&&!used.persistent)return 'После применения «'+used.name+'» уйдёт в сброс.';
 if(type==='resolve-amulet'&&d.use)return 'Амулет будет израсходован.';
 return '';
}
function news35(a,s,hunter){
 if(a?.status!=='playing'||s.status!=='playing'||a.matchId!==s.matchId||s.spectator||s.paused)return [];
 const notes=[];
 if(!hunter&&(!s.crossroads||s.youId===a.youId)&&a.keysFound<s.keysRequired&&s.keysFound>=s.keysRequired)
   notes.push(['⚿','Все ключи собраны',s.crossroads?'Проверьте выход своего героя':'Соберите команду у выхода']);
 if(!hunter&&((s.pendingSearch?.kind==='map'&&a.pendingSearch?.uid!==s.pendingSearch.uid)||s.supplyChoices?.some(c=>c.kind==='map'&&!a.supplyChoices?.some(v=>v.uid===c.uid))))
   notes.push(['▤','Найден план здания','Он открывает путь через Сад']);
 if(!a.radio.complete&&s.radio.complete)notes.push(['⚙','Передатчик работает','Спасатели приняли сигнал']);
 if(s.radio.complete&&s.radio.countdown===1&&a.radio.countdown!==1)notes.push(['◷','Один раунд до спасения','Продержитесь до прибытия помощи']);
 if(s.killerLevel===5&&a.killerLevel!==5)notes.push(['Ⅴ',s.killerName,'Достигнут максимальный уровень']);
 for(const h of s.players.filter(h=>h.role==='survivor'&&h.hp===1&&a.players.some(v=>v.id===h.id&&v.hp===2)))
   notes.push(['♥',h.characterName,'Осталось одно здоровье']);
 return notes;
}
function pairs35(cards){
 const pairs=[];
 for(const a of cards)for(const b of cards){
   if(a===b||!['instant','power'].includes(a.type)||!(a.type==='instant'&&['instant','power'].includes(b.type)||['planning','hybrid'].includes(b.type)))continue;
   if(cards.length>=2+(a.cost||0)+(b.cost||0))pairs.push([a,b]);
 }
 return pairs;
}
if(typeof module==='object')module.exports={line35,walks35,warning35,news35,pairs35,opportunities35};
if(typeof window!=='undefined')window.installTactics=({icon,getState,me,isMonster,esc,roomById,canAct,pending,doAction,cardRestriction,character,sound})=>{
 const $=q=>document.querySelector(q),game=$('#game'),board=$('#manor-map');
 const append=(parent,tag,id,text='')=>{const el=document.createElement(tag);el.id=id;el.textContent=text;parent.append(el);return el};
 const pane=append(document.body,'dialog','tactics35'),wheel=append(document.body,'dialog','wheel35');
 const fast=append($('#tool33'),'button','desk35','Тактика'),normal=append($('#tools29'),'button','tacticsBtn35','Тактика');
 $('#plan33').before(fast);
 const options=$('#quick34');
 const moment=append(document.body,'button','moment35');moment.hidden=true;
 const eye=append($('#top33'),'span','pulse35');
 const settings=append($('#tool33'),'button','gear35','Настройки');
 options.before(settings);options.hidden=true;
 let route=[],pin='',history=[],mode='',timer,queue=[],selectedItem='',noiseIds=new Set();
 const edge=(a,b)=>[a,b].sort().join('|');
 const names=ids=>ids.map(id=>roomById(id)?.code).join(' → ');
 function hide(){pane.close();wheel.close();mode='';route=[];selectedItem=''}
 function menu(title,page,html){
   mode=page;
   pane.innerHTML='<header><h2>'+esc(title)+'</h2><button data-close aria-label="Закрыть">×</button></header>'+
   '<nav>'+[[isMonster()?'hunt':'route',isMonster()?'Охота':'Маршрут'],...(!isMonster()?[['bag','Рюкзаки']]:[]),['options','Настройки']].map(([key,label])=>'<button data-tab="'+key+'" aria-pressed="'+(page===key)+'">'+label+'</button>').join('')+'</nav>'+html;
   pane.querySelector('[data-close]').onclick=hide;
   pane.querySelectorAll('[data-tab]').forEach(n=>n.onclick=()=>open(n.dataset.tab));
   window.tools38(pane);
   if(!pane.open)pane.showModal();
 }
 pane.addEventListener('close',()=>{mode='';route=[];selectedItem=''});
 function open(page){
   if(getState()?.status!=='playing')return;
   if(page==='options')return preferences();
   if(isMonster())return hunt();
   if(page==='bag'){selectedItem='';return bags()}
   route=[me().position];planner();
 }
 fast.onclick=normal.onclick=()=>open();settings.onclick=()=>open('options');
 function map35(path,buttons,paintWalls=true){
   const coords=line35(path,MANOR.rooms,MANOR.doorMarks);
   return '<div class="plan34 map35"><svg viewBox="0 0 413 320"><polyline stroke="#fdd57b" points="'+coords+'"/>'+
     (paintWalls?getState().barricades.map(k=>MANOR.doorMarks[k]).filter(Boolean).map(([x,y])=>'<text x="'+x+'" y="'+(y+3)+'">×</text>').join(''):'')+
     '</svg>'+MANOR.rooms.map(r=>'<button data-room35="'+r.id+'" style="left:'+(100*r.x)+'%;top:'+(100*r.y)+'%" '+buttons(r.id)+'>'+r.code+'</button>').join('')+'</div>';
 }
 function planner(){
   const s=getState(),h=me(),will=h.character==='william',max=will?3:2;
   if(!h.position||!h.hp||h.escaped)return bags();
   const all=walks35(h.position,max,MANOR.neighbors,s.barricades);
   const end=route.at(-1),steps=route.length-1,enabled=s.phase==='survivors'&&canAct()&&!s.paused&&!pending()&&!s.pendingSearch&&!h.acted;
   const next=all.filter(p=>p.length===route.length+1&&route.every((id,i)=>p[i]===id)).map(p=>p.at(-1));
   const choices=all.filter(p=>p.at(-1)===end&&p.join()!==route.join());
   const summary=path34(s,h,route);
   const blocked=MANOR.neighbors[end].filter(id=>s.barricades.includes(edge(end,id)));
   menu('Маршрут · '+h.characterName,'route','<section>'+map35(route,id=>
    route.includes(id)?'data-step="'+route.indexOf(id)+'" aria-pressed="true"':next.includes(id)?'class="next35"':'disabled')+
    '<article><h3>'+steps+' / '+max+' шагов</h3><ol>'+route.map((id,i)=>'<li>'+roomById(id).name+(i===3&&!s.flare?' ▲':'')+'</li>').join('')+'</ol>'+
    '<p class="status35">'+(summary.noise?'▲ Шум · '+roomById(end).code:'Без шума')+'</p>'+
    (blocked.length?'<p>Закрытые двери · '+blocked.map(id=>roomById(id).code).join(', ')+'</p>':'')+
    window.threat37(s,h,route)+summary.warnings.map(x=>'<p>'+esc(x)+'</p>').join('')+
    (choices.length?'<h3>Другие пути</h3>'+choices.map((p,i)=>'<button data-alt="'+i+'">'+names(p)+'</button>').join(''):'')+
    '<p>'+(enabled?'Выберите соседнюю комнату. Нажмите на пройденную, чтобы вернуться.':'Только просмотр. Для движения нужен свободный основной ход.')+'</p>'+
    '<button id="undo35" '+(!steps?'disabled':'')+'>Назад</button><button id="go35" '+(!enabled||!steps&&!will?'disabled':'')+'>'+(steps?'Идти':'Остаться')+'</button></article></section>');
   pane.querySelectorAll('[data-room35]').forEach(n=>n.onclick=()=>{const id=n.dataset.room35;
     if(route.includes(id))route=route.slice(0,route.indexOf(id)+1);else if(next.includes(id))route.push(id);planner()});
   pane.querySelectorAll('[data-alt]').forEach(n=>n.onclick=()=>{route=choices[+n.dataset.alt];planner()});
   $('#undo35').onclick=()=>{if(route.length>1)route.pop();planner()};
   $('#go35').onclick=async e=>{
     if(s!==getState()||!enabled)return hide();
     e.currentTarget.disabled=true;
     const ok=await doAction('move',{roomId:end,route:[...route]});
     if(ok)hide();else if(pane.open&&mode==='route')planner();
   };
 }
 function bags(){
   const s=getState(),h=me(),actors=s.players.filter(p=>p.role==='survivor'&&p.hp&&!p.escaped);
   const cards=h.inventory||[],pick=cards.find(c=>c.uid===selectedItem);
   const paired=(p,k)=>p.inventory?.some(c=>c.kind===k);
   const mate=k=>({revolver:'ammo',ammo:'revolver'})[k];
   function art39(c){
     const key=({toolbox:'item-toolbox',fertilizer:'item-fertilizer',axe:'item-axe',herb:'item-herb',map:'manor-board'})[c.kind];
     const img=['adrenaline','barricade','sword','shortSword','lantern'].includes(c.kind)?window.etching26(c.kind):'<img alt="" src="/assets/'+(key?'official/'+key+'.webp':'items/'+esc(c.kind)+'.jpg')+'">';
     return '<span class="art39"><canvas width="170" height="119" data-model39="'+esc(c.kind)+'"></canvas>'+(art42(c.kind)||img)+'</span>';
   }
   function source(p){return [...document.querySelectorAll('#inventory [data-give]:enabled')].find(n=>n.dataset.give===selectedItem&&n.dataset.recipient===p.id)}
   menu('Снаряжение команды','bag','<p>Выберите свою карту и получателя. Обмен доступен в одной комнате при наличии места.</p>'+
    actors.map(p=>{
      const can=pick&&source(p),combo=pick&&paired(p,mate(pick.kind));
      return '<div class="bag35" data-pack39="'+esc(p.id)+'"><h3>'+esc(p.characterName)+' · '+roomById(p.position).code+' · '+p.inventory.length+'/'+p.maxSlots+'</h3>'+
       p.inventory.map(c=>'<button '+(h.id===p.id?'data-pick="'+esc(c.uid)+'"':'disabled')+' aria-pressed="'+(selectedItem===c.uid)+'" title="'+esc(c.text||c.name)+'">'+art39(c)+esc(c.name)+(c.persistent||c.action==='passive'&&['map','lantern','revolver'].includes(c.kind)?' ∞':'')+(mate(c.kind)&&paired(p,mate(c.kind))?' ✦':'')+'</button>').join('')+
       '<span class="slots39">'+Array.from({length:Math.max(0,p.maxSlots-p.inventory.length)},()=>'<i>＋</i>').join('')+'</span>'+
       (paired(p,'revolver')&&paired(p,'ammo')?'<p>✦ Револьвер заряжен · защита +4</p>':'')+
       (pick&&p.id!==h.id?'<button data-send35="'+p.id+'" '+(can?'':'disabled')+'>'+(can?'Передать'+(combo?' · собрать пару +4':''):p.position!==h.position?'Другая комната':p.inventory.length>=p.maxSlots?'Нет места':'Обмен недоступен')+'</button>':'')+'</div>';
    }).join('')+(pick?'<p>'+esc(pick.text)+'</p>':''));
   for(const n of pane.querySelectorAll('[data-pick]')){
     n.draggable=true;
     n.ondragstart=e=>{
       e.dataTransfer.setData('text/plain',n.dataset.pick);selectedItem=n.dataset.pick;
       for(const pack of pane.querySelectorAll('[data-pack39]'))pack.classList.toggle('accept39',!!source({id:pack.dataset.pack39}));
     };
     n.ondragend=()=>pane.querySelectorAll('.accept39').forEach(p=>p.classList.remove('accept39'));
   }
   for(const pack of pane.querySelectorAll('[data-pack39]')){
     pack.ondragover=e=>{if(pack.classList.contains('accept39'))e.preventDefault()};
     pack.ondrop=e=>{
       e.preventDefault();
       const p=actors.find(a=>a.id===pack.dataset.pack39);
       if(s!==getState()||!source(p)||e.dataTransfer.getData('text/plain')!==selectedItem)return;
       bags();
       const button=pane.querySelector('[data-send35="'+CSS.escape(p.id)+'"]');
       if(!button)return;
       button.textContent='Подтвердить · '+cards.find(c=>c.uid===selectedItem).name+' → '+p.characterName+' · '+(p.inventory.length+1)+'/'+p.maxSlots;
       button.focus();
     };
   }
   pane.querySelectorAll('[data-pick]').forEach(n=>n.onclick=()=>{selectedItem=selectedItem===n.dataset.pick?'':n.dataset.pick;bags()});
   pane.querySelectorAll('[data-send35]').forEach(n=>n.onclick=()=>{
     const button=source(actors.find(p=>p.id===n.dataset.send35));if(!button||s!==getState())return;
     hide();button.click();
   });
 }
 function hunt(){
   const s=getState(),at=s.killerPosition;if(!at)return;
   const here=canAct()&&!s.wildRepeatAvailable&&s.killerActions>0&&!s.pendingAttack&&!s.paused&&!s.pendingRevealTarget&&!s.maniacBarricades;
   const adjacent=here&&s.killerActions>=2?MANOR.neighbors[at]:[];
   const moves=s.hand||[],combos=pairs35(moves);
   menu('Блокнот охотника','hunt','<section>'+map35([],id=>'class="'+(id===at?'here35':adjacent.includes(id)?'next35':'')+'" aria-pressed="'+(pin===id)+'"')+
    '<article><h3>Действия · '+s.killerActions+'/2</h3><p>'+(here?'Поиск сейчас · '+roomById(at).code:'Поиск сейчас недоступен')+'</p>'+
    (adjacent.length?'<p>Движение и поиск · '+adjacent.map(id=>roomById(id).code).join(', ')+'</p>':'')+
    '<p>Нажмите на комнату, чтобы отметить личную догадку.</p><strong>Версия · '+(pin?roomById(pin).name:'—')+'</strong>'+
    '<h3>Слышимый шум</h3>'+(history.slice(-7).reverse().map(v=>'<p>Р'+v.round+' · '+roomById(v.id).name+'</p>').join('')||'Пока тихо')+'</article></section>'+
    window.compare37(s,moves,cardRestriction)+
    '<h3>Карты · цена в сбросах</h3>'+moves.map(c=>'<p>'+esc(c.name)+' · '+(c.cost||0)+' · '+esc(cardRestriction(c)||'Проверьте цель')+'</p>').join('')+
    '<h3>Сочетания по цене и фазам</h3><p>Для полного хода без столкновения. Учитывайте требования карт к целям.</p>'+
    ([...new Set(combos.map(([a,b])=>esc(a.name)+' → '+esc(b.name)+' · сброс '+((a.cost||0)+(b.cost||0))))].map(t=>'<p>'+t+'</p>').join('')||'Нет пары с доступной оплатой'));
   window.waves37(pane,history,moves);
   pane.querySelectorAll('[data-room35]').forEach(n=>n.onclick=()=>{pin=pin===n.dataset.room35?'':n.dataset.room35;hunt()});
 }

 function preferences(){
   const levels=[['mix-music','Музыка'],['mix-air','Окружение'],['talk24','Голоса'],['mix-effects','Действия']];
   menu('Настройки партии','options','<div class="mix35">'+levels.map(([id,label])=>{
     const v=$('#'+id).value;
     return '<label>'+label+'<input type="range" min="0" max="100" value="'+v+'" data-volume="'+id+'"><output>'+v+'%</output></label>';
   }).join('')+'</div><p><button id="profiles44">Стиль игры</button><button id="mute35">'+(sound.enabled?'Выключить звук':'Включить звук')+'</button><button id="music35">Фоновая музыка · '+($('#music-btn').getAttribute('aria-pressed')==='true'?'вкл':'выкл')+'</button></p>'+
   '<div class="config36"><label>Камера<select id="camera36"><option value="auto">Автоматическая</option><option value="tactical">Тактическая · без приближения</option><option value="film">Кинематографическая · все ходы</option></select></label>'+
   '<label>Графика<select id="quality36">'+$('#quality22').innerHTML+'</select></label></div>'+
   '<div id="options50"></div><label><input type="checkbox" id="advice36"> Подсказки по снаряжению</label><label><input type="checkbox" id="mix36"> Динамическая громкость музыки</label>'+
   '<label><input id="warn35" type="checkbox" '+($('#guard29').checked?'checked':'')+'> Предупреждать о потере предметов и возможности побега</label>'+
   '<label><input id="clips35" type="checkbox" '+(localStorage.getItem('clips35')!=='0'?'checked':'')+'> Показывать важные события</label>'+
   '<p><button id="camera35">Камера и командные отметки</button><button id="layout35">'+(game.classList.contains('screen33')?'Все панели':'Весь экран')+'</button><button id="leave35">Покинуть игру</button></p>');
   window.options37(pane);window.settings38(pane);
   for(const n of pane.querySelectorAll('[data-volume]'))n.oninput=()=>{
     const src=$('#'+n.dataset.volume);src.value=n.value;src.dispatchEvent(new Event('input',{bubbles:true}));
     n.nextElementSibling.textContent=n.value+'%';
   };
   $('#profiles44').onclick=()=>{hide();$('#style44').click()};
   $('#mute35').onclick=()=>{$('#sound-btn').click();preferences()};
   $('#music35').onclick=()=>{$('#music-btn').click();preferences()};
   $('#warn35').onchange=()=>$('#guard29').click();
   $('#clips35').onchange=e=>{localStorage.setItem('clips35',Number(e.target.checked));if(!e.target.checked)stop()};
   $('#camera36').value=localStorage.getItem('camera36')||'auto';
   $('#camera36').onchange=e=>{localStorage.setItem('camera36',e.target.value);game.dataset.camera36=e.target.value;board.dispatchEvent(new Event('skip36'))};
   window.settings50($('#options50'));window.cameras51($('#options50'));
   const quality=$('#quality22');
   $('#quality36').value=quality.value;
   $('#quality36').onchange=e=>{quality.value=e.target.value;quality.dispatchEvent(new Event('input',{bubbles:true}));quality.dispatchEvent(new Event('change'))};
   for(const id of ['advice36','mix36']){
     const input=$('#'+id);input.checked=localStorage.getItem(id)!=='0';
     input.onchange=()=>{localStorage.setItem(id,Number(input.checked));game.dispatchEvent(new Event('preferences36'))};
   }
   $('#camera35').onclick=()=>{hide();options.click()};
   $('#layout35').hidden=!game.classList.contains('screen33')&&$('#open33').hidden;
   $('#layout35').onclick=()=>{hide();$(game.classList.contains('screen33')?'#exit33':'#open33').click()};
   $('#leave35').onclick=()=>{hide();$('#leave-btn').click()};
 }
 function circle(piece){
   const h=me(),hunter=isMonster();
   const entries=[],locked=[];
   if(!hunter&&!canAct()&&!$('#actions [data-action=finish-free]:enabled')&&!$('#inventory [data-give]:enabled'))return false;
   for(const [key,text] of [['move','Идти'],['search',hunter?'Искать':'Обыск'],['repair','Ремонт'],['clear-fear','Снять страх'],['use-special','Предмет'],['secret-step','Проход'],['unbarricade','Баррикада'],['finish-free','Завершить']]){
     const n=$('#actions [data-action="'+key+'"]');
     if(n)(n.disabled?locked:entries).push([text,()=>n.click(),n]);
   }
   if(!hunter&&$('#inventory [data-give]:enabled'))entries.push(['Обмен',()=>board.trade49()]);
   if(hunter||$('#actions [data-action=move]:enabled'))entries.push([hunter?'Охота':'Маршрут',()=>open()]);
   if(!hunter){
     entries.push(['Побег',()=>board.open44('goals')],['Рюкзак',()=>board.open44('bag')]);
   }else{
     for(const c of document.querySelectorAll('#killer-hand .killer-card:enabled')){
       const card=getState().hand.find(i=>i.uid===c.dataset.card);
       if(card)entries.push([card.name,()=>c.click(),c]);
     }
   }
   if(!entries.length)return false;
   if(h.position)entries.push(['Осмотр',()=>board.inspect43(h.position)]);
   entries.push(...locked);
   wheel.replaceChildren();
   const rect=piece.getBoundingClientRect(),size=Math.min(348,innerWidth-8,innerHeight-8),r=size/2;
   wheel.style.cssText='width:'+size+'px;height:'+size+'px;left:'+Math.min(innerWidth-size-4,Math.max(4,rect.left+rect.width/2-r))+'px;top:'+Math.min(innerHeight-size-4,Math.max(4,rect.top+rect.height/2-r))+'px';
   const center=append(wheel,'button','center35',h.characterName.split(' ')[0]+' ×');center.insertAdjacentHTML('afterbegin',photo40(h.character));center.setAttribute('aria-label',h.characterName+' · Закрыть меню');center.onclick=()=>wheel.close();
   const count=size<320?4:6;
   let page=0;
   function arrange(){
     wheel.querySelectorAll('button:not(#center35)').forEach(n=>n.remove());
     const items=entries.slice(page*count,page*count+count);
     if(entries.length>count)items.push(['Ещё '+(page+1)+'/'+Math.ceil(entries.length/count),()=>{
       page=(page+1)%Math.ceil(entries.length/count);arrange();wheel.children[1].focus();
     },null,true]);
     items.forEach(([text,fn,source,next],i)=>{
       const n=append(wheel,'button','',text),a=i*2*Math.PI/items.length;
       n.style.left=50+34*Math.sin(a)+'%';n.style.top=50-37*Math.cos(a)+'%';
       n.source25=source;
       const glyph=source?.querySelector('svg');
       if(glyph)n.prepend(glyph.cloneNode(true));
       else n.insertAdjacentHTML('afterbegin',icon(({'Побег':'passage','Рюкзак':'tools','Обмен':'keep','Маршрут':'move'})[text]||(next?'move':'attack')));
       if(source?.querySelector('.noise-warning')){n.insertAdjacentHTML('afterbegin','<b class="loud44" aria-label="Шум">▲</b>');n.title='Действие создаёт шум'}
       if(source?.disabled){
         n.className='locked51';n.setAttribute('aria-label',text+' · Почему недоступно? '+source.title);n.title=source.title;
         n.onclick=()=>{center.textContent=source.title||'Недоступно';center.classList.add('reason51');center.setAttribute('aria-live','polite')};
       }else n.onclick=()=>{if(!next)wheel.close();fn()};
     });
   }
   arrange();
   wheel.onkeydown=e=>{
     if(!e.key.startsWith('Arrow'))return;
     const list=[...wheel.querySelectorAll('button')],delta=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
     list[(list.indexOf(document.activeElement)+delta+list.length)%list.length].focus();
     e.preventDefault();e.stopPropagation();
   };
   wheel.showModal();return true;
 }
 board.circle44=piece=>{
   const s=getState();
   if(piece&&s?.status==='playing'&&!s.paused&&!s.spectator&&!pending()&&!s.pendingAttack&&!s.pendingSearch&&!s.awaitingAmulet&&!s.maniacBarricades&&['monster','survivors'].includes(s.phase))
     return circle(piece);
 };
 wheel.onclick=e=>{if(e.target===wheel)wheel.close()};
 board.addEventListener('click',e=>{
   const n=e.target.closest('.token[data-piece]'),s=getState();
   if(!n||(!isMonster()&&$('#team-tools[open]'))||s?.status!=='playing'||s.spectator||s.paused||pending()||e.shiftKey||e.ctrlKey||
      n.dataset.piece!==(isMonster()?'killer':s.youId)||s.pendingAttack||s.pendingSearch||s.awaitingAmulet||s.maniacBarricades||
      !['monster','survivors'].includes(s.phase))return;
   if(circle(n)){e.stopImmediatePropagation();e.preventDefault()}
 },true);
 function stop(){queue=[];clearTimeout(timer);moment.hidden=true}
 function show(){
   clearTimeout(timer);
   if(!queue.length||document.hidden){stop();return}
   const [symbol,title,detail]=queue.shift();
   moment.hidden=false;moment.innerHTML='<i>'+symbol+'</i><strong>'+esc(title)+'</strong><small>'+esc(detail)+'</small><span>×</span>';
   moment.title='Пропустить';timer=setTimeout(show,1700);
 }
 moment.onclick=show;
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 function clear(){
   hide();stop();history=[];pin='';noiseIds.clear();eye.textContent='';delete game.dataset.hunter35;
 }
 function update(old,s){
   if(s.status!=='playing'){clear();return}
   if(old?.status!=='playing'||old.matchId!==s.matchId||old.controllerId!==s.controllerId)clear();
   const hunter=isMonster();game.toggleAttribute('data-hunting',hunter);game.dataset.hunter35=s.killerCharacter;
   eye.textContent=hunter?'Ходы '+s.killerActions+'/2':s.radio.complete?'Спасение · '+s.radio.countdown:'';
   fast.textContent=normal.textContent=hunter?'Охота':'Тактика';
   fast.hidden=normal.hidden=s.spectator||s.editor;
   wheel.close();
   if(mode&&mode!=='options'&&pane.open){
     if(mode==='hunt'&&hunter)hunt();
     else if(mode==='route'&&!hunter&&old?.youId===s.youId&&old.phase===s.phase&&route[0]===me()?.position&&old.barricades.join()===s.barricades.join())planner();
     else hide();
   }
   if(hunter){
     for(const n of s.noises)if(!noiseIds.has(n.id)){
       history.push({id:n.roomId,round:s.round});noiseIds.add(n.id);
     }
     history=history.slice(-32);
   }
   if(s.paused||document.hidden||s.spectator||!$('#cinema18').checked||document.body.matches('.economy,.still-manor')||
      localStorage.getItem('clips35')==='0'||localStorage.getItem('evening34-motion')==='0'){stop();return}
   queue.push(...news35(old,s,hunter));if(moment.hidden&&queue.length)show();
 }
 return {update,clear};
};
