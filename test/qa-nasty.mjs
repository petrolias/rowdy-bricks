// QA: nasty input, repeated use, hostile environment. node test/qa-nasty.mjs
import { chromium, open, page_url, toCards, choose, setKind, pickWay, midWay } from './ui-lib.mjs';
const b = await chromium.launch();
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) passes++; else { fails++; console.log('FAIL', m); } };
const st = (p) => p.evaluate(() => window.__rowdy.state());
const tick = (p, n) => p.evaluate((k) => window.__rowdy.tick(k), n);
const begin = (p, s) => p.evaluate((x) => { const r = window.__rowdy; r.manual(true); r.start(x); }, s);
const toPlay = async (p, s) => { await begin(p, s); await p.locator('#bar .start').click(); await tick(p, 175); };
const clean = async (page, errs, tag) => { const e = await page.evaluate(() => window.__rowdy.errors); ok(!e.length && !errs.length, `${tag}: ${JSON.stringify(e)} ${JSON.stringify(errs)}`); };
// end the current round now: every player but `win` is topped out by the engine itself
const finish = async (p, win) => {
  await p.evaluate((w) => { const r = window.__rowdy, m = r.state().match;
    m.players.forEach((q, i) => { if (i !== w) { q.motion.doomed = true; q.clock = q.clock === null ? null : 0; } }); r.load(m); }, win);
  await tick(p, 1);
};

/* a button clicked with the mouse must not stay armed for Enter / Space */
{
  const { ctx, page, errs } = await open(b, 1280, 720);
  await begin(page, { players: 2, kind: 'keys', mode: 'battle', rounds: 2 });
  await page.locator('#bar .sound-b').click();
  const muted = (await st(page)).settings && await page.locator('#bar .sound-b').getAttribute('data-muted');
  await page.keyboard.press('Enter'); await page.keyboard.press('Space');
  await page.keyboard.press('Enter'); await tick(page, 2);
  ok((await page.locator('#bar .sound-b').getAttribute('data-muted')) === muted, 'slam keys after clicking Sound toggle the sound again');
  // but Tab + Enter still works for someone using the keyboard only
  await page.locator('#bar .sound-b').focus(); await page.keyboard.press('Enter');
  ok((await page.locator('#bar .sound-b').getAttribute('data-muted')) !== muted, 'focused Sound button answers Enter');
  await clean(page, errs, 'focus');
  await ctx.close();
}

/* Escape / P in every screen */
{
  const { ctx, page, errs } = await open(b, 1280, 720);
  await begin(page, { players: 2, kind: 'keys', mode: 'battle', rounds: 2 });
  await page.keyboard.press('Escape'); await page.keyboard.press('KeyP');
  ok(!(await st(page)).paused, 'ready: Escape does not pause');
  await page.locator('#bar .start').click(); await tick(page, 10);
  await page.keyboard.press('KeyP');
  let s = await st(page); ok(s.paused && s.screen === 'countdown', 'countdown pause');
  await tick(page, 600); ok((await st(page)).screen === 'countdown', 'countdown frozen while paused');
  for (let i = 0; i < 21; i++) await page.keyboard.press('Escape');
  s = await st(page); ok(!s.paused, 'escape spam ends unpaused after odd count');
  await tick(page, 175); ok((await st(page)).screen === 'play', 'play after spam');
  await finish(page, 0);
  s = await st(page); ok(s.screen === 'roundEnd' && s.wins[0] === 1, 'round end ' + s.screen + s.wins);
  await page.keyboard.press('Escape'); await tick(page, 600);
  s = await st(page); ok(s.paused && s.screen === 'roundEnd', 'round end pause holds');
  await page.keyboard.press('Escape'); await tick(page, 200);
  s = await st(page); ok(s.screen === 'countdown' && s.wins[0] === 1, 'round end resumes to next round: ' + s.screen);
  await tick(page, 175); await finish(page, 0);
  s = await st(page); ok(s.screen === 'matchEnd' && s.wins[0] === 2, 'match end');
  for (const k of ['Escape', 'KeyP', 'Enter', 'Space']) await page.keyboard.press(k);
  s = await st(page); ok(s.screen === 'matchEnd' && !s.paused, 'keys ignored at match end');
  await clean(page, errs, 'escape');
  /* key held through round end and countdown */
  await tick(page, 60); await page.locator('#panel [data-act=rematch]').click();
  await tick(page, 175);
  await page.keyboard.down('KeyA'); await tick(page, 2);
  await finish(page, 1); await tick(page, 400);
  s = await st(page); ok(s.screen === 'play', 'next round');
  ok((await page.evaluate(() => window.__rowdy.held()))[0] === 0, 'held key released by round end');
  await page.keyboard.up('KeyA'); await page.keyboard.down('KeyA'); await tick(page, 1);
  ok((await page.evaluate(() => window.__rowdy.held()))[0] === 1, 're-press works');
  /* keyup while paused */
  await page.keyboard.press('KeyP'); await page.keyboard.up('KeyA'); await page.keyboard.press('KeyP');
  ok((await page.evaluate(() => window.__rowdy.held()))[0] === 0, 'keyup while paused');
  /* blur pauses the keyboard game, both ways of getting back */
  await tick(page, 175);
  await page.keyboard.down('ArrowLeft');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  s = await st(page); ok(s.paused, 'blur pauses');
  ok((await page.evaluate(() => window.__rowdy.held()))[1] === 0, 'blur releases');
  await page.keyboard.up('ArrowLeft');
  await page.mouse.click(30, 690);
  ok(!(await st(page)).paused, 'click anywhere carries on');
  await clean(page, errs, 'held');
  await ctx.close();
}

