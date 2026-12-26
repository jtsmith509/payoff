# Q125 · Why a small, cheap roster gets rich

**Lane** Test · **Branch** `queue/q125-cheap-roster` · **Version** none · **Decision** none

## Why

Twelve new careers of two years were run three ways: with no limit on the wrestlers' share of the gate, with 45 points, and with the lowest limit the page allows. The lowest limit ended with $332,480 in the bank at the median, against $97,835 with none. The gate was only 5% smaller, with nine wrestlers in place of eleven. It was richer in all twelve. The table is in [backlog 227](../BACKLOG.md).

So paying for a better roster hardly earns anything back, and anybody can find that out. The owner wants pay to be a real choice. Before anything changes, find out why.

## What to find out

1. **Does it hold?** Forty fresh territories (seeds 201–240), four years, the same three ways. Then again with cards picked the way a good player would: the best forecast each night, not the booker's own card. Give the spread as well as the middle.
2. **Where does a card's draw come from?** Take the same nights and swap out one place at a time: the main event, the semi-final, then everybody underneath. How much gate does each lose?
3. **What does a deep roster buy at all?** Look at injuries and tired wrestlers, repeated pairings, towns that have seen the same nine all year, feuds that can run at once, the December Classic, and television. Say which of these the money feels and which it doesn't.
4. **When does it stop working?** Six wrestlers? A year with two injuries? Is there a size where being cheap costs more than it saves?
5. **What would make it a choice?** Try up to three changes in a scratch copy, never on the branch. For each, give the cash after two and four years for a cheap, an ordinary and an expensive roster, and what else it moved: gates, folds, the Classic, a new career's first year. The best change is small, true to how a wrestling territory worked in 1952, and something a player can feel.

## How

A headless study, `packages/cli/src/cheap-roster.ts`, run by `sim cheaproster`. Models: `pay-tricks.ts` for policies on the same seeds, `one-trick.ts` for card choices, `towns-harness.ts` for what towns do. Start every career with a new game's full rules (`PROMOTION` and `NEW_GAME` in `packages/web/src/scenarios.ts`), never with the engine's bare start. Set the limit with `capPoints` and `capFloor`.

Start from `origin/main`. Two rules around it are changing: salary talks (Version 389) and what a loss does to Drawing Power (Version 380). Read `docs/SALARY-TALKS-PROPOSAL.md`, so that you don't propose what's already coming.

## You decide

The card policy that stands for a good player, the counts, and which three changes to try.

## Ask

Nothing. Don't change a rule on the branch. The owner sees the numbers first.

## Done when

- `docs/CHEAP-ROSTER-REPORT.md` opens with the answer in five sentences a player would understand. Then the numbers for each question, two careers told month by month (the cheapest and the dearest roster on the same seed), and your recommendation with what it might break.
- The study and its checks each finish in reasonable time, and a second run gives the same file.
- `pnpm check` passes.
