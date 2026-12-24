'use strict';
// A pending invitation belongs to the current connections and is never saved in a checkpoint.
const inbox=new WeakMap();
const {neighbors,passageExits}=require('./public/manor');
function voters(g){
  return [...g.users.values()].filter(u=>!u.bot&&!u.proxy&&u.connected&&
    (!g.crossroads||u.role==='monster'||u.heroIds.some(id=>{
      const h=g.players.get(id);return h?.hp&&!h.escaped;
    })));
}
function pauseView(g,p){
  if(g.status!=='playing')return;
  const seats=voters(g);
  return {active:!!g.tablePaused,allowed:seats.includes(p)&&!g.editing,
    mine:!!p.pauseYes,total:seats.length,count:seats.filter(u=>u.pauseYes).length};
}
function resetVotes(g){for(const u of g.users.values())delete u.pauseYes}
function canTrade(g){
  return g.phase==='survivors'&&!g.actingHeroId&&!g.pendingAttack&&!g.pendingAmulet&&
    !g.maniacBarricades&&![...g.players.values()].some(h=>h.pendingSearch);
}
function connect(socket,{locate,io,paused,broadcast,fail,token,roomIds,roomName}){
  socket.on('table-vote',(d,ack)=>{
    const {game:g,player:p}=locate(socket);
    if(!g||g.status!=='playing'||g.editing||!voters(g).includes(p)||d?.matchId!==g.matchId)
      return fail(ack,'Голосование недоступно.');
    if(d.vote==='resume'&&g.tablePaused){
      g.tablePaused=false;resetVotes(g);
    }else if(!paused(g)&&typeof d.vote==='boolean'){
      p.pauseYes=d.vote;
      if(voters(g).every(u=>u.pauseYes)){g.tablePaused=true;resetVotes(g)}
    }else return fail(ack,'Проверьте состояние паузы.');
    ack?.({ok:true});broadcast(g);
  });
  const teammate=(g,p)=>g?.status==='playing'&&!g.crossroads&&!g.editing&&!paused(g)&&
    p?.role==='survivor'&&p.connected&&!p.bot&&g.users.get(p.id)===p;
  const owned=(g,p,id)=>p.heroIds.includes(id)&&g.players.get(id)?.controllerId===p.id;
  function valid(g,p,q,d){
    if(!teammate(g,p)||!teammate(g,q)||p===q||!owned(g,p,d.hero))return false;
    if(d.kind!=='control')return true;
    return canTrade(g)&&(d.swap?owned(g,q,d.swap):p.heroIds.length>1);
  }
  socket.on('council-offer',(d,ack)=>{
    const {game:g,player:p}=locate(socket),q=g?.users.get(d?.to);
    if(!g||!d||g.matchId!==d.matchId||!valid(g,p,q,d)||socket.data.offerAfter>Date.now())
      return fail(ack,'Проверьте состав команды и завершите действие героя.');
    const h=g.players.get(d.hero),now=Date.now();
    let text;
    if(d.kind==='control'){
      text='Передать вам управление — '+h.name+(d.swap?' в обмен на '+g.players.get(d.swap).name:'');
    }else if(d.kind==='item'){
      const c=h.inventory.find(c=>c.uid===d.item);
      if(c)text=h.name+' предлагает предмет «'+c.name+'». Передача — отдельное действие.';
    }else if(d.kind==='route'&&Array.isArray(d.route)&&d.route.length>=2&&d.route.length<=5&&d.route.every((id,i)=>roomIds.has(id)&&(!i||neighbors[d.route[i-1]].includes(id)||passageExits[d.route[i-1]]?.includes(id)))&&d.route[0]===h.position){
      text=h.name+' предлагает маршрут · '+d.route.map(roomName).join(' → ');
    }else if(['go','ammo','block','exit'].includes(d.kind)&&roomIds.has(d.room)){
      const job={go:'Перейдите сюда',ammo:'Передайте мне патроны',block:'Поставьте баррикаду',exit:'Встречаемся у выхода'};
      if(d.kind!=='exit'||['k1','z5'].includes(d.room))text=job[d.kind]+' · '+roomName(d.room);
    }else if(['repair','search','meet'].includes(d.kind)&&roomIds.has(d.room)){
      text=({repair:'Предлагаю ремонт',search:'Предлагаю поиск',meet:'Предлагаю встречу'})[d.kind]+' · '+roomName(d.room);
    }
    if(!text)return fail(ack,'Предложение устарело.');
    if(inbox.get(q)?.until>now&&inbox.get(q).frame===g.frame26)return fail(ack,'Союзник ещё отвечает.');
    const id=token().slice(0,16);
    inbox.set(q,{id,from:p.id,to:q.id,frame:g.frame26,matchId:g.matchId,until:now+30000,
      hero:h.id,swap:d.swap||null,kind:d.kind});
    socket.data.offerAfter=now+800;
    io.to(q.id).emit('council-card',{id,from:p.name,text,matchId:g.matchId,frame:g.frame26});
    ack?.({ok:true});
  });
  socket.on('council-answer',(d,ack)=>{
    const {game:g,player:q}=locate(socket),card=inbox.get(q);
    if(!card||card.id!==d?.id||typeof d.accept!=='boolean')return fail(ack,'Нет такого предложения.');
    inbox.delete(q);
    const p=g?.users.get(card.from);
    if(!g||card.to!==q.id||card.matchId!==g.matchId||card.frame!==g.frame26||
        card.until<Date.now()||!valid(g,p,q,card))return fail(ack,'Ход изменился. Предложите ещё раз.');
    if(d.accept&&card.kind==='control'){
      const give=(from,to,id)=>{
        const h=g.players.get(id);
        from.heroIds=from.heroIds.filter(x=>x!==id);to.heroIds.push(id);
        h.controllerId=to.id;g.owners.set(h.character,to);
      };
      give(p,q,card.hero);if(card.swap)give(q,p,card.swap);
      for(const u of [p,q])if(!u.heroIds.includes(u.activeHeroId))u.activeHeroId=u.heroIds[0];
      broadcast(g);
    }
    io.to(p.id).emit('council-result',{matchId:g.matchId,name:q.name,accepted:d.accept});
    ack?.({ok:true});
  });
}
module.exports={connect,pauseView,resetVotes,canTrade};
