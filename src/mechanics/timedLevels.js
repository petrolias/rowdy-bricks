/* Levels by time, or sooner by rows: a new level after so many seconds, or at once after so many rows. Both then start again. */
RowdyMechanics.add('timedLevels', { keys: ['secondsPerLevel', 'rowsPerLevel'] }, function (K, N) {
  'use strict';

  // rivals have no rows in common: their level comes with time alone
  function rowsOf(match) { return match.shared ? match.rows : match.players.length > 1 ? 0 : match.players[0].stats.lines; }

  // since the last level: how long a level lasts, when it began and the rows cleared by then
  function clock(match) { return { every: K.sec(N.secondsPerLevel), tick: match.tick, rows: rowsOf(match) }; }

  return {
    start: function (match) { match.levelClock = clock(match); },
    tick: function (match, events) {
      var since = match.levelClock || (match.levelClock = clock(match)); // also for a match saved without it
      if (match.tick - since.tick < since.every && rowsOf(match) - since.rows < N.rowsPerLevel) return;
      match.level++;
      match.levelClock = clock(match);
      events.push({ type: 'levelUp', p: null, level: match.level });
    }
  };
});
