// Advice only. No pending state is included in saves, public snapshots or replays.
module.exports=({alive,paused,maxSlots,pathBetween,token})=>{
 const pending=new WeakMap();
 return (game,user,data)=>{
   if(!game||game.status!=='playing'||game.crossroads||game.editing||user?.role!=='survivor'||
      !user.connected||paused(game)||!data||data.matchId!==game.matchId)return;
   const now=Date.now(),heroes=alive(game);
   const list=(pending.get(game)||[]).filter(p=>p.until>now&&p.matchId===game.matchId&&p.round===game.round);
   pending.set(game,list);
   const reply=data.reply!==undefined;
   const p=reply?list.find(q=>q.id===data.reply):data;
   if(!p||!['item','route'].includes(p.kind))return;
   const from=heroes.find(h=>h.id===p.from),to=heroes.find(h=>h.id===p.to);
   if(!from||!to||from.controllerId===to.controllerId)return;
   const users=[from.controllerId,to.controllerId];
   if(user.id!==users[Number(reply)]||users.some(id=>!game.users.get(id)?.connected||game.users.get(id).bot))return;
   if(reply&&(typeof data.accept!=='boolean'||users[0]!==p.sender||users[1]!==p.receiver))return;
   if(!reply&&list.some(q=>q.sender===user.id))return;
   const item=p.kind==='item'&&from.inventory.find(c=>c.uid===p.uid);
   const path=p.kind==='route'&&pathBetween(game,to.position,p.room,15);
   if(p.kind==='item'?(!item||from.position!==to.position||to.inventory.length>=maxSlots(to)):(!path||path.length<2))return;
   if(reply&&(from.position!==p.origin||to.position!==p.start||String(path)!==String(p.path)))return;
   const message=reply?{...p,accepted:data.accept}:{
     id:token(),matchId:game.matchId,round:game.round,until:now+20000,
     from:from.id,to:to.id,sender:users[0],receiver:users[1],origin:from.position,start:to.position,
     kind:p.kind,...(item?{uid:item.uid,item:item.name,path:false}:{room:p.room,path})};
   if(reply)list.splice(list.indexOf(p),1);
   else list.push(message);
   return {users,message};
 };
};
