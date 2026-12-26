const {chromium}=require('@playwright/test'),assert=require('node:assert/strict');
process.env.PORT='7198';process.env.NODE_TEST_CONTEXT='ui';const local=require('../server');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});try{
const url='http://localhost:7198/';
const errors=[],players=[];let invite=url;for(let i=0;i<4;i++){
 const p=await browser.newPage({viewport:{width:1366,height:880}});players.push(p);p.setDefaultTimeout(18000);p.on('pageerror',e=>{errors.push(e.message);console.error(e)});p.on('dialog',d=>d.accept());
await p.goto(invite);
await p.waitForSelector('#connection.online',{timeout:85000});
await p.fill('#player-name','QA Team '+i);if(i===3)await p.check('input[value="monster"]');
await p.click('#enter-btn');
await p.waitForSelector('#lobby:not(.hidden)');invite=p.url()}
 const [a,b]=players;
 for(const p of players)await p.click('#ready-btn');
await a.click('#start-btn');
await a.waitForSelector('#desk35');
await b.waitForSelector('#desk35');
await a.waitForSelector('#game.screen33');console.log('4 online');
await Promise.all(players.map(p=>p.waitForSelector('#game.screen33')));
for(const p of players)if(await p.isVisible('#tour53'))await p.click('#tour53 button');
const sender=players[2];
await sender.click('#team53');
await sender.waitForSelector('#panel53 div button:not(#route53)');
await sender.click('#panel53 div button:not(#route53)');
await Promise.race([a.waitForSelector('#response53 button'),b.waitForSelector('#response53 button')]);
const receiver=await a.isVisible('#response53')?a:b;
await receiver.click('#response53 button:first-of-type');
await sender.waitForSelector('#response53 button');
assert.match(await sender.innerText('#response53'),/Аптечка/);
assert.equal(await players[3].isVisible('#response53'),false);
console.log('First aid kit accepted privately');
await sender.waitForTimeout(5100);
await a.click('#team53');
await a.click('#route53');

await Promise.race([b.waitForSelector('#response53 button'),players[2].waitForSelector('#response53 button')]);
const to=await b.isVisible('#response53')?b:players[2],other=to===b?players[2]:b;
for(const p of [other,players[3]])assert.equal(await p.isVisible('#response53'),false);
await to.click('#response53 button:first-of-type');
await a.waitForFunction(()=>document.querySelector('#response53').innerText.includes('Принято'));
console.log('Route accepted privately');
await a.click('#team53');
await a.click('#route53');
await to.click('#response53 button:last-of-type');
await a.waitForFunction(()=>document.querySelector('#response53').innerText.includes('Отклонено'));
console.log('Decline OK');
await a.waitForTimeout(5100);
await a.hover('#actions [data-action=move]');
await b.waitForSelector('#ally48:not([hidden]) .intent52');
assert.match(await b.innerText('#ally48'),/Перемещение/);
assert.equal(await players[3].isVisible('#ally48'),false);console.log('Teammate card visibility OK');
await b.click('#round49 [data-watch49]');
await b.waitForFunction(()=>!!document.querySelector('#manor-map').orbit39);
await b.waitForTimeout(1400);
await a.click('#actions [data-action=move]');
await a.click('.map-room[data-room=k2]');
await b.waitForFunction(()=>!!document.querySelector('#manor-map').watch49);console.log('Follow OK');
await b.waitForTimeout(3200);assert(!await b.evaluate(()=>document.querySelector('#manor-map').watch49));
assert.deepEqual(errors,[]);
}finally{await browser.close();local?.server.close()}})().catch(e=>{console.error(e);process.exit(1)})
