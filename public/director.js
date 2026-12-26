'use strict';
// A scale-independent floor plan in the same coordinate system as movement.
function manorPrint() {
  const box=(x,y,w,h,fill,stroke='#171914',r=.7)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width=".58"/>`;
  const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const group=(x,y,a,s)=>`<g transform="translate(${x} ${y}) rotate(${a})">${s}</g>`;
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const defs=`<defs>
    <pattern id="parquet" width="18" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
      <path fill="#70513c" d="M0 0H18V9H0Z"/><path fill="#8a6547" d="M0 0H10V3H0ZM8 6H18V9H8Z"/>
      <path d="M0 0H18M0 3H18M0 6H18M10 0V3M3 3V6M8 6V9" stroke="#382a20" stroke-width=".38"/>
      <path d="M1 1L8 1.3M4 5L14 4M10 7H16" stroke="#e1ae74" opacity=".34" stroke-width=".3"/>
    </pattern>
    <pattern id="slate" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="9" height="9" fill="#435252"/><path d="M0 0H4.5V4.5H0ZM4.5 4.5H9V9H4.5Z" fill="#837b66"/>
      <path d="M0 0H9V9M0 4.5H9M4.5 0V9" fill="none" stroke="#212926" stroke-width=".5"/>
    </pattern>
    <pattern id="moss" width="23" height="15" patternUnits="userSpaceOnUse">
      <rect width="23" height="15" fill="#243f30"/>${many(48,i=>dot(i*13.21%23,i*8.01%15,i%3*.42+.19,['#536542','#354631','#172f26','#384f32'][i%4]))}
    </pattern>
    <radialGradient id="warm"><stop stop-color="#ffe9a8" stop-opacity=".85"/><stop offset="1" stop-color="#e78c32" stop-opacity="0"/></radialGradient>
    <radialGradient id="tree"><stop stop-color="#829163"/><stop offset=".55" stop-color="#455939"/><stop offset="1" stop-color="#0e241e"/></radialGradient>
    <linearGradient id="oak" x2="0" y2="1"><stop stop-color="#ae8351"/><stop offset="1" stop-color="#503620"/></linearGradient>
  </defs>`;
  const rug=(x,y,w,h,c='#682c2a')=>box(x,y,w,h,c,'#cc9f62')+box(x+2,y+2,w-4,h-4,'none','#cb9958')+
    many(2,i=>many(Math.floor(w/5)-1,j=>group(x+5+j*5,y+1+i*(h-2),45,box(-.6,-.6,1.2,1.2,'#e1ba7c','none'))))+
    group(x+w/2,y+h/2,45,box(-7,-7,14,14,'none','#c99a61')+box(-5,-5,10,10,'none','#c99a61')+dot(0,0,2,'#ca965a'));
  const shelf=(x,y,a=0)=>group(x,y,a,box(0,0,28,6,'url(#oak)')+many(15,i=>box(1+i*1.73,1,1.55,3+i%2,['#253e39','#b07143','#6b342f','#ae9051'][i%4],'#201e18',0)));
  const lamp=(x,y)=>dot(x,y,19,'url(#warm)')+dot(x,y,2,'#281909')+dot(x,y,1.5,'#ffecb4');
  const plant=(x,y,r=8)=>group(x,y,0,dot(1,2,r,'#0e2018')+dot(0,0,r,'url(#tree)')+many(7,i=>dot(Math.sin(i*2.7)*r*.61,Math.cos(i*2.7)*r*.61,r*.42,'url(#tree)')));
  const desk=(x,y,a=0)=>group(x,y,a,box(0,1,25,11,'#181918')+box(0,0,25,10,'url(#oak)')+group(6,2,9,box(0,0,6,5,'#d7c096'))+dot(20,4,2,'#372622')+lamp(21,3));
  const chest=(x,y,a=0)=>group(x,y,a,box(0,0,12,10,'url(#oak)')+'<path d="M1 1L11 9M1 9L11 1" stroke="#39291b" stroke-width="1"/>');
  const decor={
    s1:rug(14,32,55,43,'#294554')+desk(7,18)+shelf(52,17)+box(5,42,7,26,'#5e2926')+plant(78,56)+lamp(58,85),
    s2:rug(112,24,52,68,'#304750')+many(4,i=>box(115,32+i*14,9,8,'#633329')+box(152,32+i*14,9,8,'#633329'))+box(124,27,28,61,'url(#oak)','#d5a570',6)+many(4,i=>dot(129,36+i*14,3,'#d8c597')+dot(147,36+i*14,3,'#d8c597'))+lamp(138,40)+lamp(138,73)+plant(200,100),
    s3:box(190,17,96,10,'#b69c72')+many(4,i=>dot(197+i*6,22,2.4,'#272e2c'))+box(251,18,14,8,'#3a5251')+shelf(193,56)+desk(260,51),
    s4:many(3,i=>shelf(297+i*14,21,90))+chest(353,41,12)+chest(350,55,-4)+lamp(302,59),
    s5:many(8,i=>box(216,71+i*16,6,11,'#94aaa0'))+rug(237,91,49,85,'#2b4240')+many(4,i=>plant(302,102+i*22,6))+desk(250,186)+plant(230,81)+lamp(283,81),
    k1:rug(17,99,38,84)+many(9,i=>box(3,110+i*6,12,5.9,'#806446'))+plant(62,107)+desk(92,126,90)+lamp(60,179),
    k2:rug(10,205,43,50)+many(3,i=>box(3,199+i*17,4,13,'#c29d60')+lamp(7,206+i*17))+plant(86,222)+shelf(61,254),
    k3:rug(115,115,85,36)+group(118,147,44,rug(0,0,25,55))+lamp(132,113)+lamp(185,113)+plant(108,134,6),
    k4:rug(155,168,45,42)+desk(157,166)+shelf(150,213)+plant(196,207,6),
    k5:many(2,i=>shelf(108+i*31,255)+shelf(149+i*31,225))+shelf(112,226,90)+desk(180,249),
    z1:many(16,i=>box(55+i*6,278+Math.sin(i)*2,5,10,'#7c775d'))+plant(83,300)+plant(146,273),
    z2:many(10,i=>group(169+i%5*19,269+Math.floor(i/5)*21,i%3*5-5,box(0,0,8,13,'#49564b')+box(-1,0,10,4,'#899083')))+plant(230,278),
    z3:box(306,215,70,69,'url(#parquet)')+many(4,i=>chest(311+i*15,221,i*2))+shelf(367,244,90)+chest(316,263,15)+lamp(309,245),
    z4:many(3,i=>box(219+i*23,209,15,39,'#3c3221')+many(3,j=>plant(226+i*23,215+j*13,5.8)))+lamp(267,255),
    z5:many(8,i=>plant(375,70+i*18,9))+many(7,i=>plant(323,104+i*12,6))+dot(350,149,18,'#8e8767')+dot(350,149,15,'#2c5354')+dot(350,149,9,'#446f66')+dot(350,149,5,'#978e73')+lamp(354,200)
  };
  return '<svg class="floorprint" viewBox="0 0 413 320" preserveAspectRatio="none" aria-hidden="true">'+defs+box(0,0,413,320,'url(#moss)')+
    many(34,i=>plant(i*39%413,i%2?313:4,9+i%4))+
    Object.entries(MANOR.outlines).map(([id,path])=>{
      const color={s:'#89b5c5',k:'#da9877',z:'#a7c388'}[id[0]];
      const floor=id[0]==='z'?'moss':['s3','k1','s5'].includes(id)?'slate':'parquet';
      return `<clipPath id="cut-${id}"><polygon points="${path.join(' ')}"/></clipPath><g clip-path="url(#cut-${id})">${box(0,0,413,320,'url(#'+floor+')')}${decor[id]}<polygon points="${path.join(' ')}" fill="none" stroke="#100f0cbc" stroke-width="6"/><polygon points="${path.join(' ')}" fill="none" stroke="${color}" stroke-width="1.25"/></g>`;
    }).join('')+Object.values(MANOR.doorMarks).map(([x,y,a])=>group(x,y,a,box(-6,-3,12,6,'#a0835d'))).join('')+'</svg>';
}

window.installDirector=function({getState,me,isMonster,esc,roomById,sound,character}){
  const $=q=>document.querySelector(q), board=$('#manor-map');
  board.querySelector('.board-image').insertAdjacentHTML('afterend',manorPrint());
  const still=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion:reduce)').matches;
  const speeds={normal:1,film:1.45,fast:.63,off:0};
  const rate=()=>speeds[$('#scene-speed').value]??1;
  let camera;
  let lastTension=0;
  $('#pref-score').addEventListener('change',()=>sound.setTension($('#pref-score').checked?lastTension:0));
  const halt=()=>{camera?.cancel();};
  for(const id of ['#skip-scene','#map-zoom','#map-center'])$(id).addEventListener('click',halt);
  for(const id of ['#pref-follow','#pref-camera','#pref-economy','#scene-speed'])$(id).addEventListener('change',halt);
  board.addEventListener('pointerdown',halt);
  board.addEventListener('browse23',halt);
  function focus(ids,close=false){
    if(window.browsing23?.()||!document.body.matches('.follow.camera')||still()||!ids.length||document.hidden)return;
    const frame=$('#map-viewport');
    if(frame.scrollWidth>frame.clientWidth+3)return;
    const z=close?1.32:1.14;
    const frames=ids.map(id=>{
      const r=roomById(id);
      return {transform:'translate('+((.5-r.x)*(z-1)*100)+'%,'+((.5-r.y)*(z-1)*100)+'%) scale('+z+')'};
    });
    halt();camera=board.animate([{transform:'none'},...frames,frames.at(-1),{transform:'none'}],
      {duration:(650+ids.length*425)*rate(),easing:'ease-in-out'});
  }
  function aura(id,kind){
    if(!id||still())return;
    const r=roomById(id),layer=document.createElement('span');
    layer.className='omen '+kind;
    layer.style.left=r.x*100+'%';layer.style.top=r.y*100+'%';
    layer.setAttribute('aria-hidden','true');
    for(let i=0;i<12;i++){
      const part=document.createElement('i');
      part.style.setProperty('--angle',i*137+'deg');
      part.style.animationDelay=(i%5)*55+'ms';layer.append(part);
    }
    board.append(layer);setTimeout(()=>layer.remove(),1450);
  }
  // The actual defense buttons remain native and use the normal server validation.
  function encounter(s){
    const target=s.players.find(h=>h.id===s.pendingAttack?.currentTargetId);
    if(!target||!$('#actions .supply-intro')||s.awaitingAmulet||s.maniacBarricades)return;
    const hero=s.players.find(p=>p.role==='monster');
    const portrait=p=>'<img alt="" src="/assets/official/'+character(p).portrait+'.webp">';
    const odds=$('#actions .defense-summary');
    const panel=document.createElement('div');panel.className='standoff';
    panel.innerHTML=portrait(hero)+'<div><small>'+esc(s.killerName)+' · сила '+s.killerStrength+'</small><strong>'+esc(target.characterName)+'</strong><span>Здоровье '+target.hp+'/2 · страх '+target.fear+'/2</span></div>'+portrait(target);
    $('#actions').prepend(panel);
    if(!odds)return;
    const preview=document.createElement('div');preview.className='guard-test';
    preview.innerHTML='<label>Пример броска <output></output><input aria-label="Пример суммы кубиков" type="range" min="0" max="'+2*s.defenseStats.diceCount+'" value="'+s.defenseStats.diceCount+'"></label><p></p><small>Пробный расчёт. Нажатие на карту подтверждает защиту и запускает настоящий бросок.</small>';
    odds.after(preview);
    let selected;
    const slider=preview.querySelector('input');
    const test=()=>{
      const {skill,shelter,trapBonus}=s.defenseStats;
      const bonus=skill+shelter+trapBonus+(selected?.defense||0),sum=+slider.value+bonus;
      preview.querySelector('output').textContent=slider.value;
      preview.querySelector('p').textContent=(selected?.name||'Без предмета')+' · '+slider.value+' + '+bonus+' = '+sum+(sum>=s.killerStrength?' · защита успешна':' · ранение');
      preview.classList.toggle('safe',sum>=s.killerStrength);
    };
    slider.oninput=test;test();
    const opts=document.createElement('select');opts.setAttribute('aria-label','Сравнить предметы без розыгрыша');
    opts.add(new Option('Без предмета',''));
    for(const b of document.querySelectorAll('#actions [data-action^="defense:"],#actions [data-action="resolve-attack"]')){
      const c=target.inventory.find(c=>c.uid===b.dataset.action.slice(8));
      b.classList.add('guard-card');
      if(c){b.insertAdjacentHTML('afterbegin',window.engrave(c.kind));opts.add(new Option(c.name,c.uid));}
      const choose=()=>{selected=c;opts.value=c?.uid||'';test();};
      b.addEventListener('pointerenter',choose);b.addEventListener('focus',choose);
    }
    opts.onchange=()=>{selected=target.inventory.find(c=>c.uid===opts.value);test();};
    preview.prepend(opts);
  }
  function played(type,data){
    const s=getState(),actor=me();
    if(still()||!actor)return;
    const uid=data.cardId||data.itemId||data.defenseItemId;
    const card=uid&&[...s.hand,...s.players.flatMap(p=>p.inventory||[])].find(c=>c.uid===uid);
    if(!card||type==='choose-hand-discard')return;
    const from=document.querySelector('[data-card="'+CSS.escape(uid)+'"],[data-pointer-item="'+CSS.escape(uid)+'"]')?.getBoundingClientRect();
    const recipient=s.players.find(p=>p.id===data.targetId);
    const pos=data.roomId||recipient?.position||actor.position;
    return ()=>{
      if(still()||!pos||getState()?.matchId!==s.matchId)return;
      const dest=board.querySelector('[data-room="'+CSS.escape(pos)+'"]')?.getBoundingClientRect();
      if(!dest)return;
      const el=document.createElement('div');el.className='played-face';
      el.setAttribute('aria-hidden','true');
      el.innerHTML=window.engrave(card.kind)+'<strong>'+esc(card.name)+'</strong><small>'+esc(type==='exchange'?'Передача · '+recipient.characterName:actor.characterName)+'</small>';
      const x=Math.min(innerWidth-85,Math.max(85,dest.x+dest.width/2)),y=Math.min(innerHeight-95,Math.max(95,dest.y+dest.height/2));
      el.style.left=x+'px';el.style.top=y+'px';document.body.append(el);
      const start=from?'translate('+(from.x+from.width/2-x)+'px,'+(from.y+from.height/2-y)+'px)':'translateY(50px)';
      const animation=el.animate([{transform:start+' rotate(-12deg) scale(.5)',opacity:0},{transform:'rotate(3deg)',opacity:1,offset:.36},{transform:'rotate(0)',opacity:1,offset:.7},{transform:'scale(.16)',opacity:0}],{duration:1060*rate(),easing:'ease-out'});
      animation.onfinish=animation.oncancel=()=>el.remove();
    };
  }
  function render(old,s){
    halt();
    const live=s.status==='playing';
    const target=s.pendingAttack?.currentTargetId;
    const threat=live&&(target||s.awaitingAmulet);
    const wound=live&&s.players.some(p=>p.hp===1&&p.role==='survivor'&&!p.escaped);
    const urgent=live&&(s.radio.complete||(!isMonster()&&(s.keysFound>=s.keysRequired-1||s.radio.progress>=4)));
    // Only projected positions may affect the soundtrack.
    const close=!isMonster()&&s.killerPosition&&s.players.some(p=>p.role==='survivor'&&p.hp&&!p.escaped&&
      (p.position===s.killerPosition||MANOR.neighbors[s.killerPosition]?.includes(p.position)));
    const pulse=live&&!isMonster()&&s.players.some(p=>p.id===s.youId&&p.hp===1&&!p.escaped);
    sound.setPulse(pulse);
    const late=live&&s.round>=8;
    const actor=s.players.find(h=>h.id===s.youId);
    const fear=live&&!s.spectator&&actor?.role==='survivor'&&actor.hp&&!actor.escaped&&Number(window.fear44??55)>0?Math.min(3,actor.fear||0):0;
    lastTension=Math.max(fear,!live?0:threat||close&&pulse?3:urgent||close||late&&wound?2:wound||late?1:0);
    sound.setTension($('#pref-score').checked?lastTension:0);
    if(!live){document.querySelectorAll(".played-face,.omen").forEach(el=>el.remove());return;}
    encounter(s);
    if(old?.matchId!==s.matchId||still())return;
    const clash=target&&old?.pendingAttack?.currentTargetId!==target;
    const loc=s.killerPosition;
    if(loc&&(clash||s.log.some(e=>e.sound==="roar"&&!old?.log.some(o=>o.id===e.id))))focus([loc],true);
    else if(s.movement)focus(s.movement.route);
    if(loc&&(clash||s.movement?.piece==='killer'||old?.killerHidden&&!s.killerHidden||s.lastCombat?.total!==old?.lastCombat?.total))aura(loc,s.killerCharacter);
    for(const h of s.players){
      const prev=old.players.find(p=>p.id===h.id);
      if(!h.position||!prev||h.role==='monster')continue;
      const token=board.querySelector('[data-piece="'+CSS.escape(h.id)+'"] .shoulders');
      if(h.hp<prev.hp)token?.animate([{transform:'rotate(-24deg)'},{transform:'rotate(18deg)'},{transform:'none'}],{duration:600});
      else if(h.acted&&!prev.acted&&!s.movement)token?.animate([{transform:'none'},{transform:'translateY(-3px) rotate(13deg)'},{transform:'none'}],{duration:410,iterations:2});
    }
  }
  return {render,played,halt};
};
