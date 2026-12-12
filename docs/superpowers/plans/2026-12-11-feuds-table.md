# Feuds: Declared or Grown, One Table Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A feud exists only when it's declared (by the owner or the booker) or grows past a heat line; the Feuds tab becomes the All feuds table, with Start a feud, Book this feud and everything else reached from a row.

**Architecture:**
- A new `feuds` rule set on `World` (`FeudRules`, version 1). Absent keeps today's rule and every older world's hashes.
- Under it, a new `rel/feuds.ts` wraps `heatWeek`: who has a feud, how it began, when it lapses, fades, is dropped or cools down. Declarations and drops ride on the week's cards (`WeekCards.feuds`), as premises do, so the decision log replays them.
- The booker declares his step-1 programs and drops his stale ones on his cards; the owner's declared feuds come first in his list.
- `sim feuds` sets the growth line and reports old rule against new; each storyline's goals get a `withFeuds` layer.
- The page: a pure `feud-table.ts` builds the rows, folds and Start-a-feud candidates; `main.ts` renders the tab as that table and wires Start, Book this feud, Change storyline / ending, Drop and Take it over through the cards.

**Tech Stack:** TypeScript, Vitest, the `sim` CLI harnesses (`packages/cli`), Playwright browser checks (`packages/web/test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-11-feuds-table-design.md` (approved 2026-12-11).

## Global Constraints

- The rules flag: `World.feuds?: FeudRules`, `interface FeudRules { readonly version: 1; readonly growHeat?: number }` (`growHeat` is the harness's sweep only; absent uses `FEUD_GROW_HEAT`). Absent keeps today's rule; a world without it must hash exactly as before (the falls pattern, D207).
- New games take the rules (page `NEW_GAME` gains `feuds: true`; every `start*` and `createDraftWorld` takes `opts.feuds`). Existing saves keep the old rule and their bars.
- Engine version **0.64.0**. `COMPATIBLE_ENGINES` gains `'0.63.0'` with the sentence "0.63.0's saves load as they are: 0.64.0 adds the feud rules (D209), which only a new game takes; a saved run keeps its programs and its bars."
- Module constants in `packages/engine/src/rel/feuds.ts`, **not** in `constants.json` (the constants hash holds): `FEUD_GROW_HEAT` (set in Task 4; start at 1.8), `FEUD_FADE = 0.85`, `FEUD_COOL_WEEKS = 8`, `FEUD_LAPSE_WEEKS = 3`.
- Unchanged: heat for a worked pair, `BLOWOFF_MIN_WEEKS` (4), `MAX_RUN` (10), `PROGRAMS_MAX` (3), `PROGRAMS_MIN` (2), finishes, and the booker's card-filling matches (step 2).
- Every owner decision rides on the week's cards (`WeekCards.feuds`, `WeekCards.premises`), so the decision log replays it; a rebuilt save reaches the same world.
- Determinism: the tick walks relationships in array order; a pair grown earlier in the walk counts as feuding for pairs later in it.
- House style D208: the screen is the game; help looks like help; a table holds values, not sentences. No chart in a row.
- Every new control works by keyboard and at 390px width.
- Docs: decision **D209**, implementation entry **I309**, report `docs/FEUDS-REPORT.md`.
- Every commit ends with the session trailer:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01NHnCSYJ5BGtXnXmPib5Zv2
  ```

## Review Focus

1. **A declared feud whose wrestler is injured, suspended or away**: the lapse count pauses that week (doesn't add, doesn't reset), and the feud survives a three-week layoff. Test in Task 1 (`paused week doesn't count toward the lapse`).
2. **A wrestler leaves mid-feud** (released, departed, retired): the feud ends `'left'` that week, the row moves to Ended, and the booker doesn't keep booking a ghost pair. Test in Task 2 (`a departure ends the feud`).
3. **An old save (no `feuds` rules) opens the new tab**: the table lists its programs, Start a feud lays out a script, Book this feud places the pair, nothing throws on a missing `how`/`feudEnd`. Test in Task 6 (`old-rule rows`) and the browser check in Task 10.
4. **Replay**: a run with owner declarations, drops and a premise on a declared-but-unbooked pair rebuilds from its decision log to the same hash. Test in Task 2 (`declarations replay to the same world`).
5. **Book this feud when the card is full, or the pair is already booked against others this week**: it asks which bout to replace (never silently overwrites a locked bout), and a pair already booked together isn't booked twice. Test in Task 8 (`full card asks`, `already booked together`).

---

### Task 1: The feud rule, pure (`rel/feuds.ts`)

**Files:**
- Create: `packages/engine/src/rel/feuds.ts`
- Modify: `packages/engine/src/model/types.ts` (Relationship ~590, WeekCards ~432), `packages/engine/src/model/world.ts` (~150, ~182), `packages/engine/src/index.ts` (exports)
- Test: `packages/engine/test/feuds.test.ts`

**Interfaces:**
- Produces (types, `model/types.ts`):
  - `Relationship.program: { startWeek: number; weeks: number; premise?: ProgramPremise; how?: 'declared' | 'grown'; by?: 'owner' | 'booker'; unbooked?: number } | null`
  - `type FeudEndReason = 'blowoff' | 'dropped' | 'lapsed' | 'faded' | 'left'`
  - `Relationship.feudEnd?: { readonly week: number; readonly reason: FeudEndReason }`
  - `interface FeudDeclaration { readonly a: string; readonly b: string; readonly by: 'owner' | 'booker' }`
  - `interface FeudDrop { readonly a: string; readonly b: string; readonly by: 'owner' | 'booker' }`
  - `WeekCards.feuds?: { readonly declare?: readonly FeudDeclaration[]; readonly drop?: readonly FeudDrop[] }`
  - `World.feuds?: FeudRules`; `interface FeudRules { readonly version: 1; readonly growHeat?: number }`
- Produces (`rel/feuds.ts`):
  - the four constants above;
  - `cooling(rel: Pick<Relationship, 'feudEnd'>, week: number): boolean` — true when `feudEnd.reason` is `'blowoff'` or `'dropped'` and `week - feudEnd.week < FEUD_COOL_WEEKS`;
  - `feudProblems(feuds: WeekCards['feuds'], rules: boolean, bouts: readonly { wrestlers: readonly [string, string] }[], ctx: FeudCtx): string[]` where `FeudCtx = { programOf(a, b): Relationship['program']; coolingOf(a, b): boolean; feuding(id): boolean; division(id): string | undefined }`;
  - `feudWeek(x: FeudWeekInput): FeudWeekResult` with `FeudWeekInput = { rel: Pick<Relationship, 'heat' | 'program' | 'storyAngleWeeksLeft' | 'feudEnd'>; week; record: PairWeek | null; staff; c: Constants; growHeat: number; opening?: ProgramPremise; declared?: 'owner' | 'booker'; dropped?: boolean; paused: boolean; feudingElsewhere: boolean }` and `FeudWeekResult = HeatWeekResult & { ended: FeudEndReason | null; grown: boolean; declaredNow: boolean }`.

- [ ] **Step 1: Write the failing tests** in `feuds.test.ts`, building `rel` literals by hand (a heat of `{ base, exponent }` with `heatValue` known) and `record` via a small `pairWeek(stars, opts)` helper in the test file:
  - `owner declaration opens a program with no match`: `declared: 'owner'`, `record: null` → `program` = `{ startWeek: week, weeks: 0, how: 'declared', by: 'owner', unbooked: 0 }`, `programStarted: true`.
  - `a declared feud's first worked week is built week 1`.
  - `a worked pair that isn't a feud gets heat but no program` when heat stays under `FEUD_GROW_HEAT` → `program: null`, `heat.exponent` equals `heatWeek`'s with `program: null` passed, `stale: false`, `grown: false`.
  - `heat crossing the line grows a feud`: before under, after at or over → `program.how === 'grown'`, `weeks: 1`, `grown: true`.
  - `heat already over the line doesn't grow one` (before ≥ line → `program: null`).
  - `a cooling pair doesn't grow` (`feudEnd: { week: week - 3, reason: 'blowoff' }`) and `feudingElsewhere` blocks growth.
  - `a declared feud apart three weeks lapses`: three `record: null` calls chained → `unbooked` 1, 2, then `ended: 'lapsed'`, `program: null`.
  - `paused week doesn't count toward the lapse`: `paused: true` with `record: null` keeps `unbooked` where it was.
  - `a grown feud fades under the line × FEUD_FADE` → `ended: 'faded'`.
  - `a grown feud apart decays but runs on while over the fade line`.
  - `a blowoff ends it 'blowoff'`; `dropped: true` ends it `'dropped'` with heat decayed as apart.
  - `the owner takes over a grown feud`: `declared: 'owner'` on a running `how: 'grown'` program keeps `startWeek`, `weeks` and premise, and sets `how: 'declared', by: 'owner', unbooked: 0`; `programStarted: false`.
  - `cooling` true at `week - 7`, false at `week - 8`; false after `'lapsed'`.
  - `feudProblems`: rules absent with feuds present → `['this world has no feud rules, so the cards can declare no feud']`; same wrestler twice; different divisions; pair already in a program declared by the owner, or any program for a booker declaration; a wrestler feuding with someone else, or named in two declarations; `by: 'booker'` declaration not booked against each other → problem; `by: 'owner'` unbooked → no problem; cooling pair by booker → problem, by owner → none; drop of a pair with no program → problem.

- [ ] **Step 2: Run** `pnpm -s vitest run packages/engine/test/feuds.test.ts` — Expected: FAIL, module not found.

- [ ] **Step 3: Implement** the types and `rel/feuds.ts`. `feudWeek` calls `heatWeek` and reshapes its result:
  - a feud (`rel.program` set, or `declared` this week): pass the program through; when not worked, keep the program (heatWeek returns `program: null` apart; restore `rel.program`) with `unbooked + 1` for a declared one unless `paused`; at `FEUD_LAPSE_WEEKS` end `'lapsed'`. Owner declaration with no match: the program opens at `weeks: 0`, with `opening` as its premise.
  - not a feud: call `heatWeek` with `program: null` and drop the program it returns (`stale: false`); grow when `heatValue(base, before) < FEUD_GROW_HEAT <= heatValue(base, after)`, not cooling, not `feudingElsewhere`.
  - a grown feud: `ended: 'faded'` when its heat after the week is under `FEUD_GROW_HEAT * FEUD_FADE`.
  - `programEnded: 'apart'` is never returned under the rules; `ended` carries the reason.

- [ ] **Step 4: Run** the same command — Expected: PASS. Then `pnpm -s tsc -p packages/engine --noEmit` — Expected: no errors.

- [ ] **Step 5: Commit** "Engine: the feud rule, declared or grown (pure)".

### Task 2: The feud rule in the week (`sim/tick.ts`)

**Files:**
- Modify: `packages/engine/src/sim/tick.ts` (~805–818 active pairs, ~855–870 `checkCards`, ~947 cards, ~949–961 premise opening, ~1351–1390 heat loop), `packages/engine/src/rel/premise.ts` (`premiseProblems` takes the declared pairs)
- Test: `packages/engine/test/feuds-tick.test.ts`

**Interfaces:**
- Consumes: Task 1's types, `feudWeek`, `feudProblems`, `cooling`.
- Produces: events `program_start { key, how, by?, premise? }`, `program_end { key, reason: FeudEndReason | 'apart', weeks }`; `Relationship.feudEnd` written on every end under the rules; `premiseProblems(premises, rules, bouts, programOf, declared?: ReadonlySet<string>)` (a pair key in `declared` passes the "booked against each other" test).

- [ ] **Step 1: Write the failing tests.** World from `createDraftWorld(generateDraftPool(id(seed), c), officeDraft(pool, 'booker'), c, { halls: true, admission: true, finishes: true })` then `{ ...world, feuds: { version: 1 } }`; step with the booker's cards plus a hand-added `feuds` block:
  - `an owner declaration opens the program that week` (pair not booked) and emits `program_start` with `how: 'declared', by: 'owner'`.
  - `a pair that meets once is not a feud` (booked together, no declaration, low heat → `program === null` after the week).
  - `a drop ends it and the pair cools` → `feudEnd.reason === 'dropped'`; a booker declaration of that pair next week is refused by `checkCards`.
  - `a departure ends the feud`: release one wrestler (the existing release path in tests, or set his status to `'released'` in the world) → after the week, `program === null`, `feudEnd.reason === 'left'`, `program_end` with `reason: 'left'`.
  - `a premise can open on a declared, unbooked pair` under premise rules.
  - `declarations replay to the same world`: run 6 weeks with an owner declaration in week 2 and a drop in week 5 through the decision log, rebuild by replay (the replay helper the save tests use), compare `worldHash`.
  - `a world without the rules hashes as before`: 10 weeks of a world without `feuds` give the same hash as on main (pin the hash value in the test, read from main's build before the change).

- [ ] **Step 2: Run** `pnpm -s vitest run packages/engine/test/feuds-tick.test.ts` — Expected: FAIL (the rules are ignored).

- [ ] **Step 3: Implement.** Under `world.feuds` only:
  - `checkCards` runs `feudProblems` beside `premiseProblems`, passing the declared pair keys to `premiseProblems`.
  - `cards` keeps `proposed.feuds` (as `premises`).
  - Before the heat loop: drops and declarations by pair key; a `feuding` set from running programs after drops; for every relationship with a program where either wrestler is no longer employed, end it `'left'` (they're outside `active`).
  - In the heat loop, call `feudWeek` instead of `heatWeek` (`growHeat` = `world.feuds.growHeat ?? FEUD_GROW_HEAT`), with `paused` = either wrestler's status is `'suspended'` or `'away'`; add a grown pair to `feuding`.
  - On growth with premise rules and no premise named on the cards, open the booker's premise: extract the `subject` closure at ~955 into `premiseSubject(entry: BookerRosterEntry): PremiseSubject` and call `bookerPremise` with the in-use counts.
  - Write `feudEnd` on every end; emit `program_end` with the reason; keep the `blowoff` event.
  - Without the rules, the loop is unchanged line for line.

- [ ] **Step 4: Run** the test file — Expected: PASS. Then `pnpm -s vitest run packages/engine` — Expected: all pass (existing hashes unchanged).

- [ ] **Step 5: Commit** "Engine: declared, grown, lapsed, dropped and left feuds in the week".

### Task 3: The booker under the rules (`ai/booker.ts`)

**Files:**
- Modify: `packages/engine/src/ai/booker.ts` (`runningPrograms` 353, step 1 at 88–112, premise pick 115–138, return at 295), `packages/engine/src/ai/view.ts` (~255: pairs carry `feudEnd`; view gains `feuds: boolean`)
- Test: `packages/engine/test/feuds-booker.test.ts`

**Interfaces:**
- Consumes: Task 1's `cooling`, program `how`/`by`.
- Produces: under `view.feuds`, `greedyBooker` returns `feuds: { declare: FeudDeclaration[] (by 'booker'), drop: FeudDrop[] (by 'booker') }` when non-empty; `runningPrograms(view, c)` lists owner-declared programs first.

- [ ] **Step 1: Write the failing tests** with `syntheticBookerView` (booker.ts:400) plus `feuds: true`:
  - `owner feuds come first and count toward the cap`: 3 owner-declared + 1 hotter grown → programs are the 3 owner pairs, the grown one is not kept, no new starts.
  - `owner feuds aren't dropped at MAX_RUN`; `his own feud past MAX_RUN not due a blowoff is dropped` → in `feuds.drop` with `by: 'booker'`.
  - `new starts are declared`: with no programs, each new start is in `feuds.declare` with `by: 'booker'` and booked against each other on the loop card.
  - `new starts skip cooling pairs and feuding wrestlers`.
  - `a grown feud he keeps stays grown` (no declaration for it).
  - `without the rules nothing changes`: the existing booker snapshot tests stay green (run in Step 4).

- [ ] **Step 2: Run** `pnpm -s vitest run packages/engine/test/feuds-booker.test.ts` — Expected: FAIL.

- [ ] **Step 3: Implement** in `greedyBooker` and `runningPrograms`, gated on `view.feuds`. The premise pick (115–138) runs for his declared starts as today (`p.weeks === 0`).

- [ ] **Step 4: Run** the file, then `pnpm -s vitest run packages/engine` — Expected: PASS, all.

- [ ] **Step 5: Commit** "Booker: declares his programs, drops his stale ones, owner feuds first".

### Task 4: `sim feuds`, the report and the growth line

**Files:**
- Create: `packages/cli/src/feuds-harness.ts` (template: `finishes-harness.ts`), `docs/FEUDS-REPORT.md`
- Modify: `packages/cli/src/sim.ts` (subcommand `feuds`, flags `--feuds on|off`, `--grow <n>` (sets `world.feuds.growHeat`), `--seeds <n>`), `packages/engine/src/rel/feuds.ts` (the line)
- Test: `packages/cli/test/feuds-harness.test.ts`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces: the final `FEUD_GROW_HEAT` value; `FEUDS-REPORT.md`.

- [ ] **Step 1: Write the failing test**: `runFeudsHarness({ seeds: 2, weeks: 12, feuds: 'on' })` returns rows with `runningPerWeek`, `starts`, `declared`, `grown`, `blowoffs`, `heatAtBlowoff`; `feuds: 'off'` counts program starts under today's rule.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/cli/test/feuds-harness.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** the harness: `newGame(seed, c, on)` via `createDraftWorld` with all rules, 52 weeks, counting events; CSV and report like the finishes harness. Measures: running feuds per week, starts per season (declared, grown), blowoffs per season, heat at blowoff; R0 = the new rule with growth off (`--grow 99`); old rule's step-1 starts as the target; a sweep of the line over 1.4–2.4 by 0.1; matches-to-grow for a median-base pair working 3★ matches in a row.
- [ ] **Step 4: Run** `pnpm -s sim feuds --seeds 40` and the sweep. Pick the line: total starts per season within ±15% of the old rule's step-1 starts; if three good matches and that rate disagree, the rate wins and the report says how many matches it takes. Set `FEUD_GROW_HEAT`; write the report (old vs new table, sweep, the pick and why). Expected: the test passes and the report names the line.
- [ ] **Step 5: Commit** "sim feuds: the growth line from the harness (FEUDS-REPORT)".

### Task 5: New games take the rules; goals retuned; 0.64.0

**Files:**
- Modify: `packages/engine/src/play/scenario.ts` (`barsOf` 74, every `start*` and its opts, each scenario's `withFeuds` layer), `packages/engine/src/rel/feuds.ts` (`withFeuds(world): World`), `packages/engine/package.json` + version constant (0.64.0), `packages/web/src/scenarios.ts:113`, `packages/web/src/main.ts` (1273–1294 rebuild rules, 1507–1508 `RunRules`/`rulesOf`), `packages/web/src/save.ts` (107, 283)
- Test: `packages/engine/test/scenario-bars.test.ts`, `packages/web/test/save.test.ts`

**Interfaces:**
- Produces: `withFeuds(world: World): World` (sets `feuds: { version: 1 }`); `opts.feuds?: boolean` on every start; `barsOf` applies `x.withFeuds` after `withFinishes` when `world.feuds`; `RunRules.feuds`.

- [ ] **Step 1: Write the failing tests**: `a new game with feuds: true has the rules`; `barsOf applies withFeuds only with the rules`; save: a 0.63.0 save loads without a rebuild; a save with `rules.feuds` checks it as `v1`.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/engine/test/scenario-bars.test.ts packages/web/test/save.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement**, then retune each written scenario's goals to its old win rate under the new rule, the way falls T6 did (commits 13f5169 and a4c765f: the scenario harness `--feuds on|off`, the bars that moved go in `withFeuds`).
- [ ] **Step 4: Run** the tests, then `pnpm -s check` — Expected: PASS.
- [ ] **Step 5: Commit** "New games take the feud rules; storyline goals retuned (0.64.0)".

### Task 6: The table, pure (`web/src/feud-table.ts`)

**Files:**
- Create: `packages/web/src/feud-table.ts`
- Test: `packages/web/test/feud-table.test.ts`

**Interfaces:**
- Consumes: Relationship/program types; `FeudScript` (plans.ts:262).
- Produces:
  - `type FeudOrigin = 'owner' | 'booker' | 'grown' | 'program'` (`'program'` = old rule); `feudOrigin(program): FeudOrigin`.
  - `type FeudFilter = 'now' | 'december' | 'stale' | 'booked' | 'ended'`.
  - `endedPairs(rels, week): Array<{ a; b; week; reason: FeudEndReason }>` — `feudEnd.week >= week - FEUD_COOL_WEEKS`, newest first.
  - `startCandidates(input: { roster: Array<{ id; division; available: boolean }>; rels; week; legal(a, b): boolean }): Array<{ a; b }>` — legal pairs, both available, same division, neither feuding, not already a program; cooling pairs included (the owner may declare them) with `cooling: true`.
  - `foldLines(x: { script?: FeudScript; week: number; ahead: number; name(id): string; end: number | null }): string[]` — the next `ahead` (3) weeks' beats as "Wk 28 Kane wins dirty", the end week as "Wk 30 payoff".
  - `offScriptWeek(script, week, stray: boolean): number | null` — the week to flag: this week when the cards stray, or the script's `settled.week` when `state === 'missed'`.
  - `labelsOf(key, tags: { hottest?: string; paper?: string; eligible: Set<string> }): string[]` — "Hottest feud", "Best match on paper", "Eligible for a payoff".

- [ ] **Step 1: Write the failing tests**, one per function, including `old-rule rows`: programs without `how` give `'program'`; `endedPairs` on relationships without `feudEnd` gives `[]`.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/web/test/feud-table.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** "Page: the feud table's rows, folds and candidates (pure)".

### Task 7: The Feuds tab is the table

**Files:**
- Modify: `packages/web/src/main.ts` (`viewPanel` 4336–4345; `feudsBoard` 4931–4957; `feudRows` 4874–4912; `feudsFile` 4965–5030 goes; This week's panel gets `bidsPanel`, `headlinerPanel` and its scenario panels, the Classic strip, `#three-questions`; cross-links at 6296, 9757, 7334, 6542, 6922, 7270 re-pointed), `packages/web/src/save.ts` (`Save.feudDesk`, validated like `premiseDesk`, logged per week), `packages/web/src/page.html` (styles for the fold and the pinned action column)
- Remove: `feudPlanner` (3617–3659), `feudBooker` and its `fb*` helpers (3670–4225) except what Task 8 and the fold reuse (`routeLabel`, `routeReason`, `routePick`, `defaultBeats`, `addScript`, `setRoute`, `pairFit`), `scriptView`/`routeRow`/`weekDetail`/`weekMap`, `feudTimeline`, `feudPlan`, the quick chips, the inline "Ended last week" note (kept only under the old rule).
- Test: browser checks in Task 10; unit tests stay green.

**Interfaces:**
- Consumes: Task 6.
- Produces: DOM ids — `#feuds-board` (unchanged), `#feuds-board-chip-ended`, `#feud-row-${a}-${b}` (the row), `#feud-fold-${a}-${b}`, `#feud-book-${a}-${b}` (Book this feud), `#feud-route-${a}-${b}-${route}`, `#feud-end-${a}-${b}`, `#feud-drop-${a}-${b}`, `#feud-take-${a}-${b}` (Take it over), `#feud-start` (Start a feud), `#feud-start-table`, `#feud-start-pick-${a}-${b}`, `#feud-start-go` (Start this feud). Page state `feudDesk: { declare: FeudDeclaration[]; drop: FeudDrop[] }` in `Save.feudDesk`, merged into the cards the way `withDesk` merges premises.

- [ ] **Step 1:** In `viewPanel`'s `'feuds'` branch, render only `boxed('feuds-board-panel', feudsBoard())`. Move the goal panels and the Classic strip to This week.
- [ ] **Step 2:** `feudsBoard`: Start a feud above the table; the Ended chip (rules only); the tags as labels in the Feud cell (`labelsOf`); a pinned action column with Book this feud (Task 8 wires it; disabled with "Book it when this week's cards are open" off a cards step); the row fold (click the Feud cell or Enter on the row) with the storyline, `foldLines`, the booker's call (`fbBookerEnd`'s sentence, kept), the last result with Open bout, and actions: Change storyline (route buttons, his pick marked, `routeReason`), Change ending (big shows from `endOptions`), Drop. A grown or booker-declared feud's fold shows the booker's call and Take it over.
- [ ] **Step 3:** Start a feud: the same `simTable` with `startCandidates` rows — pair cell, current heat, forecast stars for their first match, style fit (`pairFit`), Start. Start opens storyline, ending, premise (under premise rules) and Start this feud: under the rules it adds `{ a, b, by: 'owner' }` to `feudDesk.declare` and stores the script (`addScript` with the route); under the old rule it only stores the script.
- [ ] **Step 4:** Drop: under the rules it adds to `feudDesk.drop` and drops the script (`dropScriptOf`); under the old rule it drops the script and pins nothing. Take it over stores a script on the running feud (and an owner declaration, which makes it declared by the owner from this week). A declared feud replaces a Keep pin for its pair and its ending replaces End: pinning Keep or End on a feud with a script is not offered (planDialog shows Protect and Clean win only).
- [ ] **Step 5:** Run `pnpm -s tsc -p packages/web --noEmit`, `pnpm -s vitest run packages/web`, `pnpm -s build:web` — Expected: clean. Commit "Feuds tab: the table, Start a feud, the row's storyline, ending and Drop".

### Task 8: Book this feud, and the same row elsewhere

**Files:**
- Modify: `packages/web/src/main.ts` (`placePair` 6139, `bookPair` 6134, `headlinerPanel` 6327–6386)
- Create: `packages/web/src/book-feud.ts` (pure)
- Test: `packages/web/test/book-feud.test.ts`

**Interfaces:**
- Produces: `bookFeudSlot(cards: WeekCards, pair: [string, string], beat: ScriptBeat | null, big: boolean): { kind: 'placed'; cards: WeekCards; boutId: string } | { kind: 'ask'; bouts: Array<{ id: string; wrestlers: [string, string]; locked: boolean }> } | { kind: 'booked'; boutId: string }`.

- [ ] **Step 1: Write the failing tests**: `places into the next open bout with the beat locked` (`plannedWinner`, `finish`, `locked: true`); `the big card on the plan's big-show week`; `no beat leaves winner and finish to the booker`; `full card asks` (returns the bouts, locked ones flagged); `already booked together` returns `'booked'` with that bout.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/web/test/book-feud.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** `bookFeudSlot`; wire `#feud-book-*` to it, then open the bout in the builder (`view='week'`, `focusAfter='step-winner'`). On `'ask'`, show the replace-which list in the shared row format (`#feud-replace-${boutId}`); a locked bout asks for confirmation. The December shortlist renders its candidates in the shared row (pair cell, heat bar, built bar, status) with its existing actions.
- [ ] **Step 4: Run** the tests and `pnpm -s tsc -p packages/web --noEmit` — Expected: PASS.
- [ ] **Step 5: Commit** "Book this feud: the next open bout, the week's beat locked; the shared row".

### Task 9: Off script and Re-plan from here

**Files:**
- Modify: `packages/web/src/plans.ts` (`PlanFix` gains `replan?: { script: string; week: number; beat: ScriptBeat }`; `scriptConflicts` at 324 adds it beside Book it as scripted; new `replanScript`), `packages/web/src/main.ts` (`applyPlanFix` 6050; the row flag; the builder's flag)
- Test: `packages/web/test/plans.test.ts`

**Interfaces:**
- Produces: `replanScript(s: FeudScript, week: number, booked: ScriptBeat, later: Record<string, ScriptBeat>): FeudScript` — keeps beats before `week`, sets `week` to `booked`, replaces the rest with `later`.

- [ ] **Step 1: Write the failing tests**: `a stray offers Re-plan from here` (the conflict's fixes include `replan` with the booked bout's winner and finish); `replanScript keeps earlier weeks and the end`.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/web/test/plans.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement**; `applyPlanFix` computes `later` with `defaultBeats(a, b, week + 1, s.end, s.route)`. The row shows "⚑ Week N off script" from `offScriptWeek`; the builder shows the same line on the bout.
- [ ] **Step 4: Run** — Expected: PASS.
- [ ] **Step 5: Commit** "Off script: the flag and Re-plan from here".

### Task 10: Browser checks, docs, ship

**Files:**
- Modify: `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md` (D209), the implementation log (I309), `docs/BACKLOG.md`, `docs/FEUD-PLAN.md` (a line that D209 replaces the planner)
- Test: the full browser suite

- [ ] **Step 1: Retire or rewrite** the checks that hit removed panels: 7, 46, 47, 51, 64, 84, 85, 86, 91, 102 (planner and Book a feud panel) rewrite against Start a feud and the row fold where their behavior still exists (route choice, premise pick, ending, stray fix), else retire with a note; 24, 30, 31, 34, 39–41, 53, 89, 121 move their Running-feuds selectors to the table or This week; 42, 44, 48, 50, 77 follow the shortlist's new row; 116 moves premises to Start a feud. Pins at `#pin-*` move to the row fold.
- [ ] **Step 2: Add a new check** "Feuds: declared or grown, one table": a new game; Start a feud from the table (pick a pair, storyline, ending, Start this feud); the row shows declared; Book this feud places it locked; run the week; the fold shows next weeks; Drop moves it to Ended; an old-rule save (a 0.63.0 fixture) opens the tab with rows and no page errors; 390px: no horizontal overflow on the tab.
- [ ] **Step 3: Run** the suite in three shards from `packages/web/test-browser` (`wrapsub.py smoke.cjs … all k/3`) — Expected: every check ok, no page errors.
- [ ] **Step 4: Docs**: D209 (the rule, the page, the calls in the spec's "My calls"), I309 (what was built, the line from the report), backlog updated; `pnpm -s check` — Expected: exit 0.
- [ ] **Step 5: Commit** "Browser checks and docs for the feud rules (D209, I309)", then final review, merge, build and publish per the executing-plans skill.
