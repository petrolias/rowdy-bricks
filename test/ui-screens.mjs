// Everything before a match: Home, the four cards, Settings, Info, How to play, the tutorial. node test/ui-screens.mjs
import { chromium, open, toCards, page_url, choose, setKind, pickWay, midWay } from './ui-lib.mjs';
let pass = 0, fail = 0;
const ok = (v, what) => { if (v) pass++; else { fail++; console.log('FAIL', what); } };
const b = await chromium.launch();
const shown = (page, sel) => page.locator(sel).isVisible();
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('rowdy.v1') || 'null'));
const state = page => page.evaluate(() => window.__rowdy.state());
// nothing sticks out sideways, every button is big enough for a child, and a card has its X on its top right corner,
// half outside and all of it on the screen
const fits = page => page.evaluate(async () => {
  await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))); // the X is put in place as the card is drawn
  const root = document.querySelector('#sheet:not([hidden]) .card') || document.querySelector('#setup');
  const small = [...root.querySelectorAll('button, .easy')].filter(e => e.offsetWidth && (e.offsetWidth < 44 || e.offsetHeight < 48) && !e.classList.contains('performer'));
  const x = document.querySelector('#sheet:not([hidden]) > .close-x'), c = root.getBoundingClientRect(), r = x && x.getBoundingClientRect();
  const cross = !root.matches('.card') || !!r && Math.abs(r.top + r.height / 2 - c.top) < 8 && Math.abs(r.right - r.width / 2 - c.right) < 24 &&
    r.top >= 0 && r.right <= innerWidth && r.height >= 48 && x.getAttribute('aria-label') !== '';
  return { cross, wide: root.scrollWidth <= root.clientWidth + 1, small: small.map(e => e.textContent.trim() || e.className) };
});
// the themes of the open group go from A to Z by the names on the screen; Surprise stays first
const inOrder = page => page.evaluate(() => {
  const all = [...document.querySelectorAll('.places [data-place]')], names = all.slice(1).map(p => p.querySelector('b').textContent);
  return all[0].getAttribute('data-place') === 'tour' && names.length > 1 && names.join() === [...names].sort((a, b) => a.localeCompare(b, document.documentElement.lang)).join();
});
const looksRight = async (page, tag) => { const f = await fits(page); ok(f.wide, tag + ' is not wider than the screen'); ok(f.cross, tag + ' has an X in the top right'); ok(!f.small.length, tag + ' small targets ' + f.small); };

