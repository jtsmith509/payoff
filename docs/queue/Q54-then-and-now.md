# Q54 · Then and now, for towns and wrestlers

**Lane** Build · **Branch** `queue/q54-then-and-now` · **Version** 316 · **Decision** I449 · **Browser checks** 1190–1199

## Why

The owner, on the roster's averages: "This Opening and Current comparison is great, and I'd like to find ways to incorporate the ideas elsewhere as appropriate." [Backlog 138](../BACKLOG.md) says why it works: the same few numbers twice, one under the other, with the change worked out. No chart to read, and no advice.

## What to do

1. **Each town, on its page in the Circuit.** The day you took over, today, and the change:
   - what the town thinks of you;
   - average paid attendance over its first four visits and its last four;
   - average gate over the same visits.
2. **Each wrestler, in their Talent File.** The day they signed, today, and the change: the five numbers the roster's averages use, and their pay. Someone from the opening roster starts on opening day.
3. **Look the same as the roster's table.** The same three rows, the same heads and the same way of showing a change. Every number in a column has the same number of decimals.
4. **Say less when there's less to say.** In the first four weeks, or when a town has had fewer than five visits, show one row and no change.

**What the player may see.** A wrestler's numbers are the ones this page already shows at that level: ranges stay ranges, letters stay letters. Champion shows no number the file hides today. Never show the true grade.

## Files

`packages/web/src/` (the town page, the Talent File and a small file for the shared table), `page.html`, `save.ts`, tests and `smoke.cjs`. No engine changes. Keep what each wrestler looked like on signing day in the page's own save. For an older save, start from the earliest week on record and name that week in the row.

## You decide

Which town figures fit at 320 px, and where the table sits on each page.

## Ask

If the estimates shown on signing day can't be rebuilt or saved without the engine.

## Done when

- Tests cover a new career, an older save, a free agent signed in week 10, a wrestler who left and came back, and all three levels. Each failed first.
- A save grows by 10 KB at most over eight years.
- The page grows by 8 KB at most, and both tables fit at 320 px with larger text on.
- `pnpm check` and the browser suite pass. I449 is in `docs/DECISIONS.md`. Backlog 138 says what's built.
