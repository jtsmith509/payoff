# Q86 · A payoff the visitor can reach

**Lane** Build · **Branch** `queue/q86-payoff-in-reach` · **Version** 332 · **Decision** I465 · **Browser checks** 1350–1359

## Why

[The Version 327 playtest](reports/play-327.md) found the worst fault of the week. In Road to December the booker recommended a week 51 payoff for a man whose tour ends in week 49, with three dates left. The plan said "on track" until all three were spent. The first warning came in week 45, when nothing could save it. It's [backlog 157](../BACKLOG.md).

## What to build

Look at the current game first. If a part is already there, say so in the report with the version that built it, and leave it alone.

1. **Offer only endings that fit.** In Start a feud, a pair with a visitor may settle on a big show inside his weeks, with enough dates left for the matches the plan needs. If no big show fits, say so where the pair is chosen, with his last week and his dates left, and offer the road payoff if the rules allow one.
2. **The booker's pick follows the same rule.** He never recommends holding on for a date the visitor can't make. If he likes the pair anyway, he says what he'd do with the dates.
3. **Tell the truth while it can still help.** "On track" counts the dates the plan still needs against the dates left. When another booking would break the plan, the warning comes before the player confirms it, on the card and in the feud's own row, and names the week.
4. **A plan already broken says so once,** with what's still possible: an earlier payoff, a different opponent, or ending it.
5. **The same rule covers** a wrestler leaving on a known date and a suspension that runs past the payoff, wherever the game already knows the date.

Write a failing test from the report's route first (Road to December, territory 333, Jobber, weeks 40–45).

Start from `origin/release-next`.

## Files

`packages/web/src/plans.ts`, `packages/web/src/plan-status.ts`, `packages/web/src/book-feud.ts`, `packages/web/src/screens/feuds.ts`, `packages/engine/src/ai/view.ts`, `packages/engine/src/sim/attraction.ts`, their tests, `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md`, `docs/BACKLOG.md`.

## You decide

The words, in the booker's voice where he's speaking. How the warning looks beside the ones already there.

## Ask

Any change to a visitor's dates, or to what the office books when the player delegates.

## Done when

- The report's route offers no ending he can't reach, and no route in ten visitor careers says "on track" with too few dates.
- An older save with such a plan opens and says what's wrong with it.
- `pnpm check` and the browser suite pass. I465 is in `docs/DECISIONS.md`, and the backlog item says what's built.
