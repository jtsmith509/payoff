# Q74 · Ten tests that fail on a Mac

**Lane** Test · **Branch** `queue/q74-ten-mac-failures` · **Version** none · **Decision** none · **Browser checks** none

## Why

Every report from the owner's Mac says the same thing: ten replay comparisons fail there and pass on GitHub. They're in `sameness-harness` (two), `feuds-tick`, `finishes`, `night-tick`, `promo-ends`, `promos-tick`, `repeat-tick`, `storyline-digests` and `tastes-tick`. Everyone has learned to ignore them, so an eleventh, real one could slip by. It may also touch players: a career rebuilt from its list of decisions could come out differently on another computer.

**Start from `origin/main`.** This one needs the Mac.

## What to do

1. **Find the first difference.** For one failing test, find the first week, value and line of code where the Mac and the recorded result part. [Q18](reports/Q18.md) played forty seasons that matched, so say what these ten do that those didn't.
2. **Name the cause.** The likely one is a math function that isn't defined to the last digit, such as a power or an exponential. Show it with one call and its two answers.
3. **Say who it touches.** Does loading a normal save ever recompute anything? Does rebuilding an old one? Try both between the Mac and a save made on Linux (the samples in the repository were).
4. **Offer two or three ways out,** with what each costs. For example: the game's own version of that function, which changes recorded results everywhere; comparing to a sensible number of digits; or one recorded result for each kind of computer. Recommend one. Don't build it.

## You decide

Which test to follow. How to compare with Linux: a pushed throwaway test on your own branch runs there.

## Done when

- `docs/queue/reports/Q74.md` answers all four, starting with the cause in one sentence.
- One command shows the difference on a Mac.
- No recorded result has changed.
