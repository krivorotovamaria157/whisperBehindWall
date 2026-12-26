'use strict';
(function(root){
 function heat(report,round,who){
   const rooms=new Map();
   report.events.forEach((e,i)=>{
     if(round&&round!==e.round)return;
     const r=e.move&&report.routes[e.step-1];
     if(!r||(who&&r.id!==who))return;
     for(const id of r.route.slice(1)){
       if(!rooms.has(id))rooms.set(id,[]);
       rooms.get(id).push(i+1);
     }
   });
   return rooms;
 }
 function ammo(bag){
   const n=bag.filter(c=>c.kind==='ammo').length;
   return bag.some(c=>c.kind==='revolver')?n:null;
 }
 function forecast(s,h,route){
   if(h.role!=='survivor'||!route.length)return '';
   const bag=h.inventory||[],n=ammo(bag);
   const other=s.crossroads?[]:s.players.filter(p=>p.role==='survivor'&&p.id!==h.id&&p.hp&&!p.escaped&&p.position===route.at(-1));
   const parts=[];
   if(s.killerPosition&&route.slice(1).includes(s.killerPosition))parts.push('На пути виден убийца');
   if(n!==null)parts.push(n?'Револьвер готов · карт патронов '+n:'Револьвер без патронов');
   if(other.length)parts.push('Встреча · '+other.map(p=>p.characterName).join(', '));
   return parts.join(' · ');
 }
 if(typeof module!=='undefined'){module.exports={heat,ammo,forecast};return}
 const make=(parent,tag,label,cls)=>{
   const el=document.createElement(tag);if(cls)el.className=cls;
   if(label)el.textContent=label;parent.append(el);return el;
 };
 const room=id=>MANOR.rooms.find(r=>r.id===id);
 function board(parent){
   const div=make(parent,'div','','map58');
   for(const r of MANOR.rooms){
     const n=make(div,'button',r.code);n.dataset.site58=r.id;
     n.style.left=r.x*100+'%';n.style.top=r.y*100+'%';n.title=r.name;
   }
   return div;
 }
 function review(parent,report,seek){
   const panel=document.createElement('details');parent.after(panel);panel.id='review58';
   make(panel,'summary','Карта перемещений по раундам');
   const round=make(panel,'select'),actor=make(panel,'select');
   round.setAttribute('aria-label','Раунд на карте');actor.setAttribute('aria-label','Персонаж на карте');
   round.add(new Option('Все раунды',''));
   for(const r of new Set(report.events.map(e=>e.round)))round.add(new Option('Раунд '+r,r));
   actor.add(new Option('Все участники',''));
   for(const h of report.actors)actor.add(new Option(h.name,h.id));
   const map=board(panel),info=make(panel,'p'),list=make(panel,'div');
   function redraw(){
     const hits=heat(report,+round.value,actor.value),max=Math.max(1,...Array.from(hits.values(),x=>x.length));
     info.textContent=hits.size?'Число входов в комнату. Нажмите для перехода к эпизоду.':'В этом отрезке переходов нет.';
     for(const b of map.children){
       const id=b.dataset.site58,all=hits.get(id)||[];
       b.disabled=!all.length;b.style.backgroundColor='rgba(178,69,32,'+(.15+.84*all.length/max)+')';
       b.textContent=room(id).code+(all.length?' · '+all.length:'');
       let i=0;
       b.onclick=()=>{
         const step=all[i++%all.length];seek(step);
         info.textContent=room(id).name+' · Р'+report.events[step-1].round+' · вход '+((i-1)%all.length+1)+' из '+all.length;
       };
     }
     list.replaceChildren();
     report.events.forEach((e,i)=>{
       if(!e.review||round.value&&+round.value!==e.round||actor.value&&actor.value!==e.review.hero)return;
       make(list,'button','Р'+e.round+' · '+e.review.text).onclick=()=>seek(i+1);
     });
   }
   round.onchange=actor.onchange=redraw;redraw();
 }
 function plan(parent,s,h,id,route,emit,toast,movePath){
   const panel=make(parent,'details','','plan58');
   make(panel,'summary','Нарисовать путь и подать сигнал');
   const map=board(panel),summary=make(panel,'small');
   let path=route.slice();
   function draw(){
     map.querySelector('svg')?.remove();
     const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),line=document.createElementNS(ns,'polyline');
     svg.setAttribute('viewBox','0 0 413 320');
     line.setAttribute('points',path.map(k=>[room(k).x*413,room(k).y*320].join(',')).join(' '));
     svg.append(line);map.prepend(svg);
     summary.textContent='Личный план · '+path.map(k=>room(k).code).join(' → ');
     for(const b of map.querySelectorAll('button')){
       const k=b.dataset.site58;b.classList.toggle('on58',path.includes(k));
       b.onclick=()=>{
         const next=movePath(path.at(-1),k,15);
         if(!next.length)return toast('Путь перекрыт');
         if(path.length+next.length>33)return toast('Сократите маршрут');
         path.push(...next.slice(1));draw();
       };
     }
   }
   draw();
   make(panel,'button','Сначала').onclick=()=>{path=[h.position];draw()};
   make(panel,'button','Шаг назад').onclick=()=>{if(path.length>1)path.pop();draw()};
   if(s.paused||!s.players.some(p=>p.role==='survivor'&&p.controllerId!==s.controllerId&&p.connected))return;
   const send=async(intent,item)=>{
     const result=await emit('map-ping',{intent,item,room:path.at(-1)});
     toast(result.ok?'Сигнал отправлен · '+room(path.at(-1)).code:result.error);
   };
   make(panel,'small','Союзники увидят только метку в конце пути');
   make(panel,'button','Опасность').onclick=()=>send('danger');
   make(panel,'button','Встречаемся').onclick=()=>send('meet');
   for(const p of s.players.filter(p=>p.role==='survivor'&&p.controllerId!==s.controllerId&&p.hp&&!p.escaped))
     for(const c of p.inventory||[])if(c.uid)make(panel,'button','Запросить · '+c.name+' ('+p.characterName+')').onclick=()=>send('request',c.uid);
 }
 function finale(el,s,theme){
   const cast=make(el,'div','','cast58');
   cast.dataset.tone=theme;
   for(const p of s.players.filter(p=>p.role==='survivor')){
     const n=make(cast,'span',(p.characterName||p.name||'Герой').split(' ')[0]+' · '+(p.escaped?'вышел':p.hp?'в живых':'погиб'));
     n.classList.toggle('lost58',!p.hp&&!p.escaped);
   }
 }
 root.table58={ammo,forecast,review,plan,finale};
})(globalThis);
