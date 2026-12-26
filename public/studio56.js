'use strict';
(function(root){
 function plan56(h,dest,path){
   const route=path(h.position,dest,15);
   const stride=h.character==='william'?3:2;
   return {route,stride,turns:route.length?Math.ceil((route.length-1)/stride):null};
 }
 function transfers56(a,b){
   if(!a||!b||a.matchId!==b.matchId||a.controllerId!==b.controllerId||
     a.status!=='playing'||b.status!=='playing'||a.spectator||b.spectator||a.crossroads!==b.crossroads)return [];
   function bags(s){
     if(!s.players.some(h=>h.role==='survivor'&&h.controllerId===s.controllerId))return new Map();
     return new Map(s.players.filter(h=>h.role==='survivor'&&(!s.crossroads||h.controllerId===s.controllerId))
       .flatMap(h=>(h.inventory||[]).filter(c=>c.uid).map(c=>[c.uid,{id:h.id,card:c}])));
   }
   const old=bags(a),next=bags(b),changes=[];
   for(const uid of new Set([...old.keys(),...next.keys()])){
     const start=old.get(uid),end=next.get(uid);
     if(start?.id!==end?.id)changes.push({from:start?.id,to:end?.id,card:(end||start).card});
   }
   return changes;
 }
 function floor56(room){
   if(!room)return '';
   if(room.startsWith('z')&&room!=='z3')return 'grass';
   if(['s3','s2','k1','k2'].includes(room))return 'stone';
   return 'wood';
 }
 if(typeof module!=='undefined'){module.exports={plan56,transfers56,floor56};return}
 root.floor56=floor56;
 const $=q=>document.querySelector(q);
 function add(parent,tag,id,label){
   const n=document.createElement(tag);if(id)n.id=id;
   if(label)n.textContent=label;parent.append(n);return n;
 }
 root.install56=({getState,me,emit,movePath,roomById,toast})=>{
   const board=$('#manor-map'),game=$('#game');
   const profiles=add($('#opts54'),'label','','Графика и частота кадров');
   const select=add(profiles,'select','preset56');
   const modes=[['','Текущие настройки'],['low','Производительность'],['auto','Баланс'],['high','Кинематографический']];
   for(const [key,name] of modes)select.add(new Option(name,key));
   const hint=add(profiles,'small','hint56');
   function sync(){
     const q=$('#quality22').value;select.options[0].disabled=true;
     select.value=board.dataset.fps38==='60'?q:'';
     if(select.selectedIndex<0)select.value='';
     hint.textContent=({low:'Меньше частиц и теней',auto:'Детализация подстраивается под нагрузку',high:'Чёткие текстуры, тени и освещение'})[select.value]||'Детальные настройки доступны в меню графики';
   }
   select.onchange=()=>{
     if(!select.value){sync();return}
     const q=$('#quality22');q.value=select.value;
     if(q.value==='auto'){
       const adapt=$('#auto21');adapt.disabled=false;if(!adapt.checked)adapt.click();
     }
     q.dispatchEvent(new Event('input',{bubbles:true}));q.dispatchEvent(new Event('change',{bubbles:true}));
     board.dataset.fps38='60';localStorage.setItem('fps38','60');
     if($('#fps38'))$('#fps38').value='60';
     sync();
   };
   document.addEventListener('change',e=>{if(['quality22','fps38'].includes(e.target.id))sync()});
   $('#prefs54').addEventListener('click',sync);sync();
   const minimal=add($('#drawer53'),'button','minimal56');
   function clean(on){
     game.classList.toggle('clean56',on);
     minimal.textContent=on?'Вернуть панели':'Компактный стол';
     minimal.setAttribute('aria-pressed',String(on));
     window.dispatchEvent(new Event('resize'));
   }
   minimal.onclick=()=>{clean(!game.classList.contains('clean56'));localStorage.setItem('clean56',minimal.getAttribute('aria-pressed'))};
   clean(localStorage.getItem('clean56')==='true');
   root.journey56=(info,h,id)=>{
     const s=getState(),hero=me();
     if(!hero||s.spectator||s.crossroads||hero.role!=='survivor'||h.role!=='survivor'||!h.position||h.escaped||!h.hp)return;
     const {route,stride,turns}=plan56(h,id,movePath);
     const box=add(info,'section','journey56');
     add(box,'b','',h.characterName.split(' ')[0]+' · '+(turns===null?'Путь перекрыт':turns?'Перемещений до цели — '+turns:'Уже здесь'));
     if(turns!==null)window.table58.plan(box,s,h,id,route,emit,toast,movePath);
     if(!turns)return;
     const map=add(box,'div','steps56');
     for(const [i,r] of route.entries()){
       const n=add(map,'span','',roomById(r).code);
       n.title=roomById(r).name;
       if(i&&i%stride===0&&i!==route.length-1)n.className='stop56';
       if(s.killerPosition===r)n.classList.add('risk56');
     }
     const next=roomById(route[Math.min(route.length-1,stride)]);
     add(box,'small','','Первый переход — '+next.code+' · '+next.name+'. '+(h.acted?'Основное действие потрачено. ':'')+
       (route.includes(s.killerPosition)?'На пути убийца. ':'')+'Расчёт без предметов и тайных ходов.');
     if(h.controllerId!==hero.controllerId&&h.connected&&!s.paused){
       const send=add(box,'button','share56','Предложить маршрут');
       send.onclick=async()=>{
         send.disabled=true;
         const r=await emit('propose53',{from:hero.id,to:h.id,kind:'route',room:id,matchId:s.matchId});
         if(r.ok){$('#sheet55').close();toast('Маршрут отправлен союзнику')}
         else{send.disabled=false;add(box,'small','',r.error||'Маршрут недоступен')}
       };
     }
   };
   const clear=()=>document.querySelectorAll('.flight56').forEach(n=>n.remove());
   function update(a,s){
     game.classList.toggle('needs56',!!(s.pendingAttack||s.pendingSearch||s.pendingHandDiscard||s.pendingRevealTarget||s.awaitingAmulet||s.phase!=='survivors'||me()?.role==='monster'));
     if(s.spectator||s.crossroads!==a?.crossroads){clear();return}
     if(!a||s.status!=='playing'||a.matchId!==s.matchId||a.controllerId!==s.controllerId||s.paused){clear();return}
     if(document.hidden||document.querySelector('dialog[open]')||document.body.matches('.economy,.quiet50,.still-manor')||
       matchMedia('(prefers-reduced-motion:reduce)').matches)return;
     const changes=transfers56(a,s);
     if(!changes.length)return;
     clear();
     const center=id=>{
       const seat=[...document.querySelectorAll('#seats33 [data-seat33]')].find(n=>n.dataset.seat33===id);
       const rect=seat?.getBoundingClientRect();
       return rect?.width?[rect.left+rect.width/2,rect.top+rect.height/2]:[innerWidth*.5,innerHeight*.66];
     };
     changes.slice(0,3).forEach(({from,to,card},i)=>{
       const start=from?center(from):[innerWidth*.3,innerHeight*.86],end=to?center(to):[innerWidth*.73,innerHeight*.86];
       const tile=add(document.body,'div');tile.className='flight56';tile.setAttribute('aria-hidden','true');
       const front=add(tile,'div');front.innerHTML=window.art49(card.kind);add(front,'b','',card.name);
       const back=add(tile,'div','','✦');back.className='back56';
       const at=([x,y],turn,angle,k)=>'perspective(650px) translate('+x+'px,'+y+'px) rotateZ('+angle+'deg) rotateY('+turn+'deg) scale('+k+')';
       const clip=tile.animate([{opacity:0,transform:at(start,from?0:180,-14,.25)},
         {opacity:1,transform:at([innerWidth*.47,innerHeight*.45],0,-4,1),offset:.42},
         {opacity:1,transform:at([innerWidth*.53,innerHeight*.44],0,3,1),offset:.64},
         {opacity:0,transform:at(end,to?0:180,14,.32)}],
         {duration:980/(window.pace44||1),delay:i*180,fill:'both',easing:'ease-in-out'});
       clip.onfinish=clip.oncancel=()=>tile.remove();
     });
   }
   return {update,clear};
 };
})(typeof window==='undefined'?{}:window);
