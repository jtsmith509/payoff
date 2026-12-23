# Q73 · A damaged save says so

**Lane** Build · **Branch** `queue/q73-damaged-saves` · **Version** 327 · **Decision** I460 · **Browser checks** 1300–1309

## Why

A player can import a save from a file, and browsers sometimes cut one short. Load Game catches most damage and says what it can do. The review of towns with tastes found one that gets through: a town whose record is broken loads, and then the page stops on a blank screen. The living market and the bookkeeper's memos have added more records since, and nobody has gone through them all.

**Start from `origin/release-next`.**

## What to build

1. **Find the gaps.** Write a test that takes a good save from each kind of game and breaks one record at a time: missing, empty, the wrong type, a name that isn't on the list, a number that isn't finite. Cover towns, wrestlers, deals, feuds, the market, television, memos and the paper's history. For each, note whether the game says so, repairs it, or breaks later.
2. **Close them.** Check the save when it's loaded, in `packages/web/src/save.ts`, with the messages it already has. A record only the page reads, such as the paper's past stories, may be dropped with the rest kept. A record the simulation reads may not be guessed.
3. **Never lose the original.** The damaged save stays where it is, can still be exported, and the backups are offered beside it.

## Files

`packages/web/src/save.ts`, `packages/web/src/main.ts` (Load Game only), their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`.

## You decide

Which records are safe to drop. How to keep the check quick: a load may take at most 5% longer on an eight-year career.

## Ask

Before changing what a good save loads as. Every sample save in the repository must load exactly as it does now.

## Done when

- The table of breaks is in the report, with what happened before and after.
- No break in the table leaves a blank page or an error in the console.
- A check imports three damaged files at 390 px and shows the message, the export and the backup each time.
- `pnpm check` and the whole browser suite pass. I460 is in `docs/DECISIONS.md`.
