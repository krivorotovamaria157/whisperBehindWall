'use strict';
(function(root){
 const main=['move','search','repair','clear-fear','use-special','unbarricade','secret-step','special-item'];
 const title={move:'Перемещение',search:'Обыск',repair:'Ремонт','clear-fear':'Снять страх','use-special':'Особое действие',unbarricade:'Снять баррикаду','secret-step':'Тайный ход','finish-free':'Завершить ход','keep-search':'Взять находку','drop-search':'Сбросить находку','resolve-attack':'Защита без предмета'};
 const code=id=>id?String(id).toUpperCase().replace(/^K/,'К').replace(/^S/,'С').replace(/^Z/,'З'):'';
 function consequence52(s,h,type,disabled,noise,extra){
   if(!h||disabled)return {};
   const [key,uid]=type.split(':'),hunter=h.role==='monster',bag=h.inventory||[];
   const free=key==='secret-step'&&h.character==='sofia'&&bag.some(c=>c.kind==='lantern');
   const cost=key==='ghost-search'?'−2 карты':hunter?['move','search'].includes(key)?'−1 действие':'':free?'Доп.':main.includes(key)?'Основное':'';
   const room=code(h.position);
   const item=extra||bag.find(c=>c.uid===uid);
   let line='';
   if(hunter){
     if(['move','search'].includes(key))line='Останется действий · '+Math.max(0,s.killerActions-1);
     if(key==='move')line+=' · баррикада на пути разрушится';
   }else if(key==='search'){
     line=room+' · колода '+s.searchCardsLeft+' → '+Math.max(0,s.searchCardsLeft-1);
     if(bag.length>=h.maxSlots)line+=' · для предмета потребуется замена';
   }else if(key==='repair'||item?.kind==='toolbox'&&['special-item','use-special'].includes(key)){
     const delta=(key==='repair'?1:h.character==='johnson'?3:2)+Number(s.reward==='signal')+Number(!!h.skill?.startsWith('Механик'));
     const to=Math.min(5,s.radio.progress+delta);
     line='Передатчик '+s.radio.progress+' → '+to+' / 5'+(to===5?' · начнётся отсчёт':'')+(key!=='repair'?' · ящик в сброс':'');
   }else if(key==='clear-fear')line='Страх '+h.fear+' → 0';
   else if(key==='secret-step'){
     const end=root.MANOR?.passageExits?.[h.position]?.[0];
     line=room+(end?' → '+code(end):'')+(free?' · основное действие не тратится':'');
   }else if(key==='move')line='Старт · '+room+' · выберите комнату для проверки пути';
   else if(key==='unbarricade')line='Герой останется в '+room+' · топор не расходуется';
   else if(['defense','special-item','use-special'].includes(key)&&item){
     line=item.name+' · '+(item.persistent?'остаётся у героя':'уйдёт в сброс');
     if(item.kind==='ammo')line+=' · револьвер остаётся';
   }else if(key==='resolve-attack')line='Без расхода предмета защиты';
   if(noise)line+=(line?' · ':'')+'▲ '+noise;
   return {cost,line};
 }
 function intent52(d,s,h){
   if(!h||s.spectator||s.crossroads||!s.sketch48||!d.actor||h.id!==d.actor||d.kind==='hide')return;
   const [key,uid]=String(d.id||'').split(':');
   const item=h.inventory?.find(c=>c.uid===(d.kind==='item'?d.id:uid));
   const receiver=d.receiver&&s.players.find(p=>p.role==='survivor'&&p.id===d.receiver);
   if(item)return {text:item.name+(receiver?' → '+receiver.characterName:'')+(key==='defense'?' · защита +'+item.defense:''),item:item.kind};
   if(d.kind==='action'&&Object.hasOwn(title,key))return {text:title[key],action:key};
 }
 root.consequence52=consequence52;root.intent52=intent52;
 if(typeof document==='undefined')return;
 // A separate foreground plane keeps silhouettes clear of the result text.
 root.coda52=(film,theme,ms,state)=>{
   const site=({rescue:'s1',escape:'k1',evac:'s5',garden:'z5',shared:'z1'})[theme];
   const party=site?state?.players?.filter(p=>p.role==='survivor'&&(p.hp||p.escaped))||[]:[];
   if(site){
     const layer=document.createElement('span'),index=MANOR.rooms.findIndex(r=>r.id===site);
     layer.className='room55 setting55';layer.style.backgroundPosition=(index%5*25)+'% '+(Math.floor(index/5)*50)+'%';
     film.querySelector('.shot48').after(layer);
   }
   const c=document.createElement('canvas');c.width=900;c.height=300;c.className='coda52';c.setAttribute('aria-hidden','true');
   film.querySelector('.shot48').after(c);
   const g=c.getContext('2d'),start=performance.now(),tau=2*Math.PI;
   const rect=(x,y,w,h,fill)=>{g.fillStyle=fill;g.fillRect(x,y,w,h)};
   function oval(x,y,w,h,color){g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill()}
   function glow(x,y,r,color){
     const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,color);f.addColorStop(1,'transparent');
     rect(x-r,y-r,2*r,2*r,f);
   }
   const ink='#0b1014',gold='#ffd597';
   let previous=-100;
   function draw(now){
     if(!c.isConnected||film.hidden||document.hidden)return;
     const t=Math.min(1,(now-start)/ms);
     if(t<1)requestAnimationFrame(draw);
     if(now-previous<32&&t<1)return;
     previous=now;
     const u=t*t*(3-2*t);
     g.clearRect(0,0,900,300);g.save();
     if(theme==='escape'||theme==='garden'){
       const gate=theme==='garden',w=gate?320*u:380*(1-u);
       glow(450,178,180+240*u,gate?'#9bbcb59a':'#ffe6a9c7');
       for(const side of [-1,1]){
         g.save();g.translate(450+side*(450-w),0);g.scale(side,1);
         if(gate){
           for(let j=0;j<13;j++){
             const x=j*29,y=38+2*j;
             rect(x,y,6,300,ink);oval(x+3,y,6,13,ink);
           }
           rect(0,84,390,9,ink);rect(0,233,390,8,ink);
         }else{
           rect(0,0,430,300,'#170f0ee6');rect(3,0,6,300,'#a98048');rect(21,27,3,242,'#604627');
           oval(48,164,10,10,gold);
         }
         g.restore();
       }
     }else if(theme==='rescue'||theme==='evac'){
       const x=70+760*u;
       if(theme==='rescue'){
         for(let j=0;j<4;j++){
           const a=(t*2+j*.25)%1;
           g.strokeStyle='rgba(167,233,255,'+(.85*(1-a))+')';g.lineWidth=3;g.beginPath();g.arc(140,224,370*a,-1.7,-.24);g.stroke();
         }
         glow(140,224,80,'#8bdcff');
       }else{
         g.fillStyle='#ffdc8c30';g.beginPath();g.moveTo(x,0);g.lineTo(x-180,300);g.lineTo(x+60,300);g.fill();
       }
       glow(x-56,248,134,'#9bceffcd');glow(x+56,248,134,'#ffb68bbd');
     }else if(theme==='butcher'){
       g.translate(760-190*u,285-133*u);g.rotate(-.43-.36*u);
       rect(-40,-39,460,78,ink);oval(-40,0,39,39,ink);rect(-42,-23,445,46,'#4e4841');
       for(let j=0;j<24;j++)for(const d of [-1,1])rect(-42+(j*20+d*t*980+1000)%480,d*39-5,11,10,'#b49d7d');
       for(let j=0;j<40;j++){const v=(j*.23+t*3)%1;rect(-64-v*(40+j*4),v*(j*6-140)+v*v*90,7,2,gold)}
     }else if(theme==='ghost'){
       for(let j=0;j<16;j++)glow(60*j+85*Math.sin(j+5*t),210+52*Math.cos(4*t+j),113,'#a4d6eb38');
       g.globalAlpha=Math.sin(Math.PI*t)*.78;
       const x=760-120*u;oval(x,123,53,78,'#b6ced8');for(const d of [-1,1])oval(x+d*20,111,12,19,ink);
       oval(x,157,12,22,ink);
     }else if(theme==='maniac'){
       g.translate(90+85*u,150);g.rotate(.26-.5*u);
       oval(0,0,86,127,ink);oval(0,0,62,99,'#94826c');
       for(const d of [-1,1]){oval(d*25,-20,17,11,ink);oval(d*25,-21,3,4,'#ff8b67')}
       for(let i=-2;i<=2;i++)rect(i*11-2,28,5,21,ink);
       rect(-10,-96,4,50,ink);
     }else glow(450,270,240,'#ffbd839e');
     g.restore();
     if(site){
       const end=theme==='rescue'?668:theme==='evac'?300:450;
       const light=theme==='rescue'?'#9ae6ff7c':'#fbe2a18c';
       glow(end,186,115+u*214,light);
       for(const [i,p] of party.entries()){
         const v=Math.max(0,Math.min(1,(t-.08*i)*1.25)),step=Math.sin(v*23+i),s=1.28-.78*v;
         const x=end+(i-(party.length-1)/2)*(80-30*v)+(theme==='evac'?280*(1-v):theme==='rescue'?-185*(1-v):0);
         g.save();g.translate(x,302-89*v-2*Math.abs(step));g.scale(s,s);
         const coat=({anna:'#603629',sofia:'#274745',william:'#243b50',marco:'#503c34',johnson:'#5a4730'})[p.character]||ink;
         for(const side of [-1,1]){
           g.save();g.translate(side*5,-34);g.rotate(side*step*.34);rect(-4,0,8,35,ink);g.restore();
           g.save();g.translate(side*12,-63);g.rotate(-side*step*.39);rect(-3,0,7,32,coat);g.restore();
         }
         oval(0,-51,14,24,coat);oval(0,-80,9,11,ink);
         g.restore();
       }
     }
     for(let j=0;j<45;j++)oval((j*227+t*71)%900,(j*61+310-t*100)%300,1+j%2,1.3,'#ffedc18a');
     rect(0,0,900,7,ink);rect(0,293,900,7,ink);
   }
   requestAnimationFrame(draw);
 };
})(typeof window==='undefined'?module.exports:window);
