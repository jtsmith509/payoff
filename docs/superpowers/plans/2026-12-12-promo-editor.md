# The Promo Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The owner books promos as rows in the running order. Each promo has a speaker (a promo-only appearance is
allowed), an optional target, a focus (himself or the match), a tone (get over or get heat) and a placement (before or
after a match). The engine settles each promo's effects on Star Power, feud heat and the Face/Heel grades, and the page
forecasts them and reports them.

**Architecture:**
- A new rules flag `World.promos?: PromoRules` (version 1). Absent keeps today's promos and every older world's hashes.
- A pure module `rel/promos.ts` holds the constants, the validation (`promoProblems`) and the effect math
  (`promoExposureMult`, `promoTerm`, `toneDrivers`). The tick calls it where segments settle today, and processes
  "after" promos once their match has resolved.
- The booker, `assist` and a new `promoForecast` carry the new fields. `sim promos` tunes the constants.
- The page gets a pure `web/src/promos.ts` (rows, anchors, time, words). `main.ts` renders promo rows in the running
  order, a step editor, forecasts, result lines and the Talent file's promo history.

**Tech Stack:** TypeScript, Vitest, the `sim` CLI harnesses (`packages/cli`), Playwright browser checks
(`packages/web/test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-12-promo-editor-design.md` (approved 2026-12-12).

## Global Constraints

- **The rules flag:** `World.promos?: PromoRules`, `interface PromoRules { readonly version: 1 }`.
  - Absent keeps today's rule. A world without it must hash exactly as before; the test is in Task 2.
  - New games take it: page `NEW_GAME` gains `promos: true`; every `start*` and `createDraftWorld` takes `opts.promos`.
  - Existing saves keep the old promos and their bars.
- **Engine version 0.65.0.** `COMPATIBLE_ENGINES` gains `'0.64.0'` with the sentence: "0.64.0's saves load as they are:
  0.65.0 adds the promo rules (D211), which only a new game takes; a saved run keeps the booker's promos as they were."
- **Module constants in `packages/engine/src/rel/promos.ts`, not in `constants.json`**, so the constants hash holds.
  Starting values (Task 4 sets the final ones):

  | Constant | Start |
  |---|---|
  | `PROMO_SELF_EXPOSURE` | 2.5 |
  | `PROMO_MATCH_EXPOSURE` | 0.4 |
  | `PROMO_REPEAT_FADE` | 0.6 |
  | `PROMO_SHOWUP_COOL` | 0.04 |
  | `PROMO_SHOWUP_SP` | 0.5 |
  | `PROMO_TONE_DRIVER` | 0.05 |
  | `PROMO_OFFSIDE_COST` | 0.02 |
  | `PROMO_BEFORE_LIFT` | 1.05 |
  | `PROMO_AFTER_WIN` | 1.5 |
  | `PROMO_AFTER_LOSS_TERM` | 0.5 |
  | `BOOKER_SELF_PUSH_GAP` | 10 |

- **Unchanged:**
  - `PROMO_MINUTES` (3), `SHOW_MINUTES_LOOP` (100) and `SHOW_MINUTES_BIG` (130);
  - `MIN_CARD_MATCHES` (4) and `MAX_CARD_MATCHES` (6);
  - `speakerMult` and `SPEAKER_MARGIN`;
  - `turnShare` and `TURN_RAMP_WEEKS`;
  - the booker's promos stay on the loop card only.
- **Every owner promo rides on the week's cards** (`Card.segments`), so the decision log replays it and a rebuilt save
  reaches the same world.
- **Self-push in a feud keeps the week worked** (`PairWeek.segment` true). Only the 0.3 term is withheld, and cost b
  cools the heat. Cost b applies to a feud rival only.
- **A promo-only speaker weighs as the opener** (`positionWeight('opener')`) for exposure and the payoff split. Under
  personal deals he takes his points' share, and he counts as booked that week.
- **The page:**
  - Hard shows no projections, only the booker's call and his reasons in words.
  - Easy shows ranges, Normal numbers.
  - House style D208.
  - Every new control works by keyboard and at 390 px.
- **Docs:** decision **D211**, implementation entry **I314**, report `docs/PROMOS-REPORT.md`, BACKLOG 75's status line.
- **Every commit ends with:**
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01NHnCSYJ5BGtXnXmPib5Zv2
  ```

## Review Focus

1. **A promo-only speaker who is hurt, suspended or away on his night.** The promo doesn't run: no effects, no pay, the
   card isn't rejected at night, and the results say it didn't run. Test in Task 2 (`a promo-only speaker out tonight
   doesn't run`).
2. **The anchored match is changed on the night** (a substitution takes out the speaker's opponent or the speaker).
   The promo runs if its speaker is there, without the placement effect, and nothing throws. Test in Task 2
   (`anchor pulled tonight keeps the promo, drops the placement`).
3. **An old save (no `promos` rule).** It rebuilds to the same hash, its booker promos run as before, and the page shows
   today's "On the microphone" line and no promo editor. Tests in Task 2 (`old world hashes as before`) and Task 9
   (browser).
4. **The owner drops or moves the bout a promo is anchored to.** A moved bout carries its promo. A dropped bout leaves
   the promo flagged "needs a place", and the card can't be locked until it has one. Test in Task 6 (`dropping the
   anchor bout leaves the promo unplaced`).
5. **A promo that pushes the card over its show time.** The time bar says what it costs, and Lock is refused over the
   limit. A promo-only speaker can't also be booked in a bout that night without the editor merging him. Test in
   Task 6 (`over time`, `speaker booked later becomes a worker`).

---

### Task 1: The promo rule, pure (`rel/promos.ts`)

**Files:**
- Create: `packages/engine/src/rel/promos.ts`
- Modify:
  - `packages/engine/src/model/types.ts:416` (`SegmentBooking`), `packages/engine/src/model/world.ts` (~150–192, next to `finishes`/`feuds`);
  - `packages/engine/src/sim/card.ts:103–127` (`cardShapeProblems` accepts the new fields);
  - `packages/engine/src/rel/relationships.ts` (`ChapterInput` :154, `chapterValue` :177, `PairWeek` :344);
  - `packages/engine/src/index.ts` (exports).
- Test: `packages/engine/test/promos.test.ts`

**Interfaces:**
- Produces (types):
  - `SegmentBooking` gains `readonly focus?: 'self' | 'match'; readonly tone?: 'over' | 'heat'; readonly at?: { readonly before: string } | { readonly after: string }`.
  - `World.promos?: PromoRules`; `interface PromoRules { readonly version: 1 }`.
  - `WrestlerState.selfPromos?: number` (consecutive weeks with a self-promo; absent = 0, never written as 0).
  - `PairWeek` gains `promoTerm?: number` and `showUp?: number`. `ChapterInput` gains `promoTerm?: number`: when it's
    given, it replaces `segment ? 1 : 0` in the 0.3 term.
- Produces (`rel/promos.ts`):
  - the constants in Global Constraints;
  - `withPromos(world: World): World`;
  - `promoProblems(card: Pick<Card, 'id' | 'matches' | 'segments'>, rules: boolean, ctx: PromoCtx): string[]`, with
    `PromoCtx = { bookable(id): boolean; division(id): Division | undefined }`;
  - `promoExposureMult(x: { focus: 'self' | 'match'; streak: number; afterWin: boolean }): number`;
  - `promoTerm(x: { focus: 'self' | 'match'; afterLoss: boolean; tone: 'over' | 'heat' }): number`;
  - `toneDrivers(x: { side: Alignment; tone: 'over' | 'heat'; charisma: number }): { face: number; heel: number }`.

- [ ] **Step 1: Write the failing tests** in `promos.test.ts`:
  - `promoExposureMult`: self with streak 0 → `PROMO_SELF_EXPOSURE`; streak 2 → `PROMO_SELF_EXPOSURE * PROMO_REPEAT_FADE ** 2`; self after a win → × `PROMO_AFTER_WIN`; match → `PROMO_MATCH_EXPOSURE` (and > 0, so a match push never hurts the speaker).
  - `promoTerm`: match → 1; self → 0; match, heat tone, after a loss → `1 + PROMO_AFTER_LOSS_TERM`; match, over tone, after a loss → 1.
  - `toneDrivers`: a face cutting an over promo at charisma 100 → `{ face: PROMO_TONE_DRIVER, heel: 0 }`; a face cutting a heat promo → `{ face: -PROMO_OFFSIDE_COST, heel: PROMO_TONE_DRIVER }`; scales with charisma/100.
  - `chapterValue` with `promoTerm: 0` and `segment: true` equals the value with `segment: false`; without `promoTerm`, unchanged from today (regression for every old call).
  - `promoProblems`:
    - rules absent and a segment has `focus` → `['this world has no promo rules, so a promo can't choose its focus, tone or place']`;
    - rules on, a speaker in no bout and `bookable` → no problem (promo-only);
    - a speaker not bookable → problem naming him;
    - a target in another division → problem;
    - a target neither in a bout nor speaking → problem;
    - `at.before` naming a match not on the card → problem;
    - `at.before` where the speaker isn't in that match and doesn't target one of its two → problem;
    - `at.after` where the speaker didn't work that match → problem;
    - the same wrestler speaking twice on one card → problem;
    - a promo-only speaker also in a bout → not promo-only, fine.
  - `cardShapeProblems` accepts the new fields and rejects `focus: 'loud'`, `tone: 1` and `at: { before: 3 }`.

- [ ] **Step 2: Run** `pnpm -s vitest run packages/engine/test/promos.test.ts`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement** the types and `rel/promos.ts`. `withPromos` sets `promos: { version: 1 }` and returns a new world.

- [ ] **Step 4: Run** the same command. Expected: PASS. Then run `pnpm -s tsc -p packages/engine --noEmit`. Expected: no errors.

- [ ] **Step 5: Commit** "Engine: the promo rule, pure (focus, tone, placement)".

### Task 2: Promos in the week (`sim/tick.ts`)

**Files:**
- Modify:
  - `packages/engine/src/sim/tick.ts`:
    - `validateCards` 2000–2053: segments via `promoProblems` under the rules; today's booked-only check without them; roster, active and attraction checks for promo-only speakers.
    - the nightly segment loop 1154–1172: `ran` for promo-only speakers needs `available`; `wPos` is the opener's for them; "after" segments wait for their match.
    - `hooks.resolveMatch` call 1211–1214: `heatLift`.
    - recipients 1175/1287/1310, `appearances` 1281 and `bookedThisWeek` 1077: promo-only speakers.
    - the pairWeeks record 1071: `promoTerm` sum and `showUp` count.
    - exposure 1490 and the target's loss.
    - face/heel 1528–1530: tone drivers, stepping the off side when its driver ≠ 0.
    - `selfPromos` streak.
  - `packages/engine/src/sim/hooks.ts:113` (`MatchContext.heatLift?: number`); `packages/engine/src/match/resolve.ts:84` (`HEAT × (ctx.heatLift ?? 1)`).
  - `packages/engine/src/rel/relationships.ts` (`heatWeek` passes `record.promoTerm` to `chapterValue`; after buildup `e *= (1 - PROMO_SHOWUP_COOL) ** (record.showUp ?? 0)`); `packages/engine/src/rel/feuds.ts:126` (nothing more: `segment` stays true, so the week is worked).
  - `packages/engine/src/sim/events.ts:44`: a new weekly event `promo-effect` with `{ segmentId, wrestlerId, targetId: string | null, focus, tone, at: 'before' | 'after' | null, ran, starPower: number, targetStarPower: number, feud: 'built' | 'cooled' | 'none', face: number, heel: number }`, where the three numbers are the week's deltas this promo caused.
- Test: `packages/engine/test/promos-tick.test.ts`

**Interfaces:**
- Consumes: Task 1's types and functions.
- Produces: the `promo-effect` event (Tasks 6 and 8 read it); `MatchContext.heatLift`.

- [ ] **Step 1: Write the failing tests.** Build worlds with the stock helpers used by `feuds-tick.test.ts`, `withPromos` applied, and one week ticked with a hand-made card:
  - `old world hashes as before`: a world without rules, ticked with the booker's cards, has the same hash as on `main`. Record the hash from a run on `main` in the test as a literal.
  - `a match push builds the feud and gives the speaker a little`: rival pair, match focus → the pair's exponent rises as with today's segment; the speaker's Star Power gain is > 0 and < the self-push gain in the next test.
  - `a self push gives the speaker more, the feud nothing and the rival less`: same pair, self focus → the speaker's gain > the match-push case; the pair's exponent is below the match-push case and below a week with no promo but the same match; the rival's Star Power drops by `PROMO_SHOWUP_SP ×` the speaker's promo exposure; the program's `weeks` still counts the week.
  - `self push at a non-rival costs the target nothing`.
  - `repeat self pushes fade`: three weeks in a row → `selfPromos` 1, 2, 3 and each week's promo exposure smaller; a week without one clears `selfPromos`; working the main or semi slot clears it.
  - `off-side tone builds the other grade and dips his own`: a face with a heat promo over 6 weeks → heel grade up, face grade down, against the same world with no promos.
  - `a promo-only speaker runs, is paid as the opener and counts as booked`.
  - `a promo-only speaker out tonight doesn't run`: suspend him before his night → `promo-effect.ran === false`, no deltas, no pay, no throw.
  - `before lift`: the anchored bout's `heatLift` is `PROMO_BEFORE_LIFT`; other bouts' is absent.
  - `after a win and after a loss`: the winner's self-promo exposure × `PROMO_AFTER_WIN`; the loser's match/heat promo adds `PROMO_AFTER_LOSS_TERM` to the term.
  - `anchor pulled tonight keeps the promo, drops the placement`: force a substitution in the anchored bout → the promo runs with no lift.
  - `owner promos replay to the same world`: run 4 weeks with owner promos through the decision log, rebuild, same hash.

- [ ] **Step 2: Run** `pnpm -s vitest run packages/engine/test/promos-tick.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement** in `tick.ts`:
  - Under the rules, process "after" segments right after their bout resolves, so the winner is known.
  - `promoTerm` and `showUp` accumulate per pair. Keep `pw.segment = true` for any ran promo with a target.
  - The exposure for a ran promo is `segmentExposure(...) × promoExposureMult(...)`. The target's loss is written as negative exposure, for a feud rival only.
  - Without the rules, every path is today's code, untouched.

- [ ] **Step 4: Run** that test file, then `pnpm -s vitest run packages/engine`. Expected: PASS, and every existing engine test still green.

- [ ] **Step 5: Commit** "Engine: promos in the week (effects, promo-only appearances, placement)".

### Task 3: The booker, assist and the forecast

**Files:**
- Modify:
  - `packages/engine/src/ai/booker.ts:240–282` (`book`): under the rules, each segment gets `focus: 'match'`, the tone of the speaker's side, and `at` (after the feud's bout when the pair wrestles tonight, otherwise before the main event). Plus the self-push rule.
  - `packages/engine/src/ai/assist.ts`: `keptSegments` 259, `promoCount` 269 and `completeCard` 435–452 keep the new fields. A promo whose anchor bout is gone stays with `at` unset, and `completeCard` re-anchors it before the main event.
  - `packages/engine/src/ai/view.ts`: the view gains `promos: boolean`.
- Create: `packages/engine/src/ai/promo-forecast.ts`
- Test: `packages/engine/test/promos-booker.test.ts`

**Interfaces:**
- Produces `promoForecast(view: BookerView, card: Card, segmentId: string, c: Constants): PromoForecast`, where:
  - `PromoForecast = { starPower: number; targetStarPower: number; heatAfter: number | null; heatWithout: number | null; face: number; heel: number; streak: number; ranges: { starPower: [number, number] } }`;
  - estimates come from the view (the booker's read), not the truth;
  - `heatAfter`/`heatWithout` come from `heatForecast` (`ai/forecast.ts:157`), with the promo counted and not counted.
- Produces `bookerPromoCall(view, card, segmentId): { focus: 'self' | 'match'; tone: 'over' | 'heat'; why: string }`. The page marks this call and shows the `why` on Hard.
- **The self-push rule:** at most one per loop card. It goes to a wrestler in the main or semi slot who isn't feuding, whose Star Power is at least `BOOKER_SELF_PUSH_GAP` below the mean of the other top-two-slot wrestlers, and only when the minutes fit without dropping a match. Focus self, his side's tone, before his bout.

- [ ] **Step 1: Write the failing tests:**
  - under the rules, every booker segment has `focus`, `tone` and `at`, and passes `promoProblems`;
  - without the rules, the booker's cards are byte-identical to today's (compare against a recorded card);
  - no promo on big or tentpole cards;
  - the self-push fires only in its case;
  - `promoForecast`: self > match on `starPower`, match > self on `heatAfter`, off-side gives a negative own-side number, and `streak` counts `selfPromos + 1`;
  - `completeCard` re-anchors a promo whose bout was dropped.

- [ ] **Step 2: Run** `pnpm -s vitest run packages/engine/test/promos-booker.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement.**

- [ ] **Step 4: Run** it, then `pnpm -s vitest run packages/engine`. Expected: PASS.

- [ ] **Step 5: Commit** "Engine: the booker's promos and the promo forecast".

### Task 4: `sim promos`, the report and the constants

**Files:**
- Create: `packages/cli/src/promos-harness.ts` (template: `feuds-harness.ts:47,119`), `docs/PROMOS-REPORT.md`
- Modify:
  - `packages/cli/src/sim.ts` (subcommand `promos`; flags `--policy off|booker|match|self|develop`, `--seeds <n>`, `--weeks <n>`);
  - `packages/cli/src/rules.ts` (`setHarnessPromos`, and `pageRules()` includes it);
  - `rel/promos.ts` constants (final values).
- Test: `packages/cli/test/promos-harness.test.ts`

**Policies** (an owner wrapper over the booker's cards):
- `off`: no rules.
- `booker`: as booked.
- `match`: every promo switched to match focus, its side's tone.
- `self`: every promo switched to self.
- `develop`: one non-feuding wrestler gets an off-side promo each loop night for 8 weeks, then a turn. Report his
  new-side draw over the next 8 weeks against the same seed with a cold turn at week 8.

**Targets** (spec, Calibration). The report states each with its measure:
- neither `match` nor `self` beats `booker` on season money;
- `self` wins the speakers' mean Star Power and loses feud money (blowoff gates);
- `develop` beats the cold turn on new-side draw;
- `booker` with the rules sits within run-to-run swing of `off` on season money, and on the elite tentpole 5★ rate (10–25%).

Tune the constants until the targets hold; record each sweep in the report.

- [ ] **Step 1: Write the failing test:** `promosRun(seed, 'booker', c, 8)` returns `{ money, feudMoney, speakerStarPower, tentpole5 }`, deterministic per seed.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/cli/test/promos-harness.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the harness and the subcommand.
- [ ] **Step 4: Run** the test (PASS). Then run `pnpm -s sim promos --seeds 40 --policy <each>`, tune, and write `docs/PROMOS-REPORT.md` with every target and its measure. Also rerun the 30-year calibration under the rules: `pnpm -s sim harness --seeds 1-100 --promos on --workers 3` against the same command without `--promos` (the FINISHES-REPORT pattern). Expected: the summary keeps the baseline's counts (21 meet, 2 miss); record both runs in the report.
- [ ] **Step 5: Commit** "sim promos: the harness, the report and the promo constants".

### Task 5: New games take the rules; goals retuned; 0.65.0

**Files:**
- Modify:
  - `packages/engine/src/play/scenario.ts`: `barsOf` 78; each `start*` opts and its `withPromos` layer at the lines the feuds layer uses (:146/175, :382/403, :472/493, :643/701, :885/916, :1038/1066).
  - `packages/engine/src/gen/draft.ts:496–518`.
  - `packages/engine/src/version.ts:2` (`'0.65.0'`) and the engine `package.json`.
  - `packages/web/src/scenarios.ts:108,115` (`promos?: boolean`; `NEW_GAME.promos = true`).
  - `packages/web/src/main.ts`: `RunRules`/`rulesOf` 1660–1661; `newGame` 1694; `rebuildSave` 1441–1446.
  - `packages/web/src/save.ts`: `COMPATIBLE_ENGINES` :108 with the sentence in Global Constraints; `rulesProblem` :284 lists `promos`; the segment shape check :210.
- Test: `packages/engine/test/scenario-bars.test.ts`, `packages/web/test/save.test.ts`

- [ ] **Step 1: Write the failing tests:**
  - each scenario's `start` with `promos: true` sets `world.promos`, and without it doesn't;
  - `barsOf` gives the promo layer's bars;
  - a 0.64.0 save loads with no promo rules;
  - `rulesProblem` names a world whose `promos` is malformed.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/engine/test/scenario-bars.test.ts packages/web/test/save.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Retune each written scenario's goals under the promo layer to its old win rate, the T6 pattern: run the scenario harnesses with `--promos on`, set the layer's bars, and record them in the report.
- [ ] **Step 4: Run** `pnpm check`. Expected: PASS.
- [ ] **Step 5: Commit** "New games take the promo rules; goals retuned; 0.65.0".

### Task 6: The promo rows, pure (`web/src/promos.ts`)

**Files:**
- Create: `packages/web/src/promos.ts`
- Test: `packages/web/test/promos.test.ts`

**Interfaces:**
- `interface PromoDraft { id: string; wrestlerId?: string; targetId?: string | null; focus?: 'self' | 'match'; tone?: 'over' | 'heat'; at?: { before: string } | { after: string } }`
- `type OrderRow = { kind: 'bout'; slot: number } | { kind: 'promo'; id: string }`
- `orderRows(slots: readonly { id: string }[], promos: readonly PromoDraft[]): OrderRow[]`: a promo sits above its `before` bout or below its `after` bout. Several at one place keep their array order. Unplaced promos go at the end.
- `insertPromo(promos, index: number, rows: OrderRow[], id: string): PromoDraft[]`: a new draft placed by the row index. Between two bouts it defaults to `after` the bout above; at the top, `before` the first.
- `flipPlace(p: PromoDraft, rows: OrderRow[]): PromoDraft`: between two bouts, after the one above ↔ before the one below.
- `defaultPlace(p, slots): PromoDraft['at']`: after when the speaker worked the bout above; else before when he qualifies for the bout below; else unset.
- `dropBout(promos, boutId): PromoDraft[]`: anchors to that bout become unset.
- `promoReady(p, slots): string | null`: null when complete, else the missing step in words ("needs a place", "needs a speaker", …).
- `promoMinutes(n: number, c): number` and `timeWithPromos(matchMinutes: number[], promos: number, kind, c): { used: number; limit: number; over: boolean; costsMatch: boolean }`: `costsMatch` is true when one more promo would go over.
- `promoRowWords(p, nameOf, boutName): string`, e.g. "Promo · The Weasel on Sunny Sam Hale · sells the match · heat · 3 min · after Graves–Radford".
- `promoResultLine(e: PromoEffectEvent, nameOf, level: 'easy' | 'standard' | 'hard'): string`, e.g. "The Weasel's promo: his Star Power +2; the feud cooled; Sunny Sam Hale −1 Star Power". On Hard the numbers become words ("a little", "a lot").
- `toDraft(s: SegmentBooking): PromoDraft` and `toSegment(p: PromoDraft): SegmentBooking | null` (null when not ready).

- [ ] **Step 1: Write the failing tests:**
  - every function above;
  - `dropping the anchor bout leaves the promo unplaced` (`promoReady` → "needs a place");
  - `over time` (`timeWithPromos` with 6 matches of 15 and 2 promos on a loop: `over: true`);
  - `costsMatch` at 4 promos with 83 match minutes;
  - `speaker booked later becomes a worker`: a promo-only speaker then placed in a bout → `defaultPlace` gives `after` that bout;
  - round trip `toSegment(toDraft(s))` equals `s`.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/web/test/promos.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** it. Expected: PASS.
- [ ] **Step 5: Commit** "Page: promo rows, pure".

### Task 7: Promo rows and the promo editor on the card

**Files:**
- Modify `packages/web/src/main.ts`:
  - `Build` 260 gains `promos: PromoDraft[]`, seeded from the base card's segments. `builtCardOf` 277 writes `toSegment` for each ready draft; the old `keptSegments` path stays for worlds without the rules.
  - `cardEditor` 8463: under the rules, draw rows from `orderRows`. A promo row has its words, a before/after switch (`flipPlace`) when it sits between bouts, Move up/down, Drop and Edit. A "+ Promo here" button sits between rows.
  - The time bar (`timeOf` 8249, `timeLine` 8624) uses `timeWithPromos` and says "another promo costs a match" when `costsMatch`.
  - The promo editor: a `promoSteps()` beside `boutSteps` 8876, reusing `opt` 8887 and `step` 8891. The four steps are Speaker, Target, Focus and Tone, in the spec's order and with its contents.
    - The booker's call is from `bookerPromoCall`.
    - Details by difficulty come from `promoForecast`: Easy shows the `ranges`, Normal the numbers, Hard nothing but the call and the `why`.
    - The Speaker list marks "promo only".
  - Lock (`finishBuild` 8592, `approve` 9341) refuses while any `promoReady` is non-null, naming it.
  - `orderSummary` 9158 counts promos ("4 bouts · 2 promos").
  - Without the rules, the card is untouched: today's "On the microphone" line and no editor.
- Modify `packages/web/src/page.html`: styles for the promo row and the switch, at 390 px.
- Test: browser checks in Task 9; unit tests stay green.

- [ ] **Step 1:** Build (`pnpm -s build:web`) and, in a throwaway `zz-` check, open a new game, add a promo before the main event, run every step, and lock. Expected: the locked card's segments carry the draft. Remove the `zz-` file.
- [ ] **Step 2: Implement** the list above.
- [ ] **Step 3: Run** `pnpm check`. Expected: PASS.
- [ ] **Step 4: Commit** "Page: promos as rows in the running order, and the promo editor".

### Task 8: Results and the Talent file

**Files:**
- Modify `packages/web/src/report.ts`: `NightLine` 16 gains `promos: string[]` from the week's `promo-effect` events via `promoResultLine`, placed by `at` among the bouts.
- Modify `packages/web/src/main.ts`:
  - `nightLines` 11327 shows each promo line in running order;
  - `weekReview` 11140 names the week's biggest promo (largest |starPower| + |targetStarPower|) when it beats the smallest bout line's weight;
  - `wrestlerFile` 9632 gains a "Promos" section: his last 6 promos (week, focus, tone, result) and his Face and Heel grades now against 8 weeks ago, in the file's grade style;
  - `cardsRun` 5801 keeps the new segment fields.
- Test: `packages/web/test/report.test.ts` (extend it).

- [ ] **Step 1: Write the failing test:** a hand-made `promo-effect` event yields its line in `weekReport` at its place among the bouts; a promo that didn't run says "didn't go on: <name> wasn't there".
- [ ] **Step 2: Run** `pnpm -s vitest run packages/web/test/report.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** it, then `pnpm check`. Expected: PASS.
- [ ] **Step 5: Commit** "Page: what each promo did, in the results and the Talent file".

### Task 9: Browser checks, docs, ship

**Files:**
- Modify:
  - `packages/web/test-browser/smoke.cjs`: a new check numbered after the last; update checks 1139–1153, 2641 and 5294–5302 where the rules change them;
  - `docs/DECISIONS.md` (D211), the implementation log (I314);
  - `docs/BACKLOG.md` (75's status: release 1 shipped, release 2 managers and valets open).

**The new check covers, on Normal and on Hard:**
- add a promo with a promo-only speaker before the main event;
- add a self-push after a bout;
- flip one's place;
- drop its anchor bout and see "needs a place", then re-place it;
- see the time bar's "costs a match";
- lock and run the week, then see both promo lines in the results and the Talent file's Promos section;
- Hard: no numbers in the promo steps, only the booker's call and his reasons;
- an old-rules save (the existing 0.64.0 fixture) shows "On the microphone" and no "+ Promo here".

- [ ] **Step 1:** Write the check, then build and run it as a subset. Expected: PASS.
- [ ] **Step 2:** Run the full browser suite in three shards. Expected: every check ok. Remove the `zz-` files.
- [ ] **Step 3:** Write the docs. Run `pnpm check`. Expected: PASS.
- [ ] **Step 4:** Final whole-branch review, fix pass, then merge to main, publish the page and ping the owner.
- [ ] **Step 5: Commit** each step's work as it lands.
