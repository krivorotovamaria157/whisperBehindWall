'use strict';
(()=>{
 const $=q=>document.querySelector(q);
 const captions={
 "johnson": [
  "Нам пора выбираться отсюда.",
  "Проверьте замки. Время на исходе.",
  "Контакт есть. Ещё немного.",
  null,
  "Крепкая штука. Пригодится.",
  "Вот это я и искал."
 ],
 "marco": [
  "Держись, я тебе помогу.",
  "Повязка на месте. Дыши ровно.",
  "Слышите? Кто-то рядом.",
  "Тише. Не шевелись.",
  "Посмотрим, что внутри.",
  "Может, здесь есть лекарства?"
 ],
 "william": [
  "Ещё немного, и передатчик заработает.",
  "Слышите треск? Сигнал идёт.",
  "Пора делать ноги!",
  "К выходу, живо!",
  "Повезло. Цел и невредим.",
  "Ух, пронесло!"
 ],
 "sofia": [
  "Здесь должен быть тайный проход.",
  "За этой стеной что-то есть.",
  "Свет потише. За мной.",
  "Держитесь ближе.",
  "Неплохо спрятано.",
  "Надо осмотреться."
 ],
 "anna": [
  "Тише… Мне кажется, я что-то слышала.",
  "Не двигайтесь. Там кто-то есть.",
  "Осторожно, сейчас открою.",
  "Только бы не заскрипело.",
  "Дверь рядом. Скорее!",
  "Ещё немного, и мы свободны."
 ]
};
 const takes={
   johnson:{14:[0,1],7:[2],15:[2],5:[4,5]},
   marco:{51:[0,1],2:[2,3],4:[4,5]},
   william:{7:[0,1],15:[0,1],14:[2,3],52:[4,5]},
   sofia:{12:[0,1],2:[2,3],4:[4,5]},
   anna:{2:[0,1],4:[2,3],14:[4,5]}
 };
 const played=new Map();
 window.line51=({character},kind)=>{
   const list=takes[character]?.[kind];
   if(!list)return;
   const key=character+list[0],count=played.get(key)||0;
   played.set(key,count+1);
   const i=list[count%list.length];
   return {i,text:captions[character][i]};
 };
 const names={anna:'Анна',william:'Уильям',marco:'Марко',sofia:'София',johnson:'Джонсон',
   butcher:'Мясник',ghost:'Призрак',maniac:'Маньяк',keys:'Ключи',radio:'Передатчик',adaptive:'По ситуации',
   none:'Без ранений',early:'Раунды 1–3',mid:'Раунды 4–7',late:'Раунд 8 и позже'};
 const mood=h=>h.escaped?4:h.hp===1||h.hp===0?3:h.fear>0?Math.min(3,h.fear)-1:-1;
 function portraits(s){
   for(const node of document.querySelectorAll('#seats33 [data-seat33],.hero-tab[data-hero],[data-team-hero],[data-hero49]')){
     const id=node.dataset.seat33||node.dataset.hero||node.dataset.teamHero||node.dataset.hero49;
     const h=s.players.find(v=>v.role==='survivor'&&v.id===id);
     const n=node.querySelector('.photo40');
     if(!h||!n)continue;
     const row=mood(h),col=Object.keys(names).indexOf(h.character);
     n.classList.toggle('mood51',row>=0&&col>=0);
     n.classList.toggle('lost51',h.hp===0&&!h.escaped);
     if(row>=0)n.style.setProperty('--pos51',col*25+'% '+row*25+'%');
   }
 }
 const types=e=>{
   const cue=e.sound||e.cue||'';
   if(e.combat||/combat|attack|wound|saw|defen|death/.test(cue))return 'fight';
   if(/key|repair|radio|escap|exit|victory/.test(cue))return 'goal';
   if(/search|item|take|supply|exchange|drop|loot/.test(cue))return 'item';
   if(/move|step|door|fly|barricade/.test(cue))return 'move';
   return 'other';
 };
 function timeline(host,esc,seek,inspect){
   const n=document.createElement('details');n.className='chron51';
   n.innerHTML='<summary>Хронология партии</summary><div><input type="search" placeholder="Герой или событие" aria-label="Поиск по событиям"><select aria-label="Тип события"><option value="">Все события</option><option value="fight">Бой</option><option value="goal">Побег</option><option value="move">Путь</option><option value="item">Предметы</option><option value="other">Остальные</option></select></div><ol></ol>';
   host.append(n);
   const q=n.querySelector('input'),filter=n.querySelector('select'),list=n.querySelector('ol');
   let events=[];
   function draw(){
     if(!n.open)return;
     let prev;
     list.innerHTML=events.map((e,i)=>{
       if(filter.value&&filter.value!==types(e)||!e.text.toLowerCase().includes(q.value.trim().toLowerCase()))return '';
       const title=prev===e.round?'':'<li class="turn51">Раунд '+e.round+'</li>';
       prev=e.round;
       const room=e.room&&MANOR.rooms.find(r=>r.id===e.room);
       const line=esc(e.text);
       return title+'<li class="'+types(e)+'">'+(seek||room?'<button data-idx="'+i+'">'+(seek?'▷ ':esc(room.code)+' · ')+line+'</button>':line)+'</li>';
     }).join('')||'<li>Нет совпадений</li>';
   }
   list.onclick=e=>{
     const idx=e.target.closest('button')?.dataset.idx;
     if(idx==null)return;
     if(seek){seek(+idx+1);$('#route-film')?.scrollIntoView({block:'nearest'})}
     else inspect(events[idx].room);
   };
   q.oninput=filter.onchange=n.ontoggle=draw;
   return rows=>{events=rows;draw()};
 }
 window.install51=({getState,isMonster,esc})=>{
   const board=$('#manor-map');
   function highlight(){
     const start=board.querySelector('.map-room.current')?.dataset.room;
     const gates=new Set();
     if(start)for(const n of board.querySelectorAll('.map-room.reachable')){
       const edge=[start,n.dataset.room].sort().join('|');
       if(MANOR.doorMarks[edge]&&!getState()?.barricades?.includes(edge))gates.add(edge);
     }
     board.gates51=gates;
   }
   new MutationObserver(highlight).observe($('#map-rooms'),{childList:true});
   const history=timeline($('#history'),esc,null,id=>board.inspect43(id));
   $('#history .section-title').after($('#history .chron51'));
   const allies=s=>isMonster()||s.crossroads||s.spectator?[]:s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped&&h.position);
   window.cameras51=n=>{
     const options=allies(getState());
     const label=document.createElement('label');
     label.innerHTML='Камера 3D <select id="director51"><option value="">По настройкам поля</option><option value="wide">Весь особняк</option><option value="active">Кто ходит</option><option value="film">Кино</option><option value="director">Режиссёр</option>'+(getState().spectator?'':'<option value="shoulder">Из-за плеча</option>')+'<option value="free">Свободная</option>'+(options.length?'<option value="ally">За союзником</option>':'')+'</select><select id="ally51" aria-label="Следить за героем">'+options.map(h=>'<option value="'+esc(h.id)+'">'+esc(h.characterName)+'</option>').join('')+'</select>';
     n.append(label);
     const mode=$('#director51'),ally=$('#ally51');
     mode.value=board.camera51||'';
     if(board.ally51)ally.value=board.ally51;
     ally.hidden=mode.value!=='ally';
     mode.onchange=ally.onchange=()=>{
       board.camera51=mode.value;ally.hidden=mode.value!=='ally';board.ally51=ally.value;
       board.watch49=null;
       if(mode.value&&!board.orbit39)$('#open39')?.click();
       if(mode.value==='wide'&&board.orbit39)$('#reset39')?.click();
     };
   };
   function clear(){
     board.camera51=board.ally51='';
     history([]);const n=$('#history .chron51');n.open=false;n.querySelector('input').value='';n.querySelector('select').value='';
   }
   return {update(old,s){
     if(old?.matchId!==s.matchId)clear();
     if(s.status!=='playing')return;
     if(board.camera51==='ally'&&!allies(s).some(h=>h.id===board.ally51)){board.camera51='wide';board.ally51=''}
     portraits(s);history([...s.log].reverse());
   },clear};
 };
 window.timeline51=(host,r,esc,seek)=>timeline(host,esc,seek)(r.events);
 window.balance51=async(body,catalog,esc)=>{
   const n=document.createElement('section');n.className='lab51';body.prepend(n);
   n.textContent='Загружаем результаты партий…';
   try{
     const d=await (await fetch('/balance51.json')).json();
     const fmt=x=>x.toLocaleString('ru-RU'),pct=(v,t)=>t?(100*v/t).toFixed(1).replace('.',',')+'%':'—';
     const labels={killer:'Убийца',team:'Состав',difficulty:'Сложность',mode:'Правила',bots:'Уровни ботов',priority:'Цель',wound:'Первое ранение',item:'Предмет'};
     const name=k=>{
       const [type,id]=k.split('/');
       if(type==='item')return esc(catalog[id]?.name||id);
       if(type==='difficulty')return 'Сложность '+id;
       if(type==='mode')return (id[0]==='1'?'На распутье':'Команда')+(id[1]==='1'?' · планы':' · без планов')+' · '+id[3];
       if(type==='bots')return 'Выжившие '+id[0]+' · убийца '+id[2];
       return (id||type).split('-').map(x=>names[x]||esc(x)).join(' · ');
     };
     const a=d.all;
     n.innerHTML='<h3>Лаборатория · '+fmt(a.n)+' партий ботов</h3><p>Выжившие '+pct(a.survivors,a.n)+' · убийца '+pct(a.monster,a.n)+' · совместные '+pct(a.shared,a.n)+'</p><label>Сравнить <select>'+Object.entries(labels).map(([v,l])=>'<option value="'+v+'">'+l+'</option>').join('')+'</select></label><div></div><small>16 200 сочетаний настроек. Перезапуски при превышении лимита ходов · '+fmt(d.errors?.limit||0)+'. Связь между ранением, выбором предмета и исходом не доказывает причинность. Ниже — предыдущие исследования.</small>';
     const select=n.querySelector('select');
     function render(){
       const kind=select.value;
       n.querySelector('div').innerHTML=Object.entries(d).filter(([k])=>kind==='killer'?['ghost','maniac','butcher'].includes(k):k.startsWith(kind+'/')).map(([k,r])=>{
         const item=kind==='item',p=item?pct(r.taken,r.shown):pct(r.survivors,r.n);
         const info=item?'Предложений '+fmt(r.shown)+' · взято '+fmt(r.taken)+' · применено '+fmt(r.used)+' · побед выживших при взятии '+pct(r.wins,r.taken):
           fmt(r.n)+' партий · средняя длина '+(r.rounds/r.n).toFixed(1)+' раунда. Победы убийцы '+pct(r.monster,r.n)+' · совместные '+pct(r.shared,r.n)+'. Схема предложена '+pct(r.offered,r.n)+' · взята '+pct(r.map,r.n)+' · ключи собраны '+pct(r.keys,r.n)+'. Побег через холл '+pct(r.hall,r.n)+' · сад '+pct(r.garden,r.n)+' · отсчёт завершён '+pct(r.radio,r.n)+'. События могут совпадать.';
         return '<details><summary>'+name(k)+' · '+(item?'взяли ':'выжили ')+p+'</summary><p>'+info+'</p></details>';
       }).join('');
     }
     select.onchange=render;render();
   }catch{n.textContent='Не удалось загрузить результаты симуляции.'}
 };
})();
