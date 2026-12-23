# Q38 · Split the page file, part 2

**Lane** Build · **Branch** `queue/q38-split-page-2` · **Version** 302 · **Decision** I435 · **Browser checks** 1040–1049, only if you need one

## Why

[Part 1](Q2-split-page.md) moved five screens out of `packages/web/src/main.ts`. It's still about 18,800 lines, and nearly every release edits it. Part 1's report says what to move next: the Feuds table, after separating the actions it shares with the cards.

## What to move

One commit each, in this order. Stop after any of them if the next needs more than a move.

1. **The shared formatters** that several screens use and that change nothing.
2. **The two shared actions:** booking a bout from another screen, and opening a plan. Give each one name and one place.
3. **The Feuds table:** `feudsBoard` and what only it uses, ending before `VIEW_TITLE`. The draft, the focus and the pending announcement stay on the page.

## How

The same rules as part 1. Each part gets its own file in `packages/web/src/screens/`. A new file never imports from `main.ts`. Move code without improving it: no renamed functions, no changed strings, no tidying. Keep comments with their code.

## Files

`packages/web/src/main.ts`, new files in `packages/web/src/screens/`, and tests for them. Leave `smoke.cjs` alone: the suite passing unchanged is the proof.

## You decide

The shape of what's passed in, file names, and where to stop.

## Ask

Anything that needs a change to `smoke.cjs`, a saved game or a visible string.

## Done when

- `pnpm check` and the whole browser suite pass with `smoke.cjs` untouched.
- The built page is within 2 KB of its size before the job. Give both numbers.
- Screenshots of the Feuds screen match the ones from before, at 390 and 1280 px, on the same seed, compared by pixel.
- The report says how many lines left `main.ts` and what part 3 should be.
- I435 is in `docs/DECISIONS.md`.
