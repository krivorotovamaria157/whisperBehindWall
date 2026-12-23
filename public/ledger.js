// Archive analysis is entirely local. No identifiers or raw events in the opt-in dataset.
(() => {
 const key='estate-results-1',consent='estate-opt-in';
 const interrupted=g=>/покинул партию|присуждена противоположной|отключил/i.test(g.endReason);
 const reason=g=>/эвакуац/i.test(g.endReason)?'Эвакуация':/в Саду/i.test(g.endReason)?'Сад':/в Холле/i.test(g.endReason)?'Холл':/спасени|спасатели/i.test(g.endReason)?'Спасатели':g.crossroads?'Перекрёстки':g.winner==='monster'?'Гибель героя':'Прочее';
 function badges(list){
   const played=list.filter(g=>!interrupted(g));
   const heroes=g=>g.report.actors.filter(a=>a.id!=='killer'&&g.mine.includes(a.id));
   const won=played.filter(g=>g.winner==='survivors'&&heroes(g).length);
   const max=f=>Math.max(0,...played.flatMap(g=>heroes(g).map(f)));
   const team=g=>g.report.outcome?.team||[];
   return [
     ['Тише мыши · победа без шума у своих героев',+won.some(g=>heroes(g).every(a=>!a.noise)&&heroes(g).some(a=>a.steps)),1],
     ['Последний выживший · спасение в одиночку',+played.some(g=>team(g).filter(p=>p.hp).length===1&&team(g).some(p=>p.escaped&&p.hp&&g.mine.includes(p.id))),1],
     ['Инженер · ремонты одним героем за партию',max(a=>a.repairs||0),5],
     ['Меткий стрелок · успешные защиты револьвером за партию',max(a=>a.shots||0),3],
     ['Неуловимый · победа Призраком',+played.some(g=>g.killerCharacter==='ghost'&&g.mine.includes('killer')&&g.winner==='monster'),1],
     ['Тайная тропа · через Сад',+won.some(g=>reason(g)==='Сад'),1],
     ['Никого не бросаем · все живы',+won.some(g=>team(g).length===3&&team(g).every(p=>p.hp)),1],
     ['В последний момент · победа со всеми ранеными',+won.some(g=>team(g).length===3&&team(g).every(p=>p.hp===1)),1]
   ];
 }
 const read=()=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}};
 function sample(g){
   if(g.status!=='ended'||g.lab||interrupted(g)||!g.report?.outcome)return;
   const {outcome:o,seconds,actors}=g.report;
   return {hunter:g.killerCharacter,winner:g.winner,reason:reason(g),round:g.round,seconds,
     deaths:o.team.filter(p=>!p.hp).length,keys:o.keys,plan:o.finds.some(f=>f.kind==='map'),
     kept:o.finds.some(f=>f.kind==='map'&&f.kept),items:o.finds.filter(f=>f.kept&&f.kind!=='key').length,
     used:o.finds.filter(f=>f.used).length,heroes:actors.filter(a=>a.id!=='killer').map(a=>[a.character,a.guards,a.gears,a.heals||0])};
 }
 function collect(g){
   if(localStorage.getItem(consent)!=='yes')return;
   const row=sample(g);if(!row)return;
   try{localStorage.setItem(key,JSON.stringify([row,...read()].slice(0,250)))}catch{}
 }
 function panel(host,esc){
   const render=()=>{
     const all=read(),n=all.length,sum=f=>all.reduce((a,g)=>a+f(g),0);
     const enabled=localStorage.getItem(consent)==='yes';
     const counts=field=>[...new Set(all.map(g=>g[field]))].map(id=>{
       const rows=all.filter(g=>g[field]===id);
       return field==='hunter'?esc(window.WHISPER_CONTENT.killers[id]?.name||id)+' · побед '+rows.filter(g=>g.winner==='monster').length+'/'+rows.length:esc(id)+' × '+rows.length;
     }).join(' · ');
     const totals={};
     for(const g of all)for(const [id,d,r,h] of g.heroes){
       const a=totals[id]??=[0,0,0,0,0];if(g.winner==="survivors")a[4]++;a[0]++;a[1]+=d;a[2]+=r;a[3]+=h;
     }
     host.innerHTML='<h3>Баланс ваших партий</h3><label><input type="checkbox" id="allow-results" '+(enabled?'checked':'')+'> Учитывать новые партии в этом браузере</label><p>До 250 результатов без имён и кодов комнат. Без отправки на сервер. Испытания и прерванные игры исключены.</p>'+
       (n?'<p>Партий · '+n+' · в среднем '+(sum(g=>g.round)/n).toFixed(1)+' раунда, '+Math.round(sum(g=>g.seconds)/60/n)+' мин · погибло героев '+sum(g=>g.deaths)+' из '+3*n+'</p><p>'+counts('hunter')+'</p><p>'+counts('reason')+'</p><p>План здания предлагался в '+sum(g=>+g.plan)+' из '+n+' партий, взят в '+sum(g=>+g.kept)+'. Пять ключей без полученного плана · '+sum(g=>+(g.keys>=5&&!g.kept))+'. Явно применено предметов из находок и раздач · '+sum(g=>g.used)+' из '+sum(g=>g.items)+'.</p><p>Герой · партии / защиты / шестерёнки / лечения союзников / победы команды</p>'+Object.entries(totals).map(([k,a])=>'<p>'+esc(window.WHISPER_CONTENT.survivors[k]?.name||k)+' · '+a.join(' / ')+'</p>').join('')+'<button id="forget-results">Очистить статистику</button>':'<small>Пока нет результатов</small>');
     host.querySelector('input').onchange=e=>localStorage.setItem(consent,e.target.checked?'yes':'no');
     const reset=host.querySelector('button');if(reset)reset.onclick=()=>{if(confirm('Удалить локальную статистику баланса? Повторы сохранятся.')){localStorage.removeItem(key);render()}};
   };
   render();
 }
 function summary(s,esc){
   const {events,actors,outcome:o}=s.report;
   const combats=events.map((e,i)=>({c:e.combat,i})).filter(e=>e.c);
   const worst=combats.sort((a,b)=>(a.c.total-a.c.strength)-(b.c.total-b.c.strength))[0];
   const jump=(idx,title)=>'<button data-moment="'+(idx+1)+'">'+esc(title)+'</button>';
   const survivors=actors.filter(a=>a.id!=='killer');
   return '<section class="moments"><h3>Ключевые моменты</h3>'+
    (worst?jump(worst.i,'Самая трудная защита · '+worst.c.target+' · '+worst.c.total+' против '+worst.c.strength):'')+
    (events.length?jump(events.length-1,'Развязка · '+s.endReason):'')+
    (o?'<p>Уцелели '+o.team.filter(p=>p.hp).length+'/3 · лечений союзников '+survivors.reduce((n,a)=>n+(a.heals||0),0)+' · успешных защит '+survivors.reduce((n,a)=>n+a.guards,0)+'</p>'+
      (!s.crossroads?'<p>Ключи '+o.keys+'/5 · в Холле '+o.team.filter(p=>p.room==='k1'&&p.hp).length+'/3 · в Саду '+o.team.filter(p=>p.room==='z5'&&p.hp).length+'/3 · передатчик '+o.gears+'/5'+(o.countdown>0?' · до спасения '+o.countdown+' р.':'')+'</p>':'')+
      '<p>План здания · '+(o.finds.some(f=>f.kind==='map'&&f.kept)?'был взят':o.finds.some(f=>f.kind==='map')?'предложен и пропущен':'не предлагался')+'</p>':'')+'</section>';
 }
 const api={badges,collect,panel,summary,sample};
 if(typeof window!=='undefined')window.ledger=api;else module.exports=api;
})();
