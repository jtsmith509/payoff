# Q69 · Prove the paper again

**Lane** Test · **Branch** `queue/q69-prove-it-again` · **Version** none · **Decision** none · **Browser checks** none

## Why

[Q67](reports/Q67.md) measured how often the paper and the booker repeat themselves in Version 318. Version 320 (I453) changes both, and the script can't see most of it. It still asks for a booker's reason without the career or the week, so it always gets the first wording. A trial run on the new code returned 90.5% repeats against 90.4% before, which says nothing about Version 320.

**Start from `origin/release-next`.** If `packages/cli/src/proof.ts` isn't there yet, merge `origin/main` into your branch first.

## What to do

1. **Read what the page prints.** Follow `packages/web/src/main.ts` from the winner and finish steps to the line on the screen: the career's seed and week go into every wording, some ideas no longer print a reason, and a wrestler's name appears once. Do the same for the town notes, the crowd lines, the clippings and the road stories.
2. **Count in two ways.** Keep the wording count from Q67. Add one for the reader: the share of weeks when a line shown to the player is one they read in the last eight weeks. A line that isn't on the first screen of its step counts separately.
3. **Run the same forty careers** and put before and after side by side in [the proof report](../writing/PROOF-REPORT.md). Keep the "before" tables as they are.
4. **Check the two faults Q67 found.** No reason names a wrestler who didn't do it, and no town note contradicts the last house. List any that remain, with the seed and week.

## Files

`packages/cli/src/proof.ts`, `packages/cli/test/proof.test.ts`, `docs/writing/PROOF-REPORT.md`.

## You decide

What counts as the first screen. How to share the page's code without copying it.

## Done when

- The report has one table with before and after for all eight kinds of line, and says in two sentences whether a player would notice.
- The five worst repeats that are left each have three real examples and the file that writes them.
- The script runs in under three minutes, and its test fails if a reason is asked for without its week.
- Fix nothing in the game here. Wrong lines go under "Found on the way".
