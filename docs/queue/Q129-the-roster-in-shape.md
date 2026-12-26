# Q129 · The Roster, and the shape of it

**Lane** Build · **Branch** `queue/q129-the-roster-in-shape` · **Version** 396 · **Decision** I530 · **Browser checks** 2050–2059

## Why

The owner, on the Roster tab: *"This screen I would describe as "serviceable" - it works, and it feels fairly standard. But let's look at the best in class management sim games to see if there's any other best practices we can adopt."* The search and what's worth borrowing are in [backlog 202](../BACKLOG.md). The page is drawn, and the owner approved the drawing (D254).

## Read first

- [`design/next-pages/`](../../design/next-pages/README.md), page **6 (the roster)**. Open it through a small web server, sort it, and tick two or three wrestlers. That's what was approved: build it as drawn.
- Backlog 202 in full, the links included. Its warning matters: a game that swapped its tables for tiles was criticized for hiding figures. **The table stays.**
- In `packages/web/src/screens/`: `talent.ts`, `table.ts` (`simTable`), `cap-strip.ts`, `talent-file.ts`.

## What to build

1. **Whose deal is up, and when.** A line for the year with every wrestler's head on the date his deal ends. The three biggest draws are ringed in gold. One sentence under it says what a promoter should notice first, such as a star whose deal ends on the day of a big show. Heads that land on the same week don't cover each other.
2. **Color behind the grades,** strong to weak, with the letter always there and a key that says what the colors mean. The same colors on Free agents.
3. **The shape of it.** On top, in the middle and early on the card, heels on one side and faces on the other, so a hole shows as an empty space.
4. **What's missing.** Up to three sentences, each a fact about this roster: "Four of your five biggest names are heels." Say nothing when nothing's missing.
5. **Side by side.** Tick two or three to compare them, with the better figure marked. This and the two above fill the panel that says *Select a wrestler* today.

**And take away:** "Booked" on every row (mark who *isn't*), the pay trade under each name outside the Contracts view, and the Release button on every row. Release belongs on the wrestler's own panel and stays in the Office.

The strip that shows pay against your limit (Version 391) stays where it is. Contracts, Free agents, Other rosters and the wrestler's own file keep their layouts.

**Levels.** Follow what each level is told today. Champion sees no estimate here that it doesn't already see.

**A roster with women on it** is two shapes, one for each division, because they don't wrestle each other. Turn the mixed roster on the way the older checks do.

Start from `origin/release-next`. Version 395 (Start a feud) and Version 389 (salary talks) both change `talent.ts`. Merge `origin/release-next` again before you set `ready`, and keep your changes to that file small: new parts go in new files.

## Room

Keep it under **15 KB** on `packages/web/dist/site/index.html`. It needs no new pictures.

## Files

`packages/web/src/screens/talent.ts`, `table.ts`, new files beside them, `main.ts`, `page.html`, tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

Leave the Feuds tab, Home, the Inbox and the contract letters alone.

## You decide

Where one tier of the card ends and the next begins (say it in the report), which holes are worth a sentence, and how the year's line works at 320 px.

## Ask

Anything that has to differ from the drawing. Build the rest, and put a picture of the difference in the report.

## Done when

- From the top of the page, without scrolling at 1,656 × 930, a player can say who leaves next, where the roster is thin and who is best at each thing.
- Twenty rosters are read by script: week 1 and week 40 of ten territories. Every sentence under *What's missing* is true of its roster.
- The grades' colors pass 4.5:1 with their letters in both themes, and the key is on the page.
- It fits at 320 × 568, 390 × 844, 640 × 360, 700, 820, 1,100 and 1,656 × 930, in both themes and at the Largest text. Nothing scrolls sideways, no name is cut, and comparing works by keyboard and by touch.
- Every older check that reads the Roster, releases somebody from a row or reads "Booked" is found with a search of `smoke.cjs` and updated. New checks 2050–2059 fail on the build you started from.
- `pnpm check` and the browser suite pass, and the report gives the page's size before and after. I530 and backlog 202 say what's built.
- Pictures at 1,656 × 930 dark, 1,100 light and 390 × 844, with nobody ticked and with three, in `design/roster-in-shape/`, beside the approved drawing.
