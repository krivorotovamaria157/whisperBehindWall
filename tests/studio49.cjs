// Local browser smoke test for the course, report and inventory transfer.
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
process.env.PORT='7199';
process.env.NODE_TEST_CONTEXT='ui';
const local=require('../server');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
 try{
 const url='http://localhost:7199/';
 const a=await browser.newPage({viewport:{width:1366,height:880}}),errors=[];
a.on('pageerror',e=>{errors.push(e.message);console.error(e)});a.setDefaultTimeout(35000);
await a.goto(url);await a.waitForSelector('#connection.online');await a.click('#profile');await a.click('#atlas [data-tab=stats]');await a.waitForSelector('#atlas .panel49 details');assert.equal(await a.locator('#atlas .panel49 details').count(),6);await a.click('#atlas-close');
await a.click('#trials');assert.match(await a.innerText('dialog[open] .panel49'),/Курс/);await a.click('[data-trial=pair39]');await a.waitForSelector('#game:not(.hidden)');await a.waitForTimeout(1700);console.log(await a.innerText('#inline49'));
await a.click('#inline49 [data-trade49]');await a.waitForSelector('#trade49[open]');assert.match(await a.innerText('#trade49'),/защита \+4/);
assert.match(await a.locator('#trade49 .photo40').evaluate(e=>getComputedStyle(e).backgroundImage),/portraits40/);
await a.click('#trade49 .shelf49 button:has-text("Уильям")');const cdp=await a.context().newCDPSession(a),heap=async()=>{await a.requestGC();return (await cdp.send('Runtime.getHeapUsage')).usedSize};
const initial=await heap();await a.evaluate(()=>{for(let i=0;i<50;i++){document.querySelector('#trade49').close();document.querySelector('#inline49 [data-trade49]').click()}});console.log('heap',initial,await heap());
await a.click('#confirm49');await a.waitForFunction(()=>localStorage.getItem('trial-pair39')==='1');assert.deepEqual(errors,[]);
}finally{await browser.close();local.server.close()}})().catch(e=>{console.error(e);process.exit(1)})