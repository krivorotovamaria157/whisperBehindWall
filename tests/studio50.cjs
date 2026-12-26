// Verify appearance, quality controls, audio assets and legal drag targets in an isolated lesson.
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
process.env.PORT='7200';
process.env.NODE_TEST_CONTEXT='ui';
const local=require('../server');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
 try{
   const p=await browser.newPage({viewport:{width:1366,height:880}}),errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
   await p.addInitScript(()=>localStorage.setItem('screen33','1'));
   await p.goto('http://localhost:7200/');
   await p.waitForSelector('#connection.online');
   await p.click('#trials');
   await p.click('[data-trial=pair39]');
   await p.waitForSelector('#game.screen33');
   const lengths=await p.evaluate(async()=>{
     const ctx=new OfflineAudioContext(1,24000,24000);
     return Promise.all(['pulse','foley'].map(async name=>{
       const bytes=await (await fetch('/assets/'+name+'50.wav')).arrayBuffer();
       return (await ctx.decodeAudioData(bytes)).duration;
     }));
   });
   assert.equal(lengths[0],24);
   assert(Math.abs(lengths[1]-15.42)<=1.01/24000);
   await p.click('#gear35');
   for(const key of ['film50','score50','autoHero50','scale50','foley50']){
     await p.uncheck('#'+key);
     assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),'off');
     await p.check('#'+key);
   }
   for(const q of ['low','normal','high','ultra','auto']){
     await p.selectOption('#quality36',q);
     await p.waitForFunction(value=>document.querySelector('#manor-map').dataset.quality===value,q);
   }
   await p.keyboard.press('Escape');
   const cdp=await p.context().newCDPSession(p);
   const heap=async()=>{await p.requestGC();return (await cdp.send('Runtime.getHeapUsage')).usedSize};
   const start=await heap();
   await p.evaluate(()=>{
     for(let i=0;i<100;i++){
       document.querySelector('#round49 [data-trade49]').click();
       document.querySelector('#trade49').close();
     }
   });
   const end=await heap();console.log({start,end});
   assert(end<start+8000000);
   await p.locator('#inventory [data-object26=ammo]').first().dragTo(p.locator('#seats33 [data-seat33=hero-william]'));
   await p.waitForFunction(()=>localStorage.getItem('trial-pair39')==='1');
   assert.deepEqual(errors,[]);
   console.log('Audio, quality, preferences, memory and drag transfer OK');
 }finally{await browser.close();local.server.close()}
})().catch(err=>{console.error(err);process.exit(1)});
