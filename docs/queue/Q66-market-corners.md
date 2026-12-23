# Q66 · The living market's corners

**Lane** Test · **Branch** `queue/q66-market-corners` · **Version** none · **Decision** none · **Browser checks** none

## Why

Version 295 put a living market in the live game. Its last review listed five cases nobody had tried on the page. They're rare, and a player will meet every one of them sooner or later.

**Start from `origin/main`.**

## What to try

Use the built page, not the engine alone. Make the rare state with a scratch save where you can't reach it by playing, and say so.

1. **An empty list.** Nobody is available. Open Free agents on all three levels, at 390 and 1280 px. Use the filters, the booker's advice and the office's own hiring that week.
2. **Someone signs elsewhere.** You're reading a free agent's file when the week ends and another territory signs them. Do the same with an offer half made. What does the page say, and can you still press anything that no longer works?
3. **A reload partway through a week,** at each step from the Office to the results, in a week with arrivals and departures. The same people, faces, reasons and prices should come back.
4. **A plan that names someone who leaves.** A promised match, a planned feud payoff, the TV pick and a headliner plan, with one of the two going to another territory or retiring first.
5. **The save after eight years.** Play five living careers to week 416. Give the size of the packed save at weeks 52, 208 and 416, how long it takes to load, and how close three of those saves plus their backups come to the browser's limit.

Also check one report from the release: sign back a wrestler in the week they were released. The notice may still say they were released until the week runs.

## Report

For each case, one line on what happens, one on whether a player would mind, a picture if the page looks wrong, and the steps to see it again. Put the worst first. Fix nothing.

## Done when

- All six cases are answered in `docs/queue/reports/Q66.md`, with the seed and week for each.
- The study script for the save sizes is committed with a test, or you say why it isn't worth keeping.
