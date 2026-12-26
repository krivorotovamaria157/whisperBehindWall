'use strict';
window.installExpansion=function({socket,emit,getState,me,isMonster,esc,roomById,toast,walkFrames,sound}){
 const $=q=>document.querySelector(q), content=window.WHISPER_CONTENT;
 const edge=(a,b)=>[a,b].sort().join('|');
 const name=id=>roomById(id).code+' · '+roomById(id).name;
 const opts=(obj,val)=>Object.entries(obj).map(([k,v])=>'<option value="'+esc(k)+'" '+(k===val?'selected':'')+'>'+esc(v)+'</option>').join('');
 const rooms=Object.fromEntries(MANOR.rooms.map(r=>[r.id,name(r.id)]));
 const options=obj=>opts(Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,v.name])));
 const intents={meet:'Встретимся',heal:'Нужно лечение',wall:'Убери баррикаду',repair:'Помоги с ремонтом',ammo:'Нужны патроны',item:'Передай предмет'};
 const ask=async(event,data)=>{const r=await emit(event,data);if(!r?.ok)toast(r?.error||'Нет ответа');return r?.ok;};
 $('.player-roster').insertAdjacentHTML('beforeend','<details class="atlas" id="bots"><summary>Боты и редактор</summary><p>Бот займёт свободное место убийцы. Добавьте союзников или управляйте всей командой.</p><label>Стиль<select id="cpu-level"><option value="1">Новичок · случайный поиск</option><option value="2" selected>Обычный · идёт на шум</option><option value="3">Опытный · охраняет передатчик</option></select></label><label>Убийца-бот<select id="cpu-hunter">'+options(content.killers)+'</select></label><label>Игроков за выживших с ИИ<select id="cpu-team">'+opts([0,1,2,3])+'</select></label><label><input id="cpu-fast" type="checkbox"> Быстрые ходы</label><label><input id="cpu-lab" type="checkbox"> Редактор после старта</label><small>Редактор доступен одному игроку с ботами и базовыми правилами. Учебные партии не идут в профиль.</small><button id="cpu-add">Применить</button> <button id="cpu-off">Убрать ботов</button><p id="cpu-status" role="status"></p></details>');
 const slots=['Убийца','Выживший 1','Выживший 2','Выживший 3'];
 $('#cpu-add').insertAdjacentHTML('beforebegin','<details id="levels17"><summary>Уровень каждого бота</summary>'+slots.map((label,i)=>'<label>'+label+'<select data-cpu="'+i+'">'+opts(['Как у всех','Новичок','Обычный','Опытный'])+'</select></label>').join('')+'<small>Для одного героя выберите двух союзников. Ведущий может передать место бота через «Перенос» во время обычной партии.</small></details>');
 for(const on of [true,false])$(on?'#cpu-add':'#cpu-off').onclick=async()=>{
  const count=+$('#cpu-team').value;
  if(on&&isMonster()&&!count&&!getState().lobbyPlayers.some(u=>!u.bot&&u.role==='survivor'))return $('#cpu-status').textContent='Добавьте хотя бы одного игрока за выживших.';
  const r=await emit('set-bots',{count,levels:slots.map((_,i)=>+document.querySelector('[data-cpu="'+i+'"]').value),level:on?+$('#cpu-level').value:0,hunter:$('#cpu-hunter').value,fast:$('#cpu-fast').checked,lab:on&&$('#cpu-lab').checked});
  $('#cpu-status').textContent=r?.ok?(on?'Состав обновлён. Подтвердите готовность.':'Боты отключены.'):r?.error;
 };
 $('#archive').insertAdjacentHTML('afterend','<button id="profile">Профиль и симуляции</button>');
 $('#rule-check').insertAdjacentHTML('beforebegin','<button id="strategy">Тактика</button>');
 document.body.insertAdjacentHTML('beforeend','<dialog class="atlas" id="atlas" aria-labelledby="atlas-title"><header><h2 id="atlas-title"></h2><button id="atlas-close">Закрыть</button></header><nav></nav><section></section></dialog><div class="atlas" id="request" hidden></div>');
 const dialog=$('#atlas'),body=$('#atlas section');
 $('#atlas-close').onclick=()=>dialog.close();
 let tab,goal,route=[],lastMatch,roomId;
 function open(key){
  const s=getState(),front=['profile','stats'].includes(key);
  const tabs=front?{profile:'Достижения',stats:'Симуляции'}:s.editor?{lab:'Редактор'}:
    {plan:'Маршрут',goals:'Цели',...(!isMonster()&&!s.crossroads?{items:'Находки',team:'Запросы'}:{}),cards:'Карты'};
  tab=tabs[key]?key:Object.keys(tabs)[0];
  $('#atlas-title').textContent=front?'Летопись':s.editor?'Учебная партия':'Тактика';
  $('#atlas nav').hidden=!!s?.editor&&!front;
  $('#atlas nav').innerHTML=Object.entries(tabs).map(([k,v])=>'<button data-tab="'+k+'" aria-pressed="'+(k===tab)+'">'+v+'</button>').join('');
  body.replaceChildren();
  if(!dialog.open)dialog.showModal();
  pages[tab](s);
 }
 $('#profile').onclick=()=>open('profile');
 $('#strategy').onclick=()=>open('plan');
 dialog.addEventListener('click',e=>{
  const d=e.target.closest('button')?.dataset;
  if(d?.tab)open(d.tab);
  if(d?.goal){goal=d.goal;open('plan');}
 });
 function routeTo(s,p,end){
  const free=p.character==='sofia'&&p.inventory?.some(c=>c.kind==='lantern');
  const q=[{at:p.position,steps:[],cost:0}],seen=new Set();
  while(q.length){
   q.sort((a,b)=>a.cost-b.cost);
   const {at,steps,cost}=q.shift();
   if(seen.has(at))continue;
   seen.add(at);
   if(at===end)return steps;
   const add=(path,label,price=1)=>q.push({at:path.at(-1),steps:[...steps,{path,label,price}],cost:cost+price*100+path.length});
   const trails=[[at]],visited=new Set([at]);
   for(const trail of trails){
    if(trail.length>(isMonster()?1:p.character==='william'?3:2))continue;
    for(const to of MANOR.neighbors[trail.at(-1)]){
     if(visited.has(to))continue;
     if(s.barricades.includes(edge(trail.at(-1),to))){
      if(trail.length===1)add([at,to],isMonster()?'Проломить и пройти':'Снять баррикаду, затем пройти',isMonster()?1:2);
      continue;
     }
     visited.add(to);
     const path=[...trail,to];trails.push(path);
     add(path,path.length===4&&!s.flare?'▲ Третий шаг · шум':'Перемещение');
    }
   }
   if(!isMonster()&&(p.character==="sofia"||p.inventory.some(c=>c.kind==="lantern")))for(const to of MANOR.passageExits[at]||[])add([at,to],free?'Фонарь · дополнительно':'Тайный проход',free?0:1);
  }
  return [];
 }
 const saved=s=>'whisper-route:'+s.matchId+':'+s.youId;
 const pages={
  plan(s){
   goal=goal||localStorage.getItem(saved(s))||(isMonster()?'k1':'s1');
   body.innerHTML='<label>Куда идём<select id="destination">'+opts(rooms,goal)+'</select></label><div id="itinerary"></div><button id="pin">Показать на карте</button> <button id="unpin">Снять</button> '+(!isMonster()&&!s.crossroads?'<button id="send-route">Поделиться</button>':'');
   const render=()=>{
    goal=$('#destination').value;
    const steps=routeTo(s,me(),goal);
    route=[me().position,...steps.flatMap(t=>t.path.slice(1))];
    $('#itinerary').innerHTML='<p>'+esc(me().characterName)+' · '+name(route[0])+' · действий '+steps.reduce((n,t)=>n+t.price,0)+'</p><ol>'+steps.map(t=>'<li>'+t.label+' · '+t.path.slice(1).map(name).join(' → ')+'</li>').join('')+'</ol><small>Оценка по текущему полю. После каждого хода путь пересчитывается. Встречи и будущие преграды могут его изменить.</small>';
   };
   $('#destination').onchange=render;render();
   $('#pin').onclick=()=>{localStorage.setItem(saved(s),goal);paint(getState());dialog.close();};
   $('#unpin').onclick=()=>{localStorage.removeItem(saved(s));goal=null;paint(getState());dialog.close();};
   if($('#send-route'))$('#send-route').onclick=async()=>{if(await ask('team-signal',{kind:'go',path:route}))toast('Маршрут отправлен');};
  },
  items(s){
   body.innerHTML='<p>Поиск и экипировка · с начала партии</p><label><input type="checkbox" id="only-plan"> Только план здания</label><div id="ledger"></div>';
   const render=()=>$('#ledger').innerHTML=s.finds.filter(f=>!$('#only-plan').checked||/план|схем/i.test(f.name)).reverse().map(f=>'<p>'+f.round+' · '+esc(f.hero)+' · <b>'+esc(f.name)+'</b> · '+esc(f.status)+'</p>').join('')||'Пока не встречался.';
   $('#only-plan').onchange=render;render();
  },
  goals(s){
   const team=s.players.filter(p=>p.role==='survivor'&&p.hp&&!p.escaped&&(!s.crossroads||p===me()));
   const link=(id,text)=>'<p><button data-goal="'+id+'">'+name(id)+' ↗</button> '+text+'</p>';
   const gear=s.radio.complete?'До спасения · '+s.radio.countdown+' раундов':'Ремонт · '+(s.radio.progress??'?')+'/5';
   if(isMonster()){body.innerHTML='<p>Выследите выживших до их спасения. В живых · '+s.players.filter(p=>p.role==='survivor'&&p.hp&&!p.escaped).length+'</p>'+link('s1',gear)+link('k1','Проверить главный выход')+link('z5','Проверить тайный выход');return;}
   const gathered=id=>team.filter(p=>p.position===id).length+'/'+team.length+' на месте';
   body.innerHTML='<p>Ключи · '+s.keysFound+'/'+s.keysRequired+' · побег в начале раунда</p>'+link('k1',gathered('k1'))+link('z5',gathered('z5')+(team.some(p=>p.inventory.some(c=>c.kind==='map'))?' · есть план':' · нужен план здания'))+link('s1',gear)+(s.routes||[]).map(r=>'<p>'+esc(r.name)+' · '+r.progress+'/'+r.steps.length+' · '+esc(r.reward)+'</p>'+r.steps.map((v,i)=>'<button data-goal="'+r.locations[i]+'">'+(i<r.progress?'✓ ':i===r.progress?'▷ ':'')+esc(v)+'</button>').join('')).join('');
  },
  team(s){
   const allies=s.lobbyPlayers.filter(p=>p.id!==s.controllerId&&!p.bot&&p.connected&&p.role==='survivor');
   if(!allies.length){body.textContent='Нужен ещё один игрок за выживших.';return;}
   body.innerHTML='<label>Союзник<select id="ally">'+opts(Object.fromEntries(allies.map(p=>[p.id,p.name])))+'</select></label><label>Просьба<select id="intent">'+opts(intents)+'</select></label><label>Где<select id="rendezvous">'+opts(rooms,me().position)+'</select></label><button id="submit-help">Отправить</button>';
   $('#submit-help').onclick=async()=>{if(await ask('team-request',{kind:$('#intent').value,to:$('#ally').value,room:$('#rendezvous').value})){dialog.close();toast('Запрос отправлен');}};
  },
  cards(s){
   const cards=isMonster()?s.hand:[...me().inventory,...s.supplyChoices,s.pendingSearch].filter(Boolean);
   body.innerHTML='<p>Нажмите на карту, чтобы увидеть пример.</p><div class="folio">'+cards.map((c,i)=>'<button data-flip="'+i+'">'+window.engrave(c.kind)+'<strong>'+esc(c.name)+'</strong><span>'+esc(c.text)+'</span></button>').join('')+'</div>';
   if(!cards.length)body.textContent='Сейчас доступных карт нет.';
   for(const b of body.querySelectorAll('[data-flip]')){
    const c=cards[b.dataset.flip];
    b.onclick=()=>{
     const back=b.classList.toggle('back');
     b.querySelector('span').textContent=back?example(c,s):c.text;
    };
   }
  },
  lab(s){
   const d=s.editor;
   const num=(key,title,max,v,min=0)=>'<label>'+title+'<input type="number" id="val-'+key+'" min="'+min+'" max="'+max+'" value="'+v+'"></label>';
   body.innerHTML='<p>Изменения действуют только в этой партии. Карты выдаются сверх колоды.</p><div class="fields">'+num('round','Раунд',100,d.round,1)+num('keys','Ключи',5,d.keys)+num('level','Уровень',5,d.level,1)+num('progress','Ремонт',5,d.progress)+'</div>'+d.pieces.map((p,i)=>{
    const hunter=p.hp==null;
    return '<fieldset><legend>'+esc(p.name)+'</legend><div class="fields"><select aria-label="Локация" id="pos'+i+'">'+opts(rooms,p.position)+'</select>'+(hunter?'':num('hp'+i,'Здоровье',2,p.hp,1)+num('fear'+i,'Страх',2,p.fear))+'</div><div class="fields">'+Array.from({length:p.slots},(_,j)=>'<select aria-label="Карта '+(j+1)+'" class="bag'+i+'">'+opts({'':'Пусто',...hunter?d.cards:d.items},p.bag[j])+'</select>').join('')+'</div></fieldset>';
   }).join('')+'<details><summary>Баррикады · до 7</summary><div class="fields">'+MANOR.doors.map(([a,b])=>'<label><input type="checkbox" name="wall" value="'+edge(a,b)+'">'+roomById(a).code+' — '+roomById(b).code+'</label>').join('')+'</div></details><button id="apply-lab">Начать сценарий</button><p role="alert" id="lab-error"></p>';
   $('#apply-lab').onclick=async()=>{
    const val=k=>$('#val-'+k).valueAsNumber;
    const r=await emit('configure-lab',{round:val('round'),keys:val('keys'),progress:val('progress'),level:val('level'),walls:[...body.querySelectorAll(':checked')].filter(e=>e.name==='wall').map(e=>e.value),
     pieces:d.pieces.map((p,i)=>({id:p.id,position:$('#pos'+i).value,...p.hp==null?{}:{hp:val('hp'+i),fear:val('fear'+i)},bag:[...body.querySelectorAll('.bag'+i)].map(e=>e.value).filter(Boolean)}))});
    if(r?.ok)dialog.close();else $('#lab-error').textContent=r?.error;
   };
  },
  profile(){
   let games=[];try{games=JSON.parse(localStorage.getItem('whisper-archive-v1')||'[]').filter(g=>g.profile);}catch{}
   const names=[...new Set(games.map(g=>g.profile))];
   if(!names.length){body.innerHTML='<p>После первой партии здесь появятся достижения.</p><div id="real-balance"></div>';window.ledger.panel($('#real-balance'),esc);return;}
   body.innerHTML='<label>Игрок<select id="who">'+opts(names)+'</select></label><section id="career19"></section><div id="badges"></div><div id="real-balance"></div><small>По сохранённым партиям на этом устройстве. Награды не меняют правила.</small>';
   const show=()=>{
    const list=games.filter(g=>g.profile===names[$('#who').value]);
    window.showCareer($('#career19'),list,esc);
    window.records49($('#career19'),list,esc);
    const actors=list.flatMap(g=>g.report.actors.filter(a=>g.mine.includes(a.id)));
    const badges=[['Первый вечер',list.length,1],['Знаток особняка',new Set(actors.map(a=>a.character)).size,5],['Щит команды',actors.reduce((n,a)=>n+a.guards,0),5],['Радиомеханик',actors.reduce((n,a)=>n+a.gears,0),5],['Ночная охота',list.filter(g=>g.mine.includes('killer')&&g.winner==='monster').length,3]];
    window.ledger.panel($('#real-balance'),esc);
    $('#badges').innerHTML=badges.concat(window.ledger.badges(list)).map(([title,value,max])=>'<p>'+(value>=max?'★ ':'◇ ')+title+' · '+value+'/'+max+' <progress max="'+max+'" value="'+value+'"></progress></p>').join('');
   };
   $('#who').onchange=show;show();
  },
  async stats(){
   body.textContent='Загрузка…';
   try{
    const [rows,items,{itemCatalog}]=await Promise.all(['/balance.json?v=7','/items35.json?v=4','/catalog.json'].map(url=>fetch(url).then(r=>r.json())));
    if(tab!=='stats')return;
    const label=k=>({keys39:"Сначала ключи",radio39:"Сначала рация"})[k]||k.split(' / ').map(t=>content.killers[t]?.name||content.survivors[t]?.name.split(' ')[0]||t).join(' · ');
    const all37=rows['Все'],num37=n=>n.toLocaleString('ru-RU');
    body.innerHTML='<p>'+num37(all37.n)+' завершённых партий на серверных правилах. Проверены 5 400 комбинаций. Повторов из-за лимита · '+all37.capped+'. В '+num37(all37.neverOffered)+' партиях план не предлагали, в '+num37(all37.declined)+' предлагали, но команда не взяла. Побеги через Сад · '+all37.garden+'. В — уровень выживших, У — уровень убийцы. В начале фазы убийцы условия выхода выполнялись в '+num37(all37.atGate)+' партиях. Без побега через двери завершились '+num37(all37.missedGate)+' из них. Строки героев показывают результаты команды с их участием. Истощение означает пропуск раздачи. Поражение после него могло иметь другую причину. Результаты зависят от стратегии ИИ. Смешанные победы вынесены отдельно.</p><div class="scroll"><table><thead><tr>'+['Срез','Игр','Убийца','Команда','Совместно','Раунды ∅','План здания','Побеги','Планы выполнены','Эвакуация','Холл','Сад','Передатчик','План предложен','Истощение','Поражения после него','Ключи собраны','Радио собрано','Без предложения плана','Предложен, не взят','Победа с ключами','Победа после ремонта','У выхода перед охотой','Без побега у двери','Повторы по лимиту','Сбои'].map(k=>'<th>'+k+'</th>').join('')+'</tr></thead><tbody>'+Object.entries(rows).map(([k,g])=>'<tr><th>'+esc(label(k))+'</th>'+[g.n,g.monster,g.survivors,g.shared,(g.rounds/g.n).toFixed(1),g.map,g.escapes,g.rewards,g.plans,g.hall,g.garden,g.radio,g.offered,g.empty,g.lossAfterEmpty,g.keysReady,g.radioReady,g.neverOffered,g.declined,g.wonWithKeys,g.wonAfterRadio,g.atGate,g.missedGate,g.capped,g.stalled].map(n=>'<td>'+n+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
    window.balance49(body,itemCatalog,esc);
    if(all37.pairs39){
      const p=all37.pairs39;
      body.insertAdjacentHTML('afterbegin','<h3>Парное сравнение</h3><p>Одинаковые стартовые колоды. Победа команды только с приоритетом ключей · '+num37(p.keysOnly)+', только с рацией · '+num37(p.radioOnly)+', в обеих партиях · '+num37(p.both)+', ни в одной · '+num37(p.neither)+'. Совместный исход не считается победой команды.</p>');
    }
    window.balance51(body,itemCatalog,esc);
    body.insertAdjacentHTML('beforeend','<h3>Экипировка</h3><p>Учтены отдельные предложения и взятия. Применения включают активные действия и защиту. Пассивные свойства не считаются. Победа команды после взятия не доказывает пользу карты.</p><div class="scroll"><table><tr><th>Карта</th><th>Показана</th><th>Взята</th><th>Применена</th><th>Взята в победной партии</th></tr>'+Object.entries(items).map(([id,v])=>'<tr><th>'+esc(itemCatalog[id]?.name||id)+'</th><td>'+v.shown+'</td><td>'+v.taken+'</td><td>'+v.used+'</td><td>'+v.won+'</td></tr>').join('')+'</table></div>');
   }catch{if(tab==='stats')body.textContent='Нет связи с отчётом.';}
  }
 };
 function example(c,s){
  const special={
   map:'Начните раунд в Саду с планом и '+s.keysRequired+' ключами.'+(s.crossroads?'':' Все живые герои должны быть там.'),
   lantern:'Встаньте в Гостиной и пройдите прямо на Кладбище. Для Софии с фонарём это дополнительное действие.',
   ammo:'С револьвером получите +4. Сбросьте патроны и оставьте револьвер.',
   revolver:me()?.inventory?.some(i=>i.kind==='ammo')?'Револьвер готов. Выберите патроны при защите, чтобы получить +4.':'Без патронов нельзя выстрелить. Попросите союзника передать их.',
   toolbox:'В Гостиной Джонсон добавит 3 шестерёнки вместо 2. Проверьте, что в этом раунде ещё не чинили.',
   sword:'При атаке силой 4 бросок на 1 вместе с мечом даст 4. Меч останется, убийца возьмёт карту.',
   bandage:'Закончите перемещение рядом с раненым союзником. В следующем раунде Марко сможет его вылечить.',
   key:'Для выхода через Холл нужно ещё ключей · '+Math.max(0,s.keysRequired-s.keysFound),
   axe:'Выберите между защитой и расчисткой прохода. При защите топор теряется.'
  };
  if(special[c.kind])return special[c.kind];
  if(c.cost!=null)return 'Для оплаты нужно других карт · '+c.cost+'. В руке кроме этой · '+(s.hand.length-1)+'. '+(c.cost>=s.hand.length?'Дождитесь добора.':'Хватает на оплату.');
  if(c.defense)return 'При силе 4 понадобится ещё '+Math.max(0,4-c.defense)+' от кубиков и бонусов.';
  return (c.action==='free'?'Можно совместить с основным действием. ':'Заранее выберите место применения. ')+(c.noise?'Учитывайте шум. ':'')+c.text;
 }
 const pane=$('#request');
 let cancel;
 socket.on('ally-request',(d,ack)=>{
  cancel?.(false);
  pane.hidden=false;
  pane.innerHTML='<strong>'+esc(d.from)+'</strong><p>'+intents[d.kind]+' · '+name(d.room)+'</p><button>Принять и показать путь</button> <button>Отказать</button>';
  const timer=setTimeout(()=>cancel?.(false),24000);
  cancel=yes=>{clearTimeout(timer);cancel=null;pane.hidden=true;ack(yes);if(yes){goal=d.room;open('plan');}};
  pane.querySelector('button').onclick=()=>cancel(true);
  pane.lastElementChild.onclick=()=>cancel(false);
 });
 socket.on('ally-reply',d=>toast(d.name+(d.accepted?' · принято':' · нет подтверждения')));
 socket.on('cpu-error',msg=>toast('Бот · '+msg));
 $('#manor-map').insertAdjacentHTML('beforeend','<svg id="depth" viewBox="0 0 413 320" preserveAspectRatio="none" aria-hidden="true"></svg>');
 const xy=id=>[roomById(id).x*413,roomById(id).y*320];
 function paint(s,old,move){
  const path=move?.route||[],p=me();
  if(!p?.position){$('#depth').replaceChildren();return;}
  let html=Object.entries(MANOR.doorMarks).map(([id,[x,y,r]])=>{
   const i=path.findIndex((v,j)=>j>0&&edge(v,path[j-1])===id);
   if(s.barricades.includes(id))return '';
   const debris=old?.barricades.includes(id);
   return '<g transform="translate('+x+' '+y+') rotate('+r+')"><path d="M-6 2v-5h1.7v5M6 2v-5H4.3v5" fill="#ba9160" stroke="#382416" stroke-width=".6"/><path class="'+(i>0?'swing':'')+'" style="animation-delay:'+Math.max(i-1,0)*520+'ms" d="M-5 0h10v1.4H-5Z" fill="#966538" stroke="#e8c996" stroke-width=".35"/>'+(debris?'<path class="splinters" d="M-1 0l-6-4m9 6 8 4M2-1l4-6M-2 2l-5 7" stroke="#ffc685" stroke-width="1.5"/>':'')+'</g>';
  }).join('');
  const target=localStorage.getItem(saved(s));
  if(rooms[target]){
   const [x,y]=xy(target);
   for(const step of routeTo(s,p,target)){
    const a=xy(step.path[0]),b=xy(step.path.at(-1)),walk=walkFrames(step.path,a,b,1,1);
    html+='<polyline stroke="'+(step.price===2?'#ff9461':'#a2ffde')+'" stroke-width="1.8" fill="none" stroke-dasharray="'+(walk?'5 2':'1 3')+'" points="'+(walk?.points||[a,b]).join(' ')+'"/>';
   }
   html+='<circle cx="'+x+'" cy="'+y+'" r="13" stroke="#a2ffde" fill="#a2ffde24"/>';
  }
  $('#depth').innerHTML=html;
  $('#manor-map').style.setProperty('--beam',p.position?xy(p.position).map((v,i)=>100*v/(i?320:413)+'%').join(' '):'center');
 }
 const ambience=()=>{if(getState()?.status==='playing'&&roomId&&!document.hidden&&$('#game').classList.contains('use-space'))sound.play('room-'+roomId,0,(roomById(roomId).x-.5)*.8);};
 setInterval(ambience,12500);
 return (old,s)=>{
  if(s.status!=='playing'){dialog.close();cancel?.(false);roomId=null;sound.setPlace(null);$('#depth').replaceChildren();}
  if(s.status==='lobby'){
   $('#bots').hidden=s.hostId!==s.controllerId;
   $('#cpu-hunter').disabled=isMonster();
   if(old?.status!=='lobby'||old?.controllerId!==s.controllerId||old.lobbyPlayers.find(u=>u.id===old.controllerId)?.role!==s.lobbyPlayers.find(u=>u.id===s.controllerId)?.role)
    $('#cpu-team').value=isMonster()?'1':'0';
   return;
  }
  if(s.status!=='playing')return;
  if(s.matchId!==lastMatch){goal=null;lastMatch=s.matchId;}
  if(s.paused&&!s.pauseVote?.active&&!s.approved){
   const b=document.createElement('button');b.textContent='Согласен на бота до возвращения игрока';
   b.onclick=()=>ask('approve-bot',{});$('#pause-notice').append(b);
  }else if(s.paused&&!s.pauseVote?.active)$('#pause-notice').append(' Ждём согласия остальных.');
  $('#strategy').textContent=s.editor?'Редактор':'Тактика';
  if(s.editor&&!old?.editor)open('lab');
  else if(old?.editor&&!s.editor)dialog.close();
  paint(s,old,s.movement);
  if(roomId!==me()?.position){roomId=me()?.position;sound.setPlace($('#game').classList.contains('use-space')?roomId:null);ambience();}
  if(dialog.open&&['items','goals','plan','cards'].includes(tab)&&!s.editor)open(tab);
 };
};

// Line art in a shared 48 unit frame. No external images or remote requests.
window.engrave=function(kind){
 const blade='M21 33V10L24 3L27 10V33M14 33H34M24 33V44M21 44H27M24 9V30';
 const board='M5 10L42 15L41 21L4 16ZM5 28L42 24L43 31L6 35ZM12 6V40M36 8V41';
 const bottle='M19 5H29V10H19ZM21 10V16L14 23V41H34V23L27 16V10M15 27H33M20 33H28M24 29V37';
 const eye='M3 24Q24 1 45 24Q24 47 3 24ZM16 24A8 8 0 1 1 32 24A8 8 0 1 1 16 24ZM24 20V28';
 const fear='M8 20Q8 3 24 4Q40 3 40 20L34 32L29 33V42H19V33L14 32ZM15 18L21 21L18 24ZM33 18L27 21L30 24ZM22 30L24 26L26 30M23 37V42';
 const print='M10 26Q3 18 10 8Q18 6 19 18L16 25ZM11 31L17 30L18 36L12 37ZM30 32L27 23Q28 12 35 14Q41 19 38 31ZM31 37L38 36V42H32Z';
 const art={
  pursuit:print+'M25 10L29 4L33 10',sense:eye+'M24 4V10M9 10L13 14M39 10L35 14',
  frenzy:'M7 39L14 10L18 5L15 25ZM17 41L25 8L29 4L25 28ZM29 41L37 10L42 6L37 27Z',
  roar:'M5 38V25L15 19L23 24L17 39ZM19 20L37 4Q46 4 43 13L23 29M8 24L8 16L15 15L17 20M11 29H17M11 33H15M24 15L21 12M29 10L26 7M34 6L32 3M32 23L35 26M38 18L41 21',
  stop:'M13 40L5 22Q6 16 14 25V10Q16 5 19 10V20V6Q22 1 24 6V20V8Q27 3 29 8V22V12Q33 8 34 13V27L40 19Q46 18 43 25L33 40Z',
  block:board,wild:board+'M22 4L16 23H25L21 44L33 20H25L30 4Z',
  warning:'M24 4L45 40H3ZM24 17V28M24 33V35',methodical:'M6 7H30V36H6ZM10 13H23M10 19H17M10 24H16M20 27A9 9 0 1 1 38 27A9 9 0 1 1 20 27M35 34L44 43',
  threat:eye+'M6 40L40 6',stalk:print+'M3 10V4H9M39 4H45V10M3 37V44H9',fatal:blade+'M6 17L11 22M42 17L37 22M39 32L43 35',
  fearTrail:print+'M4 3L44 43',scream:fear+'M5 11Q-1 24 5 32M43 11Q49 24 43 32',
  fleeting:'M4 13H15M2 23H12M6 33H17M16 20Q18 3 31 7Q41 9 41 23L44 40L34 36L29 43L20 34ZM23 19V22M34 19V22',
  vanish:'M24 4A20 20 0 0 1 24 44M19 8H13M21 14H7M16 20H4M21 26H5M16 32H9M21 38H13M31 16V22',
  soul:'M24 44Q1 39 12 16Q12 26 20 26Q14 15 28 3Q27 14 37 22Q46 35 24 44ZM24 41Q14 37 26 25Q35 36 24 41Z',
  sword:blade,shortSword:blade.replace('10L24 3L27 10','19L24 12L27 19').replace('24 9','24 16'),
  barricade:board,adrenaline:'M12 30L30 12L36 18L18 36ZM5 43L15 33M25 8L40 23M32 14L39 7M35 4L44 13M18 24L21 27M22 20L25 23',
  lantern:'M14 40H34L31 16H17ZM11 16H37L30 9H18ZM19 8Q24-2 29 8M12 44H36M24 35Q17 33 25 21Q31 34 24 35Z',
  whiskey:'M21 4H27V20L32 26V43H16V26L21 20ZM16 29H32M16 38H32M21 11H27',
  amulet:'M9 4L24 19L39 4M24 19L36 31L24 44L12 31ZM24 25L29 31L24 37L19 31Z',
  fertilizer:'M15 5H33L29 13Q43 30 39 42H9Q5 30 19 13ZM17 14H31M24 38V28Q13 30 15 21Q24 21 24 28Q24 21 33 21Q35 30 24 28',
  key:'M21 18A9 9 0 1 1 18 21L38 41H44V36H39V31H34ZM10 13A3 3 0 1 0 16 13A3 3 0 1 0 10 13',
  map:'M4 10L17 5L31 11L44 6V38L31 43L17 37L4 42ZM17 5V37M31 11V43M8 32L13 20L23 23L36 15M34 12L39 18M34 18L39 12',
  camera:'M5 15H15L18 10H30L33 15H43V38H5ZM15 26A9 9 0 1 0 33 26A9 9 0 1 0 15 26M36 20H39',
  bandage:'M5 14H43V39H5ZM18 14V8H30V14M24 20V33M17 26H31',
  herb:'M8 42Q22 34 34 12M14 36Q10 10 41 6Q40 35 14 36M22 28L20 20M23 27L32 25',
  axe:'M8 43L32 5L36 7L13 45ZM24 10L39 19Q40 27 32 32L17 19Z',
  toolbox:'M4 15H44V39H4ZM16 15V8H32V15M4 25H44M20 23H28V30H20Z',
  ammo:'M8 39V17L13 9L18 17V39ZM28 39V14L33 6L38 14V39ZM8 20H18M28 17H38M5 40H21M25 40H41',
  revolver:'M4 12H43V19H25V27H18L14 40H4L11 22H4ZM13 16H23V23H13ZM24 28Q33 30 31 20',
  trap:'M5 14L10 22L15 16L20 24L25 16L30 24L35 16L39 23L44 14Q45 40 24 40Q3 40 5 14Z',
  flare:'M12 40L21 21L28 25L20 44ZM25 19L22 6M30 20L40 11M32 25H44M19 18L10 10'
 };
 return '<svg class="etch" viewBox="0 0 96 48" aria-hidden="true" fill="none" stroke="currentColor"><path opacity=".5" d="M1 24H21M75 24H95M7 20L14 24L7 28M89 20L82 24L89 28"/><circle cx="48" cy="24" r="22" opacity=".28" stroke-dasharray="2 2"/><path transform="translate(24)" stroke-linejoin="round" stroke-width="1.8" d="'+(art[kind]||bottle)+'"/></svg>';
};
