# Rowdy Bricks: the rules of the game

This file is the source of truth for what the game does. Code follows it, not the other way round. To change the game, change this file in the same pull request.
All numbers live in `src/balance/balance.json` (explained in the README next to it). Numbers in this file are there to explain; if they differ, fix one of them in the same pull request.

Who it is for: children of 4 to 11 and the grown-ups next to them, on one device. A round should be understood without reading.

## 1. The window
- Each player has a window 9 cells wide and 17 high. In Together everybody shares one wide window: 14 cells wide for one or two people, 21 for three and 28 for four.
- Pieces fall one at a time. Move, turn both ways, go down faster, slam. A full row disappears.
- While a piece is in the air, also on the last row before it lands, you may move it sideways as often as there is room: these moves do not count, and they do not slow its fall. Once it has landed it can still be moved for half a second (longer on Easy). A move or turn starts that time again, at most 12 times; reaching a lower row gives all 12 back.
- A shadow shows where the piece will land, for a player on Easy only (§5). The next two pieces are always shown.

## 2. The two kinds of blocks
| Choice | What falls |
|---|---|
| **Bricks** | Six simple shapes: a mat (3 in a line), a shelf (a corner of 3), the square, the step and two corners of four. Never anything else. |
| **Rowdy** | The mat, the shelf, the square, the step, two corners of four, two long stairs (5), and the bath (5), sofa (5) and broom (5). |
| **My set** | What the player picked: 5 to 12 blocks, from the ones above and own drawings of any number of squares on a 5 by 5 grid, joined or apart, no shape twice. A player keeps at most 5 sets. Skills and hot potato as with Rowdy. It gets a funny name. In Link Play everybody plays with the blocks picked by the one who started. |

## 3. The games
### Against each other (2 to 4 players, or 1 against the computer)
Every player gets their own random bricks, the computer too. Against the computer (not in Together, which has one window) the screen is the one of Link Play (§6). The skills come to all after the same number of pieces.

**One person on a phone or a tablet** (Solo, against the computer, Link Play) has the buttons where two people at one screen have them: the name, the pocket and the arrows on one side, the next pieces, Slam, Down and the turns on the other. The window is in the middle and as big as the screen allows. On an upright phone the arrows and the turns go under the window; on a phone held sideways the window reaches the top and Home, pause and sound move to the top corner above the arrows. **With a keyboard** the window of one person is in the middle of the screen.

1. **Battle.** Every row you clear goes to a rival, one for one, except that four rows cleared at once send only two. It drops on the pile as a row of junk with one gap. Rows removed by a bomb are not sent. Rows waiting to fall on you are cancelled by rows you clear. Skills: bomb, rush, cloud, press, boomerang.
2. **Beat the clock.** Everybody has a clock. Every row you clear takes time from a rival. Your clock at zero and you are out.
3. **Hot potato.** One potato, one fuse. The first potato comes after the first row is cleared, not after a time. Clear a row to throw it: with Bricks to the next player, with Rowdy blocks to a random other player who is still in. The game says which before it starts. Whoever holds it when it goes off gets junk.

**In Beat the clock and Hot potato the rows you clear never fall on a rival: they only take time or throw the potato. Both come in two kinds, chosen with the blocks:**

- **Bricks (simple):** only the bomb, and in Beat the clock also the clock.
- **Rowdy (full):** all skills are in play: bomb, rush, cloud, press, boomerang (it also throws the potato back), and in Beat the clock the clock.

4. **Race.** Nobody can hurt anybody: every row is points, nothing more. The only skill is the bomb. The race ends when the time is up or when somebody reaches the finish level, and **the most points win**; equal points, nobody wins. A player goes up one level for every 5 rows of their own. Who is out keeps their points and can still win. When only one is left and already has the most points, the race ends.
   Before the start the players may pick, on the last card: **Minutes** 2, 3 or 5 (3), **Start level** 1, 2 or 3 (1; higher = faster pieces from the start) and **Finish level** 5, 7 or 10 (5). The numbers are in `balance.json`.

Battle always has everything, with either kind of blocks.

### Speedy and Step Up (1 to 4 people, or one against the computer)
Two games, each played alone, as rivals or together. One person alone gets only the solo game, on one card with the switch for the two. Two or more (also against the computer and in Link Play) find one card for the two games, called **Rowdy**, with a switch of pictures for Speedy (an hourglass) or Step Up (stairs) and under it a switch of pictures: **VS** for rivals (first marked) or a **heart** for together (below). The switches stay as they were left. While a game is played, its name stands faint in the corner of every window (for these two: Rowdy with the hourglass or the stairs).

