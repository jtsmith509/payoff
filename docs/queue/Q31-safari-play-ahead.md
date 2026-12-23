# Q31 · Play ahead in Safari

**Lane** Build · **Branch** `queue/q31-safari-play-ahead` · **Version** 298 · **Decision** I431 · **Browser checks** 1000–1009

## Why

Q23 ran its checks in WebKit, the engine behind Safari and every browser on an iPhone. In the Office, **Play ahead** sat underneath the bar at the bottom of the screen, so a tap landed on the bar. A taller window did the same. Pressing it from the keyboard never reached the week's recap. Chromium was fine, and Chromium is all CI tests.

The owner's own screenshots come from Safari, so this may be what they see.

## What to build

- **Play ahead works in WebKit** from the Office, by tap, click and keyboard, at 390 × 844, 1100 × 800 and 1280 × 720.
- **Look for the same fault elsewhere.** In WebKit, open each step of the week and each tab, and check that no button sits under the bar when it's scrolled to. Fix what shares the cause. List anything else.
- **A small WebKit run you can start by hand:** one command that plays the first two weeks in WebKit. Leave it out of CI.

Find the cause before you change a style. A bigger margin that hides it isn't the fix.

## Read first

"Found on the way" in [Q23's report](https://github.com/jtsmith509/payoff/blob/queue/q23-approved-cards/docs/queue/reports/Q23.md). The sandbox week 1 fixture that checks 55 and 961 use. The action bar and the week's panel in `packages/web/src/page.html`.

## Files

`page.html`, `main.ts` (only the bar, the panel and Play ahead), `smoke.cjs`, `package.json` for the command, and the docs below.

## You decide

How the WebKit run is started and which steps it covers. Whether the keyboard fault has the same cause.

## Ask

If the fix would change how the bar looks or moves in Chromium.

## Done when

- A check fails in WebKit on the starting commit and passes on yours. The report shows both.
- `pnpm check` and the whole Chromium suite pass.
- I431 is in `docs/DECISIONS.md`.
