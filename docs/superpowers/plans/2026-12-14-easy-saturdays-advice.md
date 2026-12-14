# Easy's Three Saturdays advice without the move rules — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Try a better checkpoint signal for Easy's Three Saturdays advice; keep bar 1 (+5 over the best fixed plan)
if a signal clears it on seeds 401–500 and 501–600, else lower bar 1 to "ties or beats every fixed plan on both seed
sets" and close BACKLOG 72. Explain bar 3's star-plan gap.

**Spec:** `docs/superpowers/specs/2026-12-14-easy-saturdays-advice-design.md` (the owner: "Keep +5, try a fix, else
close").

**Architecture:** the advice stays a pure function of the page's figures (`packages/engine/src/ai/saturdays-advice.ts`).
`sim saturdays` (`packages/cli/src/saturdays-harness.ts`) follows it and states the pass bar. Research runs use a
throwaway copy of the harness outside the commits; their raw outputs stay in the lane's scratch folder.

## Where things stand (engine 0.65.0, a new game's rules: `--promos on`)

| Seeds | `advice` | Best fixed | Bar 1 | Bar 2 | Bar 3 star |
|---|---:|---|---|---|---|
| 401–500 | 63% | `town2` 66% | missed | 9 of 34 | 36 (`local-loss` 39) |
| 501–600 | 70% | `town2` 75% | missed | 6 of 25 | 41 (`local-loss` 43) |

The advice now loses to `town2` on both sets, so even the lowered bar needs a change.

## What the research found (seeds 1–40 to tune, both judgment sets reported)

- **Branches.** From the star plan, switching to Millbrook at the checkpoint after his first date (week 26), at his
  last date (week 27, the Saturday after moved there; his second date is there already by the hedge), or never. An
  oracle choosing the best branch per seed wins 29/40, 78/100, 83/100.
- **Signals at his last date, when the manager will put the prospect over:**
  - the prospect's Star Power gain on the takeover (the star ending's measure, shown on the page);
  - its trend over the last one or two weeks;
  - the first match's stars;
  - Millbrook's projected house.
  The gain is the best. Its tuned cutoff (−16 on 1–40) wins 28/40, 67/100, 75/100. The best cutoff on the judgment
  sets themselves wins 70/100 and 77/100 (+4 and +2 over `town2`). No signal clears +5 on both sets.
  - The trend signals are worse.
  - Millbrook's projected house is the hall (2,500) on every seed, because the forecast caps at the hall.
- **Bar 3.** The star plan's hedge plays his second date in Millbrook (a 2,500 hall against Harbor City's 4,000). The
  prospect's DQ win there earns less Star Power (`starPowerGain` reads the attendance): a median 0.4 less on about 9
  seeds in 10, under the finishes rules too. It also changes the booker's later loop cards, so on seeds that end within
  a point or two of +10 the ending flips.
  - Under the finishes rules, 501–600 had two flips each way (a tie by chance); 401–500 had none.
  - Under the feud rules all five flips went against the hedge.
  - This is the hedge's honest cost, not a defect.

## Global constraints

- Advice only: the scenario's rules, goals and the other levels are unchanged. Engine 0.66.0 for the advice change (the
  0.59.0 precedent: an advice-only change is a minor bump); regenerate the calibration report.
- Decisions: I330, and D219 for the lowered bar.
- Commits end with the two attribution lines; stage named files only; never commit `zz-*` research files.

## Task 1: The last-date signal in the advice (engine)

**Files:** `packages/engine/src/ai/saturdays-advice.ts`, `packages/engine/test/saturdays-advice.test.ts`,
`packages/engine/src/version.ts`.

- [ ] Failing tests:
  - at his last date, with the manager agreeing and the prospect −20 on the takeover, the advice switches the star
    plan to Millbrook (`reason: 'gain'`), and the Millbrook plan moves the Saturday after;
  - at −10 it keeps the star plan;
  - it keeps it when Millbrook can't be made;
  - a star plan the owner chose stays his plan; the Office recommends Millbrook.
- [ ] Implement `SATURDAYS_ADVICE.lastGain = -16` and the switch, after the closed-star switch. The rule applies only
  in his last date's week; afterwards the plan followed carries it.
- [ ] Engine 0.66.0 with its history line; run the engine tests.
- [ ] Commit.

## Task 2: The Office says why (page)

**Files:** `packages/web/src/main.ts` (`satWhyText`).

- [ ] Add the `gain` reason's words: the manager will put the prospect over, but he is N Star Power down on the
  takeover, too far from the +10 the ending needs; one of his dates was in Millbrook, so the Saturday after goes there.
- [ ] Type-check (`pnpm -s check`) and commit.

## Task 3: Judge on both sets; keep or lower bar 1

**Files:** `packages/cli/src/saturdays-harness.ts`, `packages/cli/test/saturdays-harness.test.ts`.

- [ ] Run the judgment, the one re-runnable command:
  `pnpm sim saturdays --seeds 401-500 --promos on --out out/saturdays-401 && pnpm sim saturdays --seeds 501-600 --promos on --out out/saturdays-501`
  Raw outputs go to the lane's scratch folder.
- [ ] If +5 is not met on both sets (expected from the research), lower bar 1. Write a failing harness test first:
  the bar 1 line reads met when `advice` ties the best fixed policy and missed when it trails. Then change
  `adviceSection`'s bar 1 to "ties or beats every fixed policy (D219)".
- [ ] Commit.

## Task 4: The docs

**Files:** `docs/SATURDAYS-REPORT.md`, `docs/DECISIONS.md` (I330, D219), `docs/BACKLOG.md` (72 closed),
`docs/CALIBRATION-REPORT.md` and `constants.md` if `pnpm check` asks.

- [ ] SATURDAYS-REPORT: a section for engine 0.66.0 covering the signals tried with each set's wins, the chosen cutoff,
  the judgment table, bar 1 lowered, and bar 3's cause. Regenerate the report's generated half from the 401–500 run.
- [ ] DECISIONS: D219 (bar 1 lowered, the owner's words) and I330 (what shipped, the numbers, the commands).
- [ ] BACKLOG 72: closed.
- [ ] `pnpm -s check`, all three packages' unit tests; commit; push.
