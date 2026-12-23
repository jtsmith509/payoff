# Q34 · Stop one trick from winning

**Lane** Test · **Branch** `queue/q34-stop-the-trick` · No version number

## Why

[Q28](../ONE-TRICK-REPORT.md) found three rules a player could follow blindly and beat the booker for three years: call a draw whenever it fits (59 of 60 territories, about $113,000 more), end every main event by disqualification (56), and never settle a feud (56). The player should have to read the night. Before the owner chooses a fix, we need to know which small change does it without punishing a good draw now and then.

## The question

Which small changes bring each trick back to about even with the booker, and what do they cost someone who uses that finish sensibly?

## What to do

Change the rules only through your script's hooks and options, on 60 new territories for three years. Reuse Q28's harness.

1. **Draws.** Four versions: no extra heat for a second draw in a row between the same two; a draw spends part of what a disqualification spends (0.1 and 0.2); a town that saw a draw in the main event last time buys fewer tickets for the next main event (2% and 4%); the best single one with half its strength.
2. **Disqualifications.** The same town, same pair, second escape running: no extra heat, then heat lost.
3. **Never settling.** A payoff that's been built and advertised sells more that night: 5%, 10% and 15%. Then a feud past its peak loses interest faster.
4. **The sensible player.** Someone who calls a draw or a disqualification once a month, when the booker's own advice says it fits, and settles a feud when he recommends it. This player should lose nothing you can measure.
5. **Everything together.** The best version of each at once, against all three tricks, the booker and the sensible player. Then rerun Q28's other twelve rules for one year: no new trick may win more than 40 of 60.

Report wins out of 60, profit, stars, folds, and how often each finish is used. Say what a player would see and be told about each change.

## Files

A script in `packages/cli/src/` with a test, and `docs/STOP-THE-TRICK-REPORT.md`. The game isn't changed.

## You decide

Exact strengths inside those ranges, and any fourth version of a rule that the first three point to.

## Ask

Nothing.

## Done when

- The report opens with the smallest set of changes that works, in five lines, then a table for each step.
- One command reproduces it in under 15 minutes.
- `pnpm check` passes on Linux.