for (const [w, h, touch] of [[390, 780, true], [844, 390, true], [1280, 720, false]]) {
  const { ctx, page, errs } = await open(b, w, h, { touch });
  const tag = `${w}x${h}`;
  ok(await page.evaluate(() => [...document.querySelectorAll('#setup button')].filter(e => e.offsetWidth).map(e => e.id).join()) === (w < 600 ? 'wayParty,waySolo,wayCpu,,' : 'waySolo,wayCpu,wayParty') + ',openAlbum,openHow,openScores,openSettings,openInfo', tag + ' Home: the ways (no Link Play from a file), the album card and four buttons');
  await looksRight(page, tag + ' home');
  ok(await page.evaluate(() => {
    const scores = document.getElementById('openScores'), info = document.getElementById('openInfo');
    return scores.textContent.trim() === '' && scores.getAttribute('aria-label') === 'Best scores' && !!scores.querySelector('svg') &&
      info.getAttribute('aria-label') === 'Info' && !!info.querySelector('svg');
  }), tag + ' trophy and Info are pictures with a name');
  await pickWay(page, '#wayCpu');
  ok(await shown(page, '#cards') && await page.locator('[data-players]').count() === 0, tag + ' no count to choose against the computer');
  ok(await page.locator('[data-cpu]').count() === 0 && await page.locator('input[name=easy]').count() === 1, tag + ' no difficulty with who plays, Easy only for you');
  await looksRight(page, tag + ' who');
  await page.click('#back'); await pickWay(page, '#wayParty');
  await page.click('[data-players="4"]');
  ok(await page.locator('.who-card').count() === 4 && await page.locator('[data-cpu]').count() === 0, tag + ' four neighbours');
  await looksRight(page, tag + ' who, four');
  await page.click('[data-players="2"]');
  await page.click('#next');
  ok(await page.locator('[data-tab]').count() === 4 && await shown(page, '[data-place=tour]'), tag + ' four groups and Surprise');
  for (const g of ['cute', 'fun', 'adventure', 'countries']) { await page.click(`[data-tab=${g}]`); ok(await page.locator('[data-place]').count() > 1, tag + ' places in ' + g); ok(await inOrder(page), tag + ' A to Z in ' + g); await looksRight(page, tag + ' where ' + g); ok(await page.locator('.abc span').count() > 1, tag + ' letters in ' + g); }
  await page.click('[data-tab=countries]');
  await page.locator('.abc span', { hasText: /^N$/ }).click();
  ok(await page.evaluate(() => { const card = [...document.querySelectorAll('.places [data-place]:not([data-place=tour])')].find(c => c.textContent.startsWith('N')), r = card.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight / 2 && document.querySelector('.abc').getBoundingClientRect().right > innerWidth - 20; }), tag + ' a letter on the right jumps to its first country');
  const at = () => page.locator('.abc span.on').textContent();
  ok(await at() === 'N', tag + ' the letter jumped to is marked');
  await page.evaluate(() => { document.querySelector('.places').scrollTop = 0; });
  await page.waitForFunction(() => document.querySelector('.abc span.on')?.textContent === 'A', null, { timeout: 5000 }).catch(() => {});
  ok(await at() === 'A', tag + ' scrolling moves the mark');
  const tabsAt = () => page.locator('[data-tab=countries]').evaluate(e => e.getBoundingClientRect().top);
  const before = await tabsAt();
  await page.evaluate(() => { document.querySelector('.places').scrollTop = 1e4; });
  ok(await tabsAt() === before && await page.evaluate(() => document.getElementById('setup').scrollTop === 0), tag + ' the top stays put while the places scroll');
  await page.evaluate(() => { document.querySelector('.places').scrollTop = 0; });
  ok(await page.evaluate(() => [...document.querySelectorAll('.places .pick .pic')].every(p => p.offsetHeight > p.offsetWidth / 2)), tag + ' no picture is squeezed');
  const box = await page.locator('.abc').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 4); await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 4, { steps: 4 });
  ok(await at() === 'V' && await page.locator('.abc b').isVisible() && await page.locator('.abc b').textContent() === 'V', tag + ' a slide shows the letter big');
  await page.mouse.up();
  ok(await page.locator('.abc b').isHidden() && await at() === 'V', tag + ' the big letter goes, the mark stays');
  await page.click('[data-tab=cute]'); await page.click('[data-place=candy]'); await page.click('#next');
  ok(await page.locator('[data-game]').count() === 5, tag + ' five cards with two');
  await looksRight(page, tag + ' game');
  await choose(page, 'game', 'coop', 'click');
  await looksRight(page, tag + ' blocks');
  await page.click('#back'); await page.click('#back');
  await page.click('[data-players="3"]'); await page.click('#next'); await page.click('[data-place=tour]'); await page.click('#next');
  ok(await page.locator('[data-game]').count() === 5 && await page.locator('[data-way]').count() === 2 && await page.locator('[data-team]').count() === 2, tag + ' both ways and both kinds with three');
  ok(await page.locator('[data-blocks]').count() === 3 && await page.locator('[data-blocks=rowdy]').getAttribute('aria-pressed') === 'true', tag + ' two kinds of blocks and a new set, Rowdy marked');
  ok(await page.locator('.blocksask').textContent() === 'Which blocks?', tag + ' the blocks have a title');
  await choose(page, 'game', 'coop', 'click'); await choose(page, 'blocks', 'rowdy', 'click'); await page.click('#start');
  const s = await state(page);
  ok(['countdown', 'ready'].includes(s.screen) && s.match.mode === 'coop' && s.match.blocks === 'rowdy' && s.match.players.length === 3 && s.match.shared.cols === 21 && s.settings.theme === 'tour', tag + ' the cards start Together for three ' + JSON.stringify([s.screen, s.match.mode, s.match.blocks, s.match.players.length, s.match.shared?.cols, s.settings.theme]));
  ok(!errs.length, tag + ' errors ' + errs);
  await ctx.close();
}

{ // another language, another order
  const { ctx, page, errs } = await open(b, 390, 780, { touch: true });
  await page.evaluate(() => localStorage.setItem('rowdy.v1', JSON.stringify({ lang: 'el' })));
  await page.reload(); await page.waitForTimeout(150);
  await pickWay(page, '#wayCpu'); await page.click('#next');
  for (const g of ['cute', 'fun', 'adventure', 'countries']) { await page.click(`[data-tab=${g}]`); ok(await inOrder(page), 'Greek order in ' + g); }
  ok(!errs.length, 'errors ' + errs);
  await ctx.close();
}

