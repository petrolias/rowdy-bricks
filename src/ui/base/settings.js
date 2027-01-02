/* what the players chose, how it is saved, the theme and the cast in use */

  /* ---------- settings ---------- */

  // a first visit: one player against the easy computer, Battle, Bricks, City block
  // the game marked for somebody new: the first one the cards show (src/ui/cards/cards.json)
  var newcomer = RowdyCards.cards.games.order.filter(function (id) { return MODES.some(function (m) { return m.id === id && m.rivals; }); })[0] || firstGame('rivals');
  var settings = {
    v: 3, players: 2, solo: true, cpu: 'easy', kind: 'keys', mode: newcomer, rival: newcomer, blocks: Engine.BLOCK_SETS[Engine.BLOCK_SETS.length - 1].id, rounds: 1, easy: [false, false, false, false], arr: null, muted: false,
    theme: PLACES[0].id, music: true, nexts: 2, skits: true, padMaps: null, padSeats: null, lang: null, skills: true, cast: CAST_IDS.slice(0, 4), keys: null, pads: null,
    choices: {}, last: null, team: {}, variant: {}
  };
  var chosen = { kind: false, rounds: true };

  function validTheme(id) { return id === 'tour' || PLACES.some(function (s) { return s.id === id; }); }
  function validCast(list) {
    return Array.isArray(list) && list.length === 4 && list.every(function (id, i) {
      return CAST_IDS.indexOf(id) >= 0 && list.indexOf(id) === i;
    });
  }

  function takeSettings(data) {
    if (!data || typeof data !== 'object') return;
    if ([2, 3, 4].indexOf(data.players) >= 0) settings.players = data.players;
    if (data.cpu === 'none' || window.RowdyBot.LEVELS.indexOf(data.cpu) >= 0) settings.cpu = data.cpu;
    if (typeof data.solo === 'boolean') settings.solo = data.solo;
    else if ([2, 3, 4].indexOf(data.players) >= 0) settings.solo = false;
    if (settings.players !== 2) settings.solo = false;
    if (data.kind === 'keys' || data.kind === 'touch') { settings.kind = data.kind; chosen.kind = true; }
    if (Engine.MODES.indexOf(data.mode) >= 0) settings.mode = data.mode;
    // the game last played with others; whoever was not alone last has it in mode
    var rival = !(settings.solo && settings.cpu === 'none') ? settings.mode : data.rival;
    if (Engine.MODES.indexOf(rival) >= 0) settings.rival = rival;
    if (data.team && typeof data.team === 'object') settings.team = copy(data.team); // which cards stand on Together
    if (data.variant && typeof data.variant === 'object') settings.variant = copy(data.variant); // and on which of their ways
    // 'plain' and 'all' are what was saved before the sets had ids
    // "Play again" names no set of its own: it takes the chosen one, when there still is one
    var mine = data.blocks === 'own' && data.own ? keptSet(data.own) : null;
    if (mine && ownUse(mine)) { settings.blocks = 'own'; settings.own = copy(mine); }
    else if (data.blocks === 'own' ? settings.own : data.blocks === 'plain' || data.blocks === 'all' || data.blocks === Engine.setId(data.blocks)) settings.blocks = Engine.setId(data.blocks);
    if ([1, 2, 3, 5].indexOf(data.rounds) >= 0) settings.rounds = data.rounds;
    if (Array.isArray(data.easy)) settings.easy = [0, 1, 2, 3].map(function (i) { return data.easy[i] === true; });
    if (data.arr === null || data.arr === 'row' || data.arr === 'facing' || data.arr === 'grid') settings.arr = data.arr;
    // version 1 called the two arrangements "seating"
    else if (data.seating === 'face') settings.arr = 'facing';
    else if (data.seating === 'side') settings.arr = 'row';
    if (typeof data.muted === 'boolean') settings.muted = data.muted;
    if (validTheme(data.theme)) settings.theme = data.theme;
    if (typeof data.music === 'boolean') settings.music = data.music;
    if (typeof data.lang === 'string') settings.lang = data.lang;
    if (data.padMaps) settings.padMaps = Input.cleanPadMaps(data.padMaps);
    if (data.padSeats) settings.padSeats = Input.cleanPadSeats(data.padSeats);
    if (data.choices && typeof data.choices === 'object') settings.choices = copy(data.choices); // the engine ignores what it does not offer
    if (data.last && typeof data.last === 'object') settings.last = copy(data.last); // checked when it is used
    if (validCast(data.cast)) settings.cast = data.cast.slice();
    if (data.keys && typeof data.keys === 'object') settings.keys = Input.cleanSets(data.keys);
    if (Array.isArray(data.pads)) settings.pads = [0, 1, 2, 3].map(function (i) { return cleanPad(data.pads[i]); });
  }

  function loadSettings() {
    try {
      var data = JSON.parse(window.localStorage.getItem(STORE));
      if (data) {
        takeSettings(data);
        chosen.kind = chosen.kind && data.kindChosen !== false;
      }
    } catch (e) { /* storage is not available here */ }
    settings.rounds = 1; // one round: the last one in the window wins
  }

  function saveSettings() {
    if (!(settings.solo && settings.cpu === 'none')) settings.rival = settings.mode; // a game alone does not replace it
    try {
      window.localStorage.setItem(STORE, JSON.stringify(Object.assign({ kindChosen: chosen.kind }, settings)));
    } catch (e) { /* storage is not available here */ }
  }

  function readBest(mode) {
    try {
      var n = JSON.parse(window.localStorage.getItem(BEST))[mode];
      return typeof n === 'number' && n > 0 ? Math.floor(n) : 0;
    } catch (e) { return 0; }
  }
  function writeBest(mode, n) {
    try {
      var all = null;
      try { all = JSON.parse(window.localStorage.getItem(BEST)); } catch (e) { /* start again */ }
      if (!all || typeof all !== 'object') all = {};
      all[mode] = n;
      window.localStorage.setItem(BEST, JSON.stringify(all));
    } catch (e2) { /* storage is not available here */ }
  }

  /* ---------- the place and the people ---------- */

  var shownPlace = null, shownCast = '';
  var TOKENS = [['--wall', 'wall'], ['--wall-deep', 'wallLine'], ['--wall-ink', 'wallInk'], ['--ink', 'ink'], ['--day', 'boardA'],
    ['--day-b', 'boardB'], ['--shutter', 'shutterA'], ['--shutter-b', 'shutterB'], ['--card', 'junk'], ['--button', 'button'],
    ['--button-ink', 'buttonInk'], ['--chosen', 'chosen'], ['--chosen-ink', 'chosenInk']];

  function currentPlace() {
    if (session) return session.place;
    return settings.theme === 'tour' ? PLACES[0].id : settings.theme;
  }

  // colours, drawing and people; true when anything changed
  function applyLook() {
    var id = currentPlace(), cast = castOf(), key = cast.join(',');
    if (id === shownPlace && key === shownCast) return false;
    shownPlace = id; shownCast = key;
    var root = document.documentElement.style;
    if (Scenes) {
      var t = Scenes.tokens(id);
      TOKENS.forEach(function (pair) { if (t[pair[1]]) root.setProperty(pair[0], t[pair[1]]); });
      root.setProperty('--title-shadow', t.dark ? t.ink : t.button);
      root.setProperty('--brick', 'url("data:image/svg+xml,' + encodeURIComponent(
        "<svg xmlns='http://www.w3.org/2000/svg' width='120' height='64'><path d='M8 16h30M70 16h18M40 48h24M96 48h20' stroke='" +
        t.wallLine + "' stroke-width='4' stroke-linecap='round'/></svg>") + '")');
    }
    if (typeof Art.setTheme === 'function') Art.setTheme(id);
    if (typeof Art.setCast === 'function') Art.setCast(cast.slice());
    if (Cast) cast.forEach(function (c, p) {
      var who_ = Cast.get(c);
      root.setProperty('--c' + p, who_.color);
      root.setProperty('--on' + p, who_.ink);
    });
    return true;
  }

  /* ---------- state ---------- */

  var session = null;          // everything that belongs to one open stage
  var layout = null;
  var fx = null;
