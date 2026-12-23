# Q1 · Clear the leftovers from 274 to 278

**Lane** Build · **Branch** `queue/q1-leftovers` · **Version** 279 · **Decision** I412 · **Browser checks** 785–794

## Why

Versions 274 to 278 shipped with small problems written down for later. The largest is a silent one. Since Version 278 a match can run over its booked time, and the main event loses whatever is missing at the end of the show. On the booker's own cards that happens on 17% of weeknight shows, and nothing on the card says it could.

## Read first

- `docs/superpowers/specs/2026-12-23-night-decides-design.md` and I411 in `docs/DECISIONS.md`
- `packages/engine/src/match/night.ts` and `packages/engine/src/sim/tick.ts`, near `left: showMinutes(`
- `packages/web/src/night-words.ts`

## What to build

1. **Warn about a full card.** Beside the card's running time, say when the main event is at real risk of being cut. Suggested line: "No time to spare. If a match runs over, the main event gets cut."
   - Work out the chance from the engine's own roll for the matches as booked.
   - Pick the threshold by measuring. An unedited booker's card should show the line in fewer than 1 week in 20. A card filled to the last minute with long matches should show it nearly every time.
   - Show it wherever the running time appears on phones and desktop. Follow the difficulty rules that already hide forecasts.
   - It never blocks Run week.
2. **"Likely 1–1 minutes"** becomes "Likely 1 minute". Two equal numbers print once (`likelyMinutes`).
3. **"Short, and it tore down a full house."** reads as demolition. Use "Short, and it had a full house on its feet."
4. **A damaged save with an unknown cause** stops the results page in `nightLine`. Fall back to the line without a cause.
5. **The falls slip** runs 53 px off the bottom of a sideways phone (844 × 390). Every control must be reachable there.
6. **The replay test** for the night's roll reruns the same object. Make it run a copy that has been saved and loaded.
7. **"needs 4 completed weeks by then"** appears on a feud that has its weeks and only owes matches (the Feuds row in `main.ts`). Say what it owes, with the words `matchesShort` already uses.
8. **"; only 412 turned up in Lone Pine"** is tacked onto the sentence about how the match ended (`courier.ts`, `loopLead`). Give it a sentence of its own.
9. **Stale notes in the code.** The `boutOutcome` comment in `main.ts` still says "on all four nights". Comments in `hooks.ts`, `resolve.ts` and `world.ts` mention only the cost of a repeat, though it can also lift a match. `FeudWeekInput.rel` leaves `lastLoopStars` out of its type.

## Not in this job

The heat projections hold this week's multiplier for later weeks (1.5% high on average). Leave them.

## Files

`packages/web/src/main.ts`, `page.html`, `night-words.ts`, `courier.ts`, `packages/engine/src/match/night.ts` for a read-only helper, the comments and type named above, their tests, `smoke.cjs`, and the docs below. Results must not change for any seed.

## You decide

The threshold, the exact place of the warning, and small wording changes that keep the meaning.

## Ask

Anything that would change a match result, a saved game or a constant.

## Done when

- Each item has a unit test or browser check that failed before the fix.
- `pnpm check` passes. The new checks pass, along with 242 and 765–773, and the whole browser suite.
- The report gives the measured share of booker's cards and full cards that show the warning, and screenshots at 320, 390, 844 × 390 and 1280 px.
- I412 is in `docs/DECISIONS.md`, and backlog 123 and 127 say what was cleared.
