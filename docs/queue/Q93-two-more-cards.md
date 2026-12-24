# Q93 · Two more picture cards

**Lane** Build · **Branch** `queue/q93-two-more-cards` · **Version** 339 · **Decision** I472 · **Browser checks** 1420–1429

## Why

[The picture cards plan](../PICTURE-CARDS-PLAN.md) has two later issues left in [backlog 63](../BACKLOG.md): the two rivals together at the Lamplight Classic, and a new portrait when a wrestler changes his billing.

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

1. **The Classic's card of two.** The Saturday report after the Lamplight Classic prints one card with both main eventers, the date, the hall and the result as advertised. If the bout changed after printing, the card shows who was advertised and the paper says who worked.
2. **A new portrait after a change of billing.** A turn or a new ring name prints a new card at the next Saturday report. The old one stays exactly as issued.
3. **Both join the checklist,** the wrestler's printings and an exported save.

Compose both from the portraits already in the game. A card's place is the printed card stock, so it stays painted.

Start from `origin/release-next`.

## Files

`packages/web/src/cards.ts`, `packages/web/src/card-history.ts`, `packages/web/src/portraits.ts`, `packages/web/src/save.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

The layout of two portraits on one card for every pairing: masks, giants, women, and two of the same build.

## Ask

New art files.

## Done when

- A contact sheet of twelve pairings at the size a player sees, reviewed by eye.
- A turn after the Classic never changes the Classic's card. The page has about 150 KB left under its 3 MiB limit. Keep this under 6 KB and report the figure.
- `pnpm check` and the browser suite pass. I472 is in `docs/DECISIONS.md`, and the backlog item says what's built.
