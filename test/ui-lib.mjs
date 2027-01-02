import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const load = () => { try { return require('playwright'); } catch { return require('/opt/npm-tools/node_modules/playwright'); } };
export const { chromium } = load();
export const root = fileURLToPath(new URL('..', import.meta.url));
export const page_url = 'file://' + root + 'build/index.html';
// a won sticker's card lies over the result of a match, at a moment that depends on the machine: press it away, as a
// player does, whenever it is in the way of a click. test/ui-album.mjs keeps the cards, to look at them
export async function pastCards(page) {
  await page.addLocatorHandler(page.locator('.album-card button'), card => card.click(), { noWaitAfter: true });
}
export async function open(browser, w, h, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: !!opts.touch, deviceScaleFactor: opts.dpr || 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  await page.addInitScript(() => { window.__ROWDY_TEST__ = true; });
  if (!opts.keepCards) await pastCards(page);
  await page.goto(opts.url || page_url);
  await page.waitForTimeout(150);
  return { ctx, page, errs };
}
// brings a card of Home to the middle of its carousel, as a player does with the arrow; elsewhere nothing to do
export async function midWay(page, sel, how = 'click') {
  const card = page.locator(sel);
  for (let i = 0; i < 6 && await card.evaluate(e => e.classList.contains('turns') && !e.hasAttribute('data-middle')); i++) {
    await page.locator('#home .carousel .arrow.next')[how]();
    await page.waitForTimeout(300);
  }
}
export async function pickWay(page, sel, how = 'click') {
  await midWay(page, sel, how);
  await page.locator(sel)[how]();
}
// marks a game or a kind of blocks and taps it, as a player does: with a carousel the arrow brings it to the middle first
// brings a card of the carousel to the middle, as a player does
async function toMiddle(page, what, card, how) {
  const next = page.locator(`.${what === 'game' ? 'games' : what}-carousel .arrow.next`);
  for (let i = 0; i < 12 && await next.count() && await card.getAttribute('aria-pressed') !== 'true'; i++) await next.first()[how]();
}
export async function choose(page, what, id, how = 'click') {
  // some games share a card: it is brought to the middle, and its switches are set
  if (what === 'game') {
    const g = await page.evaluate(id => {
      const all = RowdyEngine.GAMES, way = all.find(x => x.team === id)?.id || id, base = all.find(x => x.id === way).variantOf || way;
      const family = all.filter(x => x.id === base || x.variantOf === base).flatMap(x => [x.id, x.team]).filter(Boolean);
      return { way, together: way === id ? '0' : '1', family };
    }, id);
    if (g.family.length > 1) {
      const at = g.family.map(x => `#step [data-game="${x}"], #sheetCard [data-game="${x}"]`).join(', ');
      await page.locator(at).first().waitFor({ state: 'attached' });
      await toMiddle(page, what, page.locator(at).first(), how);
      for (const sel of [`[data-way="${g.way}"]`, `[data-team="${g.together}"]`]) {
        const b = page.locator(`#step ${sel}, #sheetCard ${sel}`).first();
        if (await b.count() && await b.getAttribute('aria-pressed') !== 'true') await b[how]();
      }
    }
  }
  const card = page.locator(`#step [data-${what}="${id}"], #sheetCard [data-${what}="${id}"]`).first();
  await card.waitFor({ state: 'attached' });
  await toMiddle(page, what, card, how);
  // the chosen kind of blocks is left alone: a second tap opens what is inside it
  if (what !== 'blocks' || await card.getAttribute('aria-pressed') !== 'true') await card[how]();
}
// walks the cards from Home as far as the choices given: { players, place, game, blocks }. With blocks, Start is pressed
// and the match opens
export async function toCards(page, c = {}) {
  // the card of Home: by the players asked for, else the one of the last choices
  const now = await page.evaluate(() => {
    if (window.__rowdy) return window.__rowdy.state().settings;
    let kept = {};
    try { kept = JSON.parse(localStorage.getItem('rowdy.v1')) || {}; } catch { /* broken storage: the first choices */ }
    return Object.assign({ solo: true, cpu: 'easy' }, kept);
  });
  const one = c.players ? c.players === 1 : now.solo;
  await pickWay(page, one ? (now.cpu === 'none' ? '#waySolo' : '#wayCpu') : '#wayParty');
  if (c.players > 1) await page.locator(`[data-players="${c.players}"]`).click();
  await page.locator('#next').click();
  const place = c.place || 'city';
  if (!await page.locator(`.pick[data-place="${place}"]`).count()) {
    const group = await page.evaluate(id => RowdyScenes.LIST.find(s => s.id === id).group, place);
    await page.locator(`[data-tab="${group}"]`).click();
  }
  await page.locator(`.pick[data-place="${place}"]`).click();
  await page.locator('#next').click();
  if (!c.game && !c.blocks) return;
  // Solo has one game, already marked: there Speedy has no switch
  const alone = await page.locator('#step [data-game="solo"]').count() && !await page.locator('#step [data-team]').count();
  if (c.game || !alone) await choose(page, 'game', c.game || 'battle');
  if (!c.blocks) return;
  await choose(page, 'blocks', c.blocks); // chosen on the same card as the game
  await page.locator('#start').click();
}
// the shortest way from Home to a match with the saved choices
export async function startSaved(page) {
  const way = await page.evaluate(() => { const s = window.__rowdy.state().settings; return !s.solo ? '#wayParty' : s.cpu === 'none' ? '#waySolo' : '#wayCpu'; });
  await pickWay(page, way);
  await page.locator('#next').click();
  await page.locator('#next').click();
  await page.locator('#start').click();
}
// opens Settings and its Controls page, does what is asked there, and closes both. how: 'click', 'tap' or 'evaluate'
export async function inControls(page, fn, how = 'click') {
  const press = sel => how === 'evaluate' ? page.locator(sel).evaluate(e => e.click()) : page.locator(sel)[how]();
  await press('#openSettings');
  await press('#sheetCard [data-act=controls]');
  await fn(press);
  await press('#sheet [data-act=close]'); // back to Settings
  await press('#sheet [data-act=close]');
}
export const setKind = (page, kind, how) => inControls(page, press => press(`#sheetCard [data-kind=${kind}]`), how);
// instead of sleeping until the CSS animations are over: end them now. Endless ones go on.
export const finishAnimations = (page) => page.evaluate(() => new Promise(done => requestAnimationFrame(() => {
  for (const a of document.getAnimations()) { try { a.finish(); } catch { /* endless */ } }
  requestAnimationFrame(done);
})));
