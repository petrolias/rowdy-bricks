# The engine: what the rest of the app may rely on

`RowdyEngine.createMatch(config)` gives a plain JSON match. `step(match, inputs)` moves it one tick (60 a second) and returns the events. No DOM, no clock, no `Math.random`.

`config`: `{ seed, players, mode, blocks, easy: [bool], skills: bool, handling, choices }`; `mode` is one of `E.MODES`, `blocks` the id of a block set (`'bricks'`, `'rowdy'`).
`choices` is optional: `{ key: number }` for the numbers a game lets the players pick (`E.GAMES[].choices`); what is not offered is ignored.
`players` is a number or a list of `{ easy }`. How many a game takes is its `players` in `balance.json`. `blocks` is the second set if missing (`'plain'` and `'all'`, the values before the sets had ids, mean the first and the second), `skills` true if missing.

`inputs[p]`: `{ held, pressed, use }`. `use` is the pocket slot (0..2 with three slots) tapped or chosen this tick, otherwise `null` or missing. The `USE` bit of `ACTION` does nothing in the engine. Which slot is marked on a keyboard is the page's business.

## Lists
- `E.PIECES`: `[{ id, name, shape: ['X..','XXX','...'], plain }]`, ids 1..16: 1 bar, 2 square, 3 step, 4 corner J, 5 corner L, 6 zigzag S, 7 zigzag Z, 8 mat, 9 shelf, 10 bath, 11 sofa, 12 broom, 13 stair S, 14 stair Z, 15 pair S, 16 pair Z (1, 6 and 7 are dealt by no set). `plain` is true for the blocks of the first set. The list comes from `src/blocks/blocks.json`: the id is the position of the key. `E.cellsOf(id, rot)`; `E.eyeCell(id)` is the index in that list of the cell that wears the face.
- `E.SKILLS`: `[{ id, name, target: 'self'|'rival'|'guard', games, bot, wobble }]` (the last two are for the computer). `E.GAMES`: `[{ id, name, players, stars, board, mechanics, skills: { set: [ids] }, choices: [{ key, mechanic, pick, first }] }]`, what the screens ask instead of naming a game. `E.MODES`: the ids of `gameTypes`, in order: `['battle','clock','potato','race','teamspeedy','coop','solo','climb']`.
- `E.BLOCK_SETS`: `[{ id, name, potatoTo: 'next'|'anyone', blocks: [piece ids in bag order] }]`. `E.setId(value)` turns any saved value into an id.
- Own set: `createMatch({ blocks: 'own', own: { blocks } })` keeps it in `match.own`; `E.useOwn(set)` makes it the set `own` (codes from 26), `E.setOf(id)` is a set as `BLOCK_SETS` lists one, `E.READY` the block names a set may take.
- `E.upgrade(match)`: a match saved by an older version, changed in place; call it before playing one on.
- Board codes `E.CELL`: `0` empty, `1..16` piece id, `SOLID: 20` (risen floor), `JUNK: 21` + sender's seat (21..24), `BLAST: 25` (what a blast drops).

## The match
`v: 2, mode, tick, level, over, winner, blocks, skills, squeeze, bomb (the potato; only in a game type with `hotPotato`), players, shared, rows, score`.
A game that raises the level by rows (`rowLevels`, or `sharedBoard` with `rowsPerLevel`) adds `levelByRows` (rows for each level); `rowLevels` adds `player.times` (what the points of a clear are multiplied by), and with several players per player `level` (their own, 1 first) and `speed` (their level for the fall, 0 first), announced by `raceLevel`. `timedLevels` adds `levelClock` (`{ every, tick, rows }`: the ticks a level lasts, and the tick and the rows at the last level).

`player.board`, `links`, `goods` are flat arrays, `y * cols + x`. `goods` holds the skill id in that cell or `0`. `piece`: `{ type, rot, x, y, good: {id, cell} | null }`; `nextGoods` the same beside `next`.
`player.pocket`: skill ids, oldest first, at most 3. `player.clock`: ticks (clock mode; in a race the time left, the same for everybody).
A race also has `match.race` (`{ end, start, finish }`, `end` in ticks), `match.baseLevel` (levels added to the one from the time) and per player `level` (their own) and `goal`.
`player.effects`: `{ rush, cloud, press }`, each `null` or `{ from, end, total }` in ticks; `press` also has `rows`, how far the ceiling is down now (0..2; row `HIDDEN + rows` is the first free one).

Coop: `match.shared` is `{ cols: 14, board, links, goods, boardRev, pocket, clearRows, timer }`; the players have no board or pocket of their own, only `piece` and `next`. `match.level` (0 first), `match.rows`, `match.score`. `E.collides(match.shared, ...)`, `E.ghostY(match, p)`.

## Events
- Pieces: `spawn {p, piece}`, `move {p, dx}`, `turn {p}`, `slam {p, rows, x, y, piece, rot}`, `lock {p, cells, piece}`, `clear {p, rows, n, streak}`.
- Skills: `gotSkill {p, id}`, `useSkill {p, id, slot}`, `effectStart {p, id, from}` (p is who it is on), `effectEnd {p, id}`, `boomerang {p, to, id}` (p held it, to is where it flew back; id may be `'potato'`), `bomb {p, rows}`.
- Battle: `sentRows {p, to, n}`, `junkLand {p, rows, from, cells}` (from `null` for a blast).
- Clock: `attack {p, to, kind: 'time', amount}` (ticks). Potato: `bombNew {p}`, `attack {p, to, kind: 'potato', amount}` (fuse ticks), `fuseCut {p, amount}`, `boom {p, rows}`.
- `blocked {p, kind: 'junk'|'time'|'potato'|'skill', amount?, id?}`.
- Rest: `out {p, place}` (in a race `place` is `null`: places come at the end), `raceLevel {p, level}`, `coopLevel {level}`, `levelUp {level}`, `squeezeStart`, `squeezeRow {p}`, `matchEnd {winner|null}` (coop: always `null`).

## Adding a skill, a mechanic or a game
A skill is a folder in `src/skills/`, a game type an entry of `gameTypes` in `src/balance/balance.json` with a folder in `src/modes/`, a mechanic a file or folder in `src/mechanics/`; each folder's `README.md` gives the interface. The page loads them by itself (`src/files.mjs`). Numbers are explained in `src/balance/README.md`. `player.effects` has one entry per lasting skill, in their order. An event of a guarding skill and of the bomb has the skill's id as its type.
