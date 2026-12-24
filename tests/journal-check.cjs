'use strict';
const {chromium}=require('@playwright/test');
process.env.PORT='7191';
const local=require('../server');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
 try {
 const url='http://localhost:7191/';
 const errors=[];
const create=async width=>{
 const page=await browser.newPage({viewport:{width,height:900}});page.setDefaultTimeout(60000);
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});page.on('dialog',d=>d.accept());
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))});
 await page.goto(url);
 await page.waitForSelector('#connection.online');return page};

const assert=require('node:assert/strict');

const p=await create(390);
await p.click('#jindex');
 await p.fill('#jfind','фонарь');
 await p.waitForSelector('#jlist article');
 console.log('catalog',await p.innerText('#jlist'));
 await p.click('#jclose');
 await p.click('#jlessons');
 await p.click('[data-drill="0"]');
 await p.locator('[data-answer]').last().click();
 await p.waitForSelector('#jmsg:text("Верно")');
 await p.click('#jclose');
 await p.fill('#player-name','QA17');
 await p.click('#enter-btn');
 await p.click('#bots summary');
 await p.check('#cpu-lab');
 await p.click('#cpu-add');
 await p.waitForSelector('#cpu-status:text("обновлён")');
 await p.click('#ready-btn');
 await p.click('#start-btn');
 await p.waitForSelector('#apply-lab');

const field=p.locator('#atlas fieldset').filter({hasText:'Анна'});
await field.locator('select[aria-label="Локация"]').selectOption('k2');
await field.locator('select[aria-label^="Карта"]').first().selectOption('adrenaline');
await p.fill('#val-keys','5');
 await p.fill('#val-progress','3');
 await p.click('#apply-lab');
 await p.waitForSelector('#atlas',{state:'hidden'});
 await p.click('#trace21');
 await p.click('[data-room="k3"]');
 await p.click('#undo21');
 assert.equal(await p.locator('#go21').isDisabled(),true);
 await p.click('[data-room="k3"]');
 await p.click('[data-room="k1"]');
 assert.match(await p.innerText('#route21'),/К2 → К3 → К1/);
 assert.equal(await p.locator('.user21').count(),1);
 await p.keyboard.press('Escape');
 assert.equal(await p.locator('.user21').count(),0);
 await p.click('#jplan');
 console.log(await p.innerText('#jsteps'));
 await p.locator('[data-step]').filter({hasText:'→ К1 · тихо'}).first().click();
 await p.click('#jundo');
 await p.locator('[data-step]').filter({hasText:'Адреналин → К3'}).first().click();
 await p.locator('[data-step]').filter({hasText:'К3 → К1 · тихо'}).first().click();
 await p.click('#jrun');
 await p.waitForSelector('#jsteps:has-text("Шаг выполнен")',{timeout:15000}).catch(async e=>{console.log('step',await p.textContent('.fieldbook'),await p.innerText('#toast'));throw e});
 await p.click('#jrun');
 await p.waitForSelector('#jsteps',{state:'hidden',timeout:8000});
 await p.click('#jsave');
 await p.fill('#jname','Testing');
 await p.click('#jpause');
 await p.click('#jarchive');
 await p.click('[data-load]');
 await p.waitForSelector('#game:not(.hidden)');
 console.log('resumed',await p.innerText('#phase-title'));
 console.log(await p.evaluate(async()=>{let t=performance.now(),n=0;while(performance.now()-t<2000){await new Promise(requestAnimationFrame);n++}return [n/2,performance.memory?.usedJSHeapSize,document.querySelector('#ping17')?.innerText]}));
 await p.click('#leave-btn');
 await p.close();
if(errors.length)throw Error(errors.join(','));}finally{await browser.close();local?.server.close()}})().catch(e=>{console.error(e);process.exit(1)})
