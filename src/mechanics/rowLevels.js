/* Levels by rows: every few rows a new level, faster pieces, and the points of a clear times the level.
 * With several players everybody climbs with their own rows. */
RowdyMechanics.add('rowLevels', { keys: ['rowsPerLevel'] }, function (K, N) {
  'use strict';
  function own(match, events) {
    match.players.forEach(function (p) {
      var level = Math.floor(p.stats.lines / N.rowsPerLevel);
      if (level <= p.speed) return;
      p.speed = level;
      p.level = p.times = level + 1;
      events.push({ type: 'raceLevel', p: p.id, level: p.level });
    });
  }

  return {
    start: function (match) {
      match.levelByRows = N.rowsPerLevel; // the level no longer comes with time
      match.players.forEach(function (p) {
        p.times = 1;
        if (match.players.length > 1) { p.speed = 0; p.level = 1; }
      });
    },
    tick: function (match, events) {
      if (match.players.length > 1) { own(match, events); return; }
      var level = Math.floor(match.players[0].stats.lines / N.rowsPerLevel);
      if (level <= match.level) return;
      match.level = level;
      match.players[0].times = level + 1;
      events.push({ type: 'levelUp', p: null, level: level });
    }
  };
});
