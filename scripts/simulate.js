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
for(let level=1;level<=3;level++){
 const plans=!!(flags&1),crossroads=!!(flags&2);
 cases.push({hunter,team,plans,difficulty,crossroads,level,flags});
}
for(let i=0;i<10000;i++){
 const opts=cases[i*997%cases.length];
 const {hunter,team,difficulty,level,flags}=opts;
 const r=simulate(opts);
 if(i%500===499)console.log(i+1,'games',errors);
 longest=Math.max(longest,r.round);
 total++;
 if(r.error){console.log('unfinished scenario',opts,r.round,r.steps,r.error);errors[r.error]=(errors[r.error]||0)+1;}
 for(const key of ['Все',hunter,...team,team.join(' / '),'Навыки '+difficulty,'Боты '+level,['Классика','Планы','На распутье','Оба варианта'][flags]]){
  const g=groups[key]??={n:0,hall:0,garden:0,radio:0,offered:0,empty:0,lossAfterEmpty:0,monster:0,survivors:0,shared:0,rounds:0,steps:0,map:0,escapes:0,stalled:0,plans:0,rewards:0};
  g.n++;
  if(r.error){g.stalled++;continue;}
  g[r.winner]++;g.rounds+=r.round;g.steps+=r.steps;g.map+=Number(!!r.map);
  for(const field of ['hall','garden','radio','offered'])if(r[field])g[field]++;
  if(r.exhausted){g.empty++;if(r.winner==='monster')g.lossAfterEmpty++}
  if(r.escaped||r.hall||r.garden)g.escapes++;
  if(r.plan)g.rewards++;
  if(r.plan==='rescue')g.plans++;
 }
}
console.log('max rounds',longest);
console.log(total,groups['Все'],errors);
if(Object.keys(errors).length)process.exitCode=1;
else fs.writeFileSync('public/balance.json',JSON.stringify(groups,null,2)+'\n');
