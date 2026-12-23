# Q20 · What could the results page tell you?

**Lane** Test · **Branch** `queue/q20-what-worked` · No version number

## Why

The owner, on the results page (2026-12-23): it "needs to be more practical, about what worked, what didn't, and why, so it's actionable." A new layout is being designed. It needs to know which causes the game can honestly name, and which of them are big enough to be worth a line.

## The question

For each night's house and each match's rating, what moved it, by how much, and what could the player do about it next week?

## What to do

1. **List every cause** the engine uses for a house and for a match's rating. For each: where it's worked out, whether it's saved with the result today, and the smallest and largest it gets in real play.
2. **Measure them.** Over 60 seasons with the booker's own cards, take each result apart. For each cause, say how often it moved a house by more than 5% or a rating by more than a quarter star.
3. **Rank them for a player.** Put the causes a player can change next week first: the price, the pair, the finish, the length, the order, a promo, a rest. Then the ones they can only plan around: the season, the town's mood, a cancellation.
4. **Compare with today's page.** For 12 real weeks at 390 px and 1280 px, write down what the page said worked, what it said didn't, and what the numbers say were the two biggest causes. Count how often they agree.
5. **Write the line** the page should have shown for each of those 12 weeks, in one sentence with one thing to do.

Say which causes are guesses. If two causes can't be told apart, say so.

## Files

A script in `packages/cli/src/` with a test, `docs/WHAT-WORKED-REPORT.md`, and pictures in `design/what-worked/`. The game isn't changed.

## You decide

How to take a result apart, and which 12 weeks to show.

## Ask

Nothing.

## Done when

- The report opens with the answer in five lines, then the ranked table.
- The 12 weeks are there with the page's words, the real causes and the better line.
- One command reproduces the numbers, in under 10 minutes.
- `pnpm check` passes on Linux.
