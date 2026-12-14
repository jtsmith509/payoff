# Promos at the Ends of the Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A promo placed before the night's first bout lifts that bout's rating a little (the opener warms the house); a
promo placed after the main event lifts that town's next show's crowd a little (the closer sells the next show). The
booker uses both when they pay, the editor and the results say so, and only new games take the rules.

**Architecture:**
- A new rules flag `World.promoEnds?: PromoEndsRules` (version 1), read only where the promo rules are on. Absent keeps
  every older world's hashes, a 0.65.0 world with the promo rules included.
- `rel/promos.ts` holds the two sizes, `withPromoEnds`, `promoSpot` (which end a promo is at) and `openerStars` (what a
  rating lift adds at a star level). The tick passes the opener's lift to the first bout's resolution, and carries the
  closer's lift on the town (`Town.closerLift`) until its next show, where the attendance model spends it.
- The booker weighs the opening spot against the after-bout place by his match value; a main-event feud's promo is
  already in the closing spot.
- `sim promos` gains an `ends` arm and sizes the two lifts; the page words them in the editor and the results.

**Tech Stack:** TypeScript, Vitest, the `sim` CLI harnesses (`packages/cli`), Playwright browser checks
(`packages/web/test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-14-promo-ends-design.md` (approved 2026-12-14).

## Global Constraints

- **The rules flag:** `World.promoEnds?: PromoEndsRules`, `interface PromoEndsRules { readonly version: 1; readonly opener?: number; readonly closer?: number }`.
  `opener`/`closer` are the harness's sweep only (as `FeudRules.growHeat`); absent uses the constants.
  - The flag does nothing without `World.promos`.
  - A world without it hashes exactly as before: seed 7, the promo and feud rules, 12 weeks →
    `28827eb00fb8a4435e6c9d186c9d969062af31823634a7287badc9036d62ac32` (recorded on 0.65.0 before any change).
  - New games take it: page `NEW_GAME` gains `promoEnds: true`; every `start*` and `createDraftWorld` takes `opts.promoEnds`.
- **Names** (in `packages/engine/src/rel/promos.ts`, module constants, not `constants.json`, so the constants hash holds):

  | Name | What | Start (Task 4 sets the final value) |
  |---|---|---|
  | `PROMO_OPENER_LIFT` | × the first bout's rating (M) tonight | 1.04 |
  | `PROMO_CLOSER_LIFT` | + share of the town's next show's demand | 0.03 |

- **The opening spot:** a promo whose place is `before` tonight's first bout (the opener, `card[0]` in running order)
  and counts tonight (its speaker or his target is in that bout). One lift per bout, however many promos open.
  A promo with no place (the old default) is not in the spot.
- **The closing spot:** a promo whose place is `after` tonight's main event (`card[n-1]`) and counts tonight. Its town's
  `closerLift` is set to the lift (a newer closer replaces it); the town's next show spends it (multiplies its demand by
  `1 + lift`) and clears it. The new market (D197) neither carries nor spends one.
- **Engine version 0.66.0.** `COMPATIBLE_ENGINES` gains `'0.65.0'` with the sentence: "0.65.0's saves load as they are:
  0.66.0 adds the promo ends (D218), which only a new game takes; a saved run's opening and closing promos keep only a
  promo's own effects."
- **Balance:** rerun the season calibration (stock world, no promo rules: restamped) and each storyline's harness with
  the rules off and on; a goal whose win rate moves more than 2 points takes a `withPromoEnds` bar back to the old rate.
- **Docs:** decision **D218**, implementation entry **I329**, `docs/PROMOS-REPORT.md` (a new section), BACKLOG 81's
  status line. Browser check **205**.
