# Q68 · What the Version 318 playtest found

**Lane** Build · **Branch** `queue/q68-play-318-fixes` · **Version** 325 · **Decision** I458 · **Browser checks** 1280–1289

## Why

[The Version 318 playtest](reports/play-318.md) found four things that say something wrong or hard to read. Each one has its route and its picture there.

## What to build

1. **Play ahead's cash stop.** It says "cash is down to $27,749" after weeks that made money. Keep the stop. Say what it means: "Cash $27,749 covers less than eight weeks of recent costs." There are two places in `main.ts`; search for "cash is down to". Say "down" only where the week lost money.
2. **One net for one week.** The final paper and the Books show −$596 and −$595 for the same week, because one is rounded and the other adds up rounded parts. Show the same number everywhere: the change in cash, as the Books' row has it. When the parts shown add up to a dollar more or less, put "Rounded to the dollar" once under them. Look for every place that adds up parts, not only these two.
3. **"Gate so far" at 320 px.** The last digit of $460,177 falls to its own line. A sum of money never breaks. Give the two totals a row each when they don't fit.
4. **The countdown after the last show.** "Before the Lamplight Classic · 0 cards" stays up beside "Classic finished". When the story is over, put the result there ("Won", "Lost") and keep Goals.

**Start from `origin/release-next`.** Q65 may be moving code in the same file: check its branch first and do these in small commits.

## Files

`packages/web/src/main.ts`, `packages/web/src/screens/books.ts`, `packages/web/src/ui/Frame.tsx`, `packages/web/src/page.html`, `packages/web/test-browser/smoke.cjs`.

## You decide

The exact words, in the voice of the lines around them. Whether the countdown's place changes size.

## Ask

Anything that would change a number a save holds. All four are about what the page says.

## Done when

- A check for each, on the playtest's own routes: the stop after two weeks that made money, the week 38 paper beside the Books, the Books at 320 px, and a finished Road to December, won and lost.
- `pnpm check` and the whole browser suite pass. I458 is in `docs/DECISIONS.md`.
