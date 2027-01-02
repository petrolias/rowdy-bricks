/* Alone and in a team: the sill shows how far the next level is, and the mascot of the place pops up when it comes.
 * With featureSillWalker something else walks the sill instead (src/effects/sillWalker.js). */

  function buildLevelBar(mod) {
    var bar = el('div', 'lvbar', mod.sill);
    bar.setAttribute('aria-hidden', 'true');
    var pop = el('div', 'lvpop', mod.win);
    pop.setAttribute('aria-hidden', 'true');
    return { door: el('span', 'lvdoor', bar), bag: [], kind: '', fill: el('i', 'fill', bar), pet: el('span', 'lvpet', bar), pop: pop, popPet: el('span', 'lvpet', pop), popNum: el('b', '', pop) };
  }

  // each of the four comes once, in a random order, then all again; never the same one twice in a row
  function nextWalker(bar) {
    var walkers = globalThis.RowdyFx.get('sillWalker');
    if (!bar.bag.length) bar.bag = walkers.KINDS.slice().sort(function () { return Math.random() - 0.5; });
    if (bar.bag[0] === bar.kind) bar.bag.push(bar.bag.shift());
    bar.kind = bar.bag.shift();
  }

  function dressWalker(bar, level) {
    var walkers = globalThis.RowdyFx.get('sillWalker');
    bar.pet.className = 'lvpet ' + bar.kind;
    bar.pet.innerHTML = walkers.picture(bar.kind, Cast ? Cast.whole(session.settings.cast[0], 'happy') : '');
    bar.door.innerHTML = bar.kind === 'friend' ? walkers.door(level + 2) : '';
  }

  // the level comes with time (common.fall.secondsPerLevel, or timedLevels) or with rows (rowLevels)
  function renderLevelBar(mod) {
    var m = session.match;
    if (m.players.length > 1 && !m.shared) return;
    var bar = mod.levelBar || (mod.levelBar = buildLevelBar(mod)), c = mod.cache;
    var since = m.levelClock; // timedLevels: its own length, counted from the last level
    var ticks = since ? since.every : window.RowdyBalance.common.fall.secondsPerLevel * Engine.TICK_HZ;
    // the bar fills towards the next level: with time, or one step a row where the rows raise the level
    var left = m.levelByRows ? ((m.shared ? m.rows : m.players[0].stats.lines) % m.levelByRows) / m.levelByRows : Math.round(1000 * (since ? m.tick - since.tick : m.tick % ticks) / ticks) / 1000;
    var walk = globalThis.RowdyFlags.get('featureSillWalker'), up = c.lvLevel !== undefined && m.level > c.lvLevel;
    if (c.lvPlace !== session.place) {
      c.lvPlace = session.place;
      bar.pet.innerHTML = bar.popPet.innerHTML = Scenes ? Scenes.pet(session.place) : '';
      c.lvWalker = false; // the walker is drawn again below
    }
    if (walk && (up || !c.lvWalker)) {
      // at a new level the one that arrived pops up, and the next one starts
      if (up) bar.popPet.innerHTML = bar.pet.innerHTML;
      if (up || !bar.kind) nextWalker(bar);
      dressWalker(bar, m.level);
      c.lvWalker = true;
      c.lvLeft = undefined;
    }
    if (c.lvLeft !== left) {
      c.lvLeft = left;
      bar.fill.style.width = left * 100 + '%';
      bar.pet.style.left = (walk ? globalThis.RowdyFx.get('sillWalker').place(bar.kind, left) : left) * 100 + '%';
      if (walk) {
        bar.pet.style.setProperty('--turn', Math.round(left * 1080) + 'deg');
        bar.pet.style.setProperty('--grow', String(0.25 + left * 0.75));
      }
    }
    if (up) {
      bar.popNum.textContent = String(m.level + 1);
      bar.pop.classList.remove('up');
      void bar.pop.offsetWidth; // the animation starts again
      bar.pop.classList.add('up');
    }
    c.lvLevel = m.level;
  }
