# Q2 · Split the page file, part 1

**Lane** Build · **Branch** `queue/q2-split-page` · **Version** 280 · **Decision** I413 · **Browser checks** 795–799, only if you need one

## Why

`packages/web/src/main.ts` is 18,815 lines, and nearly every release edits it. Only one build can run at a time without colliding. Moving self-contained parts out lets two builds run side by side. The player must see no difference at all.

## What to move

These parts change little or none of the page's shared state. Line numbers are from `main` at `9114b8de`.

| Part | Line | Length | Shared variables it changes |
|---|---:|---:|---:|
| The Television Bids | 18275 | 541 | 0 |
| The Show File and picture cards | 15864 | 595 | 3 |
| Trouble | 16459 | 614 | 0 |
| The year's scorecard | 7906 | 112 | 0 |
| The office's paper | 15778 | 86 | 1 |

Move them in that order, one commit each. Stop after any part if the next one needs more than a move. A finished three is better than a broken five.

## How

- Give each part its own file in `packages/web/src/screens/`.
- A new file never imports from `main.ts`. Pass what it needs in one typed object, built once in `main.ts`. If a part owns a variable that nothing else changes, move the variable with it.
- Move code without improving it. No renamed functions, no changed strings, no tidying.
- Keep comments and the `// ----` headings with their code.

## Files

`packages/web/src/main.ts`, new files in `packages/web/src/screens/`, and tests for them. Leave `smoke.cjs` alone: the suite passing unchanged is the proof.

## You decide

The shape of the object that passes things in, file names, and where to stop.

## Ask

Anything that needs a change to `smoke.cjs`, a saved game or a visible string.

## Done when

- `pnpm check` and the whole browser suite pass with `smoke.cjs` untouched.
- The built page is within 2 KB of its size before the job (`packages/web/scripts/size-report.mjs`). Give both numbers.
- Screenshots of each moved screen match the ones from before, at 390 and 1280 px, on the same seed. Compare them by pixel and explain any difference.
- The report lists how many lines left `main.ts`. It also proposes part 2: which of the cards (13303), the Feuds table (6389) and the week's results (17337) should move next, and what stands in the way.
- I413 is in `docs/DECISIONS.md`, and AGENTS.md's line about `main.ts` is right.
