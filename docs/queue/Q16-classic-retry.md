# Q16 · Run Classic week again

**Lane** Build · **Branch** `queue/q16-classic-retry` · **Version** 290 · **Decision** I423 · **Browser checks** 920–929

## Why

Road to December ends on one night. Lose it, and the only way to try another main event is to play the whole season again. Backlog 31 has asked for this since November, and [Q4](reports/Q4.md) checked that it needs no new design: the game already logs every decision, so it can rebuild the season as far as the end of week 50.

## What to build

- **On the final paper** of a story that ends at the Classic, a second choice beside Replay: **Run Classic week again**. One line says what it does: the season as you played it, back at the start of week 51.
- **The finished run is kept.** The new try gets its own autosave slot, or a named save if that fits the save rules better. The final paper of the first run can still be opened from Load Game, and nothing about it changes.
- **Say it's a second try.** The new run's final paper says which try it is and sets the two results side by side: main event, stars, house and whether the season was won.
- **If the season can't be rebuilt** to the same place, say so and offer Replay. Never start from a week that doesn't match.
- The same week on a second try starts with the same world. Different decisions change what follows, as they do today.

## Read first

Backlog 31, D132, I140 and I369 in `docs/DECISIONS.md`. `main.ts` where the finale offers Replay, `save.ts` for slots and rebuilding, and `scenarios.ts` for which stories end at the Classic.

## Files

`packages/web/src/`, its tests, `smoke.cjs` and the docs below. The engine isn't touched.

## You decide

The wording, the slot, and which other stories can offer their last week again without extra work.

## Ask

If keeping the finished run would push somebody's other saves out.

## Done when

- A check plays Road to December to the end, runs Classic week again with a different finish, and finds both runs in Load Game after a reload.
- A test rebuilds at least 20 finished seasons to week 50 and finds the same world as the original each time.
- `pnpm check` and the whole browser suite pass.
- I423 is in `docs/DECISIONS.md`, and backlog 31 is closed or says what's left.
