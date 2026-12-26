'use strict';
(function(root){
 const live=p=>p.role==='survivor'&&p.hp>0&&!p.escaped;
 const owns=(p,k)=>p.inventory?.some(c=>c.kind===k);
 const edge=(a,b)=>[a,b].sort().join('|');
 const first=p=>p.characterName.split(' ')[0];
 const titles={move:'Идти',meet:'Встретиться',repair:'Ремонт',search:'Обыск',request:'Нужен предмет'};
 const codes=path=>path.map(id=>id.toUpperCase().replace(/^K/,'К').replace(/^Z/,'З').replace(/^S/,'С')).join(' → ');
 function impact(s,h,path){
   const gates=path.slice(1).map((id,i)=>edge(path[i],id)).filter(id=>s.barricades.includes(id));
   const noise=h.character==='william'&&path.length===4&&!s.flare;
   const dest=path.at(-1),fear=h.fear||0;
   const dice=h.role==='survivor'&&s.killerCharacter==='ghost'&&s.killerPosition===dest&&fear<2&&!(h.skill?.startsWith('Самообладание')&&!h.spent)?4-fear-1:null;
   return {gates,noise,dice};
 }
 function advice(s,h,c,path){
   if(!h||!c||s.spectator||h.role!=='survivor')return '';
   const routeTo=id=>codes(path(h.position,id,15)||[])||'путь перекрыт';
   if(!s.crossroads){
     const candidate=s.players.filter(p=>live(p)&&p.id!==h.id&&p.position&&(
       c.kind==='herb'&&h.hp>1&&p.hp===1||c.kind==='sedative'&&!h.fear&&p.fear||
       c.kind==='toolbox'&&h.character!=='johnson'&&p.character==='johnson'&&!s.radio.complete||
       c.kind==='lantern'&&h.character==='sofia'&&!owns(p,'lantern')))
       .map(p=>({p,n:path(h.position,p.position,15)?.length})).filter(v=>v.n).sort((a,b)=>a.n-b.n)[0];
     if(candidate)return 'Кому пригодится · '+first(candidate.p)+' · '+({herb:'ранение',sedative:'страх '+candidate.p.fear,toolbox:'ремонт +3 ⚙',lantern:'тайный ход'})[c.kind]+'. '+(candidate.n===1?'Можно встретиться здесь.':'К союзнику · '+routeTo(candidate.p.position));
   }
   const pair={ammo:'revolver',revolver:'ammo'}[c.kind];
   if(pair){
     if(owns(h,pair))return 'Комплект у героя · защита +4 за один патрон.';
     const other=!s.crossroads&&s.players.find(p=>live(p)&&p.id!==h.id&&owns(p,pair));
     if(!other)return pair==='ammo'?'Нужна коробка патронов.':'Нужен револьвер.';
     const route=path(h.position,other.position,15);
     const where=other.position===h.position?'рядом':route?.length?routeTo(other.position):'путь перекрыт';
     return first(other)+' · '+(pair==='ammo'?'есть патроны':'есть револьвер')+' · '+where+'. Вместе дают +4 к защите.';
   }
   if(c.kind==='map')return 'Ключи '+(s.crossroads?h.keys:s.keysFound)+'/'+s.keysRequired+' · для побега через З5. Единственный экземпляр в экипировке. До выхода · '+routeTo('z5');
   if(c.kind==='key')return 'Ключ не занимает места. Не хватает ещё '+Math.max(0,s.keysRequired-(s.crossroads?h.keys:s.keysFound)-1)+' после получения.';
   if(c.kind==='toolbox')return s.radio.complete?'Ремонт уже завершён.':'До вызова помощи · '+(5-s.radio.progress)+' ⚙. Ящик даёт '+(h.character==='johnson'?3:2)+' ⚙ до бонусов.';
   if(c.kind==='sedative'&&h.fear)return 'Защита после применения · '+(4-h.fear)+' → 4 кубика.';
   if(c.kind==='herb'&&h.hp===1)return 'Восстановит одно здоровье.'+(s.flare?'':' ▲ Шум.');
   if(c.kind==='axe')return 'На карте · снять одну баррикаду. В бою · +1 к защите. После выбора топор расходуется.';
   if(c.kind==='lantern')return h.character==='sofia'?'София проходит тайным ходом за дополнительное действие.':'Открывает тайные проходы. Фонарь остаётся у героя.';
   return c.defense?'Защита +'+c.defense+' · '+(c.persistent?'остаётся у героя':'уйдёт в сброс'):'';
 }
 function conflicts(s,h,order,all){
   const list=[];
   if(order.path[0]!==h.position)list.push('Герой сменил комнату');
   if(impact(s,h,order.path).gates.length)list.push('Путь перекрыт баррикадой');
   if(order.task==='repair'&&(s.radio.complete||s.radio.repairedThisRound&&order.round===s.round))list.push('Ремонт недоступен');
   for(const [id,p] of Object.entries(all||{})){
     if(id===h.id||p.round!==order.round)continue;
     const other=s.players.find(o=>o.id===id&&live(o));if(!other)continue;
     if(p.task==='repair'&&order.task==='repair')list.push('Ремонт также планирует '+first(other)+'. За раунд доступен один ремонт');
     if(p.task==='search'&&order.task==='search'&&s.searchCardsLeft===1)list.push('Последнюю карту поиска также планирует взять '+first(other));
     if(p.task==='meet'&&order.task==='meet'&&p.path.at(-1)!==order.path.at(-1))list.push(first(other)+' ждёт в другой комнате');
   }
   return list;
 }
 function review(report){
   const {events,actors,outcome}=report,rows=[];
   const hero=id=>actors.find(p=>p.id===id)?.name;
   let missed=0;
   for(const [i,e] of events.entries()){
     if(e.discarded?.includes('План здания'))rows.push({at:i+1,text:'План здания сброшен.'});
     if(e.review?.kind==='repair'||e.review?.kind==='route')missed++;
     if(e.combat&&!e.combat.defended&&e.combat.strength>e.combat.total)rows.push({at:i+1,text:e.combat.target+' · до успешной защиты не хватило '+(e.combat.strength-e.combat.total)+'.'});
   }
   const loud=actors.filter(a=>a.id!=='killer'&&a.noise).sort((a,b)=>b.noise-a.noise)[0];
   const unused=(outcome?.finalBags||[]).filter(p=>p.items.length).map(p=>hero(p.id)+' · '+p.items.join(', '));
   const byRoom=new Map();
   for(const e of events)if(e.review?.room){
     const key=e.review.room;byRoom.set(key,(byRoom.get(key)||0)+1);
   }
   return {rows,unused,loud,missed,rooms:[...byRoom].sort((a,b)=>b[1]-a[1])};
 }
 function ending(s,kind){
   if(s.winner==='shared')return 'shared';
   if(s.winner==='monster')return s.killerCharacter;
   if(kind==='plan'||/Эвакуац/.test(s.endReason))return 'evac';
   if(kind==='garden'||/Сад|потайно/.test(s.endReason))return 'garden';
   if(kind==='radio'||/Спасател|служба спасения|помощь прибыла/i.test(s.endReason))return 'radio';
   return 'door';
 }
 const model={live,owns,first,codes,titles,impact,advice,conflicts,review,ending};
 if(typeof module==='object')module.exports=model;else root.guide45=model;
})(typeof window==='object'?window:null);
