# Q21 · Pick wrestlers from a wall of faces

**Lane** Build · **Branch** `queue/q21-face-wall` · **Version** 292 · **Decision** I425 · **Browser checks** 940–949

## Why

The owner, on the Cards screen: "This 'Pick Wrestlers' screen should show your wrestlers' portraits in a grid like classic Street Fighter. When you click on a face, it should show you stats about that wrestler. Once you select them, you click on a second wrestler, and that shows a proposed matchup between the two."

Today that tab is two lists of names. The owner has approved the sketch in [`design/pick-wrestlers/`](../../design/pick-wrestlers/): open `pick-wrestlers.html` and click through it before you start. Its faces are the game's own. Its numbers, and the lines between the two wrestlers, are made up.

## What to build

The wall replaces both pick lists on the Pick wrestlers tab, for the road card and Saturday's.

1. **The wall.** Every wrestler on the roster, strongest names first, each with a painted portrait, a name and Star Power. Ten across on a desktop and four on a phone. Men and women get a group each in a mixed game.
2. **The first click** puts a wrestler in the left corner with the large portrait: side, style, age, Star Power, Ring, Talk, Look and the running feud. Another click swaps them. **Pick**, or a second click on the same face, keeps them.
3. **Then each face shows the match it would make** with the one you picked, and the booker's choice is marked. In a mixed game the other group goes dark.
4. **The second click** fills the right corner. The proposed match appears between the two: the rating, one line on why, any warning, and **Book this match**. Other faces still work, so opponents can be compared. **Start over** clears both.
5. **Book this match** books the pair, exactly as choosing the second name does now. The wall folds away to the bout's header, with a way to open it again, and the winner, finish and length follow as they do today.

**Faces that can't be picked** are dark and say why: hurt, away, or the bout they're already in. Clicking one still shows the stats, with the reason where Pick would be. For someone already on the card, add a link to that bout's Change.

**The wall never hides anyone.** Hide matchups with warnings leaves this tab and stays on Matchups. A pair with a warning gets a small mark on the face and the warning's own words between the corners.

**Levels.** Show what each level shows on Matchups and Talent now, and nothing more:

| | On a face, after the first pick | Between the corners |
|---|---|---|
| Easy, Normal | The same stars or range as the pair's row on Matchups | The rating, a reason, any warning |
| Hard | Nothing about the match, and no booker's choice | The feud between them if there is one, and what Hard says in a warning today |

**Phones.** The corners sit side by side above the wall. A pick brings them back into view, without the slide when the player has asked for less motion.

**Keyboard and screen readers.** The wall is one tab stop, the arrow keys move around it, and Enter does what a click does. Each face is read out with the name, the side, Star Power, why it's dark, and the match it would make.

## Read first

- `builderView` in `main.ts` (search for `pick-wrestlers`, `pickSelect`, `pickPair`, `chosenAt`, `warningFor`, `notOpponent` and `reservedBy`), or wherever [Q2](Q2-split-page.md) has put it. A first wrestler on their own is already kept as `one` in the slot.
- `matchupsTable`, for how a pair's stars are worked out. Use the same calculation, so the wall and the table can't disagree.
- `portraits.ts`, `portrait-load.ts`, `bustOf` and `face`. Every wrestler has a 144 px head and a 300 × 400 bust.
- I203, I375 and the difficulty rules in `docs/DECISIONS.md`.

## Files

A new `packages/web/src/wrestler-wall.ts` with its tests, `main.ts`, `packages/web/src/page.html` (where the styles are), `packages/web/test-browser/smoke.cjs` and the docs. The engine isn't touched, and results must not change for any seed. Book a Feud has a Pick wrestlers tab too. Leave it alone, but write the wall so it could be used there later.

## The checks that use the old lists

About fourteen places in `smoke.cjs` choose wrestlers through `#bout-a` and `#bout-b`. Add one helper that picks by wrestler on the wall, and move them all to it. Each check keeps what it's there to prove. Two need new assertions, because the behaviour is changing on purpose: the hidden count on this tab (I375), and the greyed names (audit pass 2). The first-week lesson *Pick two wrestlers* and the messages that send focus to `bout-a` and `bout-b` now point at the wall.

## You decide

Heads or busts on the small faces (judge them on a sharp screen, and keep the first load light). The wording. How the wall folds after booking. Whether a face lifts or glows when chosen, as long as it's quick and respects less motion.

## Ask

Anything that would show a level more than it sees now, or change which matches can be booked.

## Done when

- From an empty main event, a player books a match on the wall with four clicks: face, Pick, face, Book this match.
- The stars on a face equal the stars on that pair's Matchups row, on Easy and on Normal. Hard shows none on the page, in a label or in a tooltip.
- A hurt wrestler, one already on the card and one from the other group can each be looked at and can't be picked.
- The whole flow works with the keyboard alone, and a kept first pick survives a reload. A face you only looked at needn't.
- It fits at 320, 390 and 1440 px with nothing scrolling sideways, and every tap area is at least 44 px. Put pictures of all three in `design/pick-wrestlers/built/`.
- The built page stays under its 3 MiB limit, and the lite copy (`payoff.html`) still works with its drawn faces.
- `pnpm check` and the whole browser suite pass.
- I425 is in `docs/DECISIONS.md`.
