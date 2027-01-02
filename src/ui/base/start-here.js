/* what everything below shares: the other modules, words, small helpers.
   All files in this folder are joined in order into ONE function (see build.mjs), so they see each other's names. */

  /* ================= the page ================= */

  var Layout = window.RowdyLayout, solveLayout = Layout.solveLayout, fitState = Layout.fitState, cleanPad = Layout.cleanPad, seats = Layout.seats,
    rect = Layout.rect, clamp = Layout.clamp, COLS = Layout.COLS, ROWS = Layout.ROWS, FRAME = Layout.FRAME, SLOTS = Layout.SLOTS;
  var Engine = window.RowdyEngine, Art = window.RowdyArt, Sound = window.RowdySound, Input = window.RowdyInput;
  var Cast = typeof window.RowdyCast === 'object' ? window.RowdyCast : null;
  var Scenes = typeof window.RowdyScenes === 'object' ? window.RowdyScenes : null;
  var ACT = Input.ACTION;
  var TESTING = window.__ROWDY_TEST__ === true;
  var errors = [];
  // the look of cards and buttons (styles/01-frames.css); the retro one, to try, wins over the usual one
  var cardLook = RowdyFlags.get('demoCardsRetro') ? 'cards-retro' : RowdyFlags.get('featureCardsRelief') ? 'cards-relief' : '';
  if (cardLook) document.documentElement.classList.add(cardLook);
  window.addEventListener('error', function (e) { errors.push(String(e.message)); });
  window.addEventListener('unhandledrejection', function (e) { errors.push(String(e.reason)); });

  var STORE = 'rowdy.v1';
  var STEP = 1000 / 60;
  var COUNT = [['3', 700], ['2', 700], ['1', 700], ['Shove!', 500]];
  var FLIGHT_MS = 450;
  // What can be played and won: from balance.json (Engine) and from the look of each folder. No screen names one.
  var Looks = window.RowdyLooks;
  var MODES = Engine.GAMES.map(function (game) {
    var look = Looks.mode[game.id];
    return {
      id: game.id, name: game.name, rule: look.rule, more: look.more, shortRule: look.shortRule, picture: look.picture, oldScores: look.oldScores || {}, sign: look.sign,
      stars: game.stars, team: game.team, variantOf: game.variantOf, mechanics: game.mechanics, skills: game.skills,
      choices: game.choices.map(function (c) {
        var by = Looks.mechanic[c.mechanic];
        return { key: c.key, pick: c.pick, first: c.first, label: by.choices[c.key], sign: by.signs[c.key], unit: (by.units || {})[c.key] || '', track: (by.track || []).indexOf(c.key) >= 0 };
      }),
      alone: game.players[0] === 1 && !game.board, // one person can play it, with no rival
      rivals: game.players[0] > 1,       // only against somebody
      together: game.board               // everybody shares one window
    };
  });
  function gameOf(id) { return MODES.filter(function (m) { return m.id === id; })[0]; }
  function firstGame(kind) { return (MODES.filter(function (m) { return m[kind]; })[0] || MODES[0]).id; }
  // the looks of the mechanics a game type is made of
  function mechanicLooks(mode) {
    return gameOf(mode).mechanics.map(function (id) { return Looks.mechanic[id]; }).filter(Boolean);
  }
  // the skills some game type uses, in their order
  var SKILLS = Engine.SKILLS.filter(function (s) { return s.games.length; });
  function skillOf(id) { return SKILLS.filter(function (s) { return s.id === id; })[0]; }
  var BEST = 'rowdy.best';
  var PLACES = Scenes ? Scenes.LIST : [];
  var CAST_IDS = Cast ? Cast.LIST.map(function (c) { return c.id; }) : [];
  var ARR_NAMES = { row: 'side by side', facing: 'face to face', grid: 'in two rows' };
  var COUNT_WORDS = { 2: 'Two', 3: 'Three', 4: 'Four' };

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) words(e, text);
    if (parent) parent.appendChild(e);
    return e;
  }
  function button(cls, parent, text) {
    var b = el('button', cls, parent, text);
    b.type = 'button';
    return b;
  }
  // svg strings from our own art file only
  function svg(parent, markup) {
    var s = el('span', 'svg', parent);
    s.innerHTML = markup;
    return s;
  }
  // every word on the page goes through here: the code speaks English, Lang turns it into the player's language
  var Lang = window.RowdyLang || { tr: function (t) { return t; }, current: function () { return 'en'; }, list: function () { return []; }, set: function () {}, guess: function () { return 'en'; } };
  function words(node, text) {
    node.textContent = Lang.tr(String(text));
    if (node.firstChild) node.firstChild.english = String(text);
  }
  function setText(node, text) { if (node.textContent !== Lang.tr(text)) words(node, text); }
  // one press of a button: a finger, a mouse or Enter, never twice. A finger on the stage sends no click
  function onPress(b, fn) {
    var id = null;
    b.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      id = e.pointerId;
      b.classList.add('down');
      Sound.unlock();
    });
    b.addEventListener('pointerup', function (e) {
      if (id !== e.pointerId) return;
      id = null;
      b.classList.remove('down');
      // a mouse click leaves the focus behind, and Enter or Space are slam keys
      b.blur();
      var r = b.getBoundingClientRect();
      if (e.clientX >= r.left - 8 && e.clientX <= r.right + 8 && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8) fn();
    });
    b.addEventListener('pointercancel', function () { id = null; b.classList.remove('down'); });
    // a click with no pointer behind it came from Enter or Space
    b.addEventListener('click', function (e) { if (e.detail === 0) { Sound.unlock(); fn(); } });
  }

  function ariaLabel(node, text) { node.englishLabel = text; node.setAttribute('aria-label', Lang.tr(text)); }
  function hoverText(node, text) { node.englishTitle = text; node.title = Lang.tr(text); }

  // remembers the English of what shell.html says, once, and says everything again in the chosen language
  function relang() {
    var walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null), n;
    while ((n = walk.nextNode())) {
      if (n.nodeType === 3) {
        if (n.parentNode.nodeName === 'SCRIPT' || n.parentNode.nodeName === 'STYLE') continue;
        if (n.english === undefined && n.nodeValue.trim()) n.english = n.nodeValue;
        if (n.english !== undefined) n.nodeValue = Lang.tr(n.english);
      } else {
        if (n.englishLabel === undefined && n.hasAttribute('aria-label')) n.englishLabel = n.getAttribute('aria-label');
        if (n.englishLabel !== undefined) n.setAttribute('aria-label', Lang.tr(n.englishLabel));
        if (n.englishTitle !== undefined) hoverText(n, Lang.tr(n.englishTitle));
      }
    }
    document.documentElement.lang = Lang.current();
  }
  function setClass(node, name, on) { if (node.classList.contains(name) !== on) node.classList.toggle(name, on); }
  function show(node, on) { if (node.hidden === on) node.hidden = !on; }
  function place(node, r) {
    var s = node.style;
    s.left = r.x + 'px'; s.top = r.y + 'px'; s.width = r.w + 'px'; s.height = r.h + 'px';
  }
  function copy(v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }
  function castOf() { return (session ? session.settings : settings).cast; }
  function who(p) { return Cast ? Cast.get(castOf()[p]).name : Art.PLAYERS[p].name; }
  function points(n) { return Math.floor(n || 0).toLocaleString('en-US'); }
  // icons that an older drawing file does not have yet come out empty, never as an error
  function icon(name, size) {
    try { return Art.icon(name, size) || ''; } catch (e) { return ''; }
  }
  function ordinal(n) { return n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'); }
