# Q98 · A wrestler's career record

**Lane** Build · **Branch** `queue/q98-career-record` · **Version** 344 · **Decision** I477 · **Browser checks** 1470–1479

## Why

The wrestler's file shows recent results. The full record is saved and has no page. The owner accepted Review 34 in [backlog 117](../BACKLOG.md).

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

Read Review 34 in full. Build points 1, 3 and 4:

1. **Career Record in the file.** This season, an earlier one, or everything: bouts, wins, losses, draws, main events, title matches, defenses, biggest crowd headlined, peak Drawing Power with its date (the review calls it Star Power, its old name). The critic's average and the official one stay apart, each with the number of bouts behind it.
2. **Head to head from either file,** with finishes, first and latest meetings, best match and every feud. The same pair gives the same record from both sides.
3. **A champion's reigns:** each from the match that won it, through every defense, to its end or today.

A run of five nights counts five bouts for whoever worked all five, and a substitute gets only the nights worked.

Start from `origin/release-next`. It holds the new Office and Books, live since 2026-12-25. A new Inbox (Version 387) is on its own branch, so stay out of the Inbox's code and styles.

## Files

`packages/web/src/screens/talent-file.ts`, `packages/web/src/records.ts`, `packages/web/src/wins.ts`, `packages/web/src/then-now.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

The order, and what a new wrestler's nearly empty record says.

## Ask

Search, comparisons of opponents and earnings. They come later.

## Done when

- Every total in twenty files is recounted from the saved results in a test, with a substitute, a draw and a two-of-three-falls match among them.
- The file opens as fast as today in an eight-year career. The page is close to its 3 MiB limit, with about 22 KB left once Version 387 joins. Keep this under 10 KB and report the figure.
- `pnpm check` and the browser suite pass. I477 is in `docs/DECISIONS.md`, and the backlog item says what's built.
