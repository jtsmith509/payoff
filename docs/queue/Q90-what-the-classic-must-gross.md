# Q90 · What the Classic must gross

**Lane** Build · **Branch** `queue/q90-what-the-classic-must-gross` · **Version** 336 · **Decision** I469 · **Browser checks** 1390–1399

## Why

Two old reviews asked for the same thing: put the number beside the decision it belongs to. These are the last pieces of [backlog 69](../BACKLOG.md) and 58. Version 306 replaced Channel 6's desk, so part of 58 may be gone already.

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

1. **The money plan says what the last show must gross.** In the Television Bids, the plan adds up the deal's money and the guaranteed weeks. Add the gate the Classic has to make on top, the tickets that means at today's price, and whether the new market's Saturday helps or risks it.
2. **The last call for a weak house.** When the new market's row says how far short the house falls, say what taking it anyway would bring and cost. The office doesn't recommend it; it gives the figures.
3. **Set the broadcast, then run the week.** On the way out of Cards, the button and the booker's line say the broadcast is set or isn't.
4. **Dates in the words of 1952.** The station's letter and the rundown give the night it goes out, and call a live telecast live.
5. **Two missing browser checks from 69:** a Three Saturdays date missed, and a changed main event against the plan's, both through the page.

Start from `origin/release-next`.

## Files

`packages/engine/src/ai/bids-advice.ts`, `packages/engine/src/ai/saturdays-advice.ts`, `packages/web/src/bids.ts`, `packages/web/src/screens/television-bids.ts`, `packages/web/src/broadcast-copy.ts`, `packages/web/src/saturdays.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

Wording and placement, with each figure said once.

## Ask

Any change to a goal, a fee or a forecast.

## Done when

- Every new figure agrees with the Books after the week is played, in ten territories, within what the forecast already allows.
- On Champion, nothing new gives away a figure that level hides.
- `pnpm check` and the browser suite pass. I469 is in `docs/DECISIONS.md`, and the backlog item says what's built.
