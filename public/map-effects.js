// Transient overlays use only the current viewer's board and public action cues.
window.playMapEffects = function (before, next, cues, delays) {
  const board = document.querySelector('#map-rooms');
  if (!board.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rect = board.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const delay = name => (delays.get(name) || 0) * 1000;
  const piece = id => board.querySelector('.map-room [data-piece="' + CSS.escape(id) + '"]');
  const killer = piece('killer');
  if (!killer || next.status !== 'playing' || next.movement?.piece === 'killer') {
    board.querySelectorAll('.flight-echo').forEach(node => node.remove());
  }
  const travel = board.querySelector('.moving-piece[data-piece="killer"]')?.getAnimations()
    .find(a => a.effect.getTiming().delay === 160);
  const timing = travel?.effect.getTiming();
  const arrival = timing ? timing.delay + timing.duration : 0;

  // Anchor in map coordinates, independent of scrolling and zoom.
  function effect(target, kind, art, frames, duration, wait = 0, follow = false) {
    if (!target) return;
    const box = target.getBoundingClientRect?.();
    const [x,y] = box ? [(box.left + box.width/2 - rect.left)/rect.width,
      (box.top + box.height/2 - rect.top)/rect.height] : [target[0]/413,target[1]/320];
    const node = document.createElement('span');
    node.className = 'action-fx';
    node.dataset.effect = kind;
    node.setAttribute('aria-hidden','true');
    node.style.left = x*100 + '%';
    node.style.top = y*100 + '%';
    node.innerHTML = '<svg viewBox="-40 -40 80 80" fill="none" stroke-linecap="round" stroke-linejoin="round">' + art + '</svg>';
    board.append(node);
    if (follow && travel) {
      const ride = node.animate(travel.effect.getKeyframes().map(({offset,transform}) => ({offset,transform})),
        {duration:timing.duration,delay:timing.delay,fill:'backwards'});
      if (travel.startTime !== null) ride.startTime = travel.startTime;
    }
    const animation = node.firstChild.animate(frames,{duration,delay:wait,fill:'both',easing:'ease-out'});
    animation.onfinish = animation.oncancel = () => node.remove();
    return node.firstChild;
  }

  const pop = [
    {opacity:0,transform:'translateY(3px) scale(.5)'},
    {opacity:1,transform:'translateY(-13px) scale(1.1)',offset:.25},
    {opacity:1,transform:'translateY(-19px)',offset:.75},
    {opacity:0,transform:'translateY(-30px) scale(.9)'}
  ];
  const burst = [{opacity:0,transform:'scale(.25)'},{opacity:1,offset:.24},{opacity:0,transform:'scale(1.35)'}];
  const sparks = '<path stroke="#ffe597" stroke-width="3" d="M12 -3l12 -13M14 2l18 -3M11 7l12 9M-6 10l-6 12M-11 0l-15 -4"/>';
  function scatter(at,wait,metal){
    if(!document.querySelector('#cinema18')?.checked)return;
    for(let i=0;i<8;i++){
      const dx=(i%2?1:-1)*(14+i*4),dy=10+i*3;
      const chip=metal?'<path stroke="#ffda76" stroke-width="2" d="M0 0l6 1"/>':
        '<path fill="#d79754" stroke="#432716" d="M-6 0L5 -2L2 2Z"/>';
      effect(at,'fragment',chip,[{opacity:1,transform:'translate(0,0)'},
        {opacity:1,transform:'translate('+dx/2+'px,-'+dy+'px) rotate('+i*50+'deg)',offset:.42},
        {opacity:0,transform:'translate('+dx+'px,32px) rotate('+i*100+'deg)'}],460+i*25,wait,metal);
    }
    document.querySelector('#map-frame').animate([{translate:'0 0'},{translate:'-2px 1px'},{translate:'2px -1px'},{translate:'0 0'}],{duration:170,delay:wait});
  }
  const saw = cues.has('roar');
  if (saw && killer) {
    const blade = effect(killer,'chainsaw',`
      <g stroke="#251912" stroke-width="3">
        <rect x="-30" y="-10" width="18" height="17" rx="5" stroke="#aeada1" stroke-width="4"/>
        <rect x="-4" y="-7" width="39" height="14" rx="7" fill="#dddacd"/>
        <rect class="chain" x="-4" y="-7" width="39" height="14" rx="7" stroke="#50483f" stroke-dasharray="3 3"/>
        <path d="M6 0h21" stroke="#877963"/>
        <rect x="-23" y="-12" width="28" height="23" rx="5" fill="#e45c26"/>
        <path d="M-17 -5h8m-8 5h8m-8 5h8M-5 -12v-8h8l3 9M3 -15l4 4v7"/>
      </g>`, [
        {opacity:0,transform:'translateY(-12px) rotate(25deg) scale(.4)'},
        {opacity:1,transform:'translateY(-26px) rotate(-35deg)',offset:.25},
        {opacity:1,transform:'translateY(-23px) rotate(-24deg)',offset:.53},
        {opacity:1,transform:'translateY(-8px) rotate(22deg)',offset:.68},
        {opacity:0,transform:'translateY(-21px) rotate(-10deg) scale(.85)'}
      ],1280,delay('roar'),true);
    blade.querySelector('.chain').animate([{strokeDashoffset:0},{strokeDashoffset:-48}],{duration:320,iterations:4});
    scatter(killer,delay('roar')+765,true);
    effect(killer,'sparks',sparks,burst,420,delay('roar')+765,true);
  }

  const planks = '<g stroke="#452512" stroke-width="2" fill="#d29552"><rect x="-25" y="-5" width="50" height="10" rx="2"/><path d="M-20 0h1m38 0h1" stroke="#26231d" stroke-width="4"/></g>';
  for (const edge of next.barricades) {
    if (before.barricades.includes(edge)) continue;
    const door = MANOR.doorMarks[edge];
    for (const sign of [-1,1]) {
      const angle = door[2]+sign*19;
      effect(door,'build',planks,[
        {opacity:0,transform:'translateY('+sign*29+'px) rotate('+angle+'deg)'},
        {opacity:1,transform:'rotate('+angle+'deg)',offset:.38},
        {opacity:1,transform:'rotate('+angle+'deg)',offset:.78},
        {opacity:0,transform:'rotate('+angle+'deg) scale(.7)'}
      ],690,delay('build')+(sign===1?150:0));
    }
  }
  for (const edge of before.barricades) {
    if (next.barricades.includes(edge)) continue;
    const door = MANOR.doorMarks[edge];
    const impact = delay('break') || delay('build');
    if (cues.has('axe')) effect(door,'axe',`
      <g stroke="#2e2018" stroke-width="2">
        <path fill="#b37136" d="M-21 25L-6 -23L0 -21L-15 28Z"/>
        <path fill="#a9b5b4" d="M-12 -26L1 -23Q8 -17 21 -20Q24 -7 12 1Q7 -10 -6 -13L-15 -15Z"/>
        <path stroke="#fff5ce" stroke-width="3" d="M19 -18Q20 -9 12 -2"/>
      </g>`,[
        {opacity:0,transform:'translate(-22px,-18px) rotate(-95deg)'},
        {opacity:1,transform:'translate(-19px,-14px) rotate(-65deg)',offset:.2},
        {opacity:1,transform:'translate(-13px,6px) rotate(30deg)',offset:.45},
        {opacity:0,transform:'translate(-21px,0) rotate(5deg)'}
      ],670,delay('axe'));
    scatter(door,impact,false);
    effect(door,'splinters',sparks,burst,460,impact);
    for (const sign of [-1,1]) {
      const start = 'rotate('+door[2]+'deg) translateX('+sign*12+'px) scaleX(.48)';
      effect(door,'break',planks,[{opacity:0,transform:start},{opacity:1,transform:start,offset:.1},
        {opacity:0,transform:'translate('+sign*36+'px,23px) rotate('+sign*97+'deg) scaleX(.48)'}],590,impact);
    }
  }

  const hits = new Map();
  for (const hero of next.players.filter(p => p.role === 'survivor')) {
    const old = before.players.find(p => p.id === hero.id);
    if (!old) continue;
    const change = hero.hp - old.hp;
    const token = piece(hero.id);
    if (change) {
      const color = change < 0 ? '#ff7363' : '#97f7b7';
      const index = hits.get(hero.position) || 0;
      hits.set(hero.position,index+1);
      const wait = (change < 0 ? delay('wound') : delay('heal')) + (token ? index*220 : 0);
      if (token) effect(token,'health','<text y="-4" text-anchor="middle" fill="'+color+'" stroke="#190e0c" stroke-width="4" paint-order="stroke" font-family="Arial" font-weight="bold" font-size="20">'+(change>0?'+':'−')+Math.abs(change)+'♥</text>',pop,1040,wait);
      else {
        const card = document.querySelector('[data-team-hero="'+CSS.escape(hero.id)+'"]');
        card?.animate([{boxShadow:'inset 0 0 0 transparent'},{boxShadow:'inset 0 0 18px '+color},{boxShadow:'inset 0 0 0 transparent'}],{duration:900,delay:wait});
      }
    } else if (hero.fear > old.fear) {
      effect(token,'fear','<path stroke="#e1aeff" stroke-width="4" d="M-11 -9l-5 -7 4 -5M0 -12v-13M11 -9l5 -7 -4 -5"/>',pop,780,arrival || delay('fear'));
    }
  }

  const symbols = {
    search:'M6 4l13 13M8 -5a12 12 0 1 1-24 0a12 12 0 1 1 24 0',
    repair:'M-16 13L0 -3Q-3 -18 10 -16L5 -9L10 -4L17 -10Q18 3 6 3L-10 19Z',
    key:'M-1 0l15 15m-4 -4l5 -5m-8 1l4 -4M1 -6a9 9 0 1 1-18 0a9 9 0 1 1 18 0',
    exchange:'M-16 -6h31l-7 -7M16 6h-31l7 7',
    trap:'M-17 -7l4 14h26l4 -14 -7 6 -4 -8 -6 8 -6 -8 -4 8Z',
    defend:'M0 -18l15 6v10Q14 11 0 18Q-14 11 -15 -2v-10Z M-7 0l5 5 9 -10',
    'secret-step':'M-12 15v-31h23v31M-3 0h22l-6 -6m6 6l-6 6',
    flare:'M0 -20v40M-20 0h40M-12 -12l24 24M-12 12l24 -24',
    camera:'M-17 -9h9l3 -5h10l3 5h9v21h-34ZM7 1a7 7 0 1 1-14 0a7 7 0 1 1 14 0',
    calm:'M-18 0h10l4 -9 6 18 4 -9h12'
  };
  const hero = piece(next.log.find(e => e.actorId && !before.log.some(old => old.id === e.id))?.actorId || before.actingHeroId || before.youId);
  for (const cue of cues) {
    const path = symbols[cue === 'hunt' ? 'search' : cue];
    if (path) effect(['hunt','defend'].includes(cue) ? killer : hero,cue,
      '<circle r="24" fill="#162019" stroke="#d7a563" stroke-width="2"/><path stroke="#ffe2a1" stroke-width="3" d="'+path+'"/>',pop,850,delay(cue));
    if (['scream','warning','sense','soul','wild','fleeting','methodical','fearTrail','vanish','reveal','fatal','threat','stalk'].includes(cue)) {
      effect(killer,cue,'<circle r="29" stroke="#c1ecff" stroke-width="3"/><circle r="21" stroke="#ede2ff" stroke-width="2"/>',burst,840,delay(cue),true);
    }
  }
  if (next.movement?.piece === 'killer' && travel && next.killerCharacter === 'ghost') {
    // Follow the same doorway keyframes as the token, including intermediate rooms.
    const copy = travel.effect.target;
    copy.classList.add('ghost-flight');
    for (const lag of [75,150,225]) {
      const echo = document.createElement('span');
      echo.style.cssText = copy.style.cssText;
      echo.setAttribute('aria-hidden','true');
      echo.className = 'flight-echo';
      board.append(echo);
      const drift = echo.animate(travel.effect.getKeyframes().map(({offset,transform}) =>
        ({offset,transform,opacity:Math.sin(offset*Math.PI)*(.65-lag/500)})),
        {duration:timing.duration,delay:timing.delay+lag,fill:'both'});
      drift.onfinish = drift.oncancel = () => echo.remove();
    }
  }
};
