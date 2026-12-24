// Jointed cutouts use the same local coordinates for travel and confrontation.
(()=>{
 const palette={
   anna:['#a45234','#e2ad60','lamp'],sofia:['#296462','#482927','torch'],
   william:['#37567b','#272328','shield'],marco:['#875036','#352419','bag'],
   johnson:['#b98636','#b4a07e','hammer'],ghost:['#60728c','#31344f','veil'],
   butcher:['#753e27','#382a23','saw'],maniac:['#37362e','#211e21','blade']
 };
 const prop={
   lamp:'<path d="M1 0v8h6V0Z" fill="#fdc262"/><path d="M1 0q3-9 6 0" fill="none"/>',
   torch:'<path class="beam" d="M5-3L49-15V13L5 2" fill="#ffe5a0" opacity=".52" stroke="none"/><path d="M-1-2H8V2H-1" fill="#f3c14a"/>',
   bag:'<rect x="-5" y="-3" width="15" height="12" rx="2" fill="#714125"/><path d="M0 3H6M3 0V6" stroke="#fff" stroke-width="2"/>',
   hammer:'<path d="M0 4L5-12M-1-13L11-10" stroke="#c3b9a2" stroke-width="3"/>',
   shield:'<path d="M-3-7L5-9L11-6Q12 6 4 9Q-3 6-3-7" fill="#415277" stroke="#e1cfaa"/>',
   saw:'<rect x="4" y="-4" width="24" height="7" rx="3" fill="#bcc5b8" stroke-dasharray="2 1" stroke-width="2"/><path d="M-8-4v-6h10v7" fill="none" stroke-width="2"/><rect x="-9" y="-5" width="16" height="10" rx="2" fill="#da7826"/><path d="M-6-2H2M-6 1H2"/>',
   blade:'<path d="M-2 2L8-17L4-5L2 2" fill="#ccd6d2" stroke="#ead6a9"/>',
   gun:'<path d="M-1 5L0-3H14V0H3L2 6" fill="#b9bbad"/>',
   veil:'<path d="M0 0Q15 12 23-10Q17 18-3 5" fill="#a5e8ff" opacity=".7"/>'
 };
 function rig(id,pose='',weapon){
   const [coat,hair,tool]=palette[id]||palette.anna;
   const shade=id==='ghost',mask=id==='maniac'||id==='butcher';
   const limb=(side,arm)=>'<g class="joint '+(arm?'sleeve':'stride')+(side<0?' far':' near')+'" transform="translate('+side*(arm?8:4)+' '+(arm?19:36)+')"><g class="hinge"><path d="M0 0L1 10" stroke="'+(arm?coat:'#342f29')+'" stroke-width="7" stroke-linecap="round"/><g transform="translate(1 10)"><g class="bend"><path d="M0 0L'+(arm?7:-1)+' 10" stroke="'+(arm?coat:'#403736')+'" stroke-width="6" stroke-linecap="round"/>'+
     (arm?'<circle cx="7" cy="10" r="3" fill="#c59873"/>'+(side>0?'<g class="held" transform="translate(7 10)">'+prop[weapon||tool]+'</g>':''):'<path d="M-4 9H2L7 12V14H-4Z" fill="#262018"/>')+'</g></g></g></g>';
   return '<svg class="actor '+id+' '+pose+'" viewBox="-32 -3 64 66" aria-hidden="true" stroke="#1b1612" stroke-linejoin="round">'+
    '<ellipse cy="59" rx="16" ry="3" fill="#12110d" opacity=".6"/>'+(shade?'':limb(-1,false)+limb(1,false))+
    '<g class="bust">'+limb(-1,true)+'<path d="M-10 19Q0 10 10 19L8 32L'+(shade?'19 57L7 50L3 60L-6 52L-15 58':'12 40L-10 40')+'L-8 30Z" fill="'+coat+'"/>'+
    '<path d="M-7 17L0 22L6 17M0 22V37M-8 30H8" stroke="#d7b881" fill="none"/>'+
    (id==='butcher'?'<path d="M-6 18H5L9 38H-8Z" fill="#c1afa0"/><path d="M0 25L5 30" stroke="#821c15" stroke-width="4"/>':'')+
    '<g class="head"><path d="M-7 8Q-6-2 4 1Q11 3 8 12L4 17L-4 14Z" fill="'+(shade?'#8dafc1':mask?'#ddd1bb':'#e5af83')+'"/><path d="M-7 13Q-11-3 5 0L10 6L2 4L-4 9L-4 15Z" fill="'+hair+'"/>'+
    (id==='anna'||id==='sofia'?'<path d="M-6 4Q-16 8-11 24L-4 16" fill="'+hair+'"/>':'')+
    '<path d="M0 9H3M6 9H8" stroke="'+(mask?'#89120f':'#161812')+'" stroke-width="2"/></g>'+limb(1,true)+'</g></svg>';
 }
 const still=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion:reduce)').matches;
 window.animateWalk=(copy,walk)=>{
   if(!walk||still())return;
   const model=copy.querySelector('.model');if(!model)return;
   const id=model.classList[1];
   model.innerHTML=rig(id,'walking');
   const actor=model.firstChild;
   const turns=[];let x=walk.points[0][0];
   for(const [i,p] of walk.points.entries()){
     if(i&&Math.abs(p[0]-x)>1)turns.push({transform:'scaleX('+(p[0]<x?-1:1)+')',offset:(i-1)/(walk.points.length-1),easing:'steps(1,end)'});
     x=p[0];
   }
   if(turns.length)actor.animate([...turns,{...turns.at(-1),offset:1}],{duration:walk.duration,delay:160,fill:'both'});
   const board=document.querySelector('#manor-map');
   for(const {gate:i} of walk.frames.filter(f=>f.gate)){
     const [a,b]=walk.points[i],door=Object.values(MANOR.doorMarks).find(d=>d[0]===a&&d[1]===b);
     if(!door)continue;
     const n=document.createElement('i');n.className='oak-door';n.setAttribute('aria-hidden','true');
     const delay=walk.frames.find(f=>f.gate===i)?.offset*walk.duration||0;
     n.style.cssText='left:'+a/413*100+'%;top:'+b/320*100+'%;rotate:'+door[2]+'deg;animation-delay:'+delay+'ms';
     board.append(n);setTimeout(()=>n.remove(),delay+870);
   }
 };
 window.installCast=({roomById,sound})=>{
   const $=s=>document.querySelector(s),board=$('#manor-map');
   const atmosphere=document.createElement('div');atmosphere.className='atmosphere';atmosphere.setAttribute('aria-hidden','true');
   atmosphere.innerHTML='<i class="sky"></i><i class="shower"></i><i class="shade"></i>'+[[5,7],[34,10],[68,16],[87,62],[73,20],[10,59]].map(([x,y],i)=>'<i class="wick" style="left:'+x+'%;top:'+y+'%;animation-delay:-'+i*.46+'s"></i>').join('');
   board.append(atmosphere);
   const place=(r,cls,body='')=>{
     const node=document.createElement('div');node.setAttribute('aria-hidden','true');node.className=cls;
     node.style.left=r.x*100+'%';node.style.top=r.y*100+'%';node.innerHTML=body;
     board.append(node);return node;
   };
   const show=(el,t)=>setTimeout(()=>el.remove(),t);
   function act(piece,pose,tool){
     const m=board.querySelector('.map-room [data-piece="'+CSS.escape(piece)+'"] .model');
     if(!m)return;
     m.innerHTML=rig(m.classList[1],pose,tool);
     const actor=m.firstChild;show(actor,1450);
   }
   return (old,s)=>{
     const fresh=s.matchId!==old?.matchId||s.status==='lobby';
     if(fresh)board.querySelectorAll('.stain,.splinters,.faceoff,.broken,.oak-door').forEach(n=>n.remove());
     if(!old||fresh||still()||s.status==='lobby')return;
     const live=s.status==='playing';
     for(const edge of old.barricades||[])if(!s.barricades.includes(edge)){
       const [x,y,a]=MANOR.doorMarks[edge],r={x:x/413,y:y/320};
       const chip=place(r,'broken','<i></i><i></i><i></i>');chip.style.rotate=a+'deg';show(chip,1000);
       show(place(r,'splinters'),20000);
     }
     for(const h of s.players){
       const prior=old.players.find(p=>p.id===h.id);
       if(!prior||h.role==='monster'||!h.position||!prior.position)continue;
       if(prior.hp>h.hp){
         const r=roomById(h.position);
         show(place(r,'stain'),45000);
         if(!h.hp)show(place(r,'fallen',rig(h.character,'collapse')),1850);
         else act(h.id,'hurt');
       }else if(h.fear>prior.fear)act(h.id,'afraid');
       if(!live&&s.winner==='survivors'&&h.hp)act(h.id,'cheer');
     }
     if(!live&&s.winner==='monster')act('killer','cheer');
     const victim=s.pendingAttack?.currentTargetId;
     const entries=s.log.filter(e=>!old.log.some(o=>o.id===e.id));
     for(const e of entries){
       if(e.actorId&&e.sound&&e.sound!=='move')act(e.actorId,'working-pose',({repair:'hammer',heal:'bag',camera:'torch'})[e.sound]);
       if(e.sound==='roar'&&s.killerPosition)act('killer','strike','saw');
     }
     const combat=entries.some(e=>e.sound==='combat')&&s.lastCombat;
     if(!combat&&(!victim||victim===old.pendingAttack?.currentTargetId))return;
     const target=s.players.find(h=>combat?h.characterName===combat.target:h.id===victim);
     // A hidden hunter or survivor must never gain a map coordinate from the scene.
     const site=s.killerPosition;
     if(!site||!target||target.position&&target.position!==site)return;
     const weapon=combat&&combat.used?.join(' ');
     const prop=weapon&&(/револьвер/i.test(weapon)?'gun':/меч/i.test(weapon)?'blade':/топор/i.test(weapon)?'hammer':'shield');
     const shot=place(roomById(site),'faceoff '+(combat?'impact':'approach'),rig(target.character,combat&&!combat.defended?'hurt':'guard',prop||'shield')+rig(s.killerCharacter,combat?'strike':'ready'));
     // Keep the map impact aligned with the chosen combat speed.
     if(combat)board.querySelectorAll('.faceoff:not(:last-child)').forEach(n=>{if(n!==shot)n.remove()});
     show(shot,combat?({film:4050,normal:2600,fast:1700}[$('#scene-speed').value]||1550):1550);
   };
 };
})();
