# Q18 · Does a territory play the same on every machine?

**Lane** Test · **Branch** `queue/q18-same-everywhere` · No version number

## Why

Every job run on this Mac reports the same nine failing tests, and all nine pass on Linux. Eight of them compare a season with a recorded one. So the same territory, with the same decisions, may be coming out differently on two machines. If that's so, two players can't compare Territory 7, a save rebuilt from its decisions on another computer won't match, and nobody has noticed.

You're the right one to look, because you have the machine where it happens.

## The question

Which numbers differ, where does the first difference come from, and does a player ever see it?

## What to do

1. **Find the first difference.** Take the smallest of the nine, `promos-tick`, and compare week by week with the values recorded on Linux until you find the first number that isn't the same. Name the line of code that made it.
2. **Find the cause.** The likely one is JavaScript's own maths: `Math.pow`, `Math.exp`, `Math.log`, `Math.sin` and the like may give a different last digit in different engines and on different chips. Sorting, dates and the locale are worth ruling out. Prove it with a small script, not by reasoning.
3. **See how far it travels.** Play 40 territories for a year with default decisions here, and compare them with the same run on Linux. A CI run on your branch can print them. Count how many end with a different winner, house or bank balance, and how early.
4. **Try the browsers people use.** Run the same script in Chromium, WebKit and Firefox on this Mac through Playwright. Safari has its own maths.
5. **Say what a fix would take.** Suggest the smallest one, such as our own versions of the few functions that differ, and measure what it does to speed over a season. Don't change the engine on this branch.

## Files

A script in `packages/cli/src/` with a test, `docs/SAME-EVERYWHERE-REPORT.md`, and data in `design/same-everywhere/`. The engine isn't changed, and no recorded value is edited.

## You decide

How to print and compare the numbers.

## Ask

Nothing.

## Done when

- The report opens with the answer in five lines, and names the function and the line of code.
- One table gives, for each machine and browser, how many of the 40 territories matched Linux to the last digit and how many a player would see end differently.
- One command reproduces it, in under 5 minutes on each machine.