/* two players on the same millisecond; all 20 keys at once */
{
  const { ctx, page, errs } = await open(b, 1280, 720);
  await toPlay(page, { players: 4, kind: 'keys', mode: 'battle', rounds: 2 });
  const x0 = (await st(page)).match.players.map((q) => q.piece.x);
  await page.evaluate(() => ['KeyA', 'KeyF', 'KeyJ', 'ArrowLeft'].forEach((c) => { window.dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: c, bubbles: true })); }));
  await tick(page, 1);
  const x1 = (await st(page)).match.players.map((q) => q.piece.x);
  ok(x1.every((x, i) => x === x0[i] - 1), `same instant ${x0} ${x1}`);
  await clean(page, errs, 'simultaneous');
  await ctx.close();
}

/* rematch ten times: nothing piles up */
{
  const { ctx, page, errs } = await open(b, 1280, 720);
  const cdp = await ctx.newCDPSession(page);
  await page.evaluate(() => {
    window.__count = { timers: 0, audio: 0 };
    const si = window.setInterval; window.setInterval = (...a) => { const id = si(...a); live.add(id); window.__count.timers = live.size; return id; };
    const live = new Set(), ci = window.clearInterval; window.clearInterval = id => { live.delete(id); window.__count.timers = live.size; ci(id); }; // only the ones still running
  });
  const listeners = async (expr) => { const { result } = await cdp.send('Runtime.evaluate', { expression: expr }); return (await cdp.send('DOMDebugger.getEventListeners', { objectId: result.objectId })).listeners.length; };
  // a timer of the real clock takes the celebration away: count after it has gone, or a slow machine sees a difference
  const calm = () => page.waitForFunction(() => !document.querySelector('#cheer').firstChild && !document.querySelector('.fx-confetti'));
  const measure = async () => await calm() && ({ win: await listeners('window'), doc: await listeners('document'), veil: await listeners("document.getElementById('veil')"),
    nodes: await page.evaluate(() => document.getElementsByTagName('*').length), intervals: await page.evaluate(() => window.__count.timers) });
  // an album with every sticker at its last step: nothing of it moves on between the two counts
  await page.evaluate(() => {
    const ids = (list) => list.map((x) => x.id), all = (list) => Object.fromEntries(list.map((x) => [x.id, 1000]));
    localStorage.setItem('rowdy.album', JSON.stringify({ have: { countries: ids(RowdyScenes.LIST), pets: ids(RowdyScenes.LIST), friends: ids(RowdyCast.LIST) },
      games: { countries: all(RowdyScenes.LIST), pets: all(RowdyScenes.LIST), friends: all(RowdyCast.LIST) } }));
  });
  await toPlay(page, { players: 4, kind: 'keys', mode: 'battle', rounds: 1 });
  let first;
  for (let i = 0; i < 10; i++) {
    await finish(page, i % 4);
    let s = await st(page); ok(s.screen === 'matchEnd' && s.match.winner === i % 4, 'winner ' + i + ' ' + s.screen);
    ok((await page.locator('#panel h2').textContent()).startsWith('Winner: ' + ['Moon', 'Volta', 'Clover', 'Fish'][i % 4]), 'title ' + i);
    ok(JSON.stringify(s.wins) === JSON.stringify([0, 1, 2, 3].map((p) => +(p === i % 4))), 'wins reset each match ' + s.wins);
    await tick(page, 60); await page.locator('#panel [data-act=rematch]').click(); await tick(page, 175);
    if (i === 1) first = await measure();
  }
  const last = await measure();
  ok(JSON.stringify(first) === JSON.stringify(last), `leak ${JSON.stringify(first)} -> ${JSON.stringify(last)}`);
  console.log('after 10 rematches', JSON.stringify(last));
  // quit and reopen ten times
  for (let i = 0; i < 10; i++) { await page.keyboard.press('Escape'); await page.locator('#panel [data-act=quit]').click(); await page.locator('#panel [data-act=yes]').click(); await toCards(page, { players: 4, game: 'battle', blocks: 'bricks' }); await tick(page, 30); }
  const re = await measure();
  ok(re.win === last.win && re.doc === last.doc && re.veil === last.veil, `reopen leak ${JSON.stringify(last)} -> ${JSON.stringify(re)}`);
  /* quit during countdown, then 2 on touch */
  await page.keyboard.press('Escape'); await page.locator('#panel [data-act=quit]').click(); await page.locator('#panel [data-act=yes]').click();
  await tick(page, 600); ok((await st(page)).screen === 'setup', 'countdown does not carry on after quit');
  await setKind(page, 'touch', 'click');
  await toCards(page, { players: 2, game: 'battle', blocks: 'bricks' });
  ok((await page.locator('.mod').count()) === 2 && (await page.locator('.ctl.turn').count()) === 2 && (await page.locator('.hints').count()) === 0, '4 keys -> 2 touch');
  await clean(page, errs, 'rematch');
  await ctx.close();
}

