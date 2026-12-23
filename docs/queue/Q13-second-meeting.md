# Q13 · When the same two meet again

**Lane** Test · **Branch** `queue/q13-second-meeting` · No version number

## Why

The owner's oldest complaint is sameness. Q5 found that how a crowd took a repeated match was "often harder to read than price or fatigue". The [engine audit](../ENGINE-AUDIT.md#what-to-try-first) ended by asking for this test: put the same pair, in the same town, with the same unfinished feud, in front of the player twice, and make the second match better.

## The question

What changes when two wrestlers meet again, and can the player tell?

## What to do

1. **Set up the comparison.** In the engine, take one town and one unfinished feud. Run the second meeting several ways from the same save: a better match, a worse one, the same finish, a different finish, the other winner, and a week's rest between them. Use at least 40 seeds.
2. **Follow each version** through what the crowd remembers, what the booker advises next, what the return match draws, and the money. Say which differences are big enough to matter and which vanish.
3. **Then look at it as a player.** Play the same steps in the browser at 390 px, on Easy and on Hard. For every difference the engine made, write down where the page says so, in what words, or that it says nothing.
4. **List the gaps** in the order a player would care about, with the smallest change that would close each.

## Files

A harness in `packages/cli/src/` with tests, `docs/SECOND-MEETING-REPORT.md`, and pictures in `design/second-meeting/`. The game isn't changed.

## You decide

The towns, the pairs and how to hold everything else still.

## Ask

Nothing.

## Done when

- The report opens with the answer in five lines, then one table: what changed, by how much, and where the player sees it.
- It includes at least three real pairs from the runs, with the page's own words.
- One command reproduces the numbers, in under 10 minutes. Say how long it took.
- `pnpm check` passes.
