# Choice cards

The cards a player picks from: one question, big pictures. This folder holds their settings and the carousel.
The look in general is in [AESTHETICS](../../../docs/game/AESTHETICS.md); this page does not repeat it.

## How it fits together
| Part | Job |
|---|---|
| `cards.json` | what each question shows, and how: the settings, no code |
| `carousel.js` | the carousel. It is given items and a style; it knows nothing about games or blocks. Home uses it too, with its own buttons (`item.el`, [home](../home/README.md)) |
| `parts.js` | the page dots and the drawn arrows, for the carousel and every other screen that shows them |
| `src/ui/choose/cards.js` | `choiceCards()`: reads the settings, draws a carousel or a grid, says what a choice does |
| `src/styles/10-cards.css`, `11-carousel.css` | how a grid and a carousel look |

`build.mjs` puts `cards.json` into the page as `RowdyCards`. To use the carousel on another screen, add an entry under `cards` and call `choiceCards()`.

## A game in the cards
Every game's card is drawn by the same code. What is its own lives in its own folder:

| What | Where |
|---|---|
| players, skills, mechanics | its entry in `gameTypes`, `balance/balance.json` |
| name | `modes/<id>/rules.js` |
| picture and sentences | `modes/<id>/look.js` |
| numbers picked on the card | the `choices` of its mechanics; `signs`, `units` and `track` in their `look.js` ([mechanics](../../mechanics/README.md)) |
| words in every language | `modes/<id>/words.json` |
| place among the cards | `order` in `cards.json` |

To add or remove a game follow [modes](../../modes/README.md): no card code changes. Then run the screen tests (`node test/run-ui.mjs`); some of them count the games.

## Rules of every card and choice
They are in [docs/game/CARDS.md](../../../docs/game/CARDS.md), with where Back, Next and the X are.

## `cards.json`
| Key | What it says |
|---|---|
| `screens` | the screen sizes, read from the top: the first that fits is used. `name`, `minWidth` (px), `maxHeight` (px). The last one has only a name. Now: `short` (a phone on its side), `desktop`, `tablet`, `phone` |
| `cards` | one entry for each question: `games`, `blocks` |
| `layout` | for each screen: `carousel` or `grid` (the normal cards) |
| `columns` | cards in a row of a grid, for each screen. `0`: all in one row. `1`: a wide card, picture on the left |
| `style` | the style of the carousel, a name under `styles` |
| `order` | ids to show first, in this order. Empty: as the game lists them. In `games`, the first one is also the game marked for a new player |
| `names` | the name under the picture, or the picture alone |
| `arrows`, `dots` | the two arrows; one dot for each card |
| `width` | the widest a card of the carousel gets (px) |
| `shared` | only `games`: the name of a card that games share (Speedy and Step Up), on the card and in the window |
| `motion` | `ms`: how long a card moves. `swipe`: how far a finger moves (px) to change the card |
| `styles` | the looks of the cards at the sides |

Keys of a style: `shift` (how far to the side, % of the card), `scale` (their size), `turn` (tilt into depth, degrees),
`spin` (lean, degrees), `drop` (lower, px), `fade` (1 is solid).

## The styles
| Style | Side cards | Try it |
|---|---|---|
| `depth` | smaller and turned away. The default | |
| `edges` | flat, only their edge shows | `?demoCarouselEdges=true` |
| `deck` | behind the middle one, like cards in a hand | `?demoCarouselDeck=true` |

With two items (the blocks) the other one stands on its own side: left or right, never both.
