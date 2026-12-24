'use strict';
function story41(s){
 if(s.status==='lobby')return 'menu';
 if(s.status==='ended'){
   if(/покинул партию|присуждена противоположной/i.test(s.endReason))return 'leave';
   if(s.winner==='monster')return 'death';
   if(/передатчик|спасения/i.test(s.endReason))return 'radio';
   if(/Эвакуац/i.test(s.endReason))return 'plan';
   if(/потайно|Саду/i.test(s.endReason))return 'garden';
   return s.crossroads?'solo':'hall';
 }
 if(s.pendingAttack)return 'duel';
 const alive=s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped);
 if(s.killerPosition&&alive.some(h=>h.position===s.killerPosition))return 'danger';
 if(alive.some(h=>h.keys>=3&&s.crossroads)||s.keysFound>=(s.keysRequired||5)||s.radio?.complete)return 'escape';
 if(s.keysFound===(s.keysRequired||5)-1||s.radio?.progress===4)return 'key';
 return s.killerHidden||alive.some(h=>h.fear)?'unknown':'roam';
}
function mood41(h,s){
 if(h.role==='monster')return 'hunter';
 if(h.escaped)return 'safe';
 if(!h.hp)return 'dead';
 if(h.position&&h.position===s.killerPosition)return 'risk';
 return h.hp===1?'hurt':h.fear?'fear':'calm';
}
function highlights41(report,frames){
 const best={},put=(key,i,n)=>{if(!best[key]||best[key].n<n)best[key]={key,i,n}};
 report.events.forEach((e,i)=>{
   const c=e.combat;
   if(c){put('Опасность',i,c.strength-c.total);if(c.defended)put('Спасение',i,c.strength-(c.total-(c.itemBonus||0)-(c.trapBonus||0)))}
   if(/heal|give|swap|exchange/.test(e.cue)||/передал|передала|вылечил/.test(e.text))put('Помощь команды',i,/heal/.test(e.cue)?2:1);
   const p=frames[i]?.positions;
   if(p?.killer&&frames[i].hidden&&Object.entries(p).some(([id,v])=>id!=='killer'&&v===p.killer))put('Убийца рядом',i,1);
 });
 return Object.values(best);
}
function warnings41(s,rows){
 const used=new Set(),moved=new Set();let repairs=0,searches=0;
 return rows.map(r=>{
   if(r.type==='repair'&&++repairs>1)return 'Два ремонта в одном раунде';
   if(r.type==='search'&&++searches>s.searchCardsLeft)return 'На все поиски не хватит карт';
   if(r.type==='give'&&r.item){
     if(used.has(r.item))return 'Предмет уже передан по плану';
     used.add(r.item);
     if(moved.has(r.to))return 'Получатель уже переместился — проверьте место встречи';
   }
   if(r.type==='move')moved.add(r.id);
   return '';
 });
}
if(typeof module==='object')module.exports={story41,mood41,highlights41,warnings41};
else window.installChapter41=()=>{
 const $=q=>document.querySelector(q),board=$('#manor-map'),game=$('#game');
 const make=(tag,cls,parent)=>{const a=document.createElement(tag);a.className=cls;parent.append(a);return a};
 const quiet=()=>document.body.matches('.economy,.still-manor')||matchMedia('(prefers-reduced-motion: reduce)').matches||$('#scene-speed')?.value==='off';
 const panel=make('button','shot41',document.body);panel.hidden=true;
 document.addEventListener('keydown',e=>{if(!panel.hidden&&e.key==='Escape'){panel.hidden=true;e.stopImmediatePropagation()}},true);
 panel.onclick=()=>panel.hidden=true;
 let timer;
 const titles={death:'Последняя встреча',hall:'Главный вход',garden:'Потайной выход',radio:'Спасатели прибыли',plan:'Эвакуация',solo:'Побег'};
 function scene(k,s,h,final){
   if(quiet()||!titles[k]||k==='death'&&!h)return;
   clearTimeout(timer);panel.replaceChildren();panel.hidden=false;
   panel.dataset.cut=k;panel.dataset.enemy=s.killerCharacter;
   const box=make('div','wide41',panel);
   if(k==='death'){
     box.innerHTML=photo40(h.character)+photo40(s.killerCharacter);
     make('i','strike41',box);
   }else{
     const door=make('div','door41',box);
     if(k==='hall'||k==='garden')for(let i=0;i<5;i++)make('i','lock41',door).style.setProperty('--n',i);
     for(const [i,a] of s.players.filter(a=>a.role==='survivor'&&(a.hp||a.escaped)&&(!s.crossroads||a.escaped)).entries()){
       const n=make('div','run41',box);n.style.setProperty('--n',i);n.innerHTML=photo40(a.character);
     }
     make('div','alone41',box).innerHTML=photo40(s.killerCharacter);
   }
   make('strong','',panel).textContent=titles[k]+(h?' · '+h.characterName:'');
   make('small','',panel).textContent='Пропустить ×';
   timer=setTimeout(()=>panel.hidden=true,final?2900:2350);
 }
 const pin=make('button','pin41',$('#bar39'));board.follow41=false;pin.hidden=true;pin.textContent='◎';pin.title='Следить за активным героем в 3D';
 pin.onclick=()=>{board.follow41=!board.follow41;if(board.orbit39)board.orbit39.until41=0;sync()};
 function sync(){pin.setAttribute('aria-pressed',String(!!board.follow41));pin.title=board.follow41?'Закрепить камеру':'Следить за активным героем в 3D';pin.textContent=board.follow41?'Стоп':'Следить'}
 board.addEventListener('pointerdown',e=>{if(e.target.closest('#layer39,#in39,#out39,#reset39')){board.follow41=false;sync()}},true);
 board.addEventListener('wheel',()=>{board.follow41=false;sync()},{passive:true});
 new MutationObserver(()=>{pin.hidden=!board.orbit39}).observe(board,{attributes:true,attributeFilter:['class']});
 sync();
 const veil=make('div','veil41',board);
 const fx=make('div','prop41',board);fx.hidden=true;
 let cleanup;
 function item(kind,id){
   const el=board.querySelector('[data-piece="'+CSS.escape(id)+'"]');
   if(!el||quiet())return;
   if(['trap','whiskey','key','sword','shortSword','axe','revolver','lantern','medkit','bandage'].includes(kind))board.prop41={kind:kind==='medkit'?'bandage':kind,id,at:performance.now()};
   if(board.orbit39)return;
   const a=el.getBoundingClientRect(),b=board.getBoundingClientRect();if(!a.width||!b.width)return;
   const icons={key:'⚿',trap:'⟫ ⟪',whiskey:'◈',lantern:'✦',revolver:'✹',sword:'⚔',shortSword:'⚔',medkit:'✚',axe:'🪓'};
   if(!icons[kind])return;
   fx.style.left=Math.min(90,Math.max(10,100*(a.x+a.width/2-b.x)/b.width))+'%';
   fx.style.top=Math.max(12,100*(a.y-b.y)/b.height)+'%';fx.dataset.prop=kind;
   fx.replaceChildren();make('b','',fx).textContent=icons[kind];fx.hidden=false;
   for(let i=0;i<9;i++)make('i','',fx).style.setProperty('--n',i);
   clearTimeout(cleanup);cleanup=setTimeout(()=>fx.hidden=true,1250);
 }
 window.update41=(prev,s,sound)=>{
   const k=story41(s);
   if(s.status==='playing'&&prev?.youId!==s.youId&&board.orbit39)board.orbit39.until41=0;
   sound.mix41?.(k);
   if(s.status==='lobby'){panel.hidden=true;board.follow41=false;sync();return}
   game.dataset.foe=s.killerCharacter;
   veil.hidden=quiet()||!$('#cinema18').checked||!$('#hunter24').checked;
   for(const a of s.players){
     const n=$('[data-seat33="'+CSS.escape(a.id)+'"]');if(n)n.dataset.mood=mood41(a,s);
   }
   if(prev?.status!=='playing'||prev.matchId!==s.matchId)return;
   const dead=s.players.find(h=>h.role==='survivor'&&!h.hp&&prev.players.find(a=>a.id===h.id)?.hp);
   if(s.status==='ended'&&k!=='leave')scene(k,s,dead,true);
   else if(dead)scene('death',s,dead,false);
   if(s.status!=='playing'||s.crossroads)return;
   const entry=s.log?.[0];
   if(entry&&entry.id!==prev.log?.[0]?.id&&entry.sound==='key'){
     const holder=s.players.find(h=>h.role==='survivor'&&h.position===entry.roomId);
     if(holder)item('key',holder.id);
   }
   for(const h of s.players){
     if(!h.position||h.role==='monster'||!h.inventory)continue;
     const old=prev.players.find(p=>p.id===h.id);
     const used=old?.inventory?.find(c=>!s.players.some(p=>p.inventory?.some(v=>v.uid===c.uid)));
     if(used)item(used.kind,h.id);
     else if(h.keys>old?.keys)item('key',h.id);
     else if(h.hp>old?.hp)item('medkit',h.id);
     else if(h.position!==old?.position&&h.inventory.some(v=>v.kind==='lantern'))item('lantern',h.id);
   }
 };
 window.summary41=(box,report,frames,seek)=>{
   const d=make('details','recap41',box);make('summary','',d).textContent='Переломные моменты и пути';
   for(const {key,i} of highlights41(report,frames)){
     const b=make('button','',d);b.textContent=key+' · Р'+report.events[i].round;b.onclick=()=>seek(i);
   }
   const map=make('div','atlas41',d),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('viewBox','0 0 413 320');map.append(svg);
   for(const [i,h] of report.actors.entries()){
     const color=['#f5cb6c','#76e5de','#f8a5fc','#ff6547'][i%4];
     const b=make('button','',d);b.style.color=color;b.textContent=h.name;b.setAttribute('aria-pressed','true');
     const path=document.createElementNS(svg.namespaceURI,'path');
     const xy=id=>{const r=MANOR.rooms.find(a=>a.id===id);return r?[413*r.x,320*r.y]:null};
     path.setAttribute('d',report.routes.filter(r=>r.id===h.id).map(r=>{
       const p=trace40(r.route);return (p.length?p:r.route.map(xy).filter(Boolean)).map((v,j)=>(j?'L':'M')+v.join(' ')).join(' ');
     }).join(' '));
     path.setAttribute('stroke',color);path.setAttribute('stroke-width',2.4);path.setAttribute('fill','none');svg.append(path);
     b.onclick=()=>{path.style.display=path.style.display?'':'none';b.setAttribute('aria-pressed',String(!path.style.display))};
   }
 };
}
