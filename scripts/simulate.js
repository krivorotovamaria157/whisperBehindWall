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
const fresh=process.argv.includes('--million43');
const audit=process.argv.includes('--audit42'),count=audit?54000:1000000,workers=audit?4:fresh?Math.min(10,Math.max(2,require('node:os').availableParallelism()-2)):6;
const items={};
if(isMainThread){
 Promise.all(Array.from({length:workers},(_,i)=>new Promise((resolve,reject)=>{
  const w=new Worker(__filename,{workerData:i,argv:audit?['--audit42']:fresh?['--million43']:[]});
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
 if(total!==count||new Set(Array.from({length:count/2},(_,i)=>i*997%cases.length)).size!==cases.length)throw Error('Coverage');
 console.log('covered',cases.length);
 report();
 });
}else{
// Paired deals. Only this offline worker uses a repeatable random stream.
function play39(opts,priority39,seed){
 let s=seed;
 const draw39=()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296};
 const original=Math.random;
 try{Math.random=draw39;return simulate({...opts,draw39,priority39})}
 finally{Math.random=original}
}
const pairs=groups.pairs={both:0,keysOnly:0,radioOnly:0,neither:0};
for(let i=workerData;i<count/2;i+=workers){
 const opts=cases[i*997%cases.length];
 const {hunter,team,difficulty,level,flags}=opts;
 let pair,stopped=0;
 for(;;){
   const seed=Math.imul(i+1+(audit?1000000:fresh?2000000:0),2654435761)+stopped;
   pair=['keys','radio'].map(policy=>play39(opts,policy,seed));
   if(pair[0].deal39!==pair[1].deal39)throw Error('Unequal deals '+i);
   if(!pair.some(r=>r.error==='limit')||stopped>=50)break;
   stopped++;
 }
 const [a,b]=pair.map(r=>r.winner==='survivors');
 pairs[a?b?'both':'keysOnly':b?'radioOnly':'neither']++;
 for(const [j,r] of pair.entries()){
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
 for(const key of ['Все',j?'radio39':'keys39',hunter,...team,team.join(' / '),'Навыки '+difficulty,'Боты '+level,'Охотник '+opts.huntLevel,'В'+level+' У'+opts.huntLevel,['Классика','Планы','На распутье','Оба варианта'][flags]]){
  const g=groups[key]??={n:0,hall:0,garden:0,radio:0,offered:0,empty:0,lossAfterEmpty:0,monster:0,survivors:0,shared:0,rounds:0,steps:0,map:0,escapes:0,stalled:0,plans:0,rewards:0};
  if((audit||fresh)&&!r.error&&r.winner==='monster'&&r.exhausted&&!r.keysReady&&!r.radioReady)g.blocked=(g.blocked||0)+1;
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
}
parentPort.postMessage({items,groups,total,longest,errors});
}
function report(){
console.log('max rounds',longest);
console.log(total,groups['Все'],errors);
if(Object.keys(errors).length)process.exitCode=1;
else {
 groups['Все'].pairs39=groups.pairs;delete groups.pairs;
 if(audit||fresh){
   fs.writeFileSync(fresh?'public/million43.json':'public/audit42.json',JSON.stringify({groups,items,longest},null,2)+'\n');
   return;
 }
 fs.writeFileSync('public/balance.json',JSON.stringify(groups,null,2)+'\n');
 fs.writeFileSync('public/items35.json',JSON.stringify(items,null,2)+'\n');
}
}
