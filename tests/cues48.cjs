// Exercise all eight closing sequences and event cues without changing a real match.
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
 try{
   const p=await browser.newPage();
   const errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('http://localhost:7129/**',r=>r.fulfill({contentType:'text/html',body:'<input type="range" id="mix-air"><output id="air-value"></output><div id="bar39"></div><div id="game"><div id="manor-map"></div><div id="inventory"></div><div id="killer-hand"></div><div id="ending"></div></div>'}));
   for(const asset of ['pulse50','foley50']){
     await p.route('http://localhost:7129/assets/'+asset+'.wav',r=>r.fulfill({contentType:'audio/wav',path:path.resolve('public/assets',asset+'.wav')}));
   }
   await p.goto('http://localhost:7129/');
   for(const file of ['house','studio48','sound'])await p.addScriptTag({path:path.resolve('public',file+'.js')});
   const result=await p.evaluate(async()=>{
     const sound=window.WhisperSound;
     let output,analyser;
     const Native=window.AudioContext;
     window.AudioContext=class extends Native{
       constructor(){
         super();output=this;analyser=this.createAnalyser();
       }
       createDynamicsCompressor(){
         const limiter=super.createDynamicsCompressor();
         limiter.connect(analyser);
         return limiter;
       }
     };
     sound.setMusic(false);sound.unlock();
     await output.resume();
     const cues=[];
     const h={id:'a',hp:1,character:'anna',role:'survivor',position:'k1'};
     const s={status:'playing',matchId:'test',players:[h],phase:'monster',round:2,hand:[],killerCharacter:'ghost',youId:'a'};
     const api=window.install48({getState:()=>s,me:()=>h,isMonster:()=>false,socket:{on(){}},
       sound:{play(name,...args){cues.push(name);sound.play(name,...args)}}});
     const shots=[];
     for(const theme of ['escape','garden','rescue','butcher','maniac','ghost','evacuation','shared']){
       if(shots.length>=3&&shots.length<6)s.killerCharacter=theme;
       api.update({...s,phase:'survivors'},s);
       document.querySelector('#ending').dataset.finale=theme;
       api.update(s,{...s,status:'ended'});
       const n=document.querySelector('#film48');
       if(n.hidden||!n.querySelector('svg')||n.querySelectorAll('strong').length!==3)throw Error(theme);
       shots.push(n.innerHTML);
       document.dispatchEvent(new Event('pointerdown'));
       if(!n.hidden)throw Error('skip');
     }
     api.update({...s,phase:'survivors'},s);
     await new Promise(resolve=>setTimeout(resolve,560));
     api.clear();
     const samples=new Float32Array(analyser.fftSize);
     const levels={};
     await new Promise(resolve=>setTimeout(resolve,2000));
     for(const name of ['chains48','nerves48','frost48','panic48','hinge48','tap-die','axe','roar','build','break','search','exchange','steel','gunshot','heal','key','repair','reload45','floor-z1']){
       sound.play(name,0,0,.8);
       let peak=0;
       for(let i=0;i<20;i++){
         await new Promise(resolve=>setTimeout(resolve,25));
         analyser.getFloatTimeDomainData(samples);
         peak=Math.max(peak,...samples.map(Math.abs));
       }
       levels[name]=peak;
       await new Promise(resolve=>setTimeout(resolve,1500));
     }
     await output.close();
     return {count:new Set(shots).size,cues,levels};
   });
   assert.equal(result.count,8);console.log(result.levels);
   for(const peak of Object.values(result.levels))assert(peak>0&&peak<1);
   for(const key of ['chains48','nerves48','frost48','panic48'])assert(result.cues.includes(key));
   assert.deepEqual(errors,[]);
   console.log('Eight distinct finales, skip, three hunter cues, panic and cleanup OK');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exit(1)});
