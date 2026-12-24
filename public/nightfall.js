'use strict';
const kinds42='axe map toolbox adrenaline whiskey trap herb key ammo sword amulet shortSword revolver sedative fertilizer lantern flare bandage camera barricade'.split(' ');
function art42(kind){
 const i=kinds42.indexOf(kind);
 if(i>=18)return '<i aria-hidden="true" class="object42 side42" style="background-position:'+(i===18?50:100)+'% 100%"></i>';
 return i<0?'':'<i aria-hidden="true" class="object42" style="background-position:'+i%6*20+'% '+Math.floor(i/6)*50+'%"></i>';
}
const intent42=['Ищу ключ','Ремонтирую','Нужна аптечка','Нужны патроны','Встречаемся','Не входить','Готов к побегу'];
function hint42(s,h,room,path,byId){
 const from=h.position,id=room.id;
 const direct=path(from,id,15,true),open=path(from,id,15);
 const hunter=s.killerPosition||s.lastKnownKillerPosition;
 const distance=hunter?path(id,hunter,15,true).length-1:-1;
 const steps=open.length-1, sprint=h.character==='william'&&steps===3&&!s.flare;
 const lines=[room.code+' · '+room.name];
 if(steps<0)lines.push('Путь перекрыт баррикадами');
 else if(!steps)lines.push('Вы здесь');
 else lines.push(steps+' пер. · '+open.map(x=>byId(x).code).join(' → ')+(direct.length<open.length?' · обход баррикады':''));
 if(steps>0)lines.push(steps>(h.character==='william'?3:2)?'Нужно несколько ходов':sprint?'▲ Третий шаг создаст шум':'Движение без шума');
 if(room.search)lines.push(!s.searchCardsLeft?'Колода поиска пуста':s.killerPosition===id?'Убийца мешает поиску':h.character==='anna'||h.silent||s.flare?'Бесшумный поиск':'▲ Поиск может создать шум');
 else lines.push('Нет знака поиска');
 if(distance>=0)lines.push((s.killerPosition?'Убийца':'Последняя отметка')+' · '+distance+' пер. без учёта баррикад');
 return lines.join('\n');
}
function event42(e){
 if(e.combat||['combat','wound','defend','gunshot'].includes(e.cue||e.sound))return 'fight';
 if(/search|item|give|ammo|heal|key|swap|exchange|drawer/.test(e.cue||e.sound))return 'item';
 if(e.move||/move|step|escape/.test(e.cue||e.sound))return 'walk';
 return 'other';
}
function rate42(a,b){return b?(100*a/b).toFixed(1)+'%':'—'}
if(typeof module==='object')module.exports={hint42,event42,art42,kinds42,rate42};
else window.installNight42=({getState,me,isMonster,movePath,roomById,socket,toast,esc})=>{
 const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
 const game=$('#game'),board=$('#manor-map'),bar=$('#bar39');
 const add=(tag,id,parent=document.body)=>{const a=document.createElement(tag);if(id)a.id=id;parent.append(a);return a};
 const motion=()=>!document.body.matches('.economy,.still-manor')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&$('#scene-speed').value!=='off';
 const info=add('output','read42');info.hidden=true;
 const opts=add('label','prefs42',$('#pref-hints').parentElement.parentElement);
 opts.innerHTML='<input type="checkbox" id="tips42"> Маршруты при наведении';
 const tips=$('#tips42');tips.checked=localStorage.getItem('tips42')!=='0';
 tips.onchange=()=>{localStorage.setItem('tips42',tips.checked?'1':'0');info.hidden=true};
 const target=e=>e.target.closest('.map-room[data-room],#layer39 [data-place]');
 let show;
 board.addEventListener('pointerover',e=>{
   const n=target(e),s=getState(),h=me();
   if(!tips.checked||!n||e.pointerType==='touch'||s?.status!=='playing'||isMonster()||!h?.position||!h.hp||s.spectator)return;
   clearTimeout(show);
   const id=n.dataset.place||n.dataset.room;
   show=setTimeout(()=>{
     if(s!==getState()||!n.isConnected)return;
     info.textContent=hint42(s,h,roomById(id),movePath,roomById);
     info.hidden=false;
     info.style.left=Math.max(6,Math.min(innerWidth-info.offsetWidth-6,e.clientX+18))+'px';
     info.style.top=Math.max(6,Math.min(innerHeight-info.offsetHeight-6,e.clientY-info.offsetHeight-12))+'px';
   },440);
 });
 function hide(){clearTimeout(show);info.hidden=true}
 for(const name of ['pointerout','pointerdown','wheel'])board.addEventListener(name,hide);
 window.addEventListener('blur',hide);
 const call=add('button','call42',bar);call.textContent='Метка';call.title='Сообщить союзникам о намерении';
 const pop=add('dialog','send42');
 pop.innerHTML='<button data-x>Закрыть ×</button><h2>План команды</h2><label>Где <select>'+MANOR.rooms.map(r=>'<option value="'+r.id+'">'+r.code+' · '+r.name+'</option>').join('')+'</select></label><div>'+intent42.map((v,i)=>'<button data-sign="'+i+'">'+v+'</button>').join('')+'</div><small>Только для выживших · до конца раунда</small>';
 pop.querySelector('[data-x]').onclick=()=>pop.close();
 call.onclick=()=>{pop.querySelector('select').value=me().position;pop.showModal()};
 const pins=new Map();
 function clear(){for(const n of pins.values())n.remove();pins.clear();pop.close()}
 function mark(d){
   const s=getState();
   if(s?.status!=='playing'||s.crossroads||s.spectator||isMonster()||s.matchId!==d.match||s.round!==d.round)return;
   pins.get(d.id)?.remove();
   const n=add('output','',board);pins.set(d.id,n);
   n.className='mark42';n.dataset.loc=d.room;n.textContent=d.name+' · '+intent42[d.sign];
   n.title=n.textContent;toast(n.textContent+' · '+roomById(d.room).code);
   locate();
 }
 function locate(){
   const counts={};
   for(const n of pins.values()){
     const r=roomById(n.dataset.loc),o=board.orbit39;
     const [x,y,z]=o?.project42?o.project42(r.x*413,r.y*320,3):[413*r.x,320*r.y,0];
     n.hidden=x<0||x>413||y<0||y>320||Math.abs(z)>1;
     const i=counts[r.id]||0;counts[r.id]=i+1;
     n.style.left=Math.max(12,Math.min(88,100*x/413))+'%';n.style.top='calc('+Math.min(88,100*y/320)+'% + '+(12+i*20)+'px)';
   }
 }
 board.addEventListener('project42',locate);
 pop.onclick=e=>{
   const n=e.target.closest('[data-sign]');if(!n)return;
   const s=getState();
   socket.emit('brief38',{round:s.round,match:s.matchId,intent:{sign:+n.dataset.sign,room:pop.querySelector('select').value}},r=>{
     pop.close();if(!r?.ok)toast(r?.error||'Не удалось поставить отметку')
   });
 };
 socket.on('intent42',mark);
 const focus=add('button','focus42',bar);focus.textContent='Кино';focus.title='Скрыть панели до наведения';
 let sleep;
 function wake(){
   game.classList.remove('idle42');clearTimeout(sleep);
   if(!game.classList.contains('full42'))return;
   sleep=setTimeout(()=>{
     const s=getState();
     if(s?.status==='playing'&&!s.pendingSearch&&!s.pendingAttack&&!s.paused&&!s.pendingHandDiscard&&!document.querySelector('dialog[open]')&&!$('#actions').matches(':hover,:focus-within')&&!$('#seats33').matches(':hover,:focus-within'))game.classList.add('idle42')
   },3800)
 }
 function mode(on){
   game.classList.toggle('full42',on);focus.setAttribute('aria-pressed',String(on));
   focus.textContent=on?'Из кино':'Кино';
   if(on){board.prior42=board.follow41;board.follow41=true;const pin=$('.pin41');pin.setAttribute('aria-pressed','true');pin.textContent='Стоп'}
   else if(board.prior42!==undefined){board.follow41=board.prior42;delete board.prior42;const pin=$('.pin41');pin.setAttribute('aria-pressed',String(board.follow41));pin.textContent=board.follow41?'Стоп':'Следить'}
   wake()
 }
 focus.onclick=()=>mode(!game.classList.contains('full42'));
 game.addEventListener('pointermove',()=>{if(game.classList.contains('full42'))wake()},{passive:true});
 game.addEventListener('pointerdown',wake,true);game.addEventListener('focusin',wake);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog[open]')&&game.classList.contains('full42'))mode(false)});
 const dest=n=>n.closest('[data-seat33],[data-hero]');
 let uid;
 const source=n=>[...document.querySelectorAll('#inventory [data-give]:enabled')].find(b=>b.dataset.give===uid&&b.dataset.recipient===(n?.dataset.seat33||n?.dataset.hero));
 $('#inventory').addEventListener('dragstart',e=>{
   const c=e.target.closest('.item-card');if(!c)return;
   uid=c.dataset.pointerItem;e.dataTransfer.setData('text/plain',uid);
   for(const n of all('[data-seat33],[data-hero]'))if(source(n))n.classList.add('receive42')
 });
 function stop(){uid=null;for(const n of all('.receive42'))n.classList.remove('receive42')}
 document.addEventListener('dragend',stop);
 game.addEventListener('dragover',e=>{if(uid&&source(dest(e.target)))e.preventDefault()});
 game.addEventListener('drop',e=>{
   if(!uid)return;
   const b=source(dest(e.target));stop();if(!b)return;
   e.preventDefault();e.stopPropagation();
   if(confirm(b.textContent+'? Будет потрачено дополнительное действие.'))b.click();
 },true);
 const filter=add('select','events42',$('#history .section-title'));
 filter.setAttribute('aria-label','События по типу');
 const options='<option value="">Все события</option><option value="fight">Бои</option><option value="walk">Движение</option><option value="item">Предметы</option><option value="other">Остальное</option>';
 filter.innerHTML=options;
 filter.onchange=()=>{for(const n of all('#log-items [data-event]'))n.hidden=!!filter.value&&n.dataset.type42!==filter.value};
 window.timeline42=(report,seek,parent)=>{
   const d=add('details','time42',parent);add('summary','',d).textContent='Хроника партии';
   const f=add('select','',d);f.innerHTML=options;f.setAttribute('aria-label','Показать эпизоды');
   const body=add('div','',d);
   f.onchange=()=>{
     body.replaceChildren();
     report.events.forEach((v,i)=>{
       if(f.value&&event42(v)!==f.value)return;
       const b=add('button','',body);b.textContent='Р'+v.round+' · '+v.text+(v.combat?' · '+v.combat.total+' против '+v.combat.strength:'');
       b.onclick=()=>seek(i);
     })
   };
   d.ontoggle=()=>{if(d.open)f.onchange()}
 };
 // Capture the visible card before the server replaces the hand. Only animate an accepted decision.
 let choice42;
 $('#actions').addEventListener('click',e=>{
   const n=e.target.closest('[data-action="keep-search"],[data-action="drop-search"]');
   const face=$('#actions [data-object26] .object42'),s=getState();
   if(n&&!n.disabled&&s?.pendingSearch&&face&&motion())choice42={uid:s.pendingSearch.uid,rect:face.getBoundingClientRect(),kind:s.pendingSearch.kind,keep:n.dataset.action==='keep-search'};
 },true);
 function settle(old,s){
   if(!choice42)return;
   if(s.status!=='playing'||old?.matchId!==s.matchId||old.youId!==s.youId||!motion()){choice42=null;return}
   if(s.pendingSearch)return;
   const {uid,rect,kind,keep}=choice42;choice42=null;
   if(old?.pendingSearch?.uid!==uid||!rect.width)return;
   const dest=keep?$('#inventory [data-pointer-item="'+CSS.escape(uid)+'"]')||$('#goal33'):$('#history');
   const end=dest?.getBoundingClientRect();
   const x=end?.width?end.x+end.width/2:innerWidth-45,y=end?.width?end.y+end.height/2:keep?105:innerHeight-35;
   const n=add('div','',document.body);n.innerHTML=art42(kind);
   Object.assign(n.style,{position:'fixed',width:'64px',height:'64px',pointerEvents:'none',zIndex:41000,left:rect.x+'px',top:rect.y+'px'});
   const anim=n.animate([{transform:'scale(1)'},{transform:'translate('+(x-rect.x-32)+'px,'+(y-rect.y-32)+'px) rotate('+(keep?7:60)+'deg) scale(.34)',opacity:0}],{duration:540,easing:'ease-in-out'});
   anim.onfinish=anim.oncancel=()=>n.remove()
 }
 const reveal=add('div','find42',board);reveal.hidden=true;
 let end;
 function play(h,label,kind){
   if(!motion()||!h?.position)return;
   const r=roomById(h.position);
   const [x,y]=board.orbit39?.project42?.(r.x*413,r.y*320,4)||[413*r.x,320*r.y];
   reveal.style.left=Math.max(16,Math.min(84,x/4.13))+'%';reveal.style.top=Math.max(18,Math.min(81,y/3.2))+'%';
   reveal.innerHTML=(kind?art42(kind):photo40(h.character))+'<strong>'+esc(label)+'</strong>';reveal.hidden=false;
   clearTimeout(end);end=setTimeout(()=>reveal.hidden=true,1700)
 }
 return (prev,s)=>{
   hide();stop();settle(prev,s);
   for(const node of all('.pass42'))node.classList.remove('pass42');
   if(prev?.matchId!==s.matchId||prev?.round!==s.round||s.status!=='playing'){clear();filter.value='';reveal.hidden=true}
   if(s.status!=='playing'){mode(false);return}
   call.hidden=!!(s.crossroads||s.paused||s.spectator||s.editor||isMonster()||s.phase!=='survivors');
   if(call.hidden)pop.close();locate();wake();
   for(const c of all('#inventory .item-card'))c.draggable=!!c.parentElement.querySelector('[data-give]:enabled');
   for(const n of all('#log-items [data-event]')){
     if(n.dataset.type42)continue;
     const e=s.log.find(a=>String(a.id)===n.dataset.event);if(!e)continue;
     n.dataset.type42=event42(e);
     const actor=s.players.find(h=>h.id===e.actorId)||s.players.find(h=>h.characterName&&e.text.includes(h.characterName));
     const icon=({key:'key',gunshot:'revolver',axe:'axe',heal:'bandage',trap:'trap',whiskey:'whiskey',barricade:'barricade'})[e.sound];
     if(icon)n.insertAdjacentHTML('beforeend',art42(icon));
     if(actor)n.insertAdjacentHTML('afterbegin',photo40(actor.character));
     if(e.sound==='combat'&&s.lastCombat&&s.log.find(v=>v.sound==='combat')===e){
       const dice=s.lastCombat.dice||[];if(dice.length)add('small','',n).textContent='⚄ '+dice.join(' + ')
     }
   }
   filter.onchange();
   const h=me();
   if(!s.spectator&&!isMonster()&&h?.character==='sofia'&&h.hp&&!h.escaped&&s.phase==='survivors'){
     for(const id of MANOR.passageExits[h.position]||[])
       for(const n of all('.map-room[data-room="'+id+'"],#layer39 [data-place="'+id+'"]'))n.classList.add('pass42')
   }
   if(prev?.status!=='playing'||prev.matchId!==s.matchId)return;
   if(!h||isMonster()||s.spectator)return;
   if(s.pendingSearch&&s.pendingSearch.uid!==prev.pendingSearch?.uid){
     play(h,(h.character==='anna'?'Без шума · ':'')+s.pendingSearch.name,s.pendingSearch.kind);
     board.search42={id:h.position,at:performance.now()};
   }else if(s.movement?.piece===h.id&&s.movement.route?.length===4&&h.character==='william')play(h,'Спринтер');
   else if(h.character==='sofia'&&s.movement?.piece===h.id&&s.movement.route?.length===2&&MANOR.passageExits[s.movement.route[0]]?.includes(h.position))play(h,'Тайный проход');
   else if(h.character==='johnson'&&s.radio.progress-prev.radio.progress===3)play(h,'Инженер · +3','toolbox');
   else if(h.character==='marco'&&s.players.some(a=>a.hp>prev.players.find(b=>b.id===a.id)?.hp))play(h,'Перевязка','bandage');
 };
};