**Rivals:** everybody has their own window and the last one in it wins. In Speedy the level comes with time, every 60 seconds, for all; rows do not bring it sooner. In Step Up everybody climbs with their own rows, with their own level, speed and points times level. There is no goal.

**Alone:** **Speedy:** a new level every 60 seconds, or at once when 5 rows are cleared before that. **Step Up:** a new level every 5 rows, and the points of a clear are multiplied by the level (level 3: three times). Each has its own best scores and stars.


- One window, no rival and no computer. Both key sets work.
- Fill rows for points; the game speeds up with the level. A full window ends the game.
- The sill under the window shows the way to the next level, with the pet of the place at its end: it fills from left to right, in Speedy with the time, in Step Up row by row. At a new level the pet pops up with the number of the level.
- The five best games are shown at the end (see Best scores). One to three stars for the points. The only skill is the bomb.

### Together: Team Speedy and Team Step Up (2 to 4 people, or one against the computer)
One piece falls into the shared wide window for each player. This is **Together** on the switch of Speedy and Step Up; Solo does not offer it. Against the computer, you and the computer share the window; its score counts for one person. The score, the rows, the level and the pocket are shared, and anybody may use what is in the pocket. A new level makes the pieces fall faster and the bricks change colour a little. Skill: bomb, in the shared pocket. The game ends when the pile reaches the top. There is no loser: the end screen shows level, score and the best score on this device for that number of people.

Two games to choose from, each with its own best scores:
- **Team Speedy:** a new level every 60 seconds, or at once when the team clears 10 rows before that. The sill under the window fills until the next one.
- **Team Step Up:** a new level every 10 rows, and the points of a clear are multiplied by the level. The sill fills row by row. The team has a goal: 30 rows cleared together. When it is reached the game ends with **"Goal reached!"**; nobody is out and nobody wins alone.

## 4. Skills
A piece sometimes carries a skill in one cell. Clear that row and the skill goes into your pocket. The pocket holds three. **You choose which one to use by tapping it.** On a keyboard the item key uses the marked skill and holding it moves the mark to the next one; a controller does the same.

| Skill | What it does | On whom |
|---|---|---|
| Bomb | Clears your three lowest rows at once. Nothing is sent. | You |
| Rush | Their pieces fall much faster for a few seconds. | A rival |
| Cloud | A cloud hides part of their window for a short time. | A rival |
| Press | Pushes their ceiling two rows down for a while, then it goes back up. It stops above the pile and never knocks anybody out by itself. | A rival |
| Boomerang | Works by itself: while it is in your pocket, the next skill sent at you flies back to the sender. Used up once. A skill that has flown back does not fly back again. | Protection |
| Clock | Adds seconds to your own clock. | You |

There are no other skills, no cherries, no umbrellas, no extra lives in a piece. A new skill needs: a row in this table, a folder in `src/skills/` (rules, icon, How to play card, words), a balance entry, tests.

## 5. Winning
- One game is one run. There are no lives and no second chance inside a game.
- The pile reaches the ceiling: you are out. The last one in the window wins (in Race the points decide, see above). The end screen says **"Winner: <name>"**. If the last ones go out together, the one with the most rows wins; if that is a draw, nobody wins.
- The end screen keeps the score of that game, with a button to play again and a button to go Home. Playing again starts the score from zero.
- **Easy** is a kindness per player: slower pieces, a shadow that shows where the piece will land, and only half of the junk sent at them arrives (rounded up). It is one more exception to the rule above.
- After a while the floor rises for everybody, so a round ends in about two to three minutes (Race has its own time and no rising floor).

