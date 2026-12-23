'use strict';
// Archive records are local to the current browser and name.
function career19(games){
 const rows=new Map(),history=[];
 let guards=0,seconds=0,garden=0;
 for(const g of games.slice().reverse()){
   if(!g.mine?.length||!g.report?.actors||g.lab||/покинул партию|присуждена противоположной|отключил/i.test(g.endReason))continue;
   const side=g.mine.includes('killer')?'monster':'survivors';
   const mine=g.report.actors.filter(a=>g.mine.includes(a.id));
   if(!mine.length)continue;
   const win=g.winner===side;
   const shared=g.winner==='shared';
   history.push({side,win,shared,round:g.round});
   seconds+=g.report.seconds||0;
   if(side==='survivors'&&((win&&/потайному выходу/i.test(g.endReason))||g.report.outcome?.team?.some(p=>g.mine.includes(p.id)&&p.escaped&&p.room==='z5')))garden++;
   for(const a of mine){
     const row=rows.get(a.character)||{name:a.name,plays:0,wins:0,steps:0,guards:0,shared:0};
     row.plays++;row.wins+=+win;row.shared+=+shared;row.steps+=a.steps||0;row.guards+=a.guards||0;
     guards+=a.guards||0;rows.set(a.character,row);
   }
 }
 return {history,guards,seconds,garden,rows:[...rows.values()].sort((a,b)=>b.plays-a.plays)};
}
function repair19(s,h,tool){
 const base=tool?h.character==='johnson'?3:2:1;
 return Math.min(5,s.radio.progress+base+Number(h.skill?.startsWith('Механик')||false)+Number(s.reward==='signal'));
}
if(typeof module!=='undefined')module.exports={career19,repair19};
if(typeof window!=='undefined'){
 window.showCareer=(node,list,esc)=>{
   const {history,guards,seconds,garden,rows}=career19(list);
   if(!history.length){node.textContent='Для графика нужна хотя бы одна завершённая партия.';return}
   const rate=side=>{
     const items=history.filter(h=>h.side===side);
     return items.length?Math.round(items.filter(h=>h.win).length/items.length*100)+'%':'—';
   };
   const bars=history.map((h,i)=>{
     const n=history.slice(0,i+1).filter(x=>x.win).length;
     const percent=Math.round(n*100/(i+1));
     return '<span class="'+(h.shared?'equal':h.win?'win':'loss')+'" style="height:'+(5+percent*.95)+'%" title="Партия '+(i+1)+' · '+h.round+' раундов · победы '+percent+'%"></span>';
   }).join('');
   node.innerHTML='<h3>Личные результаты</h3><div class="record19"><b>Выжившие '+rate('survivors')+'</b><b>Убийца '+rate('monster')+'</b></div>'+
     '<p>Завершено '+history.length+' · в среднем '+Math.round(seconds/60/history.length)+' мин · успешных защит '+guards+' · побегов через Сад '+garden+'</p><p>Чаще всего · '+esc(rows[0].name)+'</p>'+
     '<div class="trend19" role="img" aria-label="Доля побед по партиям">'+bars+'</div><small>Доля побед с начала выборки. Зелёный — победа стороны, красный — поражение, золотой — совместный исход. Совместные исходы в числитель не входят.</small>'+
     '<div class="scroll"><table><thead><tr><th>Персонаж</th><th>Игр</th><th>Побед</th><th>Совм.</th><th>Защит</th><th>Шагов</th></tr></thead><tbody>'+
     rows.map(r=>'<tr><th>'+esc(r.name)+'</th><td>'+r.plays+'</td><td>'+r.wins+'</td><td>'+r.shared+'</td><td>'+r.guards+'</td><td>'+r.steps+'</td></tr>').join('')+
     '</tbody></table></div><small>До 30 последних партий браузера. Выбранное имя, только ваши персонажи. Прерванные игры и испытания исключены.</small>';
 };
 window.installStudio=({getState,me,isMonster,esc,roomById,itemNoise,actionNoise,movePath,pending,sound})=>{
   const $=q=>document.querySelector(q),board=$('#manor-map'),game=$('#game');
   const still=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion: reduce)').matches;
   const attach=window.attachChronicle;
   window.attachChronicle=s=>{
     attach(s);
     const box=document.createElement('details');box.id='review19';
     const events=s.report.events.filter(e=>e.review);
     if(!events.length)return;
     box.innerHTML='<summary>Другие решения · '+events.length+'</summary><p>По состоянию на момент хода. Это варианты, победа не гарантирована.</p>';
     for(const {review:r,round} of events){
       const row=document.createElement('article');
       const a=s.report.actors.find(a=>a.id===r.hero);
       row.innerHTML='<strong>Р'+round+' · '+esc(a?.name||'Команда')+'</strong><p>'+esc(r.text)+'</p><button>До решения</button>';
       const seek=()=>{
         const slider=$('#replay-step');slider.value=r.step;slider.dispatchEvent(new Event('input'));
       };
       row.querySelector('button').onclick=()=>{seek();$('#route-film').scrollIntoView({block:'nearest'})};
       const index=s.report.fork?.points.findLastIndex(p=>p.step===r.step&&p.piece===r.hero);
       if(index>=0&&$('#fork17')){
         const fork=document.createElement('button');fork.textContent='Попробовать другой ход';
         fork.onclick=()=>{
           seek();$('#fork17').open=true;
           requestAnimationFrame(()=>{$('#fork-point').selectedIndex=index;$('#fork-start').scrollIntoView({block:'nearest'});$('#fork-start').focus({preventScroll:true})});
         };
         row.append(fork);
       }
       box.append(row);
     }
     $('#moments18').after(box);
   };
   // Keep the existing buttons, shortcuts and validation. The compact view only folds tools.
   const bar=$('.table-bar');
   const drawer=document.createElement('button');drawer.id='drawer19';drawer.textContent='Инструменты';
   bar.prepend(drawer);
   const compact=document.createElement('label');
   compact.innerHTML='<input id="simple19" type="checkbox"> Свернуть второстепенные инструменты';
   $('#reading').append(compact);
   const pref=compact.firstChild;pref.checked=localStorage.getItem('fold19')==='1';
   function fold(open=false){
     game.classList.toggle('clean19',pref.checked);
     bar.classList.toggle('open19',open);drawer.setAttribute('aria-expanded',open);
     drawer.textContent=open?'Свернуть':'Инструменты';
   }
   drawer.onclick=()=>fold(!bar.classList.contains('open19'));
   pref.onchange=()=>{localStorage.setItem('fold19',pref.checked?'1':'0');fold()};
   fold();
   $('#toggle-space').addEventListener('change',e=>sound.setPlace(e.target.checked?me()?.position:null));
   const hint=document.createElement('output');hint.id='cost19';hint.hidden=true;document.body.append(hint);
   function forecast(type,card,id){
     const h=me(),s=getState();
     if(!h||s.status!=='playing'||isMonster())return '';
     const rows=[];
     if(card){
       rows.push(card.name+' · в сброс');
       if(card.kind==='axe'||card.kind==='barricade'){
         const wall=card.kind==='axe';
         const targets=MANOR.neighbors[h.position].filter(n=>wall?s.barricades.includes([h.position,n].sort().join('|')):MANOR.doorMarks[[h.position,n].sort().join('|')]&&!s.barricades.includes([h.position,n].sort().join('|')));
         const target=id||targets.length===1&&targets[0];
         rows.push((wall?'Откроется проход':'Проход закроется')+(target?' · '+roomById(h.position).code+' → '+roomById(target).code:' · выберите дверь'));
       }else if(card.kind==='toolbox')rows.push('Ремонт до '+repair19(s,h,true)+'/5');
       else if(card.kind==='sedative')rows.push('Страх '+h.fear+' → 0');
       else if(card.kind==='herb')rows.push('Здоровье 1 → 2');
       else rows.push(card.text);
       if(itemNoise(card))rows.push('▲ '+itemNoise(card));
       rows.push(card.action==='free'?'Дополнительное · основное '+(h.acted?'уже выполнено':'остаётся'):'Основное действие');
     }else{
       if(type==='repair')rows.push('Передатчик '+s.radio.progress+' → '+repair19(s,h,false)+'/5');
       else if(type==='search')rows.push('Откроется одна карта · осталось '+s.searchCardsLeft);
       else if(type==='clear-fear')rows.push('Страх '+h.fear+' → 0');
       else if(type==='unbarricade')rows.push('Откроется проход · топор сохраняется');
       else if(type==='move'&&id){
         const path=movePath(h.position,id,h.character==='william'?3:2);
         if(!path.length)return '';
         rows.push(path.map(r=>roomById(r).code).join(' → '));
         if(path.length===4&&!s.flare)rows.push('▲ Шум на третьем шаге');
       }else return '';
       if(type!=='move'&&actionNoise(type))rows.push('▲ '+actionNoise(type));
       rows.push('Основное действие');
     }
     return rows.join('\n');
   }
   function preview(e){
     hint.hidden=true;
     const el=e.target.closest('#actions [data-action]:enabled,#inventory [data-item]:enabled,.map-room.reachable');
     if(!el||!$('#pref-hints').checked||!getState()||isMonster()||e.pointerType==='touch')return;
     const id=el.dataset.room,action=id?pending():null;
     const uid=el.dataset.item||action?.itemId;
     const c=uid&&me()?.inventory.find(c=>c.uid===uid);
     const text=forecast(el.dataset.action||action?.type||'move',c,id);
     if(!text)return;
     hint.textContent=text;hint.hidden=false;
     const r=el.getBoundingClientRect();
     hint.style.left=Math.max(6,Math.min(innerWidth-hint.offsetWidth-6,r.x))+'px';
     hint.style.top=Math.max(4,r.top>hint.offsetHeight+10?r.top-hint.offsetHeight-6:Math.min(innerHeight-hint.offsetHeight-4,r.bottom+6))+'px';
   }
   for(const t of ['focusin','pointerover'])game.addEventListener(t,preview);
   for(const t of ['focusout','pointerdown','pointerleave','dragstart'])game.addEventListener(t,()=>hint.hidden=true);
   document.addEventListener('keydown',e=>{if(e.key==='Escape')hint.hidden=true});
   window.addEventListener('scroll',()=>hint.hidden=true,true);
   const pattern=document.createElementNS('http://www.w3.org/2000/svg','svg');
   pattern.setAttribute('viewBox','0 0 413 320');pattern.id='grain19';pattern.setAttribute('aria-hidden','true');
   pattern.innerHTML='<defs><pattern id="boards19" width="32" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0H32M0 4H32M8 0V4M24 4V8" fill="none" stroke="#1b110d" stroke-width=".34"/><path d="M0 1H32M0 6H32" stroke="#ffd99d" stroke-width=".17"/></pattern></defs>'+
    MANOR.rooms.map((r,i)=>{
      const path=MANOR.outlines[r.id].join(' ');
      const tint=['#efba78','#8fb6ce','#fdaa6b','#d18858','#91b1ac','#7fa6c3','#faca88','#a8cae6','#db9c58','#80b9ac','#77988c','#869dc1','#cf9652','#74bda4','#77a3b8'][i];
      return '<polygon points="'+path+'" stroke="#2b1d0d" stroke-width=".6" fill="'+tint+'" fill-opacity=".09"/>'+(r.zone==='green'?'':'<polygon points="'+path+'" fill="url(#boards19)" opacity=".42"/>');
    }).join('');
   board.querySelector('.painting').after(pattern);

   const ring=document.createElement('span');ring.id='ring19';
   $('#round-number').parentElement.append(ring);
   const pin=(id,cls)=>{
     const n=document.createElement('span'),r=roomById(id);
     n.className='prop19 '+cls;n.style.left=r.x*100+'%';n.style.top=r.y*100+'%';
     n.setAttribute('aria-hidden','true');board.append(n);return n;
   };
   const radio=pin('s1','radio19');
   function resetProps(){
     board.querySelectorAll('.temp19').forEach(n=>n.remove());
     board.querySelectorAll('.open-gate19').forEach(n=>n.classList.remove('open-gate19'));
   }
   function props(old,s){
     resetProps();
     const h=me();
     ring.hidden=isMonster();ring.innerHTML='';
     radio.hidden=s.radio.progress==null;
     if(!radio.hidden){
       radio.innerHTML='<i></i>'+Array.from({length:5},(_,i)=>'<b class="'+(s.radio.progress>i?'lit':'')+'"></b>').join('');
       radio.title='Передатчик '+s.radio.progress+'/5';
     }
     if(!isMonster()){
       ring.innerHTML='<svg viewBox="0 0 66 27" aria-hidden="true"><ellipse cx="32" cy="7" rx="20" ry="5" fill="none" stroke="#b09a72" stroke-width="2"/>'+
         Array.from({length:Math.min(s.keysFound,s.keysRequired)},(_,i)=>'<path transform="translate('+(15+i*8)+' 10) rotate('+(24-i*12)+')" d="M0 0a2.5 2.5 0 1 1 .01 0M0 0v13h4m-4-4h3" stroke="#ffcf75" stroke-width="2" fill="none"/>').join('')+'</svg>';
       ring.hidden=!s.keysFound;
       const team=s.crossroads?[h]:s.players.filter(p=>p.role==='survivor'&&p.hp&&!p.escaped);
       if(team.length&&h?.hp&&!h.escaped&&s.keysFound>=s.keysRequired){
         for(const id of ['k1','z5']){
           if(id==='z5'&&!team.some(p=>p.inventory.some(c=>c.kind==='map')))continue;
           board.querySelector('[data-room="'+id+'"]').classList.add('open-gate19');
           const flag=pin(id,'temp19 gate19');flag.textContent=team.every(p=>p.position===id)?'✓ Побег':'Выход';
         }
       }
     }
     if(still()||!$('#cinema18').checked||!old||old.matchId!==s.matchId)return;
     function transient(id,cls){
       const el=pin(id,'temp19 '+cls);setTimeout(()=>el.remove(),1050);return el;
     }
     for(const id of old.traps||[])if(!s.traps.includes(id))transient(id,'trap19').innerHTML='◀<b>▶</b>';
     const route=s.movement?.route;
     if(route?.length===2&&MANOR.passageExits[route[0]]?.includes(route[1]))
       for(const id of route)transient(id,'pass19');
     if(board.dataset.strike==='butcher'&&s.killerPosition){
       const el=transient(s.killerPosition,'spark19');
       for(let i=0;i<12;i++){
         const spark=document.createElement('i');el.append(spark);
         spark.animate([{opacity:1},{opacity:0,transform:'rotate('+(i*29)+'deg) translateX('+(23+i*3)+'px)'}],{duration:420,delay:i*38,fill:'both'});
       }
     }
   }
   function clear(){hint.hidden=true;resetProps();fold();sound.setPlace(null)}
   return {clear,update(old,s){
     hint.hidden=true;
     if(s.status!=='playing'){clear();return}
     props(old,s);
     if(old?.matchId!==s.matchId)fold();
   }};
 };
}
