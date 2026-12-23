# Q45 · Close the small gaps that are left

**Lane** Build · **Branch** `queue/q45-small-gaps` · **Version** 311 · **Decision** I444 · **Browser checks** 1140–1149

## Why

[The plan](../FINISH-PLAN.md) (D181, [backlog 55](../BACKLOG.md)) set out three releases to close the places where a player wonders what just happened or whether it saved. Release 1 is built. Parts of releases 2 and 3 have been built since by other work, and nobody has checked which.

## What to do

1. **Check first.** Go through every line of releases 2 and 3 on today's page and mark each one built, partly built or missing. Put the table in the report.
2. **Build what's missing.** In particular:
   - The week and the place it saved, shown quietly after each week: "Week 41 saved · at the Office".
   - The roster's Show more, the row you opened, the chosen night in the Books and the opened town histories are all as you left them when you come back.
   - A complete card booked without a mouse, with focus going to the next bout's winner after Lock & next.
   - When a pairing comes up again, its last result sits beside the next decision: "Last week · Logan won dirty on all five nights".
   - A quiet Inbox, and a town with one visit on file, say when to look again.
3. **Staff notes start with their point.** The bookkeeper starts with the figure, the booker with the call. Change only notes that give general advice today.

## Files

`packages/web/src/`, `page.html`, tests and `smoke.cjs`. No engine changes. Remembered places last for the session and don't go in the save.

## You decide

The wording, in the voices already on the page.

## Ask

Nothing in the plan needs an answer. Ask only if a line would now contradict something built since.

## Done when

- Each thing you build has a test or browser check that failed first.
- A browser check books a whole card by keyboard at 1280 px and at 640 × 360.
- `pnpm check` and the browser suite pass. I444 is in `docs/DECISIONS.md`. The plan and backlog 55 say what's built.
