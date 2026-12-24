# Q95 · The Circuit Report

**Lane** Build · **Branch** `queue/q95-circuit-report` · **Version** 341 · **Decision** I474 · **Browser checks** 1440–1449

## Why

The same card goes to five towns in a week and draws five different houses. The game knows why and doesn't say. The owner accepted Review 24 in [backlog 117](../BACKLOG.md) on the condition that it only reports.

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

Read Review 24 in full. Build points 1 to 5, reporting only:

1. **One tour, five rows,** from the weekly results and the Books. Paid attendance against seats, price, gate, the night's net, the change since the last comparable visit, and the forecast where one was saved.
2. **Open a row for the reasons,** at most three, strongest first, from facts the office may see. Keep what sold the tickets apart from what happened after the bell.
3. **Say when it's not clear.** Two houses within the forecast's ordinary spread get "nothing in it" and no reason.
4. **Reconcile** with the Books to the dollar.
5. **A hidden taste stays hidden.** On Champion and before four shows on Veteran, a taste never appears as a reason, and no gap in the list gives it away.

Start from `origin/release-next`.

## Files

a new `packages/web/src/screens/circuit-report.ts`, `packages/web/src/screens/books.ts`, `packages/web/src/crowd-scope.ts`, `packages/web/src/town-years.ts`, `packages/web/src/report.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

The layout on a phone, and which three reasons win.

## Ask

Any new saved fact, any change to attendance, and any reason you can only support by rerunning a draw.

## Done when

- Ten territories over 26 weeks: every total matches the Books, and a sample of thirty reasons is checked against the inputs by hand.
- The page has about 150 KB left under its 3 MiB limit. Keep this under 14 KB and report the figure.
- `pnpm check` and the browser suite pass. I474 is in `docs/DECISIONS.md`, and the backlog item says what's built.
