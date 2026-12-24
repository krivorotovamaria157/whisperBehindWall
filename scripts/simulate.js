'use strict';
process.env.MANOR_SIM='1';
const {simulate}=require('../server');
const fs=require('node:fs');
const heroes=Object.keys(require('../public/content').survivors);
const teams=heroes.flatMap((a,i)=>heroes.slice(i+1).flatMap((b,j)=>heroes.slice(i+j+2).map(c=>[a,b,c])));
const groups={},errors={};
let total=0,longest=0;
const cases=[];
for(const hunter of ['ghost','butcher','maniac'])
for(const team of teams)
for(let difficulty=0;difficulty<=4;difficulty++)
for(let flags=0;flags<4;flags++)
for(let huntLevel=1;huntLevel<=3;huntLevel++)
for(let level=1;level<=3;level++){
 const plans=!!(flags&1),crossroads=!!(flags&2);
 cases.push({huntLevel,hunter,team,plans,difficulty,crossroads,level,flags});
}
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const count=500000, workers=5;
const items={};
if(isMainThread){
 Promise.all(Array.from({length:workers},(_,i)=>new Promise((resolve,reject)=>{
  const w=new Worker(__filename,{workerData:i});
  w.once('message',resolve);w.once('error',reject);w.once('exit',()=>reject(Error('Missing report')));
 }))).then(results=>{
 for(const result of results){
   longest=Math.max(longest,result.longest);total+=result.total;
   for(const [key,g] of Object.entries(result.groups))for(const [field,n] of Object.entries(g)){
     const row=groups[key]??={};row[field]=(row[field]||0)+n;
   }
   for(const [kind,row] of Object.entries(result.items)){
     const a=items[kind]??={};
     for(const [key,n] of Object.entries(row))a[key]=(a[key]||0)+n;
   }
   for(const [key,n] of Object.entries(result.errors))errors[key]=(errors[key]||0)+n;
 }
 if(total!==count||new Set(Array.from({length:count},(_,i)=>i*997%cases.length)).size!==cases.length)throw Error('Coverage');
 console.log('covered',cases.length);
 report();
 });
}else{
for(let i=workerData;i<count;i+=workers){
 const opts=cases[i*997%cases.length];
 const {hunter,team,difficulty,level,flags}=opts;
 let r=simulate(opts),stopped=0;
 // Replay the same configuration for each capped attempt, retaining its count separately.
 while(r.error==='limit'&&stopped<50){stopped++;r=simulate(opts)}
 if(i%10000===0)console.log(i+1,'games',errors);
 longest=Math.max(longest,r.round);
 total++;
 if(r.error){console.log('unfinished scenario',opts,r.round,r.steps,r.error);errors[r.error]=(errors[r.error]||0)+1;}
 if(!r.error){
   for(const item of r.finds){
     const a=items[item.kind]??={shown:0,taken:0,used:0,won:0};
     a.shown++;if(item.kept){a.taken++;if(item.used)a.used++;if(r.winner==='survivors')a.won++}
   }
 }
 for(const key of ['Все',hunter,...team,team.join(' / '),'Навыки '+difficulty,'Боты '+level,'Охотник '+opts.huntLevel,'В'+level+' У'+opts.huntLevel,['Классика','Планы','На распутье','Оба варианта'][flags]]){
  const g=groups[key]??={n:0,hall:0,garden:0,radio:0,offered:0,empty:0,lossAfterEmpty:0,monster:0,survivors:0,shared:0,rounds:0,steps:0,map:0,escapes:0,stalled:0,plans:0,rewards:0};
  g.n++;g.capped=(g.capped||0)+stopped;
  if(r.error){g.stalled++;continue;}
  g[r.winner]++;g.rounds+=r.round;g.steps+=r.steps;g.map+=Number(!!r.map);
  for(const field of ['hall','garden','radio','offered'])if(r[field])g[field]++;
  for(const name of ['keysReady','radioReady','declined','wonWithKeys','wonAfterRadio','neverOffered'])
    g[name]=(g[name]||0)+Number(!!r[name]);
  g.atGate=(g.atGate||0)+Number(r.opportunity);
  g.missedGate=(g.missedGate||0)+Number(r.opportunity&&!r.hall&&!r.garden);
  if(r.exhausted){g.empty++;if(r.winner==='monster')g.lossAfterEmpty++}
  if(r.escaped||r.hall||r.garden)g.escapes++;
  if(r.plan)g.rewards++;
  if(r.plan==='rescue')g.plans++;
 }
}
parentPort.postMessage({items,groups,total,longest,errors});
}
function report(){
console.log('max rounds',longest);
console.log(total,groups['Все'],errors);
if(Object.keys(errors).length)process.exitCode=1;
else {
 fs.writeFileSync('public/balance.json',JSON.stringify(groups,null,2)+'\n');
 fs.writeFileSync('public/items35.json',JSON.stringify(items,null,2)+'\n');
}
}
