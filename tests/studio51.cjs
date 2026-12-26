// Exercise the interactive search, camera, wheel and the new spoken lines.
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
process.env.PORT='7200';
process.env.NODE_TEST_CONTEXT='ui';
const local=require('../server');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
   const p=await browser.newPage({viewport:{width:1366,height:880}}),errors=[];
   p.setDefaultTimeout(25000);
   p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
   await p.addInitScript(()=>localStorage.setItem('screen33','1'));
   await p.goto('http://localhost:7200/');
   await p.waitForSelector('#connection.online');
   await p.click('#trials');
   await p.click('[data-trial=find43]');
   await p.waitForSelector('#game.screen33');
   const lines=await p.evaluate(async()=>{
     const files=new Set(),ctx=new OfflineAudioContext(1,22050,22050);
     for(const character of ['anna','sofia','william','marco','johnson']){
       for(const kind of [2,4,5,7,12,14,15,51,52]){
         for(let j=0;j<2;j++){
           const take=window.line51({character},kind);
           if(take?.text)files.add(character+'v51'+take.i);
         }
       }
     }
     for(const id of files){
       const clip=await ctx.decodeAudioData(await (await fetch('/assets/voices/'+id+'.wav')).arrayBuffer());
       if(clip.duration<2.8||clip.duration>3.61)throw Error(id);
     }
     return files.size;
   });
   assert.equal(lines,29);
   await p.click('#gear35');
   await p.selectOption('#director51','wide');
   await p.waitForFunction(()=>!!document.querySelector('#manor-map').orbit39);
   for(const mode of ['active','film','free','ally']){
     await p.selectOption('#director51',mode);
     await p.waitForFunction(v=>document.querySelector('#manor-map').camera51===v,mode);
   }
   await p.selectOption('#ally51','hero-william');
   await p.waitForFunction(()=>Math.abs(document.querySelector('#manor-map').orbit39.range-205)<4);
   await p.selectOption('#director51','');
   await p.keyboard.press('Escape');
   await p.evaluate(()=>document.querySelector('#open39').click());
   await p.evaluate(()=>document.querySelector('#manor-map').circle44(document.querySelector('[data-seat33=hero-anna]')));
   await p.waitForSelector('#wheel35[open]');
   if(!await p.locator('#wheel35 .locked51').count())await p.getByRole('button',{name:/Ещё 1/}).first().click();
   await p.locator('#wheel35 .locked51').first().click();
   await p.waitForSelector('#center35.reason51');
   await p.keyboard.press('Escape');
   await p.evaluate(()=>{document.querySelector('#scene-speed').value='film'});
   await p.click('#actions [data-action=search]');
   await p.waitForSelector('#choose51:not([hidden])');
   await p.click('#choose51 button:first-child');
   await p.waitForFunction(()=>localStorage.getItem('trial-find43')==='1');
   assert.deepEqual(errors,[]);
   console.log('29 voices, 3D tracking, locked action and interactive search OK');
 }finally{await browser.close();local.server.close()}
})().catch(err=>{console.error(err);process.exit(1)});