{ // one person with no computer plays the two games alone; Together for four
  const { ctx, page, errs } = await open(b, 390, 780, { touch: true });
  await pickWay(page, '#waySolo'); await page.click('#next'); await page.click('[data-place=tour]'); await page.click('#next');
  ok(await page.locator('[data-game]').count() === 1 && await page.locator('[data-way]').count() === 2 && !await page.locator('[data-team]').count() &&
    await page.locator('#start').count() === 1 && await page.locator('#dots i').count() === 3, 'Solo gets one card, with its two ways and no team switch');
  await page.click('#back');
  ok(await page.locator('[data-place=tour]').count() === 1, 'Back from the last card goes to the places');
  await page.click('#dots button:nth-child(1)');
  ok(await page.locator('.one-faces').count() === 1, 'The first dot opens the first card');
  await page.click('#dots button:nth-child(3)');
  ok(await page.locator('#start').count() === 1 && await page.locator('#dots button:nth-child(3)[aria-current=true]').count() === 1, 'The last dot opens the last card');
  await page.click('#dots button:nth-child(2)');
  await page.click('#next'); await page.click('#start');
  let s = await state(page);
  ok(s.screen === 'countdown' && s.match.mode === 'solo' && s.match.players.length === 1, 'Alone starts');
  await page.reload(); await page.waitForTimeout(150);
  await pickWay(page, '#wayParty'); await page.click('[data-players="4"]');
  const off = () => page.evaluate(() => { const r = [...document.querySelectorAll('#step [data-players]')].map(e => e.getBoundingClientRect()), w = document.documentElement.clientWidth; return Math.abs(r[0].left - (w - r[r.length - 1].right)); });
  ok(await off() < 3, 'Party Play: the row of 2, 3 and 4 is in the middle ' + await off()); await page.click('#next'); await page.click('[data-place=tour]'); await page.click('#next');
  ok(await page.locator('[data-team="1"]').count() === 1, 'Together with four');
  await choose(page, 'game', 'coop', 'click'); await page.click('#start');
  s = await state(page);
  ok(['countdown', 'ready'].includes(s.screen) && s.match.mode === 'coop' && s.match.players.length === 4 && s.match.shared.cols === 28, 'Together for four starts');
  ok(!errs.length, 'errors ' + errs);
  await ctx.close();
}

{ // Together against the computer: you and the computer in one window
  const { ctx, page, errs } = await open(b, 390, 780, { touch: true });
  await setKind(page, 'touch', 'click');
  await pickWay(page, '#wayParty'); await page.click('[data-players="4"]'); await page.click('#back'); // four were here before
  await pickWay(page, '#wayCpu'); await page.click('#next'); await page.click('[data-place=tour]'); await page.click('#next');
  ok(await page.locator('[data-game]').count() === 5 && await page.locator('[data-team="1"]').count() === 1, 'Together against the computer');
  await choose(page, 'game', 'coop', 'click'); await page.click('#back'); await page.click('#back');
  await page.click('#next'); await page.click('[data-place=tour]'); await page.click('#next');
  const faces = page.locator('.games-carousel .pick:has(> [aria-pressed=true]) [data-cpu]');
  ok(await faces.count() === 4, 'four faces on the card of the game');
  await faces.nth(2).click();
  ok(await page.locator('[data-game=coop]').getAttribute('aria-pressed') === 'true', 'a new level keeps Together');
  await choose(page, 'game', 'coop', 'click'); await page.click('#start');
  let s = await state(page);
  ok(s.screen === 'countdown' && s.settings.solo && s.match.mode === 'coop' && s.match.players.length === 2 && s.match.shared.cols === 14, 'you and the computer share one window ' + JSON.stringify([s.screen, s.match.players.length, s.match.shared?.cols]));
  await page.evaluate(() => { const r = window.__rowdy; r.manual(true); });
  await page.evaluate(() => window.__rowdy.tick(1500));
  s = await state(page);
  ok(s.screen === 'play' && s.match.players[1].stats.pieces > 0 && await page.locator('.mod.cpu button:visible').count() === 0, 'the computer plays its own pieces');
  ok(await page.locator('.mod.p1.arr-together').count() === 1, 'the computer has its place beside the shared window');
  // the end: one person played, so the score goes in the list of one
  await page.evaluate(() => { const r = window.__rowdy, m = r.state().match; m.score = 500; m.players.forEach(pl => { pl.motion.doomed = true; }); r.load(m); for (let i = 0; i < 20000 && r.state().screen === 'play'; i++) r.tick(1); });
  const lists = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('rowdy.board') || '{}')));
  ok(lists.join() === 'coop1', 'the score is kept for one person ' + lists);
  ok(!errs.length, 'errors ' + errs);
  await ctx.close();
}

