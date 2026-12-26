'use strict';
(function(root){
 // Each pattern is driven by the public played-card announcement only.
 const glyphs={
   pursuit:['track',5],sense:['eye',1],frenzy:['slash',7],roar:['wave',5],
   stop:['bars',2],block:['bars',3],wild:['track',9],warning:['eye',3],
   methodical:['grid',4],threat:['slash',2],stalk:['track',3],fatal:['slash',1],
   fearTrail:['mist',7],scream:['wave',9],fleeting:['mist',3],vanish:['wave',3],soul:['mist',1]
 };
 function roleKey(s,p){
   if(!p||s.spectator)return null;
   if(p.role==='monster')return s.killerPosition?'killer':null;
   if(p.role!=='survivor'||!p.hp||p.escaped||!p.position)return null;
   if(s.crossroads&&p.controllerId!==s.controllerId)return null;
   return p.id;
 }
 function focus57(s,view){
   const hero=s.players.find(p=>p.id===s.youId);
   if(view==='shoulder')return roleKey(s,hero);
   const team=hero?.role==='survivor'&&!s.spectator&&!s.crossroads;
   const candidate=s.pendingAttack?.currentTargetId||s.movement?.piece||s.actingHeroId;
   if(team&&candidate&&candidate!=='killer'){
     const key=roleKey(s,s.players.find(h=>h.id===candidate));
     if(key)return key;
   }
   if(s.killerPosition&&(s.phase==='monster'||candidate==='killer'))return 'killer';
   return roleKey(s,hero);
 }
 function alerts57(a,s){
   if(!a||s.status!=='playing'||a.matchId!==s.matchId||a.controllerId!==s.controllerId||s.spectator||s.crossroads||
     !s.players.some(p=>p.id===s.youId&&p.role==='survivor'))return [];
   const team=s.players.filter(h=>h.role==='survivor'&&h.position);
   const before=h=>a.players.find(v=>v.id===h.id);
   const changes=[];
   for(const p of team){
     const old=before(p);
     if(!old)continue;
     const kind=!p.hp&&old.hp?'loss':p.hp&&!p.escaped&&p.inventory?.some(c=>!old.inventory?.some(d=>c.uid===d.uid))?'gift':
       p.hp&&old.position!==p.position?'meet':p.hp&&s.radio?.progress>a.radio?.progress&&p.acted&&!old.acted?'signal':'';
     if(kind)changes.push({kind,target:p.id,room:p.position});
   }
   const sound=s.noises?.find(n=>!a.noises?.some(m=>m.roomId===n.roomId&&m.round===n.round));
   if(sound)changes.push({kind:'noise',room:sound.roomId});
   return changes;
 }
 if(typeof module!=='undefined'){module.exports={focus57,alerts57,glyphs};return}
 const $=q=>document.querySelector(q);
 const motion=()=>!document.body.matches('.economy,.still-manor,.quiet50')&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&$('#scene-speed')?.value!=='off';
 function draw(canvas,kind,t){
   const c=canvas.getContext('2d'),[shape,count]=glyphs[kind]||['wave',4];
   c.clearRect(0,0,320,100);c.save();c.translate(160,50);
   c.strokeStyle=c.fillStyle=getComputedStyle(canvas).color;c.lineWidth=2;
   c.shadowColor=c.strokeStyle;c.shadowBlur=6;
   for(let j=0;j<count;j++){
     const v=(t+j/count)%1,x=count===1?0:((j+.5)/count-.5)*230;
     c.save();c.globalAlpha=.12+.8*Math.sin(v*Math.PI);
     c.beginPath();
     if(shape==='slash'){
       c.translate(x,0);c.rotate(-.43);
       c.moveTo(-2,-41);c.lineTo(5,30);c.lineTo(-5,47);c.closePath();c.fill();
     }else if(shape==='track'){
       c.ellipse(x,(j%2?1:-1)*10,10,5,.25,0,Math.PI*2);c.fill();
       c.fillRect(x-14,(j%2?1:-1)*10-4,4,7);
     }else if(shape==='eye'){
       c.translate(x,0);c.scale(1,.26+.74*Math.sin(t*Math.PI));
       c.moveTo(-36,0);c.quadraticCurveTo(0,-37,36,0);c.quadraticCurveTo(0,37,-36,0);c.stroke();
       c.beginPath();c.arc(8*Math.sin(t*5),0,11,0,Math.PI*2);c.fill();
     }else if(shape==='wave'){
       c.ellipse(0,0,14+114*v,6+42*v,0,0,Math.PI*2);c.stroke();
     }else if(shape==='bars'){
       c.rotate(j%2?.32:-.32);c.strokeRect(-80,-10+j*10,160*Math.min(1,t*5),10);
     }else if(shape==='grid'){
       c.strokeRect(x-24,-24,48,48);c.arc(x,0,17*v,0,Math.PI*2);c.stroke();
     }else{
       c.moveTo(x,42);c.bezierCurveTo(x-70,-10,x+65*Math.sin(v*6.28),23,x,-47);c.stroke();
       c.beginPath();c.arc(x,-40*v,3+6*v,0,Math.PI*2);c.fill();
     }
     c.restore();
   }
   c.restore();
 }
 root.install57=({getState,me,sound,toast,pending})=>{
   const board=$('#manor-map'),game=$('#game'),cards=window.WHISPER_CONTENT.cards;
   const skip=document.createElement('button');skip.id='skip57';skip.hidden=true;
   $('#map-frame').append(skip);
   const cue=document.createElement('aside');cue.id='cue57';cue.hidden=true;
   cue.innerHTML='<canvas width="320" height="100"></canvas><strong></strong>';
   document.body.append(cue);
   const pulse=document.createElement('div');pulse.id='pulse57';$('#map-frame').append(pulse);
   let raf=0,beat=0;
   function stop(){cancelAnimationFrame(raf);cue.hidden=true;board.reactions57=null;board.power57=null}
   function exit(){
     stop();board.camera51='wide';board.watch49=board.observe54=board.cut52=null;
     if($('#director51'))$('#director51').value='wide';
     if(board.orbit39)$('#reset39').click();
     board.classList.remove('shoulder57');skip.hidden=true;
   }
   skip.onclick=exit;
   board.choosing57=()=>!!pending()||board.classList.contains('holding57');
   game.addEventListener('dragstart',()=>board.classList.add('holding57'));
   const finish=()=>board.classList.remove('holding57');
   for(const event of ['dragend','drop','pointerup'])document.addEventListener(event,finish,true);
   function mode(){
     const s=getState();if(!s)return;
     const cam=board.camera51;
     board.subject57=focus57(s,cam);
     skip.hidden=!['shoulder','director'].includes(cam)||!board.orbit39;
     skip.textContent=cam==='director'?'Пропустить · к карте':'К общему виду';
     if(cam==='shoulder'&&!board.subject57){exit();toast('Выберите живого персонажа для камеры')}
   }
   document.addEventListener('change',e=>{if(e.target.id==='director51')mode()});
   $('#open39').addEventListener('click',mode);
   document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!skip.hidden&&!$('dialog[open]'))exit()});
   function clear(){stop();board.classList.remove('holding57');skip.hidden=true;board.classList.remove('shoulder57');pulse.hidden=true;board.subject57=null;beat=0}
   function update(a,s){
     if(s.status!=='playing'||s.paused||document.hidden){clear();return}
     mode();
     const h=me();
     const stress=h?.role==='survivor'&&h.hp&&!h.escaped&&!s.spectator?
       Math.min(3,(h.fear||0)+(h.hp===1?1:0)+(s.killerPosition&&s.killerPosition===h.position?2:0)):0;
     pulse.hidden=!stress||!motion()||!Number(window.fear44??55)||!!board.overview55;
     pulse.style.setProperty('--period57',(2.4-stress*.39)+'s');
     pulse.style.setProperty('--risk57',stress*(window.fear44??55)/420);
     if(stress>beat&&a?.matchId===s.matchId&&motion()&&Number(window.fear44??55)){
       sound.play('heartbeat');if(stress===3)sound.play('breath',.48);
     }
     beat=stress;
     if(!motion()||a?.status!=='playing'||a.matchId!==s.matchId||a.controllerId!==s.controllerId){stop();return}
     const fresh=s.log.filter(e=>!a.log.some(v=>v.id===e.id));
     const acts=alerts57(a,s);
     if(acts.length)board.reactions57={start:performance.now(),acts};
     const key=Object.keys(glyphs).find(k=>fresh.some(e=>e.text==='Убийца разыграл «'+cards[k]?.name+'».'));
     const power=s.killerLevel>a.killerLevel;
     if(!key&&!power)return;
     const theme=s.killerCharacter;
     cue.dataset.theme=theme;cue.hidden=false;
     cue.querySelector('strong').textContent=key?cards[key].name:s.killerName+' · уровень '+s.killerLevel;
     const start=performance.now(),ms=1350/(window.pace44||1);
     if(s.killerPosition)board.power57={start,ms,room:s.killerPosition};
     cancelAnimationFrame(raf);
     function animate(time){
       const t=Math.max(0,(time-start)/ms);
       if(t>=1||!motion()||document.hidden){cue.hidden=true;return}
       draw(cue.firstChild,key,t);cue.style.opacity=Math.min(1,t*8,(1-t)*5);
       raf=requestAnimationFrame(animate);
     }
     raf=requestAnimationFrame(animate);
   }
   document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();else if(getState()?.status==='playing')update(null,getState())});
   return {update,clear};
 };
})(typeof window==='undefined'?{}:window);
