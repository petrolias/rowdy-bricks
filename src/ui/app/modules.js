/* what a module may see and use of the page, and the news it is told (src/modules/). No module is named here */

  /* ================= modules ================= */

  function moduleStorage() {
    try { return window.localStorage; } catch (e) { return { getItem: function () { return null; }, setItem: function () {} }; }
  }

  // what modules hold locked. kind: 'place' or 'friend'. A lock is { dress(node, face), tap() }, or null
  var locks = [];
  function lockOf(kind, id) {
    for (var i = 0; i < locks.length; i++) { var lock = locks[i](kind, id); if (lock) return lock; }
    return null;
  }

  // the "app": everything a module gets. docs: src/modules/README.md
  function moduleApp(name) {
    return {
      storage: moduleStorage(), el: el, button: button, closeX: closeX, sheetTitle: sheetTitle, setText: words,
      flag: function (name) { return window.RowdyFlags.get(name); },
      sound: function (what) { Sound.play(what); },
      fx: function (id) { return window.RowdyFx.get(id); },
      compare: function (a, b) { return Lang.tr(a).localeCompare(Lang.tr(b), Lang.current()); },
      // the letter bar of "Where?" beside a sheet's card; items: its nodes, in the order of names (A to Z as read)
      letterBar: function (card, items, names) {
        letterBar(card, card, names.map(function (n) { return Lang.tr(n); }), items, card.parentNode, card.querySelector(':scope > .sheet-head'));
      },
      sheet: function (opener) { openSheet({ type: name, opener: opener }); return $('sheetCard'); },
      closeSheet: closeSheet,
      over: function () { return $('sheet'); },
      // the awning of the window of this device's player; the sill under it when a clock hangs on the awning
      awning: function () {
        var seat = net ? net.me : 0;
        var mod = session.mods.filter(function (m) { return m.p === seat; })[0] || session.mods[0];
        return mod.clock ? mod.sill : mod.awning;
      },
      // the cards where a theme is chosen: those of these ids get the class, a module's own, and the others lose it
      markPlaces: function (ids, className) {
        Array.prototype.forEach.call(document.querySelectorAll('.places [data-place]'), function (card) {
          card.classList.toggle(className, ids.indexOf(card.getAttribute('data-place')) >= 0);
        });
      },
      // a card of its own on Home, after the ways to play; the module fills art, title and note
      homeCard: function (opt) {
        var card = button('way extra ' + opt.className);
        card.id = opt.id;
        card.setAttribute('data-home', name); // home.json places it by this name
        var parts = { button: card, art: el('span', 'art', card), title: el('b', '', card), note: el('small', '', card) };
        $('home').appendChild(card);
        arrangeHome();
        card.addEventListener('click', function () { Sound.unlock(); opt.press(card); });
        return parts;
      },
      world: moduleWorld,
      lock: function (fn) { locks.push(fn); },
      // a button of its own in Settings. opt: { icon, title, press(button) }; its data-act is the module's name
      menuButton: function (opt) { menuExtras.push({ act: name, icon: opt.icon, title: opt.title, press: opt.press }); },
      codePad: codePad, faces: FACES,
      // the demo flags a secret code switches on, and all that shows them is drawn again
      setCodes: function (flags) {
        window.RowdyFlags.codes = flags.slice();
        view.key = null;
        if (ui.screen === 'setup') renderSetup();
        tellModules('screen');
      },
      lang: function () { return Lang.current(); },
      // draws the card where a theme is chosen again, after a module changed what is open
      redraw: function () { view.key = null; if (ui.screen === 'setup') renderSetup(); },
      // small notes of a module's own: on the button that plays, and over the cards of the themes. '' takes it away
      playBadge: function (html) { note(document.getElementById('waySolo'), 'play-badge', html); },
      // the same between back and the dots over the themes, as high as the X where a character is chosen, and on the card of a finished game
      placesNote: function (html) { if (document.querySelector('.places')) note(document.querySelector('.cardtop'), 'top-note', html); },
      friendsNote: function (html) {
        var card = $('sheetCard');
        if (card.querySelector('.faces')) note(card.parentNode, 'sheet-note', html);
        else if ($('step').querySelector('.faces')) note(document.querySelector('.cardtop'), 'top-note', html);
      },
      resultNote: function (html) { resultHtml = html; putResultNote(); }
    };
  }

  // a card is built again now and then, so the note of a finished game is kept and put back
  var resultHtml = '';
  function putResultNote() {
    var card = $('panel');
    if (card && ui.screen === 'matchEnd') note(card, 'result-note', resultHtml, card.firstChild);
  }

  function note(parent, className, html, before) {
    if (!parent) return;
    var old = parent.querySelector(':scope > .' + className);
    if (old) old.remove();
    if (!html) return;
    var made = el('span', className, parent);
    made.innerHTML = html;
    if (before) parent.insertBefore(made, before);
  }

  // what the game has, as it is now: a new theme or character is here by itself
  function moduleWorld() {
    var byLetter = ((Scenes && Scenes.GROUPS) || []).filter(function (g) { return g.abc; }).map(function (g) { return g.id; });
    return {
      places: PLACES.map(function (s) {
        return { id: s.id, name: s.name, group: s.group, country: byLetter.indexOf(s.group) >= 0,
          picture: function () { return Scenes.picture(s.id); }, pet: function () { return Scenes.pet(s.id); } };
      }),
      friends: (Cast ? Cast.LIST : []).filter(function (c) { return c.group !== 'mascot'; }).map(function (c) {
        return { id: c.id, name: c.name, group: c.group, figure: function () { return Cast.whole(c.id, 'happy'); } };
      }),
      // the mascot of a place, a character to play with
      mascots: (Cast ? Cast.LIST : []).filter(function (c) { return c.group === 'mascot'; }).map(function (c) {
        return { id: c.id, name: c.name, place: c.id.replace('pet-', ''), figure: function () { return Cast.whole(c.id, 'happy'); } };
      })
    };
  }

  // where, what and how the game stands, told with every piece of news
  function moduleNews() {
    var now = { screen: ui.screen };
    if (!session) return now;
    var s = session.settings, m = session.match;
    var place = PLACES.filter(function (x) { return x.id === session.place; })[0];
    now.place = session.place;
    now.placeName = place && place.name;
    now.group = place && place.group;
    now.mode = s.mode;
    if (!m) return now;
    now.seconds = m.tick / 60; // how long it was played: a pause makes no ticks
    // the seats of the people at this device: not the computer's, and in Link Play only our own
    var seats = net ? [net.me] : m.players.map(function (p, i) { return i; }).filter(function (i) { return !s.solo || i === 0; });
    now.people = seats.map(function (p) { return s.cast[p]; });
    now.rows = seats.reduce(function (sum, p) { return sum + m.players[p].stats.lines; }, 0);
    // a game with nobody to beat counts as won
    now.won = !!(m.shared || m.players.length === 1) || seats.indexOf(m.winner) >= 0;
    return now;
  }

  function tellModules(event) { window.RowdyModules.tell(event, moduleNews); }
