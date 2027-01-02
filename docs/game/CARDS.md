# Cards: rules they all share

A "card" is any panel or page with buttons: what lies over the game or Home, the pages before a game, and the picture cards a player picks from.
The owner is told before one of these rules changes, and this page changes in the same pull request. The look in general is in [AESTHETICS](AESTHETICS.md).

## Where the buttons are
| What | Where | Picture or word |
|---|---|---|
| **Close** a card over the game or Home | one round button on the top right corner, half outside the card | an X, no word |
| **Close** the big card of one sticker, opened from its book | a tap beside the card; no button is seen | nothing |
| **Back** from a card opened from another card (Settings to Controls, a Tutorial card to all of them) | the same button, in the same place | an arrow, no word |
| **Back** on the pages before a game (Who plays? Where? Which game?) | top left, above the question where one is shown (Where? shows none); the dots beside it | an arrow, no word |
| **Jump** to one of the pages before a game | the dots, top right: a tap on a dot opens its page | dots, no word |
| **Next** | bottom of the page; stays in sight while it scrolls | "Next" |
| **Start** | the same place, on the last page only | "Start now" |
| Turn to another **Tutorial** card | under the card: arrows left and right, dots between, and the keyboard's arrows | arrows |

A screen reader always hears a name for a button that shows only a picture.
`closeX()` in `src/ui/base/sheet.js` makes the round button; no card draws its own.

## What a card holds
- A card that only holds buttons needs no heading picture that does nothing.
- A picture first, then the name, few words. A word is added only when the picture cannot say it.
- Every visible word and label is in every language.
- One menu of pictures, made by one piece of code, serves Settings and the pause.
- A question that loses something (leave or restart a match) has two buttons with words; the safe answer is "Keep playing".

## Switches and choices in the menu
A button with a switch or a choice never changes colour: what is off or not chosen is **crossed out**.
The choice cards below are the one exception: there are many of them, so the chosen one is marked instead.

## Choice cards: carousel and grid
The cards of the games and the blocks. How to set them (`cards.json`, styles): [ui/cards](../../src/ui/cards/README.md).

| What | Rule |
|---|---|
| Frame | 3px outline in the ink colour, round corners, a flat shadow below; a press moves the card down |
| Chosen | dark background and a double ring (`aria-pressed=true`); never yellow. The characters on Solo's first card and the themes on "Where?": the chosen one is also bigger, with a green tick, and hops |
| Size | a touch target is at least 44px, arrows are 48px, cards much bigger |
| Motion | short; with "reduce motion" on the device, no tilt and no animation |
| Ways to choose | tap, swipe, the arrows, the left and right keys |
| Carousel arrows | at the middle of the card; higher only when the middle card holds bars, so they do not cover them |
| Controls on a card | under the picture and name; they work only on the middle card, and sliding on them does not turn the carousel |
| A switch on a card | two buttons side by side (an hourglass or stairs; VS or a heart; the faces of the computer): the chosen one is light, the other as dark as the card |
| Choosing | only marks. The games are explained in Tutorial only |
| Skills | each game card shows the skills it can hand out with the chosen blocks |

## Home on a phone
What stands where, and which cards are a carousel, is set in `src/ui/home/home.json` ([ui/home](../../src/ui/home/README.md)). As shipped: on a phone, "Play again", Solo, Vs Computer and Party Play are one carousel; "Play again" is in the middle when there is a last match, else Solo; a swipe moves them.
