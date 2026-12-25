'use strict';
const obstacles37=[[137,46,10],[47,51,7],[247,24,7],[52,221,7],[184,189,7],[218,29,8],[317,36,7],[72,120,9],[263,161,7],[346,235,7],[266,215,7]];
function bend37(a,b,others){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
 if(d<15)return null;
 let offset=0;
 for(const [x,y,r=6] of [...obstacles37,...others]){
   const u=((x-a[0])*dx+(y-a[1])*dy)/d/d;
   if(u<.19||u>.81)continue;
   const side=((y-a[1])*dx-(x-a[0])*dy)/d;
   if(r-Math.abs(side)>Math.abs(offset))offset=(side>0?-1:1)*(r-Math.abs(side));
 }
 if(!offset)return null;
 const n=Math.sign(offset)*Math.min(d*.43,Math.abs(offset)*2.1);
 return [a[0]+dx/2-dy*n/d,a[1]+dy/2+dx*n/d];
}
function path37(graph,start,end,walls=[]){
 if(!graph[start]||!graph[end])return [];
 const q=[[start]],seen=new Set([start]);
 for(const p of q){
   const a=p.at(-1);if(a===end)return p;
   for(const b of graph[a])if(!seen.has(b)&&!walls.includes([a,b].sort().join('|'))){seen.add(b);q.push([...p,b])}
 }
 return [];
}
function payment37(hand,c,actions,level){
 const rest=hand.filter(k=>k!==c),cost=c.cost||0,ways=[];
 function visit(i,used){
   if(used.length===cost){ways.push(used);return}
   for(let j=i;j<rest.length;j++)visit(j+1,[...used,rest[j]]);
 }
 visit(0,[]);
 return {ways,left:Math.max(0,rest.length-cost),actions:c.type==='instant'||c.kind==='roar'&&level>=4?actions:0};
}
function collect37(book,g){
 if(!g.matchId||!g.report||!g.mine?.length||g.lab||/покинул|вышел из игры|отключил|сдался/i.test(g.endReason))return;
 const key='@'+(g.profile||'Игрок');
 const p=book[key]??={seen:[],roles:{},ways:{},items:{},routes:{},seconds:0,combo:0};
 if(p.seen.includes(g.matchId))return;
 const mine=g.report.actors.filter(a=>g.mine.includes(a.id));if(!mine.length)return;
 p.seen.push(g.matchId);p.seconds+=g.report.seconds||0;
 let victory=false;
 for(const a of mine){
   const hunter=a.id==='killer',id=hunter?g.killerCharacter:a.character;
   const win=hunter?['monster','shared'].includes(g.winner):g.crossroads?g.report.outcome?.team?.some(t=>t.id===a.id&&t.hp>0):g.winner==='survivors';
   victory||=win;
   const row=p.roles[id]??={name:a.name,n:0,w:0,guards:0,finds:0,damageTaken:0,damageDealt:0,repairs:0,side:hunter?'Убийца':'Выжившие'};
   row.n++;if(win)row.w++;
   for(const stat of ['guards','finds','damageTaken','damageDealt','repairs'])row[stat]+=a[stat]||0;
 }
 if(victory){
   const way=g.mine.includes('killer')?'Охота':/передатчик|служба спасения|Спасатели прибыли/i.test(g.endReason)?'Радио':/потайно|Саду/i.test(g.endReason)?'Сад':/Эвакуация/i.test(g.endReason)?'План':g.crossroads?'Личный побег':'Холл';
   p.ways[way]=(p.ways[way]||0)+1;
 }
 for(const r of g.report.routes||[])if(g.mine.includes(r.id)){
   const key=r.route.join(' → ');p.routes[key]=(p.routes[key]||0)+1;
 }
 for(const e of g.report.events||[]){
   if(e.user37&&g.mine.includes(e.user37)&&e.spent36)p.items[e.spent36]=(p.items[e.spent36]||0)+1;
   if(mine.some(a=>a.name===e.combat?.target)){
     for(const name of e.combat.used||[])p.items[name]=(p.items[name]||0)+1;
     if(e.combat.used?.length>1)p.combo++;
   }
 }
}
if(typeof module==='object')module.exports={bend37,path37,payment37,collect37};
if(typeof window!=='undefined'){
 window.bend37=bend37;
 const icons={
 move:'M4 23 14 9l8 6 8-11 13 19M13 25l9-8 6 3-3 5M27 6l4-3 4 3',
 search:'M18 5a8 8 0 1 0 .1 0M24 19l10 8 3-3-10-8M14 12l4-4M32 6h7m-3-3v6',
 repair:'M7 25 21 11Q21 1 31 4l-5 5 4 4 5-6q3 10-9 10L15 27ZM8 6l6 1 3 5-3 3-5-3ZM24 19l8 8 4-4-7-7',
 'clear-fear':'M4 14Q23-6 44 14 23 35 4 14ZM17 14a7 7 0 1 0 14 0 7 7 0 1 0-14 0M24 10v8M20 14h8',
 'use-special':'M24 2l4 9 11 3-11 4-4 9-4-9-11-4 11-3ZM37 2v6m-3-3h6M9 19v6m-3-3h6',
 unbarricade:'M9 26 27 5l4 3-18 20ZM22 8l6-6q4 6 13 7l-6 10ZM4 17l10 2M29 22l13-3M11 8l5 4',
 'secret-step':'M8 26V5h22v21M8 5l15 4v17L8 23ZM18 15v2M26 16h16l-5-5m5 5-5 5'
 };
 window.etch37=k=>icons[k]?'<i class="art23 etch37" aria-hidden="true"><svg viewBox="0 0 48 30"><path d="'+icons[k]+'"/></svg></i>':'';
 window.installImmersive=({getState,me,isMonster,esc,roomById,sound,reachableRooms})=>{
 const $=q=>document.querySelector(q),game=$('#game');
 const code=id=>roomById(id)?.code||id;
 window.threat37=(s,h,route)=>{
   const at=s.killerPosition||s.lastKnownKillerPosition,end=route.at(-1),net=MANOR.neighbors;
   const distance=id=>path37(net,at,id).length-1;
   const d=distance(end),risk=d<0?'Положение неизвестно':(s.killerPosition?'Виден':'Последний контакт')+' · '+code(at)+' · до цели '+d+' перех. · '+(d===0?'та же комната':d===1?'может подойти и искать':d===2?'может дойти за два действия':'вне двух шагов');
   const retreat=net[end].filter(id=>!s.barricades.includes([id,end].sort().join('|'))&&(!at||distance(id)>d));
   const team=s.crossroads?[h]:s.players.filter(a=>a.hp&&!a.escaped&&a.role==='survivor');
   const map=team.some(p=>p.inventory?.some(c=>c.kind==='map'));
   const exits=['k1','z5'].map(id=>{
     const path=path37(net,end,id,s.barricades);
     return code(id)+' · '+(!path.length?'перекрыт':path.length===1?'на месте':path.map(code).join(' → '))+(id==='z5'&&!map?' · нужен план':'');
   });
   return '<details class="risk37" open><summary>'+risk+'</summary>Оценка от отметки без карт и способностей. Баррикады не мешают убийце.<br>Отход '+(retreat.map(code).join(', ')||'без увеличения дистанции')+'<br>Ключи '+(s.crossroads?h.keys:s.keysFound)+'/'+s.keysRequired+'<br>'+exits.join('<br>')+'</details>';
 };
 window.compare37=(s,moves,restriction)=>'<div id="compare37">'+moves.map((c,i)=>{
   const pay=payment37(moves,c,s.killerActions,s.killerLevel);
   const targets=reachableRooms({type:'play-card',cardId:c.uid,step:'first'});
   const reason=restriction(c)|| (s.pendingHandDiscard?'Сначала сбросьте карту':'');
   return '<details><summary data-radius37="'+i+'">'+esc(c.name)+' · сброс '+(c.cost||0)+'</summary>'+esc(reason||'После розыгрыша · действий '+pay.actions+' · карт '+pay.left)+'<br>Выбор на карте · '+(targets.map(code).join(', ')||'не требуется или нет цели')+'<br>Оплата · '+(pay.ways.map(w=>w.map(a=>esc(a.name)).join(' + ')||'бесплатно').join(' / ')||'не хватает карт')+'</details>';
 }).join('')+'</div>';
 window.waves37=(pane,history,moves)=>{
   const spots=[...pane.querySelectorAll('[data-room35]')];
   for(const n of spots){
     const noises=history.filter(e=>e.id===n.dataset.room35);
     if(noises.length){n.classList.add('wave37');n.title='Шум · раунды '+noises.map(e=>e.round).join(', ')}
   }
   for(const summary of pane.querySelectorAll('[data-radius37]'))summary.parentElement.ontoggle=()=>{
     const ids=[...pane.querySelectorAll('#compare37 details[open] summary')].flatMap(el=>reachableRooms({type:'play-card',cardId:moves[el.dataset.radius37].uid,step:'first'}));
     for(const n of spots)n.classList.toggle('range37',ids.includes(n.dataset.room35));
   };
 };
 const add=(tag,id,parent=document.body)=>{const el=document.createElement(tag);el.id=id;parent.append(el);return el};
 const veil=add('div','fearVeil37'),profile=add('dialog','stats37'),open=add('button','profile37',$('#archive').parentElement);
 open.textContent='Мой профиль';
 const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))||fallback}catch{return fallback}};
 window.profile37=games=>{
   try{
     const book=read('profiles37',{});
     for(const g of games)collect37(book,g);
     localStorage.setItem('profiles37',JSON.stringify(book));
   }catch{}
 };
 window.profile37(read('whisper-archive-v1',[]));
 open.onclick=()=>{
   const book=read('profiles37',{});
   const list=obj=>Object.entries(obj).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,n])=>esc(k)+' × '+n).join(' · ')||'—';
   profile.innerHTML='<form method="dialog"><button>Закрыть</button></form><h2>Личный архив</h2><p>Завершённые партии в этом браузере. Для старых партий часть показателей недоступна.</p>'+
    (Object.entries(book).map(([key,p])=>{
      const roles=Object.values(p.roles),badges=[p.combo?'Парная защита':'',p.ways['Сад']?'Тайная тропа':'',roles.some(r=>r.guards>=5)?'Щит команды':'',roles.some(r=>r.damageDealt>=5)?'Преследователь':'',roles.some(r=>r.repairs>=5)?'Механик':''].filter(Boolean);
      return '<h3>'+esc(key.slice(1))+' · партий '+p.seen.length+' · '+Math.round(p.seconds/60)+' мин</h3>'+
      ['Выжившие','Убийца'].map(side=>roles.filter(r=>r.side===side).map(r=>'<p><b>'+side+' · '+esc(r.name)+'</b> · побед '+r.w+'/'+r.n+'<br>Урон нанесён / получен '+r.damageDealt+' / '+r.damageTaken+' · защит '+r.guards+' · находок '+r.finds+' · ремонтов '+r.repairs+'</p>').join('')).join('')+
      '<p>Победы · '+list(p.ways)+'</p><p>Предметы · '+list(p.items)+' · сочетаний в защите '+p.combo+'</p><p>Пути · '+list(p.routes)+'</p><strong>'+badges.join(' ✦ ')+'</strong>';
    }).join('')||'Здесь появятся итоги первой завершённой партии.');
   profile.showModal();
 };
 const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||!!$('.still-manor,.still34,.economy');
 let lastBeat=0,compact=false;
 function layout(){
   const on=game.classList.contains('screen33')&&read('immersive37',false);
   if(on!==compact){compact=on;game.classList.toggle('cinema37',on);game.classList.toggle('fold33',on);game.classList.remove('solo33')}
 }
 function fear(){
   const s=getState(),h=me(),level=s?.status==='playing'&&!s.paused&&!isMonster()&&!s.spectator&&h?.hp&&!h.escaped&&window.fear44!==0&&read('fear37',false)&&!still()?Math.min(3,h.fear||0):0;
   veil.hidden=!level;veil.dataset.level=level;veil.style.setProperty('--fear',level);
   if(level&&level>lastBeat&&!document.hidden&&sound.enabled)sound.play('heartbeat');
   lastBeat=level;
 }
 veil.hidden=true;
 window.options37=pane=>{
   const panel=pane.querySelector('.config36');
   for(const [id,title] of [['immersive37','Погружение · компактные герои и свёрнутая рука на большом экране'],['fear37','Эффект страха · дыхание, дрожь по краям и сердцебиение']]){
     const label=document.createElement('label'),input=document.createElement('input');
     input.type='checkbox';input.id=id;input.checked=read(id,false);
     label.append(input,' '+title);panel.after(label);
     input.onchange=()=>{localStorage.setItem(id,JSON.stringify(input.checked));layout();fear();window.dispatchEvent(new Event('resize'))};
   }
 };
 const resize=new MutationObserver(()=>layout());resize.observe(game,{attributes:true,attributeFilter:['class']});
 const film=add('button','film37');film.hidden=true;
 let stop,lastFilm;
 film.onclick=()=>{clearTimeout(stop);film.hidden=true;film.replaceChildren()};
 window.finale37=(kind,s)=>{
   if(kind==='leave'||document.hidden||still()||lastFilm===s.matchId&&s.matchId)return;
   lastFilm=s.matchId;film.onclick();
   const scene=guide45.ending(s,kind);
   film.className=scene;film.hidden=false;film.setAttribute('aria-label','Пропустить финал');
   const art={
     shared:'<circle cx="100" cy="50" r="44" fill="#96a994"/><path d="M100 6a44 44 0 0 1 0 88Z" fill="#6a191a"/><path d="M98 11l-8 29 18 21-8 35" fill="none" stroke="#1b1512" stroke-width="4"/>',
     evac:'<path d="M25 92L90 10h20l65 82Z" fill="#e1bf82" opacity=".6"/><path d="M67 28h68M100 27v18M64 49h53l26 14H71L35 38h9Z" fill="#172522" stroke="#172522" stroke-width="4"/>',
     ghost:'<path d="M75 91Q45 13 100 8Q147 12 127 69L144 92 110 79 90 95 83 77Z" fill="#c1dfdd"/><path d="M81 33l14 5-6 7Zm36 0-14 5 6 7Z" fill="#142129"/>',
     maniac:'<path d="M91 96V5h9v91Z" fill="#976944"/><path d="M100 8h46l-4 44-42-10Z" fill="#adbbb7"/><circle cx="135" cy="17" r="4" fill="#241b1b"/>',
     butcher:'<path d="M56 60L152 20q20 2 10 18L66 82Z" stroke="#ddd3b7" stroke-width="5" stroke-dasharray="4 2" fill="#62685c"/><rect x="36" y="52" width="46" height="32" fill="#a63718"/>',
     radio:'<path d="M80 90L100 26 120 90M89 64h22M92 48h16M86 10Q64 26 86 42M114 10Q136 26 114 42M76 4Q45 26 76 48M124 4Q155 26 124 48" fill="none" stroke="#bfeeff" stroke-width="3"/>',
     garden:'<path d="M0 98L24 0 34 56 56 15 68 88 127 89 153 6 164 58 186 2 200 98Z" fill="#122d24"/><path d="M65 98V44Q100 0 135 44V98" stroke="#9d8b63" stroke-width="5" fill="none"/>'
   };
   film.innerHTML='<svg viewBox="0 0 200 100"><g>'+(art[scene]||'<path d="M50 99V5H150V99H143V12H57V99Z" fill="#34251d"/><path class="leaf37" d="M57 12H143V99H57Z" fill="#69432b"/>')+'</g></svg><small>Пропустить</small>';
   const cast=document.createElement('div');cast.className='cast45';
   const title={door:'Двери открыты',hall:'Двери открыты',radio:'Сигнал принят',evac:'Эвакуация',garden:'Выход в сад',shared:'Цена побега',ghost:'Тишина',maniac:'Последний удар',butcher:'Гул пилы'};
   const actors=s.players.filter(p=>p.role==='monster'?s.winner!=='survivors':p.hp>0&&s.winner!=='monster');
   cast.innerHTML=actors.map(p=>window.photo40(p.character)).join('');
   film.prepend(cast);const caption=document.createElement('b');caption.textContent=title[scene]||'Рассвет';film.append(caption);
   stop=setTimeout(film.onclick,3100);
 };
 function update(old,s){
   layout();fear();
   if(compact&&(s.pendingAttack||s.pendingHandDiscard||s.pendingSearch||s.phase==='equipment-target'))game.classList.remove('fold33');
   const card=$('#actions>.item-card');
   if(card&&s.pendingSearch&&!isMonster()){
     if(old?.pendingSearch?.uid!==s.pendingSearch.uid&&!still())card.classList.add('discover37');
     const h=me();
     if(!card.querySelector('.swap37')&&h?.inventory?.length&&s.pendingSearch.kind!=='key'){
       const d=document.createElement('details');d.className='swap37';
       d.innerHTML='<summary>Сравнить · '+h.inventory.length+'/'+h.maxSlots+'</summary>'+h.inventory.map(c=>'<p>'+esc(c.name)+' · '+esc(c.text||c.action||'')+'</p>').join('');
       d.onclick=e=>e.stopPropagation();
       d.onkeydown=e=>e.stopPropagation();
       card.append(d);
     }
   }
 }
 return {update,clear(){veil.hidden=true;lastBeat=0;film.onclick();compact=false;game.classList.remove('cinema37')}};
 };
}
