# Q39 · Undo the last change to a card

**Lane** Build · **Branch** `queue/q39-undo-last-edit` · **Version** 303 · **Decision** I436 · **Browser checks** 1050–1059

## Why

The owner asked for this in November ([backlog 30](../BACKLOG.md), D132): one step back while building a card. A replaced pairing or a fill by the booker throws away choices the player made, and today the only way back is to make them again. Undo exists for a suggested clean finish and for signings, but not here.

## What to build

- **One Undo in the card builder.** It names what it takes back: "Undo: Farrell vs Varga", "Undo: Johnny Pike filled 4 bouts".
- **It covers** a changed pairing, winner, finish, length, stipulation or promo, clearing a slot, and any fill by the booker. A fill is one step, however many bouts it touched.
- **It puts back exactly what was there,** locks and every earlier choice included, and shows the bout it changed.
- **It keeps the last ten changes** to this week's cards, across the road and Saturday tabs. It's forgotten when the week runs, and doesn't need to survive a reload. Say nothing after a reload rather than show a step that can't be taken.
- **It's never in the way:** out of sight until there's something to undo, 44 px to tap, and it never covers the bar at the bottom.
- **Keyboard:** Ctrl+Z or ⌘Z in the builder, except when typing in a field. After Undo, focus goes to the bout that came back.

The second half of backlog 30, one list of everything a week's approval will commit, is not part of this job.

## Files

A new module in `packages/web/src/` for the history, `packages/web/src/main.ts`, `page.html` for the control, tests and `smoke.cjs`. No engine or save changes.

## You decide

Where it sits, the icon, and how a change is described in a few words.

## Ask

Whether anything outside the card builder should be undoable.

## Done when

- A test makes ten mixed changes to a card, undoes all ten, and the card is identical to the start at every step.
- A browser check does it on a 320 px phone and by keyboard, with a held Saturday card and a lock in play.
- Undo after the booker's fill brings back the player's own bouts, in their places and locked.
- The warnings and the crowd forecast are right after each Undo.
- `pnpm check` and the browser suite pass. I436 is in `docs/DECISIONS.md`.
