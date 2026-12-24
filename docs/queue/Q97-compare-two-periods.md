# Q97 · Compare two periods

**Lane** Build · **Branch** `queue/q97-compare-two-periods` · **Version** 343 · **Decision** I476 · **Browser checks** 1460–1469

## Why

The Books show one period at a time. Version 330 adds last week against this one on three screens. The owner accepted Review 30 in [backlog 117](../BACKLOG.md), which asks for a proper pair of columns.

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

Read Review 30 in full. Build points 1 to 3 and the four ratios named below, on the comparison code from Version 330 (`then-now.ts`):

1. **Two columns.** This week and last, this month and last, this month and the same month last year, the year so far and the same stretch last year, and two finished years. Actual dates on both. Partial periods and missing records marked.
2. **A profit and loss statement** in both columns, with the change, in the ledger's style. Each line opens what it's made of.
3. **Profit isn't cash.** Opening cash, what came in, what went out, closing cash, with timing such as December's budget explained in a line.
4. **Four ratios:** seats filled, money per ticket, profit per show, payroll against revenue. Each defined in a few words. A zero below the line says "none", never a broken number.

Weeks that hold a big show say so, so nobody reads a Saturday as a trend.

Start from `origin/release-next`.

## Files

`packages/web/src/screens/books.ts`, `packages/web/src/then-now.ts`, `packages/web/src/books-ledger.ts`, `packages/web/src/week-money.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

The order of the lines and how two columns read at 320 px.

## Ask

Charts, annual reports and custom periods. They come later.

## Done when

- Twenty careers: both columns add to the saved ledger to the cent before rounding, and the two rounded columns agree with every other screen.
- The page has about 150 KB left under its 3 MiB limit. Keep this under 12 KB and report the figure.
- `pnpm check` and the browser suite pass. I476 is in `docs/DECISIONS.md`, and the backlog item says what's built.
