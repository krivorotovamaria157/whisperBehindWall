// Холодный запуск сервера и двух независимых браузеров; ключевые действия идут через UI.
const { chromium, devices } = require('@playwright/test');
const path = require('path');
const fs = require('fs');
const assert = require('assert');
process.env.PORT = '7101';
const { server, games } = require('../server');
const root = path.resolve(__dirname, '..');
const artifacts = path.join(root, '.verification');
fs.mkdirSync(artifacts, { recursive: true });
let browser;
const errors = [];
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
function watch(page) {
  page.on('pageerror', error => { errors.push(error.message); console.error('PAGE ERROR:', error.stack || error.message); });
  page.on('console', message => { if (message.type() === 'error') { errors.push(message.text()); console.error('CONSOLE:', message.text()); } });
  page.on('response', response => { if (response.status() === 404) errors.push(`404 ${response.url()}`); });
}
async function until(predicate, message) {
  const started = Date.now();
  while (!predicate()) {
    if (Date.now() - started > 5000) throw new Error(message);
    await pause(25);
  }
}
function heroes(game) { return [...game.players.values()].filter(player => player.role === 'survivor'); }
async function selectHero(page, hero) {
  await page.click(`[data-hero="${hero.id}"]`);
  await page.waitForSelector(`[data-hero="${hero.id}"].selected`);
}
async function finishTeam(page, game) {
  const order = heroes(game).sort((a, b) => Number(b.id === game.actingHeroId) - Number(a.id === game.actingHeroId));
  for (const hero of order) {
    if (!hero.acted) {
      await selectHero(page, hero);
      await page.locator('.map-room.reachable').first().click();
      await until(() => hero.acted, 'Не завершилось перемещение героя');
    }
    if (!hero.freeDone) {
      await selectHero(page, hero);
      await page.waitForSelector('[data-action="finish-free"][aria-keyshortcuts="7"]:enabled');
      await page.keyboard.press('7');
      await until(() => hero.freeDone, 'Не завершился ход героя');
    }
  }
}
async function supply(page, game, checkReplacement = false) {
  await finishTeam(page, game);
  const target = heroes(game)[0];
  const inventory = target.inventory;
  if (checkReplacement) {
    // A pair of keys bypasses the backpack limit. Guarantee a replaceable draw.
    const deck = game.equipmentDeck;
    const itemIndex = deck.findIndex(card => card.kind !== 'key');
    assert(itemIndex >= 0);
    deck.unshift(...deck.splice(itemIndex, 1));
    target.inventory = deck.slice(2).filter(card => card.kind !== 'key').slice(0, 3);
  }
  await page.waitForSelector(`[data-action="equip:${target.id}"]`);
  assert.equal(await page.locator('.your-turn #action-status').textContent(), 'Выберите получателя');
  assert.equal(game.supplyChoices.length, 0, 'Карты открылись до выбора получателя');
  await page.click(`[data-action="equip:${target.id}"]`);
  await page.waitForSelector('[data-action="supply-skip"]');
  assert.equal(await page.locator('.your-turn #action-status').textContent(), 'Взять карту или сбросить?');
  assert.equal(game.equipmentTargetId, target.id);
  assert.equal(game.supplyChoices.length, 2);
  assert.equal(await page.locator('#actions .item-card.just-drawn').count(), 2);
  if (checkReplacement) {
    const index = game.supplyChoices.findIndex(card => card.kind !== 'key');
    assert(index >= 0);
    const pick = page.locator('[data-supply="' + index + '"]');
    for (const keyboard of [true, false]) {
      await pick.click();
      await page.waitForSelector('[data-cancel-swap]');
      assert.equal(await page.locator('[data-drop]').count(), 3);
      if (keyboard) await page.keyboard.press('Escape');
      else await page.click('[data-cancel-swap]');
      assert(await pick.evaluate(el => el === document.activeElement));
      assert.equal(await page.locator('[data-drop]').count(), 0);
      assert.equal(game.phase, 'equipment');
      assert.equal(game.supplyChoices.length, 2);
    }
    target.inventory = inventory;
  }
  await page.click('[data-action="supply-skip"]');
}
async function phase(page, text) {
  await page.waitForFunction(expected => document.querySelector('#phase-title')?.textContent === expected, text);
}
(async () => {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch('http://127.0.0.1:7101/health')).ok) break; } catch {}
    await pause(100);
  }
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME_PATH || undefined });
  const contextA = await browser.newContext({ viewport: { width: 1440, height: 1050 } });
  const contextB = await browser.newContext(devices['Pixel 7']);
  await contextA.addInitScript(() => {
    const NativeWebSocket = window.WebSocket;
    window.WebSocket = class extends NativeWebSocket {
      constructor(...args) {
        super(...args);
        window.testGameTransport = this;
      }
    };
  });
  const survivor = await contextA.newPage(), killer = await contextB.newPage();
  watch(survivor); watch(killer);
  const warnings29=[];
  survivor.on('dialog',async dialog=>{
    if(dialog.type()==='confirm'&&/^(План здания (?:уйдёт|нужен для выхода через Сад)|Ключ не занимает|Вы потеряете последнее оружие|Это последние патроны)/.test(dialog.message())){
      warnings29.push(dialog.message());
      await dialog.accept();
    }else if(/^(После применения|Амулет будет|Условия побега|Вы пропустите ключ)/.test(dialog.message()))await dialog.accept();
    else await dialog.dismiss();
  });
  for (const page of [survivor, killer]) {
    await page.addInitScript(() => {
      window.cues = [];
      window.addEventListener('DOMContentLoaded', () => {
        const setTension = window.WhisperSound.setTension;
        window.scoreChanges=[];
        window.WhisperSound.setTension = value=>{window.scoreChanges.push(value);setTension(value);};
        const play = window.WhisperSound.play;
        window.WhisperSound.play = (cue, delay) => {
          window.cues.push(cue);
          play(cue, delay);
        };
      });
    });
  }
  await survivor.goto('http://127.0.0.1:7101');
  await survivor.screenshot({ path: path.join(artifacts, 'landing.png'), fullPage: true });
  await survivor.click('#profile');
  assert.equal(await survivor.isChecked('#allow-results'),false);
  await survivor.check('#allow-results');
  await survivor.click('#atlas-close');
  await survivor.click('#rules-btn');
  assert(await survivor.locator('#rules-dialog').isVisible());
  await survivor.keyboard.press('Escape');
  assert(!(await survivor.locator('#rules-dialog').isVisible()));
  const volume = survivor.locator('#music-volume');
  assert.equal(await volume.inputValue(), '70');
  await volume.press('End');
  assert.equal(await survivor.textContent('#music-percent'), '100%');
  await volume.press('Home');
  assert.equal(await survivor.textContent('#music-percent'), '0%');
  await volume.press('ArrowRight');
  await survivor.click('#audio-mix summary');
  const effects = survivor.locator('#mix-effects');
  await effects.press('Home');
  assert(await survivor.isDisabled('#mix-test'));
  await effects.press('PageUp');
  assert.equal(await effects.inputValue(), '10');
  assert.equal(await volume.inputValue(), '1');
  await survivor.click('#mix-test');
  await survivor.keyboard.press('Escape');
  assert(await survivor.isHidden('#mix-test'));
  await survivor.reload();
  await survivor.waitForSelector('#connection.online');
  assert.equal(await volume.inputValue(), '1');
  await survivor.click('#music-btn');
  assert(await volume.isDisabled());
  assert.equal(await effects.inputValue(), '10');
  assert(await effects.isEnabled());
  assert(await survivor.isDisabled('#mix-music'));
  assert.equal(await survivor.getAttribute('#music-btn', 'aria-pressed'), 'false');
  await survivor.click('#sound-btn');
  assert(await survivor.isDisabled('#music-btn'));
  assert(await effects.isDisabled());
  await survivor.click('#sound-btn');
  assert.equal(await survivor.getAttribute('#music-btn', 'aria-pressed'), 'false');
  await survivor.click('#music-btn');
  assert(await volume.isEnabled());
  assert.equal(await volume.inputValue(), '1');
  await survivor.fill('#player-name', 'Эвелин'); await survivor.click('#enter-btn');
  await survivor.waitForSelector('#lobby:not(.hidden)');
  assert.equal(await survivor.locator('.lobby-controls input, .lobby-controls #lobby-rules').count(), 0);
  await survivor.click('.lobby-heading #lobby-rules');
  assert(await survivor.isVisible('#rules-dialog'));
  await survivor.keyboard.press('Escape');
  assert.equal(await survivor.locator('.character-card').count(), 5);
  assert.equal(await survivor.locator('.character-card.selected').count(), 3);
  assert.equal(await survivor.locator('.character-card:disabled').count(), 2);
  assert.equal(await survivor.locator('.character-card[aria-pressed=true] .roster-check').count(), 3);
  await survivor.click('[data-character="anna"]');
  await survivor.click('[data-character="sofia"]');
  await survivor.waitForSelector('[data-character="sofia"].selected');
  assert.equal(await survivor.locator('.character-card.selected').count(), 3);
  const code = (await survivor.locator('#lobby-code').textContent()).trim();
  assert.match(survivor.url(), new RegExp(`\\?room=${code}$`));
  await survivor.click('#copy-code');
  await survivor.screenshot({ path: path.join(artifacts, 'lobby.png'), fullPage: true });
  const game = games.get(code);
  game.equipmentDeck.forEach(card => { card.noise = false; });
  game.searchDeck.sort((a, b) => Number(b.kind === 'key') - Number(a.kind === 'key'));
  await killer.goto(survivor.url());
  assert.equal(await killer.locator('#room-code').inputValue(), code);
  assert(await killer.locator('#join-code-wrap').isVisible());
  await killer.fill('#player-name', 'Тень'); await killer.check('input[value="monster"]'); await killer.click('#enter-btn');
  await killer.waitForSelector('#lobby:not(.hidden)');
  assert.equal(await killer.locator('.character-card').count(), 3);
  await killer.click('[data-character="ghost"]');
  await killer.waitForSelector('[data-character="ghost"][aria-pressed=true] .roster-check');
  await killer.screenshot({ path: path.join(artifacts, 'killer-lobby.png'), fullPage: true });
  await killer.reload();
  await killer.waitForSelector('#lobby:not(.hidden) [data-character="ghost"].selected');
  assert.equal(game.users.size, 2, 'После перезагрузки должен сохраниться прежний игрок');
  assert(await killer.evaluate(() => navigator.maxTouchPoints > 0));
  assert(await killer.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await survivor.click('#ready-btn'); await killer.click('#ready-btn'); await survivor.click('#start-btn');
  await survivor.waitForSelector('#game:not(.hidden)'); await killer.waitForSelector('#game:not(.hidden)');
  await survivor.waitForSelector('#game.screen33 #desk35');
  assert(await survivor.isVisible('#gear35'));
  await survivor.click('#exit33');
  assert.equal(await survivor.locator('.map-room').count(), 15);
  for (const page of [survivor, killer]) {
    assert.equal(await page.locator('.room-edge polygon').count(), 15);
    assert.equal(await page.locator('.room-name .room-code').count(), 15);
    const clipped = await page.locator('.room-name').evaluateAll(labels =>
      labels.filter(label => label.scrollWidth > label.clientWidth + 1).map(label => label.textContent));
    assert.deepEqual(clipped, []);
  }
  async function checkMoves(page) {
    await page.click('#route-summary');
    const choices = await page.locator('[data-move-to]').evaluateAll(nodes => nodes.map(n => n.dataset.moveTo).sort());
    const rooms = await page.locator('.map-room.reachable').evaluateAll(nodes => nodes.map(n => n.dataset.room).sort());
    assert.deepEqual(choices, rooms);
    assert(choices.length > 0);
  }
  await survivor.click('#game-rules');
  await survivor.keyboard.press('1');
  await survivor.keyboard.press('Escape');
  assert(await survivor.locator('#map-cancel').isHidden());
  for (const page of [survivor, killer]) {
    assert(await page.locator('#objective-note').isHidden());
    const rules = await page.locator('#game-rules').boundingBox();
    const hints = await page.locator('#game-hints summary').boundingBox();
    assert(hints.x >= rules.x + rules.width && Math.abs(hints.y - rules.y) < 2);
    await page.click('#game-hints summary');
    assert(await page.locator('#objective-note').isVisible());
  }
  assert.equal(await survivor.locator('[data-goal]').count(), 3);
  assert.equal(await killer.locator('[data-goal]').count(), 0);
  assert.match(await survivor.locator('[data-goal="z5"]').innerText(), /Нужен план здания/);
  await survivor.click('[data-goal="z5"]');
  assert.equal(await survivor.locator('.map-room.located').getAttribute('data-room'), 'z5');
  assert(heroes(game).every(hero => hero.position === 'k1' && !hero.acted));
  assert.equal(await killer.locator('[data-move-to]').count(), 0);
  for (const page of [survivor, killer]) {
    if (page === killer) await page.keyboard.press('Escape');
    assert(await page.locator('#objective-note').isHidden());
    assert(await page.locator('#actions').isVisible());
  }
  await survivor.click('#wide23');
  const art41=survivor.locator('#game.wide23 #actions .art41');
  assert.equal(await art41.count(),6);
  assert(await art41.first().isVisible());
  assert.equal(await art41.evaluateAll(nodes=>new Set(nodes.map(n=>getComputedStyle(n).backgroundPosition)).size),6);
  assert(await art41.first().evaluate(async n=>{
    const im=new Image();im.src='/assets/actions52.webp';await im.decode();
    return getComputedStyle(n).backgroundImage.includes('actions52.webp')&&im.naturalWidth===1254&&im.naturalHeight===1254;
  }));
  assert(await survivor.locator('#history').isHidden());
  assert(await survivor.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await survivor.keyboard.press('Escape');
  assert.equal(await survivor.locator('#game.wide23').count(),0);
  assert(await survivor.evaluate(async()=>{
    const image=new Image();image.src='/assets/actions23.jpg';await image.decode();
    return image.naturalWidth===1536&&image.naturalHeight===1024;
  }));
  await checkMoves(survivor);
  await survivor.click('#route-summary');
  assert.equal(await survivor.locator('.hero-tab').count(), 3);
  for (const page of [survivor, killer]) {
    const portraits48=page.locator('.mini-head .photo40');
    assert.equal(await portraits48.count(),3);
    assert(await portraits48.evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).backgroundImage.includes('portraits40.webp')&&el.clientWidth>0&&el.clientHeight>0)));
    await page.locator('#survivor-list').screenshot({path:path.join(artifacts,page === killer ? 'mobile-team.png' : 'desktop-team.png'),scale:'css'});
  }
  assert.equal(await killer.locator('.mini-player.acting,.hero-detail').count(), 0);
  assert.equal(await survivor.locator('.hero-tab[aria-pressed=true]').count(), 1);
  await survivor.locator('.hero-switch').screenshot({path:path.join(artifacts,'desktop-tabs.png')});
  assert.equal(await killer.locator('.killer-card-meta svg').count(), 2);
  assert.equal(await killer.locator('.just-drawn').count(), 0);
  assert.equal(heroes(game).length, 3);
  assert.equal(heroes(game)[0].controllerId, heroes(game)[1].controllerId);
  assert.equal(heroes(game)[1].controllerId, heroes(game)[2].controllerId);
  assert(await survivor.locator('[data-action="unbarricade"]').isDisabled(), 'Пустое снятие баррикады должно быть отключено');
  assert((await killer.locator('.killer-card small').allTextContents()).every(text => text.trim().length > 20), 'У карт нет полного описания');
  const marco = heroes(game).find(hero => hero.character === 'marco');
  const initialBag = marco.inventory;
  marco.hp = 1;
  marco.inventory = [...initialBag, ...['trap', 'herb'].map(kind => game.equipmentDeck.find(card => card.kind === kind))];
  await selectHero(survivor, marco);
  await survivor.click('[data-action="use-special"]');
  assert.equal(await survivor.locator('[data-action^="special-item:"]').count(), 3);
  assert.equal(await survivor.locator('[data-action^="special-item:"] .noise-warning').count(), 1);
  assert.equal(await killer.locator('[data-action^="special-item:"]').count(), 0);
  await survivor.click('[data-action="cancel-pending"]');
  assert(!marco.acted && marco.inventory.length === initialBag.length + 2);
  marco.inventory = initialBag;
  marco.hp = 2;
  assert.match(await survivor.locator('#inventory').textContent(), /Карты активного героя/);
  assert.match(await survivor.locator('#inventory').textContent(), /одно ранение/i);
  // Отключаем сеть одного клиента и возвращаем её без перезагрузки страницы.
  const owner = game.users.get(marco.controllerId);
  await selectHero(survivor,heroes(game).find(h=>h.character!=='marco'));
  await selectHero(survivor,marco);
  await survivor.click('[data-action="move"]');
  await survivor.waitForSelector('#map-cancel:visible');
  const oldSocketId = owner.id;
  await survivor.waitForFunction(() => window.testGameTransport?.readyState === WebSocket.OPEN);
  await survivor.evaluate(() => window.testGameTransport.close());
  await until(() => owner.connected && owner.id !== oldSocketId, 'Утрачен игрок при восстановлении соединения');
  await survivor.waitForSelector(`[data-hero="${marco.id}"].selected`);
  assert.equal(game.users.size, 2);
  await survivor.waitForSelector('[data-action="move"].selected');
  await survivor.click('#map-cancel');
  assert(!marco.acted && !marco.freeDone, 'Обрыв связи не должен расходовать ход');
  await survivor.screenshot({ path: path.join(artifacts, 'active-hero-inventory.png'), fullPage: true });
  await survivor.locator('#inventory .item-card').first().hover();
  await survivor.waitForSelector('#gear18:not([hidden])');
  await survivor.locator('#inventory .inspect-item').first().click();
  await survivor.waitForSelector('#inspection[open] .item-card');
  assert.match(await survivor.innerText('#inspection-body'), /одно ранение/i);
  await survivor.keyboard.press('Escape');
  assert.equal(await survivor.locator('#mix-air').count(),1);
  await survivor.click('#rule-check');
  assert.match(await survivor.innerText('#companion-body'), /Ключи/);
  await survivor.keyboard.press('Escape');
  assert.ok(await survivor.locator('.pockets button[draggable]').count());
  await survivor.click('#layers-btn');
  for(const key of ['search','exit','walls','noise','risk','orders'])await survivor.click('[data-layer="'+key+'"]');
  assert.ok(await survivor.locator('#layers18 polyline').count());
  await survivor.click('#layers-reset');await survivor.click('#layers-btn');
  await survivor.click('#digest18');await survivor.waitForSelector('#recap18[open]');await survivor.keyboard.press('Escape');
  await survivor.click('#team-tools summary');
  await survivor.selectOption('#signal-kind','danger');
  await survivor.click('[data-room="k1"]');
  await survivor.click('[data-room="k2"]');
  await survivor.click('#send-signal');
  await survivor.waitForSelector('.team-mark.danger');
  assert.match(await survivor.innerText('#team-message'),/К1 → К2/);
  assert.equal(await killer.isVisible('#team-tools'),false);
  assert.equal(await killer.isVisible('#deck-dock'),false);
  assert.equal(await survivor.locator('.self .miniature').isVisible(),true);
  await survivor.click('#table-controls summary');
  await survivor.uncheck('#pref-figures');
  await survivor.waitForSelector('.self .piece-face');
  await survivor.check('#pref-figures');
  await survivor.click('#table-controls summary');
  const sofia = heroes(game).find(hero => hero.character === 'sofia');
  // Exercise all four exits via the actual action button, with no board click.
  const hunterForMap = [...game.players.values()].find(p => p.role === 'monster');
  const original = { position: sofia.position, inventory: sofia.inventory, skill: sofia.skill };
  const oldRoutes = game.routes, oldSkills = hunterForMap.skills;
  const count = game.survivorActionCount;
  sofia.skill = 'guard';
  hunterForMap.skills = ['night'];
  game.routes = [{ id: 'signal', name: 'Усилитель', steps: ['z4', 's4', 's1'], reward: 'Бонус ремонта' }];
  const activeToken = survivor.locator('.map-room [data-turn="active"]');
  for (const [from, to, light] of [['s1','z2',false],['z2','s1',true],['s5','z5',true],['z5','s5',false]]) {
    sofia.position = from;
    sofia.inventory = light ? [...original.inventory, { kind:'lantern', action:'passive', name:'Фонарь', text:'Проход', uid:'test-light' }] : original.inventory;
    await selectHero(survivor, sofia);
    assert.equal(await activeToken.getAttribute('data-piece'), sofia.id);
    assert.deepEqual(await survivor.locator('.variant-group h3').allTextContents(), ['Навыки выживших','Навыки убийцы','Планы выживших']);
    assert.equal(await killer.locator('.hero-skills,.hero-plans,[data-turn]').count(), 0);
    // With no end-turn button, 7 must not trigger the seventh action (instant passage).
    const triggered = await survivor.evaluate(() => {
      const clicks = [];
      const record = e => { clicks.push(e.target.dataset.action); e.stopImmediatePropagation(); };
      document.addEventListener('click', record, true);
      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '7', bubbles: true }));
      document.removeEventListener('click', record, true);
      return clicks;
    });
    assert.deepEqual(triggered, []);
    await survivor.click('[data-action="secret-step"]');
    await survivor.waitForSelector('[data-room="' + to + '"] [data-piece="' + sofia.id + '"]', { state:'attached', timeout:3000 });
    assert.equal(sofia.position, to);
    assert.equal(sofia.acted, !light);
    game.actingHeroId = null;
    sofia.acted = sofia.freeDone = false;
    // Refresh the client after resetting the server fixture between independent cases.
    await survivor.click('[data-hero="' + sofia.id + '"]');
    await survivor.waitForSelector('[data-hero="' + marco.id + '"]:enabled');
    await selectHero(survivor, marco);
  }
  Object.assign(sofia, original);
  game.routes = oldRoutes;
  hunterForMap.skills = oldSkills;
  game.survivorActionCount = count;
  await survivor.emulateMedia({ reducedMotion: 'reduce' });
  await selectHero(survivor, sofia);
  assert.equal(await survivor.locator('.moving-piece').count(), 0);
  await survivor.emulateMedia({ reducedMotion: 'no-preference' });
  await survivor.evaluate(() => {
    window.mapEffects = [];
    window.movedPieces = [];
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (node.dataset?.effect) window.mapEffects.push(node.dataset.effect);
        if (!node.classList?.contains('moving-piece')) continue;
        window.movedPieces.push(node.dataset.piece);
        const frames = node.getAnimations()[0]?.effect.getKeyframes();
        if (node.dataset.destination === 'k3' && frames?.length >= 4) {
          const board = document.querySelector('#map-rooms');
          window.doorSteps = frames.slice(1,4).map(frame => {
            const transform = new DOMMatrix(frame.transform);
            return [
              Math.round((node.offsetLeft + node.offsetWidth/2 + transform.m41) * 413 / board.clientWidth),
              Math.round((node.offsetTop + node.offsetHeight/2 + transform.m42) * 320 / board.clientHeight)
            ];
          });
        }
      }
    }).observe(document.querySelector('#map-rooms'), { childList: true });
  });
  assert.match(await survivor.locator('#identity-card').textContent(), /София/);
  assert.equal(await survivor.locator('.map-room .token:not(.killer-token) .piece-face').count(), 3);
  await survivor.locator('[data-room="k1"]').screenshot({path:path.join(artifacts,'board-team.png')});
  await survivor.screenshot({ path: path.join(artifacts, 'survivor-start.png'), fullPage: true });
  assert(!(await survivor.locator('.game-jumps').isVisible()));
  assert.equal(await killer.locator('[data-jump="action-heading"] small').textContent(), 'Ждём');
  assert.equal(await killer.locator('[data-jump="map-frame"] small').textContent(), 'З5');
  assert.equal(await killer.locator('.game-jumps .needs-input').count(), 0);
  await killer.emulateMedia({ reducedMotion: 'reduce' });
  for (const [jump, section] of [['cards', 'killer-hand'], ['map-frame', 'map-frame'], ['action-heading', 'action-heading']]) {
    await killer.click('[data-jump="' + jump + '"]');
    await killer.waitForFunction(id => document.activeElement.id === id, section);
    const top = await killer.locator('#' + section).evaluate(el => el.getBoundingClientRect().top);
    assert(top >= 44 && top < killer.viewportSize().height, 'Mobile jump target must be visible below the toolbar');
  }
  const killerInView = () => killer.locator('#map-viewport').evaluate(view => {
    const rect = view.getBoundingClientRect();
    const piece = view.querySelector('.map-room.current .killer-token').getBoundingClientRect();
    return piece.left >= rect.left && piece.right <= rect.right && piece.top >= rect.top && piece.bottom <= rect.bottom;
  });
  assert(await survivor.locator('#map-pan').isHidden());
  await killer.waitForSelector('#map-pan:visible');
  const currentRoom = await killer.locator('.map-room.current').getAttribute('data-room');
  await killer.locator('#map-range').press('Home');
  await killer.waitForSelector('#pan-left:disabled');
  await killer.click('#pan-right');
  await killer.waitForSelector('#pan-left:enabled');
  await killer.locator('#map-range').press('End');
  await killer.waitForSelector('#pan-right:disabled');
  assert.equal(await killer.locator('.map-room.current').getAttribute('data-room'), currentRoom);
  await killer.click('#map-center');
  await killer.click('#map-zoom');
  assert(await killerInView(), 'Zoom must keep the killer visible');
  for (const page of [survivor, killer]) {
    const current = page.locator('.map-room.current');
    const before = await current.getAttribute('data-room');
    assert.equal(await page.locator('.passage-mark').count(), 4);
    await page.click('.passage-guide summary');
    assert.deepEqual(await page.locator('.passage-pair').evaluateAll(rows =>
      rows.map(row => [...row.querySelectorAll('button')].map(button => button.dataset.locate))),
      [['s1', 'z2'], ['s5', 'z5']]);
    await page.click('[data-locate="s1"]');
    assert.equal(await page.locator('.map-room.located').getAttribute('data-room'), 's1');
    assert.equal(await current.getAttribute('data-room'), before);
    await page.click('.passage-guide summary');
  }
  await killer.locator('#map-viewport').evaluate(view => view.scrollTo(0, 0));
  await killer.click('#map-center');
  assert(await killerInView(), 'The locator must bring the killer back into view');
  await killer.click('#map-zoom');
  assert(await killerInView());
  await killer.emulateMedia({ reducedMotion: 'no-preference' });
  await killer.screenshot({ path: path.join(artifacts, 'killer-start.png'), fullPage: true });
  await killer.fill('#deduction-notes', 'Начали в К1. Проверить красную зону.');
  assert.equal(await killer.locator('#deduction-notes').inputValue(), 'Начали в К1. Проверить красную зону.');

  // Произвольный выбор активного героя, тихое движение и экипировка всей команды.
  // A corner of the printed corridor that was outside the old rectangular button.
  const board = survivor.locator('#map-rooms');
  await survivor.locator('[data-room="k5"]').focus();
  assert.equal((await survivor.locator('.move-guide').getAttribute('points')).split(' ').length, 5);
  assert.equal(await killer.locator('.move-guide').count(), 0);
  await survivor.locator('#map-center').focus();
  assert.equal(await survivor.locator('.move-guide').count(), 0);
  await board.scrollIntoViewIfNeeded();
  const box = await board.boundingBox();
  await survivor.mouse.click(box.x + box.width * 106 / 413, box.y + box.height * 183 / 320);
  await until(() => sofia.acted, 'София не переместилась');
  assert.equal(await survivor.locator('.noise-marker').count(), 0);
  await survivor.waitForFunction(() => window.cues.includes('move'));
  assert.equal(await killer.evaluate(() => window.cues.includes('move')), false);
  assert(await survivor.evaluate(id => window.movedPieces.includes(id), sofia.id));
  assert.deepEqual(await survivor.evaluate(() => window.doorSteps), [[77,168],[77,168],[81,174]]);
  assert.deepEqual(await survivor.locator('#last-move span').allTextContents(), ['К1 Холл', 'К3 Коридор']);
  assert.equal(await killer.locator('#last-move').textContent(), '');
  await survivor.click('#last-move [data-stop="k1"]');
  assert.equal(await survivor.locator('.route-preview').count(), 1);
  assert.equal(await survivor.locator('.map-room.located').getAttribute('data-room'), 'k1');
  assert.equal(sofia.position, 'k3');
  await survivor.click('#last-move [data-stop="k1"]');
  assert.equal(await survivor.locator('.route-preview').count(), 0);
  await survivor.waitForSelector('.moving-piece', { state:'detached' });
  const hunter = [...game.players.values()].find(player => player.role === 'monster');
  const pool = [...hunter.hand, ...game.killerDeck];
  const sense = pool.find(card => card.kind === 'sense');
  const vanish = pool.find(card => card.kind === 'vanish');
  const payment = pool.find(card => card !== sense && card !== vanish);
  const alternate = { ...require('../public/content').cards.soul, kind: 'soul', uid: 'browser-alternate' };
  hunter.hand = [sense, vanish, payment, alternate];
  game.killerDeck = pool.filter(card => !hunter.hand.includes(card));
  // Exercise the one-copy plan warning on every run, regardless of deck order.
  const planIndex=game.equipmentDeck.findIndex(c=>c.kind==='map');
  assert.ok(planIndex>=0);
  game.equipmentDeck.unshift(...game.equipmentDeck.splice(planIndex,1));
  await supply(survivor, game, true); await phase(killer, 'Ход убийцы');
  assert.ok(warnings29.some(text=>text.startsWith('План здания нужен для выхода через Сад')));
  await survivor.click('#field43');
  await survivor.click('#dock43 [data-op=goals]');
  assert.match(await survivor.innerText('#dock43'),/План недоступен/);
  assert.equal(await survivor.locator('#dock43 [data-op=track-z5]').count(),0);
  await survivor.click('#dock43 [data-op=close]');
  assert.equal(await killer.locator('.map-room .killer-token[data-turn]').count(), 1);
  assert.match(await killer.locator('[data-kind="vanish"] .card-reason').first().textContent(), /После двух действий/);
  assert.equal(await killer.locator('[data-kind="sense"] .card-reason').count(), 0);
  assert.equal(await killer.locator('[data-jump="action-heading"].needs-input small').textContent(), 'Ваш ход');
  await killer.click('[data-kind="sense"]');
  await killer.click('[data-action="sense:red"]');
  await until(() => !hunter.hand.includes(sense), 'Чутьё не разыгралось в красной зоне');

  // Два действия, оплата другой картой, планирование Призрака и скрытность.
  await killer.emulateMedia({ reducedMotion: 'reduce' });
  await killer.click('#map-zoom');
  await checkMoves(killer);
  await killer.click('[data-move-to="s4"]');
  await killer.waitForSelector('[data-room="s4"] .killer-token');
  assert(await killerInView(), 'A move from the list should bring the destination into view');
  assert.match(await killer.locator('#board-name').textContent(), /С4 · Кладовая/);
  await killer.click('#map-zoom');
  await killer.emulateMedia({ reducedMotion: 'no-preference' });
  await killer.click('[data-room="z5"]');
  await killer.waitForFunction(() => [...document.querySelectorAll('[data-kind="vanish"]')].some(button => !button.disabled));
  assert.equal(await killer.locator('[data-kind="vanish"] .card-reason').count(), 0);
  await killer.click(`[data-card="${vanish.uid}"]`);
  assert(await killer.locator('[data-show-targets]').isDisabled());
  await killer.click('#map-cancel');
  assert.equal(await killer.locator('.payment').count(), 0);
  assert(await killer.locator('#map-cancel').isHidden());
  assert(hunter.hand.includes(vanish) && hunter.hand.includes(payment));
  for (const cancel of ['button', 'keyboard']) {
    await killer.click(`[data-card="${vanish.uid}"]`);
    assert.match(await killer.locator('.payment .choice-confirm').innerText(), /ещё 1 карту/);
    const options = killer.locator('[data-cost-choice="paymentIds"]');
    await options.first().check();
    await options.last().check();
    assert.equal(await options.first().isChecked(), false);
    assert.equal(await options.last().isChecked(), true);
    assert.equal(await killer.locator('.payment [data-count]').textContent(), '1/1');
    assert(hunter.hand.includes(payment) && hunter.hand.includes(alternate));
    if (cancel === 'button') await killer.click('[data-cancel-payment]');
    else await killer.keyboard.press('Escape');
    assert.equal(await killer.locator('.payment').count(), 0);
    assert(await killer.locator(`[data-card="${vanish.uid}"]`).evaluate(el => el === document.activeElement));
    assert(hunter.hand.includes(vanish) && hunter.hand.includes(payment));
  }
  await killer.click(`[data-card="${vanish.uid}"]`);
  await killer.check('[data-cost-choice="paymentIds"][value="browser-alternate"]');
  await killer.check(`[data-cost-choice="paymentIds"][value="${payment.uid}"]`);
  assert(await killer.locator('[data-show-targets]').isEnabled());
  await killer.click('[data-show-targets]');
  assert.equal(await killer.locator('.payment [data-count]').textContent(), '1/1');
  await killer.click('[data-room="z2"]');
  await survivor.waitForSelector('.killer-token.last-seen', { state: 'attached' });
  assert.equal(await survivor.locator('.flight-echo').count(), 0);
  assert(!await survivor.evaluate(() => window.mapEffects.includes('vanish')));
  assert.equal(game.pendingHandDiscard, false);
  assert(hunter.hand.includes(alternate) && !hunter.hand.includes(payment));
  hunter.hand.splice(hunter.hand.indexOf(alternate), 1); // Remove the test-only payment option.
  await survivor.screenshot({ path: path.join(artifacts, 'survivor-stealth.png'), fullPage: true });
  assert.equal(await survivor.locator('.killer-token:not(.last-seen)').count(), 0);
  assert.equal(await survivor.locator('.killer-token.last-seen b').textContent(), '?');
  await survivor.locator('.map-room:has(.last-seen)').screenshot({path:path.join(artifacts,'board-last.png')});
  await survivor.setViewportSize({ width: 390, height: 844 });
  await survivor.screenshot({ path: path.join(artifacts, 'mobile-game.png'), fullPage: true });
  const dimensions = await survivor.evaluate(() => ({ scroll: document.documentElement.scrollWidth, width: innerWidth }));
  assert(dimensions.scroll <= dimensions.width, `Горизонтальная прокрутка: ${dimensions.scroll}/${dimensions.width}`);
  await survivor.setViewportSize({ width: 1440, height: 1050 });

  // Раскрытие, обычные действия и явное завершение хода.
  await selectHero(survivor, sofia);
  await survivor.click('[data-room="k1"]');
  await until(()=>sofia.acted&&sofia.position==='k1','Дождаться одиночного клика в Холле');
  await supply(survivor, game); await phase(killer, 'Ход убийцы');
  await survivor.waitForSelector('.killer-token:not(.last-seen)', { state: 'attached' });
  await killer.click('[data-room="z1"]'); await until(()=>hunter.position==='z1','Переход убийцы в z1'); await killer.click('[data-action="search"]'); await killer.click('[data-action="end-turn"]');
  await phase(survivor, 'Ход выживших');

  // Шумная карта поиска и скрытая информация.
  await selectHero(survivor, sofia);
  await survivor.click('[data-room="k2"]');
  await until(()=>sofia.acted&&sofia.position==='k2','Дождаться перехода в Галерею');
  await supply(survivor, game);
  await killer.click('[data-action="end-turn"]'); await phase(survivor, 'Ход выживших');
  await selectHero(survivor, sofia);
  await survivor.click('[data-action="search"]'); await survivor.waitForSelector('.actions .item-card');
  assert.equal(await survivor.locator('[data-drop]').count(), 0, 'Ключ не требует замены предмета');
  await survivor.screenshot({ path: path.join(artifacts, 'search-card.png'), fullPage: true });
  const beforeWarning=warnings29.length;
  await survivor.click('[data-action="drop-search"]');
  assert.match(warnings29[beforeWarning]||'',/^Ключ не занимает/);
  await supply(survivor, game);
  await killer.waitForSelector('.noise-marker');
  for (const page of [survivor, killer]) {
    assert(await page.locator('.log-round').count() >= 2);
    assert.equal(await page.locator('.log-round').first().getAttribute('data-round'), String(game.round));
    assert.equal(await page.locator('.log-round.current').count(), 1);
    assert.equal(await page.locator('.log-item').count(), game.log.filter(e => ['all', page === killer ? 'monster' : 'survivors'].includes(e.audience)).length);
  }
  await killer.locator('.map-room:has(.noise-marker)').first().screenshot({path:path.join(artifacts,'board-noise.png'),scale:'css'});
  await killer.locator('.map-room:has(.killer-token)').first().screenshot({path:path.join(artifacts,'board-killer.png'),scale:'css'});
  assert(await survivor.evaluate(() => window.cues.includes('search') && window.mapEffects.includes('search')));
  assert(await survivor.evaluate(() => window.mapEffects.includes('sense')));
  assert(await killer.evaluate(() => window.cues.includes('noise') && !window.cues.includes('search')));
  await killer.screenshot({ path: path.join(artifacts, 'killer-noise.png'), fullPage: true });
  assert.equal(await killer.locator('.token:not(.killer-token)').count(), 0, 'Убийца видит фишку жертвы');

  // Первое ранение: выбранный герой сам защищается без предмета.
  for (const hero of heroes(game)) hero.position = hero === sofia ? 'k2' : 'k1';
  game.killerBonusStrength = 8; sofia.fear = 2;
  await killer.click('[data-room="k2"]'); await until(()=>hunter.position==='k2','Переход убийцы в k2'); await killer.click('[data-action="search"]');
  await survivor.waitForSelector('[data-action="resolve-attack"]');
  assert(await survivor.locator('#clash24 .duo24').isVisible());
  assert.match(await survivor.locator('#identity-card').textContent(), /София Скотт/, 'При защите должен быть активен сам защитник');
  assert.equal(await survivor.locator('.floorprint clipPath').count(),15);
  assert(await survivor.isVisible('.standoff'));
  assert(await survivor.locator('.standoff').evaluate(el=>el.clientWidth>=el.parentElement.clientWidth*.9));
  assert.equal(await survivor.evaluate(()=>scoreChanges.at(-1)),3);
  assert.equal(await killer.evaluate(()=>scoreChanges.at(-1)),3);
  await survivor.locator('.standoff').screenshot({path:path.join(artifacts,'duel-preview.png')});
  assert.equal(await killer.locator('.guard-test').count(),0);
  const simulator=survivor.locator('.guard-test input');
  await simulator.press('Home');
  assert.equal(await survivor.innerText('.guard-test output'),'0');
  await simulator.press('End');
  assert.equal(await survivor.innerText('.guard-test output'),await simulator.getAttribute('max'));
  assert(game.pendingAttack);
  await survivor.waitForSelector('#duel36 footer button');
  assert.equal(await killer.locator('#duel36 footer button').count(),0);
  await survivor.hover('#duel36 footer button');
  assert.match(await survivor.innerText('#duel36 p'),/Нужно на кубиках|Не хватит даже максимального броска|Защита гарантирована/);
  assert.match(await survivor.locator('.defense-summary').innerText(), /сила атаки 10/);
  assert.match(await survivor.locator('[data-action="resolve-attack"] .defense-odds').innerText(), /Шанс 0%/);
  assert.equal(await killer.locator('.defense-summary').count(), 0);
  await survivor.screenshot({ path: path.join(artifacts, 'defense.png'), fullPage: true });
  await survivor.selectOption('#scene-speed','film',{force:true});
  await survivor.click('#arena-open');
  await survivor.waitForSelector('#arena17[open]');
  assert.match(await survivor.innerText('#math17'),/шанс защиты/);
  assert.match(await survivor.innerText('#math17 strong'),/0 из 9 исходов/);
  assert.equal(await survivor.locator('#arena17 .rate21 meter').count(),await survivor.locator('#arena17 .weapons17 button').count());
  await survivor.click('#roll17');
  await survivor.waitForSelector('#scene.duel:not([hidden])');
  assert.equal(await survivor.locator('.faceoff.impact .actor').count(),2);
  assert.equal(await survivor.locator('.physical-die').count(),game.lastCombat.dice.length);
  assert.deepEqual(await survivor.locator('.roll b').allTextContents(),game.lastCombat.dice.map(String));
  await survivor.click('#skip-scene');
  assert.equal(await survivor.isVisible('#scene'),false);
  await survivor.waitForSelector('#combat-result:not(.hidden)');
  for (const page of [survivor, killer]) {
    const panel = page.locator('#combat-result');
    await panel.waitFor();
    assert.deepEqual(await panel.locator('.die').allTextContents(), game.lastCombat.dice.map(String));
    assert.deepEqual(await panel.locator('.combat-score b').allTextContents(), [game.lastCombat.total, game.lastCombat.strength].map(String));
    await panel.screenshot({path:path.join(artifacts,page === killer ? 'mobile-combat.png' : 'desktop-combat.png'),scale:'css'});
  }
  assert.equal(sofia.hp, 1);
  await survivor.screenshot({ path: path.join(artifacts, 'first-wound.png'), fullPage: true });
  await until(() => game.phase === 'escape', 'Не началась фаза отступления');
  await survivor.click('[data-action="escape"]');
  await survivor.click('[data-room="k3"]');
  await phase(survivor, 'Ход выживших');
  await selectHero(survivor, sofia);
  await survivor.click('[data-room="k1"]');
  await until(()=>sofia.acted&&sofia.position==='k1','Возвращение Софии в Холл');
  // The Ghost has just received its level-four card. Pay for it through the hand UI.
  const frightened = heroes(game).filter(hero => hero !== sofia);
  for (const hero of frightened) hero.fear = 2;
  sofia.fear = 0;
  const soul = { ...require('../public/content').cards.soul, kind: 'soul', uid: 'browser-soul' };
  const costs = [sense, payment];
  hunter.hand = [soul, ...costs];
  game.killerLevel = 4;
  await supply(survivor, game);
  await killer.click('[data-kind="soul"]');
  assert.equal(await killer.locator('[data-action="end-turn"]').count(), 0);
  for (const card of costs) await killer.check(`[data-cost-choice="paymentIds"][value="${card.uid}"]`);
  await killer.click('[data-confirm-card]');
  await until(() => frightened.every(hero => hero.hp === 1), 'Поглощение души должно ранить обеих жертв');
  await phase(killer, 'Ход убийцы');
  await killer.click('[data-action="end-turn"]');
  await phase(survivor, 'Ход выживших');
  await supply(survivor, game);
  // Wait for the accepted discard on both clients before mutating this scenario.
  await until(() => game.phase === 'monster','Последняя раздача не завершилась');
  await phase(killer, 'Ход убийцы');
  assert.equal(hunter.position,'k2');
  assert.equal(await killer.locator('.map-room[data-room=k1]').getAttribute('aria-disabled'),'false',
    JSON.stringify({phase:game.phase,actions:game.killerActions,discard:game.pendingHandDiscard,paused:game.paused,hand:hunter.hand.map(c=>c.kind),status:await killer.innerText('#action-status')}));
  for (const hero of heroes(game)) hero.position = hero === sofia ? 'k1' : 'k3';
  game.killerBonusStrength = 8; sofia.fear = 2;
  await killer.click('[data-room="k1"]'); await until(()=>hunter.position==='k1','Переход убийцы в k1'); await killer.click('[data-action="search"]');
  await survivor.waitForSelector('[data-action="resolve-attack"]');
  await survivor.click('[data-action="resolve-attack"]');
  await survivor.waitForSelector('#ending:not(.hidden)');
  for (const page of [survivor, killer]) {
    await page.waitForSelector('#ending:not(.hidden)');
    await page.locator('#ending').screenshot({path:path.join(artifacts,page === killer ? 'mobile-ending.png' : 'desktop-ending.png'),scale:'css'});
    const samples=await page.evaluate(()=>JSON.parse(localStorage.getItem('estate-results-1')||'[]'));
    assert.equal(samples.length,page===survivor?1:0);
    await page.click('#report-open');
    await page.waitForSelector('#scores article');
    assert.equal(await page.locator('#scores article').count(),4);
    assert.equal(await page.locator('.moments [data-moment]').count(),2);
    await page.locator('.moments [data-moment]').first().click();
    assert.match(await page.innerText('#replay-caption'),/атак/);
    await page.selectOption('#film-rate','0.5');
    assert.ok(await page.locator('#round36 option').count()>1);
    await page.selectOption('#film-rate','4');
    await page.locator('#replay-step').press('End');
    assert.match(await page.innerText('#replay-caption'),/Смертельное ранение/);
    await page.click('#film-details summary');
    assert.match(await page.innerText('#film-stats'),/Здоровье 0/);
    assert.ok(await page.locator('#film-index option').count()>4);
    await page.click('#film-details summary');
    await page.waitForSelector('#route-film polyline',{state:'attached'});
    await page.selectOption('#side25','monster');
    assert.equal(await page.locator('#route-film circle[r="11"]').count(),1);
    assert.equal(await page.locator('#route-film polyline').count(),0);
    await page.click('#fight25');
    assert.ok(await page.locator('#duel25 i').count());
    await page.selectOption('#side25','survivors');
    await page.click('#prev25');await page.click('#next25');
    await page.selectOption('#side25','all');
    await page.click('#autopsy summary');
    assert.match(await page.innerText('#autopsy'),/Остаток поиска/);
    await page.click('#perspective16');
    await page.selectOption('#angle16','hunter');
    assert.equal(await page.locator('.cine-map .hero16').count(),0);
    await page.click('#duel16');
    assert.match(await page.innerText('.cinema16 output'),/Защита/);
    await page.selectOption('#angle16','team');
    assert.equal(await page.locator('.cine-map .hero16').count(),3);
    await page.click('.cinema16 header button');
    await page.keyboard.press('Escape');
    assert.match(await page.locator('#ending-title').textContent(), /Победа убийцы/);
    assert.match(await page.locator('#ending-reason').textContent(), /Холл/);
    assert.equal(await page.locator('[data-turn],.moving-piece').count(), 0);
    assert.equal(await page.locator('.map-room .token').count(), 4);
    assert.equal(await page.locator('[data-room="k1"] .token.dead').count(), 1);
    assert.equal(await page.locator('#ending').evaluate(e => getComputedStyle(e).position), 'static');
  }
  assert(heroes(game).filter(hero => hero !== sofia).every(hero => hero.hp === 1));
  await survivor.screenshot({ path: path.join(artifacts, 'game-over.png'), fullPage: true });
  const metrics = await survivor.evaluate(() => {
    const resources = performance.getEntriesByType('resource');
    return { requests: resources.length + 1, bytes: resources.reduce((sum, entry) => sum + (entry.encodedBodySize || 0), 0) };
  });
  console.log(`Загрузка клиента: ${metrics.requests} запросов, ${Math.round(metrics.bytes / 1024)} КиБ ресурсов.`);
  await survivor.click('#restart-btn'); await survivor.waitForSelector('#landing:not(.hidden)');
  await killer.click('#restart-btn'); await killer.waitForSelector('#landing:not(.hidden)');
  for(const [walls,axe] of [[2,true],[1,true],[2,false],[0,false]]){
   const p=await browser.newPage({viewport:{width:walls===1?390:1440,height:900}});
   await p.addInitScript(()=>localStorage.setItem('screen33','0'));
   watch(p);p.on('dialog',d=>d.accept());await p.goto('http://localhost:7101/');await p.waitForSelector('#connection.online');p.setDefaultTimeout(22000);
   await p.fill('#player-name','QA17');await p.click('#enter-btn');await p.click('#bots summary');await p.check('#cpu-lab');await p.click('#cpu-add');await p.waitForSelector('#cpu-status:text("обновлён")');await p.click('#ready-btn');await p.click('#start-btn');await p.waitForSelector('#apply-lab');
   const slots=p.locator('#atlas fieldset').filter({hasText:'Анна'}).locator('select[aria-label^="Карта"]');
   await slots.nth(0).selectOption('axe');await slots.nth(1).selectOption('ammo');await slots.nth(2).selectOption('revolver');
   await p.click('#atlas details summary');
   if(walls)await p.check('input[value="k1|k2"]');
   if(walls>1)await p.check('input[value="k1|k3"]');
   await p.click('#apply-lab');await p.waitForSelector('#atlas',{state:'hidden'});
   if(walls===2&&axe){
     await p.click('#focus17');await p.waitForSelector('#hand17 #inventory');await p.waitForTimeout(800);
     await p.screenshot({path:path.join(artifacts,'focus17.png')});assert.equal(await p.locator('.pair17').count(),2);
   }
   const take=p.locator(axe?'#inventory [data-item]':'[data-action="unbarricade"]').first();
   await p.waitForFunction(n=>document.querySelector('#barricade-lines').childElementCount===n,walls);
   if(!walls){assert(await take.isDisabled());assert(await p.locator('#inventory [data-item]').first().isDisabled())}
   else{
     await take.click();
     if(walls>1){await p.waitForSelector('.map-room[data-room="k3"].reachable');assert.equal(await p.locator('#barricade-lines>*').count(),2);await p.click('[data-room="k3"]')}
     await p.waitForFunction(n=>document.querySelector('#barricade-lines').childElementCount===n,walls-1);
     if(walls===2&&axe){await p.click('[data-action="unbarricade"]');await p.waitForFunction(()=>!document.querySelector('#barricade-lines').childElementCount)}
   }
   console.log('passed walls',walls,'axe',axe);await p.click('#leave-btn');await p.waitForSelector('#landing:not(.hidden)');await p.close();
  }
  assert.equal(errors.length, 0, errors.join('\n'));
  console.log(`Браузерная проверка пройдена. Комната ${code}; три героя, переключение, инвентарь, экипировка, оплата, 15 комнат, скрытность, шум, защита, отступление, финал и мобильная ширина; ошибок: 0.`);
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
});
