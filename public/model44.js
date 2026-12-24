'use strict';
// Everything in the live notebook is derived from the viewer's own snapshot.
(function(root){
 const has=(p,k)=>p?.inventory?.some(c=>c.kind===k);
 const live=s=>s.players.filter(h=>h.role==='survivor'&&h.hp&&!h.escaped);
 const edge=(a,b)=>[a,b].sort().join('|');
 const firstName=p=>(p.characterName||p.name).split(' ')[0];
 function exits(s,h){
   if(h?.role!=='survivor'||s.spectator)return [];
   const group=s.crossroads?[h]:live(s),n=s.crossroads?h.keys:s.keysFound;
   const owner=group.find(p=>has(p,'map'));
   const record=!s.crossroads&&s.finds?.find(f=>f.name==='План здания');
   const offered=s.supplyChoices?.some(k=>k.kind==='map');
   const lost=!owner&&!offered&&(s.equipmentCardsLeft===0||record&&['Сброшено','Пропущено','Использовано'].includes(record.status));
   const grant=owner?'План здания · '+firstName(owner):offered?'План на раздаче · возьмите его сейчас':lost?(record?'План недоступен · находка раунда '+record.round:'План недоступен · экипировка исчерпана'):
     s.crossroads?'Нужен личный план здания из экипировки':'Нужен план из экипировки · при обыске он не выпадает';
   const wait=s.radio.countdown;
   const routes=['k1','z5'].map(id=>{
     const missing=group.filter(p=>p.position!==id).map(firstName);
     const ready=!!group.length&&!missing.length&&n>=s.keysRequired&&(id==='k1'||!!owner);
     return {id,title:id==='k1'?'Холл · К1':'Сад · З5',ready,closed:id==='z5'&&!!lost,
       rows:['Ключи '+n+'/'+s.keysRequired+' · На месте '+(group.length-missing.length)+'/'+group.length,
         id==='z5'?grant:lost?'Путь без плана здания':'',missing.length?'Ждём · '+missing.join(', '):'',ready?'Проверка в начале хода выживших':''].filter(Boolean)};
   });
   const {complete,progress,repairedThisRound}=s.radio;
   routes.push({id:'s1',title:'Передатчик · С1',ready:complete,rows:complete?['До помощи · '+wait+' раунд(а)']:['Шестерёнки '+progress+'/5 · нужно ещё '+(5-progress),
     repairedThisRound?'Следующий ремонт в новом раунде':s.killerPosition==='s1'?'Убийца мешает ремонту':'Ремонт доступен в Гостиной']});
   if(s.routes?.length&&!s.reward)for(const r of s.routes.filter(r=>r.id==='rescue')){
     const step=r.progress||0;
     routes.push({id:r.locations?.[step],title:'Эвакуация · план',rows:['Выполнено '+step+'/'+r.steps.length,'Проверка после экипировки']});
   }
   return routes;
 }
 function repair(s,h,kind){
   const amount=(kind==='toolbox'?(h.character==='johnson'?3:2):1)+Number(s.reward==='signal')+Number(!!h.skill?.includes('Механик'));
   return Math.min(5,s.radio.progress+amount);
 }
 function combo(cards){
   const count=k=>cards.filter(c=>c.kind===k).length,shots=count('revolver')?count('ammo'):0;
   return shots?'Револьвер + патроны · защита +4 · выстрелов '+shots:
     count('revolver')?'Нужны патроны':count('ammo')?'Нужен револьвер':'';
 }
 function type(c){
   if(c.kind==='amulet')return 'Одноразовый · защита от карты';
   if(c.persistent||['lantern','map','revolver'].includes(c.kind))return 'Постоянный';
   return 'Одноразовый';
 }
 function zones(s,h,kind,manor){
   if(!h?.position)return [];
   const here=h.position,near=manor.neighbors[here]||[];
   if(['axe','unbarricade','barricade','block','frenzy'].includes(kind)){
     const remove=['axe','unbarricade'].includes(kind);
     return near.filter(n=>!!manor.doorMarks[edge(here,n)]&&s.barricades.includes(edge(here,n))===remove)
       .map(n=>({door:edge(here,n),label:remove?'×':'+',danger:remove}));
   }
   if(kind==='flare')return s.killerPosition?[{id:s.killerPosition,label:'✹ Шум'}]:[{id:here,label:'✹ Скрыть шумы'}];
   if(kind==='roar'||kind==='scream')return [here,...near].map(id=>({id,label:'Страх',danger:true}));
   if(kind==='repair'||kind==='toolbox')return [{id:'s1',label:'⚙ '+repair(s,h,kind)+'/5'}];
   if(kind==='camera')return [{id:here,label:'▲ Шум'}];
   if(kind==='bandage'||kind==='herb')return [{id:here,label:'+1 ♥'}];
   if(kind==='clear-fear'||kind==='sedative')return [{id:here,label:'Страх 0'}];
   if(kind==='secret-step')return (manor.passageExits[here]||[]).map(id=>({id,label:'Выход'}));
   if(kind==='trap')return [{id:here,label:'+2 защита'}];
   return [];
 }
 function moments(events){
   const result=[];let ready=new Set();
   for(const [i,e] of events.entries()){
     if(e.combat)result.push({at:i+1,round:e.round,kind:'fight',text:e.combat.target+' · '+e.combat.total+' / '+e.combat.strength});
     if(e.review?.text)result.push({at:i+1,round:e.round,kind:'option',text:e.review.text});
     if(!e.snapshot)continue;
     const next=new Set(e.snapshot.readyExit||[]);
     const lost=[...ready].filter(id=>!next.has(id)&&e.snapshot.team?.some(p=>p.id===id&&!p.escaped));
     if(lost.length)result.push({at:i+1,round:e.round,kind:'exit',text:'Условия выхода были собраны, но перестали выполняться до проверки.'});
     ready=next;
   }
   return result;
 }
 const model={exits,repair,combo,type,zones,moments,has,live,edge,firstName};
 if(typeof module==='object')module.exports=model;else root.manor44=model;
})(typeof window==='object'?window:null);
