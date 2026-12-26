# Q128 · A farewell worth eight years

**Lane** Build · **Branch** `queue/q128-the-farewell` · **Version** 337 · **Decision** I470 · **Browser checks** 1400–1409

## Why

A tester who played all eight years: *"After eight years of championships, betrayals, financial recoveries and memorable rivalries, the game presented a surprisingly understated career summary. A promotion with this much history deserves a more elaborate farewell."* It's [backlog 192](../BACKLOG.md), and it takes in the last Courier and the eight-year ledger from 98. The owner approved the drawing (D254), with the booker speaking last.

The test for every line: **if it could belong to another career, it hasn't done its job.**

## Read first

- [`design/farewell/`](../../design/farewell/README.md). Open it through a small web server and click through both careers, the eight years and the one that broke in April. That's what was approved: build it as drawn.
- [The voices](../writing/VOICES.md). The paper is the editor's, the last speech is the booker's.
- [Q91's brief](Q91-last-edition.md), for its facts only. The drawing replaces its layout.
- In `packages/web/src/`: `career-close.ts`, `year.ts`, `records.ts`, and `closeEnd`, `sandboxEnd` and `unsavedPanel` in `main.ts`. In `intro-view.ts`, how the opening's marquee and its pictures load.

## What to build

Five steps when a Promotion career closes, on time or broke. Each is one press, with the five named along the top and a way to skip to the last.

1. **The last paper.** The Courier's front page the day the promotion closes. The headline is something only this career could have. Three short pieces beside it, and each opens the record behind it.
2. **The wall.** One framed picture for each year, of the one night that year was about, drawn by the ring pictures the game already has. Pressing a frame shows that night and opens its paper or its record. A promotion that lasted fifteen weeks gets one frame and seven bare nails.
3. **Everybody.** The six who worked the most nights with a line each, a dozen more, then all of them by name. The booker goes last, and one of his lines is about something the player really did, chosen from what the save holds.
4. **The lights.** The letters come down into the crate and the lights go out. With Motion off, or a system that asks for less motion, it opens already dark.
5. **To keep.** The whole career on one page that prints on one sheet. It stays in Load Game with the paper and the wall, and in an exported save. A broke promotion's page also says what did it and what was working.

**What a year was about** needs a rule. An odd fact comes first, then the Classic or the belt. No kind of night twice in a row, and never the same wrestler on more than three frames.

**The paper and the lines about people** need many forms, each resting on a saved fact, each true whenever it can appear. Nothing is written while you play: the forms are fixed, and the career picks among them. Follow the rules in [the voice plan](../writing/VOICE-PLAN.md): start with the odd fact, no lesson at the end, short.

**Careers finished before this version** get what their save still holds, and never a blank or a guess. **Champion** sees everything here: these are results, not estimates.

Start from `origin/release-next`.

## Room

The page is about 1.9 MB of its 3 MiB, so there's room, but this screen is seen once. Keep it under **30 KB** on `packages/web/dist/site/index.html`. Its pictures load beside the page, only when the career closes, and everything still reads if one never arrives.

## Files

New files in `packages/web/src/` and `packages/web/src/screens/`, `career-close.ts`, `year.ts`, `records.ts`, `save.ts`, `main.ts` (`closeEnd`, `sandboxEnd`, Load Game's way back in), `page.html`, `packages/web/art/` for the marquee and the wallpaper, tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

Leave the Feuds tab, Home, the Inbox and the contract letters alone. All four are being rebuilt beside you.

## You decide

How the code is split, which facts count as odd, how many forms each line has, and what a frame shows when its year had no picture.

## Ask

Any new fact the engine would have to save, and anything that has to differ from the drawing. Build the rest, and put a picture of the difference in the report.

## Done when

- **Twenty careers are played to their close by script,** fifteen that last and at least five that break. The report lists all twenty headlines, and no form of headline leads more than three. Every wall is listed in words, and no two careers share more than two frames' sentences.
- Two of them, one of each kind, are read line by line against the Books and the record book. Every figure and name is right.
- It fits at 320 × 568, 390 × 844, 640 × 360, 760, 1,100 and 1,656 × 930, in both themes and at the Largest text. Nothing scrolls sideways, and each step can be reached and left by keyboard.
- The kept page prints on one sheet, for eight years and for fifteen weeks.
- A career finished before this version opens from Load Game and shows what it has. A reload in the middle of the farewell comes back to it.
- Every older check that reads the career's end is found with a search of `smoke.cjs` and updated. New checks 1400–1409 fail on the build you started from.
- `pnpm check` and the browser suite pass, and the report gives the page's size before and after. I470 and backlog 192, 98 and 59 say what's built.
- Pictures of all five steps for both careers, at 1,656 × 930 dark and 390 × 844, in `design/farewell/built/`, beside the approved drawing.
