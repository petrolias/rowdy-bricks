/* score, items, warnings */

  /* ================= HUD: only write what changed ================= */

  var WON_MS = 700;

  function inFlight(p, kind) {
    var n = 0;
    session.flights.forEach(function (f) { if (f.to === p && f.kind === kind) n += f.n; });
    return n;
  }

  // over a window: what a mechanic puts there, or else the rows on the way
  function renderComing(mod) {
    var m = session.match, pl = m.players[mod.p], key = '', data = null, own = null;
    if (pl.alive) {
      var rows = [];
      pl.queue.forEach(function (q) { for (var i = 0; i < q.rows; i++) rows.push(q.from); });
      var shown = Math.max(0, rows.length - inFlight(mod.p, 'junk'));
      rows = rows.slice(0, shown);
      mechanicLooks(m.mode).forEach(function (look) { if (look.coming) own = own || look.coming(m, mod.p, onStage(0)); });
      if (own) key = own.key;
      else if (rows.length) { data = { rows: rows }; key = 'r' + rows.join(','); }
    }
    if (mod.cache.coming === key) return;
    mod.cache.coming = key;
    mod.coming.textContent = '';
    mod.coming.removeAttribute('title');
    if (own) own.draw(mod.coming);
    if (!data) return;
    data.rows.slice(0, 8).forEach(function (from) {
      var box = el('i', 'box ' + (from === null ? 'from-none' : 'from' + from), mod.coming);
      el('i', 'tape', box);
    });
    if (data.rows.length > 8) el('b', 'many', mod.coming, String(data.rows.length));
    hoverText(mod.coming, data.rows.length + (data.rows.length === 1 ? ' row' : ' rows') + ' on the way');
  }

  function renderHud(mod) {
    var m = session.match, pl = m.players[mod.p], c = mod.cache, shared = m.shared;
    var refit = false;
    var won = shared ? m.score : pl.score, score = points(won);
    // yellow for a moment, only when the number goes up
    if (won > mod.lastScore) mod.wonUntil = ui.clock + WON_MS;
    else if (won < mod.lastScore) mod.wonUntil = 0;
    mod.lastScore = won;
    setClass(mod.stats[0], 'won', mod.wonUntil > ui.clock);
    if (c.score !== score) {
      refit = c.score === undefined || c.score.length !== score.length;
      c.score = score;
      mod.score.textContent = score;
    }
    var faster = session.fasterUntil > ui.clock;
    // a player with a level of their own shows it, with the level to reach where there is one
    var shown = pl.goal ? pl.level + '/' + pl.goal : String(pl.level || (m.level || 0) + 1);
    var level = shown + (faster ? '!' : '');
    if (c.level !== level) {
      c.level = level;
      refit = true;
      mod.levelNum.textContent = shown;
      ariaLabel(mod.level, 'Level ' + (pl.level || shown));
      setClass(mod.level, 'is-faster', faster);
    }
    renderPocket(mod);
    if (mod.rival) {
      var other = points(m.players[1 - mod.p].score);
      if (c.rival !== other) { c.rival = other; refit = true; mod.rivalScore.textContent = other; }
    }
    if (mod.best) {
      var best = points(Math.max(session.best || 0, won));
      if (c.best !== best) { c.best = best; refit = true; mod.bestNum.textContent = best; }
    }
    if (mod.tgt) {
      var t = pl.alive && pl.target !== null ? pl.target : -1;
      if (c.target !== t) {
        c.target = t;
        refit = true;
        mod.tgtSym.textContent = '';
        if (t >= 0) svg(mod.tgtSym, Art.symbol(t, 15)).classList.add('badge', 'from' + t);
        show(mod.tgt, t >= 0);
        hoverText(mod.tgt, t >= 0 ? 'Aiming at ' + who(t) : '');
      }
    }
    var next = pl.next.join(',') + JSON.stringify(pl.nextGoods || '') + '|' + Art.version();
    if (c.next !== next) { c.next = next; mod.nextArt.draw(pl.alive ? pl.next.slice(0, settings.nexts) : [], pl.alive ? pl.nextGoods.slice(0, settings.nexts) : undefined); }
    if (refit) fitHead(mod);
    if (mod.chips.length) {
      var mask = session.input.heldMask(mod.p);
      if (c.held !== mask) {
        c.held = mask;
        mod.chips.forEach(function (chip) { setClass(chip.node, 'on', (mask & chip.action) !== 0); });
      }
    }
  }

  // what hangs over a window: rows on the way, and what the mechanics show
  function renderOver(mod) {
    var m = session.match, pl = m.players[mod.p];
    renderComing(mod);
    renderLevelBar(mod);
    var at = onStage(0);
    mechanicLooks(m.mode).forEach(function (look) { if (look.over) look.over(mod, pl, at); });
  }

  // drop things from the head until what is left fits
  var SQUEEZE = ['compact', 'shortlv', 'nobadge', 'notgt', 'noname', 'smallscore', 'norival', 'nolevel'];
  function fitHead(mod) {
    var head = mod.head;
    // a card beside the board has room for everything, one thing on a line
    if (head.classList.contains('panel')) { SQUEEZE.forEach(function (c) { head.classList.remove(c); }); return; }
    SQUEEZE.forEach(function (c) { head.classList.remove(c); });
    if (mod.level.parentNode === mod.r1) mod.r2.insertBefore(mod.level, mod.stats[0].nextSibling);
    function over() {
      if (head.scrollWidth > head.clientWidth + 1 || head.scrollHeight > head.clientHeight + 1) return true;
      return mod.rows.some(function (r) { return r.clientWidth > 0 && r.scrollWidth > r.clientWidth + 1; });
    }
    for (var i = 0; i < SQUEEZE.length && over(); i++) {
      // before the level is given up, it tries the line with the name
      if (SQUEEZE[i] === 'nolevel' && mod.level.parentNode === mod.r2) {
        mod.r1.appendChild(mod.level);
        if (!over()) break;
      }
      head.classList.add(SQUEEZE[i]);
    }
    setClass(mod.root, 'sym-away', head.classList.contains('nobadge'));
  }

  function render(now) {
    if (!session || !session.match || !layout || !layout.ok) return;
    var m = session.match;
    var view = m;
    if (ui.screen === 'ready') {
      view = Object.assign({}, m, { players: m.players.map(function (pl) { return Object.assign({}, pl, { piece: null }); }) });
    }
    session.mods.forEach(renderHud);
    session.screens.forEach(function (mod) {
      renderOver(mod);
      var field = m.shared || m.players[mod.p];
      var who_ = m.shared ? m.players : [m.players[mod.p]];
      var sig = (view === m ? '' : 'ready|') + field.boardRev + '|' + Art.version() + '|' + who_.map(function (pl) {
        var pc = pl.piece, e = pl.effects;
        var lasting = Object.keys(e).map(function (id) { return e[id] ? id + (e[id].rows === undefined ? '' : e[id].rows) : ''; }).join();
        return pl.state + (pc ? pc.type + ',' + pc.rot + ',' + pc.x + ',' + pc.y : '') + '|' + lasting + (pl.alive ? 1 : 0);
      }).join(';');
      if (mod.dirty || mod.animating || mod.sig !== sig) {
        mod.sig = sig;
        mod.dirty = false;
        mod.animating = !!mod.board.draw(view, mod.p, now);
      }
    });
    if (fx) {
      if (session.fxLive || session.flights.length) session.fxLive = !!fx.draw(now);
    }
  }
