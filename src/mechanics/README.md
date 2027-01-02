# Mechanics

What a game type is made of. One file each; the file name is the id. One that also shows something on the screen is a folder with `rules.js`, `look.js` and `words.json`. A game type lists the ones it uses, with their numbers, in [balance.json](../balance/balance.json); they act in the order of their keys there. [core/mechanics.js](../core/mechanics.js) puts them together.

| Mechanic | What it does |
|---|---|
| `sendJunk` | cleared rows cancel your waiting rows and send the rest to a rival |
| `cutTime` | a clock per player; cleared rows take time from a rival (gives `clock`) |
| `hotPotato` | one bomb with a fuse, thrown on by clearing |
| `floorRise` | after a while the floor comes up |
| `lastStanding` | who is out, who wins |
| `timedLevels` | a level after so many seconds, or at once after so many rows (rivals: by time only) |
| `rowLevels` | a level every few rows, and the points of a clear times the level; rivals each have their own |
| `scoreRace` | a time and a finish level, a level per player; the most points win |
| `sharedBoard` | one wide board for everybody, shared score and level |

## Interface
`RowdyMechanics.add(id, { keys, gives }, make)`. `keys` are the numbers it needs, `gives` what a skill may `need`, `choices` the keys the players may pick before the start (each `{ "pick": [...], "first": n }`; the screens show them by themselves). `make(K, N)` gets the engine's kit and its numbers and returns any of:

| Hook | When |
|---|---|
| `board(match, count)` | the match is made: width of one board for everybody |
| `start(match, choices)` | the players are there, before the first pieces |
| `lock(match, player, cells, events, locks)` | a piece has landed. Return `true` to replace the normal clearing on your own board |
| `clear(match, clears, events)` | somebody cleared rows on their own board this tick |
| `tick(match, events)` | every tick |
| `rise(match, events)` | every tick, after all `tick` |
| `out(match, player)` | a player is going out (called by `lastStanding`) |
| `end(match, events)` | last: who is out, is it over |
| `dropAtOnce()` | most sent junk rows that fall together |

A new moment of a match is a structural change: ask the owner.

## look.js
`Looks.add('mechanic', id, look)`. Any of these, and no other:

| Key | |
|---|---|
| `events` | by event type (`attack:<kind>` for attacks): `function (ev, a)` |
| `sounds`, `flights` | its sounds and flying things, by name |
| `coming(match, p, a)` | what hangs over a window instead of the rows on the way |
| `awning(mod, a)`, `inWindow(mod, a)` | what it builds on a window; `over(mod, player, a)` keeps it up to date |
| `tick(match, a)` | every tick of a running match |
| `label` | the name of the shared window |
| `choices` | the label of each of the rules' `choices` |
| `signs` | a small SVG picture for each of them, drawn in `currentColor` |
| `units` | what is written after the number of one, if anything |
| `track` | the keys that share one bar on the game's card, lowest numbers first |

`a` is what the stage offers (`onStage` in `ui/stage/events.js`).

## Add, remove
Add a file or folder here, give it to a game type in `balance.json` and explain its keys in [balance/README.md](../balance/README.md). To remove one, delete it and its entries.

## Checks
The guard: the file or folder is named after its id, a folder has these three files and keys and its words in every language, every game type has exactly its `keys`, every skill's `needs` is given, rules never touch the page or chance, no id written in core or screens. The golden replay: the same matches as before.
