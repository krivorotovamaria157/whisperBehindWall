(()=>{
'use strict';
const $=q=>document.querySelector(q);
const items='key toolbox bandage camera herb sedative adrenaline barricade trap flare whiskey map lantern revolver ammo fertilizer axe sword shortSword amulet'.split(' ');
const cards='pursuit sense frenzy roar stop block wild warning methodical threat stalk fatal fearTrail scream fleeting vanish soul'.split(' ');
window.art49=(kind,hunter=false)=>{
 const i=(hunter?cards:items).indexOf(kind);
 return i<0?'':'<i aria-hidden="true" class="pic49 '+(hunter?'hunter49':'')+'" style="background-position:'+i%4*100/3+'% '+Math.floor(i/4)*25+'%"></i>';
};
const lessons={
 walk43:['move','Выберите перемещение, затем Галерею К2.'],
 find43:['search','Начните обыск. Оставьте найденный топор.'],
 pair39:['exchange','Откройте обмен и выберите патроны для Уильяма.'],
 wall39:['barricade','Откройте рюкзак и примените доски у выхода из Холла.'],
 guard43:['resolve-attack','При защите выберите меч и подтвердите решение.'],
 axe39:['axe','Примените топор до основного действия.'],
 tunnel39:['secret-step','Используйте проход в З2. Фонарь открывает путь.'],
 radio:['repair','Начните ремонт Анной с ящиком. Проверьте счётчик шестерёнок.'],
 gate:['move','Верните каждого в К1 и завершите раунд.'],
 garden:['move','Сверьте путь в Сад с планом и переместите героев.'],
 saw43:['roar','Проверьте цену усиления и выберите цель в К2.'],
 flight43:['move','Выберите полёт и пройдите через К2 в К5.'],
 trace43:['sense','Используйте чутьё рядом с К1 и К2.'],
 aid:['use-special','Выберите Марко, затем аптечку и раненую Анну.']
};
window.course49=(page,trials)=>{
 const order=Object.keys(lessons),todo=order.filter(k=>!localStorage.getItem('trial-'+k)),key=todo[0]||order[0];
 const n=document.createElement('section');n.className='panel49';
 n.innerHTML='<b>Курс · '+(order.length-todo.length)+' из '+order.length+'</b><progress max="'+order.length+'" value="'+(order.length-todo.length)+'"></progress><p>'+lessons[key][1]+'</p><button>'+(todo.length?'Продолжить':'Повторить')+' · '+trials[key][0]+'</button>';
 n.querySelector('button').onclick=()=>page.querySelector('[data-trial="'+key+'"]').click();
 page.prepend(n);
};
window.records49=(panel,list,esc)=>{
 let best=0,current=0,guards=0,fast=Infinity;
 const favorites=new Map();
 for(const g of list){
   const hunter=g.mine.includes('killer'),win=g.winner===(hunter?'monster':'survivors');
   current=win?current+1:0;best=Math.max(best,current);
   if(win&&!hunter&&g.round>0)fast=Math.min(fast,g.round);
   for(const a of g.report.actors.filter(a=>g.mine.includes(a.id))){
     guards=Math.max(guards,a.guards||0);
     const name=a.name||a.character;
     if(name)favorites.set(name,(favorites.get(name)||0)+1);
   }
 }
 const top=[...favorites].sort((a,b)=>b[1]-a[1])[0];
 panel.querySelector('.panel49')?.remove();
 panel.insertAdjacentHTML('afterbegin','<section class="panel49"><b>Личные рекорды</b><p>Побед подряд без совместных · '+best+'　Защит за партию · '+guards+(isFinite(fast)?'　Самая быстрая победа выживших · Р'+fast:'')+'</p>'+(top?'Чаще всего · '+esc(top[0])+' × '+top[1]:'')+'</section>');
};
let report;
window.balance49=async(body,catalog,esc)=>{
 const n=document.createElement('section');n.className='panel49';body.prepend(n);
 n.textContent='Подсчёт результатов…';
 try{
   report??=fetch('/balance49.json').then(r=>r.json());
   const d=await report;
   if(!n.isConnected)return;
   const names={butcher:'Мясник',ghost:'Призрак',maniac:'Маньяк',keys:'Ключи',radio:'Рация',anna:'Анна',william:'Уильям',marco:'Марко',sofia:'София',johnson:'Джонсон'};
   const label=k=>{
     const [type,id]=k.split('/');
     if(type==='mode')return (id[0]==='1'?'На распутье':'Командная игра')+(id[1]==='1'?' · Есть план!':' · без планов')+' · сложность '+id[3];
     if(type==='bots')return 'Команда '+id[0]+' · убийца '+id[2];
     if(type==='item')return esc(catalog[id]?.name||id);
     return (id||type).split('-').map(x=>names[x]||esc(x)).join(' · ');
   };
   const pct=(v,t)=>((v||0)*100/t).toFixed(1)+'%';
   const group=(title,prefix)=>{
     const item=prefix==='item/';
     return '<details><summary>'+title+'</summary><div class="scroll"><table><thead><tr><th>Вариант</th>'+
     (item?'<th>Показано</th><th>Взято</th><th>Применено</th><th>Взято в победах</th>':'<th>Партий</th><th>Команда</th><th>Убийца</th><th>Оба</th><th>Раундов</th>')+'</tr></thead><tbody>'+
     Object.entries(d).filter(([k])=>prefix?k.startsWith(prefix):['butcher','ghost','maniac'].includes(k)).map(([k,v])=>'<tr><th>'+label(k)+'</th>'+
     (item?[v.shown,v.taken,v.used,v.wins]:[v.n,pct(v.survivors,v.n),pct(v.monster,v.n),pct(v.shared,v.n),(v.rounds/v.n).toFixed(1)]).map(x=>'<td>'+(x||0)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></details>';
   };
   const a=d.all;
   n.innerHTML='<h3>100 000 партий ботов</h3><p>Выжившие · '+pct(a.survivors,a.n)+'　Убийца · '+pct(a.monster,a.n)+'　Совместная победа · '+pct(a.shared,a.n)+'</p><p>Колода исчерпана в '+a.exhausted+' партиях. Схему здания предлагали в '+a.offered+' партиях. Хотя бы один отказ от неё был в '+a.declined+'.</p>'+
   group('По убийце','')+group('Составы команды','team/')+group('Варианты правил','mode/')+group('Уровни ботов','bots/')+group('Приоритет побега','priority/')+group('Предложения карт','item/')+
   '<small>Срез симуляции №49. '+(d.errors?.limit||0)+' партий достигли лимита и были повторены с другим зерном. Это результаты ботов. Учтены находки, без стартовых предметов. Частота побед с предметом не доказывает его пользу.</small><h3>Другие исследования</h3>';
 }catch{report=null;n.textContent='Отчёт по 100 000 партиям недоступен.'}
};
window.install49=({getState,me,doAction,esc,isMonster,pending})=>{
 const board=$('#manor-map'),view=$('#map-viewport');
 const bar=document.createElement('div');bar.id='round49';$('#foot33').append(bar);
 const inline=bar.cloneNode();inline.id='inline49';$('#action-heading').after(inline);
 const trade=document.createElement('dialog');trade.id='trade49';trade.setAttribute('aria-label','Передача предметов');document.body.append(trade);
 const give=()=>[...document.querySelectorAll('#inventory [data-give]:enabled')];
 board.trade49=()=>{
   const s=getState(),h=me(),choices=give();
   if(!choices.length||!h||pending())return;
   const available=h.inventory.filter(c=>choices.some(b=>b.dataset.give===c.uid));
   if(!available.length)return;
   let card=available[0],target;
   function draw(){
     const recipients=s.players.filter(p=>choices.some(b=>b.dataset.give===card.uid&&b.dataset.recipient===p.id));
     if(!recipients.includes(target))target=recipients.length===1?recipients[0]:null;
     trade.innerHTML='<form method="dialog"><button aria-label="Закрыть">×</button></form><h2>Передать предмет</h2><p>'+esc(h.characterName)+' · дополнительное действие</p><div class="pair49"><div><h3>Предмет</h3><div class="shelf49"></div></div><div><h3>Получатель</h3><div class="shelf49"></div></div></div><p role="status"></p><button id="confirm49">Передать</button>';
     const [left,right]=trade.querySelectorAll('.shelf49');
     function add(row,html,on,fn){
       const n=document.createElement('button');n.innerHTML=html;n.setAttribute('aria-pressed',String(on));row.append(n);
       n.onclick=()=>{fn();draw();trade.querySelectorAll('.shelf49')[row===left?0:1].querySelector('[aria-pressed=true]')?.focus()};
     }
     for(const c of available)add(left,window.art49(c.kind)+esc(c.name),c===card,()=>card=c);
     for(const p of recipients)add(right,window.photo40(p.character)+esc(p.characterName)+' · '+p.inventory.length+'/'+p.maxSlots,p===target,()=>target=p);
     const pair=target?.inventory.some(c=>c.kind===({ammo:'revolver',revolver:'ammo'})[card.kind]);
     trade.querySelector('p[role]').textContent=target?card.name+' → '+target.characterName+' · станет '+(target.inventory.length+1)+'/'+target.maxSlots+(pair?' · защита +4 с выстрелом':''):'Выберите союзника';
     const ok=$('#confirm49');ok.disabled=!target;
     ok.onclick=()=>{
       const b=give().find(b=>b.dataset.give===card.uid&&b.dataset.recipient===target?.id);
       trade.close();if(b&&getState()===s&&me()?.id===h.id)b.click();
     };
   }
   draw();trade.showModal();
 };
 let looking=false,follow=localStorage.getItem('camera49')==='1',hold=0;
 const heroTab=id=>$('.hero-tab[data-hero="'+CSS.escape(id)+'"]:enabled');
 function setLook(on){
   looking=on;
   for(const row of [bar,inline]){
     const n=row.querySelector('[data-look49]');
     if(n){n.setAttribute('aria-pressed',String(on));n.textContent=on?'Выберите комнату ×':'Лупа'}
   }
   board.classList.toggle('looking49',on);
 }
 board.look49=id=>{
   if(!looking)return false;
   setLook(false);
   if(!pending())board.inspect43(id);
   return true;
 };
 function stop(){board.watch49=null;hold=performance.now()+1200}
 for(const event of ['pointerdown','wheel'])view.addEventListener(event,stop,{passive:true,capture:true});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')setLook(false)});
 view.addEventListener('dblclick',e=>{
   const n=e.target.closest('.map-room');
   if(n&&!n.matches('.reachable')&&!pending()&&!e.target.closest('[data-piece]')&&!board.classList.contains('plan40')){
     e.preventDefault();board.inspect43(n.dataset.room);
   }
 });
 view.addEventListener('click',async e=>{
   const n=e.target.closest('.map-room');
   if(!n)return;
   if(board.look49(n.dataset.room)){e.preventDefault();e.stopImmediatePropagation();return}
   const id=e.target.closest('.token[data-piece]')?.dataset.piece,s=getState();
   if(!id||s?.phase!=='survivors'||s.status!=='playing'||s.paused||s.spectator||isMonster()||s.youId===id||pending()||e.shiftKey||e.ctrlKey||e.altKey||!heroTab(id)||board.classList.contains('plan40'))return;
   e.stopImmediatePropagation();e.preventDefault();
   if(await doAction('select-hero',{heroId:id})&&getState()?.youId===id)
     board.circle44($('.map-room .token[data-piece="'+CSS.escape(id)+'"]'));
 },true);
 for(const row of [bar,inline])row.onclick=e=>{
   const n=e.target.closest('button');
   if(!n||pending())return;
   if(n.hasAttribute('data-look49'))return setLook(!looking);
   setLook(false);
   if(n.dataset.hero49)heroTab(n.dataset.hero49)?.click();
   if(n.hasAttribute('data-trade49'))board.trade49();
   if(n.hasAttribute('data-watch49')){
     bar.last49=null;follow=!follow;localStorage.setItem('camera49',follow?'1':'0');
     if(!follow)stop();
     else if(!board.orbit39)$('#open39').click();
     for(const b of document.querySelectorAll('[data-watch49]'))b.setAttribute('aria-pressed',String(follow));
   }
 };
 const reset=()=>{
   trade.close();setLook(false);board.watch49=null;
   bar.replaceChildren();inline.replaceChildren();
   document.querySelectorAll('.lesson49').forEach(n=>n.classList.remove('lesson49'));
 };
 function update(old,s){
   if(s.status!=='playing')return reset();
   if(trade.open)trade.close();
   if(s.paused||pending()||old?.youId!==s.youId||old?.phase!==s.phase)setLook(false);
   if(s.paused||pending()||old?.code!==s.code)board.watch49=null;
   document.querySelectorAll('.lesson49').forEach(n=>n.classList.remove('lesson49'));
   const hunter=isMonster();
   const attack=s.pendingAttack?.currentTargetId;
   const key=attack&&attack!==old?.pendingAttack?.currentTargetId?attack:s.movement?.piece;
   if(follow&&!s.paused&&board.orbit39&&!pending()&&!board.close43&&performance.now()>hold&&key&&key!==s.youId&&s.players.some(p=>p.id===key&&p.position)){
     board.watch49={key,at:performance.now(),ms:attack?2200:1400+(s.movement?.route.length||0)*490,range:attack?156:218};
   }
   let html='';
   if(!hunter&&!s.spectator&&s.phase==='survivors'){
     for(const p of s.players.filter(p=>p.role==='survivor')){
       const done=!p.hp||p.escaped||p.freeDone;
       const label=p.escaped?'Вышел':!p.hp?'Погиб':done?'Ход завершён':p.acted?'Дополнительное действие':'Основное действие';
       html+='<button data-hero49="'+esc(p.id)+'" aria-pressed="'+(s.actingHeroId===p.id||!s.actingHeroId&&s.youId===p.id)+'" title="'+label+'" '+(!heroTab(p.id)||done?'disabled':'')+'>'+esc(p.characterName.split(' ')[0])+' '+(done?'✓':p.acted?'◐':'●')+'</button>';
     }
     if(give().length)html+='<button data-trade49>Обмен</button>';
   }
   html+='<button data-look49 aria-pressed="false" title="Приблизить комнату без перемещения">Лупа</button><button data-watch49 aria-pressed="'+follow+'" title="Следить за открытыми перемещениями других игроков в 3D">Камера</button>';
   const hint=lessons[s.trial?.id];
   if(hint&&!s.trial.result){
     const [action,advice]=hint;
     const target=$(s.pendingSearch?'#actions [data-action="keep-search"]':'[data-action="'+action+'"]:enabled,#inventory [data-object26="'+action+'"],#killer-hand [data-kind="'+action+'"],'+(action==='exchange'?'#inventory [data-give]:enabled':'#game .unused49'));
     target?.classList.add('lesson49');
     html='<span class="advice49">'+esc(s.pendingSearch?'Оставьте найденную карту.':advice)+'</span>'+html;
   }
   if(bar.last49!==html||!bar.childElementCount){
     bar.last49=html;bar.innerHTML=inline.innerHTML=html;
     if(looking)setLook(true);
   }
 }
 return {update,clear:reset};
};
})();