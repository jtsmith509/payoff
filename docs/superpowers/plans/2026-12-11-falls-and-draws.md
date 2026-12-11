# Falls, Draws and Stipulations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put time-limit draws, two-out-of-three falls (with a booked fall score) and the other three stipulations on the card, through the booker and the card builder, under a new versioned rule set that every new game takes.

**Architecture:**
- A new `finishes` rule set on `World`. Absent means exactly today's behavior.
- Under it, `sim/stipulation.ts` gains four things: the fall score, falls on any card, falls that don't fade on the loop, and a paced time factor for falls matches and draws.
- A new booker pass (`ai/finishes.ts`) books draws, falls and stipulations after `boutIdeas` picks each bout.
- The page gains a Stipulation step, a draw row and the fall score, and words results everywhere.
- Each storyline's goals get a `withFinishes` layer, retuned by its harness.

**Tech Stack:** TypeScript, Vitest, the `sim` CLI harnesses (`packages/cli`), Playwright browser checks (`packages/web/test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-11-falls-and-draws-design.md` (approved 2026-12-11).

## Global Constraints

- The rule set: `World.finishes?: FinishRules`, where `FinishRules = { readonly version: 1 }`.
  - Absent keeps every older world's hashes and every replay.
  - Every new game, including the sandbox and all six storylines, starts with `{ version: 1 }`.
- **Engine version:** `0.63.0`. Add `'0.62.1'` to `COMPATIBLE_ENGINES` (`packages/web/src/save.ts:107`).
- **The fall score:** `MatchBooking.falls?: FallScore`, where `FallScore = '2-1' | '2-0' | '1-1'`.
  - Allowed only with `stip: 'falls'`. `'1-1'` if and only if `finish === 'draw'`.
  - Absent on a falls booking reads as `'2-1'`, or `'1-1'` for a draw.
- **Numbers stay in `sim/stipulation.ts`, not the constants,** so the constants hash holds. Starting values:
  - `SWEEP_TRANSFER = 1.25`, `SWEEP_STARS = 0.97`;
  - `PACED_PAST = 3` (minutes past stamina count at a third);
  - draw time limits `[20, 30]` on any card and `[45, 60]` on big shows and the Classic.
- **Booker targets** (`sim finishes`, under the rules):
  - draws 7–11% of all bouts;
  - falls on 40–60% of main events;
  - within falls, 2–1 60–74%, 2–0 20–32%, 1–1 4–8%;
  - no-DQ, cage and loser-leaves-town on blowoffs at big shows and the Classic only;
  - about one title match in eight a draw, on big shows.
- **Determinism:** the first fall is a hash of `(bout id, week)`, never the RNG. The booker's new pass draws its choices from a hash of `(seed, week, bout id)`, so the RNG stream is unchanged.
- **Old saves:** without the rules, the builder shows no Stipulation step and no draw.
- **Hard** shows facts and no projections. **The routine week** is no longer to book unless a step is opened.
- **Every commit ends with the session trailer.** No model names in code, commits or docs.

## Review Focus

1. **A falls main event or a draw on a short loop card.** The booker must never produce a card `validateCards` rejects. A territory that can't be set up is backlog 50 again. *(Task 2: a sweep of setup over seeds 1–3000 under the rules.)*
2. **An owner's edit that breaks a stipulation's rule.** Examples: shortening a falls bout below 20 minutes, picking DQ in a cage, or turning a falls bout into a draw. The builder must clear or disable the bad combination, never submit it. *(Task 4: unit tests on the builder's step state.)*
3. **A falls match whose score is lost before the bell.** The score goes to a substitute, a refusal's DQ, a broken finish or a vacant title's crowning. The result text must never say "a fall apiece" or "straight falls" for a match that didn't book or keep the score. *(Tasks 1 and 5.)*
4. **A 0.62.1 save rebuilt on 0.63.0** must replay to the identical world, with no draws or stipulations booked by the booker. *(Task 1: a replay test on a 0.62.1 fixture.)*
5. **Loser leaves town on the champion or the planned December headliner.** The booker never books it there, and the owner gets the warning. *(Tasks 2 and 4.)*

---

### Task 1: The rules in the engine

**Files:**
- Modify: `packages/engine/src/model/world.ts` (the `finishes` field, beside `admission` ~line 144)
- Modify: `packages/engine/src/model/types.ts:374-395` (`MatchBooking.falls`), `:449-470` (`MatchOutcome.falls`), `~:607` (`Meeting.falls`)
- Modify: `packages/engine/src/sim/stipulation.ts` (types, validation, effects)
- Modify: `packages/engine/src/match/quality.ts:164` (`fTime` paced option), `:195` caller
- Modify: `packages/engine/src/match/resolve.ts:112` (stars), `packages/engine/src/sim/tick.ts`:
  - `:990` freshness;
  - `:1186–1250` result and event;
  - `:1376` meetings;
  - `:1386–1396` last-run;
  - `:1398–1420` Star Power;
  - `:1967` validation.
- Modify: `packages/engine/src/sim/refusal.ts:82` (`changeFinish`), `packages/engine/src/sim/title.ts:163` (`crowningFinish`)
- Modify: `packages/engine/src/dev/ratings.ts:184-195` (sweep transfer)
- Modify: every `start*` in `packages/engine/src/play/scenario.ts` and `createDraftWorld` to accept `finishes?: boolean`
- Modify: `packages/engine/src/version.ts` (0.63.0), `packages/web/src/save.ts:107`
- Test: `packages/engine/test/finishes.test.ts` (new)

**Interfaces:**
- Produces:
  - `type FallScore = '2-1' | '2-0' | '1-1'`;
  - `interface FinishRules { readonly version: 1 }`;
  - `fallScoreOf(m: Pick<MatchBooking,'stip'|'finish'|'falls'>): FallScore | null` (null when not a falls match);
  - `firstFallOf(boutId: string, week: number, m: MatchBooking): string | null` (the wrestler who took the first fall; null when no falls score);
  - `pacedMatch(m: Pick<MatchBooking,'stip'|'finish'>, rules: FinishRules | undefined): boolean`;
  - `drawLimits(kind: CardKind): readonly number[]`;
  - `stipulationProblems(m, kind, champion, rules?: FinishRules)`, with the new last parameter;
  - `MatchOutcome.falls?: FallScore` and `Meeting.falls?: FallScore`;
  - the `match_result` event's actual and `booked` both carry `falls`;
  - `opts.finishes?: boolean` on every start.

- [ ] **Step 1: Write the failing tests** in `finishes.test.ts`:
  - `stipulationProblems` without the rules rejects `falls` on a loop card; with `{version:1}` it accepts it. `cage` on a loop card is rejected either way.
  - `falls` without `stip:'falls'`, `'1-1'` with a non-draw, and `'2-0'` with a draw are each one problem.
  - `fallScoreOf({stip:'falls',finish:'clean'})` is `'2-1'`; `{stip:'falls',finish:'draw'}` gives `'1-1'`; without a stip it's `null`.
  - `fTime(60, 'main', 90, undefined, true)` is at least `fTime(20, 'main', 90)`. `fTime(60,'main',30,undefined,true)` is below `0.5 × fTime(20,'main',30)`. With `paced` false, both are unchanged from today.
  - A 2–0 clean win's Star Power transfer is `SWEEP_TRANSFER ×` the 2–1 one's, and its stars are `SWEEP_STARS ×`.
  - Under the rules, falls run in each of the last four weeks on loop cards still gives the 2–1 stars lift in full, and no appeal lift on a loop card. On a big show, the appeal lift fades only with big-show uses.
  - `changeFinish` to DQ keeps `'2-0'` and turns `'1-1'` into `'2-1'` for the booked winner. `crowningFinish` turns `'1-1'` into `'2-1'`. `withoutStip` drops `falls`. A broken finish's outcome has no `falls`.
  - `firstFallOf` is stable for the same `(id, week)`, and is the winner for `'2-0'`. Running a season with it called leaves the world's RNG state equal to a run without it.
  - **(Review Focus 4)** A 0.62.1 fixture save replays on this engine to the same world hash, with no `finishes` field.

- [ ] **Step 2: Run and see them fail.** Run `pnpm -s vitest run packages/engine/test/finishes.test.ts`. Expected: FAIL (missing exports and fields).

- [ ] **Step 3: Implement.**
  - The types and field, and the validation (falls on a loop card only under the rules).
  - `fTime(minutes, label, meanPhysicality, range?, paced = false)`: when `paced`, the stamina term is `exp(−(t − stamina)/(10 × PACED_PAST))`. The resolver passes `pacedMatch(m, world.finishes)` (true for `stip:'falls'` or `finish:'draw'` under the rules).
  - The sweep's stars and transfer.
  - Falls freshness under the rules: count only big-show uses, and apply no appeal lift on a loop card.
  - Carry `falls` through the outcome, meeting, week record and event.
  - The refusal, crowning and substitute rules above.
  - The `finishes` option on every start, setting `world.finishes = { version: 1 }`.
  - Bump to 0.63.0 with a note.

- [ ] **Step 4: Run the tests and the whole repo.** Run `pnpm -s vitest run` and `pnpm -s typecheck`. Expected: all green. Every existing world hash is unchanged.

- [ ] **Step 5: Commit** with the message "Engine: the finishes rules — fall score, falls on any card, paced matches (0.63.0)".

### Task 2: The booker's finishes pass

**Files:**
- Create: `packages/engine/src/ai/finishes.ts`
- Modify: `packages/engine/src/ai/booker.ts:236-264` (call the pass after the ideas and before the title pass), `:297` (`fitToShow` never trims a draw)
- Modify: `packages/engine/src/ai/judgment.ts:26-38` (new why-codes)
- Modify: `packages/engine/src/ai/assist.ts` (`suggestBout` applies the same pass for one bout)
- Test: `packages/engine/test/finishes-booker.test.ts` (new)

**Interfaces:**
- Consumes: Task 1's `FallScore`, `drawLimits`, `stipulationProblems(…, rules)`, and `pacedMatch`.
- Produces: `finishesPass(view: BookerView, kind: CardKind, matches: readonly MatchBooking[], ideas: readonly BoutIdea[], c: Constants, rules: FinishRules | undefined): { matches: MatchBooking[]; why: Readonly<Record<string, IdeaWhyCode>> }`. It returns the matches unchanged when `rules` is undefined. It also produces these new `IdeaWhyCode`s:
  - `'draw_even'`: keeps two evenly matched men even;
  - `'draw_equal'`: makes the challenger the champion's equal;
  - `'draw_rematch'`: sells the rematch;
  - `'falls_main'`: falls as the main event's format;
  - `'falls_sweep'`: put him over in straight falls;
  - `'stip_blowoff'`: a stipulation to end the feud.

- [ ] **Step 1: Write the failing tests.**
  - Without the rules, `greedyBooker` books byte-for-byte as today (compare against a recorded card for seed 1, weeks 1–10).
  - With them, over seeds 1–20 and 52 weeks, draws are 7–11% of bouts. No draw is a blowoff or under 20 minutes. A 45- or 60-minute draw appears only on a big show or the Classic.
  - Every `stip` other than `falls` is on a blowoff at a big show or the Classic.
  - No loser-leaves-town match involves the champion without the title, or the planned December headliner.
  - Every booked card passes `stipulationProblems` and `validateCards`.
  - `fitToShow` on an over-length card with a 30-minute draw trims other bouts, and leaves the draw at 30.
  - **(Review Focus 1)** Setup succeeds on seeds 1–3000 for Road to December and for a new sandbox under the rules, with no rejected card.

- [ ] **Step 2: Run and see them fail.** Run `pnpm -s vitest run packages/engine/test/finishes-booker.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `finishesPass`.**
  - Choices come from a hash of `(view.seed, week, match id)`, not the RNG.
  - **Draws:**
    - on an undercard build bout between two men within a close Star Power band, at a 20 or 30-minute limit the pair's stamina carries;
    - on a big show's title match, a 45 or 60-minute limit when the pair's stamina carries it (about one in eight).
  - **Falls:** on the main event when it's 20 minutes or more, about half the time. The score comes from the idea:
    - a `settle_*` or over idea becomes a 2–0 sweep at about 27%;
    - an even build becomes 1–1;
    - anything else is 2–1.
  - **Other stipulations:** only on a blowoff at a big show or the Classic, preferring the freshest, as D150 says.
  - **Reasons:** each choice records its why-code.
  - **`fitToShow`:** skip draws when trimming. If the card still can't fit, the pass turns the draw back into the idea's finish.

- [ ] **Step 4: Run the tests and the whole repo.** Run `pnpm -s vitest run`. Expected: green.

- [ ] **Step 5: Commit** with the message "Booker: draws, falls and stipulations with historical habits".

### Task 3: Measure and set the numbers (`sim finishes`)

**Files:**
- Create: `packages/cli/src/finishes-harness.ts`
- Modify: `packages/cli/src/sim.ts` (the `finishes` subcommand; a `--finishes on|off` switch on every scenario harness, as `--moves` at `:133`)
- Create: `docs/FINISHES-REPORT.md`

**Interfaces:**
- Consumes: Tasks 1–2.
- Produces: `sim finishes --seeds 1-100 [--out out/finishes]`. It writes the booker's mix and the effects table, paired on and off.

- [ ] **Step 1: Write the harness.** Over the seeds, under the rules:
  - the booker's mix against the Global Constraints' targets;
  - paired on and off, the same seeds: gate per show, mean stars, the 5★ rate, the Star Power spread, feud heat at blowoff, and the fold rate;
  - the paced check: for pairs of mean physicality ≥ 80 and ≤ 40, the 60-minute draw's rating against their single-fall 20-minute bout.

- [ ] **Step 2: Run it.** Run `pnpm -s sim finishes --seeds 1-100 --out $S/out/finishes`. Expected:
  - every mix inside its band;
  - the paced check passes: high-stamina pairs are at least equal, and low-stamina pairs are below;
  - the 5★ rate stays in its 10–25% target band.

  If a band misses, adjust only `ai/finishes.ts` weights and the `stipulation.ts` starting values, and re-run. Record each change and its reason in `docs/FINISHES-REPORT.md`.

- [ ] **Step 3: Write the report.** Fill `docs/FINISHES-REPORT.md` with the mix, the paired effects and the paced check, with the owner's Iowa figures beside them. Rerun the 30-year calibration (the command in `docs/CALIBRATION-REPORT.md`'s header) under the rules, and record it.

- [ ] **Step 4: Run the repo checks.** Run `pnpm -s vitest run && pnpm -s check`. Expected: green.

- [ ] **Step 5: Commit** with the message "Harness: sim finishes; the booker's mix and the paced matches measured".

### Task 4: The card builder

**Files:**
- Modify: `packages/web/src/main.ts`:
  - `boutSteps` (`:8870-8966`): the Stipulation step, the finish table's draw row, the fall score, and draw minutes;
  - `FINISH_WORDS` (`:1042`);
  - the editor's finish list (`:8545`) and the feud script's (`:4238`).
- Modify: `packages/web/src/save.ts:173` (`slotOk` accepts `draw`, `stip`, `falls`), `:204-209` (`cardOk` checks `stip` and `falls` shapes)
- Modify: `packages/engine/src/ai/warnings.ts:32` (two warnings: a stale stipulation, and loser leaves town on the planned December headliner)
- Modify: `packages/web/src/scenarios.ts:111` and every `start` (pass `finishes: true` to new games). The storyline bars wait for Task 6, so this flag flips in Task 6.
- Test: `packages/web/test/builder-finishes.test.ts` (new), `packages/engine/test/warnings.test.ts`

**Interfaces:**
- Consumes: Task 1's types and `stipulationProblems`; Task 2's why-codes.
- Produces:
  - `stipOptions(kind: CardKind, slot: BuilderSlot, rules: FinishRules | undefined): { kind: StipulationKind | null; enabled: boolean; why?: string }[]`, an empty list without the rules;
  - `finishOptions(slot: BuilderSlot, rules): { finish: FinishType; falls?: FallScore; enabled: boolean; why?: string }[]`;
  - `drawMinutes(kind: CardKind): number[]`.

- [ ] **Step 1: Write the failing tests.**
  - Without the rules, `stipOptions` returns `[]` and `finishOptions` has no draw.
  - On a loop card under the rules, falls is enabled, and the cage, no-DQ and loser-leaves-town are disabled with "big shows only".
  - In a cage, the DQ option is disabled with "no disqualification in a cage".
  - **(Review Focus 2)**
    - Setting minutes below 20 on a falls bout disables falls and clears it with a note.
    - Picking a draw on a falls bout sets the score to 1–1.
    - Picking a winner's finish after 1–1 sets 2–1.
  - `slotOk` accepts a draft with `finish:'draw', stip:'falls', falls:'1-1'`, and rejects `falls:'2-0'` with a draw.
  - The two warnings fire on their cases and not otherwise.

- [ ] **Step 2: Run and see them fail.** Run `pnpm -s vitest run packages/web/test/builder-finishes.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement the step functions and the builder UI.**
  - The Stipulation step follows the winner and is folded, showing the booker's pick.
  - The finish table gains a "Time-limit draw" row (Heat, Star Power, Crowd, and a why).
  - A falls bout shows its score as part of the finish: "2–1", "2–0 · straight falls", "1–1 · on time".
  - A draw's Time step offers only `drawMinutes(kind)`.
  - Without the rules, nothing new renders.

- [ ] **Step 4: Run the tests and the web typecheck.** Run `pnpm -s vitest run && (cd packages/web && npx tsc --noEmit -p .) && pnpm -s lint`. Expected: green.

- [ ] **Step 5: Commit** with the message "Builder: the Stipulation step, the draw and the fall score".

### Task 5: What happened, in words

**Files:**
- Create: `packages/web/src/finish-words.ts`
- Modify (use it): `packages/web/src/main.ts`:
  - `boutOutcome` (`1793`/`1818`), `ringScene` (`4400`), `feudRows` (`4832`), `recordsSection` (`5665`);
  - `tvRematchLine` (`6543`), `satBoutText` (`7075`), `handoffPreview` (`7536`), `receipt` (`7771`), `ledgerRow` (`9504`);
  - `clipping` (`10326`), `airedFinish` (`10501`), `broadcastPanel` (`10777`), `refusalPanel` (`10867`);
  - `weekHeadline` (`11140`), `bigLead` (`11182`), `nightLines` (`11204`), `frontPage` (`11281`), `weekReportPanel` (`11426`), `endScreen` (`11470`).
- Modify (use it): `packages/web/src/moment.ts`, `broadcast-copy.ts`, `records.ts`, `report.ts` (`MatchLine` gains `falls`, `firstFall`)
- Modify: the Roster and Talent File's away line for loser leaves town (return week), and the return's note
- Test: `packages/web/test/finish-words.test.ts` (new)

**Interfaces:**
- Consumes: Task 1's `fallScoreOf`, `firstFallOf`, `MatchOutcome.falls`.
- Produces: `resultWords(r: { winner: string | null; loser?: string; finish: FinishType | 'no_contest'; minutes: number; stip?: StipulationKind; falls?: FallScore; firstFall?: string | null }, names: (id: string) => string): { short: string; long: string }`.

- [ ] **Step 1: Write the failing tests.** These are exact strings:
  - `'2-1'` clean, short: "won two falls to one".
  - `'2-1'` DQ, long: "won two falls to one, the third by disqualification".
  - `'2-0'`: "won in straight falls".
  - `'1-1'` at 60 minutes: "fought to a 60-minute draw, a fall apiece".
  - A single-fall draw at 20 minutes: "went the 20-minute limit".
  - The first fall, long: "…took the first fall".
  - **(Review Focus 3)** The outcome of a falls booking with a substitute, a refusal to DQ, a broken finish, or a crowning never says "a fall apiece" or "straight falls" unless the outcome keeps that score.

- [ ] **Step 2: Run and see them fail.** Run `pnpm -s vitest run packages/web/test/finish-words.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement `resultWords`,** and use it on every surface listed. Each surface keeps its own sentence around the words. `FINISH_WORDS` delegates to it.

- [ ] **Step 4: Run the tests.** Run `pnpm -s vitest run && pnpm -s typecheck && pnpm -s lint`. Expected: green, and the era-words test still passes.

- [ ] **Step 5: Commit** with the message "The page words falls, draws and stipulations".

### Task 6: New games take the rules; every storyline's goals retuned

**Files:**
- Modify: `packages/engine/src/play/scenario.ts` (a `withFinishes` layer on each scenario's bars; `barsOf` applies it when `world.finishes`)
- Modify: `packages/web/src/scenarios.ts:111` (`NEW_GAME` gains `finishes: true`), and every `start` passes `finishes: true`
- Modify: `docs/` reports each harness writes (`ROAD-REPORT`, `SATURDAYS-REPORT`, and the others the harnesses own)
- Test: `packages/engine/test/scenario-bars.test.ts` (new)

**Interfaces:**
- Consumes: Tasks 1–3; each scenario harness's `--finishes on|off` from Task 3.
- Produces: `barsOf(x, world)` returning the `withFinishes` bars for a world with `finishes`, and today's bars otherwise.

- [ ] **Step 1: Write the failing test.** `barsOf(ROAD_TO_DECEMBER, { halls: true, admission: true, finishes: {version:1} })` returns the retuned bars. Without `finishes`, it returns today's. Run it and see it fail.

- [ ] **Step 2: Measure each storyline with and without the rules,** on the strategy its last retune used:
  - `sim road`, `champion`, `tv`, `belt`, `saturdays`, `bids`, each `--finishes on` and `--finishes off`, on the seeds their last retune used.
  - For each goal whose win rate moved more than a seed or two, set the `withFinishes` value that restores it. That value moves whichever way the measurement says.
  - Re-run Easy's two advice benchmarks (Bids, Saturdays). If either bar moves from its recorded result, stop and ask the owner.

- [ ] **Step 3: Flip `NEW_GAME`** and every start to `finishes: true`.

- [ ] **Step 4: Run all checks.** Run `pnpm -s vitest run && pnpm -s typecheck && pnpm -s lint && pnpm -s check && pnpm -s gen:docs`. Expected: green, with the generated docs and the calibration header current.

- [ ] **Step 5: Commit** with the message "New games take the finishes rules; storyline goals retuned".

### Task 7: Browser checks, docs, ship

**Files:**
- Modify: `packages/web/test-browser/smoke.cjs` (new checks after the last numbered one)
- Modify:
  - `docs/DECISIONS.md`: D207 with the owner's rulings and the designer's calls; I306 with what was built and measured;
  - `docs/BACKLOG.md`: item 14 shipped, and a follow-up for the finish-memory part of universe project 4;
  - `docs/INTERACTIONS.md` (gen:docs).

- [ ] **Step 1: Write the browser checks** (fresh new game, Normal):
  - the builder's Stipulation step on a loop card (falls enabled, the cage disabled with its reason) and on a big show (all four);
  - a draw at 30 minutes with its row and limit;
  - a falls main event booked 2–0, then through to the result, the receipt and the Courier, all saying "straight falls";
  - a cage disabling DQ;
  - loser leaves town's away line and return;
  - a 0.62.1 save loading with no Stipulation step and no draw;
  - at a phone's width, the step folds and nothing overflows.

- [ ] **Step 2: Build and run the new checks plus the booking checks.** Run `pnpm -s build:web`, then in `packages/web/test-browser`: `python3 ../../../../subset.py smoke.cjs sub.cjs <new>,<booking checks> && timeout 2400 node sub.cjs > $S/logs/falls-sub.log 2>&1; rm -f sub.cjs`. Expected: "all browser checks passed". Fix any older checks that assert the old finish lists.

- [ ] **Step 3: Write the docs.**

- [ ] **Step 4: Run the final review, the full suite and the commit.**
  - Get a final whole-branch review.
  - Run `node smoke.cjs` in the background without rebuilding. Expected: all checks pass.
  - Commit, push the `falls-draws` branch, merge `--no-ff` into main, build, and publish to the game artifact as "0.63.0: falls, draws and stipulations".
