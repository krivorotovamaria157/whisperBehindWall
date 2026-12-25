'use strict';
const cast40=['anna','william','marco','sofia','johnson','butcher','maniac','ghost'];
function profile40(games,name){
 const out={games:0,wins:0,shared:0,guards:0,attempts:0,finds:0,heals:0,gifts:0,damage:0,roster:{}};
 for(const g of games){
   if(g.profile!==name||!g.mine?.length||!g.report?.actors||/покинул партию|присуждена противоположной/i.test(g.endReason))continue;
   const side=g.mine.includes('killer')?'monster':'survivors';
   out.games++;if(g.winner===side)out.wins++;
   if(g.winner==='shared')out.shared++;
   for(const a of g.report.actors.filter(a=>g.mine.includes(a.id))){
     out.roster[a.name]=(out.roster[a.name]||0)+1;
     for(const k of ['finds','heals','gifts'])out[k]+=a[k]||0;
     out.damage+=a.damageDealt||0;
     if(side==='survivors')for(const e of g.report.events||[])if(e.combat?.target===a.name){
       out.attempts++;if(e.combat.defended)out.guards++;
     }
   }
 }
 out.favorite=Object.entries(out.roster).sort((a,b)=>b[1]-a[1])[0]?.[0]||'—';
 return out;
}
function cuts40(report){
 const events=report.events;
 return events.map((e,i)=>({i,score:i===events.length-1?20:e.combat?8:/radio|repair|wound|key|axe|heal|plan/.test(e.cue)?5:e.move?2:0}))
   .filter(v=>v.score).sort((a,b)=>b.score-a.score||b.i-a.i).slice(0,10).sort((a,b)=>a.i-b.i).map(v=>v.i);
}
function way40(route,manor){
 const points=[];
 for(const [i,id] of route.entries()){
   const room=manor.rooms.find(r=>r.id===id);if(!room)return [];
   if(i){
     const gate=manor.doorMarks[[route[i-1],id].sort().join('|')];
     if(!gate)return [];
     points.push(gate.slice(0,2));
   }
   points.push([room.x*413,room.y*320]);
 }
 return points;
}
if(typeof module!=='undefined')module.exports={profile40,cuts40,way40};
else {
 const $=q=>document.querySelector(q);
 const art=new Image();art.src='/assets/portraits40.webp';
 const portrait=(ctx,id,x,y,size)=>{
   const i=cast40.indexOf(id);if(i<0||!art.naturalWidth)return;
   const w=art.naturalWidth/4,h=art.naturalHeight/2;
   ctx.drawImage(art,(i%4)*w+2,Math.floor(i/4)*h+2,w-4,h-4,x,y,size,size);
 };
 window.photo40=id=>{
   const i=cast40.indexOf(id);
   return '<span class="photo40" aria-hidden="true" style="background-position:'+((i%4)*100/3)+'% '+(i<4?0:100)+'%"></span>';
 };
 function openRadio(e){
   if(!e.target.closest('[data-open40]')||e.type==='keydown'&&!['Enter',' '].includes(e.key))return;
   e.preventDefault();e.stopPropagation();$('#receiver22')?.click();
 }
 document.addEventListener('click',openRadio,true);document.addEventListener('keydown',openRadio,true);
 const journal=document.createElement('dialog');journal.id='profile40';document.body.append(journal);
 function stats(){
   let list=[];try{list=JSON.parse(localStorage.getItem('whisper-archive-v1')||'[]')}catch{}
   const names=[...new Set(list.map(g=>g.profile).filter(Boolean))];
   journal.innerHTML='<header><b>Досье игрока</b><button>Закрыть</button></header><select aria-label="Имя игрока"></select><section></section><small>На этом устройстве хранятся до 30 последних партий. Тренировки и выход из игры исключены. Передачи учитываются с этого обновления.</small>';
   const pick=journal.querySelector('select');
   names.forEach(name=>pick.add(new Option(name,name)));
   pick.hidden=!names.length;
   pick.onchange=()=>{
     const d=profile40(list,pick.value),area=journal.querySelector('section');
     if(!d.games){area.textContent='После первой полной партии здесь появятся результаты.';return}
     area.replaceChildren();
     for(const [key,value] of [['Сыграно',d.games],['Победы',d.wins+' · '+Math.round(100*d.wins/d.games)+'%'],['Совместные',d.shared],['Чаще всего',d.favorite],['Отражено атак',d.attempts?d.guards+' из '+d.attempts+' · '+Math.round(100*d.guards/d.attempts)+'%':'—'],['Поиски',d.finds],['Лечение других',d.heals],['Передано вещей',d.gifts],['Урон за убийцу',d.damage]]){
       const row=document.createElement('p'),n=document.createElement('strong');row.textContent=key;n.textContent=value;row.append(n);area.append(row);
     }
   };pick.onchange();
   journal.querySelector('button').onclick=()=>journal.close();journal.showModal();
 }
 for(const ref of ['#archive','#end-archive']){
   const b=document.createElement('button');b.textContent='Моя статистика';b.className='stats40';b.onclick=stats;$(ref).after(b);
 }
 const clip=document.createElement('dialog');clip.id='movie40';document.body.append(clip);
 clip.innerHTML='<header><b>Хроника ночи</b><button id="close40">Закрыть</button></header><canvas width="960" height="540"></canvas><footer><button id="again40">Сначала</button><button id="save40">Записать видео</button><output></output></footer><small><label><input id="fx46" type="checkbox" checked> Игровые звуки в видео</label> После финала в ней видны обе стороны. Во время записи оставьте вкладку открытой.</small>';
 const canvas=clip.querySelector('canvas'),ctx=canvas.getContext('2d'),status=clip.querySelector('output');
 const map=new Image();map.src='/assets/estate.png';
 let raf=0,record,stream,session=0,url,audio46,run46=0;
 async function soundtrack46(track){
   const ac=new AudioContext(),out=ac.createMediaStreamDestination();audio46=ac;
   await ac.resume();
   const soundNames=['step34-wood','drawer35','blade35','key35','swap35'];
   const clips=await Promise.all(soundNames.map(async name=>{
     const response=await fetch('/assets/'+name+'.wav');
     return ac.decodeAudioData(await response.arrayBuffer());
   }));
   if(ac!==audio46)return;
   // Keep the audio graph rendering during gaps between effects. Only the movie bus is recorded.
   const wind=ac.createBufferSource(),low=ac.createBiquadFilter(),air=ac.createGain();
   const buffer=ac.createBuffer(1,ac.sampleRate*5,ac.sampleRate),samples=buffer.getChannelData(0);
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
   wind.buffer=buffer;wind.loop=true;low.frequency.value=420;air.gain.value=.052;
   wind.connect(low).connect(air).connect(out);wind.start();
   track.addTrack(out.stream.getAudioTracks()[0]);
   return (kind,e,room)=>{
     const play=(n,dt,rate,gain)=>{
       const src=ac.createBufferSource(),volume=ac.createGain(),pan=ac.createStereoPanner();
       src.buffer=clips[n];src.playbackRate.value=rate;volume.gain.value=gain;
       pan.pan.value=(room?.x??.5)-.5;src.connect(volume).connect(pan).connect(out);
       src.start(ac.currentTime+dt);
     };
     play(4,0,.82,.39);
     if(kind==='intro'||kind==='stats')play(3,.45,.72,.4);
     else if(e.combat){play(2,.31,.89,.53);play(0,.68,.67,.5);if(e.combat.defended)play(3,.73,1.35,.33)}
     else if(e.move)for(let i=0;i<4;i++)play(0,.25+i*.36,.87+i*.04,.48);
     else if(e.cue==='key'||e.cue==='repair')play(3,.33,1,.6);
     else play(1,.17,.89,.41);
   };
 }
 function release(){
   run46++;audio46?.close().catch(()=>{});audio46=null;cancelAnimationFrame(raf);
   if(record?.state==='recording')record.stop();
   stream?.getTracks().forEach(t=>t.stop());
   stream=record=null;
   if(url){URL.revokeObjectURL(url);url=null}
   $('#movie40 a')?.remove();
 }
 $('#close40').onclick=()=>clip.close();
 clip.onclose=()=>{session++;release()};
 function film(report,frames,director=false){
   const beats=director?story46.movie(report):null;
   const cuts=director?beats.map(b=>b.at):cuts40(report);if(!cuts.length)return;
   const take=++session;
   const save=$('#save40'),again=$('#again40');
   const mime=window.MediaRecorder&&['video/webm;codecs=vp8,opus','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
   const can=!!(mime&&canvas.captureStream);
   save.hidden=!can;
   async function run(write){
     release();again.disabled=save.disabled=write;
     const seq=run46;let cue,previous=-1;
     const audio=$('#fx46');audio.disabled=write;
     if(write){
       const chunks=[];
       try{
         stream=canvas.captureStream(24);
         if(audio.checked){
           status.textContent='Подготовка звука…';
           try{cue=await soundtrack46(stream)}catch{
             if(seq!==run46)return;
             release();again.disabled=save.disabled=audio.disabled=false;status.textContent='Звук недоступен. Повторите без звука.';return;
           }
           if(seq!==run46)return;
         }
         record=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:3400000});
         record.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
         record.onstop=()=>{
           if(take!==session||seq!==run46)return;
           audio.disabled=false;audio46?.close().catch(()=>{});audio46=null;
           stream?.getTracks().forEach(t=>t.stop());again.disabled=save.disabled=false;
           if(!chunks.length){status.textContent='Не удалось записать видео';return}
           url=URL.createObjectURL(new Blob(chunks,{type:mime}));
           const link=document.createElement('a');link.href=url;link.download='whisper-'+Date.now()+(mime.includes('mp4')?'.mp4':'.webm');link.textContent='Скачать видео';
           status.replaceChildren(link);
         };
         record.start();
       }catch{release();again.disabled=save.disabled=audio.disabled=false;status.textContent='Браузер не поддерживает запись';return}
     }
     const start=performance.now(),duration=director?beats[0].ms:2200;
     function draw(now){
       if(!clip.open||session!==take)return;
       const t=Math.max(0,(now-start)/duration),index=Math.min(cuts.length-1,Math.floor(t)),p=Math.min(1,t-index);
       const i=cuts[index],e=report.events[i],frame=frames[i],route=e.move&&report.routes[e.step-1];
       const hero=report.actors.find(a=>a.id===route?.id||a.name===e.combat?.target)||report.actors.find(a=>e.text?.includes(a.name))||report.actors[0];
       const room=MANOR.rooms.find(r=>r.id===(e.combat?.room||frame.positions[hero.id]));
       const kind=beats?.[index]?.kind||'event';
       if(previous!==index){cue?.(kind,e,room);previous=index}
       ctx.fillStyle='#081313';ctx.fillRect(0,0,960,540);
       const close=!!e.combat||(!e.move&&index%2);
       if(map.naturalWidth){
         ctx.save();const z=close?1.45+p*.18:1+p*.08;
         ctx.translate(480,270);ctx.scale(z,z);ctx.translate(-480-(room?.x-.5||0)*420*(z-1),-270-(room?.y-.5||0)*250*(z-1));
         ctx.drawImage(map,0,-100,960,744);
         for(const a of report.actors){
           const r=MANOR.rooms.find(r=>r.id===frame.positions[a.id]);if(!r)continue;
           let x=r.x*960,y=r.y*744-100;
           if(director&&route?.id===a.id){
             const pts=way40(route.route,MANOR),v=Math.min(1,p*1.35)*(pts.length-1);
             if(pts.length>1){
               const j=Math.min(pts.length-2,Math.floor(v)),u=v-j;
               x=(pts[j][0]*(1-u)+pts[j+1][0]*u)*960/413;
               y=(pts[j][1]*(1-u)+pts[j+1][1]*u)*744/320-100;
             }
           }
           ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fillStyle=a.id==='killer'?'#ff6047':'#ffc771';ctx.fill();
         }
         ctx.restore();
       }
       const shade=ctx.createLinearGradient(0,0,0,540);shade.addColorStop(0,'#021114ed');shade.addColorStop(.4,'#06121240');shade.addColorStop(.66,'#071115a8');shade.addColorStop(1,'#060d0fff');ctx.fillStyle=shade;ctx.fillRect(0,0,960,540);
       if(kind==='intro'||kind==='stats'){
         ctx.fillStyle='#081313b0';ctx.fillRect(0,0,960,540);
         ctx.font='bold 43px Georgia';ctx.fillStyle='#ffdc96';
         ctx.fillText(kind==='intro'?'Шёпот за стеной':'Итоги ночи',40,78);
         report.actors.forEach((a,j)=>{
           const x=42+j*224;
           portrait(ctx,a.character,x,124,187);
           ctx.font='bold 21px Georgia';ctx.fillStyle='#ffe4aa';ctx.fillText(a.name,x,351,196);
           ctx.font='18px system-ui';ctx.fillStyle='#f8eedb';
           ctx.fillText(kind==='intro'?(a.id==='killer'?'Убийца':'Выживший'):'Переходы · '+a.steps,x,392);
           if(kind==='stats')ctx.fillText(a.id==='killer'?'Ранения · '+(a.damageDealt||0):'Защиты · '+a.guards+'  Шум · '+a.noise,x,430,200);
         });
       }else{
       const size=close?220:128;
       portrait(ctx,hero.character,40,103,size);
       if(e.combat)portrait(ctx,report.actors.find(a=>a.id==='killer')?.character,700,103,220);
       ctx.fillStyle='#f6d290';ctx.font='bold 22px system-ui';ctx.fillText('РАУНД '+e.round+'     /     '+(room?.name||'ОСОБНЯК').toUpperCase(),40,54);
       ctx.font='bold 34px Georgia';ctx.fillStyle='#fff0ce';ctx.fillText(e.combat?e.combat.total+' против '+e.combat.strength:hero.name,40,379,870);
       ctx.font='24px system-ui';const words=(kind==='end'?report.events.at(-1).text:director&&e.review?'Упущенная возможность · '+e.review.text:e.text||'').split(' ');let line='',y=421;
       for(const w of words){if(ctx.measureText(line+w).width>866&&y<482){ctx.fillText(line,40,y);line='';y+=31}line+=w+' '}
       ctx.fillText(line,40,y,880);
       }
       if(director){
         ctx.fillStyle='rgba(4,12,12,'+Math.max(0,1-Math.min(p,1-p)*12)+')';ctx.fillRect(0,0,960,540);
       }
       ctx.fillStyle='#e2b574';ctx.fillRect(40,510,880*Math.min(1,t/cuts.length),4);
       status.textContent=(write?'Запись · ':'')+(index+1)+' / '+cuts.length+(can?'':' · только просмотр');
       if(t<cuts.length)raf=requestAnimationFrame(draw);else if(write&&record?.state==='recording')record.stop();
     }
     raf=requestAnimationFrame(draw);
   }
   clip.showModal();again.onclick=()=>run(false);save.onclick=()=>run(true);run(false);
 }
 window.film40=(box,report,frames)=>{
   const b=document.createElement('button');b.id='highlights40';b.textContent='Лучшие моменты · видео';box.append(b);
   b.onclick=()=>film(report,frames);
   const full=document.createElement('button');full.id='director46';
   full.textContent='Фильм о партии · 30–90 с';full.onclick=()=>film(report,frames,true);box.append(full);
 };
 window.trace40=route=>way40(route,MANOR);
}
