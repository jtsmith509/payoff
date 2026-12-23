# Q50 · A share of the gate you set: the engine

**Lane** Build · **Branch** `queue/q50-gate-share` · Starts from `build/gate-share` · **Version** 296, part 1 of 2 · **Decision** I429 · **Browser checks** none, they come with Q51

**Held.** The release owner opens this job, and makes the branch it starts from, once the living market (Q25) is in.

## Why

The owner: "The primary budget constraint needs to be a percentage of the gate allocated to wrestlers. … From there, that puts a hard cap on the maximum percentage shares you can give out. Then, you have to balance the guarantees against the fixed and variable costs and revenues and profit margins to run a profitable company." They approved [the design](../superpowers/specs/2026-12-23-talent-market-design.md) on 2026-12-23 and chose this lane to build it.

## What to build

**Tasks 1 to 6 of [the plan](../superpowers/plans/2026-12-23-gate-share.md)**, in order: the shares, the table and the asks; a night that pays the whole share; changing it; deals with no points; the draft; then measuring and tuning. Read Release 2 in the design and the whole plan first. The plan's Global Constraints and its limits hold for this job.

Stop at the end of Task 6. New careers don't take the rule yet, so a player sees no difference.

## How to work

- Follow the plan's steps. Each test is written first and seen to fail. Make one commit per task, with the message the plan gives.
- Push about every two hours, and keep a list in the report of the tasks that are done.
- If the plan is wrong about the code, make the smallest change that still does what the design says. Write it under *Decisions I made*.
- Record the hashes of worlds without the rule before you change anything. They must match at the end of every task.

## Files

The ones each task lists, in `packages/engine` and `packages/cli`, and `docs/SHARE-REPORT.md`. Don't touch `main.ts`, `save.ts` or `scenarios.ts`.

## You decide

How the 40% figure is stored on a deal, how the harness splits its work, and any tuning Task 6 allows.

## Ask

- **A limit you can't meet** after the tuning in Task 6. Set `State: blocked` and give the numbers for the closest settings you found. Never loosen a limit.
- Paying out less than the whole share, for any reason. The design calls it the most important rule.
- Anything that would change a career, storyline or sandbox that doesn't carry the flag.

## Done when

- Tasks 1 to 6 are committed and every step in them is done.
- `docs/SHARE-REPORT.md` opens with a table: each limit, the result on seeds 1–40, and the result on 201–240.
- `pnpm check` passes, apart from the nine failures already known on the Mac. Name them.
