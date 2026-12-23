# The night decides Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On new careers, each match in each town gets one roll that sets both how long it runs and how well it rates, and the booker says what happened when it surprised.

**Architecture:**
- A pure module, `match/night.ts`, holds the roll, the clock, the pushes and the forecast's length range. It has no world access.
- The tick gathers the night's facts (house, the match before, minutes left on the show) and passes them to the resolver as `ctx.roll`. The resolver returns the minutes worked and `outcome.night`.
- The forecast reads the same module, so the likely range and the result agree. The page turns `outcome.night` into words in one new file, `night-words.ts`.
- Everything is gated on a new world flag, `nightRules: 'night-v1'`, carried exactly as `repeatRules` is.

**Tech Stack:** TypeScript monorepo (pnpm). Tests use vitest; `pnpm check` runs typecheck, lint, test and docs. The browser suite is `packages/web/test-browser/smoke.cjs`. Harnesses run with `pnpm exec tsx`.

**Spec:** `docs/superpowers/specs/2026-12-23-night-decides-design.md` (main `f3db1164`).

**Branch and worktree:** `build/night-decides`, in a new worktree `S0/wt-night` cut from `origin/main`. `S0` is `/tmp/claude-0/-home-user-payoff/0c8c0043-164d-57f3-a845-c0af69538437/scratchpad`. Version 278, I411, browser checks 765–784, engine 0.73.0. Ship only after the owner's go-ahead.

## Global Constraints

- New careers only. Everything runs only when `world.nightRules === 'night-v1'`. A world without it must give a byte-identical `worldHash`, tick for tick.
- All new numbers are **module constants** in `packages/engine/src/match/night.ts`, never entries in the constants package (that would change `constantsHash` and refuse old saves).
- The world's RNG streams don't move: the resolver still draws exactly 3 normals in the same order. The wide-night and goes-the-other-way draws come from `seedKeyedStream(seed, 'night', '<week>/<day>/<matchId>')`.
- "A match never runs under half its booking or over one and a half times it, and never under 3 minutes." A match booked for 1 or 2 minutes runs as booked.
- "Time-limit draws always run their full limit", in every case, a packed card included.
- The plan is judged on **booked** minutes: `f_time`, ring-style fit, validation, advice, the 6-minute squash rule and the tired note. Wear, the show clock, records and what the page shows use minutes **worked**.
- A surprise is 6 or more minutes off the booking, or the night moving the true rating half a star or more. It is never the gap to the forecast.
- The booker's line never states a rating or a size. The Courier never prints it. The critic's stars and his error (D99) don't change.
- A broken finish keeps its own note and gets no booker's line.
- The booker's choices don't change. Only his forecast's ranges and a stipulation's lift do.
- **Limits, which win over targets:** breakouts 0.7–1.4 a year; fades 0.5–1.4; the opening leader still first in 30–45% of years; Spearman ρ 0.6–0.8; average match rating within 2%; average Star Power, attendance and gate within 5%; median closing cash within 10% on 300 seeds; at most 20 folds in 100 seeds.
- **Targets:** within 3 minutes about 7 in 10; 6 or more off about 1 in 10; five-town gap about 8 minutes; no weeknight main event length above 20%; night moves the rating half a star or more about 10%, neither direction over twice the other, and a full star about 1 in 50; No DQ and cage half a star or more about 3 in 10, average lift unchanged.
- No world has both `nightRules` and signature moves today (moves are parked), so the spec's "a signature move counts only where moves are on" has nothing to build. A move's lift stays outside the night's own part.
- House style for all copy: short plain sentences, no em dashes, they/them unless known.
- Standing rules: no model IDs anywhere; stage named files only; never `git stash` in a worktree; `zz-*` scratch files are never committed; the commit trailer is the session's.

## Review Focus

1. **A time-limit draw in the main event of a card that ran long** runs its full limit and is not cut. Test in Task 2.
2. **A short squash** (booked 4, 5 or 6 minutes) never drops under 3 minutes, and one that runs to 9 still counts as a squash. Tests in Tasks 1 and 3.
3. **A finish that breaks on a surprising night** shows only the broken-finish note, with no booker's line beside it. Tests in Tasks 2 and 5.
4. **A career saved before this version, and old reports inside it,** load, play and render as before, with no "booked" note and no likely range. Tests in Tasks 2 and 5, check 769.
5. **Reloading and running the same week again** gives the same lengths, ratings and lines. Test in Task 2, check 769.

