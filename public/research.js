'use strict';
window.installStudy44=()=>{
 const link=document.createElement('button'),modal=document.createElement('dialog');
 link.id='compare44';link.textContent='Два правила · 2 млн партий';document.querySelector('#study42').after(link);
 modal.id='results44';modal.className='paper44';modal.setAttribute('aria-label','Сравнение правил экипировки');document.body.append(modal);
 const percent=(n,d)=>d?(n*100/d).toFixed(2).replace('.',',')+'%':'—';
 const count=n=>(n??0).toLocaleString('ru-RU');
 let cache;
 link.onclick=async()=>{
   modal.innerHTML='<header><b>Экипировка · два правила</b><button autofocus>Закрыть ×</button></header><section>Загрузка…</section>';
   modal.querySelector('button').onclick=()=>modal.close();modal.showModal();
   const main=modal.querySelector('section');
   try{
     if(!cache){
       const [data,catalog]=await Promise.all(['/study44.json','/catalog.json'].map(url=>fetch(url).then(r=>r.json())));
       cache={...data,catalog};
     }
     const {stats:g,cases,catalog}=cache;
     main.innerHTML='<p>Боты сыграли 1 000 000 пар партий. В каждой паре начальные колоды одинаковы. Когда колода экипировки пуста, в игре раздача пропускается. Во втором варианте выжившие в этот момент проигрывают, если ещё не вызвали помощь.</p><nav></nav><div></div><footer>Вариантов настроек и стратегий · '+count(cases)+' · заменено пар по лимиту · '+count(g.pairs.excluded-g.pairs.mismatch)+' · из-за расхождения до срока · '+count(g.pairs.mismatch)+'. Наблюдения за ботами не доказывают, что предмет или навык сам по себе меняет шансы игроков.</footer>';
     const nav=main.querySelector('nav'),content=main.querySelector('div');
     const killers=['butcher','ghost','maniac'],hunter=k=>WHISPER_CONTENT.killers[k].name;
     const sets={
       'Итог':[['','Все партии'],['coop','Общая команда'],['individual','На распутье'],['keys','Сначала ключи'],['radio','Сначала ремонт']],
       'Убийцы':killers.map(k=>[k,hunter(k)]),
       'Тактики охоты':killers.flatMap(k=>[1,2,3].map(n=>['hunt/'+k+'/'+n,hunter(k)+' · бот '+n])),
       'Составы':Object.keys(g).filter(k=>k.startsWith('current/team/')).sort().map(k=>[k.slice(8),k.split('/')[2].split('-').map(t=>WHISPER_CONTENT.survivors[t].name.split(' ')[0]).join(' · ')]),
       'Ранения':[['wound/all','После первого ранения'],['wound/early','Первое в Р1–3'],['wound/late','В Р4 и позже'],['wound/never','Без ранений']],
       'План здания':[['map/early','Взяли в Р1–4'],['map/late','Взяли позже'],['map/missed','Пропустили'],['map/none','Не предлагался']],
       'Предметы':Object.keys(g).filter(k=>k.startsWith('current/item/')).sort().map(k=>[k.slice(8),catalog.itemCatalog[k.split('/')[2]]?.name||'Предмет'])
     };
     const labels=['В игре','По книге'];
     const group=(rule,k)=>g[rule+(k?'/'+k:'')];
     function results(row){
       const counts=[row.survivors||0,row.monster||0,row.shared||0];
       const captions=['Выжившие','Убийца','Совместно'];
       return '<div class="bars44">'+counts.map((n,j)=>'<span>'+captions[j]+'<br>'+count(n)+' · '+percent(n,row.n)+'</span>').join('')+
         '<div class="line44" aria-hidden="true">'+counts.map(n=>'<i style="width:'+n*100/row.n+'%"></i>').join('')+'</div></div>';
     }
     for(const [name,keys] of Object.entries(sets)){
       const b=document.createElement('button');b.textContent=name;nav.append(b);
       b.onclick=()=>{
         for(const btn of nav.children)btn.setAttribute('aria-pressed',String(btn===b));
         const item=name==='Предметы',hunterView=name==='Убийцы'||name==='Тактики охоты';
         const metric=item?'Победы выживших среди взятых экземпляров':hunterView?'Победы убийцы':'Победы выживших';
         content.innerHTML='<p>'+metric+' · совместные победы считаются отдельно.</p><div class="rows44"></div><article aria-live="polite"></article>';
         const list=content.querySelector('.rows44'),details=content.querySelector('article');
         const caption=document.createElement('div');caption.innerHTML='<span>Выборка</span><b>В игре</b><b>По книге</b>';list.append(caption);
         for(const [key,text] of keys){
           const rows=['current','printed'].map(rule=>group(rule,key)||{});
           const values=rows.map(r=>item?percent(r.won,r.taken):percent(hunterView?r.monster:r.survivors,r.n));
           const row=document.createElement('button');row.innerHTML='<span></span><b>'+values[0]+'</b><b>'+values[1]+'</b>';row.firstChild.textContent=text;list.append(row);
           row.onclick=()=>{
             for(const n of list.querySelectorAll('button'))n.setAttribute('aria-pressed',String(n===row));
             details.innerHTML='<h3></h3>'+rows.map((r,i)=>'<p><b>'+labels[i]+'</b> · '+(item?'показано '+count(r.shown)+' · взято '+count(r.taken)+' · применено '+percent(r.used,r.taken):count(r.n)+' партий · раундов в среднем '+(r.rounds/r.n).toFixed(2).replace('.',','))+'</p>'+(item?'':results(r))).join('')+
               (!key?'<p>Из-за печатного ограничения досрочно закончились '+count(g.pairs.changed)+' партий. При пропуске раздачи в этих парах выжившие получили '+count(g.pairs.extraWins)+' побед и '+count(g.pairs.extraShared)+' совместных.</p><p>По правилу из книги выжившие уже не могли избежать поражения как минимум в '+percent(g.printed.forced,g.printed.n)+' партий. Здесь учтены только позиции, в которых колода пуста и даже максимального ремонта до следующей раздачи не хватит для вызова помощи.</p>':'')+
               (item?'<small>Применение считается при явном выборе карты для действия или защиты. Автоматические эффекты и пассивные предметы могут не отмечаться. Несколько экземпляров считаются отдельно.</small>':'');
             details.querySelector('h3').textContent=text;
           };
         }
         list.querySelector('button').click();
       };
     }
     nav.firstChild.click();
   }catch{main.textContent='Не удалось загрузить исследование. Откройте отчёт ещё раз.'}
 };
};
