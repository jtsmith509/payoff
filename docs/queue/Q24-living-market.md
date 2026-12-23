# Q24 · The living market: the engine

**Lane** Build · **Branch** `queue/q24-living-market` · **Version** 295, part 1 of 2 · **Decision** I428 · **Browser checks** none, they come with Q25

## Why

After a few months a career is down to three free agents, all beginners. The owner: "the pool needs to not dwindle. … the pool needs to be dynamic". They approved [the design](../superpowers/specs/2026-12-23-talent-market-design.md) and [the plan](../superpowers/plans/2026-12-23-living-market.md) on 2026-12-23, and chose this lane to build it.

## What to build

**Tasks 1 to 6 of the plan**, in order: names that draw, a face each, the outside cast, the week in the market, the market in a real week, then measuring and tuning. Read the design and the whole plan first. The plan's Global Constraints and its limits hold for this job.

Stop at the end of Task 6. New careers don't take the rules yet, so a player sees no difference. The page is [Q25](Q25-living-market-page.md).

## How to work

- Follow the plan's steps. Each test is written first and seen to fail. Make one commit per task, with the message the plan gives.
- This is several hours of work. Push about every two hours, and keep a list in the report of the tasks that are done, so the next run can carry on.
- If the plan is wrong about the code, make the smallest change that still does what the design says. Write it under *Decisions I made*.
- The plan's hash tests compare with the commit just before the task. Record those values before you change anything.

## Files

The ones each task lists: `packages/engine`, `packages/cli`, `packages/web/src/portraits.ts` with its test, and `docs/MARKET-REPORT.md`. Don't touch `main.ts`, `save.ts` or `scenarios.ts`.

## You decide

How the cast is stored, how the work is split for speed, and any tuning the plan's Task 6 allows.

## Ask

- **A limit you can't meet** after the tuning in Task 6. Set `State: blocked` and give the numbers for the closest settings you found. Never loosen a limit.
- Anything that would change a career, storyline or sandbox that doesn't carry the two flags.
- A change to the draw formula. The owner approved that one.

## Done when

- Tasks 1 to 6 are committed and every step in them is done.
- `docs/MARKET-REPORT.md` opens with a table: each limit, the result on seeds 1–40 (1–20 for eight years), and the result on the fresh seeds.
- The report gives the time for a week, the time for a new career and the size of a save at weeks 52 and 104, beside today's.
- `pnpm check` passes, apart from the nine failures already known on the Mac. Name them.
