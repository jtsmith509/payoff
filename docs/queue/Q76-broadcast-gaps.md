# Q76 · Three small gaps around the broadcast

**Lane** Build · **Branch** `queue/q76-broadcast-gaps` · **Version** 328 · **Decision** I461 · **Browser checks** 1310–1319

## Why

An outside review read the whole broadcast build (Version 306) before release. Its four serious findings are fixed. Three small ones were left, because none loses a game or shows a wrong number. Each still makes the page say too little, or the office do something odd.

**Start from `origin/build/broadcast-offers`.** It already holds the next release. The full list of calls made while building is at the end of [the plan](../superpowers/plans/2026-12-23-broadcast-offers.md) on that branch, under "Decisions made while building".

## What to build

1. **Play ahead says why it stopped.** It can stop on the week of the first broadcast and say only "Stopped at" and the week. The reason should name the first broadcast. December's budget stop has the same gap, so fix both. Go through every other stop and check that each one gives its reason.
2. **A kept answer that no longer fits.** When you keep a broadcast answer and the cards change under it, Play ahead stops with "something needs your attention". The office on its own would drop the answer and carry on. Drop it, let the booker pick, and say so on the week's report in one line. Never drop an answer the player gave that same week.
3. **Nobody sold and then let go.** An office playing by itself may release somebody it has just sold a Saturday on. Hold the release until that Saturday is over. The player may still release anyone. The warning they get already says what it costs.

## Files

`packages/web/src/main.ts` (Play ahead only), `packages/web/src/screens/broadcast-desk.ts`, `packages/engine/src/ai/owner.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`.

## You decide

The wording of each reason, in the page's plain voice. Whether the held release waits one week or until the date passes.

## Ask

Before changing what an offer does, its odds or its price. Before a change that alters a career without the broadcast offers: those must stay the same to the last number.

## Done when

- A test fails first for each of the three.
- A new career with the offers on, played by the office for a year on 20 seeds, never releases a wrestler between selling the Saturday and running it. The report says how often it happened before.
- Renewals and the year's cash over those 20 seeds are given before and after.
- A check drives Play ahead into the first broadcast and into December at 390 px and reads the reason.
- `pnpm check` and the whole browser suite pass. I461 is in `docs/DECISIONS.md`.
