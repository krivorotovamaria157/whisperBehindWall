'use strict';
function coordination22(s,rooms){
 if(s.crossroads||s.spectator)return [];
 const notes=[],members=s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped);
 for(const [turn,jobs] of [[s.round,s.tasks],[s.round+1,s.nextTasks]]){
   const list=members.filter(h=>jobs?.[h.id]);
   if(!list.length)continue;
   const dest=h=>jobs[h.id].path.at(-1),task=h=>jobs[h.id].task;
   const note=t=>notes.push('Р'+turn+' · '+t);
   if(list.filter(h=>task(h)==='repair').length>1)note('Один ремонт за раунд. Второй герой может заняться поиском.');
   for(const h of list){
     const n=h.characterName.split(' ')[0],at=dest(h);
     if(task(h)==='repair'&&(at!=='s1'||s.radio.complete||turn===s.round&&s.radio.repairedThisRound))note(n+' · '+(at!=='s1'?'передатчик находится в С1':'ремонт уже выполнен'));
     if(task(h)==='search'&&!rooms.find(r=>r.id===at)?.search)note(n+' · в этой комнате нет поиска.');
     if(jobs[h.id].path.some((v,i,a)=>i&&s.barricades.includes([v,a[i-1]].sort().join('|'))))note(n+' · проход перекрыт, потребуется снять баррикаду.');
     if(turn===s.round&&h.position!==at&&['search','repair','heal'].includes(task(h)))note(n+' · после обычного перемещения основное действие будет потрачено.');
     if(task(h)==='meet'&&list.every(v=>v===h||dest(v)!==at)&&list.length===members.length)note(n+' · в этой точке нет запланированной встречи.');
     for(const ally of list.filter(v=>v!==h&&dest(v)===at)){
       const has=(p,k)=>p.inventory?.some(c=>c.kind===k);
       const title=n+' + '+ally.characterName.split(' ')[0]+' · ';
       if(has(h,'revolver')&&!has(h,'ammo')&&has(ally,'ammo'))note(title+'соедините патроны с револьвером для защиты +4.');
       if(h.character==='marco'&&has(h,'bandage')&&ally.hp===1)note(title+'Марко может перевязать раненого.');
       if(h.character==='johnson'&&!has(h,'toolbox')&&has(ally,'toolbox'))note(title+'передайте ящик инженеру для усиленного ремонта.');
     }
   }
 }
 return [...new Set(notes)];
}
function possibilities22(at,steps,graph,blocked){
 const set=new Set([at]);
 for(let i=0;i<steps;i++)for(const a of [...set])for(const b of graph[a]||[]){
   if(!blocked.includes([a,b].sort().join('|')))set.add(b);
 }
 return [...set];
}
if(typeof module!=='undefined')module.exports={coordination22,possibilities22};
if(typeof window!=='undefined')window.installMansion=({getState,me,isMonster,socket,esc,roomById,sound})=>{
 const $=q=>document.querySelector(q),board=$('#manor-map'),game=$('#game');
 const still=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 const animated=()=>!still()&&$('#cinema18').checked;
 const ui=document.createElement('fieldset');
 ui.id='mix22';ui.innerHTML='<legend>Особняк</legend><label>Графика<select id="quality22"><option value="auto">Авто</option><option value="low">Экономный</option><option value="normal">Стандартный</option><option value="high">Высокий</option><option value="ultra">Ультра</option></select></label><small id="meter22"></small><label><input id="rain22" type="checkbox"> Погода</label><label><input id="talk22" type="checkbox"> Реплики героев</label><label><input id="captions22" type="checkbox"> Субтитры</label>';
 $('#reading').prepend(ui);
 const fps=$('#meter22');
 board.addEventListener('fps22',e=>fps.textContent=e.detail+' кадров/с · 3D'+(board.classList.contains('lite21')?' · облегчённый':''));
 const sky=document.createElement('div');sky.className='sky22';sky.setAttribute('aria-hidden','true');
 sky.innerHTML='<i></i><b></b><em></em>';board.append(sky);
 const compact=document.createElement('button');compact.id='shelf22';compact.textContent='Свернуть панель';compact.title='Оставить основные действия на виду';
 $('.table-bar').prepend(compact);
 compact.onclick=()=>$('#simple19').click();
 function setup(){
   const q=$('#quality22').value;
   board.dataset.quality=q;board.dataset.weather=$('#rain22').checked?'on':'off';
   if(q!=='auto')board.classList.remove('lite21');
   $('#auto21').disabled=q!=='auto';
   compact.hidden=$('#simple19').checked;
   fps.textContent=board.classList.contains('volume')?'Измеряю частоту кадров…':'Для 3D включите объёмный вид.';
   sky.hidden=!animated()||board.dataset.weather==='off'||q==='low';
   if(!$('#talk22').checked)stopVoice();
   if(!$('#captions22').checked)subtitle.hidden=true;
 }
 for(const id of ['quality22','rain22','talk22','captions22']){
   const n=$('#'+id),v=localStorage.getItem('manor-'+id);
   if(n.type==='checkbox')n.checked=v==null?true:v==='1';else n.value=v||'auto';
   n.onchange=()=>{
     if(id==='quality22'&&['high','ultra'].includes(n.value)&&!still()&&!$('#use-volume').checked){
       $('#use-volume').checked=true;$('#use-volume').dispatchEvent(new Event('input'));
     }
     localStorage.setItem('manor-'+id,n.type==='checkbox'?Number(n.checked):n.value);setup()};
 }
 for(const id of ['#simple19','#cinema18','#pref-economy','#use-volume'])$(id).addEventListener('change',setup);

 const radio=document.createElement('button');radio.id='receiver22';radio.textContent='Передатчик';radio.className='map-zoom';$('#map-center').before(radio);
 const mapBtn=document.createElement('button');mapBtn.id='case22';mapBtn.textContent='Улики';mapBtn.className='map-zoom';$('#layers-btn').after(mapBtn);
 const dlg=document.createElement('dialog');dlg.className='atlas night-menu';dlg.id='panel22';document.body.append(dlg);
 dlg.onkeydown=e=>e.stopPropagation();
 function open(title,html){
   dlg.innerHTML='<header><h2>'+esc(title)+'</h2><button id="close22">Закрыть</button></header>'+html;
   $('#close22').onclick=()=>dlg.close();if(!dlg.open)dlg.showModal();
 }
 const gear=(i,on)=>'<span class="gear22 '+(on?'on':'')+'" style="--j:'+i+'">⚙</span>';
 function receiver(){
   const s=getState();if(!s||s.status!=='playing'||isMonster())return dlg.close();
   const r=s.radio;
   open('Передатчик · Гостиная', '<div id="engine22" class="'+(r.complete?'running':'')+'">'+
     Array.from({length:5},(_,i)=>gear(i,i<r.progress)).join('')+'</div><p>'+(r.complete?'Сигнал принят · раундов до спасения '+r.countdown:'Установлено '+r.progress+' / 5 · '+(r.repairedThisRound?'В этом раунде ремонт уже выполнен':'Один ремонт за раунд'))+'</p><div id="wire22"></div>');
   for(const node of document.querySelectorAll('#actions [data-action="repair"]:enabled,#inventory [data-item]:enabled')){
     const c=me()?.inventory?.find(c=>c.uid===node.dataset.item);
     if(c?.kind!=='toolbox'&&node.dataset.action!=='repair')continue;
     const b=document.createElement('button');
     b.textContent=(c?'Ящик с инструментами':'Починить')+' · +'+(repair19(s,me(),!!c)-r.progress)+' ⚙'+(s.flare?'':' · ▲ Шум');
     b.onclick=()=>{dlg.close();if(node.isConnected&&!node.disabled)node.click()};
     $('#wire22').append(b);
   }
   if(!$('#wire22').childElementCount&&!r.complete)$('#wire22').textContent='Для ремонта нужен герой в С1 со свободным основным действием.';
 }
 radio.onclick=receiver;
 let marks={},clues=[],selected='',steps=2,mode='mark';
 function probe(){
   const s=getState();if(!s||!isMonster()||s.status!=='playing')return dlg.close();
   const possible=selected?possibilities22(selected,steps,MANOR.neighbors,s.barricades):[];
   open('Улики · личная карта','<p>Щёлкните комнату, чтобы поставить метку. Радиус показывает только обычные шаги от вашей гипотезы с учётом текущих баррикад. Тайные проходы и предметы могут изменить путь.</p>'+
    '<select aria-label="Пометка" id="mark22">'+Object.entries({mark:'Возможно здесь',no:'Исключить вручную',origin:'Начало пути',clear:'Снять пометку'}).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')+'</select> <label>Шагов <select id="radius22"><option>1</option><option>2</option><option>3</option></select></label>'+
    '<div id="scheme22">'+MANOR.rooms.map(r=>'<button data-probe="'+r.id+'" style="left:'+r.x*100+'%;top:'+r.y*100+'%" class="'+(selected===r.id?'root':possible.includes(r.id)?'reach':selected?'far':'')+'" aria-label="'+esc(r.name)+'">'+r.code+(marks[r.id]==='mark'?' ?':marks[r.id]==='no'?' ×':'')+(s.noises.some(v=>v.roomId===r.id)?' ▲':'')+'</button>').join('')+'</div><small>▲ текущий шум · ? гипотеза · × исключено вами · цветом отмечен радиус</small><p id="log22"></p><button id="reset22">Сбросить пометки</button>');
   $('#log22').textContent=clues.map(c=>'Р'+c.round+' · '+roomById(c.id).code+' '+c.label).join(' / ')||'Пока улик нет';
   $('#mark22').value=mode;$('#mark22').onchange=e=>mode=e.target.value;
   $('#radius22').value=steps;$('#radius22').onchange=e=>{steps=Number(e.target.value);probe()};
   for(const b of dlg.querySelectorAll('[data-probe]'))b.onclick=()=>{
     const id=b.dataset.probe;
     if(mode==='origin')selected=id;
     else if(mode==='clear'){delete marks[id];if(selected===id)selected=''}
     else if(marks[id]===mode)delete marks[id];else marks[id]=mode;
     probe();
   };
   $('#reset22').onclick=()=>{marks={};selected='';probe()};
 }
 mapBtn.onclick=probe;
 const team=document.createElement('div');team.id='sync22';$('#duties').after(team);
 function advice(s){
   team.hidden=true;team.replaceChildren();
   if(s.status!=='playing'||s.crossroads||isMonster()||s.spectator)return;
   const notes=coordination22(s,MANOR.rooms);
   team.textContent=notes.join(' • ');team.hidden=!notes.length;
 }
 socket.on('task-board',d=>{const s=getState();if(s&&s.matchId===d.matchId)advice(s)});
 const lines={"anna":["Ключ!","Мне больно…","Он здесь!","Помощь близко!"],"sofia":["Ключ у меня.","Меня задело.","Назад!","Я слышу сирену."],"william":["Есть ключ!","Я ранен!","Бежим!","За нами едут!"],"marco":["Вот и ключ.","Нужна повязка.","Осторожно!","Нас услышали!"],"johnson":["Нашёл ключ.","Зацепило…","Берегись!","Уже близко."]};
 let speaking,timeout;
 const subtitle=document.createElement('div');subtitle.id='line22';subtitle.hidden=true;subtitle.setAttribute('role','status');$('#map-frame').append(subtitle);
 function stopVoice(){if(speaking){speaking.pause();speaking=null}}
 function react(hero,kind){
   if(!hero||!lines[hero.character]||document.hidden)return;
   clearTimeout(timeout);stopVoice();
   subtitle.textContent=hero.characterName+' · «'+lines[hero.character][kind]+'»';
   subtitle.hidden=!$('#captions22').checked;
   timeout=setTimeout(()=>subtitle.hidden=true,2600);
   if(!sound.enabled||!sound.effectsVolume||!$('#talk22').checked)return;
   speaking=new Audio('/assets/voices/'+hero.character+kind+'.wav');
   speaking.volume=.55*sound.effectsVolume/100;
   speaking.play().catch(()=>{});
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()});
 $('#sound-btn').addEventListener('click',()=>{if(!sound.enabled)stopVoice()});
 $('#reading').addEventListener('input',()=>{if(speaking)speaking.volume=.55*sound.effectsVolume/100});
 function eventsActor(old,s){
   return s.log.find(e=>e.actorId&&!old.log.some(v=>v.id===e.id))?.actorId;
 }
 function reactions(old,s){
   if(isMonster()||s.spectator||s.phase==='skills'||!old||old.status!=='playing'||s.matchId!==old.matchId)return;
   const roster=s.players.filter(h=>h.role==='survivor'&&(!s.crossroads||h.controllerId===s.controllerId));
   const last=h=>old.players.find(p=>p.id===h.id);
   const hurt=roster.find(h=>last(h)?.hp>h.hp);
   if(hurt)return react(hurt,1);
   const target=roster.find(h=>h.id===s.pendingAttack?.currentTargetId);
   if(target&&old.pendingAttack?.currentTargetId!==target.id)return react(target,2);
   if(s.radio.countdown===1&&old.radio.countdown!==1)return react(roster.find(h=>h.hp&&!h.escaped),3);
   if(s.keysFound>old.keysFound&&s.log.some(e=>e.sound==='key'&&!old.log.some(v=>v.id===e.id)))
     react(roster.find(h=>h.id===(old.equipmentTargetId||eventsActor(old,s)||old.actingHeroId||old.youId)),0);
 }
 function transient(parent,cls,body,ms){
   const el=document.createElement('div');el.className=cls+' ephemeral22';el.innerHTML=body;
   el.setAttribute('aria-hidden','true');parent.append(el);setTimeout(()=>el.remove(),ms);return el;
 }
 function position(el,id){const r=roomById(id);el.style.left=r.x*100+'%';el.style.top=r.y*100+'%'}
 function effects(old,s,events){
   if(!animated()||!old||old.matchId!==s.matchId)return;
   if(s.pendingSearch&&s.pendingSearch.uid!==old.pendingSearch?.uid&&!isMonster()){
     const el=transient(board,'drawer22','<i></i><b></b><span>'+window.engrave(s.pendingSearch.kind)+'</span>',1170);
     position(el,me().position);
   }
   if(!isMonster()&&s.radio.progress>old.radio.progress){
     const el=transient(board,'motor22',Array.from({length:s.radio.progress},(_,i)=>gear(i,true)).join(''),1580);position(el,'s1');
   }
   if(events.some(e=>e.sound==='exchange')&&!isMonster()){
     const party=s.players.filter(h=>h.role==='survivor'&&h.inventory);
     for(const h of party){
       const previous=old.players.find(v=>v.id===h.id);
       const card=h.inventory.find(c=>!previous?.inventory?.some(i=>i.uid===c.uid));
       if(!card)continue;
       const from=old.players.find(v=>v.inventory?.some(i=>i.uid===card.uid));
       if(!from||from.position!==h.position)continue;
       const token=p=>board.querySelector('.map-room [data-piece="'+CSS.escape(p.id)+'"]');
       const a=token(from),b=token(h);if(!a||!b)continue;
       const ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect(),box=board.getBoundingClientRect();
       const el=transient(board,'gift22',window.engrave(card.kind),1080);
       const point=r=>[(r.left+r.width/2-box.left)/box.width*board.clientWidth,(r.top+r.height/2-box.top)/box.height*board.clientHeight];
       const [x,y]=point(ra),[u,v]=point(rb);
       el.style.left=x+'px';el.style.top=y+'px';
       el.animate([{translate:'-50% -50%',scale:.4},{translate:((u-x)/2-23)+'px '+((v-y)/2-66)+'px',scale:1.04},{translate:(u-x-23)+'px '+(v-y-15)+'px',scale:.4,opacity:0}],{duration:1060,fill:'forwards'});
       for(const [node,dir] of [[a,1],[b,-1]]){
         node.dataset.turn22=String(dir*Math.sign(u-x||1));setTimeout(()=>delete node.dataset.turn22,1000);
       }
     }
   }
   if(s.killerPosition&&(s.pendingAttack&&!old.pendingAttack||events.some(e=>['roar','reveal'].includes(e.sound)))){
     const el=transient(board,'entrance22 '+s.killerCharacter,'<i></i><b></b>'+window.hunterFigure(s.killerCharacter),1460);
     position(el,s.killerPosition);
   }
 }
 let endTimer;
 function finale(s){
   const theme=$('#ending').dataset.finale;
   const picture=window.closingShot(theme);
   if(!picture||theme==='farewell'||$('#replay22'))return;
   const btn=document.createElement('button'),roll=document.createElement('div');
   btn.id='replay22';btn.className='rules-link';roll.className='roll22';roll.hidden=true;
   $('#ending-reason').after(roll,btn);
   const dark=['ghost','maniac','butcher'].includes(theme);
   const actors=dark?'<g class="hunter22"><foreignObject x="75" y="6" width="70" height="100">'+window.hunterFigure(theme)+'</foreignObject></g>':
   '<g class="exit22">'+s.players.filter(h=>h.role==='survivor'&&(h.hp||h.escaped)).map((h,i,a)=>'<g transform="translate('+(110+(i-(a.length-1)/2)*17)+' 70)" fill="#0c1517" stroke="#ffd889" stroke-width=".6"><circle cy="-11" r="4"/><path d="M-5 6L-5-5Q0-9 5-5L5 6 3 6 3 17 1 17 0 7-2 17-4 17-3 6Z"/></g>').join('')+'</g>';
   function stop(){clearTimeout(endTimer);roll.hidden=true;roll.replaceChildren();btn.textContent='Показать финал'}
   btn.onclick=()=>{
     if(!roll.hidden)return stop();
     roll.innerHTML=picture.replace('</svg>',actors+'</svg>');
     roll.hidden=false;btn.textContent='Скрыть финал';
     if(animated())endTimer=setTimeout(stop,3500);
   };
   stop();if(animated()&&$('#scene-speed')?.value!=='off')btn.click();
 }
 function door(mark){
   if(!mark||!animated()||board.classList.contains('volume'))return;
   const [x,y,a]=mark,el=transient(board,'turnDoor22','',640);
   el.style.left=x/413*100+'%';el.style.top=y/320*100+'%';el.style.setProperty('--angle',a+'deg');
 }
 function clear(){
   clearTimeout(endTimer);$('#replay22')?.remove();$('#ending .roll22')?.remove();
   stopVoice();clearTimeout(timeout);subtitle.hidden=true;dlg.close();team.hidden=true;
   board.querySelectorAll('.ephemeral22').forEach(n=>n.remove());marks={};selected='';clues=[];
 }
 setup();
 return {door,clear,update(old,s){
   radio.hidden=s.status!=='playing'||isMonster()||s.spectator||!!s.editor;
   mapBtn.hidden=s.status!=='playing'||!isMonster()||s.spectator||!!s.editor;
   if(s.status!=='playing'){
     if(s.status==='ended'){if(old?.status!=='ended')clear();finale(s)}else clear();
     return;
   }
   if(old?.matchId!==s.matchId)clear();
   const events=s.log.filter(e=>!old?.log.some(x=>x.id===e.id));
   if(isMonster()){
     for(const n of s.noises)if(!clues.some(c=>c.round===s.round&&c.id===n.roomId&&c.label==='шум'))clues.unshift({id:n.roomId,label:'шум',round:s.round});
     if(s.killerPosition&&events.some(e=>e.sound==='combat'))clues.unshift({id:s.killerPosition,label:'бой',round:s.round});
     clues.length=Math.min(24,clues.length);
   }
   if(dlg.open){if($('#scheme22'))probe();else receiver()}
   sky.hidden=!animated()||board.dataset.weather==='off'||board.dataset.quality==='low';
   advice(s);reactions(old,s);effects(old,s,events);
 }};
};
