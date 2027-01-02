/* The falling piece: the sequence, the keys, moving and turning, landing and the next one. */
(function () {
  'use strict';

  function add(K) {
    var common = K.common, sec = K.sec, W = K.W, H = K.H, HIDDEN = K.HIDDEN, ACTION = K.ACTION;
    var UP = 1, RIGHT_LINK = 2, DOWN = 4, LEFT_LINK = 8, FACE = 16;
    var SOFT_TICKS = 2, SLAM_GUARD = 6, WAIT_TICKS = K.WAIT_TICKS, CLEAR_TICKS = K.CLEAR_TICKS;
    var LOCK_DELAY = sec(common.fall.lockSeconds), LOCK_DELAY_EASY = sec(common.easy.lock), LOCK_RESETS = common.fall.lockResetMoves;

    function fieldOf(match, player) { return match.shared || player; }

    // the board, or in Together also the other players' falling pieces
    function overlapsPiece(match, player, type, rot, x, y) {
      if (!match.shared) return false;
      var mine = K.cellsRef(type, rot);
      return match.players.some(function (other) {
        var piece = other.piece;
        if (other === player || !piece) return false;
        return K.cellsRef(piece.type, piece.rot).some(function (c) {
          return mine.some(function (m) { return x + m[0] === piece.x + c[0] && y + m[1] === piece.y + c[1]; });
        });
      });
    }

    function blocked(match, player, type, rot, x, y) {
      return K.collides(fieldOf(match, player), type, rot, x, y) || overlapsPiece(match, player, type, rot, x, y);
    }

    function isGrounded(match, player) {
      var piece = player.piece;
      return K.collides(fieldOf(match, player), piece.type, piece.rot, piece.x, piece.y + 1);
    }

    function ghostY(match, p) {
      var player = match.players[p], piece = player && player.piece;
      if (!piece) return null;
      var field = fieldOf(match, player), y = piece.y;
      while (!K.collides(field, piece.type, piece.rot, piece.x, y + 1)) y++;
      return y;
    }

    // ---------- the sequence ----------

    function newBag(player) {
      return K.shuffle(K.sets[player.motion.set].bag.slice(), player, 'rngPiece');
    }

    function firstBag(player) {
      var bag = newBag(player), awkward = K.game.awkward;
      for (var i = 1; i < bag.length && awkward.indexOf(bag[0]) >= 0; i++) {
        if (awkward.indexOf(bag[i]) < 0) {
          var t = bag[0];
          bag[0] = bag[i];
          bag[i] = t;
        }
      }
      return bag;
    }

    // A bag piece and, every few pieces, the skill it carries. The skill stream is seeded
    // alike for everybody, so all players meet the same skills at the same count.
    function drawPiece(player, skills) {
      if (player.bag.length === 0) player.bag = newBag(player);
      var type = player.bag.shift(), m = player.motion, good = null;
      m.drawn++;
      if (skills.length && m.drawn % common.skillsPocket.appearAfterPieces === 0) {
        var total = skills.reduce(function (a, s) { return a + common.skills[s.id].weight; }, 0);
        var roll = K.randomInt(m, 'rngGood', total), i = 0;
        while (roll >= common.skills[skills[i].id].weight) roll -= common.skills[skills[i++].id].weight;
        good = { id: skills[i].id, cell: K.randomInt(m, 'rngGood', K.cellsRef(type, 0).length) };
      }
      return { type: type, good: good };
    }

    function fillNext(match, player) {
      var skills = match.skills ? K.skillsIn(match) : [];
      while (player.next.length < 2) {
        var drawn = drawPiece(player, skills);
        player.next.push(drawn.type);
        player.nextGoods.push(drawn.good);
      }
    }

    // ---------- keys ----------

    // Track which direction keys are down and work out what they ask for this tick.
    function readDirections(match, player, held, pressed) {
      var m = player.motion, taps = [], fresh = false, repeat = 0;
      var keys = [ACTION.LEFT, ACTION.RIGHT];
      for (var i = 0; i < 2; i++) {
        var key = keys[i];
        if (!(held & key)) m.down &= ~key;
        if (pressed & key) {
          taps.push(key);
          if (held & key) {
            m.down |= key;
            m.dir = key;
            m.charge = 0;
            fresh = true;
          }
        }
      }
      if (m.dir && !(m.down & m.dir)) {
        // the winning key was let go: fall back to the other one, which starts over
        m.dir = m.down;
        m.charge = 0;
        fresh = true;
        if (m.dir) taps.push(m.dir);
      }
      if (m.dir && !fresh) {
        var das = match.handling.das, arr = match.handling.arr;
        m.charge++;
        if (arr === 0) {
          if (m.charge >= das) { repeat = m.dir; m.charge = das; }
        } else {
          if (m.charge >= das && (m.charge - das) % arr === 0) repeat = m.dir;
          if (m.charge >= das + arr) m.charge = das;
        }
      }
      return { taps: taps, repeat: repeat };
    }

    function noteDepth(player) {
      var m = player.motion, piece = player.piece;
      var low = K.bottomRow(piece.type, piece.rot, piece.y);
      if (low > m.lowest) {
        m.lowest = low;
        m.resets = LOCK_RESETS;
        m.lock = 0;
      }
    }

    // A successful move or turn: restart the lock timer if grounded and resets remain.
    function spendReset(player, wasGrounded, wentUp) {
      var m = player.motion;
      if ((wasGrounded || wentUp) && m.resets > 0) {
        m.resets--;
        if (wasGrounded) m.lock = 0;
      }
    }

    function shift(match, player, key, events) {
      var piece = player.piece;
      var dx = key === ACTION.LEFT ? -1 : 1;
      if (blocked(match, player, piece.type, piece.rot, piece.x + dx, piece.y)) return false;
      var grounded = isGrounded(match, player);
      piece.x += dx;
      spendReset(player, grounded, false);
      noteDepth(player);
      events.push({ type: 'move', p: player.id, dx: dx });
      return true;
    }

    // dir 1 turns clockwise, -1 counter-clockwise with the offsets mirrored.
    function turn(match, player, events, dir) {
      var piece = player.piece, rot = (piece.rot + 4 + dir) % 4;
      for (var i = 0; i < K.KICKS.length; i++) {
        var x = piece.x + dir * K.KICKS[i][0], up = K.KICKS[i][1], y = piece.y - up;
        if (up > 0 && player.motion.resets === 0) continue;
        if (blocked(match, player, piece.type, rot, x, y)) continue;
        var grounded = isGrounded(match, player);
        piece.rot = rot;
        piece.x = x;
        piece.y = y;
        spendReset(player, grounded, up > 0);
        noteDepth(player);
        events.push({ type: 'turn', p: player.id });
        return;
      }
    }

    function gravityTicks(match, player) {
      var speed = common.fall.secondsPerRow * 60;
      var level = player.speed === undefined ? match.level : player.speed; // some games give everybody a level of their own
      for (var i = 0; i < level && speed > 1; i++) speed *= common.fall.levelTimeFactor;
      var ticks = Math.max(sec(common.fall.fastestSecondsPerRow), Math.round(speed));
      if (player.easy) ticks = Math.round(ticks * common.easy.fall);
      K.LASTING.forEach(function (skill) {
        if (skill.gravity && player.effects[skill.id]) ticks = skill.gravity(ticks, player);
      });
      return ticks;
    }

    // ---------- one player's tick ----------

    function idleInput(match, player, input) {
      var m = player.motion;
      readDirections(match, player, input.held, input.pressed); // the auto-repeat charge keeps building
      if (input.pressed & ACTION.SOFT) m.softArmed = true;
      m.buffer |= input.pressed & (ACTION.LEFT | ACTION.RIGHT | ACTION.TURN | ACTION.TURNL);
      if (input.use !== null) m.slot = input.use;
    }

    function steer(match, player, buffered, pressed, wanted, events) {
      var i, slide = match.handling.arr === 0;
      if (buffered & ACTION.TURN) turn(match, player, events, 1);
      if (buffered & ACTION.TURNL) turn(match, player, events, -1);
      if (pressed & ACTION.TURN) turn(match, player, events, 1);
      if (pressed & ACTION.TURNL) turn(match, player, events, -1);
      if (buffered & ACTION.LEFT) shift(match, player, ACTION.LEFT, events);
      if (buffered & ACTION.RIGHT) shift(match, player, ACTION.RIGHT, events);
      for (i = 0; i < wanted.taps.length; i++) shift(match, player, wanted.taps[i], events);
      if (wanted.repeat && !(buffered & wanted.repeat)) {
        var moved = shift(match, player, wanted.repeat, events);
        while (moved && slide) moved = shift(match, player, wanted.repeat, events); // arr 0: straight to the wall
      }
    }

    function fallingInput(match, player, input, events, locks) {
      var m = player.motion, held = input.held, pressed = input.pressed;
      if (pressed & ACTION.SOFT) m.softArmed = true;
      var buffered = m.buffer, slot = input.use !== null ? input.use : m.slot;
      m.buffer = 0;
      m.slot = null;
      if (slot !== null) K.useSkill(match, player, slot, events, locks.uses); // before a slam
      if (!player.piece) return;
      var wanted = readDirections(match, player, held, pressed);
      steer(match, player, buffered, pressed, wanted, events);

      if ((pressed & ACTION.SLAM) && match.tick - m.spawnTick > SLAM_GUARD) {
        slam(match, player, events, locks);
        return;
      }
      fall(match, player, held, events, locks);
    }

    // Down to the pile at once. In Together it stops on another piece and waits there.
    function slam(match, player, events, locks) {
      var piece = player.piece, y = piece.y;
      while (!blocked(match, player, piece.type, piece.rot, piece.x, y + 1)) y++;
      var rows = y - piece.y;
      piece.y = y;
      K.addScore(match, player, rows);
      events.push({ type: 'slam', p: player.id, rows: rows, x: piece.x, y: y, piece: piece.type, rot: piece.rot });
      if (isGrounded(match, player)) lockPiece(match, player, events, locks);
      else noteDepth(player);
    }

    function fall(match, player, held, events, locks) {
      var m = player.motion, piece = player.piece;
      if (!blocked(match, player, piece.type, piece.rot, piece.x, piece.y + 1)) {
        var ticks = gravityTicks(match, player);
        if ((held & ACTION.SOFT) && m.softArmed) ticks = Math.min(ticks, SOFT_TICKS);
        m.fall++;
        if (m.fall >= ticks) {
          piece.y++;
          m.fall = 0;
          noteDepth(player);
        }
      }
      if (isGrounded(match, player)) {
        m.lock++;
        if (m.lock >= (player.easy ? LOCK_DELAY_EASY : LOCK_DELAY)) lockPiece(match, player, events, locks);
      }
    }

    // ---------- locking and spawning ----------

    function writePiece(field, piece) {
      var cells = K.cellsRef(piece.type, piece.rot), cols = K.colsOf(field), placed = [];
      for (var i = 0; i < cells.length; i++) {
        var dx = cells[i][0], dy = cells[i][1], link = 0;
        for (var j = 0; j < cells.length; j++) {
          var ox = cells[j][0] - dx, oy = cells[j][1] - dy;
          if (ox === 0 && oy === -1) link |= UP;
          if (ox === 1 && oy === 0) link |= RIGHT_LINK;
          if (ox === 0 && oy === 1) link |= DOWN;
          if (ox === -1 && oy === 0) link |= LEFT_LINK;
        }
        if (i === K.FACE_CELL[piece.type - 1]) link |= FACE;
        var x = piece.x + dx, y = piece.y + dy;
        field.board[y * cols + x] = piece.type;
        field.links[y * cols + x] = link;
        field.goods[y * cols + x] = piece.good && piece.good.cell === i ? piece.good.id : 0;
        placed.push([x, y]);
      }
      field.boardRev++;
      return placed;
    }

    function lockPiece(match, player, events, locks) {
      var piece = player.piece, m = player.motion, stats = player.stats;
      var cells = writePiece(fieldOf(match, player), piece);
      stats.pieces++;
      stats.cellsLocked += cells.length;
      player.piece = null;
      m.lockTick = match.tick;
      m.softArmed = false;
      m.buffer = 0;
      events.push({ type: 'lock', p: player.id, cells: cells, piece: piece.type });
      K.RULES[match.mode].lock(match, player, cells, events, locks);
    }

    // a new piece at the top; a lasting skill may start it lower
    function spawn(match, player, events) {
      var m = player.motion, field = fieldOf(match, player);
      var type = player.next[0]; // only taken from the sequence once it actually fits
      var size = K.sizeOf(type);
      var part = match.shared ? Math.floor(field.cols / match.players.length) : W;
      var x = (match.shared ? player.id * part : 0) + Math.floor((part - size) / 2);
      // a piece 5 tall has no room above its bottom in the hidden rows: it starts at the very top instead
      var top = Math.min.apply(null, K.cellsRef(type, 0).map(function (c) { return c[1]; }));
      var y = Math.max(3 - K.bottomRow(type, 0, 0), -top);
      K.LASTING.forEach(function (skill) {
        if (skill.spawnY && player.effects[skill.id]) y = skill.spawnY(match, player, field, type, x, y);
      });
      player.timer = 0;
      if (K.collides(field, type, 0, x, y)) {
        K.overflow(player);
        return;
      }
      if (overlapsPiece(match, player, type, 0, x, y)) { // wait for the other one to move on
        player.timer = 1;
        return;
      }
      player.next.shift();
      var good = player.nextGoods.shift();
      fillNext(match, player);
      if (!blocked(match, player, type, 0, x, y + 1)) y++;
      player.piece = { type: type, rot: 0, x: x, y: y, good: good };
      player.state = 'falling';
      m.fall = 0;
      m.lock = 0;
      m.resets = LOCK_RESETS;
      m.lowest = K.bottomRow(type, 0, y);
      m.spawnTick = match.tick;
      events.push({ type: 'spawn', p: player.id, piece: type });
    }

    // take the piece away and give the player a short breather
    function rest(player, ticks) {
      player.piece = null;
      player.clearRows = [];
      player.streak = 0;
      player.state = 'wait';
      player.timer = ticks;
      player.motion.softArmed = false;
      player.motion.buffer = 0;
    }

    // the pile moved under a falling piece: slide the piece with it, or hand out a new one
    function unstick(match, player) {
      var piece = player.piece;
      if (!piece) return;
      var tries = [0, 3, 2, 1, -1, -2, -3, -4];
      for (var i = 0; i < tries.length; i++) {
        if (blocked(match, player, piece.type, piece.rot, piece.x, piece.y + tries[i])) continue;
        piece.y += tries[i];
        player.motion.lock = 0;
        player.motion.lowest = K.bottomRow(piece.type, piece.rot, piece.y);
        return;
      }
      rest(player, WAIT_TICKS);
    }

    K.fieldOf = fieldOf;
    K.overlapsPiece = overlapsPiece;
    K.ghostY = ghostY;
    K.firstBag = firstBag;
    K.fillNext = fillNext;
    K.idleInput = idleInput;
    K.fallingInput = fallingInput;
    K.spawn = spawn;
    K.unstick = unstick;
    K.CLEAR_TICKS = CLEAR_TICKS;
  }

  var RowdyCore = globalThis.RowdyCore = globalThis.RowdyCore || {};
  RowdyCore.falling = add;
})();
