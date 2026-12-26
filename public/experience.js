'use strict';
window.installExperience44=({getState,me,isMonster,movePath,roomById,reachableRooms,emit,socket,toast,esc,sound,pending})=>{
 const $=s=>document.querySelector(s),board=$('#manor-map'),dock=$('#dock43'),m=window.manor44;
 const create=(tag,id,parent)=>{const n=document.createElement(tag);n.id=id;parent.append(n);return n};
 const preview=create('div','preview44',board),aura=create('div','aura44',board);
 const signal=create('div','call44',board),find=create('button','search44',document.body);
 signal.hidden=find.hidden=true;find.title='Скрыть находку';
 const quiet=()=>document.hidden||document.body.matches('.still-manor,.economy')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const code=id=>roomById(id)?.code||'—';
 let selected,drag,hideFind,hidePing;
 const give=(id,p)=>[...document.querySelectorAll('#inventory [data-give]:enabled')].find(n=>n.dataset.give===id&&n.dataset.recipient===p);
 const cmds={ammo:'Нужны патроны',quiet:'Не шумите',repair:'Чиню',meet:'Встречаемся',exit:'К выходу',danger:'Опасность',keys:'Ищу ключи',help:'Помогите',block:'Ставлю баррикаду'};
 board.pages44=(tab,s,h,room)=>{
   if(s.spectator||isMonster())return '';
   if(tab==='goals')return m.exits(s,h).map(r=>'<article><b>'+(r.ready?'✓ ':r.closed?'× ':'')+r.title+'</b>'+r.rows.map(t=>'<p>'+esc(t)+'</p>').join('')+(r.id&&!r.closed?'<button data-op="track-'+r.id+'">Путь до '+code(r.id)+'</button>':'')+'</article>').join('');
   if(tab==='team'){
     const axe=m.live(s).filter(p=>p.controllerId!==s.controllerId).flatMap(p=>p.inventory).find(c=>c.kind==='axe');
     return '<p>Сигнал союзникам · '+code(room)+'</p>'+Object.entries(cmds).map(([k,v])=>'<button data-command44="'+k+'" data-to="'+(k==='repair'?'s1':room)+'">'+v+(k==='repair'?' · С1':'')+'</button>').join('')+(axe?'<button data-command44="request" data-to="'+h.position+'" data-ask="'+esc(axe.uid)+'">Передайте топор</button>':'');
   }
   if(tab!=='bag')return '';
   const cards=h.inventory||[],c=cards.find(i=>i.uid===selected)||cards[0];selected=c?.uid;
   const targets=m.live(s).filter(p=>p.id!==h.id&&give(selected,p.id));
   return '<p>'+esc(h.characterName)+' · '+cards.length+'/'+h.maxSlots+'</p><div class="bag44">'+cards.map(i=>'<button aria-pressed="'+(i===c)+'" data-bag44="'+esc(i.uid)+'" draggable="true">'+art42(i.kind)+esc(i.name)+'</button>').join('')+'</div>'+
    (c?(targets.length?'<p>Перетащите карту или выберите получателя</p>'+targets.map(p=>'<button data-gift44="'+esc(p.id)+'">Передать · '+esc(m.firstName(p))+'</button>').join(''):'<small>Для передачи нужны союзник рядом, место и дополнительное действие.</small>')+
      '<article class="detail44">'+art42(c.kind)+'<b>'+esc(c.name)+'</b><p>'+esc(m.type(c))+'</p>'+esc(c.text||c.description||'')+'<p>'+esc(guide45.advice(s,h,c,movePath)||m.combo(cards))+'</p>'+
      ([...document.querySelectorAll('#inventory [data-item]:enabled')].some(n=>n.dataset.item===selected)?'<button data-use44>Применить</button>':'')+'</article>':'Пусто')+
     (s.finds?.length?'<details><summary>Судьба находок</summary>'+s.finds.slice().reverse().map(f=>'<p>Р'+f.round+' · '+esc(f.name)+' · '+esc(f.status)+'</p>').join('')+'</details>':'');
 };
 dock.addEventListener('click',async e=>{
   const b=e.target.closest('button');if(!b)return;
   const d=b.dataset;
   if(d.bag44){selected=d.bag44;board.open44('bag');dock.querySelector('[data-bag44][aria-pressed=true]')?.focus({preventScroll:true})}
   if(d.gift44)give(selected,d.gift44)?.click();
   if('use44' in d){dock.querySelector('[data-op=close]').click();[...document.querySelectorAll('#inventory [data-item]:enabled')].find(n=>n.dataset.item===selected)?.click()}
   if(d.command44){
     const result=await emit('map-ping',{intent:d.command44,room:d.to,item:d.ask});
     if(!result?.ok)toast(result?.error||'Сигнал не отправлен');
   }
 });
 dock.ondragstart=e=>{drag=e.target.closest('[data-bag44]')?.dataset.bag44;if(drag)e.dataTransfer.setData('text/plain',drag)};
 dock.ondragover=e=>{if(drag&&give(drag,e.target.closest('[data-gift44]')?.dataset.gift44))e.preventDefault()};
 dock.ondrop=e=>{if(!drag)return;e.preventDefault();give(drag,e.target.closest('[data-gift44]')?.dataset.gift44)?.click();drag=null};
 dock.ondragend=()=>drag=null;
 function paint(){
   const project=board.orbit39?.project42;
   const line=preview.querySelector('polyline');
   if(line&&board.route44){
     line.setAttribute('points',window.trace40(board.route44).map(([a,b])=>(project?project(a,b,3):[a,b]).slice(0,2).join(',')).join(' '));
   }
   for(const pin of [...preview.children,signal]){
     if(!pin.point)continue;
     const [a,b]=pin.point,[x,y,z]=project?project(a,b,4):[a,b,0];
     pin.hidden=Math.abs(z)>1||x<0||y<0||x>413||y>320;
     if(pin===signal){
       pin.style.left='clamp(85px,'+x/4.13+'%,100% - 85px)';
       pin.style.top='clamp(54px,'+(y/3.2+(y>208?-15:15))+'%,100% - 54px)';
     }else{
       pin.style.left=x/4.13+'%';pin.style.top=y/3.2+'%';
     }
   }
 }
 function point(id){const r=roomById(id);return [r.x*413,r.y*320]}
 board.addEventListener('project42',paint);
 socket.on('map-ping',d=>{
   const s=getState();if(!s||s.status!=='playing'||s.matchId!==d.matchId||s.spectator||s.crossroads||isMonster()||!roomById(d.room))return;
   const label=cmds[d.intent]||(d.intent==='request'?'Дайте · '+d.item:'');
   if(!label)return;
   signal.textContent=d.author+' · '+label+(d.confirmed?.length?' ✓ '+d.confirmed.join(', '):'')+(d.declined?.length?' × '+d.declined.join(', '):'');
   const reply=!d.own&&!d.confirmed?.includes(s.controllerName)&&!d.declined?.includes(s.controllerName);
   if(reply){
     const bar=document.createElement('div');signal.append(bar);
     for(const decline of [false,true]){
       const b=document.createElement('button');bar.append(b);
       b.textContent=decline?'Не могу':'Понял';
       b.onclick=async e=>{
         e.stopPropagation();
         const r=await emit('map-ping',{reply:d.id,decline});
         if(!r?.ok)toast(r?.error||'Ответ не отправлен');
       };
     }
   }
   signal.point=point(d.room);paint();clearTimeout(hidePing);
   hidePing=setTimeout(clearSignal,Math.min(d.ttl,reply?14000:6500));
 });
 function clearSignal(){signal.point=null;signal.hidden=true;signal.replaceChildren()}
 function reset(){preview.replaceChildren();board.route44=null}
 const match='#actions [data-action],#inventory [data-item],#inventory [data-pointer-item],#killer-hand [data-card],#local-actions button,#wheel35 button,#dock43 [data-bag44],.map-room[data-room],#layer39 [data-place]';
 function draw(e){
   const b=e.target.closest(match),s=getState();
   if(!b||b.contains(e.relatedTarget)||s?.status!=='playing'||s.spectator||s.paused)return;
   const h=me();if(!h?.position)return;
   reset();
   const d=(b.source25||b).dataset,a=pending(),id=d.room||d.place;
   const item=h.inventory?.find(i=>i.uid===(d.item||d.pointerItem||d.bag44)),card=s.hand?.find(c=>c.uid===(d.card||a?.cardId));
   const kind=item?.kind||card?.kind||d.action;
   let zones=m.zones(s,h,kind,MANOR);
   if(id){
     if(card?.kind==='roar'&&reachableRooms(a).includes(id)){
       zones=zones.filter(r=>r.id!==id);zones.push({id,label:'Страх · −1 ♥',danger:true});
     }else if((!a||a.type==='move')&&b.matches('.reachable,[data-place]')&&reachableRooms({type:'move'}).includes(id)&&id!==h.position){
       const path=movePath(h.position,id,3,isMonster());
       if(path?.length){board.route44=path;zones=[{id,label:(path.length-1)+' шаг.'}]}
     }else return;
   }else if(kind==='move'||['adrenaline','whiskey'].includes(kind)||card&&!zones.length){
     const action=item?{type:'use-item',itemId:item.uid}:card?{type:'play-card',cardId:card.uid}:{type:'move'};
     zones=reachableRooms(action).map(id=>({id,label:kind==='whiskey'?'▲':s.barricades.includes(m.edge(h.position,id))?'× ▥':'→'}));
   }
   if(board.route44){
     const path=board.route44,risk=guide45.impact(s,h,path);
     if(!board.classList.contains('volume')&&window.trace40)preview.innerHTML='<svg class="route45" viewBox="0 0 413 320" preserveAspectRatio="none"><polyline fill="none" stroke="#ffe199" stroke-width="1.5" stroke-dasharray="4 2"/></svg>';
     const label=zones[0];
     label.label+=(risk.noise?' ▲ Шум':'')+(risk.dice!=null?' · при столкновении '+risk.dice+' куб.':'')+(risk.gates.length?' · снос ▥':'');
     for(let i=1;i<path.length;i++){
       const edge=m.edge(path[i-1],path[i]),door=MANOR.doorMarks[edge];
       if(!door)continue;
       const gate=document.createElement('span');gate.className='step45';
       gate.point=door;gate.textContent=(risk.gates.includes(edge)?'× ':'')+i;preview.append(gate);
     }
   }
   for(const z of zones){
     const pin=document.createElement('span');pin.textContent=z.label;if(board.route44&&h.character)pin.insertAdjacentHTML('afterbegin',window.photo40(h.character));pin.classList.toggle('danger',!!z.danger);
     pin.point=z.door?MANOR.doorMarks[z.door]:point(z.id);preview.append(pin);
   }
   paint();
 }
 for(const evt of ['pointerover','focusin'])document.addEventListener(evt,draw);
 for(const evt of ['pointerout','focusout'])document.addEventListener(evt,e=>{const b=e.target.closest(match);if(b&&!b.contains(e.relatedTarget))reset()});
 const tray=create('div','tray51',document.body);tray.append(find);
 const choose=create('div','choose51',tray);choose.hidden=true;
 function dismiss(){choose.hidden=true;choose.replaceChildren();clearTimeout(hideFind);find.hidden=true;board.find44=null}
 find.onclick=dismiss;
 document.addEventListener('pointerdown',e=>{if(!choose.hidden&&!tray.contains(e.target))dismiss()},true);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!find.hidden)dismiss()});
 function clear(){dismiss();reset();clearSignal();delete aura.dataset.hunter;aura.hidden=true;selected=drag=null}
 function update(old,s){
   if(old?.matchId!==s.matchId||s.status!=='playing')clear();
   reset();
   if(s.status!=='playing')return;
   const h=me(),same=old?.matchId===s.matchId&&old.status==='playing';
   aura.hidden=quiet()||s.paused||!$('#stress-pref')?.checked;
   const prev=old?.players.find(p=>p.id===h?.id),fear=h?.fear||0;
   aura.dataset.hunter=s.killerCharacter;
   aura.style.setProperty('--pulse44',.16+fear*.18);
   aura.style.setProperty('--tempo44',(4-fear*.83)+'s');
   if(!same||s.paused||s.spectator||!h||isMonster()||quiet()){dismiss();return}
   if(window.fear44&&!aura.hidden&&prev&&fear>prev.fear&&localStorage.getItem('fear37')!=='true'){
     sound.play(fear>=2?'heartbeat':'breath');
     aura.animate([{opacity:1},{opacity:0}],{duration:480});
   }
   const offer=s.supplyChoices?.find(c=>c.kind==='map');
   const key=s.keysFound>old.keysFound&&s.youId===old.youId;
   const card=s.pendingSearch?.uid!==old.pendingSearch?.uid&&s.pendingSearch||key&&{name:'Ключ',kind:'key'}||offer&&offer.uid!==old.supplyChoices?.find(c=>c.kind==='map')?.uid&&offer;
   if(!card){if(!s.pendingSearch&&!offer&&!key)dismiss();return}
   if($('#scene-speed').value==='off')return;
   dismiss();
   const duration=({fast:1150,normal:2050,film:2950})[$('#scene-speed').value]||2050;
   find.innerHTML='<canvas width="380" height="230" hidden></canvas><span><b>'+art42(card.kind)+esc(card.name)+'</b></span><small></small>';
   find.querySelector('small').textContent=key?'Ключи · '+s.keysFound+'/'+s.keysRequired:card.kind==='map'?'Потайной выход · З5':'Обыск · '+code(h.position);
   find.style.setProperty('--turn44',duration+'ms');find.hidden=false;
   if(!offer&&h.position&&s.pendingSearch){
     board.search42={id:h.position,at:performance.now()};
     board.find44={...board.search42,canvas:find.firstChild,duration};
   }
   if(s.pendingSearch&&s.pendingSearch.uid===card.uid){
     for(const [key,label] of [['keep-search','Взять'],['drop-search','Сбросить'],['','Скрыть']]){
       const b=document.createElement('button'),source=key&&$('#actions [data-action="'+key+'"]');
       b.textContent=key==='keep-search'&&/заменяемый/.test(source?.title)?'Заменить':label;b.title=source?.title||'Перейти к действиям';
       if(source&&/шум/.test(source.title)&&!/Без шума/.test(source.title))b.textContent+=' ▲';
       b.onclick=()=>{dismiss();if(key&&getState()?.pendingSearch?.uid===card.uid)$('#actions [data-action="'+key+'"]:enabled')?.click()};
       choose.append(b);
     }
     if(innerWidth<740&&!dock.hidden)dock.querySelector('[data-op=close]')?.click();
     choose.hidden=false;

   }
   if(choose.hidden)hideFind=setTimeout(dismiss,duration);

 }
 return {update,clear};
};
