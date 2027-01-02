/* the three cards after Play: who, where, and the last one with the game, the blocks and Start */

  /* ================= the cards ================= */

  var ASK = ['Who plays?', 'Where?', 'Which game?'];

  function renderCard() {
    var step = view.step, box = $('step');
    var key = [step, view.tab, settings.players, settings.solo, settings.cast.join(), settings.easy.join(), settings.cpu, settings.theme,
      settings.mode, settings.blocks, newSetAt, JSON.stringify(settings.own), JSON.stringify(settings.choices), settings.kind,
      // not the height itself: a phone hides its browser bar while you scroll, and the card must not be built again
      window.innerWidth, screenName(), step === 0 ? crowdState() : '', Lang.current()].join('|');
    if (view.key === key) return;
    view.key = key;
    // keep the finger's place when the card is drawn again
    var at = box.contains(document.activeElement) ? document.activeElement.getAttribute('data-at') : null;
    var was = box.querySelector('.places, .one-faces'), scrolled = was && was.getAttribute('data-group'), top = was ? was.scrollTop : 0;
    box.textContent = '';
    box.className = 'step' + step;
    $('cards').classList.toggle('fixedtop', step === 1 || (step === 0 && oneNoCpu())); // on Where? and with one player only the list scrolls
    setText($('ask'), ASK[step]);
    $('ask').classList.toggle('sr', step > 0 || oneNoCpu()); // the themes, the faces and the games need the room
    var said = document.querySelector('.cardtop > .top-note'); // a module's note belongs to one card only
    if (said) said.remove();
    var dots = $('dots');
    dots.textContent = '';
    var cards = cardsNow();
    // a dot opens its card
    RowdyParts.dots(dots, cards.length, cards.indexOf(step), function (i) {
      if (cards[i] === view.step) return;
      Sound.unlock();
      Sound.play('ready');
      go(cards[i]);
    });
    [].forEach.call(dots.children, function (b, i) { ariaLabel(b, ASK[cards[i]]); });
    ariaLabel(dots, 'Question ' + (cards.indexOf(step) + 1) + ' of ' + cards.length);
    [whoCard, whereCard, lastCard][step](box);
    var list = box.querySelector('.places, .one-faces');
    if (list && list.getAttribute('data-group') === scrolled) list.scrollTop = top;
    if (at) {
      var again = box.querySelector('[data-at="' + at + '"]');
      if (again) again.focus({ preventScroll: true });
    }
  }

  // one big picture that can be chosen
  function pick(parent, at, on, picture, name, fn) {
    var b = button('pick', parent);
    b.setAttribute('data-at', at);
    b.setAttribute('aria-pressed', String(!!on));
    var pic = el('span', 'pic', b);
    pic.innerHTML = picture;
    if (name) el('b', '', b, name);
    b.addEventListener('click', function () { Sound.unlock(); fn(b); });
    return b;
  }

  // the button under a card: Next, and Start on the last one. It stays in sight while the card scrolls
  function forward(box, at, label, fn) {
    var b = button('btn ink big forward', box, label);
    b.id = at;
    b.setAttribute('data-at', at);
    b.addEventListener('click', function () { Sound.unlock(); Sound.play('ready'); fn(); });
    return b;
  }

  function head(p) { return '<span class="head">' + (Cast ? Cast.portrait(settings.cast[p], 'idle') : Art.symbol(p, 40)) + '</span>'; }

  /* ---------- 1. who plays ---------- */

  function setPlayers(n) {
    settings.solo = false;
    settings.players = n;
    saveSettings();
    Sound.play('ready');
    renderSetup();
  }

  // whether everybody's buttons fit on this screen
  function crowdState() {
    var size = screenSize();
    return fitState({ w: size.w, h: size.h, players: oneNoCpu() ? 1 : settings.players, kind: settings.kind, arr: settings.arr,
      safe: safeArea(), item: settings.skills, long: longSide() });
  }

  function crowdNote(box) {
    var state = crowdState();
    if (state !== 'ok') el('p', 'note strong', box, state === 'rotate' ? 'Turn the screen to fit everybody.' : 'This needs a bigger screen.').id = 'crowdNote';
  }

  function whoCard(box) {
    if (oneNoCpu() && Cast) { soloCard(box); return; }
    var many = wayNow() === 'party' ? el('div', 'picks heads', box) : null;
    (many ? [2, 3, 4] : []).forEach(function (n) {
      var heads = '';
      for (var p = 0; p < n; p++) heads += head(p);
      var b = pick(many, 'players' + n, playersShown() === n, heads, String(n), function () { setPlayers(n); });
      b.setAttribute('data-players', n);
      b.classList.add('n' + n);
      ariaLabel(b, n + ' players');
    });
    crowdNote(box);

    var seatsBox = el('div', 'seats live', box);
    seatsBox.id = 'seats';
    var shown = oneNoCpu() ? 1 : settings.players;
    seatsBox.style.setProperty('--n', shown);
    for (var p = 0; p < shown; p++) seatCard(seatsBox, p);

    forward(box, 'next', 'Next', function () { go(1); });
  }

  // one player alone: everybody to choose from, and Easy and Next in reach under them
  function soloCard(box) {
    box.classList.add('one-player');
    crowdNote(box);
    soloFaces(box);
    var foot = el('div', 'one-foot', box);
    // beside Next, as a small picture: the sleepy face of the easy computer
    easyBox(foot, 0).querySelector('span').insertAdjacentHTML('afterbegin', levelFace('easy'));
    forward(foot, 'next', 'Next', function () { go(1); });
  }

  function easyBox(parent, p) {
    var label = el('label', 'easy', parent);
    var input = el('input', '', label);
    input.type = 'checkbox'; input.name = 'easy'; input.value = String(p);
    input.setAttribute('data-at', 'easy' + p);
    input.checked = settings.easy[p];
    ariaLabel(input, 'Easy for ' + who(p));
    el('span', '', label, 'Easy');
    return label;
  }

  function seatCard(parent, p) {
    var computer = settings.solo && p === 1;
    var seat = el('div', 'seat p' + p, parent);
    var card = button('who-card', seat);
    card.setAttribute('data-seat', p);
    card.setAttribute('data-at', 'seat' + p);
    ariaLabel(card, 'Player ' + (p + 1) + ': ' + who(p) + '. Change character');
    card.style.setProperty('--i', p * 2);
    var face = el('span', 'face', card);
    if (Cast) face.innerHTML = Cast.portrait(settings.cast[p], 'idle');
    else svg(face, Art.symbol(p, 40));
    var name = el('span', 'who-name', card);
    svg(name, Art.symbol(p, 14));
    el('b', '', name, who(p));
    // a little hop first, then the others come out
    card.addEventListener('click', function () {
      if (!Cast || calm()) { openPicker(p, card); return; }
      if (face.classList.contains('peek')) return;
      face.innerHTML = Cast.portrait(settings.cast[p], 'happy');
      face.classList.add('peek');
      setTimeout(function () {
        face.classList.remove('peek');
        if (!card.isConnected || sheet || session) return;
        face.innerHTML = Cast.portrait(settings.cast[p], 'idle');
        openPicker(p, card);
      }, 380);
    });
    if (computer) {
      // the robot of Vs Computer; the screen reader still says "Computer"
      var robot = el('span', 'cpu-tag', seat);
      robot.setAttribute('role', 'img');
      robot.innerHTML = homeSvg('0 0 80 80', ROBOT);
      ariaLabel(robot, 'Computer');
      return;
    }
    easyBox(seat, p);
  }

  function onSeatOption(e) {
    if (e.target.name !== 'easy') return;
    settings.easy[Number(e.target.value)] = e.target.checked;
    saveSettings();
    renderSetup();
  }

  /* ---------- 2. where ---------- */

  function placeGroup(id) {
    var found = PLACES.filter(function (s) { return s.id === id; })[0];
    return found && found.group;
  }

  // every group is listed by the name the player reads; one marked abc (countries) also gets the letter bar
  function placesOf(group) {
    var list = PLACES.filter(function (s) { return s.group === group.id; });
    list.sort(function (a, b) { return Lang.tr(a.name).localeCompare(Lang.tr(b.name), Lang.current()); });
    return list;
  }

  function choosePlace(id) {
    settings.theme = id;
    saveSettings();
    applyLook();
    parade(id);
    renderMusic();
    renderSetup();
    var on = document.querySelector('.places .pick[aria-pressed=true]');
    if (!on) return;
    on.classList.remove('hop');
    on.getBoundingClientRect(); // so a second tap hops again
    on.classList.add('hop');
  }

  function whereCard(box) {
    var groups = (Scenes.GROUPS || []).filter(function (g) { return PLACES.some(function (s) { return s.group === g.id; }); });
    if (!view.tab) view.tab = placeGroup(settings.theme) || groups[0].id;
    var tabs = el('div', 'tabs', box);
    tabs.setAttribute('role', 'tablist');
    groups.forEach(function (g) {
      var b = button('btn' + (view.tab === g.id ? ' ink' : ''), tabs, g.name);
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(view.tab === g.id));
      b.setAttribute('data-tab', g.id);
      b.setAttribute('data-at', 'tab' + g.id);
      b.addEventListener('click', function () { view.tab = g.id; renderSetup(); });
    });
    var grid = el('div', 'picks places', box);
    var tour = PLACES.slice(1, 5).map(function (o) { return Scenes.picture(o.id); }).join('');
    var surprise = pick(grid, 'tour', settings.theme === 'tour', tour, 'Surprise', function () { choosePlace('tour'); });
    surprise.setAttribute('data-place', 'tour');
    surprise.classList.add('tour');
    hoverText(surprise, 'A new place every round');
    var tab = groups.filter(function (g) { return g.id === view.tab; })[0];
    grid.setAttribute('data-group', tab.id);
    placesOf(tab).forEach(function (s) {
      var lock = lockOf('place', s.id);
      var b = pick(grid, s.id, settings.theme === s.id, Scenes.picture(s.id), s.name, function () { if (lock) lock.tap(); else choosePlace(s.id); });
      b.setAttribute('data-place', s.id);
      if (lock) lock.dress(b);
    });
    forward(box, 'next', 'Next', function () { go(2); });
    var names = placesOf(tab).map(function (s) { return Lang.tr(s.name); });
    letterBar(box, grid, names, grid.querySelectorAll('.pick:not(.tour)'), box);
    tellModules('places');
  }

  // the letter a name is filed under: Korean by its first consonant, Thai past the vowel written in front
  function letterOf(name) {
    var c = name.replace(/^[\u0E40-\u0E44]/, '').charAt(0), code = c.charCodeAt(0) - 0xAC00;
    if (code >= 0 && code < 11172) return 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.charAt(Math.floor(code / 588));
    var bare = c.normalize('NFD').charAt(0);
    return (c.localeCompare(bare, Lang.current(), { sensitivity: 'base' }) ? c : bare).toLocaleUpperCase(Lang.current());
  }

  // down the right side: a tap or a slide on a letter brings its first place to the top,
  // and the letter we are at is filled in, big beside the finger while it slides
  // box: gets the room for the bar; scroller: what scrolls; names: as the player reads them, in the order of cards;
  // holder: where the bar is put; head: what stays on top of the scroller and hides what goes under it
  function letterBar(box, scroller, names, cards, holder, head) {
    var firsts = [], mine = [], held = null, now = -1;
    function edge() { return head ? head.getBoundingClientRect().bottom : scroller.getBoundingClientRect().top; }
    names.forEach(function (name, i) {
      var letter = letterOf(name);
      if (!firsts.length || firsts[firsts.length - 1].letter !== letter) firsts.push({ letter: letter, card: cards[i] });
      mine.push(firsts.length - 1);
    });
    box.classList.add('lettered');
    var bar = el('div', 'abc', holder);
    bar.setAttribute('aria-hidden', 'true');
    // too many letters for this screen: some show as a dot, and every one still answers the finger
    var every = Math.max(1, Math.ceil(14 * firsts.length / (bar.clientHeight || window.innerHeight)));
    function short(i) { return i % every ? '·' : firsts[i].letter; }
    var marks = firsts.map(function (f, i) { var s = el('span', '', bar); s.textContent = short(i); return s; });
    var big = el('b', '', bar);
    bar.style.setProperty('--letters', firsts.length);
    function show(i) {
      if (i === now) return;
      if (now >= 0) { marks[now].className = ''; marks[now].textContent = short(now); }
      now = i;
      marks[i].className = 'on';
      marks[i].textContent = big.textContent = firsts[i].letter;
      big.style.top = (i + .5) / firsts.length * 100 + '%';
    }
    // after a jump it is the letter asked for; after a scroll, that of the first place in sight
    function follow() {
      if (!bar.isConnected) return;
      if (held && Math.abs(scroller.scrollTop - held.top) < 1) { show(held.i); return; }
      held = null;
      var top = edge(), i = 0;
      while (i < cards.length - 1 && cards[i].getBoundingClientRect().top + cards[i].offsetHeight / 2 < top) i++;
      show(mine[i]);
    }
    scroller.onscroll = follow;
    follow();
    function jump(e) {
      var r = bar.getBoundingClientRect(), i = Math.floor((e.clientY - r.top) / r.height * firsts.length);
      i = Math.max(0, Math.min(firsts.length - 1, i));
      scroller.scrollTop += firsts[i].card.getBoundingClientRect().top - edge() - 8;
      held = { i: i, top: scroller.scrollTop };
      show(i);
    }
    bar.addEventListener('pointerdown', function (e) { e.preventDefault(); bar.setPointerCapture(e.pointerId); bar.classList.add('held'); jump(e); });
    bar.addEventListener('lostpointercapture', function () { bar.classList.remove('held'); });
    bar.addEventListener('pointermove', function (e) { if (bar.hasPointerCapture(e.pointerId)) jump(e); });
  }

  /* ---------- 3. the last card: game, blocks, Start ---------- */

  // the settings of the choice cards (src/ui/cards/): the first screen that fits this window
  function screenName() {
    var w = window.innerWidth, h = window.innerHeight;
    return RowdyCards.screens.filter(function (s) { return !(s.minWidth > w) && !(h > s.maxHeight); })[0].name;
  }

  function carouselStyle(card) {
    return RowdyCards.styles[RowdyFlags.get('demoCarouselEdges') ? 'edges' : RowdyFlags.get('demoCarouselDeck') ? 'deck' : card.style];
  }

  // one question as cards, a carousel or a grid as cards.json says. items: [{ id, picture, label }]; data: what says the id.
  // move marks another one, tap is a tap on a card of the grid or on the middle one of the carousel
  function choiceCards(box, name, gridClass, data, items, at, move, tap) {
    var card = RowdyCards.cards[name], screen = screenName(), rank = function (id) { var i = card.order.indexOf(id); return i < 0 ? card.order.length : i; };
    items = items.slice().sort(function (a, b) { return rank(a.id) - rank(b.id); });
    if (card.layout[screen] === 'carousel') {
      RowdyCarousel(box, {
        name: name, items: items.map(function (i) { return { id: i.id, picture: i.picture, label: Lang.tr(i.label), noWord: i.noWord, add: i.add, under: i.under }; }), at: at, data: data, look: carouselStyle(card), motion: RowdyCards.motion, width: card.width,
        names: card.names, arrows: card.arrows, dots: card.dots, labels: { prev: Lang.tr('Back'), next: Lang.tr('Next') },
        move: function (id) { Sound.unlock(); move(id); }, tap: function (id) { Sound.unlock(); tap(id); }
      });
      return;
    }
    var cols = card.columns[screen] || items.length, grid = el('div', 'picks ' + gridClass + (cols === 1 ? ' wide' : ''), box);
    grid.style.setProperty('--cols', cols);
    items.forEach(function (item) {
      var b, named = card.names && !item.noWord;
      if (item.add || item.under) { // a card with more on it than a picture and a name
        var made = RowdyCarousel.card(grid, item.picture, named ? Lang.tr(item.label) : '', item.add, item.under);
        b = made.face;
        b.setAttribute('data-at', item.id);
        b.setAttribute('aria-pressed', String(at === item.id));
        b.addEventListener('click', function () { Sound.unlock(); tap(item.id); });
      } else b = pick(grid, item.id, at === item.id, item.picture, named ? item.label : '', function () { tap(item.id); });
      b.setAttribute(data, item.id);
      if (!named) ariaLabel(b, item.label);
    });
  }

  // the games, their numbers and the blocks: a choice only marks. The last card and Link Play draw it with this
  function matchPicks(box, games, redraw, chosen, bot) {
    var now = games.some(function (m) { return m.id === settings.mode; }) ? settings.mode : games[0].id;
    var cards = onCards(games);
    choiceCards(box, 'games', 'games', 'data-game', cards.map(function (card) {
      var m = card.game;
      // the numbers a game lets the players pick stand on its own card, and so does its switch
      var switched = card.ways.length > 1 || !!card.team;
      var add = switched || bot || m.choices.length ? function (panel) {
        if (switched) cardSwitches(panel, card, redraw);
        if (bot) cpuFaces(panel, card, redraw);
        if (m.choices.length) choiceBars(panel, m.choices, redraw);
      } : null;
      // the skills this game can hand out with the chosen blocks
      var allowed = SKILLS.filter(function (s) { return (m.skills[Engine.skillSet(settings.blocks)] || []).indexOf(s.id) >= 0; });
      var under = allowed.map(function (s) { return '<span role="img" aria-label="' + Lang.tr(s.name) + '">' + Art.skill(s.id, 30) + '</span>'; }).join('');
      return { id: m.id, under: under, picture: card.ways.length > 1 ? sharedPicture() : gamePicture(m.id), label: card.ways.length > 1 ? RowdyCards.cards.games.shared : m.name, noWord: m.alone && cards.length === 1 && card.ways.length === 1, add: add }; // a lone card of one game needs no word
    }), now,
      // a game that only slides to the middle is not explained yet: Start does that
      function (id) { Sound.play('tick'); settings.mode = id; saveSettings(); redraw(); },
      function (id) { Sound.play('tick'); chosen(id); });
    el('h3', 'blocksask sr', box, 'Which blocks?'); // heard, not seen
    whichBlocks(box, redraw);
  }

  // one game or many, it is the same card
  function lastCard(box) {
    matchPicks(box, gamesNow(), renderSetup, function (id) {
      settings.mode = id;
      saveSettings();
      renderSetup();
    }, wayNow() === 'cpu');
    forward(box, 'start', 'Start now', playNow);
  }
