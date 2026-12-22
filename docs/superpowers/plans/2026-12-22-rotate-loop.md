# The rotate loop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On new games, a pairing repeated on consecutive weeknight (loop) cards rates lower. The booker splits a running feud's pair for a promo week whenever that card rates higher, so the loop card rotates.

**Architecture:**
- A pure module `rel/repeat.ts` holds the rule: the streak taken from a pair's `meetings` and the rating multiplier.
- The match resolver applies the multiplier. The forecast and the booker's values apply the same function, so the forecast and the result agree.
- The booker's change is one comparison per running feud on loop-only weeks: book the card with the pair meeting, and again with the pair apart, and keep the higher.
- Everything is gated on a new world flag `repeatRules: 'rotate-v1'`, set wherever `starPowerRules: 'walk-v1'` is set. Worlds without it hash and rate exactly as today.

**Tech Stack:** TypeScript monorepo (pnpm). Tests use vitest; `pnpm check` runs typecheck, lint, test and docs. The browser suite is `packages/web/test-browser/smoke.cjs`. Harnesses run with `pnpm exec tsx`.

**Spec:** `docs/superpowers/specs/2026-12-22-rotate-loop-design.md` (main `b0b6c7d0`).

**Branch and worktree:** `build/rotate-loop`, in a new worktree `S0/wt-rotate` cut from `origin/main`. `S0` is `/tmp/claude-0/-home-user-payoff/0c8c0043-164d-57f3-a845-c0af69538437/scratchpad`. Version 277, I410, browser checks 760–763. Ship only after the owner's go-ahead.

## Global Constraints

- New games only. Every behaviour below runs only when `world.repeatRules === 'rotate-v1'`. A world without the flag must give a byte-identical `worldHash` and identical stars, tick for tick.
- Constants are **module constants** in `packages/engine/src/rel/repeat.ts`, not entries in the constants package. A constants entry changes `constantsHash`, and `matchingRules` in `packages/web/src/save.ts` would then refuse old saves.
- `REPEAT_COST = 0.10`, `REPEAT_CAP = 3`, `BLOWOFF_MIN_MEETINGS = 2`.
- **Amendment (owner: "Balance cost and lift"):** `FRESH_LIFT = 0.10`, never past 0.10. Under the rules a loop bout whose pair has streak 0 rates × `1 + FRESH_LIFT`, a planned blowoff included; a planned blowoff with a streak stays exempt from the cost. `repeatMult(0) === 1 + FRESH_LIFT`. Tuning keeps the average loop bout rating within 2% of `after`. A fresh bout's forecast line names the lift ("Fresh match · +N%"); the matchups table tags repeats only.
- The cap is binding: tuning may change `REPEAT_COST` and `REPEAT_CAP`, but `REPEAT_COST × REPEAT_CAP ≤ 0.30` always (owner: "Cap it at 30%").
- The cost applies to loop-card bouts only. A planned blowoff is never charged. Big-show and tentpole bouts are never charged.
- A big-show meeting neither counts toward a streak nor breaks one. A week in which the pair met on the loop counts, even if they also met at that week's big show.
- No fixed cadence rule. The booker splits a feud only through the value comparison in Task 4.
- An off week with its promo must not end, drop or lapse a feud.
- The player sees the cost before booking, in the same words the result uses. Easy shows the figure; Hard shows the note without it.
- Bands that must hold (they beat the targets): breakouts 0.7–1.4 a year; fades 0.5–1.4 a year; the opening leader still first 30–45% of years; Spearman ρ, week 1 to 52, 0.6–0.8; average Star Power, attendance and gate within 5% of Version 273; median closing cash within 10%; no more than 20 folds in 100 seeds.
- Targets (proposal): repeats of last week's loop pairings about 40% of the card (from 70%) and about 50% of main events (from 95%).
- Standing rules:
  - no model IDs anywhere;
  - stage named files only;
  - never `git stash` in a worktree;
  - `zz-*` scratch files are never committed;
  - the commit trailer is the session's.

