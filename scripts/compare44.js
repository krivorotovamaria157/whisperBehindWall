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
const n=1000000,threads=6;
const fs=require('node:fs');
const dir='.verification/paired44';
const stats={};
function sum(key,fields){
 const row=stats[key]??={};
 for(const k of Object.keys(fields))row[k]=(row[k]||0)+Number(fields[k]||0);
}
function play(opts,seed,study44){
 let value=seed;
 const draw39=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296};
 const random=Math.random;
 try{Math.random=draw39;return simulate({...opts,study44,draw39})}finally{Math.random=random}
}
if(isMainThread){
 fs.mkdirSync(dir,{recursive:true});
 let count=0;
 Promise.all(Array.from({length:threads},(_,i)=>new Promise((resolve,reject)=>{
  const w=new Worker(__filename,{workerData:i});
  w.on('message',msg=>{
    if(msg.done){for(const [k,v] of Object.entries(msg.done))sum(k,v);resolve()}
    else {count+=msg.inc;if(count%50000===0)console.log(count*2,'games')}
  });
  w.on('error',reject);w.on('exit',()=>reject(Error('missing results')));
 }))).then(()=>{
   if(stats.pairs.n!==n||stats.current.n!==n||stats.printed.n!==n||stats.pairs.changed!==stats.printed.expired||stats.printed.forced>stats.printed.expired)throw Error('inconsistent pairs');
   require('fs').writeFileSync('public/study44.json',JSON.stringify({cases:cases.length,stats},null,2)+'\n');
   console.log(stats.pairs,stats.current,stats.printed);
 });
}else{
 let count=0;
 const path=dir+'/'+workerData+'.json';
 if(process.argv.includes('--resume')&&fs.existsSync(path)){
   Object.assign(stats,JSON.parse(fs.readFileSync(path,'utf8')));
   count=stats.pairs.n;parentPort.postMessage({inc:count});
 }
 for(let i=workerData+count*threads;i<n;i+=threads){
   const opt=cases[i*997%cases.length];
   let a,b,excluded=0,mismatch=0;
   for(;;){
     const seed=Math.imul(i+3000001,2654435761)+excluded;
     a=play(opt,seed,'current');b=play(opt,seed,'printed');
     if(a.deal39!==b.deal39)throw Error('unequal decks '+i);
     if(!a.error&&!b.error){
       if(b.expired44||(a.winner===b.winner&&a.steps===b.steps))break;
       mismatch++;console.warn('Different outcomes before deadline, replacing pair',i,excluded);
     }
     if([a,b].some(r=>r.error&&r.error!=='limit')||++excluded>50)throw Error('failed '+i+' '+a.error+' '+b.error);
   }
   if(!b.expired44&&(a.winner!==b.winner||a.steps!==b.steps))throw Error('unpaired '+i);
   if(b.forced44&&!b.expired44)throw Error('bad bound '+i);
   sum('pairs',{n:1,excluded,mismatch,changed:b.expired44,extraWins:a.winner==='survivors'&&b.winner==='monster',extraShared:a.winner==='shared'&&b.winner==='monster'});
   for(const [rule,r] of [['current',a],['printed',b]]){
     const map=r.finds.find(f=>f.kind==='map');
     const fields={n:1,rounds:r.round,[r.winner]:1,forced:r.forced44,expired:r.expired44};
     for(const label of ['',opt.hunter,'team/'+opt.team.join('-'),opt.priority39,'hunt/'+opt.huntLevel,'hunt/'+opt.hunter+'/'+opt.huntLevel,
       'wound/'+(!r.wound44?'never':r.wound44<=3?'early':'late'),...(r.wound44?['wound/all']:[]),
       'map/'+(!map?'none':!map.kept?'missed':map.round<=4?'early':'late'),opt.crossroads?'individual':'coop'])sum(label?rule+'/'+label:rule,fields);
     for(const f of r.finds)sum(rule+'/item/'+f.kind,{shown:1,taken:f.kept,used:f.used,won:f.kept&&r.winner==='survivors'});
   }
   if(++count%5000===0){
     fs.writeFileSync(path+'.new',JSON.stringify(stats));fs.renameSync(path+'.new',path);
     parentPort.postMessage({inc:5000});
   }
 }
 parentPort.postMessage({done:stats});
}
