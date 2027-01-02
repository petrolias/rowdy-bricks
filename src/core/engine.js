/* Rowdy engine: pure, deterministic rules. No DOM, no clock, no Math.random.
 * Everything inside a match is plain JSON, so it can be saved and resumed mid-game.
 * One call to step() is one tick (60 per second). All durations are in ticks.
 * The parts: pieces.js, board.js, junk.js, pocket.js, falling.js, mechanics.js here; src/skills/, src/mechanics/, src/modes/, src/balance/. */
(function () {
  'use strict';

  if (typeof require === 'function' && typeof module !== 'undefined') { // in tests and tools
    require('./own.js');
    require('./pieces.js');
    require('./board.js');
    require('./junk.js');
    require('./pocket.js');
    require('./falling.js');
    require('./mechanics.js');
  }
  var Core = globalThis.RowdyCore;
  var BALANCE = globalThis.RowdyBalance || require('../balance/read.js').load();
  var SKILL_FILES = globalThis.RowdySkills || require('../skills/_list.js');
  var MECHANIC_FILES = globalThis.RowdyMechanics || require('../mechanics/_list.js');
  var MODE_FILES = globalThis.RowdyModes || require('../modes/_list.js');

  // B: the numbers of src/balance/balance.json, or another set shaped like it
  function build(game, B) {
    B = B || BALANCE;
    function sec(s) { return Math.round(s * 60); } // seconds to ticks

    var ACTION = { LEFT: 1, RIGHT: 2, SOFT: 4, SLAM: 8, TURN: 16, USE: 32, TURNL: 64 };
    // board codes: 1.. are the pieces, in the order of src/blocks/blocks.json
    var CELL = { SOLID: 20, JUNK: 21, BLAST: 25 };

    var common = B.common, gameTypes = {};
    B.gameTypes.forEach(function (gameType) { gameTypes[gameType.id] = gameType; });

    var K = {
      game: game, common: common, gameTypes: gameTypes, sec: sec, ACTION: ACTION, W: game.w, H: game.h, HIDDEN: 4, TICK_HZ: 60,
      SOLID: CELL.SOLID, JUNK_BASE: CELL.JUNK, BLAST_JUNK: CELL.BLAST,
      WAIT_TICKS: 6, CLEAR_TICKS: 18
    };
    K.addScore = function (match, player, points) {
      if (match.shared) match.score += points;
      else player.score += points;
    };
    // the sets of blocks: which blocks are dealt (as board codes, in the order of the bag)
    var keys = game.keys || game.pieces, setIds = Object.keys(B.blockSets);
    var sets = K.sets = {};
    setIds.forEach(function (id) {
      var set = B.blockSets[id];
      sets[id] = { id: id, name: set.name, potatoTo: set.potatoTo, bag: set.blocks.map(function (key) {
        if (keys.indexOf(key) < 0) throw new Error('block set ' + id + ': there is no block "' + key + '"');
        return keys.indexOf(key) + 1;
      }) };
    });
    // a player's own set (own.js): its pieces take the codes from OWN_CODE on, and the match carries it
    var Own = globalThis.RowdyOwn, OWN = 'own', OWN_CODE = 26, used = null;
    var READY = keys.filter(function (key) { return setIds.some(function (id) { return B.blockSets[id].blocks.indexOf(key) >= 0; }); });
    function useOwn(def) {
      var clean = Own.set(def, READY);
      if (!clean) return null;
      var bag = clean.blocks.map(function (b, i) {
        if (typeof b === 'string') return keys.indexOf(b) + 1;
        K.define(OWN_CODE + i, b.shape);
        return OWN_CODE + i;
      });
      sets[OWN] = { id: OWN, name: 'My set', potatoTo: sets[setIds[setIds.length - 1]].potatoTo, bag: bag };
      used = def;
      return clean;
    }
    // what a set that a player made may do is what the last set of the game does
    K.skillSet = function (id) { return id === OWN ? setIds[setIds.length - 1] : id; };
    // Saved values from before the sets had ids: 'plain' was the first set, 'all' (and nothing) the second.
    function setId(value) {
      return setIds.indexOf(value) >= 0 || (value === OWN && sets[OWN]) ? value : setIds[value === 'plain' ? 0 : Math.min(1, setIds.length - 1)];
    }
    Core.pieces(K);
    Core.board(K);
    Core.junk(K);
    Core.pocket(K);
    Core.falling(K);
    Core.mechanics(K);

    K.SKILL_LIST = SKILL_FILES.list.map(function (file) { return file.make(K); });
    K.SKILLS = {};
    K.SKILL_LIST.forEach(function (skill) { K.SKILLS[skill.id] = skill; });
    K.LASTING = K.SKILL_LIST.filter(function (skill) { return skill.lasting; });
    var RULES = K.RULES = {};
    B.gameTypes.forEach(function (gameType) { RULES[gameType.id] = K.assemble(gameType, MECHANIC_FILES); });
    var MODES = B.gameTypes.map(function (gameType) { return gameType.id; });
    // what the screens need to know about each game type, so that they never ask for one by name
    var GAMES = B.gameTypes.map(function (type) {
      if (!MODE_FILES.list[type.id]) throw new Error('there is no mode "' + type.id + '"');
      var skills = {}, choices = [];
      Object.keys(type.mechanics).forEach(function (id) {
        (MECHANIC_FILES.list[id].about.choices || []).forEach(function (key) {
          var offer = type.mechanics[id][key];
          choices.push({ key: key, mechanic: id, pick: offer.pick.slice(), first: offer.first });
        });
      });
      Object.keys(type.skills).forEach(function (set) { skills[set] = Object.keys(type.skills[set]); });
      return {
        id: type.id, name: MODE_FILES.list[type.id].name, players: type.players.slice(), stars: type.stars || null, team: type.team || null, variantOf: type.variantOf || null,
        board: !!RULES[type.id].board, mechanics: Object.keys(type.mechanics), skills: skills, choices: choices
      };
    });

    var H = K.H, W = K.W, HIDDEN = K.HIDDEN, LEVEL_TICKS = sec(common.fall.secondsPerLevel);

    // ---------- match ----------

    function fail(message) { throw new RangeError('createMatch: ' + message); }

    function isWhole(v, max) { return typeof v === 'number' && Math.floor(v) === v && v >= 0 && v <= max; }

    function readHandling(handling) {
      var das = 10, arr = 2;
      if (handling !== undefined && handling !== null) {
        if (typeof handling !== 'object') fail('bad handling');
        if (handling.das !== undefined) das = handling.das;
        if (handling.arr !== undefined) arr = handling.arr;
      }
      if (!isWhole(das, 600) || !isWhole(arr, 600)) fail('das and arr must be whole numbers of ticks');
      return { das: das, arr: arr };
    }

    function emptyField(cols) {
      var board = [], links = [], goods = [];
      for (var i = 0; i < cols * H; i++) { board.push(0); links.push(0); goods.push(0); }
      return { board: board, links: links, goods: goods, boardRev: 0, pocket: [] };
    }

    function newPlayer(match, id, count, easy) {
      var seed = match.seed;
      var player = {
        id: id, alive: true, place: null, easy: easy,
        score: 0, nextGoods: [],
        effects: {},
        piece: null, next: [], state: 'wait', timer: 0,
        clearRows: [], streak: 0, target: match.shared || count < 2 ? null : (id + 1) % count,
        queue: [], clock: null, solidOwed: 0,
        motion: {
          fall: 0, lock: 0, resets: common.fall.lockResetMoves, lowest: 0, spawnTick: 0, lockTick: 0,
          softArmed: false, down: 0, dir: 0, charge: 0, buffer: 0, slot: null,
          doomed: false,
          set: match.blocks, drawn: 0, rngGood: (seed ^ 0x2545F491) >>> 0
        },
        bag: [], rngPiece: seed >>> 0, rngHole: (seed ^ 0x9E3779B9) >>> 0,
        stats: {
          pieces: 0, lines: 0, sent: 0, blocked: 0, landed: 0, voided: 0, created: 0,
          bestStreak: 0, cellsLocked: 0, cellsAdded: 0, cellsRemoved: 0
        }
      };
      K.LASTING.forEach(function (skill) { player.effects[skill.id] = null; });
      // Own bricks for everybody, unless the balance says this game gives all the same.
      if (!gameTypes[match.mode].sameBricksForAll) player.rngPiece = (seed + id * 0x6C8E9CF5) >>> 0;
      if (!match.shared) { // in Together the board is the shared one
        var field = emptyField(W);
        Object.keys(field).forEach(function (k) { player[k] = field[k]; });
      }
      player.bag = K.firstBag(player);
      K.fillNext(match, player);
      return player;
    }

    function createMatch(config) {
      if (!config || typeof config !== 'object') fail('missing config');
      if (MODES.indexOf(config.mode) < 0) fail('unknown mode');
      var rules = RULES[config.mode], list = config.players;
      if (typeof list === 'number') list = Array.apply(null, Array(list)).map(function () { return {}; });
      if (!Array.isArray(list) || list.length < rules.players[0] || list.length > rules.players[1]) fail(rules.players.join(' to ') + ' players');
      if (!isWhole(config.seed, 4294967295)) fail('seed must be a uint32');
      var own = config.blocks === OWN ? useOwn(config.own) : null;
      var match = {
        v: 2, mode: config.mode, seed: config.seed, tick: 0, level: 0, over: false, winner: null,
        squeeze: false, nextSqueezeTick: -1,
        handling: readHandling(config.handling), skills: config.skills !== false,
        blocks: own ? OWN : setId(config.blocks === OWN ? null : config.blocks),
        rngMode: (config.seed ^ 0x5851F42D) >>> 0,
        shared: null, score: 0, rows: 0, players: []
      };
      if (own) { match.own = own; used = own; }
      if (rules.board) {
        var cols = rules.board(match, list.length);
        match.shared = emptyField(cols);
        match.shared.cols = cols;
      }
      for (var i = 0; i < list.length; i++) {
        var seat = list[i];
        if (!seat || typeof seat !== 'object') fail('bad player');
        match.players.push(newPlayer(match, i, list.length, !!(seat.easy || (config.easy && config.easy[i]))));
      }
      rules.start(match, config.choices); // what the players picked of the numbers a mechanic offers
      match.players.forEach(function (player) { K.spawn(match, player, []); });
      return match;
    }

    // ---------- step ----------

    function advanceTime(match, events) {
      match.tick++;
      if (match.levelClock || match.levelByRows || (match.shared && !match.levelByTime)) return; // there a mechanic counts the level
      var level = Math.floor(match.tick / LEVEL_TICKS) + (match.baseLevel || 0);
      if (level !== match.level) {
        match.level = level;
        events.push({ type: 'levelUp', p: null, level: level });
      }
    }

    function readInput(input) {
      var use = input ? input.use : null;
      return {
        held: input ? input.held | 0 : 0,
        pressed: input ? input.pressed | 0 : 0,
        use: isWhole(use, common.skillsPocket.slots - 1) ? use : null
      };
    }

    function playPieces(match, inputs, events) {
      var locks = { clears: [], plain: [], uses: [] };
      match.players.forEach(function (player, i) {
        if (!player.alive) return;
        var input = readInput(inputs && inputs[i]);
        if (player.piece) K.fallingInput(match, player, input, events, locks);
        else K.idleInput(match, player, input);
      });
      return locks;
    }

    // Solid rows rise and junk falls only for players who just locked without clearing, so never into a falling piece.
    function settleRows(match, plain, events) {
      plain.forEach(function (lock) {
        var player = match.players[lock.p];
        var risen = player.solidOwed;
        addSolidRows(player, events);
        if (lock.lowest - risen < HIDDEN) K.overflow(player); // the whole piece ended up above the window
        if (!player.motion.doomed) K.dropJunk(match, player, events);
      });
    }

    function addSolidRows(player, events) {
      while (player.solidOwed > 0) {
        player.solidOwed--;
        var row = [];
        for (var x = 0; x < W; x++) row.push(K.SOLID);
        if (K.insertRow(player, H, row, player.stats)) K.overflow(player);
        events.push({ type: 'squeezeRow', p: player.id });
      }
    }

    function finishTimers(match, events) {
      match.players.forEach(function (player) {
        var m = player.motion;
        if (!player.alive || m.doomed || player.piece || m.lockTick === match.tick) return;
        player.timer--;
        if (player.timer > 0) return;
        if (player.state === 'clearing') {
          K.collectSkills(match, player, player.clearRows, events);
          K.removeRows(player, player.clearRows, player.stats);
          player.clearRows = [];
          player.state = 'wait';
          addSolidRows(player, events);
          if (m.doomed) return;
        }
        K.spawn(match, player, events);
      });
    }

    function step(match, inputs) {
      if (match.own && match.own !== used) useOwn(match.own);
      if (match.over) return [];
      var events = [], rules = RULES[match.mode];
      advanceTime(match, events);
      var locks = playPieces(match, inputs, events);
      if (locks.clears.length) rules.clear(match, locks.clears, events);
      K.sendSkills(match, locks.uses, events);
      settleRows(match, locks.plain, events);
      K.tickEffects(match, events);
      rules.tick(match, events);
      rules.rise(match, events);
      finishTimers(match, events);
      rules.end(match, events); // who is out, is it over
      return events;
    }

    // a match saved by an older version: block sets have ids now
    function upgrade(match) {
      if (match.own) useOwn(match.own);
      if (match.blocks === setId(match.blocks)) return match;
      match.blocks = setId(match.blocks);
      match.players.forEach(function (player) {
        if (!player.motion) return;
        player.motion.set = match.blocks;
        delete player.motion.plain;
      });
      return match;
    }

    function hash(match) {
      var text = JSON.stringify(match);
      var a = 0x811c9dc5, b = 0x01000193;
      for (var i = 0; i < text.length; i++) {
        var c = text.charCodeAt(i);
        a = Math.imul(a ^ c, 0x01000193);
        b = Math.imul(b ^ c, 0x85ebca6b);
      }
      return ('0000000' + (a >>> 0).toString(16)).slice(-8) + ('0000000' + (b >>> 0).toString(16)).slice(-8);
    }

    return {
      TICK_HZ: K.TICK_HZ, W: W, H: H, HIDDEN: HIDDEN,
      ACTION: ACTION, CELL: CELL,
      MODES: MODES,
      GAMES: GAMES,
      // plain: a block of the first set
      PIECES: !game.keys ? game.pieces : game.pieces.map(function (p) {
        return { id: p.id, name: p.name, shape: p.shape, plain: sets[setIds[0]].bag.indexOf(p.id) >= 0 };
      }),
      BLOCK_SETS: setIds.map(function (id) { var s = sets[id]; return { id: id, name: s.name, potatoTo: s.potatoTo, blocks: s.bag.slice() }; }),
      setId: setId,
      READY: READY,
      useOwn: useOwn,
      skillSet: K.skillSet,
      // the set a match or a choice is played with, as the screens need it
      setOf: function (id) { var s = sets[id] || sets[setIds[0]]; return { id: s.id, name: s.name, potatoTo: s.potatoTo, blocks: s.bag.slice() }; },
      upgrade: upgrade,
      SKILLS: K.SKILL_LIST.map(function (s) {
        return { id: s.id, name: s.name, target: s.target, games: s.games.slice(), bot: s.bot || null, wobble: s.wobble || null };
      }),
      createMatch: createMatch,
      step: step,
      cellsOf: K.cellsOf,
      eyeCell: function (type) { return K.FACE_CELL[type - 1]; },
      ghostY: K.ghostY,
      collides: K.collides,
      hash: hash
    };
  }

  var RowdyEngine = build(Core.GAME);
  RowdyEngine.build = build;

  if (typeof window !== 'undefined') window.RowdyEngine = RowdyEngine;
  else globalThis.RowdyEngine = RowdyEngine;
  if (typeof module !== 'undefined' && module.exports) module.exports = RowdyEngine;
})();
