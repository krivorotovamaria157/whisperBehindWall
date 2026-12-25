'use strict';
window.installPrefs44=()=>{
 const $=s=>document.querySelector(s),dialog=document.createElement('dialog');
 dialog.className='paper44';dialog.id='prefs44';dialog.setAttribute('aria-label','Стиль игры');document.body.append(dialog);
 const profiles={
   'Экономный':['low','fast',125,0,false,false,true,false],
   'Сбалансированный':['auto','normal',100,55,true,true,false,true],
   'Кино':['high','film',80,85,true,true,false,true],
   'Соревнование':['normal','fast',150,0,false,false,false,false],
   'Трансляция':['high','normal',90,35,false,true,false,true]
 };
 const controls=['quality22','scene-speed','pace44','fear44','pref-camera','pref-follow','pref-economy','rain22'];
 const extra={pace44:100,fear44:55,large44:false,compact45:false,left46:100,right46:100,cards46:100,reverse46:false};
 function apply(k,v){
   if(k in extra){
     extra[k]=v;localStorage.setItem(k,String(v));applyLocal();return;
   }
   const n=$('#'+k);
   if(n.type==='checkbox')n.checked=v;else n.value=v;
   n.dispatchEvent(new Event(n.type==='range'?'input':'change',{bubbles:true}));
 }
 function applyLocal(){
   document.body.classList.toggle('compact45',extra.compact45);
   document.body.classList.toggle('reverse46',extra.reverse46);
   for(const k of ['left46','right46','cards46'])document.body.style.setProperty('--'+k,extra[k]/100);
   window.pace44=extra.pace44/100;
   document.body.classList.toggle('large44',extra.large44);
   document.body.style.setProperty('--fear44',extra.fear44/100);
   window.fear44=extra.fear44;
   document.body.classList.toggle('noFear44',!window.fear44);
 }
 for(const k in extra){
   const value=localStorage.getItem(k);
   if(value!=null)extra[k]=typeof extra[k]==='boolean'?value==='true':Math.max(k.endsWith('46')?80:k==='pace44'?60:0,Math.min(k.endsWith('46')?130:k==='pace44'?160:100,Number(value)||0));
 }
 applyLocal();
 const labels={quality22:'Качество 3D','scene-speed':'Карты и столкновения',pace44:'Скорость фигур',fear44:'Эффекты страха','pref-camera':'Движение камеры','pref-follow':'Следовать за ходом','pref-economy':'Экономия ресурсов',rain22:'Погода',left46:'Ширина героев',right46:'Ширина рюкзака',cards46:'Размер карт',reverse46:'Герои справа',compact45:'Компактная рука карт',large44:'Крупные подписи действий','mix-music':'Музыка','mix-effects':'Эффекты','mix-air':'Ветер',talk24:'Голоса'};
 function draw(){
   dialog.innerHTML='<header><b>Стиль игры</b><button autofocus>Закрыть ×</button></header><section><nav></nav><p>Профили меняют изображение и темп. Громкость настраивается отдельно. Высокое качество включает 3D.</p><div></div></section>';
   dialog.querySelector('button').onclick=()=>dialog.close();
   for(const [name,values] of Object.entries(profiles)){
     const b=document.createElement('button');b.textContent=name;dialog.querySelector('nav').append(b);
     b.onclick=()=>{controls.forEach((k,i)=>apply(k,values[i]));apply('large44',name==='Трансляция');
       const mode=name==='Кино'?'film':values[4]?'auto':'tactical';
       localStorage.setItem('camera36',mode);$('#game').dataset.camera36=mode;$('#manor-map').dispatchEvent(new Event('skip36'));
       draw();dialog.querySelector('nav').children[Object.keys(profiles).indexOf(name)].focus()};
     b.setAttribute('aria-pressed',String(controls.every((k,i)=>values[i]===(k in extra?extra[k]:$('#'+k).type==='checkbox'?$('#'+k).checked:$('#'+k).value))));
   }
   for(const [k,name] of Object.entries(labels)){
     const row=document.createElement('label'),src=$('#'+k),n=src?src.cloneNode(true):document.createElement('input');
     n.disabled=false;n.removeAttribute('id');n.removeAttribute('name');n.dataset.style44=k;
     if(!src){n.type=typeof extra[k]==='boolean'?'checkbox':'range';n.min=k.endsWith('46')?80:k==='pace44'?60:0;n.max=k.endsWith('46')?130:k==='pace44'?160:100}
     const check=n.type==='checkbox',range=n.type==='range';
     if(check)n.checked=extra[k]??src?.checked;else n.value=extra[k]??src.value;
     const val=document.createElement('output');
     if(range)val.textContent=n.value+'%';
     row.append(name,n,val);dialog.querySelector('section div').append(row);
     n.addEventListener(range?'input':'change',()=>{
       apply(k,check?n.checked:range?n.valueAsNumber:n.value);
       if(range)val.textContent=n.value+'%';
       if(k==='pref-camera'){const mode=n.checked?'auto':'tactical';localStorage.setItem('camera36',mode);$('#game').dataset.camera36=mode;$('#manor-map').dispatchEvent(new Event('skip36'))}
       if(controls.includes(k))for(const b of dialog.querySelectorAll('nav button'))b.setAttribute('aria-pressed','false');
     });
   }
 }
 $('#mix-test').insertAdjacentHTML('beforebegin','<button id="style44">Стиль игры</button>');
 $('#style44').onclick=()=>{draw();dialog.showModal()};
};
