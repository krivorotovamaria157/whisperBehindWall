'use strict';
function coordination22(s,rooms){
 if(s.crossroads||s.spectator)return [];
 const notes=[],members=s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped);
 for(const [turn,jobs] of [[s.round,s.tasks],[s.round+1,s.nextTasks]]){
   const list=members.filter(h=>jobs?.[h.id]);
   if(!list.length)continue;
   const dest=h=>jobs[h.id].path.at(-1),task=h=>jobs[h.id].task;
   const note=t=>notes.push('Р'+turn+' · '+t);
   if(list.filter(h=>task(h)==='repair').length>1)note('Один ремонт за раунд. Второй герой может заняться поиском.');
   for(const h of list){
     const n=h.characterName.split(' ')[0],at=dest(h);
     if(task(h)==='repair'&&(at!=='s1'||s.radio.complete||turn===s.round&&s.radio.repairedThisRound))note(n+' · '+(at!=='s1'?'передатчик находится в С1':'ремонт уже выполнен'));
     if(task(h)==='search'&&!rooms.find(r=>r.id===at)?.search)note(n+' · в этой комнате нет поиска.');
     if(jobs[h.id].path.some((v,i,a)=>i&&s.barricades.includes([v,a[i-1]].sort().join('|'))))note(n+' · проход перекрыт, потребуется снять баррикаду.');
     if(turn===s.round&&h.position!==at&&['search','repair','heal'].includes(task(h)))note(n+' · после обычного перемещения основное действие будет потрачено.');
     if(task(h)==='meet'&&list.every(v=>v===h||dest(v)!==at)&&list.length===members.length)note(n+' · в этой точке нет запланированной встречи.');
     for(const ally of list.filter(v=>v!==h&&dest(v)===at)){
       const has=(p,k)=>p.inventory?.some(c=>c.kind===k);
       const title=n+' + '+ally.characterName.split(' ')[0]+' · ';
       if(has(h,'revolver')&&!has(h,'ammo')&&has(ally,'ammo'))note(title+'соедините патроны с револьвером для защиты +4.');
       if(h.character==='marco'&&has(h,'bandage')&&ally.hp===1)note(title+'Марко может перевязать раненого.');
       if(h.character==='johnson'&&!has(h,'toolbox')&&has(ally,'toolbox'))note(title+'передайте ящик инженеру для усиленного ремонта.');
     }
   }
 }
 return [...new Set(notes)];
}
function possibilities22(at,steps,graph,blocked){
 const set=new Set([at]);
 for(let i=0;i<steps;i++)for(const a of [...set])for(const b of graph[a]||[]){
   if(!blocked.includes([a,b].sort().join('|')))set.add(b);
 }
 return [...set];
}
if(typeof module!=='undefined')module.exports={coordination22,possibilities22};
if(typeof window!=='undefined')window.installMansion=({getState,me,isMonster,socket,esc,roomById,sound})=>{
 const $=q=>document.querySelector(q),board=$('#manor-map'),game=$('#game');
 const still=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const animated=()=>!still()&&$('#cinema18').checked;
 const ui=document.createElement('fieldset');
 ui.id='mix22';ui.innerHTML='<legend>Особняк</legend><label>Графика<select id="quality22"><option value="auto">Авто</option><option value="low">Экономный</option><option value="normal">Стандартный</option><option value="high">Высокий</option><option value="ultra">Ультра</option></select></label><small id="meter22"></small><label><input id="rain22" type="checkbox"> Погода</label><label><input id="talk22" type="checkbox"> Реплики героев</label><label><input id="captions22" type="checkbox"> Субтитры</label>';
 $('#reading').prepend(ui);
 const fps=$('#meter22');
 board.addEventListener('fps22',e=>fps.textContent=e.detail+' кадров/с · 3D'+(board.classList.contains('lite21')?' · облегчённый':''));
 const sky=document.createElement('div');sky.className='sky22';sky.setAttribute('aria-hidden','true');
 sky.innerHTML='<i></i><b></b><em></em>';board.append(sky);
 const compact=document.createElement('button');compact.id='shelf22';compact.textContent='Свернуть панель';compact.title='Оставить основные действия на виду';
 $('.table-bar').prepend(compact);
 compact.onclick=()=>$('#simple19').click();
 function setup(){
   const q=$('#quality22').value;
   board.dataset.quality=q;board.dataset.weather=$('#rain22').checked?'on':'off';
   if(q!=='auto')board.classList.remove('lite21');
   $('#auto21').disabled=q!=='auto';
   compact.hidden=$('#simple19').checked;
   fps.textContent=board.classList.contains('volume')?'Измеряю частоту кадров…':'Для 3D включите объёмный вид.';
   sky.hidden=!animated()||board.dataset.weather==='off'||q==='low';
   if(!$('#talk22').checked)stopVoice();
   if(!$('#captions22').checked)subtitle.hidden=true;
 }
 for(const id of ['quality22','rain22','talk22','captions22']){
   const n=$('#'+id),v=localStorage.getItem('manor-'+id);
   if(n.type==='checkbox')n.checked=v==null?true:v==='1';else n.value=v||'auto';
   n.onchange=()=>{
     if(id==='quality22'&&['high','ultra'].includes(n.value)&&!still()&&!$('#use-volume').checked){
       $('#use-volume').checked=true;$('#use-volume').dispatchEvent(new Event('input'));
     }
     localStorage.setItem('manor-'+id,n.type==='checkbox'?Number(n.checked):n.value);setup()};
 }
 for(const id of ['#simple19','#cinema18','#pref-economy','#use-volume'])$(id).addEventListener('change',setup);

 const radio=document.createElement('button');radio.id='receiver22';radio.textContent='Передатчик';radio.className='map-zoom';$('#map-center').before(radio);
 const mapBtn=document.createElement('button');mapBtn.id='case22';mapBtn.textContent='Улики';mapBtn.className='map-zoom';$('#layers-btn').after(mapBtn);
 const dlg=document.createElement('dialog');dlg.className='atlas night-menu';dlg.id='panel22';document.body.append(dlg);
 dlg.onkeydown=e=>e.stopPropagation();
 function open(title,html){
   dlg.innerHTML='<header><h2>'+esc(title)+'</h2><button id="close22">Закрыть</button></header>'+html;
   $('#close22').onclick=()=>dlg.close();if(!dlg.open)dlg.showModal();
 }
 const gear=(i,on)=>'<span class="gear22 '+(on?'on':'')+'" style="--j:'+i+'">⚙</span>';
 function receiver(){
   const s=getState();if(!s||s.status!=='playing'||isMonster())return dlg.close();
   const r=s.radio;
   open('Передатчик · Гостиная', '<div id="engine22" class="'+(r.complete?'running':'')+'">'+
     Array.from({length:5},(_,i)=>gear(i,i<r.progress)).join('')+'</div><p>'+(r.complete?'Сигнал принят · раундов до спасения '+r.countdown:'Установлено '+r.progress+' / 5 · '+(r.repairedThisRound?'В этом раунде ремонт уже выполнен':'Один ремонт за раунд'))+'</p><div id="wire22"></div>');
   const parts=['Источник питания','Контур','Усилитель','Антенна','Передача'];
   $('#engine22').insertAdjacentHTML('afterend','<section id="receiver40"><div aria-hidden="true">'+Array.from({length:42},(_,i)=>'<i style="--amp:'+Math.round(4+Math.abs(Math.sin(i*1.41))*Math.max(3,r.progress*5))+'px;--delay:-'+(i%8)*.1+'s"></i>').join('')+'</div><ol>'+parts.map((n,i)=>'<li class="'+(i<r.progress?'wired':'')+'">'+(i<r.progress?'✓ ':'○ ')+n+'</li>').join('')+'</ol><output></output></section>');
   const status40=$('#receiver40 output');
   status40.textContent=r.complete?'Сигнал принят · до помощи '+r.countdown+' р.':'Следующий этап · '+parts[r.progress];
   for(const node of document.querySelectorAll('#actions [data-action="repair"]:enabled,#inventory [data-item]:enabled')){
     const c=me()?.inventory?.find(c=>c.uid===node.dataset.item);
     if(c?.kind!=='toolbox'&&node.dataset.action!=='repair')continue;
     const b=document.createElement('button');
     b.textContent=(c?'Ящик с инструментами':'Починить')+' · +'+(repair19(s,me(),!!c)-r.progress)+' ⚙'+(s.flare?'':' · ▲ Шум');
     b.onfocus=b.onmouseenter=()=>{
       const count=repair19(s,me(),!!c);
       $('#receiver40').querySelectorAll('li').forEach((el,i)=>el.classList.toggle('predicted',i>=r.progress&&i<count));
       status40.textContent='После ремонта · '+count+'/5'+(count===5?' · сигнал уйдёт сразу':'');
     };
     b.onclick=()=>{dlg.close();if(node.isConnected&&!node.disabled)node.click()};
     $('#wire22').append(b);
   }
   if(!$('#wire22').childElementCount&&!r.complete)$('#wire22').textContent='Для ремонта нужен герой в С1 со свободным основным действием.';
 }
 radio.onclick=receiver;
 let marks={},clues=[],selected='',steps=2,mode='mark';
 function probe(){
   const s=getState();if(!s||!isMonster()||s.status!=='playing')return dlg.close();
   const possible=selected?possibilities22(selected,steps,MANOR.neighbors,s.barricades):[];
   open('Улики · личная карта','<p>Щёлкните комнату, чтобы поставить метку. Радиус показывает только обычные шаги от вашей гипотезы с учётом текущих баррикад. Тайные проходы и предметы могут изменить путь.</p>'+
    '<select aria-label="Пометка" id="mark22">'+Object.entries({mark:'Возможно здесь',no:'Исключить вручную',origin:'Начало пути',clear:'Снять пометку'}).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')+'</select> <label>Шагов <select id="radius22"><option>1</option><option>2</option><option>3</option></select></label>'+
    '<div id="scheme22">'+MANOR.rooms.map(r=>'<button data-probe="'+r.id+'" style="left:'+r.x*100+'%;top:'+r.y*100+'%" class="'+(selected===r.id?'root':possible.includes(r.id)?'reach':selected?'far':'')+'" aria-label="'+esc(r.name)+'">'+r.code+(marks[r.id]==='mark'?' ?':marks[r.id]==='no'?' ×':'')+(s.noises.some(v=>v.roomId===r.id)?' ▲':'')+'</button>').join('')+'</div><small>▲ текущий шум · ? гипотеза · × исключено вами · цветом отмечен радиус</small><p id="log22"></p><button id="reset22">Сбросить пометки</button>');
   $('#log22').textContent=clues.map(c=>'Р'+c.round+' · '+roomById(c.id).code+' '+c.label).join(' / ')||'Пока улик нет';
   $('#mark22').value=mode;$('#mark22').onchange=e=>mode=e.target.value;
   $('#radius22').value=steps;$('#radius22').onchange=e=>{steps=Number(e.target.value);probe()};
   for(const b of dlg.querySelectorAll('[data-probe]'))b.onclick=()=>{
     const id=b.dataset.probe;
     if(mode==='origin')selected=id;
     else if(mode==='clear'){delete marks[id];if(selected===id)selected=''}
     else if(marks[id]===mode)delete marks[id];else marks[id]=mode;
     probe();
   };
   $('#reset22').onclick=()=>{marks={};selected='';probe()};
 }
 mapBtn.onclick=probe;
 const team=document.createElement('div');team.id='sync22';$('#duties').after(team);
 function advice(s){
   team.hidden=true;team.replaceChildren();
   if(s.status!=='playing'||s.crossroads||isMonster()||s.spectator)return;
   const notes=coordination22(s,MANOR.rooms);
   team.textContent=notes.join(' • ');team.hidden=!notes.length;
 }
 socket.on('task-board',d=>{const s=getState();if(s&&s.matchId===d.matchId)advice(s)});
 const lines={"anna":["Ключ!","Мне больно…","Он здесь!","Помощь близко!"],"sofia":["Ключ у меня.","Меня задело.","Назад!","Я слышу сирену."],"william":["Есть ключ!","Я ранен!","Бежим!","За нами едут!"],"marco":["Вот и ключ.","Нужна повязка.","Осторожно!","Нас услышали!"],"johnson":["Нашёл ключ.","Зацепило…","Берегись!","Уже близко."]};
 const actors23=["johnson","marco","william","sofia","anna"];
 const extra23=[["Есть находка!","Заберу это.","Механизм ожил.","Ещё шестерёнка!","Нужны патроны.","Спасибо за помощь.","Проход закрыт.","Путь свободен.","Тайный ход!","Уже лучше.","К выходу!","Осталась одна!"],["Что-то есть.","Пригодится.","Почти готово.","Есть контакт!","Патроны есть?","Спасибо, друг.","Доски на месте.","Можно пройти.","Сюда, скорее.","Полегчало.","Пора уходить.","Ещё одна нужна."],["Ого!","Беру с собой.","Заработало!","Так, крутим.","Нужны патроны!","Спасибо тебе!","Закрыто!","Готово, идём!","Тут проход!","Я в порядке.","Бежим к двери!","Ещё одну!"],["Смотри-ка.","Оставлю себе.","Сигнал пошёл.","Всё по плану.","Дайте патроны.","Спасибо.","Здесь не пройдут.","Проход открыт.","За мной.","Стало легче.","На выход!","Осталась одна."],["Нашла!","Это мне нужно.","Нас услышат!","Вроде держится.","Где патроны?","Ты меня спас!","Я закрыла.","Теперь пройдём.","Тайная дверь!","Уже не болит.","К двери, живо!","Последняя осталась!"]];
 let nextSpeech=0,previous='',repeatUntil=0,ambient,ambientRoom=-1,panContext,panNode;
 const roomSounds=document.createElement('label');
 roomSounds.innerHTML='<input id="rooms23" type="checkbox"> Звуки комнат';
 ui.append(roomSounds);
 $('#mix-air').addEventListener('input',ambience);
 document.addEventListener('input',e=>{if(e.target.id==='talk24'&&speaking)speaking.volume=e.target.value/100});
 const rooms=$('#rooms23');rooms.checked=localStorage.getItem('rooms23')!=='off';
 rooms.onchange=()=>{localStorage.setItem('rooms23',rooms.checked?'on':'off');ambience()};
 let distant,farPan,filter29,source29;
 let fade49,echo57,delay57,tone57;
 function space57(id){
   if(!echo57)return;
   const hall=['k1','s2','z4'].includes(id),outside=id.startsWith('z')&&id!=='z3';
   const now=panContext.currentTime;
   const spatial=game.classList.contains('use-space');
   echo57.gain.setTargetAtTime(!spatial||outside?0:hall?.18:.085,now,.13);
   delay57.delayTime.setTargetAtTime(hall?.083:.034,now,.22);
   tone57.frequency.setTargetAtTime(hall?3500:1700,now,.12);
 }
 function quiet(){cancelAnimationFrame(fade49);ambient?.pause();distant?.pause();ambientRoom=-1}
 function far29(s,id){
   if(!panNode||!game.classList.contains('use-space')){distant?.pause();return}
   const ally=!isMonster()&&!s.crossroads&&s.players.find(p=>p.role==='survivor'&&p.hp&&!p.escaped&&p.position&&p.position!==id);
   const from=ally?.position||(id==='k1'?'s1':'k1');
   const strength=acoustics29(s,id,from,MANOR);
   if(!distant){
     distant=new Audio();distant.loop=true;farPan=panContext.createStereoPanner();
     filter29=panContext.createBiquadFilter();filter29.type='lowpass';
     panContext.createMediaElementSource(distant).connect(filter29).connect(farPan).connect(panContext.destination);
   }
   if(source29!==from){
     source29=from;distant.src='/assets/place'+MANOR.rooms.findIndex(r=>r.id===from)+'.wav';
   }
   const angle=board.orbit39?.soundYaw57??board.orbit39?.yaw??0;
   const dx=roomById(from).x-roomById(id).x,dy=(roomById(from).y-roomById(id).y)*320/413;
   farPan.pan.setTargetAtTime(Math.max(-1,Math.min(1,(dx*Math.cos(angle)+dy*Math.sin(angle))*2)),panContext.currentTime,.11);
   filter29.frequency.setTargetAtTime(420+strength*4200,panContext.currentTime,.12);
   distant.volume=.088*strength*$('#mix-air').value/65*(s.pendingAttack?.35:1);
   if(distant.paused)distant.play().catch(()=>{});
 }
 function ambience(){
   const s=getState();
   if(!rooms.checked||!sound.enabled||!+$('#mix-air').value||document.hidden||s?.status!=='playing'||s.spectator)return quiet();
   const id=isMonster()?s.killerPosition:me()?.position;
   if(!id)return quiet();
   const idx=MANOR.rooms.findIndex(room=>room.id===id);if(idx<0)return quiet();
   if(ambientRoom!==idx){
     quiet();ambientRoom=idx;
     if(!ambient){
       ambient=new Audio();ambient.loop=true;
       if(window.AudioContext&&window.StereoPannerNode){
         panContext=new AudioContext();panNode=panContext.createStereoPanner();
         const input=panContext.createMediaElementSource(ambient);
         input.connect(panNode).connect(panContext.destination);
         if(panContext.createDelay){
           delay57=panContext.createDelay(.2);tone57=panContext.createBiquadFilter();echo57=panContext.createGain();
           tone57.type='lowpass';echo57.gain.value=0;
           input.connect(delay57).connect(tone57).connect(echo57).connect(panContext.destination);
         }
       }
     }
     ambient.volume=0;
     ambient.src='/assets/place'+idx+'.wav';
   }
   space57(id);
   if(panNode)panNode.pan.value=game.classList.contains('use-space')?(roomById(id).x-.5)*1.25:0;
   const near=!isMonster()&&s.killerPosition&&(s.killerPosition===id||MANOR.neighbors[id]?.includes(s.killerPosition));
   const pressure=pressure25(s,me(),isMonster(),near);
   const level49=(idx===3?.07:.14)*(1+pressure*.45)*(s.pendingAttack?.45:1)*$('#mix-air').value/65;
   cancelAnimationFrame(fade49);
   const from49=ambient.volume,begin49=performance.now();
   function settle49(now){
     const t=Math.max(0,Math.min(1,(now-begin49)/430));
     ambient.volume=from49+(level49-from49)*t*t*(3-2*t);
     if(t<1)fade49=requestAnimationFrame(settle49);
   }
   fade49=requestAnimationFrame(settle49);
   far29(s,id);
   if(ambient.paused)ambient.play().catch(()=>{});
 }
 document.addEventListener('pointerdown',()=>{if(panContext?.state==='suspended')panContext.resume().catch(()=>{});if(ambient?.paused)ambience()});
 document.addEventListener('visibilitychange',ambience);
 for(const id of ['#sound-btn','#reading'])$(id).addEventListener(id==='#reading'?'input':'click',()=>queueMicrotask(ambience));
 function dialogue(old,s,events){
   if(isMonster()||s.spectator||s.crossroads||!old||old.status!=='playing'||old.matchId!==s.matchId||s.phase==='skills')return;
   const party=s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped);
   const before=h=>old.players.find(p=>p.id===h.id);
   const hero=party.find(h=>h.id===(eventsActor(old,s)||old.actingHeroId||old.youId))||me();
   const healed=party.find(h=>before(h)?.hp<h.hp);
   if(healed)return hero?.character==='marco'?react(hero,51):react(healed,13);
   if(events.some(e=>e.sound==='combat')&&s.lastCombat?.defended){
     const defender=party.find(h=>h.id===old.pendingAttack?.currentTargetId);
     if(defender?.character==='william')return react(defender,52);
   }
   if(s.radio.progress>old.radio.progress)return react(hero,s.radio.complete?6:s.radio.progress===4?15:7);
   if(s.keysFound>=5&&old.keysFound<5)return react(hero,14);
   if(events.some(e=>e.sound==='secret-step'))return react(hero,12);
   if(events.some(e=>e.sound==='exchange')){
     const recipient=party.find(h=>h.inventory?.some(c=>!before(h)?.inventory?.some(v=>c.uid===v.uid)));
     if(recipient)return react(recipient,9);
   }
   if(s.barricades.length!==old.barricades.length&&old.phase==='survivors')return react(hero,s.barricades.length>old.barricades.length?10:11);
   if(s.pendingSearch&&!old.pendingSearch&&s.pendingSearch.kind!=='key')return react(me(),4);
   for(const h of party){
     const newCards=h.inventory?.filter(c=>!before(h)?.inventory?.some(v=>v.uid===c.uid))||[];
     if(newCards.some(c=>c.kind==='revolver')&&!h.inventory.some(c=>c.kind==='ammo'))return react(h,8);
     if(newCards.length)return react(h,5);
   }
 }
 const immerse=document.createElement('button');
 immerse.id='wide23';immerse.className='map-zoom';$('#map-center').before(immerse);
 const strip=document.createElement('div');strip.id='wideStats23';
 strip.innerHTML='<span></span><button>Инвентарь</button><button>Карта</button><button>Выйти из погружения</button>';
 $('.game-layout').before(strip);
 const [bag,jump,closeWide]=strip.querySelectorAll('button');
 bag.onclick=()=>$(isMonster()?'#killer-hand':'#inventory').scrollIntoView({block:'center'});
 jump.onclick=()=>game.scrollTo(0,0);closeWide.onclick=()=>wide(false);
 function stats23(s){
   if(!s||s.status!=='playing')return;
   bag.textContent=isMonster()?'Рука':'Инвентарь';
   strip.firstChild.textContent='Раунд '+s.round+' · '+$('#phase-title').textContent+' · '+(isMonster()?s.killerName:'Ключи '+(s.keysFound??'—')+'/5 · Передатчик '+(s.radio.progress??'—')+'/5');
 }
 function wide(on){
   game.classList.toggle('wide23',on);if(on){stats23(getState());game.scrollTo(0,0)}immerse.textContent=on?'Обычный вид':'Погружение';
   immerse.setAttribute('aria-pressed',String(on));
 }
 wide(false);immerse.onclick=()=>wide(!game.classList.contains('wide23'));
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog[open]'))wide(false)});
 const map=$('#map-viewport');
 let until=0;
 const manual=()=>{until=performance.now()+8500;board.dispatchEvent(new Event('browse23'))};
 for(const ev of ['wheel','touchmove'])map.addEventListener(ev,manual,{passive:true});
 map.addEventListener('pointermove',e=>{if(e.buttons)manual()});
 for(const id of ['#map-zoom','#map-range','#pan-left','#pan-right'])$(id).addEventListener('pointerdown',manual);
 document.addEventListener('click',e=>{if(e.target.closest('#map-center,[data-move-to],#go21,#actions [data-action="move"]'))until=0},true);
 window.browsing23=()=>performance.now()<until;
 function trail(points,ghost,duration){
   if(!animated()||!points.length||$('#scene-speed').value==='off')return;
   const trace=transient(board,'trace23'+(ghost?' phantom':''),'',duration+2800);
   let dist=0;const path=[];
   for(let j=1;j<points.length;j++){
     const [a,b]=points[j-1],[x,y]=points[j],len=Math.hypot(x-a,y-b);
     if(!len)continue;
     for(let k=4;k<len;k+=9)path.push([a+(x-a)*k/len,b+(y-b)*k/len,Math.atan2(y-b,x-a),dist+k]);
     dist+=len;
   }
   path.forEach(([x,y,a,d],i)=>{
     const step=document.createElement('i');
     step.style.cssText='left:'+x/413*100+'%;top:'+y/320*100+'%;rotate:'+a+'rad;animation-delay:'+(160+d/dist*duration)+'ms';
     trace.append(step);
   });
 }
 function scene23(old,s,events){
   game.classList.toggle('late23',!!(s.radio.complete||s.keysFound>=4||s.round>=9));
   if(!animated()||!old||old.matchId!==s.matchId||$('#scene-speed').value==='off')return;
   const item=(id,kind)=>{
     const n=board.querySelector('.map-room [data-piece="'+CSS.escape(id)+'"]');if(!n)return;
     n.dataset.act23=kind;clearTimeout(n.action23);n.action23=setTimeout(()=>delete n.dataset.act23,1550);
     const at=n.closest('[data-room]').dataset.room;
     const icon=transient(board,'item23 '+kind,({fire:'✹',blade:'⚔',wrap:'✚',heart:'♥',lamp:'',key:'⚿'})[kind]||'',1450);
     position(icon,at);
   };
   if(events.some(e=>e.sound==='combat')&&s.lastCombat){
     const used=s.lastCombat.used.join(' '),id=old.pendingAttack?.currentTargetId;
     const action=/револьвер/i.test(used)?'fire':/меч|топор/i.test(used)?'blade':'guard';
     if(id)item(id,action);
     const hunter=board.querySelector('.map-room [data-piece="killer"]');
     if(hunter){hunter.dataset.act23=s.lastCombat.defended?'recoil':'strike';setTimeout(()=>delete hunter.dataset.act23,1480)}
   }
   if(isMonster()||s.spectator)return;
   for(const h of s.players.filter(h=>h.role==='survivor'&&h.position)){
     const prior=old.players.find(p=>p.id===h.id);if(!prior)continue;
     if(h.hp>prior.hp)item(h.id,'wrap');
     if(prior.inventory?.some(c=>c.kind==='bandage'&&!h.inventory?.some(i=>i.uid===c.uid))&&s.players.some(v=>v.hp>old.players.find(b=>b.id===v.id)?.hp))item(h.id,'medic');
     if(events.some(e=>e.sound==='adrenaline'&&e.actorId===h.id)||prior.inventory?.some(c=>c.kind==='adrenaline'&&!h.inventory?.some(v=>v.uid===c.uid))&&!events.some(e=>e.sound==='exchange')&&prior.position!==h.position){item(h.id,'heart');sound.play('heartbeat')}
     if(prior.position!==h.position&&events.some(e=>e.sound==='secret-step'))item(h.id,'lamp');
   }
 }

 let speaking,timeout;
 const subtitle=document.createElement('div');subtitle.id='line22';subtitle.hidden=true;subtitle.setAttribute('role','status');$('#map-frame').append(subtitle);
 function stopVoice(){if(speaking){speaking.pause();speaking=null}}
 function react(hero,kind){
   if(!hero||!lines[hero.character]||document.hidden)return;
   const now=performance.now(),signature=hero.id+':'+kind;
   if(now<nextSpeech||signature===previous&&now<repeatUntil)return;
   nextSpeech=now+4800;repeatUntil=now+35000;previous=signature;
   const take=window.line51(hero,kind);
   const line=take?.text||lines[hero.character][kind]||extra23[actors23.indexOf(hero.character)][kind-4];
   clearTimeout(timeout);stopVoice();
   subtitle.textContent=hero.characterName+' · «'+line+'»';
   subtitle.hidden=!$('#captions22').checked;
   timeout=setTimeout(()=>subtitle.hidden=true,take?3500:2600);
   if(!sound.enabled||!+$('#talk24').value||!$('#talk22').checked)return;
   speaking=new Audio('/assets/voices/'+hero.character+(take?'v51'+take.i:kind)+'.wav');
   speaking.volume=$('#talk24').value/100;
   window.WhisperSound.playSpeech(speaking);
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()});
 $('#sound-btn').addEventListener('click',()=>{if(!sound.enabled)stopVoice()});
 $('#reading').addEventListener('input',()=>{if(speaking)speaking.volume=$('#talk24').value/100});
 function eventsActor(old,s){
   return s.log.find(e=>e.actorId&&!old.log.some(v=>v.id===e.id))?.actorId;
 }
 function reactions(old,s){
   if(isMonster()||s.spectator||s.phase==='skills'||!old||old.status!=='playing'||s.matchId!==old.matchId)return;
   const roster=s.players.filter(h=>h.role==='survivor'&&(!s.crossroads||h.controllerId===s.controllerId));
   const last=h=>old.players.find(p=>p.id===h.id);
   const hurt=roster.find(h=>last(h)?.hp>h.hp);
   if(hurt)return react(hurt,1);
   const target=roster.find(h=>h.id===s.pendingAttack?.currentTargetId);
   if(target&&old.pendingAttack?.currentTargetId!==target.id)return react(target,2);
   if(s.radio.countdown===1&&old.radio.countdown!==1)return react(roster.find(h=>h.hp&&!h.escaped),3);
   if(s.keysFound===5&&old.keysFound===4&&!s.crossroads)return react(roster.find(h=>h.id===old.youId)||roster[0],14);
   if(s.keysFound>old.keysFound&&s.log.some(e=>e.sound==='key'&&!old.log.some(v=>v.id===e.id)))
     react(roster.find(h=>h.id===(old.equipmentTargetId||eventsActor(old,s)||old.actingHeroId||old.youId)),0);
 }
 function transient(parent,cls,body,ms){
   const el=document.createElement('div');el.className=cls+' ephemeral22';el.innerHTML=body;
   el.setAttribute('aria-hidden','true');parent.append(el);setTimeout(()=>el.remove(),ms);return el;
 }
 function position(el,id){const r=roomById(id);el.style.left=r.x*100+'%';el.style.top=r.y*100+'%'}
 function effects(old,s,events){
   if(!animated()||!old||old.matchId!==s.matchId)return;
   if(s.pendingSearch&&s.pendingSearch.uid!==old.pendingSearch?.uid&&!isMonster()){
     const el=transient(board,'drawer22','<i></i><b></b><span>'+window.engrave(s.pendingSearch.kind)+'</span>',1170);
     position(el,me().position);
   }
   if(!isMonster()&&s.radio.progress>old.radio.progress){
     const el=transient(board,'motor22',Array.from({length:s.radio.progress},(_,i)=>gear(i,true)).join(''),1580);position(el,'s1');
   }
   if(events.some(e=>e.sound==='exchange')&&!isMonster()){
     const party=s.players.filter(h=>h.role==='survivor'&&h.inventory);
     for(const h of party){
       const previous=old.players.find(v=>v.id===h.id);
       const card=h.inventory.find(c=>!previous?.inventory?.some(i=>i.uid===c.uid));
       if(!card)continue;
       const from=old.players.find(v=>v.inventory?.some(i=>i.uid===card.uid));
       if(!from||from.position!==h.position)continue;
       const token=p=>board.querySelector('.map-room [data-piece="'+CSS.escape(p.id)+'"]');
       const a=token(from),b=token(h);if(!a||!b)continue;
       const ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect(),box=board.getBoundingClientRect();
       const el=transient(board,'gift22',window.engrave(card.kind),1080);
       const point=r=>[(r.left+r.width/2-box.left)/box.width*board.clientWidth,(r.top+r.height/2-box.top)/box.height*board.clientHeight];
       const [x,y]=point(ra),[u,v]=point(rb);
       el.style.left=x+'px';el.style.top=y+'px';
       el.animate([{translate:'-50% -50%',scale:.4},{translate:((u-x)/2-23)+'px '+((v-y)/2-66)+'px',scale:1.04},{translate:(u-x-23)+'px '+(v-y-15)+'px',scale:.4,opacity:0}],{duration:1060,fill:'forwards'});
       for(const [node,dir] of [[a,1],[b,-1]]){
         node.dataset.turn22=String(dir*Math.sign(u-x||1));setTimeout(()=>delete node.dataset.turn22,1000);
       }
     }
   }
   if(s.killerPosition&&(s.pendingAttack&&!old.pendingAttack||events.some(e=>['roar','reveal'].includes(e.sound)))){
     const el=transient(board,'entrance22 '+s.killerCharacter,'<i></i><b></b>'+window.hunterFigure(s.killerCharacter),1460);
     position(el,s.killerPosition);
   }
 }
 let endTimer;
 function finale(s){
   const theme=$('#ending').dataset.finale;
   const picture=window.closingShot(theme);
   if(!picture||theme==='farewell'||$('#replay22'))return;
   const btn=document.createElement('button'),roll=document.createElement('div');
   if(['escape','garden'].includes(theme)&&animated()){
     const key=transient($('#ending-reason').parentElement,'unlock23','⚿',1700);
     key.setAttribute('aria-hidden','true');
   }
   btn.id='replay22';btn.className='rules-link';roll.className='roll22';roll.hidden=true;
   $('#ending-reason').after(roll,btn);
   const dark=['ghost','maniac','butcher'].includes(theme);
   const actors=dark?'<g class="hunter22"><foreignObject x="75" y="6" width="70" height="100">'+window.hunterFigure(theme)+'</foreignObject></g>':
   '<g class="exit22">'+s.players.filter(h=>h.role==='survivor'&&(h.hp||h.escaped)).map((h,i,a)=>'<g transform="translate('+(110+(i-(a.length-1)/2)*17)+' 70)" fill="#0c1517" stroke="#ffd889" stroke-width=".6"><circle cy="-11" r="4"/><path d="M-5 6L-5-5Q0-9 5-5L5 6 3 6 3 17 1 17 0 7-2 17-4 17-3 6Z"/></g>').join('')+'</g>';
   function stop(){clearTimeout(endTimer);roll.hidden=true;roll.replaceChildren();btn.textContent='Показать финал'}
   btn.onclick=()=>{
     if(!roll.hidden)return stop();
     roll.dataset.cut=theme;
     roll.innerHTML=picture.replace('</svg>',actors+'</svg>');
     const title=document.createElement('b');
     title.className='cut25';
     title.textContent=({escape:'За порогом',garden:'Тропа через сад',evacuation:'Путь свободен',rescue:'Фары в тумане',shared:'По разные стороны двери',maniac:'Маска в окне',ghost:'Тени остались',butcher:'Мотор замолкает'})[theme]||'';
     roll.append(title);
     roll.hidden=false;btn.textContent='Скрыть финал';
     if(animated())endTimer=setTimeout(stop,3500);
   };
   stop();if(animated()&&$('#scene-speed')?.value!=='off')btn.click();
 }
 function door(mark){
   if(!mark||!animated()||board.classList.contains('volume'))return;
   const [x,y,a]=mark,el=transient(board,'turnDoor22','',640);
   el.style.left=x/413*100+'%';el.style.top=y/320*100+'%';el.style.setProperty('--angle',a+'deg');
 }
 function clear(){
   quiet();wide(false);game.classList.remove('late23');nextSpeech=repeatUntil=until=0;
   clearTimeout(endTimer);$('#replay22')?.remove();$('#ending .roll22')?.remove();
   stopVoice();clearTimeout(timeout);subtitle.hidden=true;dlg.close();team.hidden=true;
   board.querySelectorAll('.ephemeral22').forEach(n=>n.remove());marks={};selected='';clues=[];
 }
 setup();
 return {door,trail,clear,update(old,s,conversation){
   radio.hidden=s.status!=='playing'||isMonster()||s.spectator||!!s.editor;
   mapBtn.hidden=s.status!=='playing'||!isMonster()||s.spectator||!!s.editor;
   if(s.status!=='playing'){
     if(s.status==='ended'){if(old?.status!=='ended')clear();finale(s)}else clear();
     return;
   }
   if(old?.matchId!==s.matchId)clear();
   const events=s.log.filter(e=>!old?.log.some(x=>x.id===e.id));
   if(isMonster()){
     for(const n of s.noises)if(!clues.some(c=>c.round===s.round&&c.id===n.roomId&&c.label==='шум'))clues.unshift({id:n.roomId,label:'шум',round:s.round});
     if(s.killerPosition&&events.some(e=>e.sound==='combat'))clues.unshift({id:s.killerPosition,label:'бой',round:s.round});
     clues.length=Math.min(24,clues.length);
   }
   if(dlg.open){if($('#scheme22'))probe();else receiver()}
   sky.hidden=!animated()||board.dataset.weather==='off'||board.dataset.quality==='low';
   stats23(s);ambience();advice(s);if(conversation){stopVoice();subtitle.hidden=true;nextSpeech=Date.now()-performance.timeOrigin+5700}else{reactions(old,s);dialogue(old,s,events)}effects(old,s,events);scene23(old,s,events);
 }};
};
