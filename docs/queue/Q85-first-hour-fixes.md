# Q85 · Six things the last two playtests found

**Lane** Build · **Branch** `queue/q85-first-hour-fixes` · **Version** 331 · **Decision** I464 · **Browser checks** 1340–1349

## Why

[The first hour, by three newcomers](reports/Q81.md) and [the Version 325 playtest](reports/play-325.md) found six faults in the live game. Two of them make the game contradict itself in the first two weeks, where a new player decides whether to trust it. All six are in [backlog 156](../BACKLOG.md#156-six-things-the-last-two-playtests-found-raised-2026-12-23).

## What to build

1. **Compare the same towns.** The forecast covers four towns because nobody has an estimate for Port Quinlan yet. The paper compares it with all five: "Forecast 575–700 a night; they drew 1,505", when those four averaged 881.5. Compare the forecast with the towns it covered, and give the new town's crowd separately. The line is in `packages/web/src/call-lead.ts`; the record has to say which towns the forecast covered. A saved week without that keeps today's line.
2. **Say whose finish it is.** Choose a time-limit draw and the line under the choices still reads "Kowalski wins by DQ", with no name on it. It's the booker's proposal. Either name it as his or describe the player's choice. It must be right after switching away and back, and in later weeks.
3. **Count the player's changes, not the booker's.** One finish called by the player showed "This week: 4 of your bouts", because the booker shortened three others to fit. The count is what the player chose. The list still shows the rest, under the booker's name.
4. **No promise past the last ticket.** In the last week of the older Wrestling on Channel 6, the pick offers to sell bouts and says it reaches later gates. The gate counts the two weeks before, so tonight reaches nothing. On a broadcast that reaches no paid show, leave the promise out and say what it does do. The new desk in Version 306 sells that same week's Saturday, so it isn't affected. Don't change it.
5. **One signed amount per line.** At 320 px the Play ahead recap breaks "−$1,500" after the minus, so a loss reads as a gain. Keep the sign with its amount and let the date wrap or shorten. Check every table that shares that style.
6. **No return after the end.** The last paper of a storyline says a wrestler will be back in week 51 when the story ends in week 38. Say they're out for the rest of the season.

Write a failing test for each one first.

Start from `origin/release-next`.

## Files

`packages/web/src/call-lead.ts`, `packages/web/src/week-list.ts`, `packages/web/src/report.ts`, `packages/web/src/finish-words.ts`, `packages/web/src/main.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md` (item 156).

## You decide

The words, in the house style of the page around them, and where the new town's crowd goes in the paper.

## Ask

Any change to what the engine calculates.

## Done when

- Each fault is reproduced from the report's route, then gone. Pictures before and after, at the width it was found.
- An older save opens its earlier papers unchanged.
- `pnpm check` and the browser suite pass. I464 is in `docs/DECISIONS.md`.
