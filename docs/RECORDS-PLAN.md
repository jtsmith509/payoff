# Records: the promotion's record book (plan, D162)

**Status (2026-12-04): built.** Part 1, the facts underneath (occurrence keys, IDs kept in the archive, Star Power peaks, the run record), is kept in `packages/web/src/records.ts` (I200). Part 2, the Records section in the Books with its three boards, the paper's record line and the browser checks, is built (I221), after Book a Feud and the cards, so its rows open them. Page and save work only: no simulation rule or simulated result changes.

**The idea.** A Records section in the Books, with This Season and All Time, worth visiting after the Classic to see whether the main event knocked an old favourite off the board. Each board shows five entries, and each entry opens the match, show or wrestler behind the number.

**Ready when:** a week played, saved, reloaded and compacted still opens the same entries on the same results. Also covered: repeat loop bouts, ties, a cancelled show, a wrestler who leaves while holding a record, an old save with partial Star Power coverage, and a fresh replay of the same seed.

## The designer's choices (D162)

- **Facts now, boards later.** Right after the salary fixes, the save starts keeping what the boards need. The page comes after Book a Feud and the cards.
- **Under the Books.** Records is a section of the Books tab. A quiet "New promotion record" line on the morning-after paper links to it, once the results under it are reliable.

## What's in the game today

Checked against `a6e7607`:
- **The year's facts** (`YearFacts` in `packages/web/src/year.ts`): recorded as each week commits. One best match and one biggest crowd a year, by name, with the week.
- **The reports:** a week's full report keeps each bout's wrestler IDs (`MatchLine.ids`) beside the names as they were that week. Reports older than the last few weeks are archived and packed, keeping the names, results and attendance but dropping the IDs.
- **Star Power** is kept as each wrestler's current value; no weekly history.

## The boards

| Board | What qualifies | What the row shows |
|---|---|---|
| **Best Matches** | A bout with an official rating, ranked by it, the same measure as the year review. | Stars, billed names, finish, show and date. Opens the result. |
| **Biggest Crowds** | A completed show, ranked by paid attendance. | Attendance, capacity, the building and date. Opens the show's report. |
| **Peak Star Power** | Each wrestler's highest Star Power at a recorded checkpoint while on this roster; one entry per wrestler in each view. | Portrait, ring name at the peak, score and date. Opens the wrestler card. |

- **Ties** share a rank, earliest first. The same pairing at the same rating on Monday and Friday is two performances; best pairings would be a different board.
- **Capacity beside attendance,** so a sold-out 600-seat hall reads as its own success.
- A wrestler keeps a record after leaving or retiring. The Roster is where the owner sees who is on top now.
- The year review uses the same definitions for its best match and biggest crowd, so the two screens agree.

## The facts underneath (first part)

- **Occurrences.** Each bout gets a key naming the run, the show occurrence (week and night) and the bout on that show, since a loop card's bout ID repeats across towns. Each bout keeps its wrestler IDs and each show its town ID, beside the names and capacity as recorded that night, in full and archived reports alike. A renamed wrestler's old result stays as it was billed.
- **Star Power.** The opening roster is sampled at takeover or at the end of the draft, then everyone on the roster at the same post-week checkpoint after each committed week. One peak per wrestler per season is kept, enough for these boards and a later era or division filter.
- **Only committed play counts.** Facts are recorded where the weekly commit already writes the report and the year's facts. Previewing a card, stepping through a decision or reopening a save adds nothing, and recording the same occurrence twice is harmless.
- **The run record:** a small versioned record in the save: run ID, scenario and its version, seed, the starting configuration or draft fingerprint, difficulty, engine and economy versions, the record rules' version, the weeks covered, and whether the run was rebuilt or used custom rules. Renaming a save or moving it to another slot keeps its run ID; a new game on the same seed is a new run.

## Older saves

- Match and crowd boards backfill from every retained report, archived weeks included. A result whose wrestler IDs weren't kept still opens; its names just don't link to a card.
- Peak Star Power on an old save says where tracking starts: "Star Power tracked since Year 3, Week 12". The current roster is a valid first sample; it can't say who peaked earlier.
- Records start at the owner's own first week. The weeks the AI ran before Road to December's takeover stay out unless an inherited history is added on purpose.
- A save rebuilt by an upgrade whose results changed takes its boards from the rebuilt history and is labelled rebuilt; old and rebuilt results never mix.

## Later: comparing runs

A promotion record and a competitive score answer different questions: a ten-year sandbox's biggest crowd isn't comparable with a twelve-week Road run. A future board groups runs by scenario and rules and sets a scoring window (for example Road to December, Normal, through the Classic), with the score and its source exportable in a documented format. A player-editable local save needs independent verification before it counts on a public board. The run record above is what that builds on; nothing public is planned now.

## Build order

1. **Built (I200).** Occurrence keys and IDs in full and archived reports, Star Power sampling and season peaks, the run record, all written at the weekly commit; unit tests for repeats, ties, a cancelled show, compaction and reload, and a same-seed replay as a new run.
2. **Built (I221).** After Book a Feud and the cards: the Records section in the Books (This Season and All Time, three boards, links to results, reports and cards), the year review on the same definitions, and the old-save coverage labels.
3. **Built (I221).** The morning-after "New promotion record" line, and the browser checks listed under Ready when.
