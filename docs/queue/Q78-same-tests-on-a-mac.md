# Q78 · The same tests on a Mac

**Lane** Build · **Branch** `queue/q78-same-tests-on-a-mac` · **Version** none · **Decision** none · **Browser checks** none

## Why

Eleven tests fail on the Mac that builds these jobs and pass on Linux. [Q74](reports/Q74.md) found why: the two machines return neighboring numbers from one cosine, and the tests compare whole worlds to the last digit. Nobody playing is at risk. But every Build job reads past eleven red lines, and one day a real failure will be among them.

## What to build

Q74's first recommendation.

1. **Keep the exact comparison on Linux.** CI still fails when a stored result changes by one digit.
2. **Compare field by field everywhere else.** Money, dates, results, order, counts and random-number state match exactly. Only the continuous fields you name get a small tolerance, measured from a real pair of runs.
3. **Say what broke.** A failure names the first field and the week that differ.

Start from `origin/release-next`. The eleventh failure is in `packages/engine/test/broadcast-week.test.ts` on `build/broadcast-offers`. Build the helper so that test can use it in one line, and leave that file alone.

## Files

`packages/engine/test/`, `packages/cli/test/`, and a reference file if you need one. No game code.

## You decide

Where the reference lives, and how big it may be. A smaller world compared in full is fine if it still catches a changed rule.

## Ask

Any change to an expected digest, and any change outside the test folders.

## Done when

- `pnpm check` passes on the Mac and on Linux.
- Change one rule by hand, such as the price of a ticket, and the tests fail on both. Put it back and say what they said.
- The report lists each field with a tolerance, the largest difference you measured and the tolerance you chose.
