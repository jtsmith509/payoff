# Q26 · A draft that's the same on every machine

**Lane** Build · **Branch** `queue/q26-draft-check` · **Version** 297 · **Decision** I430 · **Browser checks** 990–999

## Why

[Q18](../SAME-EVERYWHERE-REPORT.md) found that the game plays the same in every browser, but one of its safety checks doesn't. The check that a saved draft matches its pool of wrestlers reads grades to the last digit. Browsers disagree about the last digit. Move a save from Chrome to Safari and the game can refuse to rebuild it, saying "this version drafts from a different pool of wrestlers" when it doesn't.

## What to build

- **A new version of the draft's fingerprint** that rounds every number before it's hashed, the grades included. New drafts use it. `canonical` already does the rounding for the rest of the recipe.
- **Old saves keep working.** A save whose fingerprint was made the old way is accepted if it matches the old print, or if its picks, its rules and its pool's names and order all match. A pool that really is different is still refused.
- **Say it once.** If a draft is refused, the save's row gives the reason, as it does now.

Don't replace the game's maths and don't change any wrestler, draw or result. Q18's portable maths was an experiment.

## Read first

The report's "The player's risk" section. `poolFingerprint`, `draftFingerprint` and `canonical` in `packages/engine/src/gen/draft.ts`, `savedDraftProblem` in `packages/web/src/scenarios.ts`, and D143 in `docs/DECISIONS.md`.

## Files

Those two, their tests, `smoke.cjs` and the docs below.

## You decide

How the old and new prints are told apart, and how many decimal places to keep. Show that the number you pick leaves room: no grade in seeds 1 to 200 should sit on a rounding edge that two browsers could split.

## Ask

If a real difference in the pool would get through.

## Done when

- A test takes the four fingerprints Q18 recorded for territory 2 and finds that all four saves load.
- A check exports a week 3 career in Chromium, imports it in WebKit and Firefox, and rebuilds it. Then the same the other way round.
- A pool with one wrestler's grade changed by a full point is still refused.
- `pnpm check` and the whole browser suite pass.
- I430 is in `docs/DECISIONS.md`.