## Review Focus

1. **An old save** loads, plays and hashes exactly as before: no `loop` field on its meetings, no `loopMeetings` on its programs. Tests in Tasks 1, 2 and 6.
2. **A player who repeats a main event by hand** sees the same cost in the forecast and in the result, with the same streak and the same multiplier. Test in Task 3.
3. **A feud split for a week** keeps `program.unbooked === 0` and isn't dropped by `feudDrops`. Test in Task 4.
4. **A blowoff with a streak of 3** is charged nothing, and a big-card bout between the same pair is charged nothing. Test in Task 2.
5. **Streak edge cases:** a big-show-only week between two loop weeks; a week with both a loop and a big meeting; a gap week. Each counts as the Global Constraints say. Test in Task 1.

---

### Task 1: The repeat rule and the loop meeting record

**Files:**
- Create: `packages/engine/src/rel/repeat.ts`
- Modify:
  - `packages/engine/src/model/world.ts` (World gains `repeatRules?: 'rotate-v1'`, beside `starPowerRules` at about :159);
  - `packages/engine/src/model/types.ts` (`Meeting` gains `readonly loop?: true`);
  - `packages/engine/src/sim/tick.ts` (the meeting append at about :1583);
  - `packages/engine/src/gen/draft.ts` (the `createDraftWorld` opts at :522 and the apply at :552);
  - `packages/engine/src/index.ts` (export).
- Test: `packages/engine/test/repeat.test.ts`

**Interfaces:**
- Produces:
  - `REPEAT_COST`, `REPEAT_CAP`, `BLOWOFF_MIN_MEETINGS` (numbers);
  - `loopStreak(recent: readonly Meeting[] | undefined, week: number): number`;
  - `repeatMult(streak: number): number`;
  - `Meeting.loop?: true`;
  - `World.repeatRules?: 'rotate-v1'`;
  - `createDraftWorld(..., { repeatRules?: World['repeatRules'] })`.

