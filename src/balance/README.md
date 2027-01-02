# The numbers of the game: balance.json

Every number that decides how the game feels is in `balance.json`, and nowhere else. The build puts the file into the page; the game never fetches it. The file has `//` comments, so it is read with `read.js`, not with plain `JSON.parse`. Every key is also explained here. Times are in seconds. Factors are decimals (0.5 = half). `null` means: off in this game.

After a change run `node tools/guard.mjs`, `node --test test/*.test.mjs` and `node tools/balance.mjs`. Try a number without saving it with `--set`, for example `node tools/balance.mjs --mode battle --set gameTypes.battle.mechanics.floorRise.afterSeconds=120`.

## `common`: for every game

| Key | Meaning |
|---|---|
| `fall` | the falling pieces |
| `secondsPerRow` | seconds to fall one row at level 1; smaller is faster |
| `levelTimeFactor` | each level keeps this share of the time of the level before |
| `secondsPerLevel` | a new level starts after this many seconds (a game that counts rows or has `timedLevels` ignores it) |
| `fastestSecondsPerRow` | no row falls quicker than this |
| `lockSeconds` | time a landed piece can still be moved |
| `lockResetMoves` | this many moves may start the lock time again |
| `easy` | the Easy box next to a player |
| `easy.fall` | rows take this many times longer |
| `easy.lock` | lock time in seconds (not a factor) |
| `easy.attacks` | share of the junk that gets through, rounded up |
| `easy.effects` | share of the time that rush, cloud and press last |
| `easy.clock` | Beat the clock: seconds at the start |
| `skillsPocket` | the skills a player keeps |
| `slots` | how many skills fit |
| `appearAfterPieces` | one in this many pieces carries a skill |
| `yoohoo` | the "yoohoo" voice |
| `fromRows` | it is heard when this many rows or more break at once |
| `secondsApart` | it is not heard again sooner than this; 0: every time |
| `junkMaxWidth` | widest solid thing in a junk row, in cells |

### `common.skills`
One entry per skill: `bomb`, `rush`, `cloud`, `press`, `boomerang`, `clock`. Which games use it is in `gameTypes`. The `rules.js` of a skill folder names its own keys besides `target` and `weight`, and what it `needs` (the clock skill needs a game with a clock).

| Key | Meaning |
|---|---|
| `target` | `self` = you, `rival` = the player you aim at, `guard` = works by itself |
| `weight` | how often it is picked, compared with the other skills the game uses |
| `rows` | bomb: rows it clears; press: rows the ceiling comes down |
| `seconds` | rush, cloud, press: how long it lasts; clock: seconds added |
| `speed` | rush: rows take this share of their normal time |
| `room` | press: rows that always stay free above the pile |

### `common.score`
| Key | Meaning |
|---|---|
| `rowPoints` | points for clearing 0, 1, 2, 3, 4 rows at once |
| `streakBonusPerClear` | extra points for each clear after the first in a row |
| `streakBonusMax` | the streak bonus never goes above this |
| `fullPocketSkillPoints` | points for a skill won while the pocket is full |
| `rivalOutPoints` | points when a rival goes out |
| `winPoints` | points for winning |

## `blockSets`: which blocks are dealt
One entry per choice of blocks, on the last card; the key is its id (`bricks`, `rowdy`). The last one is the choice of a first visit.

| Key | Meaning |
|---|---|
| `name` | the name on the card; translated in `src/lang/` |
| `blocks` | names of [blocks.json](../blocks/blocks.json), in the order of the bag |
| `potatoTo` | Hot potato: `next` = it flies to the next rival, `anyone` = to any rival |

## `gameTypes`: one entry per game
Their order is the order of the games.

| Key | Meaning |
|---|---|
| `id` | the id of the game |
| `description` | one short sentence for the reader; the game does not show it |
| `players` | fewest and most players |
| `sameBricksForAll` | `false` = every player gets their own bricks; `true` = all get the same, in the same order. No effect with one player |
| `team` | the id of the same game played together. The two share one card with a switch, Rivals or Together; one person alone gets only this one |
| `variantOf` | the id of the game this is another way of. They share one card, with a switch between them |
| `stars` | points for one, two and three stars, shown to one person alone |
| `skills` | the skills of the game, for each block set: `bricks`, `rowdy` |
| `bricks`, `rowdy` | per skill: `{}` = used, with the numbers in `common.skills`. A skill not listed is not used |
| `mechanics` | what the game is made of ([src/mechanics](../mechanics/README.md)). The order of the keys is the order they act in |

