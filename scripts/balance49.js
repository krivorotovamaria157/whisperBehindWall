'use strict';
process.env.MANOR_SIM='1';
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const {simulate}=require('../server');
const ids=Object.keys(require('../public/content').survivors);
const teams=ids.flatMap((a,i)=>ids.slice(i+1).flatMap((b,j)=>ids.slice(i+j+2).map(c=>[a,b,c])));
const cases=[];
for(const hunter of ['butcher','ghost','maniac'])
for(const team of teams)
for(const crossroads of [false,true])
for(const plans of [false,true])
for(let level=1;level<=3;level++)
for(let huntLevel=1;huntLevel<=3;huntLevel++)
for(let difficulty=0;difficulty<=4;difficulty++)
for(const priority39 of ['keys','radio'])cases.push({hunter,team,crossroads,plans,level,huntLevel,difficulty,priority39});
const n=100000,threads=5,fs=require('node:fs');
const stats={};
function sum(id,fields){
 const row=stats[id]??={};
 for(const [k,v] of Object.entries(fields))row[k]=(row[k]||0)+Number(v||0);
}
function play(opts,seed,study44){
 let value=seed;
 const draw39=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296};
 const random=Math.random;
 try{Math.random=draw39;return simulate({...opts,study44,draw39})}finally{Math.random=random}
}
if(isMainThread){
 let done=0;
 for(let id=0;id<threads;id++){
   new Worker(__filename,{workerData:id}).on('message',part=>{
     for(const [key,row] of Object.entries(part))sum(key,row);
     if(++done!==threads)return;
     const data=Object.fromEntries(Object.keys(stats).sort().map(key=>[key,stats[key]]));
     if(data.all.n!==n)throw Error('Missing matches');
     console.log(data.all,data.errors);
     fs.writeFileSync(require('node:path').join(__dirname,'../public/balance49.json'),JSON.stringify(data,null,1)+'\n');
   });
 }
}else{
 for(let i=workerData;i<n;i+=threads){
   const opt=cases[i*997%cases.length];
   let r;
   for(let j=0;j<20;j++){
     r=play(opt,Math.imul(i+501,2654435761)+j,'current');
     if(!r.error)break;
     sum('errors',{[r.error]:1});
     if(r.error!=='limit')throw Error('Simulation '+i+' '+r.error);
   }
   if(r.error)throw Error('Unresolved '+i);
   const fields={n:1,rounds:r.round,[r.winner]:1,hall:r.hall,garden:r.garden,radio:r.radio,
     evacuation:/Эвакуация/i.test(r.reason),offered:r.offered,declined:r.declined,keys:r.keysReady,
     exhausted:r.exhausted,death:r.winner==='monster'&&/ранение|погиб|смерт/i.test(r.reason)};
   for(const k of ['all',opt.hunter,'team/'+opt.team.join('-'),'mode/'+Number(opt.crossroads)+Number(opt.plans)+'-'+opt.difficulty,
     'bots/'+opt.level+'-'+opt.huntLevel,'priority/'+opt.priority39])sum(k,fields);
   for(const f of r.finds)sum('item/'+f.kind,{shown:1,taken:f.kept,used:f.used,wins:f.kept&&r.winner==='survivors'});
 }
 parentPort.postMessage(stats);
}
