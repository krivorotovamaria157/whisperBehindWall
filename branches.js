'use strict';
// Archive only server-owned copies. A reference is published to participants at game end.
const {serialize,deserialize}=require('node:v8');
const {deflateRawSync,inflateRawSync}=require('node:zlib');
const records=new Map();
const limit=32*1024*1024;
let bytes=0;
function trim(){
  for(const [id,b] of records){
    if(bytes<=limit&&Date.now()-b.touched<3600000)break;
    records.delete(id);bytes-=b.size;
  }
}
function capture(game,user,action,random){
  if(game.simulation||game.branch||!game.matchId||!game.report)return;
  // Discard previous report and nonessential game history. Reissue every seat on restore.
  const snapshot={...game,report:null,log:[],digest:[],nextTasks:{},signals:[],watch:null,finds:[],tasks:{},movement:null};
  const raw=serialize(snapshot);
  const piece=user.role==='monster'?'killer':(action.type==='skill'&&typeof action.heroId==='string'?action.heroId:user.activeHeroId);
  const point={round:game.round,phase:game.phase,step:game.report.events.length,piece,
    type:typeof action.type==='string'?action.type.slice(0,40):'',room:game.players.get(piece)?.position||user.position};
  const id=game.matchId,seat=user.id;
  return ()=>{
    const b=records.get(id)||{points:[],size:0,key:random()};
    records.delete(id);
    const data=deflateRawSync(raw,{level:1});
    b.points.push({point,data,seat});bytes+=data.length;b.size+=data.length;
    while(b.points.length>500){const n=b.points.shift().data.length;bytes-=n;b.size-=n}
    b.touched=Date.now();records.set(id,b);trim();
  };
}
function finish(game){
  trim();
  const b=records.get(game.matchId);if(!b)return;
  if(!b.done){b.done=true;b.touched=Date.now();records.delete(game.matchId);records.set(game.matchId,b)}
  return {key:b.key,points:b.points.map(x=>x.point)};
}
function recover(id,key,index){
  trim();const b=records.get(id);
  if(!b?.done||b.key!==key||!Number.isInteger(index)||!b.points[index])return;
  const {data,seat}=b.points[index];
  return {game:deserialize(inflateRawSync(data)),seat};
}
module.exports={capture,finish,recover};
