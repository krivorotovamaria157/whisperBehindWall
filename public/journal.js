'use strict';
window.installJournal=({getState,me,isMonster,esc,roomById,toast,doAction,sessionKey,emit,pending,cancelTarget,canAct,socket})=>{
 const $=s=>document.querySelector(s), edge=(a,b)=>[a,b].sort().join('|');
 const code=id=>roomById(id).code;
 const dialog=document.createElement('dialog');
 dialog.className='atlas fieldbook';document.body.append(dialog);
 dialog.onkeydown=e=>e.stopPropagation();
 function open(title,body){
   dialog.innerHTML='<header><h2>'+esc(title)+'</h2><button id="jclose">Закрыть</button></header>'+body+'<p role="status" id="jmsg"></p>';
   $('#jclose').onclick=()=>dialog.close();
   if(!dialog.open)dialog.showModal();
 }
 function attach(anchor,id,label,click){
   const b=document.createElement('button');b.id=id;b.className='rules-link';b.textContent=label;b.onclick=click;$(anchor).after(b);return b;
 }
 const mode=document.createElement('select');mode.id='again-mode';mode.setAttribute('aria-label','Роли в реванше');
 mode.innerHTML='<option value="same">Сохранить роли</option><option value="swap">Сменить убийцу</option><option value="random">Разыграть роли</option>';
 $('#rematch').before(mode);mode.hidden=true;
 attach('#rules-btn','jindex','Справочник',index);
 attach('#transfer','jcards','Справочник',index);
 attach('#trials','jlessons','Практикум',lessons);
 let catalog;
 async function index(){
   open('Полевой справочник','Загрузка…');
   try{catalog??=await(await fetch('/catalog.json')).json()}catch{return open('Справочник','Нет связи. Откройте справочник снова.')}
   if(!dialog.open)return;
   const {survivors,killers,cards,decks}=WHISPER_CONTENT;
   const entries=[],add=(group,page,title,text)=>entries.push({group,page,title,text});
   for(const c of Object.values(survivors))add('Выжившие',12,c.name,c.ability+' · '+c.text);
   for(const c of Object.values(killers))add('Убийцы',10,c.name,c.text+' '+c.levels.join(' '));
   for(const [id,c] of Object.entries(cards))add('Карты убийц',20,c.name,Object.keys(decks).filter(k=>decks[k].some(([key])=>key===id)).map(k=>killers[k].name).join(', ')+' · Цена '+c.cost+' · '+c.text);
   for(const c of Object.values(catalog.itemCatalog))add('Предметы',16,c.name,c.text+(c.noise?' ▲ Шум карты при находке.':''));
   for(const [group,list] of [['Выжившие',catalog.heroSkills],['Убийцы',catalog.killerSkills]])for(const t of Object.values(list)){
     const [a,b]=t.split(' · ');add('Навыки',27,a,group+' · '+b);
   }
   for(const p of catalog.planDeck)add('Планы',29,p.name,p.steps.map(code).join(' → ')+' · '+p.reward);
   ['Навыки и сложность|Меняют стартовые способности сторон. Уровень выбирает ведущий.',
    'На распутье|Четыре места. У каждого героя свои ключи. Для одиночного побега нужны три. Передатчик спасает всех уцелевших.',
    'Есть план!|После экипировки продвигайте один из двух планов. Смена цели сбрасывает предыдущий прогресс.'].forEach((t,i)=>add('Варианты',27+i,...t.split('|')));
   open('Полевой справочник','<input type="search" id="jfind" aria-label="Поиск" placeholder="Например, фонарь"><select aria-label="Раздел" id="jfilter"><option value="">Все разделы</option>'+[...new Set(entries.map(c=>c.group))].map(x=>'<option>'+x+'</option>').join('')+'</select><p>Ссылки ведут к разделам книги. Тексты карт и навыков приведены по игровой версии.</p><div class="jgrid" id="jlist"></div>');
   $('#jfind').oninput=$('#jfilter').onchange=()=>{
     const norm=t=>t.toLowerCase().replaceAll('ё','е');
     $('#jlist').innerHTML=entries.filter(c=>(!$('#jfilter').value||c.group===$('#jfilter').value)&&norm(c.title+' '+c.text).includes(norm($('#jfind').value.trim()))).map(c=>'<article><small>'+c.group+' · <a target="_blank" rel="noopener" href="https://hobbygames.ru/download/rules/shyopot-za-stenoi-rules.pdf#page='+c.page+'">стр. '+c.page+'</a></small><h3>'+esc(c.title)+'</h3>'+esc(c.text)+'</article>').join('')||'Совпадений нет';
   };$('#jfind').oninput();
 }
 const drills=[
 ['Баррикада','Перед дверью баррикада. Хотите пройти в тот же ход.','Разобрать руками|Применить топор',1,'Топор тратится как дополнительное действие. Обычный разбор займёт основное.'],
 ['Тихий маршрут','Как далеко может уйти Уильям без шума от движения?','Две локации|Три локации',0,'На третьем шаге возникает шум в конечной локации.'],
 ['Оборона','У вас патроны, у союзника револьвер. Как получить +4 к защите?','Оставить всё как есть|Передать патроны владельцу револьвера',1,'Обе карты нужны одному герою. Патроны расходуются при защите.'],
 ['София','София с фонарём стоит в С1. Как попасть в З2 и сохранить основное действие?','Тайный проход|Обычный ход',0,'С фонарём проход для Софии становится дополнительным действием.'],
 ['Эвакуация','В плане уже отмечены С4 и З4. Где нужен герой дальше?','Холл К1|Галерея К2',1,'Порядок в этом плане — С4 → З4 → К2 → К1.'],
 ['Мясник','Мясник готовит «Рёв бензопилы». Кто в радиусе страха?','Только его комната|Его комната и соседние',1,'После страха он может сделать шаг и ранить героев в конечной комнате.'],
 ['Призрак','Призрак разыграл «Чутьё». Кто останется незамеченным?','Анна|Марко',0,'Анна не отвечает на «Чутьё».'],
 ['Маньяк','Все выходы перекрыты. Что поможет покинуть комнату одним дополнительным действием из С5?','Тайный проход Софии с фонарём|Поиск',0,'Проход ведёт прямо в З5, минуя двери.'],
 ['Тайный выход','Команда собрала пять ключей и дошла до З5. Чего не хватает для побега?','Плана здания|Фонарика',0,'Фонарь открывает проход, план здания нужен для побега через Сад.']
 ];
 function lessons(){
   open('Практикум','<p>Выберите ситуацию и примите решение. Можно повторять без риска для партии.</p><div class="jgrid">'+drills.map(([t],i)=>'<button data-drill="'+i+'">'+(localStorage.getItem('drill20-'+i)?'✓ ':'')+t+'</button>').join('')+'</div>');
   dialog.querySelectorAll('[data-drill]').forEach((b,i)=>b.onclick=()=>lesson(i));
 }
 function lesson(i){
   const [title,q,options,answer,hint]=drills[i];
   open(title,'<p>'+q+'</p>'+options.split('|').map(x=>'<button data-answer>'+x+'</button>').join('')+'<hr><button id="jback">К списку</button>');
   $('#jback').onclick=lessons;
   dialog.querySelectorAll('[data-answer]').forEach((b,n)=>b.onclick=()=>{
     $('#jmsg').textContent=(n===answer?'Верно. ':'Попробуйте ещё раз. ')+hint;
     if(n===answer){localStorage.setItem('drill20-'+i,'1');b.textContent='Дальше →';b.onclick=()=>i+1<drills.length?lesson(i+1):lessons()}
   });
 }
 const key='manor-slots-v1',slots=()=>JSON.parse(localStorage.getItem(key)||'[]');
 function write(rows){try{localStorage.setItem(key,JSON.stringify(rows));return true}catch{toast('Нет места для сохранения. Скачайте файл в меню переноса.');return false}}
 const save=attach('#transfer','jsave','Сохранить',()=>{
   const s=getState();
   open('Закладка партии','<label>Название <input id="jname" maxlength="48"></label><p>На этом устройстве хранится последнее состояние комнаты до 7 дней. Закройте вкладку для паузы. Выход из игры завершает участие. Не делитесь файлом сохранения.</p><button id="jwrite">Сохранить</button><button id="jpause">Сохранить и в меню</button>');
   $('#jname').value=slots().find(x=>x.code===s.code)?.name||'Особняк '+s.code;
   function store(pause){
     const seat=JSON.parse(sessionStorage.getItem(sessionKey)||'null');
     if(!seat||seat.code!==s.code||getState()?.matchId!==s.matchId||!localStorage.getItem('whisper-save-'+s.code))return $('#jmsg').textContent='Дождитесь сохранения хода.';
     const rows=slots().filter(r=>r.code!==s.code);
     if(!write([{name:$('#jname').value.trim()||s.code,at:Date.now(),code:s.code,token:seat.token,round:getState().round},...rows]))return;
     if(pause){
       sessionStorage.removeItem(sessionKey);
       if(JSON.parse(localStorage.getItem(sessionKey)||'null')?.token===seat.token)localStorage.removeItem(sessionKey);
       location.replace(location.pathname);
     }else{dialog.close();toast('Партия сохранена')}
   }
   $('#jwrite').onclick=()=>store(false);$('#jpause').onclick=()=>store(true);
 });
 socket.on('checkpoint',({code})=>{
   const rows=slots(),r=rows.find(x=>x.code===code&&x.token===JSON.parse(sessionStorage.getItem(sessionKey)||'null')?.token);
   if(r){r.at=Date.now();r.round=getState()?.round||r.round;write(rows)}
 });
 attach('#recover','jarchive','Мои партии',archive);
 function connection(){
   for(const b of dialog.querySelectorAll('[data-load]')){
     b.disabled=!socket.connected;
     b.textContent=socket.connected?'Вернуться':'Подключение…';
   }
 }
 socket.on('connect',connection);
 socket.on('disconnect',connection);
 function archive(){
   const rows=slots();
   open('Мои партии','<p>Здесь видны ваши места на этом устройстве. После возвращения через «Перенос» можно пригласить человека на место бота.</p>'+rows.map(r=>'<article><b>'+esc(r.name)+'</b> · '+esc(r.code)+' · Раунд '+Number(r.round)+' · '+new Date(r.at).toLocaleString('ru')+'<br><button data-load>Вернуться</button><button data-forget>Убрать из списка</button></article>').join('')+(rows.length?'':'Пока нет сохранённых партий.'));
   connection();
   dialog.querySelectorAll('[data-forget]').forEach((b,i)=>b.onclick=()=>{write(rows.filter((_,k)=>k!==i));archive()});
   dialog.querySelectorAll('[data-load]').forEach((b,i)=>b.onclick=async()=>{
     const {code,token}=rows[i];b.disabled=true;
     const r=await emit('resume-game',{code,token,checkpoint:localStorage.getItem('whisper-save-'+code)});
     if(!r?.ok){b.disabled=false;$('#jmsg').textContent=r?.error||'Нет связи';return}
     const saved=JSON.stringify({code,token});sessionStorage.setItem(sessionKey,saved);localStorage.setItem(sessionKey,saved);dialog.close();
   });
 }

 let queue=[],stamp='',busy=false,waiting=false;
 const fingerprint=s=>JSON.stringify([s.matchId,s.round,s.phase,s.youId,s.actingHeroId,s.barricades,s.radio,s.players.map(h=>[h.id,h.position,h.hp,h.fear,h.acted,h.freeDone,h.inventory?.map(c=>c.uid)]),s.pendingSearch,s.paused]);
 const planner=attach('#game-hints','jplan','План хода',()=>plan());
 function plan(msg=''){
   const s=getState(),p=me();
   if(!s||s.status!=='playing'||s.spectator||isMonster()||!p?.position){dialog.close();return}
   const state=fingerprint(s);
   if(stamp!==state&&queue.length){queue=[];msg='Ситуация изменилась. Выберите шаги заново.'}
   stamp=state;
   let at=p.position,main=!!p.acted,bag=p.inventory.slice(),fear=p.fear;
   const walls=new Set(s.barricades),team=s.players.filter(h=>h.role==='survivor'&&h.id!==p.id&&h.hp&&!h.escaped);
   const capacity=h=>h.maxSlots-h.inventory.length-queue.filter(c=>c.type==='exchange'&&c.data.targetId===h.id).length;
   for(const a of queue){
     if(a.main)main=true;
     if(a.clear)walls.delete(edge(at,a.data.roomId));
     if(a.to)at=a.to;
     if(a.data.itemId)bag=bag.filter(c=>c.uid!==a.data.itemId);
     if(a.calm)fear=0;
   }
   const available=[],add=(label,type,data={},options={})=>available.push({label,type,data,...options});
   const movable=s.phase==='survivors'&&!s.paused&&!s.pendingSearch&&!p.freeDone&&(!s.actingHeroId||s.actingHeroId===p.id)&&p.hp&&!p.escaped;
   const moves=[],tips=[];
   for(const c of bag)for(const h of team){
     const has=k=>h.inventory?.some(v=>v.kind===k);
     const tip={ammo:has('revolver')&&'+4 с револьвером',revolver:has('ammo')&&'есть патроны',sedative:h.fear&&'снять страх',herb:h.hp===1&&'вылечить рану',toolbox:h.character==='johnson'&&'три шестерёнки',lantern:h.character==='sofia'&&'бесплатный проход',bandage:h.character==='marco'&&'лечение союзника',map:h.position==='z5'&&'выход в Саду'}[c.kind]||(bag.length>=p.maxSlots&&h.maxSlots>p.maxSlots?'освободить место':null);
     if(tip&&!s.crossroads)tips.push(c.name+' → '+h.name+' · '+tip+' · '+(capacity(h)<=0?'нет места':h.position===at?'здесь':h.position?code(h.position):'нужно встретиться'));
     if(capacity(h)>0&&at===h.position)add(c.name+' → '+h.name,'exchange',{itemId:c.uid,targetId:h.id});
   }
   const item=k=>bag.find(c=>c.kind===k);
   for(const roomId of MANOR.neighbors[at]){
     if(walls.has(edge(at,roomId))){
       if(item('axe'))add('Топор → '+code(roomId),'use-item',{roomId,itemId:item('axe').uid},{clear:true});
       if(!main)add('Разобрать → '+code(roomId),'unbarricade',{roomId},{main:true,clear:true});
     }else if(item('adrenaline'))add('Адреналин → '+code(roomId),'use-item',{roomId,itemId:item('adrenaline').uid},{to:roomId});
   }
   if(item('sedative')&&fear)add('Успокоиться · препарат','use-item',{itemId:item('sedative').uid},{calm:true});
   const free=p.character==='sofia'&&item('lantern');
   if(free||!main&&(p.character==='sofia'||item('lantern')))for(const roomId of MANOR.passageExits[at]||[])add('Тайный проход → '+code(roomId),'secret-step',{roomId},{to:roomId,main:!free});
   if(!main){
     if(fear)add('Снять страх','clear-fear',{},{main:true,calm:true});
     if(roomById(at).search&&s.searchCardsLeft&&s.killerPosition!==at)add('Поиск · возможен шум','search',{},{main:true});
     if(at==='s1'&&!s.radio.complete&&!s.radio.repairedThisRound&&s.killerPosition!==at){
       add('▲ Ремонт','repair',{},{main:true});
       if(item('toolbox'))add('▲ Ящик с инструментами','use-item',{itemId:item('toolbox').uid},{main:true});
     }
     function walk(route){
       if(route.length>1)moves.push(route);
       if(route.length>(p.character==='william'?3:2))return;
       for(const id of MANOR.neighbors[route.at(-1)])if(!route.includes(id)&&!walls.has(edge(id,route.at(-1))))walk([...route,id]);
     }
     walk([at]);
     moves.sort((a,b)=>a.at(-1).localeCompare(b.at(-1))||a.length-b.length);
     for(const route of moves){
       const roomId=route.at(-1);
       add(route.map(code).join(' → ')+' · '+(route.length===4&&!s.flare?'▲ шум':'тихо'),'move',{roomId,route},{main:true,to:roomId});
     }
   }
   const usable=movable&&queue.length<8&&queue.at(-1)?.type!=='search';
   open('План хода · '+code(at),'<div id="jsteps"><p>'+esc(p.name)+' · '+(main?'Основное действие занято':'Основное действие доступно')+'</p>'+
    (queue.length?'<ol>'+queue.map(a=>'<li>'+esc(a.label)+'</li>').join('')+'</ol><button id="jrun">Выполнить первый шаг</button><button id="jundo">Отменить последний</button>':'<p>Выберите шаги. Каждый выполняется отдельно после подтверждения.</p>')+
    (pending()?'<button id="jcancel">Снять выбор на карте</button>':'')+
    '<p role="status">'+esc(msg)+'</p>'+(tips.length?'<aside>'+tips.map(esc).join('<br>')+'</aside>':'')+
    (usable?'<div class="jgrid">'+available.map((a,i)=>'<button data-step="'+i+'">'+esc(a.label)+'</button>').join('')+'</div>':movable?'':'Дождитесь хода этого героя.')+'</div>');
   dialog.querySelectorAll('[data-step]').forEach((b,i)=>b.onclick=()=>{queue.push(available[i]);plan()});
   if($('#jcancel'))$('#jcancel').onclick=()=>{cancelTarget();plan()};
   if($('#jundo'))$('#jundo').onclick=()=>{queue.pop();plan()};
   if($('#jrun'))$('#jrun').onclick=async e=>{
     if(busy||waiting||!movable||stamp!==fingerprint(getState()))return plan('Проверьте доступность хода.');
     const a=queue[0];busy=true;e.target.disabled=true;
     const ok=await doAction(a.type,a.data);busy=false;
     if(!ok){queue=[];return plan('Шаг не выполнен. План остановлен.')}
     queue.shift();waiting=true;
     if(fingerprint(getState())!==stamp)sync(getState());
   };
 }
 function sync(s){
   waiting=false;
   const current=JSON.parse(stamp);
   if(s.round!==current[1]||s.phase!==current[2]||s.youId!==current[3]||s.pendingSearch||me()?.freeDone)queue=[];
   stamp=fingerprint(s);
   if(!queue.length){if($('#jsteps'))dialog.close();return}
   if($('#jsteps'))plan('Шаг выполнен. Проверьте следующий.');
 }
 function update(s){
   mode.hidden=s.status!=='ended'||s.hostId!==s.controllerId||s.spectator;
   save.hidden=s.spectator||s.status!=='playing';
   planner.hidden=save.hidden||isMonster()||!me()?.position;
   if(s.status==='ended'&&slots().some(r=>r.code===s.code))write(slots().filter(r=>r.code!==s.code));
   if(s.status!=='playing'){queue=[];if($('#jsteps')||$('#jname'))dialog.close();return}
   if(waiting&&stamp!==fingerprint(s))sync(s);
   else if(!busy&&$('#jsteps')&&stamp!==fingerprint(s))plan();
 }
 return {update};
};
