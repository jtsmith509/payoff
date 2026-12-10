# Park Signature Moves Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** New games run without the move rules. The wrestler's file names his move as information only. Every other move surface leaves the page and the paper. Each scenario's goals are retuned to today's win rates, in whichever direction the measurement says.

**Architecture:**
- The engine keeps the move code, switched off for new games.
- `barsOf` gets a `withoutMoves` layer for worlds with halls and admission but no moves. It sits on top of today's effective bars, so an empty layer changes nothing.
- The harnesses default to the new game's rules, the retune fills the layer, and the page drops its move surfaces.

**Tech Stack:** TypeScript, pnpm workspaces, vitest, Playwright (`packages/web/test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-10-park-signature-moves-design.md`

## Global Constraints

- The engine version is **0.60.0**. 0.59.0 saves load (add `'0.60.0'` to `COMPATIBLE_ENGINES` in `packages/web/src/save.ts`).
- A world without `moves` plays byte for byte as one that never had them. The name in the file is computed from a stream keyed by the wrestler (`moveChoicesOf`), never from a run's streams.
- A saved run under the move rules keeps them and its bars. `barsOf`'s existing layers (`withMoves`, `withHalls`, `withAdmission`, all needing `moves`) are unchanged.
- **Bars move whichever way the measurement says** (the owner: "the goal should go up"). The target is each scenario's 0.59.0 win rate under the page's rules. Each scenario is judged on the policy its last retune anchored on, within a seed or two. Other policies are recorded, and any that moves further is named.
- **Seeds:**
  - Road 1–100 (`sim road`);
  - First Champion 1–40 (`sim champion`);
  - Channel 6 1–40 (`sim tv`);
  - Vacant Belt 1–40 (`sim belt`);
  - Three Saturdays 1–25 (`sim saturdays`);
  - Television Bids 1–40 (`sim bids`).
- **Easy's benchmarks:** `sim bids --seeds 101-160` and `sim saturdays --seeds 401-500`. If an advice policy fails its pass bar without moves, **stop and ask the owner**.
- The only move copy left on the page is "Signature move: {name}" (`moveName`, lower case as the Courier wrote it, e.g. "airplane spin").
- Commits end with the session's trailer lines. No model names anywhere in the repo.

## Review Focus

1. **A saved 0.59.0 run under the move rules:** it loads, replays to the same hash, is judged on its old bars, and shows no move surface beyond the name. Tested in Task 4 (unit, a fixture world with `moves`) and Task 5 (browser, the fixture save).
2. **A pre-0.49 save (no moves, no halls):** still takes the base bars. Tested in Task 1.
3. **A wrestler signed mid-run, a giant, or a woman:** the name function returns a move for each and doesn't throw. Tested in Task 1.
4. **The sandbox draft without moves:** no `world.moves` after `createDraftWorld`, and the talent file still names the move. Tested in Task 4.
5. **Goal text on New Game, the opening and the finale** after the retune reads the new bars (no stale $9,500 when the bar moved). Tested in Task 3 (`scenarios.test.ts`) and Task 5 (check 107 or its successor).

---

### Task 1: The engine: the name without the rules, the `withoutMoves` layer, 0.60.0

**Files:**
- Modify: `packages/engine/src/sim/moves.ts` (add the name function near `moveChoicesOf`, line ~128)
- Modify: `packages/engine/src/play/scenario.ts:60-71` (`barsOf`), and the six scenario constants' types
- Modify: `packages/engine/src/version.ts` (0.60.0, comment: "the move rules parked for new games; the bars without them (I302)")
- Test: `packages/engine/test/park-moves.test.ts` (new)

**Interfaces:**
- Produces: `signatureMoveId(world: Pick<World, 'identity' | 'characters' | 'wrestlers'>, id: string): string | null`, exported from `@payoff/engine`.
  - Under the rules, it returns `world.wrestlers[id].move.id` when he has one.
  - Otherwise it returns `moveChoicesOf(seed, ch, ringStyleOf(seed, ch, giant))[0]`, where `giant = wrestlers[id]?.attraction?.kind === 'giant'`.
  - It returns null when there is no character.
- Produces: `barsOf` honours `withoutMoves?: object` on a scenario constant. For a world with `halls && admission && !moves` it returns `{ ...barsOf(x, { moves: true, halls, admission }), ...x.withoutMoves }`. Every other world is unchanged.

- [ ] **Step 1: Write the failing tests** in `park-moves.test.ts`:
  - `signatureMoveId names a move for every rostered wrestler of a world without the rules`: start `startRoadToDecember` without `moves`. For every roster id, expect `MOVES.some(m => m.id === signatureMoveId(world, id))`.
  - `…is the move he works under the rules`: start with `{ moves: true }`, tick one week, and for each roster id expect `signatureMoveId(w, id) === w.wrestlers[id].move?.id`.
  - `…doesn't move a run`: compare `worldHash` after 4 ticks with and without calling `signatureMoveId` on every roster id in between. They are equal.
  - `…covers a giant, a woman and a man signed mid-run`: use a sandbox draft world with divisions; pick the giant and a woman; sign a pool man, tick, and expect a non-null result for each.
  - `barsOf without moves takes today's effective bars until a layer says otherwise`: for each of `ROAD_TO_DECEMBER, FIRST_CHAMPION, CHANNEL_SIX, VACANT_BELT, THREE_SATURDAYS, TV_BIDS`, with the constant's `withoutMoves` removed, expect `barsOf(x, { halls: true, admission: true })` toEqual `barsOf(x, { moves: true, halls: true, admission: true })`.
  - `barsOf keeps every saved run's bars`: `barsOf(FIRST_CHAMPION, {}).defenseStars === 3`, `{moves}` 3.25, `{moves, halls}` 3; `barsOf(CHANNEL_SIX, {moves, halls, admission}).houseGate === cents(950_000)`.

- [ ] **Step 2: Run and see them fail**

Run: `pnpm -s vitest run packages/engine/test/park-moves.test.ts`
Expected: FAIL (`signatureMoveId` not exported; the `barsOf` without-moves case returns base bars).

- [ ] **Step 3: Implement** `signatureMoveId` and the `barsOf` branch (with a doc comment naming I302). Give each scenario constant an empty `withoutMoves` only where Task 3 fills one; leave it absent otherwise. Bump `ENGINE_VERSION` to `'0.60.0'`.

- [ ] **Step 4: Run the engine tests**

Run: `pnpm -s vitest run packages/engine`
Expected: PASS. Fix any test that pinned `ENGINE_VERSION`.

- [ ] **Step 5: Commit** `feat(engine): name a signature move without the rules; barsOf's withoutMoves layer (0.60.0)`

### Task 2: The harnesses run the new game's rules by default

**Files:**
- Modify: `packages/cli/src/rules.ts`:
  - `setHarnessHalls` and `setHarnessAdmission` set `mode = 'off'` when it is null.
  - The doc comment says moves are off in a new game since 0.60.0.
- Modify: `packages/cli/src/bids-harness.ts:105-107`: the defaults become moves off, halls on, admission on.
- Modify: `packages/cli/src/sim.ts:~142`. The "uncalibrated" note moves to `--moves on` without `--halls`/`--admission` set (that profile is now the uncalibrated one).
- Modify: `packages/cli/src/saturdays-harness.ts:~275`: the heading names the without-moves bars ("the hall and admission rules' bars, without moves").
- Test: `packages/cli/test/cli.test.ts`, `bids-harness.test.ts`, `saturdays-bars.test.ts`

**Interfaces:**
- Consumes: `barsOf` from Task 1.
- Produces: `pageRules()` with `--halls on --admission on` and no `--moves` returns no `moves` key. `rulesProfile()` reads `moves off, halls on, admission on` by default for `sim bids`.

- [ ] **Step 1: Failing tests:**
  - `cli.test.ts`: after `setHarnessAdmission(true)`, expect `pageRules().moves` toBeUndefined and `pageRules().halls` toBe(true).
  - `bids-harness.test.ts`: with no flags, expect `rulesProfile()` to start with `'moves off, halls on, admission on'`.
  - `saturdays-bars.test.ts`: the heading under the default profile contains `without moves`.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/cli`. Expected: those three FAIL.
- [ ] **Step 3: Implement** the changes listed under Files.
- [ ] **Step 4: Run** `pnpm -s vitest run packages/cli`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(cli): harnesses default to the new game's rules, moves off`

### Task 3: Retune every scenario without moves

**Files:**
- Modify: `packages/engine/src/play/scenario.ts`: each constant's `withoutMoves`, only where a bar moves.
- Modify, only if a changing bar is read straight off the constant: the reads at `main.ts` ~732, 6700–6729, 11536–11557, 11976–12208, `scenarios.ts:197-198, 225, 252-253` and the judges in `scenario.ts` (e.g. `judgeVacantBelt` at ~707). Each is routed through `barsOf(X, world)` first, so saved runs keep their bars.
- Test: `packages/engine/test/park-moves.test.ts` (pin the new bars), `packages/web/test/scenarios.test.ts` (goal text)
- Record: `$S/park/retune.md` (scratch log of every run's command and the rows it judged)

**Interfaces:**
- Consumes: Task 1's layer, Task 2's defaults.
- Produces: final `withoutMoves` values per scenario. They are recorded in DECISIONS (Task 6) and read by the page's goal text (`barsOf(X, NEW_GAME)`, after Task 4 sets `NEW_GAME = { halls: true, admission: true }`).

- [ ] **Step 1: Measure the targets** (0.59.0, moves on) and the without-moves rates at today's bars, for each scenario on its seeds. Commands, from `$S/wt-moves`, writing outputs under `$S/park/`:
  - `pnpm -s sim road --seeds 1-100 --moves on --halls on --admission on --out $S/park/road-on`, then the same with `--moves off`.
  - The same pair for `champion 1-40`, `tv 1-40`, `belt 1-40`, `saturdays 1-25` and `bids 1-40`.
  - Expected: each prints its policies' win rates. Log the anchor's two rates in `retune.md`. The anchors are:
    - Road: the office's verdict;
    - Champion: the main-event booker;
    - Channel 6: the booker;
    - Belt: the office;
    - Saturdays: each ending's best route;
    - Bids: every policy.
- [ ] **Step 2: Sweep each scenario whose anchor moved by more than two seeds.** Use the bar's own steps:
  - stars in quarters;
  - gates in the sellout steps I293 describes;
  - houses in 50s;
  - money in $500s.
  - Raise the bar where the rate rose and lower it where it fell. Pick the bar nearest the target for the anchor, with ties to the one that leaves a player room (I293's rule). Log every point tried.
- [ ] **Step 3: Write the failing test** `the bars without moves are the retuned ones`. It is one expectation per scenario that moved, e.g. `expect(barsOf(CHANNEL_SIX, { halls: true, admission: true }).houseGate).toBe(cents(<swept>))`, plus `scenarios.test.ts` expecting the New Game goal text to contain the swept figure.
- [ ] **Step 4: Run** `pnpm -s vitest run packages/engine/test/park-moves.test.ts packages/web/test/scenarios.test.ts`. Expected: FAIL on the new values.
- [ ] **Step 5: Set the layers.** Route any constant-read bar that changed through `barsOf`. Rerun each changed scenario's harness at the new bar to confirm the anchor's rate.
- [ ] **Step 6: Rerun Easy's benchmarks:**
  - `pnpm -s sim bids --seeds 101-160 --out $S/park/bids-adv`;
  - `pnpm -s sim saturdays --seeds 401-500 --out $S/park/sat-adv`.
  - Expected: each advice section prints its pass bars as met. **If one is not met, stop and ask the owner.**
- [ ] **Step 7: Run** `pnpm -s test`. Expected: PASS.
- [ ] **Step 8: Commit** `feat(engine): retune every scenario's goals without the move rules`

### Task 4: The page and the paper: new games without moves, the name only

**Files:**
- Modify: `packages/web/src/scenarios.ts:111`: `NEW_GAME = { halls: true, admission: true } as const`.
- Modify: `packages/web/src/main.ts`:
  - **~1474:** `const moves = inherit === undefined ? undefined : inherit.moves` (comment: parked, D203).
  - **~9510 and `moveSection` (~9534–9560):** replace the section with a one-line `sec('card-move', 'Signature move', h('p', { id: 'card-move-name' }, moveName(m)))` for rostered men, where `m = signatureMoveId(g.world, id)`.
  - **~8851–8880:** delete the feature bout's `moveStep`. It is the last step (4), so nothing is renumbered.
  - **~7559:** delete the Office's switch line in Your calls.
  - **~11372–11375:** delete `move-lines` and its call sites.
  - **~10314:** delete the `sf-clip-fall` line.
  - **~10115:** delete the `sf-p-move` line.
  - **~9796:** delete the bill's `move` reader.
  - **~9870–9889:** delete the master card's issuing block. Printings already in `g.cards` stay.
- Modify: `packages/web/src/moves.ts`: keep `moveName` and drop the exports nothing uses. `report.ts` keeps parsing `moves` and `fall` on saved reports but nothing renders them.
- Modify: `packages/web/src/save.ts`: `COMPATIBLE_ENGINES` gets `'0.60.0'`.
- Test: `packages/web/test/moves.test.ts` (rewrite), `packages/web/test/scenarios.test.ts`

**Interfaces:**
- Consumes: `signatureMoveId` (Task 1), `moveName(id: string): string` (existing).
- Produces: the DOM contract for Task 5:
  - `#card-move-name` holds the text `{name}`, under the heading "Signature move";
  - none of `#step-moves`, `#move-lines`, `.sf-clip-fall`, `[id^="sf-p-move-"]` or the move grades (`#card-move .grade`) exists.

- [ ] **Step 1: Failing unit tests**, in a rewritten `moves.test.ts`:
  - `a new game starts without the move rules`: for each scenario def's `start` with the page's New Game options, and for the sandbox draft, expect `world.moves` toBeUndefined.
  - `the file's line names his move`: `moveName(signatureMoveId(w, id)!)` matches `/^[a-z][a-z -]+$/`.
  - `a saved run under the rules keeps them`: rebuild a fixture world with `moves` through the save path and expect `world.moves` defined and `barsOf(FIRST_CHAMPION, world).defenseStars === 3`.
  - Drop the old tests for grades, switches, calls, program, Courier and master card.
- [ ] **Step 2: Run** `pnpm -s vitest run packages/web/test/moves.test.ts`. Expected: FAIL (new games still start with moves).
- [ ] **Step 3: Implement** the edits listed under Files.
- [ ] **Step 4: Run** `pnpm -s typecheck && pnpm -s vitest run packages/web`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(web): park signature moves: new games without them, the file names the move`

### Task 5: The browser checks

**Files:**
- Modify: `packages/web/test-browser/smoke.cjs`:
  - check 130 is rewritten;
  - check 131 is retired, leaving its number with the comment "Parked with signature moves (docs/BACKLOG.md, Parking lot)";
  - the `:not(#step-moves)` selectors at ~1409 and ~1425 are simplified;
  - any check whose goal text changed in Task 3 is updated to the new figure (for example 107's $9,500 ladder).

**Interfaces:**
- Consumes: Task 4's DOM contract and Task 3's bars.

- [ ] **Step 1: Rewrite check 130** as "Signature moves parked (D203)", in two parts.
  - **A new sandbox run:**
    - the first Office's talent file for a rostered man shows "Signature move" and `#card-move-name` text matching `/^[a-z][a-z -]+$/`;
    - no `.grade` inside `#card-move`;
    - booking a feature bout shows no `#step-moves`;
    - after the week: no `#move-lines`, no `.sf-clip-fall`, no `[id^="sf-p-move-"]`;
    - the save's `world.moves` is absent;
    - no page errors.
  - **A 0.59.0 save under the rules** (`packages/web/test/fixtures/tv-bids-0.52.0.json`, which check ~8528 loads, if its world has `moves`; otherwise the nearest fixture under `packages/web/test/fixtures/` whose world has `moves`):
    - it loads;
    - the file shows only the name;
    - no move surface appears after a week.
- [ ] **Step 2: Build and run the subset:**
  - `pnpm -s build:web`
  - `cd packages/web/test-browser && python3 $S/subset.py smoke.cjs sub.cjs 130,107 && timeout 900 node sub.cjs > $S/park/sub.log; tail -5 $S/park/sub.log; rm sub.cjs`
  - Expected: both pass.
- [ ] **Step 3: Run the full suite (do not rebuild while it runs):** `timeout 5400 node smoke.cjs > $S/park/full.log; tail -8 $S/park/full.log`. Expected: every check passes, 131 retired. Rerun any single failure alone three times before calling it a flake.
- [ ] **Step 4: Commit** `test(web): checks for parked signature moves`

### Task 6: The docs: Parking lot, decisions, plan pointers

**Files:**
- Modify: `docs/BACKLOG.md`:
  - a `## Parking lot` section at the top (what parking means: built, switched off for new games, kept and tested);
  - item 64 moves there with its history.
  - The entry's "Bringing it back" list:
    - switch `moves` on in `main.ts` and `NEW_GAME`;
    - restore the page and paper from I273/I274's commits;
    - re-measure every scenario with `--moves on`;
    - revive check 131.
- Modify: `docs/DECISIONS.md`:
  - **D203 (the owner, 2026-12-10):** parked, the name kept as information, the goals retuned both ways;
  - **I302:** engine 0.60.0, the name function, the layer, the harness defaults, the retune table per scenario (before, after, the anchor and the others), Easy's benchmarks, the checks.
- Modify: `docs/MOVES-PLAN.md`: a first line pointing to D203 and the Parking lot.
- Test: `pnpm -s check` (includes `check:docs`)

- [ ] **Step 1: Write the entries** from `$S/park/retune.md`.
- [ ] **Step 2: Run** `pnpm -s check`. Expected: PASS.
- [ ] **Step 3: Commit** `docs: park signature moves (D203, I302)`