---

### Task 1: The roll, the clock and the flag

**Files:**
- Create: `packages/engine/src/match/night.ts`, `packages/engine/test/night.test.ts`
- Modify: `packages/engine/src/model/world.ts` (beside `repeatRules`, :161), `packages/engine/src/gen/draft.ts` (opts :527, apply :558), `packages/engine/src/index.ts`

**Interfaces — Produces:**

```ts
export const NIGHT = {
  WIDE_CHANCE: 0.08, WIDE: 3.75,      // a few nights come from a much wider spread
  SIGMA: 0.15, KAPPA: 0.5,            // the rating's spread and its extra bad side, narrowed by skill as skewedNoise is
  LENGTH: 0.22, FALLS_LENGTH: 1.5,    // the length's spread as a share of the booking
  AGAINST: 1 / 6, GAMBLE: 2,          // goes the other way; No DQ and cage
  FULL: 0.35, THIN: -0.35, AFTER: -0.35, PUSH_MEAN: 0,
  FULL_HOUSE: 0.95, THIN_HOUSE: 0.4,
  SURPRISE_STARS: 0.5, SURPRISE_MINUTES: 6, SURPRISE_SHARE: 1,
} as const;
export type NightCause = 'cut' | 'full' | 'thin' | 'after' | 'together' | 'apart';
export interface NightRoll { wide: boolean; against: boolean; occupancy: number; afterHot: boolean; left?: number }
export interface NightResult { stars: number; turn: -1 | 0 | 1; cause?: NightCause }
export function nightDraw(seed: number, key: string): { wide: boolean; against: boolean };
export function nightPushes(r: Pick<NightRoll, 'occupancy' | 'afterHot'>): { house: number; after: number };
export function nightValue(z: number, wide: boolean, push: number): number;          // z × (wide ? WIDE : 1) + push − PUSH_MEAN
export function nightNoise(v: number, s: number, swing: number, c: Constants): number; // replaces skewedNoise's value
export function nightMinutes(booked: number, v: number, o: { against: boolean; falls?: boolean; draw?: boolean; left?: number }): number;
export function plannedMinutes(booked: number, o: { draw?: boolean; left?: number }): number; // what f_time is judged on
export function nightRange(booked: number, o: { falls?: boolean; draw?: boolean }): { low: number; high: number } | null;
export const NIGHT_Z80: number;  // the middle 80% of the mix, 1.42 at the values above
export const isGamble: (stip: StipulationKind | undefined) => boolean; // nodq, cage
```

`World.nightRules?: 'night-v1'`; `createDraftWorld(..., { nightRules?: World['nightRules'] })`.

The algorithm the signatures don't fix:
- `nightNoise`: `up = SIGMA × (1 − 0.6s)`, `down = up × (1 + KAPPA × (1 − s))`, `shaped = v ≥ 0 ? v × up : v × down`. Return `swing × (shaped − m) + today`, clamped to ±0.9, where `m = 0.398942 × (up − down) × ((1 − WIDE_CHANCE) + WIDE_CHANCE × WIDE)` is the mean of `shaped`, and `today` is the mean of `skewedNoise(s)`: `0.398942 × σ_up × (1 − (1 + c.KAPPA × (1 − s)))` with `σ_up = c.SIGMA_BASE × (1 − 0.6s)`. So any swing averages what a match averages today.
- `nightMinutes`: a draw returns `booked`. Otherwise `lo = min(booked, max(3, ceil(booked / 2)))`, `hi = floor(booked × 1.5)` (never under `lo`), length `round(booked × (1 + LENGTH × (falls ? FALLS_LENGTH : 1) × (against ? −v : v)))`, clamped to `[lo, hi]`, then `min(length, max(lo, left))` when `left` is given.
- `plannedMinutes`: `booked` for a draw or when `left` is absent or at least `booked`; otherwise `max(lo, left)`.
- `nightRange`: null for a draw; otherwise `round(booked × (1 ∓ LENGTH × (falls ? FALLS_LENGTH : 1) × NIGHT_Z80))`, clamped to `[lo, hi]`.