/* resize, rotate and hidden tab in every screen */
for (const kind of ['keys', 'touch']) {
  const { ctx, page, errs } = await open(b, kind === 'keys' ? 1280 : 390, kind === 'keys' ? 720 : 844, { touch: kind === 'touch' });
  const hide = async () => { await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); }); };
  const sizes = kind === 'keys' ? [[700, 720], [1280, 720]] : [[844, 390], [390, 844]];
  const rotate = async () => { for (const [w, h] of sizes) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(250); } await page.setViewportSize({ width: 200, height: 200 }); await page.waitForTimeout(250); await page.setViewportSize({ width: sizes[1][0], height: sizes[1][1] }); await page.waitForTimeout(250); };
  const unpause = async () => { const s = await st(page); if (s.paused) await page.locator('#panel [data-act=resume]').click(); };
  await begin(page, { players: 2, kind, mode: 'clock', rounds: 1 });
  await hide(); await rotate(); let s = await st(page); ok(s.screen === 'ready' && !s.paused, kind + ' ready survives ' + s.screen + s.paused);
  await page.locator('#bar .start').click(); await tick(page, 20);
  await hide(); s = await st(page); ok(s.paused, kind + ' countdown hidden pauses'); await unpause();
  await rotate(); s = await st(page); ok(s.screen === 'countdown' && s.paused, kind + ' countdown rotate pauses'); await unpause(); await tick(page, 175);
  await hide(); ok((await st(page)).paused, kind + ' play hidden'); await unpause(); await tick(page, 175);
  await rotate(); s = await st(page); ok(s.screen === 'play' && s.paused, kind + ' play rotate pauses ' + s.screen + s.paused); await unpause(); await tick(page, 175);
  const clock = (await st(page)).match.players[0].clock;
  await hide(); await tick(page, 600); ok((await st(page)).match.players[0].clock === clock, kind + ' nothing runs hidden');
  await unpause(); await tick(page, 175);
  await finish(page, 1); await hide(); await rotate(); s = await st(page); ok(s.screen === 'matchEnd' && !s.paused, kind + ' match end survives');
  ok(await page.locator('#panel [data-act=rematch]').isVisible() && !(await page.locator('#tooSmall').isVisible()), kind + ' match panel back');
  await clean(page, errs, kind + ' resize');
  await ctx.close();
}

