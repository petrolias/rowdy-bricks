// The carousel of choice cards: arrows, swipe, keys, the styles of the demo flags, and the grid. node test/ui-carousel.mjs
import { chromium, open, page_url, pastCards, pickWay } from './ui-lib.mjs';
let good = 0, bad = 0;
const ok = (v, what) => { if (v) good++; else { bad++; console.log('FAIL', what); } };
const b = await chromium.launch();
const middle = page => page.locator('.games-carousel [data-game][aria-pressed=true]').getAttribute('data-game');
const lastCard = async page => { await pickWay(page, '#wayParty'); await page.locator('#next').click(); await page.locator('#next').click(); };
const tilt = page => page.evaluate(() => [...document.querySelectorAll('.games-carousel .pick')].map(e => e.style.transform).join(' '));

for (const [w, h] of [[390, 760], [820, 1180], [1280, 800], [740, 360]]) {
  const { ctx, page, errs } = await open(b, w, h), tag = `${w}x${h} `;
  await lastCard(page);
  const first = await middle(page);
  await page.locator('.games-carousel .arrow.next').click();
  const second = await middle(page);
  ok(first && second && first !== second, tag + 'the right arrow brings the next game');
  await page.locator('.games-carousel .arrow.prev').click();
  ok(await middle(page) === first, tag + 'the left arrow goes back');
  await page.locator('.games-carousel [data-game][aria-pressed=true]').press('ArrowRight');
  ok(await middle(page) === second, tag + 'the arrow keys work');
  await page.waitForTimeout(350);
  const box = await page.locator('.games-carousel [data-game][aria-pressed=true]').boundingBox();
  await page.mouse.move(box.x + box.width * .8, box.y + box.height / 2); await page.mouse.down();
  await page.mouse.move(box.x + box.width * .2, box.y + box.height / 2); await page.mouse.up();
  ok(![first, second].includes(await middle(page)), tag + 'a swipe to the left brings the next one');
  ok(await page.locator('#sheet').isHidden(), tag + 'sliding explains no game');
  ok(await page.evaluate(() => document.getElementById('setup').scrollWidth <= innerWidth), tag + 'nothing wider than the screen');
  const gap = await page.evaluate(() => {
    const step = document.getElementById('step'), kids = step.children, last = kids[kids.length - 1].getBoundingClientRect(), first = kids[0].getBoundingClientRect();
    const before = kids[kids.length - 2].getBoundingClientRect();
    return { below: innerHeight - last.bottom, above: first.top - step.getBoundingClientRect().top, between: last.top - before.bottom };
  });
  ok(gap.below < 40, tag + 'Start is at the bottom ' + JSON.stringify(gap));
  if (h > 500) ok(Math.abs(gap.above - (gap.between - 14)) < 4, tag + 'the carousels are in the middle ' + JSON.stringify(gap));
  ok(!errs.length, tag + errs);
  await ctx.close();
}

// the styles: depth by default, the other two by their demo flags
const seen = {};
for (const flag of ['', 'demoCarouselEdges', 'demoCarouselDeck']) {
  const { ctx, page } = await open(b, 390, 760, flag ? { url: page_url + '?' + flag + '=true' } : {});
  await lastCard(page);
  seen[flag || 'depth'] = await tilt(page);
  await ctx.close();
}
ok(/rotateY\(-?32deg\)/.test(seen.depth), 'depth tilts the side cards');
ok(!/rotateY\(-?32deg\)/.test(seen.demoCarouselEdges) && /106%/.test(seen.demoCarouselEdges), 'edges');
ok(/rotate\(-?9deg\)/.test(seen.demoCarouselDeck), 'deck');

// a game with numbers to pick holds them on its card: the middle card only, and a slide there does not turn the carousel
for (const [w, h] of [[320, 640], [1280, 800]]) {
  const { ctx, page, errs } = await open(b, w, h), tag = `${w}x${h} numbers: `;
  await lastCard(page);
  await page.locator('.games-carousel .pick [data-game="race"], .games-carousel .pick[data-game="race"]').click();
  await page.waitForTimeout(350);
  const kept = () => page.evaluate(() => window.__rowdy.state().settings.choices);
  const spot = async name => {
    const s = page.locator(`[data-at="${name}"]`);
    await s.evaluate(e => e.scrollIntoView({ block: 'center' }));
    const r = await s.boundingBox();
    return [r.x + r.width / 2, r.y + r.height / 2];
  };
  const slide = async (from, to) => {
    const [x, y] = await spot(from), [x2] = await spot(to);
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x2, y, { steps: 5 }); await page.mouse.up();
  };
  await slide('startLevel1', 'finishLevel10');
  await slide('finishLevel5', 'finishLevel10');
  await slide('minutes3', 'minutes5');
  let c = await kept();
  ok(c.startLevel === 3 && c.finishLevel === 10 && c.minutes === 5, tag + 'a slide picks, a flag stays in its own range ' + JSON.stringify(c));
  ok(await page.locator('.games-carousel [data-game="race"]').getAttribute('aria-pressed') === 'true', tag + 'the carousel does not turn');
  await page.locator('[data-at="startLevel2"]').click();
  await page.locator('[data-at="minutes2"]').press('Enter');
  c = await kept();
  ok(c.startLevel === 2 && c.minutes === 2, tag + 'a tap and Enter pick ' + JSON.stringify(c));
  await page.locator('.games-carousel .arrow.next').click();
  ok(await page.locator('.games-carousel .panel:has([data-at="startLevel1"])').evaluate(e => e.inert), tag + 'at the side the bars are not used');
  ok(!errs.length, tag + errs);
  await ctx.close();
}

// a screen set to grid in cards.json shows the normal cards
{
  const { ctx, page } = await open(b, 390, 760);
  await page.evaluate(() => { RowdyCards.cards.games.layout.phone = 'grid'; });
  await lastCard(page);
  ok(!await page.locator('.games-carousel').count() && await page.locator('.picks.games.wide .pick').count() === await page.evaluate(() => RowdyEngine.GAMES.filter(g => !g.variantOf && !RowdyEngine.GAMES.some(o => o.team === g.id)).length), 'grid: one a row on a phone');
  await ctx.close();
}

// less motion asked for: no tilt
{
  const ctx = await b.newContext({ viewport: { width: 390, height: 760 }, reducedMotion: 'reduce' }), page = await ctx.newPage();
  await pastCards(page);
  await page.goto(page_url);
  await lastCard(page);
  ok(!/rotate/.test(await tilt(page)), 'reduced motion: no tilt');
  await ctx.close();
}
await b.close();
console.log(`${good} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
