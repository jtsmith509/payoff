# Q42 · Everything this week will do, on one list

**Lane** Build · **Branch** `queue/q42-before-the-week-runs` · **Version** 308 · **Decision** I441 · **Browser checks** 1110–1119

## Why

This is the second half of [backlog 30](../BACKLOG.md) (D132). [Q39](Q39-undo-last-edit.md) built the first half, Undo on the cards. A week can change prices, sign and release people, start or end a feud and book two cards. Each choice is confirmed on its own screen, and nothing shows them together before the week runs.

## What to build

- **One fold beside Run the week**, closed to start with: "This week: 2 prices, 1 signing, 6 of your bouts". Opened, it lists what the week will do.
- **One line for each thing the player changed**, with what it was and what it will be: "Millbrook $1.25 → $1.50", "Sign Al Archer · 26 weeks · $180 a week". Cover prices, signings, releases, renewals, feuds started or ended, plans, the town the booker is winning over, a station's offer, and the bouts and promos the player booked.
- **Each line opens the screen it came from.** Going there and coming back keeps everything.
- **What staff will decide** goes in one last line: "Johnny Pike books the other 5 bouts. Prices stay in 3 towns."
- **If the player changed nothing,** one sentence says so and there's no fold.
- **It isn't another confirmation.** Run the week works as it does now. Warnings stay where they are.

## Files

A new module in `packages/web/src/` for the list, `packages/web/src/main.ts`, `page.html`, tests and `smoke.cjs`. No engine or save changes.

## You decide

The order of the lines, where the fold sits on a phone, and what Play ahead shows.

## Ask

Whether any line should stop the week from running.

## Done when

- A test makes one of every kind of change, and the list names each one with the right figures. After the week runs, the saved result matches the list line by line.
- Undoing a change removes its line.
- A browser check opens three lines and returns at 320 px, by touch and by keyboard.
- Jobber, Veteran and Champion show nothing the level hides.
- `pnpm check` and the browser suite pass. I441 is in `docs/DECISIONS.md`, and backlog 30 is marked built.