- [ ] **Step 1: Write the failing tests** in `repeat.test.ts`:
  - `repeatMult`: `repeatMult(0) === 1`, `repeatMult(1) ≈ 0.9`, `repeatMult(2) ≈ 0.8`, `repeatMult(3) ≈ 0.7`, `repeatMult(5) ≈ 0.7`.
  - The cap: `REPEAT_COST * REPEAT_CAP <= 0.30 + 1e-9`.
  - `loopStreak` at `week` 10, with `recent` as `{ week, loop, big }` meetings:
    - `[9 loop]` → 1;
    - `[7 loop, 8 loop, 9 loop]` → 3;
    - `[8 loop, 9 big-only]` → 1 (the big-only week is skipped, not a break);
    - `[7 loop, 9 loop]` → 1 (week 8 is a gap);
    - `[9 loop+big]` (one record with `big: true, loop: true`) → 1;
    - `[10 loop]` → 0 (this week doesn't count);
    - `undefined` → 0.
  - The tick writes `loop: true` on a pair's meeting for a week they met on a loop card, only in a `repeatRules` world.
  - The same tick in a world without the flag writes meetings deep-equal to today's, with no `loop` key.

- [ ] **Step 2: Run** `pnpm --filter @payoff/engine exec vitest run test/repeat.test.ts`. Expected: FAIL (module not found).

- [ ] **Step 3: Implement `repeat.ts` and the record.**
  - `repeatMult(s) = 1 − REPEAT_COST × min(s, REPEAT_CAP)`.
  - `loopStreak` walks back from `week − 1`. A week with a `loop` record counts. A week whose only record is big-only is skipped. A week with no record ends the walk.
  - In tick, set `loop: true` on the week's meeting when `world.repeatRules` is set and `worked.matches.some((m) => !m.big)`.
  - `MEETINGS_KEPT` stays 3. Ruling: a big-only record can then hide a third loop week. That lowers a streak by at most one, at a depth the cap already reaches.

- [ ] **Step 4: Run the same command.** Expected: PASS.

- [ ] **Step 5: Commit** `repeat.ts`, the test, `world.ts`, `types.ts`, `tick.ts`, `draft.ts` and `index.ts` with the message "Rotate loop: the repeat rule and the loop meeting record (I410)".

### Task 2: The cost in the match rating

**Files:**
- Modify:
  - `packages/engine/src/sim/hooks.ts` (the `FrozenWeek` relationships entry gains `readonly streak?: number`);
  - `packages/engine/src/sim/tick.ts` (the frozen relationships at about :1036, and the `MatchContext` at :1335);
  - `packages/engine/src/match/resolve.ts` (the product at :120).
- Test: `packages/engine/test/repeat-tick.test.ts`

**Interfaces:**
- Consumes: `loopStreak` and `repeatMult` from Task 1.
- Produces:
  - `MatchContext.repeat?: number`, the multiplier, present only when it's below 1;
  - the `match_result` event's data gains `repeat?: { streak: number; mult: number }` when a cost applied.

- [ ] **Step 1: Write the failing tests.** Use a `fixtureWorld` variant with `repeatRules: 'rotate-v1'`, and the same pair on the loop card two weeks running.
  - In week 2 the bout's `mOut` equals the same week with `repeat` forced to 1, × 0.9.
  - Its `match_result` carries `repeat: { streak: 1, mult: 0.9 }`.
  - The same pair as a planned blowoff with a streak of 3: no `repeat`, and the rating is unchanged.
  - The same pair on a big card: no `repeat`.
  - A world without the flag: `worldHash` after 4 ticks equals the hash on main's code, recorded as a fixture constant in the test from a run before the change.

- [ ] **Step 2: Run** `pnpm --filter @payoff/engine exec vitest run test/repeat-tick.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement.**
  - In `FrozenWeek`, set `streak` from `loopStreak(rel.meetings, cal.week)` only when the flag is set.
  - Set `ctx.repeat = repeatMult(streak)` when `cardKind === 'loop'`, `!match.blowoff` and `streak > 0`.
  - In `resolve.ts`, multiply `M` by `ctx.repeat ?? 1`, and carry it into the outcome for the event.

- [ ] **Step 4: Run** the test above, then `pnpm --filter @payoff/engine exec vitest run`. Expected: PASS, and the whole engine suite green.

- [ ] **Step 5: Commit** the test, `hooks.ts`, `tick.ts` and `resolve.ts` with the message "Rotate loop: a repeat costs the match (I410)".

### Task 3: The cost in the forecast and the booker's view

**Files:**
- Modify:
  - `packages/engine/src/ai/view.ts` (the `BookerView` type gains `repeatRules?: 'rotate-v1'`; set it in `bookerViewOf` at about :252–282);
  - `packages/engine/src/sim/tick.ts` (the second view constructor at about :850–887);
  - `packages/engine/src/ai/forecast.ts` (`BoutForecastInput` gains `blowoff?: boolean`; `expectedM` at about :87 applies the multiplier).
- Test: `packages/engine/test/forecast.test.ts` (extend).

**Interfaces:**
- Consumes: `loopStreak` and `repeatMult` (Task 1); `view.pairs.get(k).recent` (existing `Meeting[]`).
- Produces:
  - `repeatFor(view: BookerView, a: string, b: string, kind: CardKind, blowoff: boolean): { streak: number; mult: number } | null`, exported from `ai/forecast.ts`. Task 4 and Task 6 use it.

- [ ] **Step 1: Write the failing tests.**
  - With the flag, a pair whose `recent` holds last week's loop meeting gets a `boutForecast` stars midpoint that matches the same forecast with no history after applying `repeatMult(1)` to M.
  - `repeatFor(...)` returns `{ streak: 1, mult: 0.9 }`.
  - With `blowoff: true`, or `kind` big, it returns null.
  - Without the flag, it returns null and the forecast is unchanged.
  - **Review Focus 2:** run one fixture week where the player books the repeated pair by hand. The forecast's `repeatFor` equals the resolved event's `repeat`.

- [ ] **Step 2: Run** `pnpm --filter @payoff/engine exec vitest run test/forecast.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `repeatFor`**, and apply its `mult` inside `expectedM` the way style fit is applied at :90–91. Set `repeatRules` in both view constructors. Pass `blowoff` from the forecast callers that know it: `sim/crowd-week.ts:62`, `ai/saturdays-advice.ts:102`, and the page's `forecastBout` in `main.ts` at about :649.
  - Ruling: the card-level crowd projection (`ai/draw-forecast.ts`) has no match-quality term, so it stays unchanged, as the spec says ("unchanged except through the rating").

- [ ] **Step 4: Run** the test above, then the whole engine suite. Expected: PASS.

- [ ] **Step 5: Commit** the test, `view.ts`, `tick.ts`, `forecast.ts`, `crowd-week.ts` and `saturdays-advice.ts` with the message "Rotate loop: the forecast and the booker's view see the cost (I410)".

### Task 4: The booker rotates

**Files:**
- Modify: `packages/engine/src/ai/booker.ts`:
  - the values at :70–90;
  - programs at :94;
  - `fillCard` at :169–193;
  - segments at :263–273;
  - `promoPlan` at :333;
  - reason lines at :297–303.
- Test: `packages/engine/test/rotate-booker.test.ts` (use `viewOf` and `book` as in `feuds-booker.test.ts`).

**Interfaces:**
- Consumes: `repeatFor` (Task 3).
- Produces: a booker reason line of kind `'feud_rest'`, whose text names both wrestlers, for example "Reyes and Cole met last week; the feud gets a promo tonight." Task 6 shows it.

- [ ] **Step 1: Write the failing tests** (flag set, ordinary loop-only week).
  - **(a) Low-heat feud:** a pair that met the last 2 weeks, where splitting gives the higher card total. The pair isn't booked against each other. Each side is on the card against someone else. A segment between them is on the card. The result carries a `'feud_rest'` line.
  - **(b) Hot feud:** heat high enough that meeting gives the higher total even after the cost. The pair meets.
  - **(c) Unbooked counter (Review Focus 3):** after (a)'s week is ticked, `program.unbooked === 0`, and `feudDrops` doesn't list the pair.
  - **(d) Big week:** the booker's cards are deep-equal to the same view without the flag.
  - **(e) No flag:** the cards are deep-equal to main's for the same seed.

- [ ] **Step 2: Run** `pnpm --filter @payoff/engine exec vitest run test/rotate-booker.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement**, on loop-only weeks (`!cal.isBigShowWeek`) and only with the flag set.
  - After the settled adjustment at :89, multiply each pair's `value` by `repeatFor(view, a, b, 'loop', false)?.mult ?? 1`. This comes after the draws, so it never moves them.
  - For each running program that isn't a blowoff, highest streak first, build the card twice with the existing `fillCard` path: once with the pair placed (today), once with the pair removed from `programs` and `used`.
  - Score each card as the sum of `val(a, b) × heatOf(a, b)` over its bouts, the ordering score without the ×1.5.
  - Keep the higher. Ties go to meeting.
  - Treat a split program as building for segments (:263) and as a promo with no `at` in `promoPlan`.
  - New programs starting this week are never split.
  - Ruling: no extra rule picks each side's new opponent. `fillCard` already tries opposite alignments first, and the repeat cost already marks down last week's opponents, as the spec asks.
  - Ruling: on big-show weeks the loop and big cards share one pairs list (`loopBase` from `base`), so the booker doesn't split there. The rating cost still applies to the loop bouts.
  - Ruling: the owner's feud-planner script is applied over the booker's proposal by the page and assist, so a scripted week keeps its scripted meeting. Check with `grep -rn "script" packages/web/src/main.ts packages/engine/src/ai/assist.ts` and add a test if the script reaches the booker directly.

- [ ] **Step 4: Run** the test above, then the whole engine suite. Expected: PASS. Existing booker tests change only where a fixture runs with the flag. A change in a test without the flag is a bug.

- [ ] **Step 5: Commit** the test and `booker.ts` with the message "Rotate loop: the booker gives a feud a promo week when the card rates higher (I410)".

### Task 5: Two loop meetings before a blowoff

**Files:**
- Modify:
  - `packages/engine/src/model/types.ts` (`Relationship.program` gains `readonly loopMeetings?: number`);
  - `packages/engine/src/rel/relationships.ts` (the `heatWeek` program rebuild at about :455);
  - `packages/engine/src/rel/feuds.ts` (`feudFields` at :121);
  - `packages/engine/src/rel/repeat.ts` (the helper);
  - every blowoff-due check: `ai/booker.ts:448` and `:457`, `ai/assist.ts:109` and `:222`, and the blowoff validation in `sim/tick.ts:2228–2232`.
- Test: `packages/engine/test/repeat.test.ts` (extend) and `packages/engine/test/feuds.test.ts` (extend).

**Interfaces:**
- Produces: `blowoffReady(program: Relationship['program'], repeatRules: World['repeatRules'], c: Constants): boolean`, which is `weeks >= c.BLOWOFF_MIN_WEEKS && (!repeatRules || (program.loopMeetings ?? 0) >= BLOWOFF_MIN_MEETINGS)`.

- [ ] **Step 1: Write the failing tests.**
  - With the flag, a program with enough weeks and 1 loop meeting isn't `blowoffReady`. With 2, it is.
  - `runningPrograms` on a big week marks only the ready program `blowoff: true`.
  - The tick's validation rejects a player's blowoff for the unready program with the existing validation error kind. Its message names the missing meeting: "needs one more match on the weeknight card".
  - `loopMeetings` goes up on a week with a loop meeting, stays the same on a promo-only week, and survives the program rebuild in `heatWeek` and in `feudFields`.
  - Without the flag, `loopMeetings` is never written, and the program objects are deep-equal to today's.

- [ ] **Step 2: Run** `pnpm --filter @payoff/engine exec vitest run test/repeat.test.ts test/feuds.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement** the counter in both rebuilds, gated on the flag, and replace each listed `weeks >= c.BLOWOFF_MIN_WEEKS` due check with `blowoffReady(...)`. The freshness labels (`forecast.ts:179`, `style.ts` about :222, `judgment.ts` about :100) stay week-based. Ruling: they describe age, not readiness.

- [ ] **Step 4: Run** the test above, then the whole engine suite. Expected: PASS.

- [ ] **Step 5: Commit** the tests and the files above with the message "Rotate loop: a feud needs two weeknight matches before its blowoff (I410)".

### Task 6: Measure, tune, and settle promo-week heat

**Files:**
- Modify: `packages/cli/src/sameness-harness.ts` and `packages/cli/test/sameness-harness.test.ts`; `docs/SAMENESS-REPORT.md` (a new section, "Step 4: the rotate loop"). If the heat check below fails, also `packages/engine/src/rel/relationships.ts` (`heatWeek`).

**Interfaces:**
- Consumes: `World.repeatRules` (Task 1); `loopStreak` (Task 1).
- Produces: harness mode `rotate`. `sandbox(seed, mode, c)` takes `mode: 'before' | 'after' | 'rotate'`, where `after` is the walk and `rotate` is the walk plus `repeatRules`. `measureSeed` and `engine-audit.ts:646` keep working for `before` and `after`.

- [ ] **Step 1: Write the failing test.** The harness test's seed-3 digest for `before` and `after` stays the same, and a new `rotate` digest is recorded. The report for `rotate` includes these keys:
  - `repeatShare`, with `all` and `bySlot` (`main`, `semi`, `third`, `fourth`, `fifth`, `opener`);
  - `mainRunMedian` and `mainRunMean`;
  - `feudMeetWeeks` and `feudPromoWeeks`;
  - `blowoffHeat`, the mean heat exponent at a blowoff.

  Measure repeats as last week's loop pairings on this week's loop card, the same way the step 4 study did (matches listed opener first, so the last bout is the main event).

- [ ] **Step 2: Run** `pnpm --filter @payoff/cli exec vitest run test/sameness-harness.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement the mode and its measures.** Then run both modes on seeds 1–100 over 5 years, in 4 parallel processes of 25 seeds each, writing output to `S0/rot/`:
  - `pnpm exec tsx packages/cli/src/sameness-harness.ts after 1-100 5`
  - `pnpm exec tsx packages/cli/src/sameness-harness.ts rotate 1-100 5`

- [ ] **Step 4: Check the bands and the targets.** If a band fails, lower `REPEAT_COST` and rerun. If the targets miss with every band holding, raise `REPEAT_COST` or `REPEAT_CAP`, never past `REPEAT_COST × REPEAT_CAP = 0.30`. If they still miss at 0.30, stop tuning and write the miss into the report: "Target missed at the −30% cap (owner's ruling); bands hold."

- [ ] **Step 5: The heat check.** If `rotate`'s `blowoffHeat` is below `after`'s, make an off-week promo's chapter in `heatWeek` use the pair's last loop meeting's stars in place of 0. Gate it on the flag. The pair's last loop meeting is a new `Relationship.lastLoopStars?: number`, written by the tick beside the `loop` flag, with the same gating. Add a unit test in `test/relationships.test.ts`, rerun Steps 3–4, and record the ruling. If heat holds, record "promo weeks unchanged" and skip the change.

- [ ] **Step 6: Confirm on fresh seeds.** Run seeds 101–200 with the final values. Bands must hold there too.

- [ ] **Step 7: Write the report section.** Give the table before and after (repeat share by slot, main run, feud meet and promo weeks, blowoff heat, every band) for both seed sets, the final `REPEAT_COST` and `REPEAT_CAP`, and the rulings.

- [ ] **Step 8: Run** the harness test and the whole engine suite. Expected: PASS. Commit the harness, its test, the report and any `heatWeek` change with the message "Rotate loop: harness, tuning and the step 4 figures (I410)".

### Task 7: New games take the rule, and the page shows it

**Files:**
- Modify:
  - `packages/web/src/scenarios.ts` (the opts type at :120, `NEW_GAME` at :127, and the pass-through at :304);
  - `packages/web/src/main.ts`:
    - the rebuild at :2038 and :2043;
    - `RunRules` and `rulesOf` at :2308–2309;
    - `openingRules` at :2318;
    - `newGame` at :2354–2355;
    - the matchups row `muPair` at about :14351;
    - the editor warnings at about :14697;
    - `boutStory` at :13691;
    - `boutReason` at :17059;
    - the booker's reason display (`styleCall`, about :15170);
  - `packages/web/src/matchup-warnings.ts`;
  - `packages/web/src/save.ts` (`rulesProblem` at :396: accept `'rotate-v1'`, refuse any other value);
  - `packages/cli/src/engine-audit.ts` (:646, accept the new flag);
  - `packages/engine/src/ai/warnings.ts` (a new kind `'repeat'`, advice only, never blocking).
- Create: `packages/web/src/repeat-words.ts`
- Test: `packages/web/test/repeat-words.test.ts`, a save-validation test in the existing save test file, and browser checks 760–763 in `packages/web/test-browser/smoke.cjs`.

**Interfaces:**
- Consumes: `repeatFor` (Task 3); the `match_result` event's `repeat` (Task 2); the `'feud_rest'` reason (Task 4).
- Produces:
  - `repeatNote(streak: number, mult: number, showFigure: boolean): string`;
  - `repeatResultLine(): string`.

- [ ] **Step 1: Write the failing tests for the words.**
  - `repeatNote(1, 0.9, true) === 'Met last week · −10%'`
  - `repeatNote(2, 0.8, true) === 'Met two weeks running · −20%'`
  - `repeatNote(3, 0.7, true) === 'Met three weeks running · −30%'`
  - `repeatNote(3, 0.7, false) === 'Met three weeks running'`
  - `repeatResultLine() === 'The crowd saw them last week too.'`
  - The figure uses a typographic minus. Easy and Normal pass `showFigure = !blind()`. Hard passes false.
  - Save validation: a world with `repeatRules: 'rotate-v1'` is accepted, and `'rotate-v2'` gets `RULES_UNKNOWN`.

- [ ] **Step 2: Run** `pnpm --filter @payoff/web exec vitest run test/repeat-words.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement.**
  - `NEW_GAME` and `openingRules` add `repeatRules: 'rotate-v1'` wherever `starPowerRules: 'walk-v1'` is set. `rulesOf` and the rebuild carry it, as they carry `starPowerRules`.
  - The note appears on the matchups row, as an editor warning of kind `'repeat'`, and on the running-order line, using `repeatFor`.
  - `boutReason` adds `repeatResultLine()` when the event carries `repeat` on a featured bout.
  - The `'feud_rest'` reason shows with the booker's other reasons.

- [ ] **Step 4: Add browser checks.** Write each as a numbered block comment, following `// 740.`:
  - **760.** A new game, two weeks in with a repeated pair: the matchups row and the editor show "Met last week · −10%".
  - **761.** The forecast for that bout is lower than the same bout's forecast in a game without the rule. The result line reads "The crowd saw them last week too."
  - **762.** The booker's proposal on a split week shows a promo for the feud pair and the `'feud_rest'` reason.
  - **763.** A save from before the rule loads, shows no note, and its next week's stars equal those from the build before this branch.

  Build with `pnpm --filter ./packages/web build`. Run the checks with `python3 S0/mkzz.py packages/web/test-browser/smoke.cjs packages/web/test-browser/zz-277.cjs 760,761,762,763,35,49` and `node` on the result, then `rm` the zz file. The list must be comma-separated.

- [ ] **Step 5: Run** the web unit tests and `VITEST_MAX_WORKERS=1 pnpm check`. Expected: PASS. Commit every file above except the zz file, with the message "Rotate loop: new games take the rule; the page shows the cost (I410)".

### Task 8: Version and docs

**Files:**
- Modify: `packages/engine/src/version.ts`, `docs/DECISIONS.md`, `docs/INTEGRATION-PLAN.md`, `docs/BACKLOG.md` (item 123's status) and the spec's status line.

- [ ] **Step 1: Bump `ENGINE_VERSION`** to the next minor after main's at build time, with a trailing note "the rotate loop (I410)". Version 271 (Codex 26) may claim a minor first, so check `git show origin/main:packages/engine/src/version.ts` before bumping.

- [ ] **Step 2: Write the docs.**
  - DECISIONS: `**I410 (2026-12-22). The rotate loop (Version 277).** BACKLOG 123, step 4. …`, giving the final values and the rulings from Tasks 1–6.
  - INTEGRATION-PLAN: the reservation row for 277 / I410 / 760–763.
  - BACKLOG 123: "**Step 4 built**", with the headline figures.

- [ ] **Step 3: Run** `VITEST_MAX_WORKERS=1 pnpm check`. Expected: PASS (the docs check included). Commit the files above with the message "Rotate loop: version and docs (I410)", then push `build/rotate-loop`.

The final whole-branch review, the release gate (merge main into `release-277`, the browser checks, CI 8/8, the merge to main, the live check) and shipping all wait for the owner's go-ahead.