/* rubbish in localStorage, and localStorage that throws */
for (const junk of ['{', 'null', '7', '"x"', '[]', '{"players":99,"mode":"x","rounds":-1,"easy":"yes","kind":5,"seating":{},"muted":"no"}', '{"players":4,"kind":"touch","easy":[1,null]}', null]) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 700 } });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.addInitScript((j) => {
    window.__ROWDY_TEST__ = true;
    if (j === null) Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } });
    else window.localStorage.setItem('rowdy.v1', j);
  }, junk);
  await page.goto(page_url);
  await toCards(page, { game: 'battle', blocks: 'bricks' });
  const s = await st(page);
  ok(['countdown', 'ready'].includes(s.screen) && s.settings.players === (/"players":4/.test(String(junk)) ? 4 : 2) && !errs.length, `storage ${junk}: ${s.screen} ${s.settings.players} ${errs}`);
  await ctx.close();
}

/* hot reload: every screen comes back */
for (const screen of ['ready', 'countdown', 'play', 'roundEnd', 'matchEnd', 'bad']) {
  const { ctx, page } = await open(b, 1280, 720);
  await begin(page, { players: 3, kind: 'keys', mode: 'potato', rounds: screen === 'matchEnd' ? 1 : 2 });
  if (screen !== 'ready') { await page.locator('#bar .start').click(); await tick(page, screen === 'countdown' ? 10 : 175); }
  if (screen === 'roundEnd' || screen === 'matchEnd') await finish(page, 2);
  let snap = await page.evaluate(() => { const r = window.__rowdy.state(); return { v: 1, settings: r.settings, screen: r.screen, stage: r.settings, wins: r.wins, match: r.match }; });
  if (screen === 'bad') snap = { ...snap, match: { v: 1 } };
  const p2 = await ctx.newPage(); const errs = [];
  p2.on('pageerror', (e) => errs.push(e.message));
  await p2.addInitScript((d) => { window.__ROWDY_TEST__ = true; window.claude = { hot: { data: d } }; }, snap);
  await p2.goto(page_url); await p2.waitForTimeout(300);
  const s = await st(p2);
  const want = screen === 'bad' ? 'setup' : screen === 'countdown' ? 'play' : screen;
  ok(s.screen === want && !errs.length, `restore ${screen} -> ${s.screen} ${errs}`);
  ok(screen === 'bad' || screen === 'ready' || screen === 'matchEnd' ? true : s.paused, `restore ${screen} paused`);
  if (screen !== 'bad') ok(JSON.stringify(s.wins) === JSON.stringify(snap.wins), `restore ${screen} wins`);
  await ctx.close();
}

