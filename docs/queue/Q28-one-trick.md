# Q28 · Can one trick beat the game?

**Lane** Test · **Branch** `queue/q28-one-trick` · No version number

## Why

The owner wants "a simulation, not a set of levers" ([backlog 123](../BACKLOG.md)). A lever is something you can pull every week without thinking. The balance work so far measured one rule at a time. Nobody has gone looking for the habit that always works.

## The question

Is there a simple habit that beats the booker's own judgment in most territories? If so, how much does it earn, and why?

## What to do

1. **Write fifteen habits** a player might fall into, each one sentence long. Include: always the cheapest ticket, always the dearest, the same main event until it wears out, the best two draws every night, every main event by disqualification, a draw whenever it's allowed, never end a feud, end every feud early, no promos, the most promos, spend nothing on production, spend the most, never release anyone, sign every free agent, and one of your own.
2. **Play each for a year** in 60 territories with today's Promotion Mode rules. The booker makes every decision the habit doesn't cover. Compare with the booker alone in the same territories.
3. **Measure** profit, cash at the end, Prestige, average rating, the top draw's Star Power and how many offices fold.
4. **Take the best three** and try them for three years on 60 fresh territories. Does the habit hold, or does the game catch up?
5. **Combine the best two.** Look for the pair that's worse for the game than either alone.
6. **Explain each winner** in two sentences, naming the rule in the code that lets it work. Suggest the smallest change that would make it a choice, without building it.

A habit that wins in some territories and loses in others is healthy. Say so.

## Files

A script in `packages/cli/src/` with a test, `docs/ONE-TRICK-REPORT.md`, and one summary file in `design/one-trick/`. The game isn't changed.

## You decide

The exact habits, and how to drive the engine's hooks.

## Ask

Nothing.

## Done when

- The report opens with the answer in five lines, then a table of all fifteen.
- Every figure has a range taken from the spread between territories.
- One command reproduces it in under 15 minutes.
- `pnpm check` passes on Linux.
