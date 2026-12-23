# Q46 · How often should the bookkeeper write?

**Lane** Test · **Branch** `queue/q46-bookkeepers-memo` · A study, no version

## Why

[The paper plan](../PAPER-PLAN.md) (D179) has the bookkeeper send one typed memo when a night needs a look, and none otherwise. It lists four reasons to write. The plan says to count how often each comes up before setting the limits, and nobody has.

## What to measure

Use 40 territories for two years, with the office's draft and the booker's cards. Then repeat 20 of them with prices one step too high, and 20 with the top star released in week 10.

1. **How often each of the four reasons comes up:** a hall under a third full, the lowest paid house in eight weeks, a night that lost money after payoffs and rent, and a payoff above the guarantee for the first time. Give the weeks per year and the longest gap.
2. **What limits would give about one memo every three or four weeks** in an ordinary career, and more in one that's going wrong. Try two or three settings for each reason.
3. **Whether the memo is right.** For each reason, how often did the same town do poorly again over its next four visits if nothing changed? Leave out any reason that points at a one-off.
4. **Which reason should win** when two come up in the same week.
5. **What it adds.** How often does the results page already say the same thing? [Q20](../WHAT-WORKED-REPORT.md) lists what it says today.

## What to hand over

`docs/MEMO-REPORT.md`: the answer in the first five lines, the tables, the limits you'd use, and ten sample memos from real weeks in the runs. Each has a subject, one figure and no more than two sentences. The script goes in `packages/cli/src/` with a test. No game changes.

## Done when

- The commands in the report give the same tables again.
- `pnpm check` passes, apart from failures already known on the Mac. Name them.
