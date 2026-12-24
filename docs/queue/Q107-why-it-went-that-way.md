# Q107 · Why it went that way

**Lane** Build · **Branch** `queue/q107-why-it-went-that-way` · **Version** 348 · **Decision** I481 · **Browser checks** 1510–1519

## Why

The owner wants the results page to say "what worked, what didn't, and why, so its actionable." [Your study](../WHAT-WORKED-REPORT.md) (Q20) showed that today's page named the biggest cause 0 times in 12 weeks, and that most of what it needs is gone once the week is saved. [The design](../superpowers/specs/2026-12-24-week-in-pictures-design.md) settles which causes count, under *Why it went that way*. This job saves them. [Q108](Q108-the-paper-in-pictures.md) shows them.

## What to build

1. **Work out the causes while the week runs.** For each night's house and each rated match, compare the result with the same night without one cause at a time. Use the design's two lists. `packages/cli/src/what-worked.ts` on `queue/q20-what-worked` already does this from outside. Bring the parts you need inside, using the same functions the week itself uses.
2. **The price is compared with the last visit's price** in that town. With no last visit there's no price cause. Keep the gate as well as the crowd.
3. **Keep only what clears the bar:** 5% of the house, or a quarter star. For each night and each match save the cause, its direction and its size, plus the night's luck where it moved a rating by a quarter star. No hidden grade is saved.
4. **Save each wrestler's Star Power before and after the week,** rounded as the page shows it, for those whose figure moved.
5. **On the report, not in the world.** Archived weeks drop the causes, as they drop the forecasts. The damaged-save check covers every new field.
6. **One small use now,** so the work can be seen: the page's first takeaway uses the week's biggest cause when there is one, on Jobber and Veteran. Champion's page doesn't change.

Start from `origin/release-next`.

## Files

`packages/engine/src/econ/attendance-model.ts`, `packages/engine/src/match/`, `packages/engine/src/sim/tick.ts`, `packages/engine/src/index.ts`, `packages/web/src/report.ts`, `packages/web/src/recap-notes.ts`, `packages/web/src/save.ts`, `packages/web/src/main.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

Where the comparison runs and the shape of what's saved. Whether the engine's version changes. If it does, add the last one to `COMPATIBLE_ENGINES`.

## Ask

Any change to a result. More than 5% added to a week, or more than 1 KB to a saved week.

## Done when

- 1,000 worlds over 52 weeks give the same results and use the same random numbers as before.
- On the study's 12 weeks, the saved record names the study's biggest booking effect for the house and for a rating wherever one clears the bar. List any that differ, with the reason. The price is measured differently here.
- A week's time and a save's size, before and after, are in the report.
- `pnpm check` and the browser suite pass. I481 is in `docs/DECISIONS.md`.
