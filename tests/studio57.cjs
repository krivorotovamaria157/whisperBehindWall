const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
process.env.PORT='7257';
process.env.NODE_TEST_CONTEXT='ui';
const local=require('../server');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
 const errors=[];
 try{
   const players=[];
   let url='http://localhost:7257/';
   for(const role of ['survivor','monster']){
     const p=await browser.newPage({viewport:{width:1366,height:880}});
     players.push(p);
     p.on('pageerror',e=>errors.push(e.message));
     await p.addInitScript(()=>localStorage.setItem('whisper-scenes','film'));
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

   for(const p of players){
     await p.click('#gear35');
     await p.selectOption('#director51','director');
     await p.keyboard.press('Escape');
     await p.click('#skip57');
     await p.click('#gear35');
     await p.selectOption('#director51','shoulder');
     await p.keyboard.press('Escape');
     await p.waitForSelector('#manor-map.shoulder57');
     assert(await p.isVisible('#skip57'));
   }
   await a.click('#actions [data-action=move]');
   await a.waitForSelector('#manor-map.full39:not(.shoulder57)');
   await a.click('#layer39.orbit [data-place=k2] polygon');
   await a.waitForSelector('#manor-map.shoulder57');
   await a.click('#skip57');
   console.log('Over-shoulder, director and temporary targeting view passed');
   if(await a.isVisible('#actions [data-action=finish-free]'))await a.click('#actions [data-action=finish-free]');
   await a.click('#round49 [data-hero49="hero-william"]');
   await a.waitForSelector('#round49 [data-hero49="hero-william"][aria-pressed=true]');
   await a.hover('#actions [data-action=move]');
   await a.waitForSelector('#layer39 [data-place=k3].preview31',{state:'attached'});
   await a.locator('#actions [data-action=move]').dragTo(a.locator('#layer39 [data-place=k3] polygon'));
   await a.waitForFunction(()=>document.querySelector('[data-seat33="hero-william"]').innerText.includes('К3'));
   console.log('Projected 3D card drop passed');
   // Exercise every announcement with an isolated, public-only event fixture.
   const testPage=await browser.newPage();
   testPage.on('pageerror',err=>errors.push(err.message));
   await testPage.setContent('<main id="game"><div id="map-frame"><div id="manor-map"></div></div><button id="open39"></button></main>');
   await testPage.addScriptTag({path:require.resolve('../public/content.js')});
   await testPage.addScriptTag({path:require.resolve('../public/studio57.js')});
   const seen=await testPage.evaluate(async()=>{
     const state={status:'playing',matchId:1,controllerId:'c',log:[],players:[],killerCharacter:'maniac',killerLevel:2};
     const ui=window.install57({getState:()=>state,me:()=>null,sound:{},toast:()=>{},pending:()=>null});
     const seen=[];
     for(const [kind,c] of Object.entries(window.WHISPER_CONTENT.cards)){
       ui.update(state,{...state,log:[{id:kind,text:'Убийца разыграл «'+c.name+'».'}]});
       await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
       const cue=document.querySelector('#cue57');
       if(!cue.hidden&&cue.lastChild.textContent===c.name&&cue.firstChild.toDataURL().length>1000)seen.push(kind);
     }
     ui.clear();return seen;
   });
   assert.equal(seen.length,17);
   console.log('17 card effects passed');
   assert.deepEqual(errors,[]);
 }finally{await browser.close();local.server.close()}
})().catch(err=>{console.error(err);process.exit(1)});
