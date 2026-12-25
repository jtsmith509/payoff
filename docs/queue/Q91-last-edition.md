# Q91 · A career's last edition

**Lane** Build · **Branch** `queue/q91-last-edition` · **Version** 337 · **Decision** I470 · **Browser checks** 1400–1409

**Closed on 2026-12-25.** The owner approved [the farewell](../../design/farewell/README.md) (D254), which replaces this job. Its facts still stand.

## Why

Promotion Mode runs eight years and then stops at a dated card. [backlog 98](../BACKLOG.md) asked for a last newspaper and an account of the eight years. 59 asked for the same kind of keepsake each December. The facts are already saved.

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

1. **The last Courier.** When a career closes, on time or early, the paper prints one final edition: the night it ended, the champion, the biggest house, the best match, the longest feud, the wrestler who came furthest. Each fact comes from the record and opens it.
2. **Eight years on one page.** A ledger with a row for each year: shows, tickets, gate, profit, champion, best match, who arrived and who left. A career that closed early has fewer rows. It reads at 320 px and prints on one sheet.
3. **The year's review gains three lines** it doesn't have: the title's line for the year, December's clipping, and the most improved wrestler with before and after. Where the critic's stars and the official ones both appear, name them.
4. **Keep it.** Both stay with the finished career in Load Game and in an exported save.

Write the paper in [the editor's approved voice](../writing/VOICES.md): the facts, one dry remark, then stop. No lesson at the end.

Start from `origin/release-next`.

## Files

`packages/web/src/career-close.ts`, `packages/web/src/career-file.ts`, `packages/web/src/courier.ts`, `packages/web/src/year.ts`, `packages/web/src/records.ts`, `packages/web/src/save.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

Which of two records leads when they tie, and the order on the page.

## Ask

Any new fact the engine would have to save.

## Done when

- Two careers are played to their close with Play ahead, one full and one that failed early. Every figure is checked against the Books and the record book.
- A career finished before this version opens and shows what it can. The page has about 150 KB left under its 3 MiB limit. Keep this under 12 KB and report the figure.
- `pnpm check` and the browser suite pass. I470 is in `docs/DECISIONS.md`, and the backlog item says what's built.
