# Q17 · Sixty lives, sixty stories and the halls

**Lane** Build · **Branch** `queue/q17-new-writing` · **Version** 291 · **Decision** I424 · **Browser checks** 930–939

## Why

The owner finds the Courier's stories repetitive and the wrestlers' lives too much alike. Q9 stopped the game picking the same lines so often. The halls' pages read flat too. This job gives the game more to pick from: the owner chose this writer in a blind trial, and the first sixty of each are edited and in the repo, with new pages for the five halls and twenty new trades.

## Read first

- [BIOS.txt](../writing/BIOS.txt) and [COURIER.txt](../writing/COURIER.txt), sixty of each. The bios are finished. Twenty more stories will be added to the end of the other.
- [HALLS-AND-TRADES.txt](../writing/HALLS-AND-TRADES.txt) and [its brief](../writing/HALLS-AND-JOBS-BRIEF.md)
- [The bios brief](../writing/FULL-BIOS-BRIEF.md) and [the Courier brief](../writing/FULL-COURIER-BRIEF.md). Each has a numbered list that says **who a bio fits** and **what must be true of the night** for a story. Turn those lists into data. Don't guess from the text.
- I416, and `biography.ts` and `courier.ts` as Q9 left them
- `BUILDINGS` in `places.ts`, for what the halls' pages say now

## What to build

**Lives.** A bio in the list is a whole life, with its own label. Give one to every generated wrestler it fits: ring style, mask or no mask, and new, veteran or neither. Nobody else in the same career gets it. When none is left that fits, use the generated background from Q9. The 17 written wrestlers keep theirs. Fill in the names and pronouns, and read all sixty back for both a woman and a man.

**Stories.** The road story picks from the ones whose facts are true of that night, then the one that has waited longest. When none fits, use Q9's forms. A sold-out story never runs for a hall with empty seats, and "won last week too" never runs unless it's so.

**Trades.** Add the twenty to the first jobs in the generated background. [The character study](../CHARACTER-DISTANCE-REPORT.md) says they would halve the near-twins. Read each back for a man and a woman.

**Halls.** Each hall's page takes the new caption, stop line and room. Backstage is new: put it under a small heading of its own, as a note from the office. A hall's page never says what its crowd likes, because the towns' tastes are coming in Version 285 and will differ from game to game.

**Room to grow.** Twenty more stories are coming, and other writers may follow. Adding them should mean adding to the end of a list and nothing else. A saved paper or a wrestler already on the roster keeps the words they were given.

**Keep the page inside its budget.** It's 2.92 MB of 3 MiB now, and this adds about 65 KB.

## Files

`packages/web/src/biography.ts`, `courier.ts`, `places.ts`, a data file for each list, `main.ts` where they're called, their tests, `smoke.cjs` and the docs below. The engine isn't touched. Results must not change for any seed.

## You decide

The data's shape, and a word here and there where a fill-in reads badly. List any you change.

## Ask

A line in the briefs that can't be told from what the game knows about a night.

## Done when

- A test reads every bio and every story for a man, a woman, a masked wrestler, and names with and without a short form. No bracket is left over.
- A test takes 60 seasons of nights and finds no story whose facts aren't true. It fails when one fact is flipped on purpose.
- All five halls' pages fit at 390 px, with the whole text showing.
- The report gives, for 60 seasons: how often a new life and a new story ran, and how many weeks before a story came back.
- `pnpm check` and the whole browser suite pass.
- I424 is in `docs/DECISIONS.md`.
