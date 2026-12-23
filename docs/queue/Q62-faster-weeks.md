# Q62 · Faster weeks

**Lane** Build · **Branch** `queue/q62-faster-weeks` · **Version** 321 · **Decision** I454 · **Browser checks** 1240–1249

## Why

The living market made a week 16 to 19% slower to work out, just over the 15% we allowed. [Q56](Q56-where-a-week-goes.md) found where the time goes and tried five changes. Together they cut a median 16.7%, and every save matched byte for byte. The [report](../WEEK-TIME-REPORT.md) also found the page asking the engine for a week six times on Delegate and 34 times for eight weeks of Play ahead.

## What to build

**Part 1, the engine.** Bring in these patches from `docs/week-time/`, one commit each:

1. `01-ring-style.patch`, one lookup per wrestler per week. It won all 14 rounds.
2. `02-home-town.patch`, the billed hometown remembered. A rename, a turn or a new character must miss.
3. `03-midpoint.patch`, only if the displayed middle and this one come from the same function. If they'd be two copies of one formula, leave it out.

Leave out the played-bout lists and the estimate snapshot. Neither was a sure win.

**Part 2, the page.** Find out what each of the 34 calls is for. Drop the ones whose answer is already known or never shown. A preview the player can see stays. If nothing can go, say why and stop there.

## Files

The engine files the patches touch, `packages/web/src/main.ts` where it calls the engine, tests, `smoke.cjs`, and the docs.

## You decide

How the lookups are held, as long as nothing is saved and nothing survives into another career. How to count calls in a test.

## Ask

Any change to a result, a forecast, a save or a random stream.

## Done when

- Ten living careers and ten older ones over 104 weeks match the engine before this job, byte for byte, reload in the middle included.
- `pnpm exec tsx packages/cli/src/week-time.ts` shows the median saving over at least ten rounds in the same run, with the range.
- A browser check holds the number of engine calls for one week and for eight, so they can't creep back.
- `pnpm check` and `pnpm build:web` pass, along with the browser checks that delegate, play ahead or preview a card.
- I454 is in `docs/DECISIONS.md`, and the speed note in the backlog's living market entry says what it costs now.
