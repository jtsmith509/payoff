# Q112 · The opener can steal the show

**Lane** Build · **Branch** `queue/q112-the-opener-can-steal-it` · **Version** 352 · **Decision** I485 · **Browser checks** 1550–1559

## Why

The main event is the best match on 71% of nights, so the order of a card rarely surprises anyone. [Q19](../OPENER-SHARE-REPORT.md) moved 30% of the main event's production money to the opener on 200 territories. Put your best pair on first and it steals the show 24% of the time, up from 19%. It cost about 1.8% of weekly profit. The owner said yes on 2026-12-24 ([D239](../DECISIONS.md)).

## What to build

1. **The rule, for new careers.** In Promotion Mode and Sandbox, 30% of the main event's production goes to the opener. Hype, announcer focus and the total spent stay as they are. It's on in the world from the start (as `nightRules` is), and the default office, the forecast and the result all read the same split. Q19's switch is on `queue/q19-opener-share`.
2. **Older careers and the storylines keep today's split.** Their goals were tuned on it. `PAGE + '?legacy'` starts without it.
3. **The booker says so.** One line when the player puts a good pair on first, or could, in his voice (see [the voices](../writing/VOICES.md)). It says the opener gets a proper share of the lights and the ring now, so a good pair isn't wasted there. Once when it first matters, then only when it changes what he'd advise. Champion gets no figures.
4. **The paper notices.** When the opener is the best match of the night, the results say so. Use the line the page already has for a match that stole the show if there is one.

Start from `origin/release-next`.

## Measure first

Q19 ran on Version 278. Since then the towns have tastes, the free agent market is alive and television has offers. Run today's rules against the split on 100 fresh territories for four years, the ordinary office on both. **Stop and set the report to `blocked`** if any of these fails:

| | Limit |
|---|---|
| Best pair moved to the opener, steals the show | at least 3 points more often than today |
| The main event is the night's best | at least 60% of nights, and always more than any other spot |
| Weekly profit | average down no more than 5% |
| Offices that close early | no more than 4 extra in 100 |

## Files

`packages/engine/src/match/allocation.ts` and where it's read, `packages/engine/src/model/world.ts`, `packages/engine/src/version.ts`, `packages/web/src/scenarios.ts`, `packages/web/src/save.ts` with its damaged-save check, `packages/web/src/booker-lines.ts`, `packages/web/src/ideas.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/CALIBRATION-REPORT.md`, `docs/OPENER-SHARE-REPORT.md`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

A new engine version adds the one before it to `COMPATIBLE_ENGINES`.

## You decide

The switch's name. The booker's words. Whether his own card ever opens with a strong pair: only if the numbers hold up with it, and say what it did.

## Ask

Any share other than 30%. Any change to a constant.

## Done when

- The table above, with ranges, is added to `docs/OPENER-SHARE-REPORT.md` as a dated section.
- A career from every earlier engine version loads and plays the same.
- The forecast is as accurate as before, for the opener and for the main event.
- `docs/CALIBRATION-REPORT.md` is rerun. Keep its hand-written sections.
- `pnpm check` and the browser suite pass on GitHub. I485 is in `docs/DECISIONS.md`.
