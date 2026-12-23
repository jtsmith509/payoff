# Q35 · Ring for the match, Talk for the heat, Look for both

**Lane** Test · **Branch** `queue/q35-ring-talk-look` · No version number

## Why

The owner's idea ([backlog 140](../BACKLOG.md)): Ring mainly drives the match, Talk drives heat, and Look lifts both, or drags both down when it's poor enough. Today all three are simply added together, Talk is the best one to have for everything, and 90% of wrestlers are middling at all three. The design needs numbers first.

## The question

With the owner's rule and clearer types of wrestler, can three or more different kinds of roster each win, and does any one grade stay the best buy?

## What to do

Build the rule and the types only in your script, through hooks and by changing the drafted wrestlers before the career starts. Two years, 60 territories a row.

1. **The rule.** Match rating: Ring 60%, Talk 20%, with the rest of today's weight moved to those two. Heat: Talk 80%, Ring none. Look is a multiplier on both, 1 at a grade of 50. Try three strengths: 0.9 to 1.1, 0.8 to 1.2 and 0.7 to 1.3. Rescale so the average rating, heat and gate match today's.
2. **What 20 points is worth** under each strength, for each grade, in stars, heat, gate and Star Power. Use backlog 140's table for comparison.
3. **Six types:** a giant who can't work, a plain worker who can talk, a silent technician, a talker who can't work, a matinee idol, an all-rounder. Say the grades you gave each and what they'd cost in the draft at today's prices.
4. **Five rosters** at the same draft cost: mostly workers, mostly talkers, mostly giants and idols, two stars and filler, and one of everything. The computer books. Report profit, stars, heat and who wins in how many territories.
5. **What each roster wants.** For each of the five, which match lengths, promo time and finishes pay best. If all five want the same card, say so plainly: that's the most useful thing this could find.

## Files

A script in `packages/cli/src/` with a test, and `docs/RING-TALK-LOOK-REPORT.md`. The game isn't changed.

## You decide

The grades for each type, and how to match rosters on cost.

## Ask

Nothing.

## Done when

- The report opens with the answer in five lines, then one table a step, then the strength you'd pick and the two things you're least sure of.
- No roster you tested wins more than half the territories, or the report says which one does and what would fix it.
- One command reproduces it in under 15 minutes. `pnpm check` passes on Linux.