/* fingers */
{
  const { ctx, page, errs } = await open(b, 768, 1024, { touch: true });
  await toPlay(page, { players: 4, kind: 'touch', mode: 'battle', rounds: 2 });
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const at = (p, c) => page.evaluate(([p, c]) => { const r = document.querySelector(`.mod.p${p} .ctl.${c === 'down' ? 'down-b' : c}`).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, [p, c]);
  const held = () => page.evaluate(() => window.__rowdy.held());
  const pts = [];
  for (let p = 0; p < 4; p++) { pts.push({ ...(await at(p, 'left')), id: p * 2 }); pts.push({ ...(await at(p, 'down')), id: p * 2 + 1 }); }
  await touch('touchStart', pts);
  ok(JSON.stringify(await held()) === '[5,5,5,5]', '8 fingers ' + JSON.stringify(await held()));
  await touch('touchCancel', []);
  // the page hears of a cancel a moment later: wait for it, the check below still fails if it never comes
  await page.waitForFunction(() => window.__rowdy.held().every((h) => !h), null, { timeout: 2000 }).catch(() => {});
  ok(JSON.stringify(await held()) === '[0,0,0,0]', 'touchcancel releases ' + JSON.stringify(await held()));
  // slide off a button and lift elsewhere
  const t = await at(0, 'turn');
  await touch('touchStart', [{ ...t, id: 1 }]); await touch('touchMove', [{ x: 5, y: 5, id: 1 }]);
  ok((await held())[0] === 16, 'sliding off keeps holding');
  await touch('touchEnd', []); ok((await held())[0] === 0, 'released elsewhere');
  // pause button: finger slides away = no pause
  const pb = await page.locator('#bar .pause-b').boundingBox();
  await touch('touchStart', [{ x: pb.x + 22, y: pb.y + 22, id: 1 }]); await touch('touchMove', [{ x: 5, y: 5, id: 1 }]); await touch('touchEnd', []);
  ok(!(await st(page)).paused, 'slid-off pause does nothing');
  // pause pressed just as the round ends
  await touch('touchStart', [{ x: pb.x + 22, y: pb.y + 22, id: 1 }]); await finish(page, 0); await touch('touchEnd', []);
  let s = await st(page); ok(s.screen === 'roundEnd', 'pause at round end ' + s.screen + s.paused);
  if (s.paused) await page.locator('#panel [data-act=resume]').click();
  await tick(page, 400); ok((await st(page)).screen === 'play', 'carries on');
  // mouse on touch buttons
  const l = await at(0, 'left'); await page.mouse.move(l.x, l.y); await page.mouse.down(); ok((await held())[0] === 1, 'mouse hold'); await page.mouse.up(); ok((await held())[0] === 0, 'mouse up');
  await clean(page, errs, 'fingers');
  await ctx.close();
}

/* setup by keyboard only, double click on Play, Back/Start race */
{
  const { ctx, page, errs } = await open(b, 1280, 720);
  const seen = [];
  for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); seen.push(await page.evaluate(() => { const a = document.activeElement; return a.id || a.name || a.tagName; })); }
  console.log('tab order', seen.join(' '));
  // every card answers the keyboard, down to the match
  const enter = async (sel) => { await page.locator(sel).focus(); await page.keyboard.press('Enter'); };
  await midWay(page, '#wayParty'); await enter('#wayParty'); await enter('[data-players="3"]');
  ok((await page.locator('[data-players="3"]').getAttribute('aria-pressed')) === 'true', 'Enter chooses the players');
  await enter('#next'); await enter('.pick[data-place="tour"]'); await enter('#next'); await choose(page, 'game', 'battle'); await page.locator('[data-game="battle"]').press('Enter');
  await page.locator('#start').dblclick();
  ok((await st(page)).screen === 'countdown', 'double click on Start ' + (await st(page)).screen);
  await page.locator('#bar .back').click(); await page.locator('#panel [data-act=yes]').click(); ok((await st(page)).screen === 'setup', 'back');
  // Enter held down on a focused Play must not run through the cards
  await midWay(page, '#wayCpu'); await page.locator('#wayCpu').focus(); await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.down('Enter'); await page.keyboard.up('Enter');
  ok((await st(page)).screen === 'setup' && await page.locator('#cards').isVisible() && await page.locator('.who-card').first().isVisible(), 'held Enter stays on the first card');
  await clean(page, errs, 'setup');
  await ctx.close();
}
/* real taps through the menus: no ghost click lands on whatever appears under the finger; reduced motion is live */
{
  const { ctx, page, errs } = await open(b, 390, 844, { touch: true });
  await setKind(page, 'touch', 'tap');
  await pickWay(page, '#wayCpu', 'tap'); await page.locator('#next').tap(); await page.locator('.pick[data-place="city"]').tap(); await page.locator('#next').tap();
  await choose(page, 'game', 'battle', 'tap'); await page.locator('#start').tap();
  ok((await st(page)).screen === 'countdown', 'tap Start -> countdown');
  await tick(page, 260); ok((await st(page)).screen === 'play', 'the countdown leads into the game');
  await page.locator('#bar .pause-b').tap(); await page.locator('[data-act=quit]').tap();
  const before = JSON.stringify((await st(page)).settings);
  await page.locator('[data-act=yes]').tap(); await page.waitForTimeout(400);
  const s = await st(page); ok(s.screen === 'setup' && JSON.stringify(s.settings) === before, 'tap Quit match leaves setup untouched ' + s.screen);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.body.classList.contains('reduced')), 'reduced motion on');
  await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.waitForTimeout(200);
  ok(await page.evaluate(() => !document.body.classList.contains('reduced')), 'reduced motion off');
  await clean(page, errs, 'taps');
  await ctx.close();
}
await b.close();
console.log(passes, 'passed,', fails, 'failed');
process.exit(fails ? 1 : 0);
