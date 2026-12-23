# Q80 · Then and now, in the Books and on a feud

**Lane** Build · **Branch** `queue/q80-then-and-now-in-the-books` · **Version** 330 · **Decision** I463 · **Browser checks** 1330–1339

## Why

The owner, on the roster's Opening, Current and Change table: "This Opening and Current comparison is great, and I'd like to find ways to incorporate the ideas elsewhere as appropriate." Towns and wrestlers have it since Version 316. [Backlog 138](../BACKLOG.md#138-then-and-now-on-more-pages-raised-2026-12-23) lists two more places.

## What to build

Use the table the Circuit and the Talent File already share.

1. **The Books.** Cash, average gate and average crowd: the opening four weeks against the last four. From the second year, the same four weeks a year ago. Say which weeks each column covers.
2. **A feud's page.** Heat, average crowd and average rating: its first two matches against its last two. A feud with fewer than four matches shows its first match and its latest.

The same few numbers twice, with the change worked out. No chart, no advice and no judgment in the words. On Champion, show only what that level already shows on the same page.

Start from `origin/release-next`.

## Files

`packages/web/src/screens/`, the shared table's module, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md` (item 138).

## You decide

Where on each page it goes, and which weeks to leave out, such as a big show among road weeks, if they'd make the comparison unfair.

## Ask

Any new number the game doesn't already keep.

## Done when

- Every figure in both tables is checked against the saved weeks by a test.
- Pictures at 320, 390 and 1280 px of a new career, one at week 20 and one in its second year.
- An older career without some of these records shows the rows it can and nothing broken.
- `pnpm check` and the browser suite pass. I463 is in `docs/DECISIONS.md`.
