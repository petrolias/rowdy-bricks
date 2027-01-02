/* building the windows, starting and leaving a match */

  /* ================= building the stage ================= */

  function newSeed() {
    try {
      var a = new Uint32Array(1);
      window.crypto.getRandomValues(a);
      return a[0] >>> 0;
    } catch (e) { return (Date.now() ^ Math.floor(performance.now() * 1000)) >>> 0; }
  }

  function freshMatch() {
    var s = session.settings, players = [];
    for (var i = 0; i < s.players; i++) players.push({ easy: s.easy[i] && !(s.solo && i === 1) }); // the computer has levels of its own
    return Engine.createMatch({
      mode: s.mode, blocks: s.blocks, own: s.own, choices: s.choices, players: players, seed: net ? net.seed : newSeed(), skills: skillsOn(s),
      handling: s.handling || (s.kind === 'touch' ? { das: 12, arr: 3 } : { das: 10, arr: 2 })
    });
  }

  function skillsOn(s) { return s.skills !== false && s.goodies !== false; }
  function together(s) { return gameOf((s || session.settings).mode).together; }

  var keyLabels = {};
  function keyLabel(code) {
    if (code.indexOf('Key') === 0) return keyLabels[code] || code.slice(3);
    if (code.indexOf('Digit') === 0) return code.slice(5);
    if (KEY_WORDS[code]) return KEY_WORDS[code];
    if (code.indexOf('Numpad') === 0) return 'Num ' + code.slice(6);
    return code;
  }
  function readLayoutMap() {
    try {
      if (!navigator.keyboard || !navigator.keyboard.getLayoutMap) return;
      navigator.keyboard.getLayoutMap().then(function (map) {
        map.forEach(function (label, code) {
          if (/^[a-z]$/i.test(label)) keyLabels[code] = label.toUpperCase();
        });
        if (session) session.mods.forEach(labelKeys);
      }).catch(function () {});
    } catch (e) { /* not allowed in this frame */ }
  }

  var HINTS = [['USE', 'box', 'Item'], ['TURNL', 'turnl', 'Turn'], ['TURN', 'turn', 'Turn'], ['SLAM', 'slam', 'Slam'], ['LEFT', 'left', 'Left'],
    ['SOFT', 'down', 'Down'], ['RIGHT', 'right', 'Right']];

  function labelKeys(mod) {
    if (!mod.chips.length) return;
    var s = session.settings;
    var set = Input.keysFor(s.players, s.keys)[mod.p];
    var spare = Input.keyMap(s.players, s.keys).Space;
    mod.chips.forEach(function (chip) {
      var code = set[chip.name], label = chip.label;
      var key = keyLabel(code);
      // Space helps player 1 in a two-player game, until somebody gives it another job
      var space = chip.name === 'SLAM' && code !== 'Space' && !!spare && spare.p === mod.p && spare.action === ACT.SLAM;
      var want = code + '|' + key + (space ? '+Space' : '');
      if (label.getAttribute('data-key') === want) return;
      label.setAttribute('data-key', want);
      label.textContent = '';
      var arrow = /^Arrow(Up|Down|Left|Right)$/.exec(code);
      if (arrow) svg(label, icon(arrow[1] === 'Up' ? 'down' : arrow[1].toLowerCase(), 18)).classList.toggle('flipy', arrow[1] === 'Up');
      else el('b', key.length > 2 ? 'long' : '', label, key);
      if (space) el('small', '', label, 'Space');
    });
  }

  // one player: who they are, what comes next, the pocket and the buttons. Their window is part of it,
  // except in Together, where everybody shares one window.
  function buildModule(p) {
    var s = session.settings;
    var root = el('div', 'mod p' + p + (s.solo && p === 1 ? ' cpu' : ''), $('mods'));
    var mod = { p: p, root: root, cache: {}, chips: [], buttons: {}, ready: false, resets: [] };

    mod.head = el('div', 'head', root);
    svg(mod.head, Art.symbol(p, 26)).classList.add('badge');
    mod.face = el('span', 'portrait', mod.head);
    if (Cast) mod.face.innerHTML = Cast.portrait(s.cast[p], 'idle');
    var text = el('div', 'htext', mod.head);
    var r1 = el('div', 'r1', text), r2 = el('div', 'r2', text);
    mod.rows = [text, r1, r2];
    el('b', 'name', r1, who(p));
    var score = el('span', 'points', r2);
    el('small', '', score, 'Score ');
    mod.score = el('b', '', score, '0');
    mod.level = el('span', 'level', r2);
    el('small', 'lv-long', mod.level, 'Level ');
    el('small', 'lv-short', mod.level, 'Lv ');
    mod.levelNum = el('b', '', mod.level, '1');
    el('b', 'faster', mod.level, 'Faster!');
    mod.r1 = r1;
    mod.r2 = r2;
    mod.stats = [score, mod.level];
    // narrow boards have no room in the head: score and level move above the arrows
    mod.tally = el('div', 'tally', root);
    mod.tally.hidden = true;
    // two people against each other: the other one's score too, for who sits across
    if (s.players === 2 && !s.solo && !together()) {
      mod.rival = el('span', 'rival', r2);
      svg(mod.rival, Art.symbol(1 - p, 15)).classList.add('badge', 'from' + (1 - p));
      mod.rivalScore = el('b', '', mod.rival, '0');
      mod.stats.push(mod.rival);
    }
    // one person alone: the best score to beat
    if (s.players === 1 && !together() && !s.solo) {
      mod.best = el('span', 'mybest', r2);
      svg(mod.best, Art.icon('trophy', 16));
      mod.bestNum = el('b', '', mod.best, '0');
    }
    if (s.players > 2 && !together()) {
      mod.tgt = el('div', 'tgt', r2);
      svg(mod.tgt, Art.icon('target', 15));
      mod.tgtSym = el('span', 'tgtsym', mod.tgt);
    }

    mod.nextCanvas = el('canvas', 'next', root);
    mod.nextCanvas.setAttribute('aria-hidden', 'true');
    mod.nextArt = Art.createNext(mod.nextCanvas);

    if (!together()) buildScreen(mod);
    if (skillsOn(s)) buildPocket(mod);

    if (s.kind === 'touch') buildControls(mod);
    else {
      mod.hints = el('div', 'hints' + (skillsOn(s) ? '' : ' noitem'), root);
      HINTS.forEach(function (h) {
        if (h[0] === 'USE' && !skillsOn(s)) return;
        var cap = el('div', 'cap k-' + h[0].toLowerCase(), mod.hints);
        var label = el('span', 'key', cap);
        var what = el('span', 'what', cap);
        var pic = svg(what, icon(h[1], 13));
        var word = el('span', 'word', what, h[2]);
        mod.chips.push({ name: h[0], node: cap, label: label, pic: pic, word: word, action: ACT[h[0]] });
      });
    }
    return mod;
  }

  // a window: awning, board, shutter and sill. `mod` is a player, or the shared window of Together.
  function buildScreen(mod) {
    var s = session.settings, p = mod.p, root = mod.root;
    mod.awning = el('div', 'awning', root);
    mod.awnPic = el('div', 'awnpic', mod.awning);
    mod.sillPet = el('div', 'sillpet', mod.awning);
    mod.sillPet.setAttribute('aria-hidden', 'true');
    // only shown when the head had no room left for the symbol
    if (!together()) svg(mod.awning, Art.symbol(p, 14)).classList.add('badge', 'awnsym');
    mod.coming = el('div', 'coming', mod.awning);
    atMechanics(s.mode, 'awning', mod);

    mod.win = el('div', 'win', root);
    mod.canvas = el('canvas', 'board', mod.win);
    mod.canvas.setAttribute('role', 'img');
    ariaLabel(mod.canvas, together() ? windowName(s.mode) : who(p) + '’s board');
    mod.board = Art.createBoard(mod.canvas, together() ? session.cols : COLS);
    atMechanics(s.mode, 'inWindow', mod);
    nameTag(mod.win, s.mode);
    mod.count = el('div', 'count', mod.win);
    mod.count.hidden = true;
    if (!together()) buildWaiting(mod);
    mod.shutter = el('div', 'shutter', mod.win);
    mod.shutterText = el('div', 'shutter-text', mod.shutter);
    mod.sill = el('div', 'sill', root);
    session.screens.push(mod);
  }

  // the window a player plays in
  // which game this is, for as long as it is played; games that share a card: its name and the picture of the one
  function nameTag(parent, mode) {
    var way = MODES.filter(function (m) { return m.sign && (m.id === mode || m.team === mode); })[0];
    var tag = el('div', 'gametag', parent, way ? RowdyCards.cards.games.shared : gameOf(mode).name);
    if (way) el('span', '', tag).innerHTML = way.sign();
  }

  function screenOf(p) { return session.screens[together() ? 0 : p]; }

  function buildBar() {
    var bar = $('bar');
    bar.textContent = '';
    function mk(cls, icon, label, fn) {
      var b = button('btn ' + cls, bar);
      if (icon) svg(b, Art.icon(icon, 22));
      if (label) el('span', 'label', b, label);
      onPress(b, fn);
      return b;
    }
    session.backButton = mk('back', 'home', 'Home', goHome);
    ariaLabel(session.backButton, 'Home');
    session.startButton = mk('ink start', 'play', 'Start now', function () { if (ui.screen === 'ready' && !ui.paused) startCountdown(); });
    session.pauseButton = mk('icon pause-b', 'pause', '', function () { if (ui.paused) resume(); else pause('user'); });
    ariaLabel(session.pauseButton, 'Pause');
    el('span', 'spacer', bar);
    session.soundButton = mk('icon sound-b', null, '', toggleSound);
  }

  // straight home when nothing would be lost, else ask first
  function goHome() {
    if (ui.screen === 'ready') return quit();
    if (ui.screen === 'matchEnd') return;
    var running = !ui.paused;
    if (running) pause('user');
    uiAsk('quit', running, 'user');
    renderChrome();
  }

  function placeFor(round) {
    var t = session.settings.theme;
    if (t !== 'tour') return t;
    var open = PLACES.filter(function (p) { return !lockOf('place', p.id); });
    return (open.length ? open : PLACES)[(round - 1) % (open.length || PLACES.length)].id;
  }

  function paintAwning(mod) {
    var a = mod.awnSize;
    if (!a) return;
    mod.awnPic.innerHTML = Art.awning(mod.p, a.w, a.h);
  }

  // a new place changes colours and pictures only: nothing moves, so nothing pauses
  function paintPlace() {
    if (!applyLook() && $('backdrop').getAttribute('data-place') === session.place) return;
    $('backdrop').setAttribute('data-place', session.place);
    $('backdrop').innerHTML = Scenes ? Scenes.backdrop(session.place) : '';
    session.screens.forEach(function (mod) {
      paintAwning(mod);
      if (Scenes) mod.sillPet.innerHTML = Scenes.pet(session.place);
    });
    forgetDrawn();
  }

  // draw everything again
  function forgetDrawn() {
    session.mods.concat(session.screens).forEach(function (mod) { mod.cache = {}; mod.dirty = true; });
  }

  function makeInput() {
    var s = session.settings;
    session.input = Input.create({ players: s.players, kind: s.kind, keys: s.keys });
    session.input.attachKeys(window, { onKey: onKey });
  }

  function rebind() {
    session.input.detach();
    makeInput();
    session.mods.forEach(function (mod) { mod.cache = {}; labelKeys(mod); });
    renderChrome();
    render(performance.now());
  }

  function openStage(s) {
    if (s.own) ownUse(s.own);
    closeStage();
    session = {
      settings: s, input: null, wins: [], scores: [], mods: [], screens: [], cols: COLS, keyUse: [], tap: [], match: null, flights: [], ready: [], versus: false, skits: Math.floor(Math.random() * 4), skitUntil: 0, lastHit: {}, brain: {}, round: 0, place: null,
      best: readBest(scoreKey(s.mode, peopleOf(s))), top: null, message: null, lastSaid: -10000
    };
    session.place = placeFor(1);
    for (var i = 0; i < s.players; i++) { session.wins.push(0); session.scores.push(0); session.ready.push(false); }
    show($('setup'), false);
    show($('stage'), true);
    $('stage').className = 'kind-' + s.kind + ' mode-' + s.mode + (s.players === 1 && !s.solo && !together() ? ' alone' : '');
    $('backdrop').removeAttribute('data-place');
    applyLook();
    buildBar();
    session.cheer = el('div', '', null);
    session.cheer.id = 'cheer';
    session.cheer.setAttribute('aria-hidden', 'true');
    $('stage').insertBefore(session.cheer, $('mods'));
    for (var p = 0; p < s.players; p++) session.mods.push(buildModule(p));
    if (together()) {
      session.cols = Engine.createMatch({ mode: s.mode, players: s.players, seed: 1 }).shared.cols;
      var shared = { p: 0, root: el('div', 'mod shared', $('mods')), cache: {}, chips: [] };
      buildScreen(shared);
    }
    paintPlace();
    makeInput();
    renderTools();
  }

  function closeStage() {
    if (!session) return;
    if (Music) Music.stop();
    session.input.detach();
    session.skitUntil = 0;
    show($('skit'), false);
    $('mods').textContent = '';
    clearLosses();
    $('bar').textContent = '';
    $('backdrop').textContent = '';
    session.cheer.remove();
    Art.setLevel(0);
    show($('toast'), false);
    if (fx) fx.clear();
    session = null;
    layout = null;
  }

  function clearLosses() { [].forEach.call($('stage').querySelectorAll('.loss'), function (n) { n.remove(); }); }

  function newRound() {
    clearLosses();
    if (net && !net.seat) net.seed = newSeed();
    session.match = freshMatch();
    session.keyUse = [];
    session.tap = [];
    Art.setLevel(0);
    session.flights = [];
    session.fasterUntil = 0;
    session.round++;
    session.place = placeFor(session.round);
    if (fx) fx.clear();
    forgetDrawn();
    session.screens.forEach(function (mod) {
      mod.squeezeUntil = 0;
      if (mod.squeeze) mod.squeeze.hidden = true;
    });
    paintPlace();
    shareRound();
  }

  function startStage() {
    var s = copy(settings);
    if (oneNoCpu()) { s.solo = false; s.players = 1; if (!gameOf(s.mode).alone) s.mode = firstGame('alone'); }
    openStage(s);
    newRound();
    uiCarryOn();
    setScreen('ready');
    blurFocus();
    relayout(true);
    if (s.kind === 'keys' && !document.hasFocus()) pause('focus');
  }

  // Start: nobody is asked whether they are ready, the confetti flies and the countdown comes
  function startMatch() {
    startStage();
    if (layout && !layout.ok) return; // turn the screen first: the ready window waits for that
    startCountdown();
    if (!playVersus()) celebrate();
    relayout(true);
  }

  function quit() {
    closeSheet();
    leaveNet();
    closeStage();
    show($('stage'), false);
    show($('veil'), false);
    show($('tooSmall'), false);
    show($('setup'), true);
    uiClosed();
    renderSetup();
    renderMusic();
    $(wayButton()).focus({ preventScroll: true });
  }

  function restartMatch() {
    if (isGuest()) return; // only the starter deals
    stopSkit();
    session.wins = session.wins.map(function () { return 0; });
    session.scores = session.scores.map(function () { return 0; });
    session.top = null;
    uiCarryOn();
    newRound();
    startCountdown();
  }
