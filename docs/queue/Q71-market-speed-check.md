# Q71 · Is the living market fast enough?

**Lane** Test · **Branch** `queue/q71-market-speed-check` · **Version** none · **Decision** none · **Browser checks** none

## Why

The living market was allowed to make a week 15% longer. It came out at 19% and 16% on its two samples, and shipped as a known miss. [Q62](reports/Q62.md) has since made every week about 14% faster. In a different, shorter window it still measured 18% over the older market. Nobody has repeated the original test, so we don't know whether the limit is met.

**Start from `origin/release-next`**, which has Q62.

## What to do

1. **Repeat the original test.** Use the method, seeds and three passes in [the market report](../MARKET-REPORT.md): seeds 1–40 and 201–240, one process, the versions taking turns.
2. **Add the number a player feels.** Time one ordinary week and eight weeks of Play ahead in the browser with the living market, at 4× slowdown, the way [the week-time report](../WEEK-TIME-REPORT.md) does. Compare with Version 295, when the market arrived.
3. **If it still misses,** profile the difference and name the two costliest parts that a player wouldn't miss. Estimate what each would save. Don't build them.

## Files

`docs/MARKET-REPORT.md`, `docs/WEEK-TIME-REPORT.md`, `docs/BACKLOG.md` (154).

## You decide

How many extra passes the machine needs for a steady answer. Say how much the passes disagree.

## Done when

- One line at the top of the report says whether the limit is met, and by how much, on each sample.
- The table has the original figures beside the new ones.
- 154 says what's left, or closes.
