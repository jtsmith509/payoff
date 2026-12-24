# Q101 · A quicker start after a payoff

**Lane** Test · **Branch** `queue/q101-quicker-start` · **Version** none · **Decision** none

## Why

A player who never settles a feud still beats the booker 32 times in 40, even with a feud's growth capped after six weeks. [Q58](../STOP-THE-TRICK-REPORT.md#part-three--what-does-settling-a-feud-cost) found why: settling costs $5,941 over 26 weeks because the next feud starts cold. [backlog 148](../BACKLOG.md) names the half nobody has tested, which is to help the next feud start.

## What to do

Add Part four to `docs/STOP-THE-TRICK-REPORT.md`.

1. **The rule to test.** After a clean, planned payoff, the winner's next declared feud starts warmer. Try three sizes, with and without the six-week cap from Q58.
2. **Limits that keep it honest.** It works once for each payoff, only for a feud that starts within six weeks, and never for the same pair.
3. **Measure** on 40 territories that no earlier study used, three years each: never settling against the booker, settling on time against the booker, gate, rating, how many feuds a year, and how often the same names headline.
4. **Look for a new trick.** Have a computer player settle as often as the rule allows. If that beats the booker more than 60% of the time, the size is too big.
5. **Recommend** a size, or say today's rules should stay.

## You decide

The three sizes, after a small trial.

## Ask

Nothing. The owner chooses from the report.

## Done when

- The answer comes first, with paired figures and their spread, and one sentence on what a player would feel.
- The rule stays on the branch behind an option, off by default. World hashes match main. `pnpm check:docs` passes.