{ // keyboard: Enter all the way, Escape back, choices remembered
  const { ctx, page, errs } = await open(b, 1280, 720, { url: page_url + '?demoAllOpen=true' }); // any character may be chosen here
  await midWay(page, '#wayCpu'); await page.locator('#wayCpu').focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press('Enter');
  const s = await state(page);
  ok(s.screen === 'countdown' && s.settings.solo && s.settings.cpu === 'easy' && s.match.mode === 'clock' && s.match.blocks === 'rowdy' && s.settings.theme === 'city', 'Enter, Enter, Enter plays the first choices ' + JSON.stringify([s.screen, s.match?.mode]));
  await page.reload(); await page.waitForTimeout(150);
  await pickWay(page, '#wayCpu'); await page.keyboard.press('Escape');
  ok(await shown(page, '#home'), 'Escape goes back');
  await pickWay(page, '#wayCpu');
  await page.click('.who-card[data-seat="0"]'); await page.waitForTimeout(500);
  ok(await page.locator('.face-pick').first().getAttribute('data-id') === 'zizela', 'the brick shapes come first');
  await page.click('.face-pick[data-id=zumzo]'); await page.click('.face-pick[data-id=zumzo]');
  ok((await saved(page)).cast[0] === 'zumzo' && await page.locator('.p0 .who-name b').textContent() === 'Zumzo', 'a character is chosen');
  await page.click('input[name=easy][value="0"]', { force: true });
  ok((await saved(page)).easy[0] === true, 'Easy is kept');
  ok(!errs.length, 'errors ' + errs);
  await ctx.close();
}

{ // old saved settings, Settings, Info
  const { ctx, page, errs } = await open(b, 390, 780, { touch: true });
  await page.evaluate(() => localStorage.setItem('rowdy.v1', JSON.stringify({ v: 2, players: 3, mode: 'pranks', blocks: 'rowdy', rounds: 3, lives: 1, goodies: false, skills: false, nexts: 0, theme: 'xmas', easy: 'x' })));
  await page.reload(); await page.waitForTimeout(150);
  await toCards(page, { place: 'xmas' });
  ok(await page.locator('[data-game=clock]').getAttribute('aria-pressed') === 'true', 'an old game becomes the first one, Beat the clock');
  await page.click('#back'); await page.click('#back'); await page.click('#back');
  await page.click('#openSettings'); await looksRight(page, 'settings');
  ok((await page.locator('#sheetCard .tile').evaluateAll(all => all.map(e => e.dataset.act))).join() === 'sound,music,sets,codes,controls,languages', 'the six choices of the menu');
  await page.click('#sheetCard [data-act=codes]'); await looksRight(page, 'codes');
  await page.click('.close-x'); // back to Settings
  for (const act of ['music', 'sound']) await page.click(`#sheetCard [data-act=${act}]`);
  await page.click('#sheetCard [data-act=controls]'); await looksRight(page, 'controls');
  for (const sel of ['[data-kind=touch]', '[data-arr=grid]']) await page.click(`#sheetCard ${sel}`);
  let v = await saved(page);
  ok(!v.music && v.muted && v.arr === 'grid' && v.rounds === 1, 'settings are kept ' + JSON.stringify(v));
  ok(v.skills && v.nexts === 2, 'a stored choice that is gone is not used ' + JSON.stringify([v.skills, v.nexts]));
  await page.click('#sheetCard [data-act=pads]'); await page.click('#sheet [data-act=close]');
  ok(await shown(page, '#sheetCard [data-act=pads]'), 'the buttons sheet leads back to Controls');
  await page.click('#sheet [data-act=close]');
  await page.click('#sheetCard [data-act=languages]'); ok(await page.locator('.tongues button').first().textContent() === 'English', 'English first');
  await page.click('[data-lang=el]'); ok(await shown(page, '#sheet [data-act=close]'), 'language leads back');
  await page.click('#sheetCard [data-act=languages]'); await page.click('[data-lang=en]');
  await page.click('#sheet [data-act=close]');
  await page.click('#openInfo'); await looksRight(page, 'info');
  ok(/Made by petroliaschristopher@gmail\.com/.test(await page.locator('.card.info').textContent()) && /Version \d/.test(await page.locator('#about').textContent()), 'maker and version');
  await page.locator('.performer').first().click();
  ok(await page.locator('.performer .face.perform').count() === 1, 'a neighbour performs');
  await page.keyboard.press('Escape');
  ok(!(await shown(page, '#sheet')), 'Escape closes');
  ok(!errs.length, 'errors ' + errs);
  await ctx.close();
}

