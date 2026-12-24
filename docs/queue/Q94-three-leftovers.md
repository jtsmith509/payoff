# Q94 · Three small leftovers

**Lane** Build · **Branch** `queue/q94-three-leftovers` · **Version** 340 · **Decision** I473 · **Browser checks** 1430–1439

## Why

Three pieces of finished features that never got done. Each has waited since early December in [backlog 52](../BACKLOG.md), 60 and 94.

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

1. **The second newcomer.** Under the Develop philosophy, `credibleNewcomer` picks the best newcomer before asking whether he has a legal opponent who's free. When he hasn't, a second newcomer who could work sits out the week. Take the best one who can actually be booked. Rerun `pnpm sim style` before and after and put both tables in the report.
2. **Book a Saturday straight from the shortlist.** In The Vacant Belt, choosing a pair on the shortlist opens the bout with both names in and the winner, finish and time ready to set. The warning about two crowd favorites stays.
3. **A takeover letter stays closed.** Dismiss the opening note, reload, and it doesn't come back for that career. Keep it in the browser, not the save.

Start from `origin/release-next`.

## Files

`packages/engine/src/ai/style.ts`, `packages/engine/src/ai/booker.ts`, `packages/engine/src/ai/assist.ts`, `packages/web/src/main.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

How ties between two newcomers break, and the name of the browser key.

## Ask

The first part if it moves any philosophy's profit by more than 3% or its win rate in a story by more than 3 points.

## Done when

- Every other philosophy's worlds match the starting build exactly.
- The engine version rises only if the first part needs it, and older saves still load.
- `pnpm check` and the browser suite pass. I473 is in `docs/DECISIONS.md`, and the backlog item says what's built.
