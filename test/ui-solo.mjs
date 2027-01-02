// One person against the computer, the Home button, the preview choice and the version line.
import { chromium, open, toCards, setKind, midWay } from './ui-lib.mjs';
import { readFileSync } from 'node:fs';
const shots = process.argv[2], about = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
let bad = 0, good = 0;
const ok = (v, what) => { if (v) good++; else { bad++; console.log('FAIL', what); } };
const b = await chromium.launch();
const st = page => page.evaluate(() => window.__rowdy.state());
for (const [w, h, touch] of [[1280, 800, false], [390, 700, true], [844, 390, true], [1024, 768, true], [320, 568, true]]) {
  const { ctx, page, errs } = await open(b, w, h, { touch });
  const hit = sel => touch ? page.locator(sel).tap() : page.locator(sel).click();
  const tag = `${w}x${h}`;
  await hit('#openInfo');
  ok((await page.locator('#about').textContent()) === `Version ${about.version}` && (await page.locator('.card.info').textContent()).includes(`Made by ${about.author}`), tag + ' version');
  await page.keyboard.press('Escape');
  await setKind(page, touch ? 'touch' : 'keys', 'evaluate');
  await midWay(page, '#wayCpu'); await hit('#wayCpu');
  ok(await page.locator('.cpu-tag').count() === 1, tag + ' computer seat');
  ok(await page.locator('input[name=easy]').count() === 1, tag + ' easy only for you');
  await hit('#next'); await hit('#next');
  const faces = page.locator('.games-carousel .pick:has(> [aria-pressed=true]) [data-cpu]');
  ok(await faces.count() === 4, tag + ' levels for the computer on the card of the game');
  await faces.nth(2).evaluate(e => e.click());
  ok((await st(page)).settings.cpu === 'hard' && await page.evaluate(() => JSON.stringify(localStorage).includes('hard')), tag + ' level kept');
  if (shots) await page.screenshot({ path: `${shots}/setup-${tag}.png`, fullPage: false });
  for (let i = 0; i < 3; i++) { await hit('#back'); await page.waitForTimeout(600); } // a second tap at once would count as a double click
  const cards = async () => { await toCards(page, { blocks: 'bricks' }); };
  await page.evaluate(() => window.__rowdy.manual(true));
  await cards();
  await page.evaluate(() => window.__rowdy.tick(2));
  if (await page.locator('#tooSmall').isVisible()) { console.log(tag, 'asks to turn the phone'); await ctx.close(); continue; }
  if (touch) await page.locator('.mod.p0 .turn').tap(); else await page.keyboard.press('Slash'), await page.keyboard.press('KeyW');
  await page.evaluate(() => window.__rowdy.tick(5));
  ok((await st(page)).screen === 'countdown', tag + ' one tap starts it: ' + (await st(page)).screen);
  await page.evaluate(() => window.__rowdy.tick(1500));
  let s = await st(page);
  ok(s.screen === 'play' && s.match.players[1].stats.pieces >= 6, tag + ' the computer plays ' + s.match.players[1].stats.pieces);
  ok(await page.locator('.mod.cpu button:visible').count() === 0, tag + ' no buttons on the computer side');
  ok(await page.locator('.mod.flip').count() === 0, tag + ' both boards upright');
  ok(await page.locator('.lvbar').count() === 0, tag + ' no level bar against the computer');
  // junk of every kind on show
  await page.evaluate(() => { const r = window.__rowdy, m = r.state().match; m.players[0].board = m.players[0].board.map(() => 0); m.players[0].links = m.players[0].board.slice(); m.players[0].goods = m.players[0].board.slice(); m.players[0].queue = [{ rows: 3, from: 1, ready: 0 }]; m.players[0].stats.created += 3; r.load(m); while (true) { const q = r.state().match, pl = q.players[0]; if (pl.piece && q.tick - pl.motion.spawnTick > 8 && pl.piece.y < 8) break; r.tick(1); } });
  if (touch) await page.locator('.mod.p0 .slam').tap(); else await page.keyboard.press('Space');
  await page.evaluate(() => window.__rowdy.tick(12));
  await page.waitForTimeout(320); await page.evaluate(() => window.__rowdy.tick(1));
  { const pl = (await st(page)).match.players[0], n = pl.board.filter(v => v >= 21 && v < 25).length; ok(n >= 21, tag + ' at least three rows of 8 land, each may lose one cell that would fill a line ' + JSON.stringify([n, pl.queue, pl.state, pl.stats])); }
  if (shots) await page.screenshot({ path: `${shots}/play-${tag}.png` });
  const bar = await page.locator('#bar .back').boundingBox();
  ok(bar && bar.x >= 0 && bar.y >= 0 && bar.x + bar.width <= w && bar.y + bar.height <= h, tag + ' home fits');
  await hit('#bar .back');
  ok((await st(page)).screen === 'play' && await page.locator('#panel [data-act=yes]').isVisible(), tag + ' home asks first');
  await hit('#panel [data-act=no]');
  ok((await st(page)).screen === 'countdown' && !(await st(page)).paused, tag + ' keep playing');
  await hit('#bar .back'); await hit('#panel [data-act=yes]');
  ok((await st(page)).screen === 'setup', tag + ' home');
  // the next two pieces are always shown
  await cards(); await page.evaluate(() => window.__rowdy.tick(400));
  const ink = () => page.evaluate(() => { const c = document.querySelector('.mod.p0 canvas.next'); if (!c || !c.width) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
  ok(await ink() > 0 && (await st(page)).settings.nexts === 2, tag + ' preview on');
  ok(!errs.length, tag + ' errors ' + errs.join(' / '));
  await ctx.close();
}
// alone, no computer: the one board stands in the middle of a wide upright phone (issue 63)
{
  const { ctx, page } = await open(b, 450, 880, { touch: true });
  const tap = sel => page.locator(sel).tap(), hit = sel => page.locator(sel).evaluate(e => e.click());
  await tap('#openInfo');
  await page.keyboard.press('Escape'); // a finger has touched the page
  await setKind(page, 'touch', 'evaluate');
  for (const sel of ['#waySolo', '#back']) { if (sel === '#waySolo') await midWay(page, sel); await tap(sel); }
  await toCards(page, { game: 'solo' }); // the game card comes before the blocks
  await tap('#start');
  const box = await page.locator('.mod.p0 .awning').first().boundingBox().catch(() => null);
  const s = await st(page);
  ok(s.settings.kind === 'touch' && s.match.players.length === 1 && box && Math.abs(box.x + box.width / 2 - 225) < 30 && box.width > 200, 'alone, big and in the middle: ' + JSON.stringify([s.match.players.length, box]));
  // the countdown to the next level on the sill, and the mascot at a new one
  const left = () => page.evaluate(() => parseFloat(document.querySelector('.sill .lvbar .fill').style.width));
  await page.evaluate(() => { window.__rowdy.manual(true); window.__rowdy.tick(600); });
  await page.waitForFunction(() => document.querySelector('.sill .lvbar .fill').style.width);
  const first = await left();
  await page.evaluate(() => window.__rowdy.tick(120));
  await page.waitForFunction(was => parseFloat(document.querySelector('.sill .lvbar .fill').style.width) > was, first);
  ok(await page.locator('.lvbar .lvpet svg').count() === 1 && await page.locator('.lvpop.up').count() === 0, 'the bar fills, no pop yet');
  await page.evaluate(() => { const r = window.__rowdy; while (r.state().match.level < 1) r.tick(30); });
  await page.waitForFunction(() => document.querySelector('.lvpop.up b')?.textContent === '2');
  ok(await left() < 10 && await page.locator('.lvpop.up .lvpet svg').count() === 1, 'a new level: the bar starts again and the mascot pops up');
  await ctx.close();
}
// the friends: the browser bar of a phone comes and goes without building the card again. In the sheet of a seat only
// the faces in sight move, and they hold still while the list scrolls
{
  const { ctx, page, errs } = await open(b, 390, 700, { touch: true });
  await midWay(page, '#waySolo'); await page.locator('#waySolo').tap();
  const first = await page.locator('.one-faces .face-pick').first().elementHandle();
  await page.setViewportSize({ width: 390, height: 760 });
  await page.waitForTimeout(400);
  ok(await first.evaluate(e => e.isConnected), 'a taller window keeps the same faces');
  await page.locator('#back').tap();
  await midWay(page, '#wayParty'); await page.locator('#wayParty').tap();
  await page.locator('[data-seat="0"]').tap();
  await page.locator('#sheetCard .face-pick').first().waitFor();
  // the page settles at its own pace on a busy machine: wait for the state, do not read it at once
  const until = (fn) => page.waitForFunction(fn, null, { timeout: 10000 }).then(() => true, () => false);
  const inSightMove = () => {
    const box = document.getElementById('sheetCard').getBoundingClientRect();
    const top = Math.max(0, box.top), bottom = Math.min(innerHeight, box.bottom);
    return [...document.querySelectorAll('#sheetCard .face-pick')].every(f => {
      const r = f.getBoundingClientRect(), edge = Math.min(Math.abs(r.top - bottom), Math.abs(r.bottom - top)) < 12;
      return edge || (r.top < bottom && r.bottom > top) === (getComputedStyle(f.querySelector('.fig')).animationPlayState === 'running');
    });
  };
  ok(await until(inSightMove), 'only the faces in sight move');
  // the rest during a scroll is short: note it as it happens
  await page.evaluate(() => {
    const card = document.getElementById('sheetCard');
    new MutationObserver(() => { if (card.classList.contains('scrolling')) window.__rested =
      getComputedStyle(card.querySelector('.face-pick:not(.away) .fig')).animationPlayState; }).observe(card, { attributeFilter: ['class'] });
    card.scrollTop = 200;
  });
  ok(await until(() => window.__rested === 'paused'), 'they hold still while the list scrolls');
  ok(await until(() => !document.querySelector('.scrolling')) && await until(inSightMove), 'they move again after the scroll');
  ok(!errs.length, 'no errors ' + errs);
  await ctx.close();
}
await b.close();
console.log(`${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
