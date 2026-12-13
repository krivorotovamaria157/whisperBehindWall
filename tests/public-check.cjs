// Анонимная проверка опубликованного статического сайта и его удалённого backend.
const { chromium } = require('@playwright/test');
const assert = require('assert');
const base = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
if (!base) throw new Error('Укажите PUBLIC_URL');
let browser;
const errors = [];
function watch(page) {
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
}
async function selectHero(page, heroId) {
  await page.click(`[data-hero="${heroId}"]`);
  await page.waitForSelector(`[data-hero="${heroId}"].selected`);
}
(async () => {
  const response = await fetch(base);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /game\.js\?v=10/);
  browser = await chromium.launch({ headless: true });
  const contextA = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const contextB = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const host = await contextA.newPage(); const guest = await contextB.newPage();
  watch(host); watch(guest);
  await host.goto(base);
  await host.fill('#player-name', 'Хозяин'); await host.click('#enter-btn');
  await host.waitForSelector('#lobby:not(.hidden)');
  assert.equal(await host.locator('.character-card').count(), 5);
  assert.equal(await host.locator('.character-card.selected').count(), 3);
  await host.click('[data-character="anna"]');
  await host.click('[data-character="sofia"]');
  await host.waitForSelector('[data-character="sofia"].selected');
  await host.waitForFunction(() => { const image = document.querySelector('[data-character="sofia"] img'); return image?.complete && image.naturalWidth > 0; });
  const code = (await host.locator('#lobby-code').textContent()).trim();
  const invite = host.url();
  assert.match(invite, new RegExp(`\\?room=${code}$`));
  await host.click('#copy-code');

  await guest.goto(invite);
  assert.equal(await guest.locator('#room-code').inputValue(), code);
  await guest.fill('#player-name', 'Гость'); await guest.check('input[value="monster"]'); await guest.click('#enter-btn');
  await guest.waitForSelector('#lobby:not(.hidden)');
  assert.equal(await guest.locator('.character-card').count(), 3);
  await guest.click('[data-character="ghost"]');
  await guest.waitForSelector('[data-character="ghost"].selected');
  await guest.waitForFunction(() => { const image = document.querySelector('[data-character="ghost"] img'); return image?.complete && image.naturalWidth > 0; });
  await host.click('#ready-btn'); await guest.click('#ready-btn'); await host.click('#start-btn');
  await host.waitForSelector('#game:not(.hidden)'); await guest.waitForSelector('#game:not(.hidden)');
  assert.equal(await host.locator('.map-room').count(), 15);
  assert.equal(await host.locator('.hero-tab').count(), 3);
  await host.waitForFunction(() => { const image = document.querySelector('.board-image'); return image?.complete && image.naturalWidth > 0; });
  assert(await host.locator('[data-action="move"]').isVisible());
  assert.match(await host.locator('#inventory').textContent(), /Карты активного героя/);
  const heroIds = await host.locator('.hero-tab').evaluateAll(buttons => buttons.map(button => button.dataset.hero));
  for (const heroId of heroIds) {
    await selectHero(host, heroId);
    await host.click('[data-room="k3"]');
    await host.waitForFunction(id => !document.querySelector(`[data-hero="${id}"].selected`) ||
      document.querySelector('[data-action="finish-free"], [data-action^="equip:"]'), heroId);
    if (await host.locator(`[data-hero="${heroId}"].selected`).count() && await host.locator('[data-action="finish-free"]').count()) {
      await host.click('[data-action="finish-free"]');
    }
  }
  await host.waitForSelector(`[data-action="equip:${heroIds[0]}"]`);
  await host.click(`[data-action="equip:${heroIds[0]}"]`);
  await host.waitForSelector('[data-action="supply-skip"]'); await host.click('[data-action="supply-skip"]');
  await guest.waitForFunction(() => document.querySelector('#phase-title')?.textContent === 'Ход убийцы');
  assert.equal(await guest.locator('.token:not(.killer-token)').count(), 0);
  await guest.click('[data-room="z4"]');
  await host.waitForSelector('[data-room="z4"] .killer-token:not(.last-seen)', { state: 'attached' });
  assert.equal(errors.length, 0, errors.join('\n'));
  console.log(`Публичная игра проверена анонимно: ${base}; команда из трёх героев, приглашение ${invite}.`);
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close();
});
