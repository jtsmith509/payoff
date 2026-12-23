# Q4 · Check ten old backlog items

**Lane** Test · **Branch** `queue/q4-backlog-status` · No version number

## Why

Ten backlog items say "status not checked". Some may be finished, and some may be the next thing worth building. Nobody can queue them until someone looks. It's also a short job, which makes it a good first one for this lane.

## The items

In `docs/BACKLOG.md`: **12, 28, 29, 30, 31, 33, 35, 36, 38 and 65**.

## What to do

For each item:

1. Read the item and every decision it cites.
2. Look for it in the code, then try it in a fresh build (`pnpm build:web`) at 390 and 1280 px.
3. Rewrite its **Status** line in the file's usual words: raised, designed, partly built or done, with the decision and version that built each part.
4. Rewrite its **Open** line so that it lists only what's still missing. If another item now covers it, say which.

Where a number is involved (item 28's launch-year crowds), measure it with the existing harness instead of repeating the old figure. Give the command.

## Files

The **Status** and **Open** lines of those ten items in `docs/BACKLOG.md`, and the report. Don't move, renumber or delete an item.

## You decide

Each status, from the evidence.

## Ask

Nothing. If the evidence is unclear, write "unclear" and say what would settle it.

## Done when

- All ten say something true and dated, with evidence for each in the report: a file and line, a check number or a screenshot.
- The report ends with a ranking of what's left in these ten by what a player would notice. For the top three, say whether they need a design from the owner first.
- `pnpm check:docs` passes.
