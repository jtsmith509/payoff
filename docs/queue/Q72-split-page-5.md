# Q72 · Split the page file, part 5

**Lane** Build · **Branch** `queue/q72-split-page-5` · **Version** 326 · **Decision** I459 · **Browser checks** 1290–1299

## Why

`packages/web/src/main.ts` is down to about 16,600 lines after [Q65](reports/Q65.md). Two people still can't work on the booking screens at once. Q65 names the next piece: the winner, the finish and the minutes.

**Wait for three jobs.** Start from `origin/release-next` once it has Q65 (I457), Q68 (I458) and Version 306, the broadcast (I439). Look for all three numbers in its `docs/DECISIONS.md`. If one is missing, leave this job free and take the next one.

## What to build

1. **Winner, Finish and Minutes** leave `cardsPanel` together, starting at `boutSteps`, for `packages/web/src/screens/`. The page passes the slot, the booking actions and the booker's suggestion. Edits, validation and commit stay on the page.
2. **The broadcast desk**, if its pieces in `main.ts` come away cleanly after that.
3. **One small leftover.** The page no longer calls `weekMoneyLine` in `packages/web/src/week-money.ts` (Q68). Retire it, and move the new calculation there with the half-dollar case from check 1281's week in its unit test.

Nothing a player sees changes.

## Files

`packages/web/src/main.ts`, `packages/web/src/screens/`, `packages/web/src/week-money.ts` and its test, `docs/DECISIONS.md`.

## You decide

File names, and the order of the moves. One move, one commit.

## Ask

Before changing what a screen does, even to fix it. Put it under "Found on the way".

## Done when

- Pictures of each moved screen match the starting build at 320, 390, 430 and 1280 px, the way Q65 did it.
- The page grows by less than 5 KB.
- The browser suite passes unchanged. `pnpm check` passes. I459 is in `docs/DECISIONS.md`.