- **Every commit ends with:**
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01NHnCSYJ5BGtXnXmPib5Zv2
  ```

## Review Focus

1. **A 0.65.0 world** (promo rules, no ends): same hash, same booker cards, no new event fields. Task 2's hash test.
2. **The first bout pulled on the night** (a substitution drops the opener): the lift goes to tonight's first bout only
   when the promo is still placed by it; nothing throws. Task 2.
3. **The town's next show** is a week later on the loop, or the same week's Saturday is impossible (one show a town a
   week), and a cancelled show doesn't spend the lift. Task 2.
4. **The booker** books at most one promo per building feud, on the loop card; the opening spot only when it reads
   worth more than after the bout. Task 3.

---

### Task 1: The rule, pure (`rel/promos.ts`)

**Files:**
- Modify: `packages/engine/src/rel/promos.ts`; `packages/engine/src/model/world.ts` (`promoEnds`, `PromoEndsRules`);
  `packages/engine/src/model/types.ts` (`Town.closerLift?: number`); `packages/engine/src/index.ts` (exports).
- Test: `packages/engine/test/promos.test.ts`

**Interfaces:**
- `PROMO_OPENER_LIFT`, `PROMO_CLOSER_LIFT`;
- `withPromoEnds(world: World): World` (adds `promoEnds: { version: 1 }`);
- `promoLifts(world: Pick<World, 'promos' | 'promoEnds'>): { opener: number; closer: number } | null` (null without both rules);
- `promoSpot(s: Pick<SegmentBooking, 'at'>, matches: readonly { id: string }[]): 'opens' | 'closes' | null` (matches in running order, opener first);
- `openerStars(stars: number, lift: number, c: Constants): number` — the stars the lift adds to a bout forecast at `stars`.

- [ ] **Step 1: Failing tests:** `promoSpot` on before-first, after-last, before-last, after-first, no place, one-bout card (before → opens, after → closes);
  `promoLifts` null without either rule, the constants with both, the sweep values when set; `openerStars` > 0, larger
  near the middle of the scale than near 0 or 5, 0 at lift 1.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/engine/test/promos.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** it. Expected: PASS.
- [ ] **Step 5: Commit** "Engine: the promo ends, pure (D218)".

### Task 2: The ends in the week (`sim/tick.ts`)

**Files:**
- Modify: `packages/engine/src/sim/hooks.ts` (`MatchContext.openerLift?`, `AttendanceContext.crowdLift?`);
  `packages/engine/src/match/resolve.ts` (`M × (ctx.openerLift ?? 1)`); `packages/engine/src/econ/attendance-model.ts`
  (demand × `1 + (ctx.crowdLift ?? 0)`); `packages/engine/src/sim/tick.ts` (the night loop, `runPromo`, the towns' week
  update); `packages/engine/src/rel/promos.ts` (`PromoEffect.opened?`, `PromoEffect.closed?`).
- Test: `packages/engine/test/promo-ends.test.ts` (new)

**Interfaces:**
- `PromoEffect.opened?: number` — the stars the lift added to the first bout, a mean over the nights it applied
  (`starsRaw − starsFrom(mOut / lift)`, capped as the bout was).
- `PromoEffect.closed?: { readonly lift: number; readonly towns: readonly string[] }` — the towns whose next crowd it lifts.
- The `show` event's payload gains `closerLift` (the share spent tonight) when a carried lift was spent.

- [ ] **Step 1: Failing tests:**
  - `a world with the promo rules and no ends hashes as before` (the literal above);
  - `the opener`: a match push before the first bout → that bout's `openerLift` is `PROMO_OPENER_LIFT` every loop
    night, no other bout has one, and its effect's `opened` > 0; the same promo after the first bout → none;
  - `the closer`: a push after the main event → each loop town's `closerLift` is `PROMO_CLOSER_LIFT` after the week,
    the effect's `closed.towns` lists them; the next week each of those shows gets `crowdLift` and the towns are clear;
    a week with no closer leaves nothing to spend;
  - `a world without the ends`: the same cards put no lift anywhere and no `opened`/`closed` fields;
  - `the first bout pulled tonight`: a substitution drops the speaker from the opener → no lift, no throw.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/engine/test/promo-ends.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** it, then `pnpm -s vitest run packages/engine`. Expected: PASS.
- [ ] **Step 5: Commit** "Engine: the opener warms the first bout, the closer the town's next crowd (D218)".

### Task 3: The booker uses them

**Files:**
- Modify: `packages/engine/src/ai/booker.ts` (`promoPlan`), `packages/engine/src/ai/view.ts` and the tick's own booker
  view (`promoEnds: true`).
- Test: `packages/engine/test/promos-booker.test.ts`

**The rule:** a building feud's promo whose pair works the opener is placed before it when its opening worth beats its
after-bout worth, both read by his match value `V = matchValue(x, y, estHeat)`:
- opening: `V × (PROMO_BEFORE_LIFT × opener − 1)` (tonight's lift on the bout);
- after: `V × (heatMult(hLoss) / heatMult(h) − 1)` when the speaker is booked to lose and his tone is heat (the after-loss
  term's extra heat, `heatForecast` with and without it), else 0.
A main-event feud's promo is already after the main event: the closing spot. The self push is unchanged.

- [ ] **Step 1: Failing tests:** with the ends, an opener feud's promo is placed before the opener when the speaker
  wins, and after it when he loses with heat and the term reads bigger; without the ends, every placement as before
  (the recorded cards); still one promo per building feud, none on big cards.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/engine/test/promos-booker.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** it and the engine suite. Expected: PASS.
- [ ] **Step 5: Commit** "Engine: the booker opens and closes the show when it pays (D218)".

### Task 4: `sim promos` sizes the lifts

**Files:**
- Modify: `packages/cli/src/promos-harness.ts` (policy `ends`; measures; `--opener`, `--closer` sweeps through
  `PromoEndsRules`), `packages/cli/src/sim.ts`, `packages/engine/src/rel/promos.ts` (final sizes), `docs/PROMOS-REPORT.md`.
- Test: `packages/cli/test/promos-harness.test.ts`

**Measures** (the `ends` arm against `booker`, paired by seed):
- the opening and closing spots used a year;
- the opener's lift in stars (`opened`), and one step of a feud's heat on the same bout: the mean ratio
  `(h₁/h₀)^HEAT_MULT_EXP` of a loop feud's heat over its week, as a multiplier on the same rating, and in stars at the
  opener's level;
- the closer's crowd: shows that spent a lift, and the extra house (`attendance − attendance / (1 + lift)` where uncapped);
- season money.

**Targets:** each lift is something a player notices (the opener ≥ 0.05★ a night on average; the closer ≥ 2% on the
next crowd) and the opener's multiplier is under one step of a feud's heat on the same bout.

- [ ] **Step 1: Failing test:** `promosRun(seed, 'ends', c, 8)` has `ends.opened`, `ends.closed`, `ends.openerStars`, `ends.heatStep`, deterministic per seed.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/cli/test/promos-harness.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement**, then sweep (`pnpm sim promos --seeds 1-40 --policy booker,ends --opener X --closer Y`), set the sizes, run seeds 1–100, write the report section.
- [ ] **Step 4: Run** the test. Expected: PASS.
- [ ] **Step 5: Commit** "sim promos: the ends sized (D218)".

### Task 5: New games take the rules; 0.66.0; goals checked

**Files:**
- Modify: `packages/engine/src/play/scenario.ts` (each `start*`, `barsOf` with `withPromoEnds`), `packages/engine/src/gen/draft.ts`,
  `packages/engine/src/version.ts`, `packages/cli/src/rules.ts` (`--promo-ends on|off`), `packages/cli/src/sim.ts`,
  `packages/web/src/scenarios.ts`, `packages/web/src/main.ts` (`RunRules`, `rulesOf`, `newGame`, rebuild),
  `packages/web/src/save.ts` (`COMPATIBLE_ENGINES`, `rulesProblem`), `docs/CALIBRATION-REPORT.md`, `docs/INTERACTIONS.md`.
- Test: `packages/engine/test/scenario-bars.test.ts`, `packages/web/test/save.test.ts`

- [ ] **Step 1: Failing tests:** each `start*` with `promoEnds: true` sets the flag; `barsOf` takes a `withPromoEnds` layer; a 0.65.0 save loads with no ends; `rulesProblem` refuses an unknown `promoEnds`.
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.** Run each storyline's harness `--promo-ends off` and `on` on its last retune's seeds and
  anchor (docs/PROMOS-REPORT.md's storyline table); a goal that moves more than 2 points gets a `withPromoEnds` bar
  that brings it back. Rerun the calibration (`pnpm sim harness --seeds 1-100 --workers 3`) and `pnpm gen:docs`.
- [ ] **Step 4: Run** `pnpm -s check`. Expected: PASS.
- [ ] **Step 5: Commit** "New games take the promo ends; goals checked; 0.66.0".

### Task 6: The page

**Files:**
- Modify: `packages/web/src/promos.ts` (`spotLine`), `packages/web/src/main.ts` (the editor's line under its steps,
  the results' night line), `packages/web/src/report.ts` (`NightLine.closerLift`; the promo's result line),
  `packages/web/src/save.ts` (validation of the new fields), `packages/web/test-browser/smoke.cjs` (check 205).
- Test: `packages/web/test/promos.test.ts`, `packages/web/test/report.test.ts`, `packages/web/test/save.test.ts`

**Words:**
- Editor (Normal): "Opens the show: first bout +0.08★" / "Closes the show: next crowd in Millbrook +3%" (the loop card:
  "next crowd in each loop town +3%"). Easy: the opener's range from the first bout's forecast range; the closer
  "+0–3%" (a full house can't grow). Hard: "Opens the show: warms the house for the first bout" / "Closes the show:
  sends the crowd home wanting the next show".
- Results: the promo's line gains "; opened the show, first bout +0.08★" or "; closed the show, next crowd +3% in …";
  the night that spent a lift says "crowd +3% from the last closing promo".

- [ ] **Step 1: Failing tests** for `spotLine` by difficulty, the result line, `NightLine.closerLift` from the show
  event, and a saved report with the new fields loading.
- [ ] **Step 2: Run** `pnpm -C packages/web exec vitest run`. Expected: FAIL.
- [ ] **Step 3: Implement**; browser check 205 (a new game, Normal: a promo before the opener shows the opener line,
  after the main event the closer line; Hard words only; the results name both; 390 px).
- [ ] **Step 4: Run** the unit tests and check 205. Expected: PASS.
- [ ] **Step 5: Commit** "The promo editor and the results name the ends (D218)".

### Task 7: Docs

- [ ] D218, I329, BACKLOG 81's status, the report's numbers; `pnpm -s check`; commit "Docs: the promo ends (D218, I329)"; push.
