# Q17 · Forty lives and forty stories

**Lane** Build · **Branch** `queue/q17-new-writing` · **Version** 291 · **Decision** I424 · **Browser checks** 930–939

## Why

The owner finds the Courier's stories repetitive and the wrestlers' lives too much alike. Q9 stopped the game picking the same lines so often. This job gives it more to pick from: the owner chose this writer in a blind trial, and the first forty of each are edited and in the repo.

## Read first

- [BIOS.txt](../writing/BIOS.txt) and [COURIER.txt](../writing/COURIER.txt), forty of each. More will be added to the end of both files.
- [The bios brief](../writing/FULL-BIOS-BRIEF.md) and [the Courier brief](../writing/FULL-COURIER-BRIEF.md). Each has a numbered list that says **who a bio fits** and **what must be true of the night** for a story. Turn those lists into data. Don't guess from the text.
- I416 on Q9's branch, and `biography.ts` and `courier.ts` as Q9 left them

## What to build

**Lives.** A bio in the list is a whole life, with its own label. Give one to every generated wrestler it fits: ring style, mask or no mask, and new, veteran or neither. Nobody else in the same career gets it. When none is left that fits, use the generated background from Q9. The 17 written wrestlers keep theirs. Fill in the names and pronouns, and read all forty back for both a woman and a man.

**Stories.** The road story picks from the ones whose facts are true of that night, then the one that has waited longest. When none fits, use Q9's forms. A sold-out story never runs for a hall with empty seats, and "won last week too" never runs unless it's so.

**Room to grow.** Twenty more bios and forty more stories are coming. Adding them should mean adding to the end of a list and nothing else. A saved paper or a wrestler already on the roster keeps the words they were given.

**Keep the page inside its budget.** It's 2.92 MB of 3 MiB now, and this adds about 40 KB.

## Files

`packages/web/src/biography.ts`, `courier.ts`, a data file for each list, `main.ts` where they're called, their tests, `smoke.cjs` and the docs below. The engine isn't touched. Results must not change for any seed.

## You decide

The data's shape, and a word here and there where a fill-in reads badly. List any you change.

## Ask

A line in the briefs that can't be told from what the game knows about a night.

## Done when

- A test reads every bio and every story for a man, a woman, a masked wrestler, and names with and without a short form. No bracket is left over.
- A test takes 60 seasons of nights and finds no story whose facts aren't true. It fails when one fact is flipped on purpose.
- The report gives, for 60 seasons: how often a new life and a new story ran, and how many weeks before a story came back.
- `pnpm check` and the whole browser suite pass.
- I424 is in `docs/DECISIONS.md`.
