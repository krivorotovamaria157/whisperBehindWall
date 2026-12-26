'use strict';
(function(root){
 function distribution(n,need){
   let counts=[1];
   for(let i=0;i<n;i++){
     const next=Array(counts.length+2).fill(0);
     counts.forEach((v,j)=>{for(let k=0;k<3;k++)next[j+k]+=v});
     counts=next;
   }
   return counts.map((count,i)=>({sum:i,count,win:i>=need}));
 }
 function chapters(report,actor,category){
   const finds=new Map((report.outcome?.finds||[]).map(f=>[f.event50,f]));
   return report.events.flatMap((e,i)=>{
     const route=e.move?report.routes[e.step-1]:null,find=finds.get(i);
     const type=e.combat?'fight':route?'move':e.review||find||e.spent36?'choice':'event';
     if(category&&category!==type)return [];
     const hero=report.actors.find(a=>a.name===e.combat?.target);
     const ids=[route?.id,hero?.id,e.review?.hero,find?.hero,e.user37,e.combat?'killer':null];
     if(actor&&!ids.includes(actor))return [];
     return [{e,i,route,find,type}];
   });
 }
 function survey(s,hunter){
   if(s.spectator)return [];
   const own=s.players.filter(p=>hunter?p.role==='monster':p.role==='survivor'&&(!s.crossroads||p.controllerId===s.controllerId));
   const rooms=own.map(p=>p.position).filter(Boolean);
   const m=s.movement;
   if(m&&(hunter?m.piece==='killer':own.some(p=>p.id===m.piece)))rooms.push(...m.route);
   return rooms;
 }
 function watchTarget(s,hunter){
   if(!s||s.status!=='playing'||s.paused||s.spectator||hunter)return null;
   const id=s.pendingAttack?.currentTargetId||s.movement?.piece||(s.phase==='monster'?'killer':s.actingHeroId);
   if(!id||s.controlledIds?.includes(id))return null;
   if(id==='killer'?!s.killerPosition:s.crossroads)return null;
   const actor=s.players.find(h=>id==='killer'?h.role==='monster':h.id===id);
   return actor?.position?id:null;
 }
 if(typeof module!=='undefined'){module.exports={distribution,chapters,survey,watchTarget};return}
 const $=sel=>document.querySelector(sel);
 const make=(parent,tag,id,label)=>{
   const el=document.createElement(tag);if(id)el.id=id;if(label)el.textContent=label;parent.append(el);return el;
 };
 const room=id=>MANOR.rooms.find(r=>r.id===id);
 const routeText=ids=>ids.map(id=>room(id)?.code||'?').join(' → ');
 root.odds54=(frame,n,need)=>{
   const rows=distribution(n,need),peak=Math.max(...rows.map(r=>r.count));
   const plot=make(frame,'div','odds54');
   plot.setAttribute('aria-label','Вероятность суммы на кубиках. Галочка означает успешную защиту.');
   rows.forEach(r=>{
     const mark=make(plot,'span','',(r.win?'✓ ':'')+r.sum);
     mark.dataset.success=r.win;
     mark.style.setProperty('--chance',100*r.count/peak+'%');
     mark.title='Сумма '+r.sum+' · '+(100*r.count/3**n).toFixed(1)+'% · '+(r.win?'защита':'попадание');
   });
 };
 root.chapters54=(details,r,seek)=>{
   const box=make(details,'section','chapters54');
   make(box,'h3','','Разбор по эпизодам');
   const actor=make(box,'select','actor54'),kind=make(box,'select','kind54');
   actor.setAttribute('aria-label','Участник');kind.setAttribute('aria-label','Тип эпизода');
   actor.add(new Option('Все участники',''));
   for(const a of r.actors)actor.add(new Option(a.name,a.id));
   for(const [id,title] of Object.entries({'':'Все события',fight:'Столкновения',move:'Маршруты',choice:'Решения'}))kind.add(new Option(title,id));
   const range=make(box,'input','step54');range.type='range';range.min=0;range.setAttribute('aria-label','Эпизод');
   const out=make(box,'output','moment54');
   const prev=make(box,'button','','← Назад'),jump=make(box,'button','jump54','К этому моменту'),next=make(box,'button','','Далее →');
   let rows;
   function show(){
     const j=+range.value,row=rows[j];prev.disabled=!j;next.disabled=j>=rows.length-1;
     range.disabled=jump.disabled=!row;
     if(!row){out.textContent='Участник не отмечен в таких эпизодах.';return}
     const {e,route,find}=row,c=e.combat;
     const extra=c?'Кубики '+(c.dice.join(' + ')||0)+' · бонусы +'+(c.itemBonus+c.trapBonus)+' · '+c.total+' против '+c.strength+' · '+(c.defended?'защита успешна':'защита пробита'):
       route?routeText(route.route):find?find.name+' · '+(find.kept?'взято':'оставлено'):e.review?.text||e.spent36||'';
     out.textContent=(j+1)+' / '+rows.length+'   ·   Раунд '+e.round+'\n'+e.text+(extra?'\n'+extra:'');
   }
   actor.onchange=kind.onchange=()=>{rows=chapters(r,actor.value,kind.value);range.max=Math.max(0,rows.length-1);range.value=0;show()};
   range.oninput=show;prev.onclick=()=>{range.stepDown();show()};next.onclick=()=>{range.stepUp();show()};
   jump.onclick=()=>{seek(rows[+range.value].i+1);$('#route-film')?.scrollIntoView({block:'nearest'})};
   actor.onchange();
 };
 root.install54=({getState,me,isMonster,walkFrames,movePath,reachableRooms,canAct,pending,socket,emit,toast})=>{
   const board=$('#manor-map'),drawer=$('#drawer53');
   const prefs=make(drawer,'button','prefs54','Эффекты и камера');
   const options=make(document.body,'dialog','opts54');
   options.innerHTML='<button data-close>Закрыть ×</button><h2>Особняк</h2>';
   options.querySelector('button').onclick=()=>options.close();
   prefs.onclick=()=>options.showModal();
   const toggles={};
   for(const [key,label] of Object.entries({fog:'Сумрак в непосещённых комнатах',ghost:'Предпросмотр пути',house:'Необъяснимые события',film:'Камера чужого хода'})){
     const line=make(options,'label'),input=toggles[key]=make(line,'input');
     input.type='checkbox';input.id=key+'54';input.checked=(localStorage.getItem('table54-'+key)??(key==='film'?'off':'on'))==='on';
     line.append(' '+label);
     input.onchange=()=>{localStorage.setItem('table54-'+key,input.checked?'on':'off');refresh();stopGhost();if(key==='film'){
       if(input.checked&&!board.orbit39)$('#open39')?.click();
       director(getState());
     }};
   }
   make(options,'small','','Сумрак не меняет правила видимости. Камера чужого хода работает в режиме 3D и показывает только доступные вам действия.');
   const seen=new Set();
   const motion=()=>!document.body.matches('.economy,.quiet50,.still-manor')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&$('#scene-speed')?.value!=='off';
   function refresh(){
     board.haunt54=toggles.house.checked&&motion();
     for(const el of board.querySelectorAll('.map-room'))el.classList.toggle('dim54',toggles.fog.checked&&getState()?.status==='playing'&&!getState().spectator&&!seen.has(el.dataset.room));
   }
   let frame,source;
   function stopGhost(){cancelAnimationFrame(frame);source=null;$('#path54')?.remove()}
   function preview(el){
     const s=getState(),hero=me(),id=el?.dataset.room||el?.dataset.place;
     if(!id||el===source||!hero||s?.status!=='playing'||s.paused||s.spectator||!toggles.ghost.checked||!canAct()||
        pending()&&pending().type!=='move'||!reachableRooms().includes(id))return;
     const path=movePath(hero.position,id,3,isMonster());
     if(path.length<2)return;
     const center=id=>[room(id).x*413,room(id).y*320];
     const walk=walkFrames(path,center(path[0]),center(id),1,1,[]);
     if(!walk)return;
     stopGhost();source=el;
     const ghost=make(board,'span','path54');ghost.setAttribute('aria-hidden','true');
     ghost.innerHTML=window.photo40(hero.character);
     const line=make(ghost,'small','',routeText(path));
     const points=walk.points,lengths=[0];
     for(let i=1;i<points.length;i++)lengths.push(lengths[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));
     const start=performance.now();
     function draw(now){
       if(!el.isConnected||!ghost.isConnected||getState()?.paused)return stopGhost();
       const u=motion()?Math.min(1,(now-start)/Math.max(420,walk.duration)):1;
       const at=u*lengths.at(-1),i=Math.max(1,lengths.findIndex(d=>d>=at));
       const v=(at-lengths[i-1])/(lengths[i]-lengths[i-1]||1);
       let [x,y]=points[i-1].map((p,j)=>p+(points[i][j]-p)*v);
       if(board.orbit39&&board.project54)[x,y]=board.project54(x,y,6);
       ghost.style.left=x/4.13+'%';ghost.style.top=y/3.2+'%';line.hidden=u<1;
       if(u<1||board.orbit39&&motion())frame=requestAnimationFrame(draw);
     }
     frame=requestAnimationFrame(draw);
   }
   for(const type of ['pointerover','focusin'])board.addEventListener(type,e=>preview(e.target.closest('.map-room,#layer39.orbit [data-place].can39')));
   for(const type of ['pointerout','focusout'])board.addEventListener(type,e=>{if(source&&!source.contains(e.relatedTarget))stopGhost()});
   board.addEventListener('pointerdown',stopGhost,true);
   function director(s){
     board.observe54=toggles.film.checked&&motion()?watchTarget(s,isMonster()):null;
   }
   const tasks={search:'Обыск',repair:'Ремонт',meet:'Встреча',move:'Переход',escape:'Побег'};
   function plans(){
     const s=getState(),list=$('#list54');if(!list||!s?.plans47||isMonster()||s.crossroads||s.spectator)return;
     list.replaceChildren();
     for(const p of s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped)){
       const task=s.plans47[p.id]?.find(t=>t.round===s.round);
       make(list,'p','',p.characterName+' · '+(task?tasks[task.task]+' · '+room(task.room).name:'без задачи'));
     }
   }
   socket.on('plan47',()=>queueMicrotask(plans));
   root.plan54=panel=>{
     const s=getState(),h=me();if(!s?.plans47||isMonster()||s.crossroads||s.spectator||!h)return;
     const box=make(panel,'section','plan54');make(box,'h3','','Задачи на этот раунд');make(box,'div','list54');plans();
     const select=make(box,'select','task54');select.setAttribute('aria-label','Моя задача');
     select.add(new Option('Снять задачу',''));
     for(const [id,label] of Object.entries(tasks))select.add(new Option(label,id));
     const loc=make(box,'select','loc54');loc.setAttribute('aria-label','Цель');
     select.onchange=()=>{
       loc.replaceChildren();loc.hidden=!select.value;
       for(const r of MANOR.rooms)if(select.value==='repair'?r.id===MANOR.radio:select.value!=='search'||r.search)loc.add(new Option(r.name,r.id));
     };
     const old=s.plans47[h.id]?.find(t=>t.round===s.round);
     select.value=old?.task||'move';select.onchange();loc.value=old?.room||h.position;if(!loc.value)loc.selectedIndex=0;
     make(box,'button','save54','Подтвердить · '+h.characterName).onclick=async()=>{
       const current=getState();if(current?.round!==s.round||current?.matchId!==s.matchId||current?.youId!==h.id)return toast('Обновите схему');
       const steps=[{task:select.value,room:loc.value||h.position},...[1,2].map(n=>current.plans47[h.id]?.find(t=>t.round===s.round+n)||{task:'',room:h.position})];
       const res=await emit('plan47',{matchId:s.matchId,hero:h.id,round:s.round,steps});
       if(!res.ok)toast(res.error);
     };
   };
   function clear(){if(getState()?.status!=='ended')$('#final54')?.remove();stopGhost();seen.clear();board.observe54=null;board.find54=null;board.repair54=null;options.close();board.querySelectorAll('.dim54').forEach(el=>el.classList.remove('dim54'))}
   function update(before,s){
     if(s.status!=='playing'){
       clear();
       const victim=s.status==='ended'&&s.winner==='monster'&&s.players.find(h=>h.role==='survivor'&&h.hp===0&&before?.players.some(p=>p.id===h.id&&p.hp>0));
       if(victim&&motion()&&$('#use-volume')?.checked&&before.status==='playing'&&before.matchId===s.matchId){
         const canvas=make($('#ending'),'canvas','final54');
         canvas.width=568;canvas.height=440;canvas.setAttribute('aria-hidden','true');
         const duration=2850/(window.pace44||1);
         board.dispatchEvent(new CustomEvent('duel33',{detail:{canvas,hero:victim.character,killer:s.killerCharacter,room:victim.position,fallen:true,defended:false,duration,weapon:''}}));
         setTimeout(()=>canvas.remove(),duration+250);
       }
       return;
     }
     if(before?.matchId!==s.matchId||s.controllerId!==before?.controllerId||s.status!==before?.status)clear();
     stopGhost();survey(s,isMonster()).forEach(id=>seen.add(id));refresh();director(s);plans();
     if(!motion()||s.paused||before?.status!=='playing'||s.matchId!==before.matchId)return;
     if(!isMonster()&&s.pendingSearch&&s.pendingSearch.uid!==before.pendingSearch?.uid&&me()?.position){
       board.find54={room:me().position,start:performance.now(),ms:1400/(window.pace44||1)};
       $('#actions .item-card')?.classList.add('found54');
     }else if(!s.pendingSearch)board.find54=null;
     if(s.radio?.progress!=null&&before.radio?.progress!=null&&s.radio.progress>before.radio.progress)
       board.repair54={start:performance.now(),ms:2100/(window.pace44||1)};
   }
   return {update,clear};
 };
})(typeof window==='undefined'?{}:window);
