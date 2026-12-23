# Q29 · Who should get the title shot?

**Lane** Test · **Branch** `queue/q29-title-shot` · No version number

## Why

The owner wants a #1 contender ([backlog 141](../BACKLOG.md)). Today the shot goes to whoever is already facing the champion. In 62% of title matches the challenger had won fewer than half their matches. Before anyone designs it, we need to know what earning the shot would do to the belt, the cards and the money.

## The question

If a wrestler had to earn the shot, how often would the belt change hands, how often would the best match on paper be blocked, and how much could a title match be worth?

## What to do

Use the computer's booking, today's rules, 60 territories and two years. Change only how the title match is chosen, and only in your script's hooks.

1. **Four ways to choose:** today's; the best record over the last eight weeks; the winner of a contender's match between the top two records; the biggest name who has won two in a row.
2. **For each, report:** reigns a year and how long they last, how many wrestlers get a shot, how often the same person gets another, the challenger's record, and how often the choice blocks the match with the best forecast.
3. **What the belt could be worth.** Add a lift to ticket sales for a title match with an earned contender: 3%, 6% and 10%. Report the gate, profit, and how often the booker's best card then has a title match on it. The belt should matter without every big show needing one.
4. **Keeping them apart.** Measure what it costs today to keep the champion and the contender out of each other's matches for four, six and eight weeks before the big show.
5. **The empty spot.** How often would nobody deserve it, and for how long?

End with the rule you'd pick, the lift you'd pick, and the two things you're least sure of.

## Files

A script in `packages/cli/src/` with a test, and `docs/TITLE-SHOT-REPORT.md`. The game isn't changed.

## You decide

How a record is scored when someone loses by disqualification or draws.

## Ask

Nothing.

## Done when

- The report opens with the answer in five lines, then one table for each question.
- One command reproduces it in under 10 minutes.
- `pnpm check` passes on Linux.
