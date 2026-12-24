# Q104 · A date you pinned is a date he keeps

**Lane** Build · **Branch** `queue/q104-the-dropped-feud` · **Version** 345 · **Decision** I478 · **Browser checks** 1480–1489

## Why

[The Version 306 playtest](reports/play-306.md) found two faults ([backlog 160](../BACKLOG.md)):

1. **High.** In Road to December the player pinned an ending on the Lamplight Classic in week 42. In week 49 the card said "on track." The office dropped the feud that same week, because its own feuds end at `MAX_RUN` weeks, and the plan failed. The two wrestlers could still meet on December 20, but the match couldn't count as a payoff.
2. **Medium.** Ninety seconds from the end of a broadcast the show asks whether to stay with the match. Neither the paper nor the station's reply says what reached the people at home. The player saw the difference (22.8 against 25.7) only by playing it twice.

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

1. **Pinning an ending takes the feud over.** *Make it the headliner* already does this (Version 215, `pinHeadliner` in `main.ts`). *Pin a plan → End it at* should do the same when the feud is the office's, and say so in one line before the player confirms.
2. **"On track" counts the office's own drop.** Under any plan that needs the feud alive, a drop on this week's proposed card shows on the plan and at approval, with *Take it over* beside it. This also covers older saves whose plan was pinned before this version.
3. **The live call gets its sentence.** After a live moment, the result says what the player chose and what the people at home saw, once, beside the audience figure. The words follow the outcome the engine rolled. Every moment in `MOMENT_WORDS` has lines for its three endings: the bold answer that worked, the bold answer that didn't, and the safe one.

Write a failing test from the report's route first (Road to December, territory 317, Jobber, weeks 42–49).

Start from `origin/release-next`.

## Files

`packages/web/src/main.ts`, `packages/web/src/plans.ts`, `packages/web/src/plan-status.ts`, `packages/web/src/air-words.ts`, `packages/web/src/screens/broadcast-panels.ts`, `packages/web/src/screens/feuds.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

Q86 changes `plan-status.ts` too. If it's on `release-next` already, build on it. If its branch is still open, say in the report which lines overlap.

## You decide

The words, in the voice pages' style ([VOICES.md](../writing/VOICES.md)). Where the live call's sentence sits, as long as a phone shows it with the audience figure.

## Ask

Any change to when the office drops its own feuds, or to what a live moment is worth.

## Done when

- The report's route ends with the feud alive in week 50, and its week 49 card never says "on track" while the office means to drop it.
- Weeks 22, 25 and 26 of the report's Channel 6 route (territory 339, Champion) each say what the call did.
- An older save with a pinned plan and an office feud opens and shows the warning.
- `pnpm check` and the browser suite pass. I478 is in `docs/DECISIONS.md`, and the backlog item says what's built.
