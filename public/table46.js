'use strict';
window.table46=(()=>{
 const $=q=>document.querySelector(q);
 const visible=n=>n?.getBoundingClientRect().width>0;
 const rect=n=>{
   if(!visible(n))return;
   const r=n.getBoundingClientRect();
   return {x:r.left+r.width/2,y:r.top+r.height/2};
 };
 const seat=id=>rect(document.querySelector('[data-seat33="'+CSS.escape(id)+'"]'))||rect(document.querySelector('[data-piece="'+CSS.escape(id)+'"]'));
 const still=()=>document.hidden||document.body.matches('.still-manor,.economy')||matchMedia('(prefers-reduced-motion: reduce)').matches;
 function fly(a,b,title,delay=0){
   if(!a||!b||still())return;
   const n=document.createElement('span');n.className='flight46';n.textContent=title;document.body.append(n);
   const at=(x,y,r,s)=>'translate('+x+'px,'+y+'px) translate(-50%,-50%) perspective(380px) rotateY('+r+'deg) scale('+s+')';
   const flight=n.animate([{transform:at(a.x,a.y,180,.32),opacity:.1},{transform:at((a.x+b.x)/2,Math.max(58,(a.y+b.y)/2-55),48,1),opacity:1,offset:.46},{transform:at(b.x,b.y,0,.4),opacity:0}],{duration:630,delay,fill:'both',easing:'ease-in-out'});
   flight.onfinish=flight.oncancel=()=>n.remove();
 }
 function update(old,s){
   const deck=$('#decks46')||document.createElement('div');
   if(!deck.id){deck.id='decks46';$('#map-frame').append(deck)}
   deck.hidden=s.status!=='playing'||s.spectator;
   if(deck.hidden)return;
   const piles=s.huntDeck46!=null?[['hunt','Охота',s.huntDeck46]]:[['search','Поиск',s.searchCardsLeft],['supply','Экипировка',s.equipmentCardsLeft],['discard','Сброс',s.discardCount]];
   deck.innerHTML=piles.filter(([, ,n])=>n!=null).map(([k,t,n])=>'<span data-stack46="'+k+'" style="--pages:'+Math.min(7,Math.ceil(n/4))+'px">'+t+' '+n+'</span>').join('');
   if(s.paused||s.matchId!==old?.matchId||old.status!=='playing'||still())return;
   const pile=k=>rect(deck.querySelector('[data-stack46="'+k+'"]'));
   const face=id=>rect(document.querySelector('[data-pointer-item="'+CSS.escape(id)+'"]'));
   if(s.pendingSearch&&s.pendingSearch.uid!==old.pendingSearch?.uid)fly(pile('search'),face(s.pendingSearch.uid)||seat(s.youId),s.pendingSearch.name);
   for(const [i,c] of (s.supplyChoices||[]).entries())if(!old.supplyChoices.some(o=>o.uid===c.uid))
     fly(pile('supply'),face(c.uid)||seat(s.equipmentTargetId),c.name,i*120);
   if(s.huntDeck46!=null){
     for(const c of s.hand)if(!old.hand.some(v=>v.uid===c.uid))fly(pile('hunt'),rect($('[data-card="'+CSS.escape(c.uid)+'"]'))||rect($('#actions')),c.name);
     return;
   }
   const owner=(state,uid)=>state.players.find(p=>p.inventory?.some(v=>v.uid===uid));
   for(const p of old.players)for(const c of p.inventory||[]){
     const to=owner(s,c.uid);
     if(to&&to.id!==p.id)fly(seat(p.id),seat(to.id),c.name);
     else if(!to&&s.discardCount>old.discardCount)fly(seat(p.id),pile('discard'),c.name);
   }
   if(old.supplyChoices?.length&&!s.supplyChoices.length)for(const [i,c] of old.supplyChoices.entries()){
     const recipient=owner(s,c.uid);
     if(recipient||c.kind!=='key')fly(rect($('#actions')),recipient?seat(recipient.id):pile('discard'),c.name,i*90);
   }
 }
 function report(r,esc){
   const box=document.createElement('details');box.id='awards46';
   const {rows,heat,items}=story46.awards(r);
   const max=Math.max(1,...Object.values(heat));
   box.innerHTML='<summary>Награды и карта перемещений</summary><div class="medals46">'+rows.map(([t,n,v])=>'<article><b>'+t+' · '+v+'</b><br>'+esc(n)+'</article>').join('')+'</div>'+
     '<p>Число входов в каждую комнату · обе стороны</p><div class="heat46">'+MANOR.rooms.map(r=>'<span title="'+esc(r.name)+'" style="left:'+r.x*100+'%;top:'+r.y*100+'%;--heat:'+((heat[r.id]||0)/max)+'">'+r.code+' · '+(heat[r.id]||0)+'</span>').join('')+'</div>';
   const counts=Object.entries(items);
   if(counts.length)box.insertAdjacentHTML('beforeend','<p>Предметы · предложено / взято / применено</p>'+counts.map(([kind,v])=>'<p>'+esc(r.outcome.finds.find(f=>f.kind===kind).name||kind)+' · '+v.seen+' / '+v.taken+' / '+v.used+'</p>').join('')+'<small>Засчитываются явные применения. Пассивные свойства не тратят карту.</small>');
   return box;
 }
 return {update,report};
})();