- [ ] **Step 1: Write the failing tests** in `night.test.ts`. Monte Carlo cases use a fixed-seed `RngStream` and 200,000 draws.

```ts
it('keeps length inside half and one and a half times the booking', () => {
  expect(nightMinutes(18, 9, { against: false })).toBe(27);
  expect(nightMinutes(18, -9, { against: false })).toBe(9);
  expect(nightMinutes(18, 9, { against: true })).toBe(9);
  expect(nightMinutes(18, 0, { against: false })).toBe(18);
});
it('never runs under 3 minutes, and a 1 or 2 minute booking runs as booked', () => {
  for (const b of [4, 5, 6]) expect(nightMinutes(b, -9, { against: false })).toBe(3);
  expect([1, 2].map((b) => nightMinutes(b, -9, { against: false }))).toEqual([1, 2]);
});
it('runs a draw to its limit whatever the roll or the clock', () => {
  expect(nightMinutes(20, -9, { against: false, draw: true, left: 5 })).toBe(20);
  expect(plannedMinutes(20, { draw: true, left: 5 })).toBe(20);
});
it('cuts a main event to what is left, never under half', () => {
  expect(nightMinutes(20, 0, { against: false, left: 13 })).toBe(13);
  expect(nightMinutes(20, 0, { against: false, left: 4 })).toBe(10);
  expect([plannedMinutes(20, { left: 13 }), plannedMinutes(20, { left: 30 })]).toEqual([13, 20]);
});
it('averages what a match averages today, for any skill and either swing', () => {
  // for s in [0.2, 0.55, 0.9], swing in [1, 2]: |mean(nightNoise) − mean(skewedNoise)| < 0.01
});
it('is drawn from the bout key alone', () => {
  expect(nightDraw(7, '3/Mon/loop-5')).toEqual(nightDraw(7, '3/Mon/loop-5'));
  // over 60,000 keys: wide 0.08 ± 0.005, against 1/6 ± 0.007
});
it('pushes only at the ends', () => {
  expect(nightPushes({ occupancy: 0.95, afterHot: false })).toEqual({ house: NIGHT.FULL, after: 0 });
  expect(nightPushes({ occupancy: 0.7, afterHot: true })).toEqual({ house: 0, after: NIGHT.AFTER });
  expect(nightPushes({ occupancy: 0.39, afterHot: false })).toEqual({ house: NIGHT.THIN, after: 0 });
});
it('covers 80% of lengths and values', () => {
  // P(|nightValue| ≤ NIGHT_Z80) with no push = 0.80 ± 0.01; nightRange(20, { draw: true }) is null
});
it('puts the flag on a drafted world only when asked', () => { /* toBe('night-v1'); not.toHaveProperty('nightRules') */ });
```

- [ ] **Step 2: Run them to see them fail.** `pnpm exec vitest run packages/engine/test/night.test.ts` → FAIL, module not found.
- [ ] **Step 3: Implement** `night.ts`, the world field, the draft option and the export.
- [ ] **Step 4: Run them again** → PASS. Then `pnpm typecheck` → exit 0.
- [ ] **Step 5: Commit** "The night's roll and clock (I411)".

---

### Task 2: The resolver and the show clock

**Files:**
- Modify: `packages/engine/src/sim/hooks.ts` (`MatchContext`), `packages/engine/src/model/types.ts` (`MatchOutcome`), `packages/engine/src/match/resolve.ts`, `packages/engine/src/sim/tick.ts` (the match loop, :1309–1378)
- Test: create `packages/engine/test/night-tick.test.ts`

**Interfaces:**
- Consumes: everything Task 1 produces.
- Produces: `MatchContext.roll?: NightRoll`; `MatchOutcome.night?: NightResult`; the `match_result` payload gains `night` when the outcome has one (`booked.minutes` is already there).

