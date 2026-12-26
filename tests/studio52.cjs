// Verify the WebGL duel render, projection-aware hints and procedural endings.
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
   await p.addInitScript(()=>localStorage.setItem('whisper-scenes','film'));
   await p.goto('http://localhost:7200/');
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
   await p.screenshot({path:'.verification/camera52.png'});
   const acoustic=await p.evaluate(async()=>{
     const sound=window.WhisperSound;
     const original=AudioContext.prototype.createConvolver;
     const lengths=[];
     AudioContext.prototype.createConvolver=function(){
       const convolver=original.call(this);lengths.push(convolver);return convolver;
     };
     try{
       sound.setEnabled(true);sound.unlock();
       await new Promise(resolve=>requestAnimationFrame(resolve));
       for(const room of ['k1','k2','s3','s1','z4','z5'])sound.play('move',0,.42,0,{steps:2,walls:1,room});
       sound.setEnabled(false);
       return lengths.map(n=>[n.buffer.numberOfChannels,n.buffer.duration.toFixed(2)]);
     }finally{AudioContext.prototype.createConvolver=original}
   });
   assert.deepEqual(acoustic,[[2,'0.86'],[2,'0.39']]);
   const shots=await p.evaluate(async()=>{
     const results=[];
     const test=document.createElement('figure');
     document.body.append(test);
     for(const theme of ['butcher','ghost','maniac','escape','garden','evac','rescue','shared']){
       test.innerHTML='<div class="shot48"></div>';
       window.coda52(test,theme,40);
       await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
       const canvas=test.querySelector('canvas');
       results.push(canvas.toDataURL().length);
     }
     test.remove();
     return results;
   });
   assert.equal(shots.length,8);assert(shots.every(n=>n>3000));
   for(const killer of ['butcher','ghost','maniac'])for(const defended of [false,true]){
     await p.evaluate(({killer,defended})=>{
       const canvas=document.createElement('canvas');
       document.querySelector('#render52')?.remove();
       canvas.id='render52';canvas.width=516;canvas.height=400;
       canvas.style.cssText='position:fixed;top:0;left:0;z-index:20000';document.body.append(canvas);
       const start=performance.now();
       const detail={canvas,room:'k2',hero:'anna',killer,weapon:defended?'revolver':'axe',defended,duration:2000,start52:start,clock44:()=>start+1450};
       document.querySelector('#manor-map').dispatchEvent(new CustomEvent('duel33',{detail}));
     },{killer,defended});
     await p.waitForSelector('#render52.ready');
     if(defended)await p.locator('#render52').screenshot({path:'.verification/'+killer+'52.png'});
   }
   await p.evaluate(()=>document.querySelector('#render52').remove());
   await p.click('#actions [data-action=search]');
   await p.waitForSelector('#choose51:not([hidden])');
   await p.click('#choose51 button:first-child');
   await p.waitForFunction(()=>localStorage.getItem('trial-find43')==='1');
   assert.deepEqual(errors,[]);
   console.log('Search, camera, two stereo spaces, six WebGL combat variations and eight endings passed');
 }finally{await browser.close();local.server.close()}
})().catch(err=>{console.error(err);process.exit(1)});
