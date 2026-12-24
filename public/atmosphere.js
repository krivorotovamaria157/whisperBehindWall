'use strict';
function traceRooms(old,s){
  if(!old || old.matchId!==s.matchId || old.status!=='playing'||s.status!=='playing' ||
    !old.killerPosition || !s.killerPosition || s.movement?.piece!=='killer') return [];
  const path=s.movement.route;
  return path[0]===old.killerPosition && path.at(-1)===s.killerPosition ? path.slice(0,-1) : [];
}
function reportLayer(report,mode){
  const values={},add=id=>{if(id)values[id]=(values[id]||0)+1};
  if(mode==='combat'){
    for(const e of report.events)add(e.combat?.room);
  }else for(const move of report.routes){
    if(mode==='team'&&move.id==='killer'||mode==='killer'&&move.id!=='killer')continue;
    move.route.slice(1).forEach(add);
  }
  return values;
}
if(typeof module==='object')module.exports={traceRooms,reportLayer};
if(typeof window!=='undefined')window.installAtmosphere=({getState,isMonster,roomById,socket,emit,toast,me})=>{
  const $=q=>document.querySelector(q), board=$('#manor-map');
  const motion=()=>$('#cinema18').checked&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.body.matches('.economy,.still-manor')&&$('#scene-speed').value!=='off';
  const create=(parent,tag,cls)=>{const n=document.createElement(tag);n.className=cls;parent.append(n);return n};
  const layer=create(board,'div','air31');
  layer.setAttribute('aria-hidden','true');
  function place(id,kind){
    const r=roomById(id);if(!r)return;
    const n=create(layer,'span',kind);
    n.style.left=r.x*100+'%';n.style.top=r.y*100+'%';return n;
  }
  const alert=create(document.body,'aside','restore31');
  alert.hidden=true;alert.setAttribute('role','status');
  const status=create(alert,'span','');
  const retry=create(alert,'button','');retry.textContent='Подключиться сейчас';
  let retryTimer;
  function offline(text){
    if((!getState()&&!sessionStorage.getItem('whisper-session'))||getState()?.status==='ended')return;
    status.textContent=text;alert.hidden=false;retry.disabled=socket.connected;
  }
  window.addEventListener('offline',()=>offline('Нет сети. Ожидаем подключения…'));
  window.addEventListener('online',()=>{
    if(alert.hidden)return;
    if(socket.connected)recovered();else socket.connect();
  });
  socket.on('disconnect',()=>offline('Нет связи. Восстанавливаем партию…'));
  socket.io.on('reconnect_attempt',n=>offline('Возвращаемся в комнату · попытка '+n));
  socket.on('connect_error',()=>offline('Сервер пока недоступен. Повторим автоматически.'));
  socket.on('connect',()=>{if(!alert.hidden)offline('Связь есть. Получаем состояние партии…')});
  retry.onclick=()=>{retry.disabled=true;if(socket.connected)location.reload();else socket.connect()};
  function recovered(){
    if(alert.hidden||!socket.connected||!navigator.onLine)return;
    status.textContent='Партия восстановлена';retry.disabled=true;
    clearTimeout(retryTimer);retryTimer=setTimeout(()=>{if(socket.connected&&navigator.onLine)alert.hidden=true},1600);
  }
  const controls=create($('#signals').parentNode,'div','signals31');
  $('#signals').before(controls);
  const follow=create(controls,'button','follow31');
  let auto=localStorage.getItem('camera31')==='1';
  function label(){
    follow.textContent=auto?'Слежение включено':'Следить за союзником';
    follow.setAttribute('aria-pressed',String(auto));
  }
  label();
  function track(s){
    if(!auto||controls.hidden||s.status!=='playing'||isMonster()||s.crossroads||s.paused||document.querySelector('dialog[open]'))return;
    const id=s.pendingAttack?.currentTargetId||s.movement?.piece||s.actingHeroId||s.equipmentTargetId;
    const h=s.players.find(p=>p.id===id&&p.role==='survivor'&&!s.controlledIds.includes(id));
    if(!h?.position)return;
    const r=roomById(h.position),view=$('#map-viewport');
    view.scrollTo({left:board.offsetWidth*r.x-view.clientWidth/2,top:board.offsetHeight*r.y-view.clientHeight/2,behavior:motion()?'smooth':'instant'});
    follow.textContent='Следим · '+h.characterName.split(' ')[0]+' · '+r.code;
    const token=board.querySelector('.map-room [data-piece="'+CSS.escape(id)+'"]');
    if(token&&motion())token.animate([{outline:'2px solid #ffda87',outlineOffset:'2px'},{outline:'2px solid transparent',outlineOffset:'11px'}],{duration:900});
  }
  follow.onclick=()=>{auto=!auto;localStorage.setItem('camera31',Number(auto));label();track(getState())};
  for(const [key,text] of Object.entries({thanks:'♡ Спасибо',yes:'✓ Согласен',wait:'Ⅱ Подожди',search:'⌕ Где искать?'})){
    const b=create(controls,'button','');b.textContent=text;b.dataset.quick=key;
    b.onclick=async()=>{
      if(key==='search'){ $('#signal').click();$('#ping-place')?.focus();return; }
      if(!me()?.position)return toast('Выберите героя');
      const r=await emit('map-ping',{intent:key,room:me().position});if(!r?.ok)toast(r?.error||'Нет связи');
    };
  }
  const finale=create(document.body,'aside','finale31');
  finale.hidden=true;finale.setAttribute('role','status');
  const sigil=create(finale,'div','sigil31'),caption=create(finale,'strong',''),skip=create(finale,'button','');
  skip.textContent='Пропустить';
  let finishTimer;
  function close(){clearTimeout(finishTimer);finale.hidden=true}
  skip.onclick=close;
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  function finish(s,dead){
    if(!motion())return;
    const kind=s.killerCharacter;
    sigil.className='sigil31 '+kind;
    sigil.replaceChildren();
    for(let i=0;i<3;i++)create(sigil,'i','');
    caption.textContent=s.killerName+' · '+dead.map(p=>p.characterName).join(', ')+' — смертельное ранение';
    finale.hidden=false;
    clearTimeout(finishTimer);finishTimer=setTimeout(close,1450);
  }
  function clear(){
    board.classList.remove('motion31');layer.replaceChildren();controls.hidden=true;close();alert.hidden=true;clearTimeout(retryTimer);
  }
  function update(old,s){
    recovered();
    const playing=s.status==='playing';
    controls.hidden=!playing||s.spectator||s.paused||s.crossroads||isMonster()||!!s.editor||
      !s.players.some(p=>p.role==='survivor'&&!s.controlledIds.includes(p.id)&&p.hp&&!p.escaped);
    label();
    const same=old?.matchId===s.matchId&&old?.status==='playing'&&old.controllerId===s.controllerId;
    if(!same||!playing)layer.replaceChildren();
    if(same){
      const lost=s.players.filter(p=>p.role==='survivor'&&old.players.some(v=>v.id===p.id&&v.hp>p.hp));
      const dead=lost.filter(p=>p.hp===0);
      if(dead.length)finish(s,dead);
      if(motion())for(const h of lost){
        if(!h.position)continue;
        const mark=place(h.position,'hurt31');
        setTimeout(()=>mark.remove(),1050);
      }
    }
    board.classList.toggle('motion31',playing&&motion());
    if(!playing)return;
    track(s);
    layer.querySelectorAll('.lamp31').forEach(n=>n.remove());
    if(!motion()){layer.replaceChildren();return}
    const hunter=s.killerPosition;
    if(hunter)place(hunter,'lamp31 blackout31');
    for(const p of s.players){
      if(p.role!=='survivor'||!p.hp||p.escaped||!p.position||p.position===hunter)continue;
      if(p.inventory?.some(c=>c.kind==='lantern'))place(p.position,'lamp31 beam31');
      else if(s.youId===p.id)place(p.position,'lamp31 hearth31');
    }
    if(!same)return;
    if(!hunter)layer.querySelectorAll('.trace31').forEach(n=>n.remove());
    traceRooms(old,s).forEach((id,i)=>{
      const n=place(id,'trace31 '+s.killerCharacter);
      n.style.animationDelay=i*155+'ms';setTimeout(()=>n.remove(),3400+i*155);
    });
    if(!isMonster()&&s.pendingSearch&&s.pendingSearch.uid!==old.pendingSearch?.uid){
      const pos=me()?.position;
      if(pos){
        const box=place(pos,'chest31');create(box,'i','');create(box,'b','');setTimeout(()=>box.remove(),950);
      }
      const card=$('#actions .item-card');
      card?.animate([{transform:'perspective(650px) rotateY(90deg)',opacity:0},{transform:'perspective(650px) rotateY(-7deg)',opacity:1,offset:.77},{transform:'none'}],{duration:510,delay:260,fill:'backwards'});
    }
  }
  const refresh=()=>{
    const s=getState();
    if(s?.status!=='playing')return;
    if(!motion())close();
    update(null,s);
  };
  for(const id of ['#cinema18','#scene-speed','#pref-economy'])$(id)?.addEventListener('change',refresh);
  clear();return {update,clear,timeout(){offline('Нет ответа. Нажмите, чтобы восстановить партию.');retry.disabled=false}};
};