Decisions:
- **In the resolver, with `ctx.roll`:** `z = ctx.rng.normal()` in place of the `skewedNoise` call, at the same point in the order. `BUILD` uses `plannedMinutes(...)`; ring-style fit keeps `match.minutes`. `swing` is `NIGHT.GAMBLE` when `isGamble(match.stip)`, else 1.
- **The night's own part:** `night.stars = starsFrom(mOut) − starsFrom(base)`. `base` is the same match with no roll, no cut, and the pair working as they usually do: `raw` replaced by its exact expected value over the four cooperate/compete outcomes of each phase (from the two `coopProbability` values, damage control and the fit included), `BUILD` at `match.minutes`, and the noise at its average. The booth's calls stay as they fell.
- **Turn:** the sign of `night.stars` when its size is at least `SURPRISE_STARS`, else 0.
- **Cause:** only for a surprise. Work the match out again without each factor in turn (`cut`, `house`, `after`, the pair's work). A factor is a cause when the match stops being a surprise without it. `cut` wins if it qualifies; otherwise the one whose removal leaves the smallest `|night.stars|`. The house reads `full` or `thin`; the work reads `together` or `apart` by its sign.
- **A broken finish** still runs its rolled length and returns no `night`.
- **In the tick:** `occupancy` is `tally.occupancy`. `afterHot` is the previous match on tonight's card having `night.turn === 1`. `left` is given only for the last match on the card: `showMinutes(locked.kind, c) − PROMO_MINUTES × (locked.segments?.length ?? 0) −` the minutes worked so far tonight.

- [ ] **Step 1: Write the failing tests** in `night-tick.test.ts`. The draft helper is `repeat-tick.test.ts`'s, with `nightRules` as the switch.

```ts
it('leaves a world without the flag byte-identical', () => { /* 12 weeks from one seed: worldHash each week equals the hash recorded on main before this task */ });
it('gives the same week twice from the same save', () => { /* tick(w) twice, and tick(JSON round trip of w): equal events and worldHash */ });
it('runs one booking differently from town to town', () => { /* over 8 weeks, more than half the loop matches have 3+ distinct lengths */ });
it('keeps every length in bounds and every draw at its limit', () => { /* over 20 weeks, for every match_result */ });
it('cuts the main event when the card runs long', () => {
  // stub ctx: booked 20, left 13, an ordinary roll → minutes 13, night.cause 'cut', rating below the same match uncut
});
it('does not cut a time-limit draw', () => { /* booked 20 draw, left 5 → minutes 20, cause not 'cut' */ });
it('names a cause only when the match would not have surprised without it', () => {
  // full house, roll just under half a star alone → cause 'full'; same roll doubled → no cause
});
it('says nothing about a broken finish', () => { /* forced compete at the finish → finish 'no_contest', night undefined */ });
it('draws the same number of normals with and without the flag', () => { /* counting RngSource: 3 and 3 */ });
```

- [ ] **Step 2: Run them to see them fail.** `pnpm exec vitest run packages/engine/test/night-tick.test.ts` → FAIL (`night` undefined, minutes equal the booking). The byte-identical test passes already: record its hashes before touching code.
- [ ] **Step 3: Implement** the context, the resolver and the tick.
- [ ] **Step 4: Run** the new file, `repeat-tick`, `feuds-tick`, `promos-tick` and `stipulation` tests → PASS.
- [ ] **Step 5: Commit** "The night sets a match's length and rating (I411)".

---

### Task 3: The forecast and the crowd's reaction

**Files:**
- Modify: `packages/engine/src/ai/view.ts` (:141, :285), `packages/engine/src/sim/tick.ts` (:885), `packages/engine/src/ai/forecast.ts`, `packages/engine/src/sim/crowd-week.ts` (:62–82)
- Test: create `packages/engine/test/night-forecast.test.ts`

**Interfaces:**
- Consumes: `nightRange`, `NIGHT`, `NIGHT_Z80`, `isGamble`.
- Produces: `BookerView.nightRules?: 'night-v1'`; `BoutForecastInput.bout?: Pick<MatchBooking, 'stip' | 'falls' | 'finish'>`; `BoutForecast.minutes?: { low: number; high: number }`, present only under the rules and never for a draw.

Decisions:
- Under the rules only, `expectedM` is multiplied by `stipStarsMult(bout, view.stipFresh, view.finishes)`. The centre is otherwise unchanged.
- Under the rules only, the noise terms `up` and `down` become `NIGHT.SIGMA × (1 − 0.6s) × swing` and that `× (1 + NIGHT.KAPPA × (1 − s))`, each scaled by `NIGHT_Z80 / Z80`, inside the same `Math.hypot`.
- `crowd-week.ts` passes `bout: match`, multiplies `surprise` by `NIGHT.SURPRISE_SHARE` under the rules, and passes `match.minutes` (the booking) to the squash rule in every world. The two are equal without the rules.

- [ ] **Step 1: Write the failing tests:**

```ts
it('is unchanged without the rules, stipulation or not', () => { /* toStrictEqual against the call without `bout` */ });
it('gives a likely length under the rules and none for a draw', () => {
  // booked 18 → { low, high } equals nightRange(18, {}); finish 'draw' → minutes undefined
});
it('counts a stipulation in the centre and widens the gamble', () => {
  // cage, fresh: mid above the plain match's; (high − low) more than 1.5× the plain match's
});
it('leaves the centre alone for a plain match', () => { /* mid equals the same view without nightRules */ });
it('judges a squash on its booking', () => {
  // booked 6, worked 9: lossQuality is 'squash' through weeklyCrowd; booked 9, worked 6: it isn't
});
```

- [ ] **Step 2: Run them to see them fail.** `pnpm exec vitest run packages/engine/test/night-forecast.test.ts` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the new file with `forecast`, `draw-forecast`, `rotate-booker` and `night-tick` → PASS.
- [ ] **Step 5: Commit** "Forecast a likely length and a stipulation's lift (I411)".

---

### Task 4: Measure it and tune it

**Files:**
- Modify: `packages/cli/src/sameness-harness.ts`, `packages/cli/test/sameness-harness.test.ts`, `packages/engine/src/match/night.ts` (the numbers), `docs/SAMENESS-REPORT.md` (new "Step 5: the night decides", after step 4)

**Interfaces:**
- Produces: `Mode` gains `'night'` (`rotate` plus `nightRules`). `report()` gains `night`. `rotate` reports it too, so today's column comes from the same code; `up`, `down`, `full`, `gamble`, `plain` and `pushMean` are null there, since nothing rolls:

```ts
night: {
  within3: number; sixOff: number; townGap: number;        // shares; mean minutes across a week's towns
  mainLengths: Record<number, number>;                      // share of weeknight main events by minutes worked
  up: number | null; down: number | null; full: number | null; // night.stars ≥ 0.5, ≤ −0.5, |·| ≥ 1
  gamble: number | null; plain: number | null;              // half-star share: No DQ and cage, everything else
  pushMean: number | null;                                  // the average push, to set PUSH_MEAN
  stars: number;                                            // mean true rating, every match
  covered: number;                                          // share of results inside the forecast's range
  betterWeek: number;                                       // the good-booking check below
}
```

- `betterWeek`: for each career, pair consecutive weeks and take each week's average of (rating − forecast centre). It is the share of pairs where the first week's average plus 0.25 beats the second's.

- [ ] **Step 1: Write the failing test:** `sandbox(3, 'night', c)` has `nightRules` and `repeatRules`; `rotate` has no `nightRules`; one year of seed 3 in `night` matches a recorded summary (Node 22 only, as the `rotate` test does).
- [ ] **Step 2: Run it** → FAIL. **Step 3: Implement** the mode and the measures. **Step 4: Run it** → PASS.
- [ ] **Step 5: Tune** on seeds 1–20 for 5 years, `night` beside `rotate`. Set `PUSH_MEAN` to the measured average push first. Then, one at a time: `LENGTH` for the length targets; `SIGMA`, `WIDE_CHANCE` and `WIDE` for the star targets; `KAPPA` for the balance of up and down; `GAMBLE` for No DQ and cage. Recompute `NIGHT_Z80` when the mix changes.
- [ ] **Step 6: If breakouts pass 1.4,** lower `SURPRISE_SHARE` first (not below 0.4), and only then `SIGMA`. If the limits still can't be met, stop and bring the owner the numbers and the choices.
- [ ] **Step 7: Confirm** with 100 seeds, both modes, then median cash and folds with 300. Run in the background, one mode at a time (each run already uses 4 workers). Expected: every limit in Global Constraints holds; `covered` 0.75–0.85; `betterWeek` at least 0.95; each target met or its miss written down.
- [ ] **Step 8: Write** the report section: today, target and result for every row, the trials, and whether the star targets are met (which closes step 2).
- [ ] **Step 9: Commit** "Measure and tune the night (I411)".

---

### Task 5: New careers, saves and the booker's words

**Files:**
- Modify: `packages/web/src/scenarios.ts` (:122, :129, :306), `packages/web/src/save.ts` (:158 add `'0.72.0'`, :397), `packages/web/src/main.ts` (:2052–2057, :2322–2333, :2369–2370), `packages/web/src/report.ts` (`MatchLine`, `matchLine`, `ranLong`), `packages/engine/src/version.ts` (0.73.0)
- Create: `packages/web/src/night-words.ts`, `packages/web/test/night-words.test.ts`
- Test: `scenarios.test.ts`, `save.test.ts`, `moves.test.ts` (the `NEW_GAME` value), `report.test.ts`

**Interfaces — Produces:**
- `NEW_GAME.nightRules: 'night-v1'`, for the sandbox and Promotion Mode; written scenarios don't get it. A rebuild and a "play again" inherit it as they do `repeatRules`.
- `MatchLine.booked?: number` (only when it differs from `minutes`) and `MatchLine.night?: { turn: -1 | 0 | 1; cause?: NightCause }`. The size is never stored.
- `nightLine(m: Pick<MatchLine, 'minutes' | 'booked' | 'night' | 'broken'>): string | null`; `minutesText(m): string` (`'24 (booked 18)'` when 6 or more off, else `'24'`); `likelyMinutes(r: { low: number; high: number }): string`; `gambleLine(stip: StipulationKind | undefined): string | null`.

The booker's lines, exactly. Long and short mean 6 or more minutes off. An empty cell uses the first row.

| Cause | Long, good | Long, as expected | Long, flat | Short, good | Short, as expected | Short, flat | Near, good | Near, flat |
|---|---|---|---|---|---|---|---|---|
| none | It caught fire and kept going. | It ran long, but the match was what we expected. | It went long and dragged. | Short, and it tore the house down. | It ended early, but the match was what we expected. | It never got going. | Everything clicked. | It fell flat. |
| full | They had a full house with them and kept going. | A full house kept them going. | | Short, and it tore down a full house. | | | A full house lifted it. | |
| thin | | | It dragged in front of a thin house. | | They finished early in front of a thin house. | It never got going in front of a thin house. | | A thin house took the life out of it. |
| after | | | It dragged after the match before it. | | They had a hard act to follow and finished early. | It never got going after the match before it. | | They had a hard act to follow. |
| together | They worked well together and kept it going. | | | Short, and they worked well together throughout. | | | They worked well together all night. | |
| apart | | | It dragged, and they worked against each other. | | | It never got going. They worked against each other. | | They worked against each other, and it showed. |

`cut` always reads "The card ran long, so the main event was cut short." `likelyMinutes` reads "Likely 13–23 minutes". `gambleLine` reads "No DQ can go either way." and "A cage can go either way."

- [ ] **Step 1: Write the failing tests:** every filled cell above, `cut`, and one empty cell falling back; `nightLine` is null for an ordinary match, a broken finish and a line with neither field; `minutesText` at 5 and 6 minutes off; `rulesProblem({ nightRules: 'night-v1' })` is null and `'night-v2'` is refused; `NEW_GAME` carries the flag and a written scenario's world doesn't; `matchLine` stores no `night.stars`; `ranLong` reads the booked minutes (booked 30 and worked 16 is tired, booked 16 and worked 24 isn't); the Courier's text is the same with `booked` and `night` removed from every line.
- [ ] **Step 2: Run them** → FAIL. **Step 3: Implement.** **Step 4: Run** the five test files → PASS, and `pnpm typecheck` → exit 0.
- [ ] **Step 5: Commit** "New careers take the night rules (I411)".

---

### Task 6: The page

**Files:**
- Modify: `packages/web/src/main.ts` (`forecastBout` :663, the forecast nodes :14752–14769, `BoutWeek` and `boutReason` :17081–17128, the takeaway :17227, the results table :17663–17681, the show call :7408), `packages/web/src/show-plan.ts`, `packages/web/src/show-play.ts`, `packages/web/src/help-copy.ts` (`forecastHelp`), `packages/web/src/page.html` (the `ran-long` styles)
- Test: `packages/web/test/show-plan.test.ts` and `help-copy` tests; browser checks 765–771 in `packages/web/test-browser/smoke.cjs`

**Interfaces:**
- Consumes: Task 5's words, `BoutForecast.minutes`, `BoutForecastInput.bout`.
- Produces: `planShow(..., resultLine, note?: (m: MatchLine) => string | null)`; `ShowBout.note?: string`; `NOTE_MS = 1000`.

Decisions:
- **Editor:** under the forecast, `#bout-likely` shows `likelyMinutes`, on Easy and Normal. Hard hides it with the other forecast numbers. `#bout-gamble` shows `gambleLine` at every level.
- **Results:** the Min cell uses `minutesText`. The booker's line sits under the names as `div.note.night-line`, before the estimate line. The critic's column doesn't change.
- **The show:** a match with a line shows it after the result and holds `NOTE_MS` longer. The live region reads both.
- **Weekly review:** for a match that ran one night, `nightLine` comes after the broken-finish and booked-long reasons and before "Under the booker's read this once", and at every level. A match with no line keeps today's wording.
- **Tired notes, in careers with the rules:** "Booked long for this pair: they tired before the end, and the match paid for it."; in the review, "It was booked long for this pair…"; in the takeaway, "…was booked long." Other careers keep today's words.
- **Help card:** a section titled "How long a match runs": "The time you book is a plan. A good night can run longer and a flat one shorter. No DQ and cage matches swing the most."

- [ ] **Step 1: Write the browser checks first.** To get a known surprise, edit the saved report's match lines, as other result checks do.
  - **765:** the editor shows the likely range for an 18-minute booking and "A cage can go either way." for a cage; none for a draw; on Hard only the cage line.
  - **766:** a long, good, full-house match shows "24 (booked 18)", its line and unchanged critic stars; a down line stays beside high critic stars; an ordinary match shows only its minutes; a broken finish shows only its own note.
  - **767:** the show prints the line at the end of that match, holds it, and "Show results now" still works.
  - **768:** a cut main event shows the cut line; a draw on the same card shows its full time.
  - **769:** a career without the flag plays a week with every length as booked and no new text; a career with it gives the same week after a reload.
  - **770:** a one-night match's line replaces "Under the booker's read this once" in the weekly review; the Courier doesn't print it.
  - **771:** at 360 px wide, the longest line and "(booked 18)" fit without sideways scrolling.
- [ ] **Step 2: Run them to see them fail:** `python3 S0/mkzz.py packages/web/test-browser/smoke.cjs packages/web/test-browser/zz-night.cjs 765,766,767,768,769,770,771`, then run it with node → FAIL. Delete the scratch file after each use.
- [ ] **Step 3: Write the failing unit tests:** a noted result holds 3,500 ms and an ordinary one 2,500; the help section appears only with the rules.
- [ ] **Step 4: Implement.**
- [ ] **Step 5: Run** the unit tests and checks 765–771 → PASS. Take one screenshot of the results and one of the editor, and look at them.
- [ ] **Step 6: Commit** "The booker says how a match went (I411)".

---

### Task 7: The rest of the suite, docs and the final check

**Files:**
- Modify: `packages/web/test-browser/smoke.cjs` (checks that assume a match ran as booked), `docs/DECISIONS.md` (I411), `docs/BACKLOG.md` (123: step 5, and step 2 if its targets were met), `docs/INTERACTIONS.md` and `docs/CALIBRATION-REPORT.md` (regenerated), `docs/INTEGRATION-PLAN.md`

- [ ] **Step 1: Push the branch** and let CI run the whole suite. Expected: failures only in checks that compare minutes worked with minutes booked, or that depend on one seed's results.
- [ ] **Step 2: Fix each** by testing what the check is about, never by turning the rules off in a new career. A check about an old save keeps an old save.
- [ ] **Step 3: Write** I411 in `DECISIONS.md` (the rule, the final numbers, what the player sees, what changed for old saves: nothing) and update the backlog.
- [ ] **Step 4: Regenerate docs:** `pnpm gen:docs`, then `pnpm check:docs` → exit 0.
- [ ] **Step 5: Full check:** `S0/rot/fullcheck.sh` from the worktree → exit 0. Page size under 3 MiB.
- [ ] **Step 6: Commit and push.** Expected: CI 8 of 8.
