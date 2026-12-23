# Q6 · Can a good early match steal the show?

**Lane** Study · **Branch** `queue/q6-early-match` · No version number

## Why

The [engine audit](../ENGINE-AUDIT.md) found that where a match sits on the card counts for more than who's in it. Swapping the main event with the opener costs that match 1.33 stars, with the same workers and the same length. A great opener almost never outshines the main event, so every card has the same shape. The audit ranked this fourth among the changes a player would notice.

## The question

Can a small change let a good early match steal the show now and then, without making the main event matter less?

## What to do

1. **Measure today's game** at Version 278, whose match times and crowd turns came after the audit. How often is the best match of the night the opener, the middle of the card, the semi-main or the main event? Count the booker's cards, and cards where a top pair opens.
2. **Trial one change at a time,** at three strengths each:
   - **A.** Move part of the default production share from the main event to the opener, with the budget fixed.
   - **B.** Soften the second time penalty, where pace and stamina both charge the same match.
   - **C.** Raise the opener's multiplier (0.95 today, against 1.10 for the main event). Try this last.
3. **Use the same seeds** for every version. Run new careers of eight seasons, at least 40 seeds.
4. **Watch for harm:** weekly money, full houses, title changes, rising stars per year (1.33 today), how close forecasts come to results, and the value of a long draw.

**A good result:** the opener or the middle of the card has the night's best match on 10% to 20% of shows, the main event still has it most often, and weekly money stays within 3%.

Keep the 60/40 split in match quality as it is.

## Files

A harness in `packages/cli/src/` with tests, `docs/EARLY-MATCH-REPORT.md`, and data in `design/early-match/`. If a trial needs a switch in the engine, add it on this branch, off by default. The report will merge. The switch won't, until the owner chooses a change.

## You decide

Strengths, seeds, and how to define "best match of the night" when two tie.

## Ask

Nothing. If no version meets the goal, say so and show how close each came.

## Done when

- The report opens with the answer in five lines, then the table, then what you'd change and what it would cost.
- It describes three real cards from the runs where the best version would have changed the night.
- One command reproduces it, in under 15 minutes. Say how long it took.
- `pnpm check` passes.
