# Q116 · Play the next release before it ships

**Lane** Test · **Branch** `queue/q116-play-the-next-release` · **Version** None

## Why

Three pages that were text are now pictures: booking a match (Version 346), the finished card on Home (347) and the results paper (349). The reasons behind each result are new too (348). They were checked one at a time. Nobody has played a career through all of them together, and that's how a player will meet them.

## What to do

1. Start from `origin/release-next`, not main. Build it with `pnpm build:web` and write down the commit.
2. Play three careers by hand, 12 weeks each: Promotion Mode on Veteran at 390 × 844 touch, Road to December on Jobber at 1280 × 800, and a sandbox on Champion at 320 × 568 touch. Call the main event yourself every week. Book at least three whole cards.
3. Each week, note what you looked at before pressing on, what you skipped, and one thing you did because of something the paper told you. If nothing changed what you did, say so. That's the finding we most need.
4. For *What worked* and *What didn't*, check the first reason each week against what happened. Then follow its button. Does it take you somewhere you can act on it?
5. Say when the pictures start to repeat, and which one you were tired of first.
6. On the phones, count the presses and the screens of scrolling from *Run the week* to the next booking.

## Leave alone

No game code. What's already listed in [backlog 168](../BACKLOG.md) and in [play-331](reports/play-331.md) doesn't need finding again.

## Done when

- `docs/queue/reports/Q116.md` has the problems, worst first, each with the steps to repeat it and a picture, then a page on how it played.
- One line at the top answers: would you ship it today?
- The pictures are in `design/playtests/next/`, under 2 MB in all.
