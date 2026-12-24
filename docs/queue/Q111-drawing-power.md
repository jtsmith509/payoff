# Q111 · Drawing Power

**Lane** Build · **Branch** `queue/q111-drawing-power` · **Version** 351 · **Decision** I484 · **Browser checks** 1540–1549

**Follows Q106, Q108 and Q110.** They add lines with the old name on the same screens.

## Why

The owner: "I'm also afraid 'Star Power' of a wrestler is too similar to 'star rating' of a match." On 2026-12-24 they chose **Drawing Power** ([D239](../DECISIONS.md)). A match has stars. A wrestler draws a crowd.

## What to build

1. **Every place a player can read "Star Power" says "Drawing Power",** and the short label SP becomes DP. That's about 65 lines in 16 files: the draft, Home, Roster, Matchups, Pick wrestlers, the bout, promos, Feuds, the broadcast desk, results, Books, records, help cards, goals and endings. Read screen reader labels and tooltips too.
2. **Rewrite the lines where it reads badly.** "A draw moves no Drawing Power between the two" is one. A match nobody wins is still a draw, on about 135 lines, so those sentences need different words, not a swap.
3. **Say what it is, once.** The help card's first line should tell a new player that it's how well a wrestler's name sells tickets.
4. **The tier called Star keeps its name.** So does *Make a star* on the broadcast desk.
5. **A guard.** One test fails if "Star Power" or the label "SP" appears in anything the page can show.

The code keeps its own names. Don't rename variables, saved fields, constants or class names.

Start from `origin/release-next`.

## Files

`packages/web/src/`, the engine's player-facing lines in `play/scenario.ts` and `sim/crowd.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`, and any page in `docs/writing/` that tells a writer what to call it.

## You decide

The reworded sentences. How a long heading fits a narrow column: DP is fine where SP is used today.

## Leave alone

Old decisions, reports and briefs. They keep the name they were written with.

## Ask

Any change to a saved field or to the engine's version. If a line with the old name is stored inside a career, leave the stored line, show the new name when it's drawn if that's simple, and say so in the report.

## Done when

- A world played for 35 weeks from the same seed is identical before and after, unless a stored line changed. The report says which.
- Pictures at 390 and 1280 px of the draft, Roster, Matchups, the bout, the Books' records and a help card. No heading wraps that didn't before, and nothing scrolls sideways.
- The report lists every sentence you rewrote, old beside new.
- `pnpm check` and the browser suite pass on GitHub. I484 is in `docs/DECISIONS.md`. The report gives the page's size.