### Mechanics and their numbers
Every mechanic takes exactly these keys. Lists by player count are `[1 player, 2 players, 3 players, 4 players]`; inside each, the value for clearing 0 to 4 rows. `null` for 1 player: there is no rival. The count is the players who started the game.

| Mechanic | Key | Meaning |
|---|---|---|
| `sendJunk` | `junkRowsSent` | junk rows sent to a rival (also what you cancel of your own waiting rows) |
| `sendJunk` | `junkWarningSeconds` | time before the junk may fall |
| `sendJunk` | `junkDropAtOnce` | most junk rows that fall together |
| `sendJunk` | `junkMaxQueued` | most junk rows that can wait |
| `cutTime` | `rivalSecondsCut` | seconds taken from a rival and given to you |
| `cutTime` | `startSeconds` | time on every clock at the start |
| `cutTime` | `safeSeconds` | nobody is taken below this |
| `cutTime` | `doubleSpeedAfter` | from this many seconds clocks run at double speed |
| `cutTime` | `speedUpEverySeconds` | and one step faster again this often |
| `hotPotato` | `rivalFuseSecondsCut` | fuse seconds burnt by a rival's rows |
| `hotPotato` | `gapSeconds` | wait after a blast before the next potato (the first one comes with the first cleared row) |
| `hotPotato` | `fuseSeconds` | fuse of a new potato |
| `hotPotato` | `minFuseSeconds` | the least fuse a receiver gets, and rivals cannot burn below it |
| `hotPotato` | `firstBlastRows` | rows dropped by the first blast |
| `hotPotato` | `extraRowsPerBlast` | rows added for each blast after that |
| `hotPotato` | `maxRowsPerBlast` | most rows one blast drops |
| `floorRise` | `afterSeconds` | the floor starts to rise after this long |
| `floorRise` | `everySeconds` | once it rises, one row this often |
| `timedLevels` | `secondsPerLevel` | a new level after this many seconds (these games ignore `fall.secondsPerLevel`) |
| `timedLevels` | `rowsPerLevel` | rows cleared since the last level that bring the next one at once |
| `rowLevels` | `rowsPerLevel` | rows for the next level; the points of a clear are multiplied by the level. With several players everybody has a level, a speed and a multiplier of their own |
| `scoreRace` | `rowsPerLevel` | rows a player clears for their next level |
| `scoreRace` | `minutes` | how long a race can take: `pick` = the choices before the start, `first` = the one marked |
| `scoreRace` | `startLevel` | the level everybody starts at (higher = faster pieces), `pick` and `first` as above |
| `scoreRace` | `finishLevel` | whoever reaches this level ends the race, `pick` and `first` as above |
| `sharedBoard` | `columns` | width of the shared board for 1, 2, 3 and 4 players |
| `sharedBoard` | `rowsPerLevel` | rows to clear for the next level; `0` = the level comes with time (`timedLevels`) |
| `sharedBoard` | `goalRows` | rows the team clears together to win; the game ends there and nobody is out; `0` = no goal |
| `sharedBoard` | `pointsTimesLevel` | `true` = the points of a clear are multiplied by the level |
| `lastStanding` | none | a player who is over the top or out of time leaves; the last one wins |

## `computer`: the four levels
`easy`, `normal`, `hard`, `expert` have the same keys. Pairs are `[shortest, longest]` seconds; every piece draws its own.

| Key | Meaning |
|---|---|
| `look` | time to look at a new piece before the first move |
| `press` | time between two key presses |
| `check` | last look before the piece is dropped |
| `wobble` | how far off its judgement may be |
| `slip` | chance to go one column too far, then come back |
| `miss` | chance to end one column off |
| `slam` | chance to drop the piece at once; otherwise it holds Down |
| `dream` | chance to look away for a moment |
| `notice` | time it takes to notice danger |
| `next` | `true` = it also plans the next piece |
| `hold` | `true` = it holds a key down for long ways |
| `greed` | how much it waits to clear several rows at once (0 = clears at once) |
