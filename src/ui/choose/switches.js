/* one card for games that belong together, and the switches on it: which way of the game, Rivals or Together */

  // One card for a game, its other ways (variantOf) and each of them played together (team). Which stands on it:
  // the game chosen now when it is one of these, else the switches as they were left
  function onCards(games) {
    function byId(id) { return games.filter(function (m) { return m.id === id; })[0]; }
    var others = games.map(function (m) { return m.team; });
    return games.filter(function (m) { return others.indexOf(m.id) < 0 && !byId(m.variantOf); }).map(function (base) {
      var ways = [base].concat(games.filter(function (m) { return m.variantOf === base.id; }));
      var now = ways.filter(function (m) { return m.id === settings.mode || m.team === settings.mode; })[0];
      var way = now || byId(settings.variant[base.id]) || base, team = byId(way.team);
      var together = !!team && (settings.mode === team.id || (settings.mode !== way.id && !!settings.team[base.id]));
      return { game: together ? team : way, base: base.id, way: way, ways: ways, team: team, together: together };
    });
  }

  // the switches of such a card: which way of the game, and Rivals or Together
  function cardSwitches(panel, card, redraw) {
    function row(options) {
      var box = el('div', 'ways-switch', panel);
      options.forEach(function (o) {
        var b = button('btn' + (o.on ? '' : ' ink'), box, o.label);
        if (o.picture) { // a picture alone; the screen reader gets the word
          b.textContent = '';
          el('span', 'vs-mark', b).innerHTML = o.picture;
          ariaLabel(b, o.label);
        }
        b.setAttribute('data-pick', o.id);
        b.setAttribute(o.mark[0], o.mark[1]);
        b.setAttribute('data-at', 'pick-' + o.id);
        b.setAttribute('aria-pressed', String(o.on));
        b.addEventListener('click', function () {
          Sound.unlock();
          Sound.play('tick');
          settings.mode = o.id;
          o.keep();
          saveSettings();
          redraw();
        });
      });
    }
    if (card.ways.length > 1) row(card.ways.map(function (way) {
      var id = card.together && way.team ? way.team : way.id;
      return { id: id, label: way.name, picture: way.sign && way.sign(), mark: ['data-way', way.id], on: way === card.way, keep: function () { settings.variant[card.base] = way.id; } };
    }));
    if (card.team) row([[card.way.id, 'Rivals', false], [card.team.id, 'Together', true]].map(function (o) {
      return { id: o[0], label: o[1], picture: versusMark(o[2]), mark: ['data-team', o[2] ? '1' : '0'], on: o[2] === card.together, keep: function () { settings.team[card.base] = o[2]; } };
    }));
  }

  // against the computer: how tough it is, as faces, on the card of every game
  function cpuFaces(panel, card, redraw) {
    var box = el('div', 'ways-switch cpu-switch', panel);
    window.RowdyBot.LEVELS.forEach(function (level) {
      var on = settings.cpu === level, b = button('btn' + (on ? '' : ' ink'), box);
      el('span', 'vs-mark', b).innerHTML = levelFace(level);
      ariaLabel(b, level.charAt(0).toUpperCase() + level.slice(1));
      b.setAttribute('data-cpu', level);
      b.setAttribute('data-at', 'cpu' + level + card.base);
      b.setAttribute('aria-pressed', String(on));
      b.addEventListener('click', function () {
        Sound.unlock();
        Sound.play('tick');
        settings.cpu = level;
        saveSettings();
        redraw();
      });
    });
  }
