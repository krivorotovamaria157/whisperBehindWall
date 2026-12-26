// Exercise every survivor and killer in the final shot and reveal a search result.
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
process.env.PORT='7214';
process.env.NODE_TEST_CONTEXT='ui';
const local=require('../server');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
   const p=await browser.newPage({viewport:{width:1366,height:880}}),errors=[];
   p.setDefaultTimeout(25000);
   p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
   await p.addInitScript(()=>localStorage.setItem('screen33','1'));
   await p.addInitScript(()=>localStorage.setItem('whisper-scenes','film'));
   await p.goto('http://localhost:7214/');
   await p.waitForSelector('#connection.online');
   await p.click('#trials');
   await p.click('[data-trial=find43]');
   await p.waitForSelector('#game.screen33');
   await p.click('#gear35');
   await p.selectOption('#director51','film');
   await p.waitForFunction(()=>!!document.querySelector('#manor-map').orbit39);
   await p.keyboard.press('Escape');
   await p.waitForFunction(()=>document.querySelector('#manor-map').orbit39.range<158);
   await p.hover('#actions [data-action=search]');
   await p.waitForSelector('#tip48 .effect52');
   assert.match(await p.innerText('#tip48 .effect52'),/колода/);
   await p.mouse.move(10,10);
   for(const hero of ['anna','sofia','marco','william','johnson']){
     for(const killer of ['ghost','butcher','maniac']){
       await p.evaluate(({hero,killer})=>{
         document.querySelector('#take54')?.remove();
         const canvas=document.createElement('canvas');canvas.width=516;canvas.height=400;
         canvas.id='take54';canvas.style.cssText='position:fixed;top:0;left:0;z-index:20000';document.body.append(canvas);
         const start=performance.now();
         const detail={canvas,room:'k2',hero,killer,fallen:true,defended:false,duration:2000,start52:start,clock44:()=>start+1680};
         document.querySelector('#manor-map').dispatchEvent(new CustomEvent('duel33',{detail}));
       },{hero,killer});
       await p.waitForSelector('#take54.ready');
       assert(await p.evaluate(()=>document.querySelector('#take54').toDataURL().length>6500));
     }
   }
   await p.evaluate(()=>document.querySelector('#take54').remove());
   await p.click('#actions [data-action=search]');
   await p.waitForSelector('#choose51:not([hidden])');
   await p.waitForFunction(()=>!!document.querySelector('#manor-map').find54);
   await p.click('#choose51 button:first-child');
   await p.waitForFunction(()=>localStorage.getItem('trial-find43')==='1');
   assert.deepEqual(errors,[]);
   console.log('15 cast combinations and search reveal passed');
 }finally{await browser.close();local.server.close()}
})().catch(err=>{console.error(err);process.exit(1)});
