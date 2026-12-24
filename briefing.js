'use strict';
// Deliberately transient. Proposals are never placed in a projected state or a replay.
const active=new WeakMap();
module.exports=function briefing(socket,{locate,io,roomIds,neighbors,fail}){
 socket.on('brief38',(d,ack)=>{
   const {game:g,player:p}=locate(socket);
   if(!g||p?.role!=='survivor'||g.crossroads||g.status!=='playing'||g.phase!=='survivors'||g.editing||
      d?.match!==g.matchId||d.round!==g.round)return fail(ack,'Общий план сейчас недоступен.');
   const now=Date.now();
   if(socket.data.briefAfter>now)return fail(ack,'Подождите немного.');
   socket.data.briefAfter=now+350;
   if(d.intent){
     const {sign,room}=d.intent;
     if(!Number.isInteger(sign)||sign<0||sign>6||!roomIds.has(room))return fail(ack,'Проверьте отметку.');
     for(const u of g.users.values())if(u.role==='survivor'&&u.connected)
       io.to(u.id).emit('intent42',{match:g.matchId,round:g.round,room,sign,id:p.id,name:p.name});
     ack?.({ok:true});
     return;
   }
   if(d.door){
     const {from,to}=d.door;
     if(!roomIds.has(from)||!roomIds.has(to)||!neighbors[from].includes(to))return fail(ack,'Нет такой двери.');
     for(const u of g.users.values())if(u.role==='survivor'&&u.connected)
       io.to(u.id).emit('door41',{match:g.matchId,round:g.round,from,to,name:p.name});
     if(typeof ack==='function')ack({ok:true});
     return;
   }
   let plan=active.get(g);
   if(d.reply){
     if(!plan||plan.id!==d.reply||plan.round!==g.round||plan.match!==g.matchId||plan.owner===p.id||
       !['yes','no'].includes(d.vote))return fail(ack,'Предложение уже изменилось.');
     plan.votes[p.id]={name:p.name,yes:d.vote==='yes'};
   }else{
     if(!Array.isArray(d.rows)||!d.rows.length||d.rows.length>3)return fail(ack,'Выберите героев.');
     const rows=[];
     for(const r of d.rows){
       const h=g.players.get(r?.id);
       if(h?.role!=='survivor'||!h.hp||h.escaped||h.acted||rows.some(a=>a.id===r.id)||
         !['move','search','repair','clear-fear','unbarricade','use-special','give'].includes(r.type)||
         !Array.isArray(r.path)||r.path[0]!==h.position||r.path.length>(r.type==='move'?(h.character==='william'?4:3):1)||
         r.path.some((v,i)=>!roomIds.has(v)||i&&(!neighbors[r.path[i-1]].includes(v)||g.barricades.has([v,r.path[i-1]].sort().join('|')))))
         return fail(ack,'Положение изменилось. Обновите план.');
       const row={id:h.id,type:r.type,path:r.path.slice()};
       if(r.type==='give'){
         const to=g.players.get(r.to),item=h.inventory.find(a=>a.uid===r.item);
         if(!item||to?.role!=='survivor'||to===h||!to.hp||to.escaped)return fail(ack,'Проверьте получателя и предмет.');
         row.to=to.id;row.item=item.uid;row.label=item.name;
       }
       rows.push(row);
     }
     plan={match:g.matchId,round:g.round,id:require('node:crypto').randomUUID(),owner:p.id,name:p.name,rows,votes:{}};
     active.set(g,plan);
   }
   for(const u of g.users.values())if(u.role==='survivor'&&u.connected)io.to(u.id).emit('brief38',plan);
   if(typeof ack==='function')ack({ok:true});
 });
};
