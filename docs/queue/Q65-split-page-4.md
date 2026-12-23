# Q65 · Split the page file, part 4

**Lane** Build · **Branch** `queue/q65-split-page-4` · **Version** 324 · **Decision** I457 · **Browser checks** 1270–1279

## Why

`packages/web/src/main.ts` still holds the Talent tabs. [Q43](Q43-split-page-3.md) moved the Feuds and the Books and left Talent until the living market was in. It's in. Every Build job edits this file, and joining two at once takes hours of care. The last release had four.

## What to do

1. **The Free agents page.**
2. **The Roster tab,** on the shared table Q43 made.
3. **The Talent File,** with its then-and-now table from Q54.
4. **Pick wrestlers and Matchups,** if there's time. `wrestler-wall.ts` and `match-wall.ts` exist already, so this is only the part of `main.ts` that feeds them.

One commit for each move. Nothing the player sees may change.

**Start from `origin/release-next`**, and check that [Q61](Q61-stop-the-repeats.md) isn't in the middle of changing a function you're about to move. If it is, do that move last.

## How to work

- Pass live values through the typed object in `screens/board-page.ts`, as Q43 did. No new module may import `main.ts`.
- A move may add up to 6 KB to the page. Stop and report if one needs more.

## Files

`packages/web/src/main.ts` and `packages/web/src/screens/`. The browser suite stays as it is.

## You decide

Module names, and how far to go in one run. Finished moves are worth merging without the rest.

## Ask

Any move that would change what the player sees or what a save holds.

## Done when

- Pictures of each moved screen at 390 and 1280 px match the old page exactly, from the same week 48 career and one living career at week 20.
- `pnpm check` and the whole browser suite pass with no check changed.
- The report gives the lines left in `main.ts` and what should move next. I457 is in `docs/DECISIONS.md`.
