# A new game from the starter

The starter is a base, not a generator. It brings what every game shares and one small placeholder (hear two words, tap their
pictures in that order). The idea, the world, the drawing and the way it is played are built by hand, and should not look like
the game before it. If the placeholder is still recognisable, the game is not made yet.

## Order of work
1. **The idea, on paper.** Which English steers the game, and what happens in the world when the child uses it? Name the
   cheapest way to win each level WITHOUT that English (copy the letters, the longest, the one beside the last, try them all).
   Somebody else tries to strike the idea before a line is written.
2. `node tools/next-game/new.mjs <id> "<Name>"` makes `public/games/<id>/`. It refuses an id that exists. The first game also
   moves `game-shell.js` and `game-shell.css` from `templates/shared/` to `public/games/`: one file, never a copy.
3. **Rules first**: `data.js` and `core.js`. Put your cheapest ways to win into `shortcuts`.
   `node tools/next-game/check.mjs <id> --draft` until it is quiet.
4. **Level 1 only**, drawn. Show its first screen to someone for five seconds: "What do you have to do?" Unclear: back to 1.
5. The other levels, the texts, the page for parents. Search for `REPLACE`.
6. Tests of its own for what only this game can get wrong (every sentence right, every round solvable, every picture clear).
   For three of them, break the game on purpose and see the test fail.
7. Register it (the script printed the places). `check.mjs <id>` without `--draft` says what is missing.
8. A second reader: the lines after a wrong try, the shortcut of each level, the first line of each level, every language.
9. The child-view walk through the browser slot: `npx playwright test e2e/child-view.spec.js -g "<id>"`. Then play it
   yourself on a phone, with the sound on and with it off.

## Required
| What | Checked by |
|---|---|
| Every choice has one defensible answer; `is` in `look()` names EVERY English word that is true for an option, not only the one meant | check: one answer |
| No simple rule wins: a place, the longest, always the same, your own shortcuts | check: simple rule |
| A child without any English cannot get through by tapping. One tap out of four is guessing: ask for two or more, and deal the round anew after a few wrong tries | check: blind tapping |
| What is asked is heard first and not written on the screen. No two words that sound alike when only the ear decides | check: page, sound-alikes |
| A clip that fails or hangs brings the words without a long wait; the next round is said again | check: failed clip, stuck clip |
| No words for the body, in any language; no emoji; nothing from the list of removed words | check: body words; noEmoji.test.js |
| Every text key is used and there in en, he and es; Hebrew and Spanish are read by someone who can | check: text keys; a reader |
| Clips from one voice, recorded and checked as in `scripts/robot-chef-audio.py`; never the device's voice | your own test |
| What the child did is said truthfully after a wrong try, and is still true when the round goes on. Nothing is lost, no timer | a reader |
| After a level the next level leads | shared; child-view walk |
| Only the level is saved. Anything else needs its line in storageKeys.test.js, and new kinds of data the privacy page | storageKeys.test.js |
| The page says only what is true: number of levels, "computer-generated" voice, never "native" | gamePageFacts, trustClaims |

The limits of the check (3 times the taps, 1 child in 100; chance plus 5 points) are our choice, not measured with children.
The check cannot see whether a picture is clear, a sentence is natural, or the game is any fun.

## A matter of taste
World, colours, drawing style, how it is tapped (tiles, map, doors), number of levels, what is collected, free play, music of the
words, the order of the bar and the tray. `#bar`, `#hear`, `#task`, `#show`, `#tr`, `#trans`, `#help`, `#clue`, `#lvl`, `#snd`, `#card`,
`#world`, `#tray` and `#app` must exist; where they stand is yours. A game may keep its own card content under the next-level button.

## A mend in the shared part
It is made once, in `game-shell.js` or `.css`, with a test in `src/__tests__/gameStarter.test.js`, and every game on the shell has it.
A fault in the starter is copied into every game made that day: mend the starter first, then the games, and say which ones.

## Three Blue Cats, Robot Chef and Treasure Map are not on the shell
They carry their own copy. A mend in the shared part has to be made in them by hand until they move. What moving takes:
- **Step 1, the cards** (level card, level list, last card, their CSS): about 45 lines of script and 25 of CSS less in each. The
  shell first needs a second button (free play), a place for the game's own content (the treasures) and the name of the last level.
  Low risk: child-view and each game's play test look at every card.
- **Step 2, saving, counting, sound button**: the saves have other field names (`wish`, `round`, `rd`, free play, kept things). They
  must be read as they are, or children lose their level. Middle risk: a test with a real old save of each game comes first.
- **Step 3, the voice and the hear-first bar**: here they differ for good reasons (words come after one or two wrong tries,
  recipes are heard twice, a way is said step by step). High risk and little gain: timing faults do not show on GitHub, so the
  speech specs run on a computer with sound. Leave it, unless the same sound fault has to be mended in all three.
One game at a time, step 1 first, as a change of its own that alters nothing a child sees.
