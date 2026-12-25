'use strict';
(function(root){
 const filters={move:'Переходы',noise:'Шумы',find:'Находки',fight:'Стычки',hurt:'Ранения',repair:'Ремонт',wall:'Баррикады'};
 function category(e){
   const k=e.sound||e.cue;
   for(const [key,cues] of Object.entries({move:['move','secret-step','adrenaline','escape','hunter'],noise:['noise','whiskey','camera','flare'],find:['key','search','pickup','supply','exchange'],fight:['combat','encounter','gunshot','steel'],hurt:['wound','heal'],repair:['repair','radio'],wall:['axe','build','break','barricade']}))
     if(cues.includes(k))return key;
   if(/баррикад/i.test(e.text))return 'wall';
   if(/шестерён|ремонт|передатчик/i.test(e.text))return 'repair';
   if(/получен|находк|выбрана|экипировк/i.test(e.text))return 'find';
   if(/шум/i.test(e.text))return 'noise';
   return '';
 }
 function exit(s,h,id,path){
   const team=s.players.filter(p=>p.role==='survivor'&&p.hp>0&&!p.escaped&&(!s.crossroads||p.id===h.id));
   const keys=s.crossroads?h.keys:s.keysFound,owner=team.find(p=>p.inventory?.some(c=>c.kind==='map'));
   const rows=team.map(p=>{
     const rooms=path(p.position,id,15);
     const direct=path(p.position,id,15,true);
     const blocked=direct.slice(1).filter((r,i)=>s.barricades.includes([r,direct[i]].sort().join('|')));
     return {p,rooms,blocked,steps:rooms.length-1,turns:Math.ceil((rooms.length-1)/(p.character==='william'?3:2))};
   });
   return {keys,owner,rows,ready:!!team.length&&keys>=s.keysRequired&&(id!=='z5'||!!owner)&&rows.every(r=>r.steps===0)};
 }
 function awards(report){
   const team=report.actors.filter(a=>a.id!=='killer'),rows=[];
   function best(name,field,pool=team,min=false){
     const score=a=>a[field]||0;
     if(!pool.length)return;
     const n=(min?Math.min:Math.max)(...pool.map(score));
     if(!min&&!n)return;
     rows.push([name,pool.filter(a=>score(a)===n).map(a=>a.name).join(' · '),n]);
   }
   best('Инженер','gears');best('Искатель','keys46');best('Несломленный','guards');
   best('Тихая тень','noise',team.filter(a=>a.steps||a.repairs||a.finds||a.heals||a.gifts),true);
   best('Спаситель','heals');best('Безжалостный','damageDealt',report.actors.filter(a=>a.id==='killer'));
   const heat={},items={};
   for(const r of report.routes)for(const id of r.route.slice(1))heat[id]=(heat[id]||0)+1;
   for(const f of report.outcome?.finds||[]){
     const v=items[f.kind]??={seen:0,taken:0,used:0};
     v.seen++;if(f.kept)v.taken++;if(f.used)v.used++;
   }
   return {rows,heat,items};
 }
 function movie(report){
   const events=report.events,chosen=new Set(),last=events.length-1;
   if(last<0)return [];
   const take=(match,n=1,score=()=>0)=>events.map((e,i)=>({e,i})).filter(({e,i})=>i<last&&match(e)).sort((a,b)=>score(b.e)-score(a.e)).slice(0,n).forEach(({i})=>chosen.add(i));
   take(e=>e.move,2);take(e=>e.found||e.offeredMap||e.cue==='key'||/План здания/.test(e.text),3,e=>Number(/План здания/.test(e.text)));
   take(e=>e.combat,5,e=>Number(e.combat.lastHeart)*5+Number(!e.combat.defended)*2+e.combat.strength/20);
   take(e=>e.review,3);take(e=>['repair','wound','radio','plan'].includes(e.cue),3);
   for(let i=last-1;i>=Math.max(0,last-2);i--)chosen.add(i);
   const beats=[{at:0,kind:'intro'},...[...chosen].sort((a,b)=>a-b).map(at=>({at,kind:'event'})),{at:last,kind:'end'},{at:last,kind:'stats'}];
   const seconds=Math.max(30,Math.min(90,beats.length*4.4));
   return beats.map(b=>({...b,ms:seconds*1000/beats.length}));
 }
 const api={filters,category,exit,awards,movie};
 if(typeof module==='object')module.exports=api;else root.story46=api;
})(typeof window==='object'?window:null);
