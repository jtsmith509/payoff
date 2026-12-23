# Q19 · Check the opener's share on fresh territories

**Lane** Test · **Branch** `queue/q19-opener-share` · Starts from `queue/q6-early-match` · No version number

## Why

[Q6](../EARLY-MATCH-REPORT.md) found one change that lets a good early match win the night more often: move 40% of the main event's production money to the opener. The report itself warned that the money result was narrow and hung on which territories were picked. Check it before anyone designs around it.

## The question

Does it hold up on territories nobody has looked at, and what does it cost?

## What to do

1. Run today's rules, 30%, 40% and 50% on **seeds 101 to 300**. Change nothing else.
2. Report the same table as Q6, with a range on every figure. Take the range from the spread between territories.
3. Follow the two costs Q6 found: rising stars and offices that fold. Two hundred territories should say whether they're real.
4. Try it with a good card and a poor one. When the main event is strong, does the share still leave it the best match most nights?
5. Say plainly whether to build it, at which share, or to drop it.

## Files

The Q6 scripts, `docs/OPENER-SHARE-REPORT.md` and one summary file in `design/early-match/`. Don't commit a file of raw seasons for each setting.

## You decide

How to split the work so it finishes in reasonable time.

## Ask

Nothing.

## Done when

- The report opens with build it or drop it, in five lines.
- It includes Q6's own numbers beside the new ones, and says where the first sample misled.
- `pnpm check` passes on Linux.
