# Easy's Three Saturdays advice without the move rules — short design

Status: decisions settled with the owner, 2026-12-14 (BACKLOG 72). Design awaiting approval.

## Why

BACKLOG 72: with the move rules parked, Easy's advice in Three Saturdays (a written scenario):
- ties or beats every fixed plan: 67% against `town3`'s 64% on seeds 401–500, and 69% against 69% on 501–600;
- misses the benchmark's bar 1, which asks for 5 points over the best fixed plan.

Most of the advice's losses come from keeping the star plan after the manager agrees, when the prospect hasn't gained;
a Millbrook route would have won. Dropping the star plan at that checkpoint made things worse.

## Decision (the owner, 2026-12-14)

"Keep +5, try a fix, else close."
- Research a better signal at the checkpoint, or a different provisional pick, judged on both seed sets.
- If nothing clears +5, lower bar 1 to "ties or beats every fixed plan on both seed sets" and close the item.

## Goals

1. **The checkpoint signal.** Try signals the advice can see at the checkpoint, on Easy, without the move rules, using
   only what the player can see there. Examples:
   - the prospect's Star Power trend over the last few weeks, not a single gain;
   - the star ending's remaining distance against the weeks left;
   - Millbrook's projected house.

   For each signal, run seeds 401–500 and 501–600 and record the win rate against `town3` and every fixed plan.
2. **Keep or lower.**
   - **Keep:** a change ships only if it clears +5 over `town3` on both seed sets and loses to no fixed plan on either.
   - **Lower:** if no change does, bar 1 becomes "ties or beats every fixed plan on both seed sets". The advice ships
     unchanged, or with a change that keeps that bar and wins more seeds. The benchmark and `docs/SATURDAYS-REPORT.md`
     say so.
3. **Bar 3.** Under the feud rules (0.64.0), bar 3's star plan, which tied `local-loss` before, now trails it by three
   points and two. Find out why, and write the answer in the report.
   - If the cause is a defect, fix it.
   - If it is a rule's honest effect, record it.

## Constraints

- Advice only. The scenario's rules, goals and the game's other levels are unchanged.
- Engine changes are limited to the advice code. Any version bump follows the project's rule for advice-only changes.
- Results must be reproducible: give the exact `sim saturdays` commands in the report.
- Branch: `easy-advice`. Another branch (`promo-ends`) is changing promo rules at the same time. If it merges first,
  rerun the final numbers on the merged main before shipping.

## Non-goals

- Bringing the move rules back.
- Advice on Normal or Hard.

## Left to the builder

- Which signals to try, and in what order.
- The cutoff values, from the runs.
