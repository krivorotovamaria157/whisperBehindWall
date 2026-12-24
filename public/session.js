'use strict';
function kit32(bag){
  const has=k=>bag.some(c=>c.kind===k);
  const loaded=has('revolver')&&has('ammo');
  const best=Math.max(0,...bag.map(c=>c.kind==='ammo'&&!loaded?0:c.defense||0));
  return {loaded,best,map:has('map'),lamp:has('lantern')};
}
function compare32(hero,drop,card){
  const bag=hero.inventory,a=kit32(bag),remaining=bag.slice();
  remaining.splice(bag.indexOf(drop),1,card);
  const b=kit32(remaining);
  const changes=['Лучшая защита предметом +'+a.best+' → +'+b.best];
  if(a.loaded!==b.loaded)changes.push(b.loaded?'Револьвер готов · +4':'Защита без комплекта');
  if(a.map!==b.map)changes.push(b.map?'План для З5':'Потеря плана для З5');
  if(a.lamp!==b.lamp)changes.push(b.lamp?'Доступен тайный проход':hero.character==='sofia'?'Проход займёт основное действие':'Нет фонаря для прохода');
  return changes.join(' · ');
}
function scenes32(report){
  const out=[],seen=new Set();
  const events=report.events;
  for(const [i,e] of events.entries()){
    if(!e.combat&&!['heal','death','wound','repair','escape','trap','axe','roar'].includes(e.cue)&&
       !e.snapshot?.readyExit?.length&&i!==events.length-1)continue;
    const key=e.round+'-'+e.text;if(seen.has(key))continue;seen.add(key);
    out.push({...e,i,weight:i===events.length-1?10:e.combat?.lastHeart?9:e.combat?7:e.snapshot?.readyExit?.length?6:3});
  }
  if(out.length<3)for(const e of events.filter(e=>e.move&&!out.some(o=>o.i===events.indexOf(e))).slice(0,3-out.length))
    out.push({...e,i:events.indexOf(e),weight:1});
  return out.sort((a,b)=>b.weight-a.weight).slice(0,8).sort((a,b)=>a.i-b.i);
}
function options32(s,p,plan,board,path){
  const hunter=p.role==='monster',choices=[];
  const from=plan.at(-1)?.to||p.position;
  const spent=plan.filter(v=>!v.extra).length;
  const main=hunter?spent<s.killerActions:!p.acted&&!spent;
  const add=(name,to=from,route=[from],extra=false)=>choices.push({name,to,route,extra});
  if(!from||!hunter&&(!p.hp||p.escaped||p.freeDone)||plan.length>=5||plan.at(-1)?.name.startsWith('Поиск'))return choices;
  const edge=id=>!plan.some(v=>v.opened===id&&v.to===from)&&s.barricades.includes([id,from].sort().join('|'));
  if(main){
    const limit=hunter?1:p.character==='william'?3:2;
    for(const r of board.rooms){
      if(r.id===from)continue;
      const way=path(from,r.id,limit,hunter);
      if(way.length>1)add('Идти в '+r.code+(hunter&&edge(r.id)?' · снести баррикаду':!hunter&&way.length===4&&!s.flare?' · ▲ шум':''),r.id,way);
    }
    const here=board.rooms.find(r=>r.id===from);
    if(!hunter&&s.killerPosition!==from){
      if(here.search&&s.searchCardsLeft)add('Поиск · выбор карты'+(!p.silent&&p.character!=='anna'&&!s.flare?' · возможен шум':''));
      if(here.radio&&!s.radio.complete&&!s.radio.repairedThisRound)add('Ремонт · прогресс от '+Math.min(5,s.radio.progress+1)+'/5'+(s.flare?'':' · ▲ шум'));
    }
    if(!hunter&&p.fear)add('Снять страх · 0');
    if(!hunter)for(const id of board.neighbors[from].filter(edge)){
      add('Снять баррикаду к '+board.rooms.find(r=>r.id===id).code);choices.at(-1).opened=id;
    }
  }
  if(!hunter){
    const has=k=>p.inventory.some(c=>c.kind===k),exit=board.passageExits[from]?.[0];
    const free=has('lantern')&&p.character==='sofia';
    if(exit&&(free||main&&(has('lantern')||p.character==='sofia')))add('Тайный проход',exit,[from,exit],free);
    if(p.inventory.filter(c=>c.kind==='adrenaline').length>plan.filter(v=>v.name.startsWith('Адреналин')).length){
      for(const id of board.neighbors[from].filter(id=>!edge(id)))add('Адреналин · '+board.rooms.find(r=>r.id===id).code,id,[from,id],true);
    }
  }
  return choices;
}
if(typeof module==='object')module.exports={kit32,compare32,scenes32,options32};
if(typeof window!=='undefined')window.installSession=({getState,me,isMonster,emit,socket,toast,esc,roomById,movePath})=>{
  const $=q=>document.querySelector(q);
  const controls=document.createElement('div');controls.id='desk32';
  controls.innerHTML='<button id="plan32">Прогноз хода</button><button id="team32">Договориться</button><button id="vote32">Пауза</button>';
  $('#why29').before(controls);
  const vote=$('#vote32'),team=$('#team32'),planButton=$('#plan32');
  const modal=document.createElement('dialog');modal.id='room32';document.body.append(modal);
  modal.innerHTML='<header><h2></h2><button autofocus>Закрыть ×</button></header><section></section>';
  const content=modal.querySelector('section');
  modal.querySelector('button').onclick=()=>modal.close();
  modal.onkeydown=e=>e.stopPropagation();
  let interval,offerTimer,plan=[];
  function open(title){
    modal.querySelector('h2').textContent=title;
    if(!modal.open)modal.showModal();
  }
  modal.onclose=()=>{clearInterval(interval);content.replaceChildren()};
  const inbox=document.createElement('div');inbox.id='inbox32';inbox.hidden=true;
  inbox.setAttribute('role','status');$('#pause-notice').after(inbox);
  function closeOffer(){clearTimeout(offerTimer);inbox.hidden=true;inbox.replaceChildren()}
  const reel=document.createElement('button');reel.id='reel32';reel.textContent='Лучшие моменты';
  $('#ending .more-tools').prepend(reel);
  const others=s=>s.lobbyPlayers.filter(p=>p.role==='survivor'&&p.id!==s.controllerId&&p.connected&&!p.bot);
  const option=(id,name)=>'<option value="'+esc(String(id))+'">'+esc(name)+'</option>';
  const seats=s=>others(s).map(u=>option(u.id,u.name)).join('');
  const rooms=()=>MANOR.rooms.map(r=>option(r.id,r.code+' · '+r.name)).join('');
  const route=()=>[me().position,...plan.flatMap(x=>x.route.slice(1))];
  const codes=path=>path.map(id=>roomById(id).code).join(' → ');
  let ready41=0;
  async function send(data){
    const r=await emit('council-offer',{...data,matchId:getState().matchId});
    if(!r?.ok){
      let message=content.querySelector('[role=alert]');
      if(!message){message=document.createElement('p');message.setAttribute('role','alert');content.append(message)}
      message.textContent=r?.error||'Нет ответа';return;
    }
    ready41=performance.now()+820;modal.close();toast('Предложение отправлено на 30 секунд');
  }
  vote.onclick=async()=>{
    const s=getState(),v=s.pauseVote;
    const r=await emit('table-vote',{matchId:s.matchId,vote:v.active?'resume':!v.mine});
    if(!r?.ok)toast(r?.error);
  };
  socket.on('council-card',card=>{
    const s=getState();
    if(!s||s.matchId!==card.matchId||s.frame26!==card.frame||s.status!=='playing'||isMonster()||s.crossroads)return;
    closeOffer();inbox.hidden=false;
    const msg=document.createElement('strong');msg.textContent=card.from+' · '+card.text;inbox.append(msg);
    for(const accept of [true,false]){
      const b=document.createElement('button');b.textContent=accept?'Принять':'Отклонить';inbox.append(b);
      b.onclick=async()=>{closeOffer();const r=await emit('council-answer',{id:card.id,accept});if(!r?.ok)toast(r?.error)};
    }
    offerTimer=setTimeout(closeOffer,30000);
  });
  socket.on('council-result',r=>{if(r.matchId===getState()?.matchId)toast(r.name+(r.accepted?' · принято':' · отклонено'))});
  team.onclick=()=>{
    const s=getState(),mine=s.players.filter(h=>s.controlledIds.includes(h.id));
    open('Договориться с союзником');
    content.innerHTML='<label>Кому<select id="recipient32">'+seats(s)+'</select></label>'+
      '<label>Ваш герой<select id="source32">'+mine.map(h=>option(h.id,h.characterName)).join('')+'</select></label>'+
      '<label>Предложение<select id="kind32">'+(s.canTrade?option('control','Передать управление'):'')+
      option('go','Иди сюда')+option('ammo','Передай мне патроны')+option('block','Поставь баррикаду')+option('exit','К выходу')+option('meet','Встретиться')+option('search','Искать предмет')+option('repair','Чинить передатчик')+option('item','Предложить предмет')+'</select></label><div id="args32"></div>'+
      '<p>Для маршрута используйте «Прогноз хода». Управление можно передать между ходами героев. Предложение действует до следующего изменения партии.</p><button id="send32">Предложить</button>';
    const to=$('#recipient32'),source=$('#source32'),kind=$('#kind32'),args=$('#args32'),submit=$('#send32');
    source.value=me().id;
    function fields(){
      const h=mine.find(v=>v.id===source.value),swap=kind.value==='control',item=kind.value==='item';
      const choices=swap?(mine.length>1?option('','Без обмена'):'')+s.players.filter(v=>v.controllerId===to.value).map(v=>option(v.id,v.characterName)).join(''):
        item?h.inventory.map(c=>option(c.uid,c.name)).join(''):kind.value==='repair'?option('s1','С1 · Гостиная'):kind.value==='exit'?option('k1','К1 · Холл')+option('z5','З5 · Сад'):kind.value==='search'?MANOR.rooms.filter(r=>r.search).map(r=>option(r.id,r.code+' · '+r.name)).join(''):rooms();
      args.innerHTML=choices?'<label>'+(swap?'Герой взамен':item?'Предмет':'Комната')+'<select>'+choices+'</select></label>':'Нет предметов';
      if(!swap&&!item){
        const select=args.querySelector('select');
        if([...select.options].some(o=>o.value===h.position))select.value=h.position;
        const map=document.createElement('div');map.className='plan34 request36';args.append(map);
        for(const r of MANOR.rooms){
          const n=document.createElement('button');n.textContent=r.code;n.type='button';
          n.style.left=100*r.x+'%';n.style.top=100*r.y+'%';n.dataset.ask36=r.id;
          n.disabled=![...select.options].some(o=>o.value===r.id);
          n.onclick=()=>{select.value=r.id;select.onchange()};map.append(n);
        }
        select.onchange=()=>{for(const n of map.children)n.setAttribute('aria-pressed',String(n.dataset.ask36===select.value))};select.onchange();
      }
      submit.disabled=!choices||performance.now()<ready41;
      if(choices&&submit.disabled){
        const label=submit.textContent;
        submit.textContent='Подождите…';
        clearTimeout(submit.cool41);
        submit.cool41=setTimeout(()=>{submit.textContent=label;submit.disabled=!args.querySelector('select')},Math.max(1,ready41-performance.now()));
      }
      submit.onclick=()=>send({kind:kind.value,to:to.value,hero:h.id,[swap?'swap':item?'item':'room']:args.querySelector('select').value});
    }
    to.onchange=source.onchange=kind.onchange=fields;fields();
  };
  function drawPlan(){
    const s=getState(),p=me(),choices=options32(s,p,plan,MANOR,movePath);
    const path=route(),canShare=!team.hidden&&path.length>1&&path.length<=5;
    content.innerHTML='<p>Черновик · '+esc(p.characterName)+' · раунд '+s.round+'. Действия не выполняются. Реакции противника и случайные карты не учитываются.</p>'+
      '<strong>'+codes(path)+'</strong><ol>'+plan.map(v=>'<li>'+esc(v.name)+' · '+(v.extra?'доп.':'основное')+'</li>').join('')+'</ol>'+
      (choices.length?'<label>Следующий шаг<select id="step32">'+choices.map((v,i)=>option(i,v.name)).join('')+'</select></label><button id="add32">Добавить шаг</button>':'<p>Нет следующих шагов в этом прогнозе.</p>')+
      (plan.length?' <button id="undo32">Отменить шаг</button>':'')+
      (canShare?'<label>Обсудить с союзником<select id="ally32">'+seats(s)+'</select></label><button id="share32">Предложить маршрут</button>':'');
    if(choices.length)$('#add32').onclick=()=>{plan.push(choices[$('#step32').value]);drawPlan()};
    if(plan.length)$('#undo32').onclick=()=>{plan.pop();drawPlan()};
    if(canShare)$('#share32').onclick=()=>send({hero:p.id,kind:'route',route:path,to:$('#ally32').value});
  }
  planButton.onclick=()=>{open('Прогноз хода');drawPlan()};
  reel.onclick=()=>{
    const s=getState();if(s?.status!=='ended'||!s.report)return;
    const clips=scenes32(s.report);if(!clips.length)return;
    open('Лучшие моменты');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.matches('.economy,.still-manor')||$('#scene-speed').value==='off';
    let index=0,playing=!reduced;
    content.innerHTML='<div class="screen32"></div><p id="caption32" aria-live="polite"></p><button id="prev32">Назад</button> <button id="play32"></button> <button id="next32">Далее</button>';
    function show(){
      const e=clips[index],panel=content.querySelector('.screen32');
      const positions=new Map(s.report.actors.map(p=>[p.id,p.start]));
      for(const m of s.report.routes.slice(0,e.step||0))positions.set(m.id,m.route.at(-1));
      const move=e.move?s.report.routes[e.step-1]:null;
      const focus=roomById(e.combat?.room||move?.route.at(-1));
      panel.replaceChildren();
      const stage=document.createElement('div');panel.append(stage);
      const offsets={};
      for(const actor of s.report.actors){
        const id=positions.get(actor.id),r=roomById(id);if(!r)continue;
        const n=document.createElement('span');stage.append(n);
        n.textContent=actor.id==='killer'?'☠':actor.name.split(' ')[0];
        n.style.left=r.x*100+'%';n.style.top=(r.y*100+(offsets[id]||0))+'%';offsets[id]=(offsets[id]||0)+6;
        if(actor.id==='killer')n.className='red32';
        if(!reduced&&move?.id===actor.id)n.animate(move.route.map((v,i)=>({left:roomById(v).x*100+'%',top:i===move.route.length-1?n.style.top:(roomById(v).y*100-6)+'%'})),{duration:1200});
      }
      if(!reduced&&focus){
        stage.style.transformOrigin=focus.x*100+'% '+focus.y*100+'%';
        stage.animate([{scale:1},{scale:1.55,offset:.7},{scale:1.45}],{duration:2700,fill:'forwards'});
      }
      $('#caption32').textContent=(index+1)+' / '+clips.length+' · Раунд '+e.round+' · '+e.text+
        (move?' · '+codes(move.route):'')+(e.combat?' · '+e.combat.total+' / '+e.combat.strength:'');
      $('#prev32').disabled=index===0;$('#next32').disabled=index===clips.length-1;
      clearInterval(interval);
      if(index===clips.length-1)playing=false;
      $('#play32').textContent=playing?'Пауза':index===clips.length-1?'Сначала':'Продолжить';
      if(playing)interval=setInterval(()=>{index++;show()},3300);
    }
    $('#prev32').onclick=()=>{index--;show()};$('#next32').onclick=()=>{index++;show()};
    $('#play32').onclick=()=>{
      if(index===clips.length-1)index=0;
      playing=!playing;
      if(playing)show();
      else{clearInterval(interval);content.getAnimations({subtree:true}).forEach(a=>a.pause());$('#play32').textContent='Продолжить'}
    };
    show();
  };
  function clear(){
    clearInterval(interval);plan=[];closeOffer();modal.close();controls.hidden=true;reel.hidden=true;
    $('#game').classList.remove('paused32');
  }
  function update(old,s){
    if(old?.frame26!==s.frame26||old?.matchId!==s.matchId||s.status!=='playing'){
      closeOffer();plan=[];
      if(modal.open)modal.close();
    }
    controls.hidden=s.status!=='playing'||!!s.editor;
    reel.hidden=s.status!=='ended'||!s.report?.events?.length;
    $('#game').classList.toggle('paused32',!!s.pauseVote?.active);
    if(controls.hidden)return;
    const v=s.pauseVote;
    vote.hidden=!v?.allowed||s.paused&&!v.active;
    if(v)vote.textContent=v.active?'Продолжить':(v.mine?'Отменить голос':'Пауза')+(v.count?' · '+v.count+'/'+v.total:'');
    if(v?.active&&v.allowed){
      vote.hidden=true;
      const resume=vote.cloneNode(true);resume.removeAttribute('id');resume.hidden=false;resume.id='resume32';resume.onclick=vote.onclick;
      $('#pause-notice').append(' ',resume);
    }
    team.hidden=s.paused||s.crossroads||isMonster()||!others(s).length;
    planButton.hidden=s.paused||s.pendingAttack||s.pendingSearch||s.awaitingAmulet||s.maniacBarricades||
      (isMonster()?s.phase!=='monster'||s.pendingHandDiscard:s.phase!=='survivors'||!me()?.hp||me().freeDone||!!s.actingHeroId&&s.actingHeroId!==s.youId);
  }
  clear();return {update,clear};
};
