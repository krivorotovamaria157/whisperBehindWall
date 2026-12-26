const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
process.env.PORT='7219';
process.env.NODE_TEST_CONTEXT='ui';
const local=require('../server');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
 const errors=[];
 try{
   const players=[];
   let url='http://localhost:7219/';
   for(const role of ['survivor','monster']){
     const p=await browser.newPage({viewport:{width:1366,height:880}});
     players.push(p);
     p.on('pageerror',e=>errors.push(e.message));
     await p.goto(url);
     await p.waitForSelector('#connection.online');
     await p.fill('#player-name',role);
     if(role==='monster')await p.check('input[value="'+role+'"]');
     await p.click('#enter-btn');
     await p.waitForSelector('#lobby:not(.hidden)');
     url=p.url();
   }
   const [a,b]=players;
   for(const p of players)await p.click('#ready-btn');
   await a.click('#start-btn');
   for(const p of players){
     await p.waitForSelector('#game.screen33');
     await p.keyboard.press('Escape');
     await p.waitForSelector('#tour53',{state:'hidden'});
   }
   await a.click('#folio55');
   await a.waitForSelector('#face55.ready .photo40');
   assert.equal(await a.locator('#rooms55 button').count(),15);
   await a.click('#rooms55 [data-site=z5]');
   assert.match(await a.innerText('#bio55'),/Сад/);
   assert.match(await a.innerText('#journey56'),/Перемещений/);
   await a.click('#close55');
   await a.click('#overview55');
   assert.equal(await a.locator('.node55').count(),15);
   await a.click('#overview55');
   await b.click('#folio55');
   await b.click('#cast55 [data-cast=hero-marco]');
   assert.doesNotMatch(await b.innerText('#bio55'),/Аптечка|Холл|Рюкзак/);
   await b.click('#rooms55 [data-site=k2]');
   assert.equal(await b.locator('#journey56').count(),0);
   await b.click('#close55');
   await a.click('#more53');
   await a.click('#minimal56');
   await a.waitForSelector('#game.clean56');
   assert(!await a.isVisible('#seats33'));
   assert(await a.isVisible('#actions [data-action=move]'));
   await a.hover('#bag53');
   await a.waitForSelector('#inventory');
   await a.click('#more53');
   await a.click('#minimal56');
   await a.click('#more53');
   await a.click('#order55');
   await a.waitForSelector('#actions .blocked55');
   await a.click('#more53');
   await a.click('#prefs54');
   for(const q of ['low','high','auto']){
     await a.selectOption('#preset56',q);
     assert.equal(await a.getAttribute('#manor-map','data-quality'),q);
     assert.equal(await a.getAttribute('#manor-map','data-fps38'),'60');
   }
   await a.check('#ears55');
   await a.click('#opts54 button');
   const pan=await a.evaluate(async()=>{
     const sound=window.WhisperSound,ctx=AudioContext.prototype,old=ctx.createPanner,nodes=[];
     ctx.createPanner=function(...args){
       const n=old.apply(this,args);nodes.push(n);return n;
     };
     try{
       sound.setEnabled(true);sound.unlock();
       await new Promise(resolve=>requestAnimationFrame(resolve));
       sound.play('move',0,.2,0,{steps:2,walls:1,room:'k5',ear:'s1'});
       return nodes.some(n=>n.panningModel==='HRTF');
     }finally{ctx.createPanner=old}
   });
   assert.equal(pan,true);
   await a.setViewportSize({width:390,height:844});
   await a.click('#touch47');
   await a.waitForSelector('#hand47[open] #tabs55 button');
   assert.deepEqual(errors,[]);
   console.log('Routes, compact view, graphics profiles, room atlas, dossiers, private inventory, overview, ordering, HRTF and mobile controls passed');
 }finally{await browser.close();local.server.close()}
})().catch(err=>{console.error(err);process.exit(1)});
