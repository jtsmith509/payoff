# Q113 · A stub from Millbrook

**Lane** Build · **Branch** `queue/q113-a-stub-from-millbrook` · **Version** 353 · **Decision** I486 · **Browser checks** 1560–1569

## Why

The towns should be worth coming back to ([backlog 111](../BACKLOG.md)). [Q75](../../design/town-keepsakes/README.md) drew seven keepsakes, and on 2026-12-24 the owner chose the ticket stub as the first, from a show the player actually ran, starting with Millbrook ([D239](../DECISIONS.md)).

## What to build

1. **On Millbrook's sheet,** a section called *Kept* with the ticket stub from the player's first show there. It uses [the blank master](../../design/town-keepsakes/masters/millbrook-ticket.webp), and the date, the price and the seat are set in type over it ([filled example](../../design/town-keepsakes/proofs/millbrook-ticket-filled.webp)).
2. **A second stub** beside it once a later Millbrook house has drawn more people: the best house so far. It changes when that record is broken. Two stubs at most.
3. **A line under each,** from the record: who won the main event and how many paid. Press it to open that week, where the week is still kept.
4. **Every figure is true.** Date, price, result and house come from that night. The seat is the one invention. Pick it from the career's seed and keep it the same on every stub, for the same person in the same seat.
5. **Before the first show there** the section isn't shown.
6. **In every career,** old ones included. If a career no longer has its first Millbrook show, use the oldest one it still has and call it that, not the first.

The practical details stay on the first phone screen, so *Kept* goes below them.

Start from `origin/release-next`.

## Files

`packages/web/src/main.ts` (`venueCard`), a new `packages/web/src/keepsakes.ts` with its test, `packages/web/src/page.html`, `packages/web/art/` for the playing copy, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`. If the first show would be lost when old weeks are thinned out, keep only what the stub prints, in `packages/web/src/save.ts` with its damaged-save check.

## You decide

The type, the angle the stubs sit at, and the words under them. How the offline single file shows a stub without its picture: a plain printed ticket is fine.

## Ask

A stub for another town, or any other place in the game for these. They come after the owner has lived with this one.

## Done when

- One separate picture, about 75 KB, loaded when the sheet opens. The page grows by less than 6 KB.
- Pictures at 390 and 1280 px: before the first show, after it, with two stubs, with a long price such as $10.50, and in the offline file.
- A test plays two years and compares both stubs with the week's own report every time they change.
- A screen reader hears each stub as one sentence.
- `pnpm check` and the browser suite pass on GitHub. I486 is in `docs/DECISIONS.md`.
