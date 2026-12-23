# Q79 · Quicker weeks, second pass

**Lane** Build · **Branch** `queue/q79-quicker-weeks-2` · **Version** 329 · **Decision** I462 · **Browser checks** 1320–1329

## Why

The living market may add 15% to a week's work. It adds 15.9% and 17.9% ([Q71](reports/Q71.md)). Version 306 adds more on broadcast weeks. [Q71's profile](../MARKET-REPORT.md#what-to-try-next) names two pieces of repeated work that a player would never miss.

## What to build

1. **Time away.** Everyone working elsewhere is caught up one week at a time, and every week builds the same list of opponents again. Build the fixed inputs once. Keep the order of every age, grade, draw and retirement.
2. **Old scouting records.** A match touches the whole book of estimates when it only changes a few entries. Find the ones it changes and reuse the rest.
3. **The page's own time.** One delegated week takes 206 ms in a slowed browser and the engine is 44 of them. Measure where the rest goes. Fix it if there's one clear cause, and report it if there isn't.

Start from `origin/release-next`. One change, one commit, so any of them can be taken out.

## Files

`packages/engine/src/sim/`, `packages/engine/src/ai/`, `packages/web/src/` for the third, `docs/MARKET-REPORT.md`, `docs/DECISIONS.md`.

## You decide

The order, and which to drop if one doesn't pay.

## Ask

Any change to what a week produces, a new engine version, or a change to what a save holds.

## Done when

- Every weekly world matches the starting build for 40 careers over two years, with the living market and without it. So do ten careers reloaded in the middle.
- Q71's loop has been run again on both samples, and the report says whether 15% is met.
- `pnpm check` and the browser suite pass with no check changed. I462 is in `docs/DECISIONS.md`.
