# Q124 · The Classic decides the money ending

**Lane** Build · **Branch** `queue/q124-the-classic-counts` · **Version** 399 · **Decision** I533 · **Browser checks** 2080–2089

## Why

[Q90](reports/Q90.md) found that the last show of Television Bids never decides its money ending. One figure, $26,500, serves every territory. In 23 of 40 the money was there before the Classic, and in the other 17 a full house couldn't make it up. Asked whether the Classic should decide it, the owner said: *"Make the Classic count."* It's D255 and [backlog 226](../BACKLOG.md).

## What to do

1. **Measure first.** On Q90's forty territories and forty fresh ones, record what's there before the Classic and what a weak, an ordinary and a full Classic each leave. Do it for every level's usual play.
2. **Set the goal for the territory** when the letters come in week 40, from facts on the table that week. One rule, no table of seeds. It's said once, in week 40, as a round figure, and never moves afterwards.
3. **Say it wherever $26,500 is said now:** the letters, the goals, the money plan, the finale and the help.
4. **New stories only.** A story already under way keeps its $26,500, and an old save replays exactly as it did.

Tune the rule on the first forty territories only. Judge it on the fresh forty.

## Read first

`packages/engine/src/play/scenario.ts` (`TV_BIDS`, `startTelevisionBids` and the judge), `packages/cli/src/bids-harness.ts`, `packages/web/src/bids.ts`, `bidspaper.ts`, `screens/television-bids.ts`, and `docs/BIDS-REPORT.md`.

Start from `origin/release-next`.

## Leave alone

- The other two endings, a face across the towns and a new market.
- The Classic's own floor, which every ending needs.
- `ENGINE_VERSION`. Version 389 takes the next number, and the release owner numbers yours at the join. Say in the report if a new number is needed.
- What the booker or the crowd does.

## You decide

The rule itself, and the words.

## Ask

If no rule on facts from week 40 passes the first two tests below, stop at the study. Give the best rule you found, its numbers and what you'd do instead.

## Done when

- In at least 25 of the 40 fresh territories the night decides it: a weak Classic misses the goal and a full one makes it.
- Each level of play wins this ending about as often as today, within 3 in 40.
- The money plan's sentence about what the Classic must gross (Version 336) is still right to the dollar.
- A browser check plays a new story to the letters and to the finale and finds one figure throughout. Another loads a story from before and finds $26,500.
- `docs/BIDS-REPORT.md` has the new numbers. `pnpm check` and the browser suite pass. I533 and backlog 226 say what's built.