### Score and best scores
- The score is on screen during play in every game. It flashes yellow when points are won. The points are in `common.score` of `balance.json`.
- **Best scores** is the trophy button on Home, with no words on it. It lists the five best games of each game type with their dates, the character or team who played it, the level where the game has one, stars on the first place of a game that gives them (a gold, silver or bronze cup for the first three, a medal for the fourth and fifth); games with scores come first, and a game not played yet shows an empty cup. Team Speedy and Team Step Up have one list for each number of people, and the list of Together from before belongs to Team Step Up for two. A finished game adds one score: in a game against each other, the highest score of a person (never the computer's). A game left early adds nothing.
- When the game enters that list, the end screen shows **"New best!"** with the cup or medal of its place, and confetti rains (more for first place; none with reduced motion).
- The lists are kept in this browser only (`localStorage`, key `rowdy.board`). No names, no account, nothing leaves the device.

### Sticker album
The album is part of the game. It is a card on Home, shaped like a book, with a few stickers that change every few seconds (won ones in colour, shadows of the others) and how many were found.
- **Three books:** the **Passport** (a stamp for every country place), **Pets** (the pet of every other place) and **Friends** (the characters). The album and each book say how many were found out of all.
- **Finding one:** the Passport is listed A to Z by the name the player reads, with the letters down the side, as the countries of "Where?" are: a letter jumps to its place.
- **Winning:** a finished game, won or lost, alone or together, counts one game for its place and for each person's character. 5 games win the sticker. A game type or a place may ask more of a game before it counts.
- **Frames:** playing on gives a won sticker a frame: gold at 15 games, many-coloured at 30, gold with colours and twinkling stars at 50. The highest one is worn.
- **What is next:** the cards and the books show how many games are still needed, and for what. The card of one sticker shows it without words: a ring that fills, the next frame in it, and the games counted out of the games needed. After a game a card says so on the first game of a sticker and when the next step is 2 games away or less.
- **The road:** while a place's sticker is not won, it walks along a road on the awning, a step for every row the people at this device clear. At 5 rows the game counts for the place there and then (once), and the 5th game wins the sticker on the road.
- **Who collects:** the computer collects nothing. In Link Play each device collects its own. A game left before the end counts only what the road reached.
- **A win** is celebrated with a card that says what was won and why, confetti and balloons.
- **Seeing it:** where the theme is chosen, a won one has a check mark and one still to be won has an empty dashed frame. A tap on a sticker still missing opens a card that says how to win it. A special place can wear a sign; none does now.
- **Nothing to lose:** no streaks, no luck, no dates, the album locks nothing (see "Hidden worlds and friends" below), nothing to buy. It stays on the device.

The numbers (games for each step, how near is near) and the special places are settings of the module ([album.json](../../src/modules/album/README.md#albumjson)). How it is built: [its README](../../src/modules/album/README.md).

### Hidden worlds and friends
Some places and characters are won by playing.
- **Stars:** each finished game of at least 2 minutes gives 1 star, win or lose; time in the pause does not count. A shorter game gives none, but it still counts for the mascot. The stars you hold show on the button that plays, over the places, where a character is chosen and on the card of a finished game that gave one. They cover nothing.
- **Hidden worlds:** 12 worlds and every country but Greece, Cyprus, France, Italy, Spain, Germany, the United Kingdom, Portugal and the Netherlands start hidden, as shadows with a price. The country of the device language starts open too. A world costs 10 stars, a country 3; the child chooses which.
- **Characters:** the first group (the brick shaped ones) is always open. Each character of the second group costs 5 stars.
- **Mascots:** every world that is not a country has its mascot as a character, a shadow below the others. 5 finished games in that world reveal it. A hidden world is opened first.
- **What was played stays:** a world already played before this stays open. A character already played with stays open. "Surprise" only visits open places.
- **Nothing to buy:** stars are never sold. It stays on the device. The numbers and lists are [settings](../../src/modules/rewards/README.md).

### Secret codes
The lock in Settings (not in the pause) takes a code of four faces (Link Play has three); never numbers or letters. A right code gives stars, opens every character, opens every world, or fills the sticker album. It lasts until the code that switches all off, and never saves over what the player has. The list: [the codes module](../../src/modules/codes/README.md).

## 6. How a game starts
Home has big picture cards, the ways to play and, with them, the album (a card shaped like a book), then Tutorial, and three picture buttons: the trophy (Best scores), a wrench (Settings) and a speech bubble (Info).

| Card | Who plays | The first card after it asks |
|---|---|---|
| **Solo** | one person, no computer | the character, with everybody on the card itself |
| **Vs Computer** | one person against the computer | the character |
| **Party Play** | 2 to 4 on one screen | how many (2, 3, 4) and the characters |
| **Link Play** | 2 to 4 devices (below); shown only where it can work | start a game or join one |

The Solo card shows no word and no character: one big play button (a screen reader says "Solo").

**Play again.** After the first match started on this device, Home has a button with the last match (where it stands, or whether it shows, is set in `src/ui/home/home.json`; as shipped, a card in the middle of the carousel on a phone, and a button above the cards elsewhere): its character, its place, the game and who plays. One tap starts it with the same choices (players, characters, place, game, blocks and difficulty); a "Surprise" place stays a surprise. It does not bring back a Link Play match.

Then come the other cards, with big pictures and a Back button:
1. **Who plays?** (the table above). In **Solo** it shows no question: the stars held are at the top, every character is on the card, and the chosen one is bigger, has a tick and hops when tapped. Next keeps it; a tap on another one changes it. The top and the two buttons stay still: only the characters scroll, and only the chosen one keeps moving. **Easy** is a small button with a sleepy face beside Next; a tick shows that it is on.
2. **Where?** (no title on screen) The theme, in groups. A tap marks it and **Next** goes on. The top of the card stays put while the places scroll, and every group has its letters down the side: a letter jumps to its place.
3. **Which game?** (no titles on screen) The last card: the game (Beat the clock, Race, Battle, Hot potato, Speedy and Step Up for two to four people and against the computer, these two on one card with its switches, an hourglass or stairs, and VS or a heart (§3); Solo has that card with the first switch only. Against the computer every game's card has its four faces: how tough it is), the numbers a game lets the players pick (Race) on its own card: the minutes, and one bar for the start and finish levels, tapped or slid, then the blocks (Bricks or Rowdy, remembered) and **Start now**. The game and the blocks are each a carousel: swipe or arrows, the one in the middle is marked ([cards](../../src/ui/cards/README.md)). A tap only marks; only Start starts.

After Start, when two or more play (Vs Computer and Link Play too; not alone), a card shows them big for under two seconds: with **VS** when they play against each other, on one colour with a heart when they are a team. A tap or a key skips it (not on Link Play, where all devices start together), and it is off when the funny scenes are. Then confetti flies and **3, 2, 1** starts the game: there is no welcome and nobody is asked whether they are ready. (A match opened again after a reload, or on a screen that has to be turned first, waits with a ready window.) The last choices are remembered and marked (a game alone does not make it forget the game last played with others), and the chosen place is on screen when **Where?** opens. Which blocks fall (Rowdy on a first visit) is chosen there only. The rare options are in the menu of **Settings**, never on the way to the game.

**The menu.** Settings (from Home) and the pause show the same picture buttons, each with one small word: **Sound** and **Music** (on or off), **Controls** and the **language**. Settings has one more, **My blocks** (a paintbrush): the player's own sets, and the editor at once when there is none yet. A button never changes colour: what is off or not chosen is crossed out. The pause has above them a big play button, **Again** and **Home** (both ask first). **Controls** has its own page: touch screen or keyboard (from Home), where the players sit (two or more), the keys or the buttons, and the controllers.

Where Next, Start, back and the X of a card are: [CARDS](CARDS.md).

In Beat the clock a full window puts you out too. In Together, pieces that lock into each other in the air land as one after half a second.

### Link Play (2 to 4 devices on one Wi-Fi)
- Home, **Link Play**: one player starts a game, the others join it. The two buttons are big pictures over a few words: a flag to start, friends and a plus to join. No names, no typing, no camera.
- Under them a QR code with a character in its centre shows where the game is found; two buttons choose the website or Google Play (the app starts on Google Play). It is not for joining.
- A game is named by three pictures out of eight. Devices on the same Wi-Fi see it listed; anyone can also tap its three pictures.
- Each player keeps their own character; if two are the same, the later one gets the next free one.
- The starter first sees only the three pictures. When friends join, the card says they are connected and **Next** leads to the choice; an arrow top left goes back to the pictures.
- The starter picks the game (Battle, Beat the clock, Hot potato, Race, Speedy, Step Up, these two on one card, as rivals or together) its numbers and the blocks; a tap on the card of the game starts the match (the blocks are picked before it; there is no Start button). Their last place and skills count. Nobody joins a match that has started.
- On a phone or a tablet each device shows its own window big with its buttons and the others small, above the next pieces. With a keyboard all the windows stand side by side, as with people at one screen. Together shows the one shared window.
- If a device stops matching the starter's, it takes the starter's match by itself.
- There is no pause. Only the starter can ask for a rematch. A guest who leaves is left out; if the starter leaves, the match ends for all.

## 7. Learning
- **Tutorial** opens one page with a picture of every game and every skill. A tap on one opens its card: a moving picture and one short sentence.
- **Try it** (a button on that page): a short practice window: move, turn, slam, clear a row, use a bomb. It can be left at any time.

## 8. Fair play
- The same start and the same presses always give the same game.
- Simultaneous attacks are ordered at random, so no seat is better.
- The computer sees and presses only what a person could.
- No purchases, no adverts inside a round, no daily-streak pressure, no personal data.
