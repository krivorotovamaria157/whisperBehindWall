'use strict';
// A reproducible offline diagnostic, isolated from live rooms.
process.env.MANOR_SIM='1';
const {simulate}=require('../server');
const ids=Object.keys(require('../public/content').survivors);
const teams=ids.flatMap((a,i)=>ids.slice(i+1).flatMap((b,j)=>ids.slice(i+j+2).map(c=>[a,b,c])));
const results=[];
for(const hunter of ['butcher','maniac','ghost']){
 const row={hunter,games:0,wins:0,rounds:0,unseen:0,errors:0};
 for(let i=0;i<200;i++){
   let seed=38155+i;
   const draw39=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
   const prev=Math.random;
   let r;
   try{Math.random=draw39;r=simulate({hunter,team:teams[i%teams.length],level:2,draw39,study44:'current'})}
   finally{Math.random=prev}
   if(r.error){row.errors++;continue}
   row.games++;row.rounds+=r.round;row.wins+=Number(r.winner==='survivors');row.unseen+=Number(r.neverOffered);
 }
 results.push(row);
}
console.table(results);
if(results.some(r=>r.errors))process.exitCode=1;
else require('fs').writeFileSync(require('path').join(__dirname,'../public/balance48.json'),JSON.stringify(results,null,2)+'\n');
