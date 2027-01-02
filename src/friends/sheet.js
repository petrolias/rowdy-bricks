/* phones on one Wi-Fi: the sheet where a game is started or joined, with pictures and no typing */

  /* ================= with friends ================= */

  // the eight pictures that name a game; their places must match server/hub.mjs
  var net = null; // {line, view, seat, code, seats, list, tapped, note, playing, ...}

  function canFriends() { return !!(RowdyPlatform.together && window.RowdyLink && window.RowdyLink.possible()); }

  function hello_(t, more) {
    return Object.assign({ t: t, v: $('version').textContent, who: settings.cast[0] }, more);
  }

  function openFriends(note) {
    openSheet({ type: 'friends', opener: $('openFriends') });
    $('sheetCard').className = 'card friends';
    net = { line: null, view: note ? 'lost' : 'choose', seat: 0, code: '', seats: [], list: [], tapped: '', note: note || '', playing: false };
    drawFriends();
  }

  function connect(first) {
    var mine = net;
    mine.line = window.RowdyLink.open(function (m) { if (net === mine) heard(m); }, function () {
      if (net === mine) netLost('No connection. Check the Wi-Fi.');
    });
    mine.line.send(first);
  }

  function leaveNet() {
    if (!net) return;
    var line = net.line;
    net = null;
    if (line) line.close();
  }

  function netLost(note) {
    var playing = net.playing;
    leaveNet();
    if (playing) { quit(); openFriends(note); return; }
    openFriends(note);
  }

  function heard(m) {
    if (m.t === 'rooms') { net.list = m.list; net.listed = true; if (net.view === 'join') drawFriends(); }
    else if (m.t === 'room') { net.seat = m.seat; net.code = m.code; net.view = m.seat ? 'wait' : 'host'; net.note = ''; drawFriends(); }
    else if (m.t === 'peers') { net.seats = m.seats; if (net.playing) seatsChanged(); else drawFriends(); }
    else if (m.t === 'no') {
      net.note = m.why === 'full' ? 'That game is full.' : m.why === 'old' ? 'Reload the page first.' : 'No game with these pictures.';
      net.view = 'join'; drawFriends();
    } else if (m.t === 'gone') netLost('The game has ended.');
    else if (m.t === 'all') netRound(m.d);
    else if (m.t === 'up') netInput(m.seat, m.d);
  }

  // who is in: the faces the players will be
  function castNow() {
    var seats = [], cast = [];
    net.seats.forEach(function (s, i) {
      if (!s) return;
      var want = CAST_IDS.indexOf(s.who) >= 0 && cast.indexOf(s.who) < 0 ? s.who : CAST_IDS.filter(function (id) { return cast.indexOf(id) < 0; })[0];
      seats.push(i);
      cast.push(want);
    });
    var n = seats.length;
    CAST_IDS.forEach(function (id) { if (cast.length < 4 && cast.indexOf(id) < 0) cast.push(id); });
    return { seats: seats, cast: cast, n: n };
  }

  function crowd(parent) {
    var row = el('div', 'crowd', parent), now = castNow();
    for (var i = 0; i < now.n; i++) el('span', 'face' + (now.seats[i] === net.seat ? ' me' : ''), row).innerHTML = facePicture(now.cast[i]);
  }

  // the pictures of the two ways in, so no reading is needed: a flag to start, a friend more to join
  function figureAt(id, x, y, size) {
    var drawing = Cast ? Cast.figure(id, 'happy') : '';
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + size / 120 + ')">' + drawing + '</g>';
  }
  function startArt() {
    var flag = '<rect class="line" x="68" y="10" width="44" height="32" fill="#fff"/>';
    for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) if ((i + j) % 2 === 0) flag += '<rect class="dark" x="' + (68 + i * 11) + '" y="' + (10 + j * 32 / 3) + '" width="11" height="' + 32 / 3 + '"/>';
    return figureAt(settings.cast[0], 2, 34, 72) + flag + '<rect class="line" x="62" y="8" width="6" height="96" rx="3" fill="#ffd23f"/>';
  }
  function joinArt() {
    return figureAt(FACES[3], 2, 48, 50) + figureAt(FACES[6], 35, 48, 50) + figureAt(FACES[7], 68, 48, 50) +
      '<circle class="line" cx="60" cy="26" r="21" fill="#35b56a"/><path d="M60 15V37M49 26H71" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>';
  }

  // the small drawings of the two places: a globe for the web, a phone with a play mark for the store
  var WAY_ICONS = {
    site: '<circle cx="24" cy="24" r="19"/><ellipse cx="24" cy="24" rx="8" ry="19"/><path d="M6 17H42M6 31H42"/>',
    store: '<rect x="11" y="4" width="26" height="40" rx="6"/><path d="M20 38H28"/><path d="M19 14L33 22L19 30Z" fill="currentColor"/>'
  };

  // for a friend who has not got the game yet: its address as a code, with our own character in the middle
  function homeCode(parent) {
    var homes = window.RowdyLink.homes();
    net.place = net.place || (homes.app ? 'store' : 'site');
    var text = homes[net.place], markup = qrMarkup(text);
    if (!markup) return;
    var box = el('div', 'home-code', parent);
    box.setAttribute('data-url', text);
    box.setAttribute('role', 'img');
    ariaLabel(box, text);
    box.innerHTML = markup;
    el('span', 'face', box).innerHTML = facePicture(settings.cast[0]);
    var row = el('div', 'home-places', parent);
    Object.keys(WAY_ICONS).forEach(function (place) {
      var b = button('btn home-place' + (place === net.place ? ' ink' : ''), row);
      b.setAttribute('data-place', place);
      b.setAttribute('aria-pressed', String(place === net.place));
      b.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">' + WAY_ICONS[place] + '</svg>';
      if (place === 'site') el('b', '', b, 'Website');
      else el('b', '', b).textContent = 'Google Play'; // a name, the same in every language
      b.addEventListener('click', function () { Sound.unlock(); Sound.play('tick'); net.place = place; drawFriends(); });
    });
  }

  function drawFriends() {
    if (!sheet || sheet.type !== 'friends') return;
    var card = $('sheetCard'), top = card.scrollTop;
    card.textContent = '';
    var title = sheetTitle(card, 'Link Play');
    closeX(card, title);
    if (net.note) el('p', 'note', card, net.note).setAttribute('role', 'status');
    function big(label, cls, act, fn) {
      var b = button('btn wide ' + cls, card, label);
      b.setAttribute('data-act', act);
      b.addEventListener('click', function () { Sound.unlock(); Sound.play('ready'); fn(); });
      return b;
    }
    if (net.view === 'choose') {
      var ways = el('div', 'ways-in', card);
      var way = function (label, act, art, fn) {
        var b = button('btn way-in', ways);
        b.setAttribute('data-act', act);
        b.innerHTML = '<svg viewBox="0 0 120 112" aria-hidden="true">' + art + '</svg>';
        el('b', '', b, label);
        b.addEventListener('click', function () { Sound.unlock(); Sound.play('ready'); fn(); });
      };
      way('Start a game', 'host', startArt(), function () { net.view = 'calling'; connect(hello_('host')); drawFriends(); });
      way('Join a game', 'join', joinArt(), function () { net.view = 'join'; net.note = ''; connect(hello_('look')); drawFriends(); });
      homeCode(card);
    } else if (net.view === 'calling') {
      var wait = el('div', 'wait-code', card);
      for (var w = 0; w < 3; w++) el('i', 'wait-shape', wait);
    } else if (net.view === 'host') {
      el('p', '', card, 'Your friends tap these pictures.');
      var code = codeRow(card, net.code);
      code.classList.add('big');
      code.setAttribute('data-code', net.code);
      code.setAttribute('role', 'img');
      ariaLabel(code, codeWords(net.code));
      crowd(card);
      if (castNow().n < 2) el('p', '', card, 'Waiting for friends…');
      else {
        el('p', 'note', card, 'Connected!').setAttribute('role', 'status');
        big('Next', 'ink', 'next', function () { net.view = 'pick'; drawFriends(); });
      }
    } else if (net.view === 'pick') {
      var back = button('btn icon to-code', title.parentNode);
      back.setAttribute('data-act', 'code');
      svg(back, icon('left', 22));
      ariaLabel(back, 'Back');
      back.addEventListener('click', function () { Sound.unlock(); Sound.play('tick'); net.view = 'host'; drawFriends(); });
      crowd(card);
      var list = MODES;
      if (!list.some(function (m) { return m.id === settings.mode; })) settings.mode = settings.rival;
      // the card of a game starts it: there is no button under the cards
      matchPicks(card, list, drawFriends, function (id) { settings.mode = id; saveSettings(); drawFriends(); startFriends(); });
    } else if (net.view === 'wait') {
      codeRow(card, net.code);
      crowd(card);
      el('p', '', card, 'Wait for the start.');
    } else if (net.view === 'join') {
      if (!net.list.length) el('p', '', card, 'Looking for games…');
      if (!net.listed) el('div', 'wait-shape wait-room', card); // no answer yet
      net.list.forEach(function (room) {
        var b = button('btn wide room', card);
        b.setAttribute('data-room', room.code);
        ariaLabel(b, codeWords(room.code));
        codeRow(b, room.code);
        el('b', '', b, room.n + '/4');
        b.addEventListener('click', function () { Sound.unlock(); net.line.send(hello_('join', { code: room.code })); });
      });
      el('p', '', card, 'Or tap the three pictures.');
      codePad(card, net.tapped, function (n) {
        net.tapped += n;
        if (net.tapped.length === 3) { net.line.send(hello_('join', { code: net.tapped })); net.tapped = ''; }
        net.note = '';
        drawFriends();
      });
    }
    card.scrollTop = top;
  }