for (const [w, h, touch] of [[390, 780, true], [844, 390, true], [1280, 720, false]]) { // how to play, the tutorial
  const { ctx, page, errs } = await open(b, w, h, { touch });
  const tag = `${w}x${h}`;
  await page.click('#openHow');
  const cards = await page.locator('.how-tiles .pick').count();
  ok(cards === 14, tag + ' a picture for every game and skill ' + cards);
  await page.waitForTimeout(300); await looksRight(page, tag + ' how, all');
  ok(await page.evaluate(() => { const c = document.getElementById('sheetCard'); return c.scrollHeight <= c.clientHeight + 1; }), tag + ' all pictures without scrolling'); await page.screenshot({ path: `/tmp/h/how-all-${w}.png` });
  await page.click('[data-how=bomb]');
  ok(await page.locator('#sheetTitle').textContent() === 'Bomb', tag + ' a picture opens its card');
  await page.click('#howBack');
  ok(await page.evaluate(() => document.activeElement.dataset.how) === 'bomb', tag + ' Back leads to the same picture');
  await page.locator('.how-tiles .pick').first().click();
  for (let i = 1; i < cards; i++) { await page.click('.how-turn .right'); await looksRight(page, tag + ' how ' + i); }
  ok(await page.locator('.how-turn .right').isDisabled(), tag + ' the last card');
  await page.keyboard.press('ArrowLeft');
  ok(await page.locator('#sheetTitle').textContent() === 'Boomerang', tag + ' arrows turn the cards');
  await page.click('#howBack'); await page.click('#openTutorial'); await page.waitForTimeout(400); await looksRight(page, tag + ' tutorial');
  const says = () => page.locator('.tut-bubble b').textContent();
  const next = async (text, act) => { await act(); await page.waitForFunction(t => document.querySelector('.tut-bubble b').textContent === t, text, { timeout: 8000 }).catch(() => {}); ok(await says() === text, tag + ' lesson: ' + text + ' / ' + await says()); await page.waitForTimeout(500); };
  const key = k => page.keyboard.press(k);
  await next('Now turn the piece.', () => key('ArrowLeft'));
  await next('Slam it down!', () => key('ArrowUp'));
  await next('Fill the gap to clear the row.', () => key('ArrowDown'));
  await next('Tap the bomb!', async () => { await key('ArrowLeft'); await page.waitForTimeout(100); await key('ArrowLeft'); await page.waitForTimeout(100); await key('ArrowDown'); });
  await next('Well done! Now you can play.', () => page.click('.tut-keys .bomb', { force: true }));
  await page.click('#sheet [data-act=close]');
  ok(await shown(page, '.how-all'), tag + ' the tutorial leads back');
  await page.keyboard.press('Escape');
  await toCards(page, {}); await choose(page, 'game', 'clock', 'click');
  ok(!(await shown(page, '#sheet')), tag + ' choosing a game opens no card');
  ok(await page.locator('[data-game=clock]').locator('xpath=ancestor-or-self::*[contains(@class,"pick")][1]').locator('.card-skills svg').count() > 0, tag + ' the card shows its skills');
  ok(!errs.length, tag + ' errors ' + errs);
  await ctx.close();
}
for (const junk of ['{', 'null', '7', '"x"', '[]', '{"players":99,"mode":"x","rounds":-1,"easy":"yes","kind":5,"cast":["a"],"seen":7}', null]) { // rubbish in storage, or none at all
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 } });
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(j => {
    window.__ROWDY_TEST__ = true;
    if (j === null) Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } });
    else window.localStorage.setItem('rowdy.v1', j);
  }, junk);
  await page.goto(page_url);
  await toCards(page, { blocks: 'bricks' });
  const s = await state(page);
  ok(s.screen === 'countdown' && s.settings.solo && s.match.mode === 'battle' && !errs.length, `storage ${junk}: ${s.screen} ${errs}`);
  await ctx.close();
}
{ // impatient fingers
  const { ctx, page, errs } = await open(b, 1280, 720);
  await midWay(page, '#wayCpu'); await page.locator('#wayCpu').dblclick();
  ok((await state(page)).screen === 'setup' && await shown(page, '#cards'), 'a double click on Play starts nothing');
  await page.click('#back'); await midWay(page, '#wayCpu'); await page.locator('#wayCpu').focus();
  await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.up('Enter');
  ok(await page.locator('#ask').textContent() === 'Who plays?', 'a held Enter goes one card');
  ok(!errs.length, 'errors ' + errs);
  await ctx.close();
}
console.log(`ui-screens: ${pass} passed, ${fail} failed`);
await b.close(); process.exit(fail ? 1 : 0);
