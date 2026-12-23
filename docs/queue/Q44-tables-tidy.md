# Q44 · Finish the table work from the Polish Audit

**Lane** Build · **Branch** `queue/q44-tables-tidy` · **Version** 310 · **Decision** I443 · **Browser checks** 1130–1139

## Why

Three releases of the Polish Audit are out ([backlog 97](../BACKLOG.md)). These are the leftovers, with two small faults the owner's own screenshots showed ([backlog 138](../BACKLOG.md)).

## What to build

1. **Active feuds on a phone.** Give it phone rows like Start a feud has, with the audit's sorts and filters behind one button.
2. **Contracts.** Split any column that holds two facts, and rename the ones that need explaining. Each heading should make sense without its help card.
3. **Figures that line up.** In the roster averages a whole number loses its decimal ("55" under "54.8", "+3" beside "+48.2"). Show the same number of decimals down a column. Check the other tables for the same fault and fix those too.
4. **Night-by-night.** Back stays where the player last saw it, at every width.
5. **Forecasts that say nothing.** When two forecasts are nearly equal, show one line and fold the figures away. Say which is better only when the figures support it.
6. **Labels.** Read every table heading and filter once. Fix spelling, capitals and any two names for the same thing.

[Q40](Q40-text-size.md) sets the text sizes and row spacing. Take those as given.

## Files

`packages/web/src/`, `page.html`, tests and `smoke.cjs`. No engine or save changes.

## You decide

What counts as nearly equal, and the new column names. List old and new names in the report.

## Ask

Removing a figure the player can see today.

## Done when

- Pictures before and after at 320, 390 and 1280 px are in the report for 1, 2 and 3.
- Browser checks cover the phone rows, their sorts and filters, and the decimals.
- `pnpm check` and the browser suite pass. I443 is in `docs/DECISIONS.md`, and backlog 97 and 138 say what's done.
