# Modes

The game types. One folder each; the folder name is the id. What a game type is made of (players, skills, mechanics) is its entry in [balance.json](../balance/balance.json); the folder says how it is shown.

| Folder file | What it holds |
|---|---|
| `rules.js` | `RowdyModes.add(id, { name })` |
| `look.js` | `Looks.add('mode', id, look)` |
| `words.json` | its words in every language |

## look.js
| Key | |
|---|---|
| `rule` | required: the sentence of How to play |
| `shortRule` | required: the line in the window before the start; a text, or `function (blockSet)` |
| `picture(H)` | required: the whole scene on the cards, 160 by 96, starting with `H.street` |
| `sign(H)` | only a way of a shared card (`variantOf`) and its first one: a small picture for its switch, drawn like `picture` |
| `more` | a second sentence |
| `oldScores` | where older versions kept its scores: `{ list }` or `{ players }` |

The screens never name a game type. They ask what it is: whether one person can play it alone (`players` starts at 1, no shared window), only against somebody (starts above 1), or one shared window (a mechanic with `board`). The menus keep the order of `gameTypes`.

## Add, remove
Copy the nearest folder and add an entry to `gameTypes`. To remove one, delete both. Its card appears by itself; its place among the cards is `order` in [cards.json](../ui/cards/README.md).

## Checks
The guard: these three files and no other, one id, these keys and no other, every word in every language, every game type has its folder, no id written in core or screens. `test/plug.test.mjs` adds one and removes one.
