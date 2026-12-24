# Q87 · The show's controls

**Lane** Build · **Branch** `queue/q87-show-controls` · **Version** 333 · **Decision** I466 · **Browser checks** 1360–1369

## Why

The owner decided this on 2026-12-15 and it was never queued. It's the playback part of [backlog 93](../BACKLOG.md). A player who has seen twenty main events wants to choose how much of a show to watch, and one who missed the finish wants to see it again.

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

1. **How much to watch.** Settings gains Full show, Main event only and Results only, beside Motion and Sound. It's kept in the browser. Full show is the default. Main event only starts at the main event and still shows a title change lower on the card.
2. **Controls during a show.** Pause and Play, on a button and on Space. Previous bout, on a button and on the left arrow. Jump to the main event. Next bout stays as it is.
3. **Speed.** 1× and 2×, remembered. Sounds stay in step or drop out cleanly; never play them faster.
4. **Watch again.** The results of a night that had a show offer it again, from the saved results, for as long as the results are open. It never rolls anything a second time and never changes the save.

Reduced motion, a hidden tab and a phone in landscape all behave as they do today. The buttons are 44 px and don't cover the picture or the result line.

Start from `origin/release-next`.

## Files

`packages/web/src/show-play.ts`, `packages/web/src/show-plan.ts`, `packages/web/src/show-sound.ts`, `packages/web/src/show-cues.ts`, `packages/web/src/show-after.ts`, the Settings panel, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

Labels, the layout of the controls at 320, 390 and 1280 px, and whether the controls fade while the show runs.

## Ask

Highlights, which is still open, and any new picture or sound.

## Done when

- Every control works by pointer, touch and keyboard, with focus kept, in Chromium and WebKit.
- Pausing for a minute and playing on gives the same end as not pausing. A replay leaves the save byte for byte the same.
- The page has about 150 KB left under its 3 MiB limit. Keep this under 12 KB and report the figure.
- `pnpm check` and the browser suite pass. I466 is in `docs/DECISIONS.md`, and the backlog item says what's built.
