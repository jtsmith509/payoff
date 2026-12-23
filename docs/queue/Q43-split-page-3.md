# Q43 · Split the page file, part 3

**Lane** Build · **Branch** `queue/q43-split-page-3` · **Version** 309 · **Decision** I442 · **Browser checks** 1120–1129

## Why

`packages/web/src/main.ts` is still about 18,700 lines. [Q38](Q38-split-page-2.md) moved the formatters and the feud actions, then stopped because the Feuds table would have cost more than 2 KB. [Q37](Q37-page-room.md) has since freed about 259 KB, so that limit no longer needs to hold the work back. Every Build job edits this file, and two at once means a merge to sort out by hand.

## What to do

1. **What tables share.** Move the sortable table, its paging, and the roster and feud row helpers out first, so a screen can import them. Q38's report explains why this comes before the table.
2. **The Feuds tab:** the table, the planner and Start a feud.
3. **The Books tab.**
4. **The Free agents page,** if there's still time. [Q25](Q25-living-market-page.md) works there, so skip it if Q25 has been claimed.

One commit for each move. Nothing the player sees may change.

## How to work

- Pass live values the way Q38 did, with one typed object made before the first render. No new module may import `main.ts`.
- A move may add up to 6 KB to the page. Stop and report if one needs more.

## Files

`packages/web/src/main.ts` and `packages/web/src/screens/`. The browser suite stays as it is.

## You decide

Module names, and how far to go in one run. Finished moves are worth merging without the rest.

## Ask

Any move that would change what the player sees or what a save holds.

## Done when

- Pictures of each moved screen at 390 and 1280 px match the old page exactly, from the same week 48 career.
- `pnpm check` and the whole browser suite pass with no check changed.
- The report gives the lines left in `main.ts` and what part 4 should move. I442 is in `docs/DECISIONS.md`.
