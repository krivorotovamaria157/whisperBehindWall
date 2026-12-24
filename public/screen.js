'use strict';
function goals33(s,hero,hunter){
  const key=s.keysRequired||5;
  const keys=hunter&&s.crossroads?null:s.keysFound;
  const ready=!hunter&&keys>=key&&s.players.some(p=>p.role==='survivor'&&p.hp&&!p.escaped&&
    (!s.crossroads||p.id===hero?.id)&&p.inventory?.some(c=>c.kind==='map'));
  return {keys,key,ready,gears:s.radio.progress,countdown:s.radio.complete?s.radio.countdown:null};
}
function effects33(old,s,hunter){
  if(old?.status!=='playing'||s.status!=='playing'||old.matchId!==s.matchId||old.controllerId!==s.controllerId)return [];
  const result=[];
  if(!hunter&&!old.killerPosition&&s.killerPosition)result.push({kind:'reveal',id:'killer'});
  if(hunter)return result;
  const previous=old.players.filter(p=>p.role==='survivor');
  for(const p of s.players.filter(p=>p.role==='survivor'&&p.position)){
    const was=previous.find(v=>v.id===p.id);if(!was)continue;
    if(p.hp>was.hp)result.push({kind:'heal',id:p.id});
    for(const c of p.inventory||[]){
      if(was.inventory?.some(i=>i.uid===c.uid))continue;
      const from=previous.find(v=>v.inventory?.some(i=>i.uid===c.uid));
      result.push({kind:from?'give':'pickup',id:p.id,from:from?.id,label:c.name});
    }
  }
  const shot=s.log.some(e=>e.sound==='combat'&&!old.log.some(v=>v.id===e.id))&&s.lastCombat?.used?.some(x=>/револьвер/i.test(x));
  if(shot){
    const id=old.pendingAttack?.currentTargetId||s.players.find(p=>p.characterName===s.lastCombat.target)?.id;
    if(id)result.push({kind:'shot',id});
  }
  return result;
}
function tune33(q,ms){
  if(ms>400||ms<16)return q;
  q.slow=ms>55?q.slow+1:Math.max(0,q.slow-1);
  q.fast=ms<=42?q.fast+1:Math.max(0,q.fast-4);
  if(q.slow>=16&&q.level<2){q.level++;q.fast=q.slow=0}
  if(q.fast>=160&&q.level>0){q.level--;q.fast=q.slow=0}
  return q;
}
if(typeof module==='object')module.exports={goals33,effects33,tune33};
if(typeof window!=='undefined')window.installScreen33=({getState,me,isMonster,esc,roomById,character,toast})=>{
  const $=q=>document.querySelector(q),game=$('#game'),board=$('#manor-map'),body=document.body;
  const add=(parent,tag,id)=>{const n=document.createElement(tag);n.id=id;parent.append(n);return n};
  const toggle=add($('#tools29'),'button','open33');$('#mode29').before(toggle);
  toggle.textContent='⛶ Весь экран';toggle.title='Поместить партию на один экран · F';
  const top=add(game,'header','top33'),seats=add(game,'aside','seats33');
  const footer=add(game,'div','foot33'),meter=add(top,'div','goal33');
  const title=add(top,'strong','phase33');
  const tools=add(top,'div','tool33');
  const bag=$('.action-panel');
  const tab=add(bag,'div','tab33');bag.prepend(tab);
  tab.innerHTML='<button data-side="hand">Карты</button><button data-side="log">События</button><button id="fold33" title="Свернуть правую панель">»</button>';
  const brief=add(document.body,'aside','away33');brief.hidden=true;
  const motion=()=>!matchMedia('(prefers-reduced-motion:reduce)').matches&&!body.matches('.economy,.still-manor')&&$('#scene-speed').value!=='off'&&$('#cinema18').checked;
  const desktop=matchMedia('(min-width:1050px) and (min-height:640px)');
  let enabled=localStorage.getItem('screen33')!=='0',missed=[],lastKey='',previousFocus;
  function side(key){
    game.classList.toggle('log33',key==='log');
    game.classList.remove('fold33');
    for(const n of tab.querySelectorAll('[data-side]'))n.setAttribute('aria-pressed',String(n.dataset.side===key));
  }
  tab.onclick=e=>{if(e.target.dataset.side)side(e.target.dataset.side);else if(e.target.id==='fold33')game.classList.add('fold33')};
  function button(id,text,fn){
    const n=add(tools,'button',id);n.textContent=text;n.onclick=fn;return n;
  }
  button('roster33','Герои',()=>game.classList.toggle('solo33'));
  button('cards33','Рука',()=>side('hand'));
  button('plan33','Прогноз',()=>$('#plan32').click());
  button('talk33','Команда',()=>$('#team32').click());
  button('pause33','Пауза',()=>$('#vote32').click());
  button('rules33','?',()=>$('#game-rules').click()).title='Как играть';
  button('exit33','☰ Все панели',()=>choose(false)).title='Вернуть обычную компоновку · F';
  const tips=add(footer,'span','tips33');
  const cancel=add(footer,'button','cancel33');cancel.textContent='Отменить выбор';
  cancel.onclick=()=>$('#actions [data-action="cancel-pending"]')?.click();
  const compact=()=>game.classList.contains('screen33');
  function activate(){
    const s=getState(),playing=s?.status==='playing'&&!s.editor&&!s.spectator;
    toggle.hidden=!desktop.matches||!playing;
    const on=!!(playing&&enabled&&(!s.lab||localStorage.getItem('screen33')==='1')&&desktop.matches&&!game.matches('.wide23,.map-only,.table29'));
    if(on===compact())return;
    if(on){board.dispatchEvent(new Event('browse23'));previousFocus=window.scrollY;side('hand')}
    body.classList.toggle('fixed33',on);game.classList.toggle('screen33',on);
    if(!on){game.classList.remove('fold33','solo33','log33');if(s?.status==='playing')window.scrollTo({top:previousFocus||0,behavior:'instant'})}
    if(on){draw(s);requestAnimationFrame(()=>$('#map-center').click())}
  }
  function choose(on){
    if(on&&game.matches('.table29'))$('#mode29').click();
    if(on&&game.matches('.wide23,.map-only'))return toast('Сначала выйдите из режима погружения или карты.');
    enabled=on;localStorage.setItem('screen33',Number(on));activate();
  }
  toggle.onclick=()=>choose(true);
  desktop.addEventListener('change',activate);
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||!desktop.matches||toggle.hidden||
      e.target.closest('input,textarea,select,[contenteditable]')||$('dialog[open]'))return;
    if(e.code==='KeyF'){e.preventDefault();choose(!compact())}
  });
  function actions(){
    if(!compact())return;
    const cards=[...document.querySelectorAll('#actions>.action-btn[data-action]')];
    const simple=cards.length>0&&cards.length<=8&&[...$('#actions').children].every(n=>n.matches('.action-btn[data-action],.group-label,.special-note'));
    game.classList.toggle('fan33',simple);
    const active=cards.filter(c=>!c.disabled).length;
    const start=Math.floor((cards.length-active)/2);
    let mid=start,edge=0;
    if(simple)cards.forEach(card=>{
      if(edge===start)edge+=active;
      const slot=card.disabled?edge++:mid++;
      card.style.setProperty('--slot35',slot);
      card.classList.toggle('last35',!card.disabled&&(active===1||card.dataset.action==='finish-free'));
      const x=slot-(cards.length-1)/2;
      card.style.setProperty('--tilt33',x*1.35+'deg');card.style.setProperty('--lift33',Math.abs(x)*3+'px');
    });
    tips.textContent=$('#action-status').textContent;
    cancel.hidden=!$('#actions [data-action="cancel-pending"]');
    if($('#inventory [data-drop]')||$('#choice-panels').textContent.trim()||$('#actions [data-action="keep-search"]'))side('hand');
    $('#plan33').hidden=$('#plan32').hidden;
    $('#talk33').hidden=$('#team32').hidden;
    $('#pause33').hidden=$('#vote32').hidden;
    $('#pause33').textContent=$('#vote32').textContent;
  }
  new MutationObserver(actions).observe($('#actions'),{childList:true});
  function draw(s){
    if(!compact())return;
    const hunter=isMonster(),p=me(),g=goals33(s,p,hunter);
    const marks=(n,max,cls)=>Array.from({length:max},(_,i)=>'<i class="'+cls+(i<n?' lit':'')+'"></i>').join('');
    const html='<span>Р'+s.round+'</span><span title="Ключи">Ключи '+(g.keys??'?')+'/'+g.key+marks(g.keys,g.key,'lock33')+'</span>'+
      '<span title="Передатчик" '+(hunter?'':'role="button" tabindex="0" data-open40')+'>⚙ '+(g.gears??'?')+'/5'+marks(g.gears,5,'gear33')+'</span><span title="Сила убийцы">⚔ '+s.killerStrength+'</span>';
    if(html!==lastKey){meter.innerHTML=html;lastKey=html}
    title.textContent=$('#phase-title').textContent;
    seats.innerHTML='<h3>Особняк</h3>'+s.players.slice().sort((a,b)=>Number(a.role==='monster')-Number(b.role==='monster')).map(h=>{
      const killer=h.role==='monster',own=h.controllerId===s.controllerId||h.id===s.youId;
      const label=killer?s.phase==='monster'?'На охоте':'Ожидание':h.escaped?'Сбежал':!h.hp?'Погиб':hunter?'':h.freeDone?'Завершил ход':h.acted?'Доп. действие':'Основное действие';
      return '<button data-seat33="'+esc(h.id)+'" aria-pressed="'+(s.youId===h.id)+'" class="'+(killer?'hunter33':'')+'">'+
        window.photo40(h.character)+'<b>'+esc(h.characterName.split(' ')[0])+'</b>'+
        '<small>'+esc(h.position?roomById(h.position).code:'Скрыт')+(own?' · Вы':'')+'</small>'+
        (killer?'':'<em>'+'♥'.repeat(h.hp)+'♡'.repeat(2-h.hp)+' <small>Страх '+h.fear+'</small></em>')+
        '<small>'+label+'</small>'+(!killer&&h.inventory?.length?'<small>'+esc(h.inventory.map(c=>c.name).join(' · '))+'</small>':'')+'</button>';
    }).join('');
    actions();
  }
  seats.onclick=e=>{
    const id=e.target.closest('button')?.dataset.seat33;if(!id)return;
    const source=$('#identity-card [data-hero="'+CSS.escape(id)+'"]:enabled');
    if(id===me()?.id)$('#act-here').click();
    else if(source)source.click();
    else{
      const h=getState().players.find(x=>x.id===id);
      if(h)toast(h.characterName+' · '+(h.position?roomById(h.position).name:'Местоположение скрыто'));
    }
  };
  function recap(){
    if(document.hidden||!missed.length||getState()?.status!=='playing')return;
    const list=missed.splice(0);brief.hidden=false;
    brief.innerHTML='<button aria-label="Закрыть сводку">×</button><strong>Пока вас не было</strong><ol>'+
      list.slice(-6).map(e=>'<li>'+esc(e)+'</li>').join('')+'</ol>';
    brief.querySelector('button').onclick=()=>brief.hidden=true;
  }
  document.addEventListener('visibilitychange',recap);
  function at(id,kind,text){
    const target=board.querySelector('.map-room [data-piece="'+CSS.escape(id)+'"]');
    if(!target)return;
    const area=board.getBoundingClientRect(),box=target.getBoundingClientRect();
    const n=document.createElement('span');n.className='fx33 '+kind;n.setAttribute('aria-hidden','true');
    n.textContent=text;board.append(n);
    n.style.left=box.left+box.width/2-area.left+'px';n.style.top=box.top-area.top+'px';
    setTimeout(()=>n.remove(),1500);return n;
  }
  function animate(old,s){
    if(!motion()||document.hidden||s.paused)return;
    for(const e of effects33(old,s,isMonster())){
      if(e.kind==='reveal'){
        const n=at(e.id,'entry33 '+s.killerCharacter,s.killerName);
        if(n)n.dataset.kind=s.killerCharacter;
        continue;
      }
      const n=at(e.id,e.kind,e.label||({shot:'✷',heal:'✚'})[e.kind]);
      if(!n||!e.from)continue;
      const source=board.querySelector('.map-room [data-piece="'+CSS.escape(e.from)+'"]');
      if(!source)continue;
      const a=source.getBoundingClientRect(),b=n.getBoundingClientRect();
      n.animate([{translate:(a.x+a.width/2-b.x-b.width/2)+'px '+(a.y-b.y)+'px',rotate:'-14deg'},
        {translate:'0 -46px',rotate:'6deg',offset:.65},{translate:'0 0',rotate:'0deg'}],{duration:940});
    }
  }
  const progress=add($('#map-frame'),'div','progress33');progress.hidden=true;
  let timer;
  function clear(){
    missed=[];brief.hidden=progress.hidden=true;clearTimeout(timer);
    game.classList.remove('screen33','fan33','fold33','solo33','log33');body.classList.remove('fixed33');
    delete game.dataset.fear33;delete board.dataset.exit33;board.querySelectorAll('.fx33').forEach(n=>n.remove());
  }
  function update(old,s){
    if(s.status!=='playing'){toggle.hidden=true;clear();return}
    const same=old?.matchId===s.matchId&&old?.status==='playing'&&old.controllerId===s.controllerId;
    if(!same)clear();
    const p=me(),g=goals33(s,p,isMonster());
    game.dataset.fear33=motion()&&!isMonster()?Math.min(3,p?.fear||0):0;
    board.dataset.exit33=g.ready?'ready':'';
    activate();draw(s);
    if(!same)return;
    if(document.hidden){
      for(const e of s.log.filter(e=>!old.log.some(o=>o.id===e.id)).reverse())missed.push('Р'+e.round+' · '+e.text);
      if(s.movement?.route)missed.push('Р'+s.round+' · '+s.movement.route.map(id=>roomById(id).code).join(' → '));
      missed=missed.slice(-12);
    }
    const a=goals33(old,old.players.find(h=>h.id===old.youId),isMonster());
    const change=g.gears!==a.gears&&g.gears!=null?'⚙ Передатчик · '+g.gears+'/5':g.keys!==a.keys&&g.keys!=null?'⚿ Ключи · '+g.keys+'/'+g.key:g.countdown!==a.countdown&&g.countdown!=null?'Спасение через '+g.countdown+' р.':'';
    if(change||g.ready&&!a.ready){
      progress.textContent=g.ready&&!a.ready?(s.crossroads?'З5 · Ключи и план собраны. Доберитесь до Сада.':'З5 · Ключи и план собраны. Соберите всех живых героев в Саду.'):change;
      progress.hidden=false;clearTimeout(timer);timer=setTimeout(()=>progress.hidden=true,3200);
    }
    if(!s.killerPosition)board.querySelectorAll('.entry33').forEach(n=>n.remove());
    animate(old,s);
  }
  return {update,clear};
};
