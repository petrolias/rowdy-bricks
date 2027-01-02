/* Home and the road into a match: which view is up, and what each button on them does */

  /* ================= home ================= */

  // -1 is Home; 0 to 2 are the cards: who, where, game and blocks
  var view = { step: -1, tab: null, key: '' };

  function ruleOf(mode) { return mode.rule; }
  function screenSize() { return { w: window.innerWidth, h: window.innerHeight }; }
  function longSide() { var sc = window.screen || {}; return Math.max(sc.width || 0, sc.height || 0); }
  function playersShown() { return settings.solo ? 1 : settings.players; }
  // one person with no computer gets the games that can be played alone;
  // everybody else, also against the computer, gets them all
  function oneNoCpu() { return settings.solo && settings.cpu === 'none'; }
  function gamesNow() {
    if (oneNoCpu()) return MODES.filter(function (m) { return m.alone; });
    return MODES;
  }


  function cardsNow() { return [0, 1, 2]; }

  function go(step) {
    view.step = step;
    view.tab = null;
    view.key = '';
    if (step < 0) restartHome();
    renderSetup();
    renderMusic();
    $('setup').scrollTop = 0;
    // the place or the neighbour chosen last time is on screen, however long the list
    var place = step >= 0 && $('step').querySelector('.pick[data-place][aria-pressed=true], .one-faces .mine');
    if (place) place.scrollIntoView({ block: 'nearest' });
    var mark = step < 0 ? $('home').querySelector('[data-middle]') || $(wayButton()) : $('step').querySelector('.forward'); // Enter goes on with what is marked
    if (mark) mark.focus({ preventScroll: true });
  }

  // the card of Home that matches the last choices
  function wayNow() { return !settings.solo ? 'party' : settings.cpu === 'none' ? 'one' : 'cpu'; }
  function wayButton() { return { one: 'waySolo', cpu: 'wayCpu', party: 'wayParty' }[wayNow()]; }

  // a card of Home was tapped: it settles who plays, the three cards ask the rest
  function play(way) {
    Sound.unlock();
    Sound.play('ready');
    settings.solo = way !== 'party';
    if (way === 'one') {
      settings.cpu = 'none';
      if (!gamesNow().some(function (m) { return m.id === settings.mode; })) settings.mode = firstGame('alone');
    } else {
      if (way === 'cpu' && settings.cpu === 'none') settings.cpu = 'easy';
      if (way === 'cpu') settings.players = 2; // you and the computer
      if (way === 'party') settings.players = Math.max(2, settings.players);
      settings.mode = settings.rival; // the game last played with others
    }
    saveSettings();
    go(0);
  }

  // Start on the last card
  function playNow() {
    Sound.unlock();
    if (!gamesNow().some(function (m) { return m.id === settings.mode; })) settings.mode = oneNoCpu() ? firstGame('alone') : settings.rival;
    settings.last = lastChoices();
    saveSettings();
    view.step = -1;
    view.key = '';
    restartHome();
    startMatch();
  }

  // what a match was started with, so that Home can start the same one again
  function lastChoices() {
    return copy({
      solo: settings.solo, cpu: settings.cpu, players: settings.players, mode: settings.mode, blocks: settings.blocks,
      theme: settings.theme, cast: settings.cast, easy: settings.easy, choices: settings.choices
    });
  }
  function playAgain() {
    var last = settings.last;
    takeSettings(last);
    settings.solo = last.solo; // one person alone is kept, however many played before
    Sound.unlock();
    Sound.play('ready');
    playNow();
  }

  function buildSetup() {
    var icons = document.querySelectorAll('#setup [data-icon]');
    for (var i = 0; i < icons.length; i++) icons[i].innerHTML = icon(icons[i].getAttribute('data-icon'), 22);
    drawHomePictures();
    ['one', 'cpu', 'party'].forEach(function (way) {
      $({ one: 'waySolo', cpu: 'wayCpu', party: 'wayParty' }[way]).addEventListener('click', function () { if (ui.screen === 'setup') play(way); });
    });
    $('playAgain').addEventListener('click', function () { if (ui.screen === 'setup') playAgain(); });
    show($('openFriends'), canFriends());
    $('openFriends').addEventListener('click', function () { Sound.unlock(); openFriends(); });
    $('back').addEventListener('click', function () { go(view.step - 1); });
    $('openHow').addEventListener('click', function () { Sound.unlock(); openHow(null, this); });
    $('openScores').addEventListener('click', function () { Sound.unlock(); openScores(this); });
    $('openSettings').addEventListener('click', function () { Sound.unlock(); openSettings(); });
    $('openInfo').addEventListener('click', function () { Sound.unlock(); openInfo(this); });
    $('facade').addEventListener('click', wake);
    arrangeHome();
    window.addEventListener('resize', arrangeHome);
    setInterval(stir, 2600);
    $('step').addEventListener('change', onSeatOption);
    // nor may the second tap of a double click, when the first one brought another card under the finger
    var tappedAt;
    $('setup').addEventListener('click', function (e) {
      if (e.detail > 1 && view.step !== tappedAt) { e.stopPropagation(); e.preventDefault(); }
      else if (e.detail <= 1) tappedAt = view.step;
    }, true);
    // a held key must not run through every card
    $('setup').addEventListener('keydown', function (e) { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });
    window.addEventListener('keydown', function (e) {
      if (e.code === 'Escape' && ui.screen === 'setup' && !sheet && view.step >= 0) { e.preventDefault(); go(view.step - 1); }
    });
  }

  // called whenever something on Home or on the cards may have changed
  function renderSetup() {
    applyLook();
    var home = view.step < 0;
    show($('home'), home);
    show($('cards'), !home);
    if (home) {
      var look = shownPlace + '|' + shownCast + '|' + settings.players;
      if (changed('facade', look)) $('facade').innerHTML = Art.facade(settings.players);
      if (changed('ways', settings.cast.join())) drawWays();
      drawAgain();
      arrangeHome(); // Play again may have come or gone
    } else renderCard();
    renderTools();
  }

  var setupKey = {};
  function changed(name, key) {
    if (setupKey[name] === key) return false;
    setupKey[name] = key;
    return true;
  }