if(typeof window!=='undefined'){
 const trigger42=document.createElement('button');trigger42.id='study42';trigger42.textContent='Баланс · 1 млн партий';
 document.querySelector('#archive').after(trigger42);
 const dialog42=document.createElement('dialog');dialog42.id='audit42';document.body.append(dialog42);
 trigger42.onclick=async()=>{
   dialog42.showModal();dialog42.textContent='Загружаем результаты…';
   try{
     const [now,prev,base]=await Promise.all(['/million43.json','/audit42.json','/balance.json'].map(url=>fetch(url).then(r=>r.json())));
     const {groups:g,items,longest}=now;
     const titles={'Классика':'Без планов и распутья','Оба варианта':'Планы и распутье',ghost:'Призрак',butcher:'Мясник',maniac:'Маньяк',keys39:'Сначала ключи',radio39:'Сначала ремонт'};
     const names=WHISPER_CONTENT.survivors;
     const title=k=>titles[k]||names[k]?.name||k.split(' / ').map(t=>names[t]?.name.split(' ')[0]||t).join(' · ');
     const sections={'Обзор':['Все'],'Стратегии':['keys39','radio39'],'Убийцы':['ghost','butcher','maniac'],'Выжившие':Object.keys(names),'Составы':Object.keys(g).filter(k=>k.includes(' / ')),'Варианты':['Классика','Планы','На распутье','Оба варианта'],'Сложность':Object.keys(g).filter(k=>/^Навыки|^В\d/.test(k)),'Предметы':Object.keys(items)};
     const all=g['Все'];
     dialog42.innerHTML='<button data-x>Закрыть ×</button><h2>Баланс особняка</h2><p>1 000 000 новых партий ботов · 500 000 пар с одинаковой раздачей · 5 400 сочетаний настроек</p><nav></nav><section></section><footer>Среднее число раундов — '+(all.rounds/all.n).toFixed(2)+', максимум — '+longest+'. Исключено пар по лимиту ходов — '+all.capped/2+'. В группах вариантов объединены все уровни навыков. Показатели составов отражают исход команды. Они не доказывают преимущество героя или предмета. Вариант «На распутье» допускает несколько выходов в одной партии.</footer>';
     dialog42.querySelector('[data-x]').onclick=()=>dialog42.close();
     const labels={axe:'Топор',map:'План здания',toolbox:'Ящик с инструментами',adrenaline:'Адреналин',whiskey:'Виски',trap:'Капкан',herb:'Лекарственное растение',key:'Ключ',ammo:'Патроны',sword:'Меч',amulet:'Амулет',shortSword:'Короткий меч',revolver:'Револьвер',sedative:'Транквилизатор',fertilizer:'Удобрение',lantern:'Фонарь',flare:'Петарда'};
     const output=dialog42.querySelector('section');
     for(const [label,keys] of Object.entries(sections)){
       const b=document.createElement('button');dialog42.querySelector('nav').append(b);b.textContent=label;
       b.onclick=()=>{
         for(const btn of dialog42.querySelectorAll('nav button'))btn.setAttribute('aria-pressed',String(btn===b));
         const gear=label==='Предметы';
         output.innerHTML='<div class="rows42">'+keys.map((key,i)=>{
           const r=gear?items[key]:g[key],percent=gear?rate42(r.taken,r.shown):rate42(r.survivors,r.n);
           return '<button data-row42="'+i+'" style="--pct:'+percent+'">'+(gear?art42(key)+(labels[key]||key):title(key))+' <b>'+percent+'</b></button>';
         }).join('')+'</div><article></article>';
         const a=output.querySelector('article');
         for(const n of output.querySelectorAll('button')){
           n.onclick=()=>{
             const key=keys[n.dataset.row42],r=gear?items[key]:g[key];
             for(const other of output.querySelectorAll('button'))other.setAttribute('aria-pressed',String(n===other));
             const earlier=gear?prev.items[key]:prev.groups[key];
             const compare43=gear?{'Взяли в выборке 54 тыс.':rate42(earlier.taken,earlier.shown)}:{
               'Победы выживших · предыдущий миллион':rate42(base[key]?.survivors,base[key]?.n),
               'Победы выживших · 54 тыс.':rate42(earlier.survivors,earlier.n),
               'Разница с предыдущим миллионом':base[key]?.n?((r.survivors/r.n-base[key].survivors/base[key].n)*100).toFixed(2)+' п. п.':'—',
               'Колода экипировки исчерпана':rate42(r.empty,r.n),
               'План здания не предлагался':rate42(r.neverOffered,r.n),
               'Отказались от плана':rate42(r.declined,r.n),
               ...(key==='Все'?{'В паре победили только с приоритетом ключей':r.pairs39.keysOnly,'Только с приоритетом ремонта':r.pairs39.radioOnly,'С обеими стратегиями':r.pairs39.both,'Ни с одной':r.pairs39.neither}:{})
             };
             const rows=gear?{'Предложено':r.shown,'Взяли':rate42(r.taken,r.shown),'Использовали из взятых':rate42(r.used,r.taken),'Победа команды при выборе':rate42(r.won,r.taken)}:{
               'Партий':r.n,'Победа выживших':rate42(r.survivors,r.n),'Победа убийцы':rate42(r.monster,r.n),'Совместная':rate42(r.shared,r.n),'Среднее число раундов':(r.rounds/r.n).toFixed(2),'Побег через Холл':rate42(r.hall,r.n),'Побег через Сад':rate42(r.garden,r.n),'Дождались спасения':rate42(r.radio,r.n),'План здания предложен':rate42(r.offered,r.n),'Взяли план':rate42(r.map,r.n),'Убийца выиграл после исчерпания колоды без комплекта ключей и ремонта':rate42(r.blocked||0,r.n)};
             a.innerHTML='<h3>'+(gear?labels[key]||key:title(key))+'</h3>'+Object.entries({...rows,...compare43}).map(([k,v])=>'<p>'+k+'<b>'+v+'</b></p>').join('')+'<small>'+(gear?'Полосы показывают долю взятых карт. Для постоянных предметов расход может не фиксироваться.':'Полосы показывают победы выживших. Последний показатель отмечает тяжёлые ситуации, без доказательства неизбежного поражения.')+'</small>';
           };
         }
         output.querySelector('button').click()
       }
     }
     dialog42.querySelector('nav button').click();
   }catch{dialog42.textContent='Отчёт недоступен. ';const c=document.createElement('button');c.textContent='Закрыть';c.onclick=()=>dialog42.close();dialog42.append(c)}
 }
}
