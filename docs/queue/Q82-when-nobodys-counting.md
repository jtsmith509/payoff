# Q82 · When nobody's counting

**Lane** Test · **Branch** `queue/q82-when-nobodys-counting` · **Version** none · **Decision** none · **Browser checks** none

## Why

Version 306 offers a broadcast for five reasons, so that picking one is a real choice. [Its report](https://github.com/jtsmith509/payoff/blob/build/broadcast-offers/docs/BROADCAST-REPORT.md) shows two places where it isn't one. In weeks the station doesn't count, selling a show is worth the most 79% of the time. And "make a star" is worth the most in 1% of weeks. The owner decides what to change. This job finds out what each change would do.

## What to measure

Work on `origin/build/broadcast-offers`, or `origin/release-next` once it holds I439. Use `pnpm sim air` and its ten plans.

1. **Where the money comes from.** For selling a show and making a star, split what each earns by week: tickets, prices, heat, Star Power. Follow it for two years.
2. **Is the star undervalued or just worse?** Look at the wrestlers who caught fire on "make a star". Did the office use them? What did they draw a year later against the same person in the same career without that broadcast?
3. **Four changes, each alone,** behind a study switch: a sold show needs a feud with some heat; the same show can be sold only once; people tire of hearing a sales talk two weeks running; a new star's gain lasts longer. For each, the share of weeks every offer is worth the most, both kinds of week, and the year's cash for the booker and the reader.
4. **The best one,** if there is one, on 240 careers in two halves.

## Files

`packages/cli/src/`, its tests, and `docs/BROADCAST-REPORT.md`, in a section of its own at the end. The study switches stay in the study. No rule changes in the game.

## You decide

The sizes to try. How many careers settle the first pass.

## Ask

Anything that needs a change to the engine's defaults.

## Done when

- A table a person can read in a minute: today and four changes down the side, the five offers across the top.
- One recommendation, with what it costs, and one question for the owner.
- Figures from fresh territories support it, or the report says they didn't.
