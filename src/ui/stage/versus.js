/* the card before a match: the neighbours jump in big, against each other with VS, on one team with a heart */

  var VERSUS_MS = 1700;

  // true when the card is up: the countdown waits, and the confetti comes when it goes
  function playVersus(linked) {
    var n = session.settings.players;
    if (!settings.skits || !Cast || n < 2) return false;
    var team = gameOf(session.settings.mode).together, box = $('skit'), cast = session.settings.cast, sides = '';
    for (var p = 0; p < n; p++) {
      sides += '<div class="vs-side" style="--side:' + Cast.get(cast[p]).color + '"><div class="vs-in">' +
        Cast.whole(cast[p], 'happy') + '<b class="vs-name">' + who(p) + '</b></div></div>';
    }
    box.innerHTML = '<div class="versus n' + n + (team ? ' team' : '') + (calm() ? ' still' : '') + '">' + sides +
      '<div class="vs-burst">' + versusMark(team) + '</div></div>';
    // on Link Play nobody skips: every device starts its countdown at the same time
    box.firstChild.onpointerdown = function (e) { e.preventDefault(); if (!linked) stopSkit(); };
    show(box, true);
    Sound.voice('announcer');
    session.versus = true;
    session.linked = !!linked;
    session.skitUntil = ui.wall + VERSUS_MS;
    session.input.flush();
    return true;
  }

  // a key, a button of a pad or a touch button skips it
  function versusSkipped() {
    if (session.linked) return false;
    var pressed = false;
    for (var p = 0; p < session.settings.players; p++) pressed = !!session.input.take(p).pressed || pressed;
    return pressed;
  }
