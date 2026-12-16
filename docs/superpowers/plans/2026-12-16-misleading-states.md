# Misleading States (Version 226) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the six screens the Polish Audit found telling the player something wrong, page only, as Version 226.

**Architecture:** Each fix moves the truth to one source: a pure helper (unit-tested) for the rule, then a small wiring change in
`main.ts` proved by a browser check. Sort state becomes per list and per view; the roster panel reads the shown rows; the Bids
goal's mark comes from `TV_BIDS.faceRecognition`; one signed formatter.

**Tech Stack:** TypeScript, vitest (`npx vitest run packages/web/test`), the browser smoke suite (`test-browser/smoke.cjs`,
run singly with `bash $S/runchecks.sh <web dir> <smoke.cjs> <checks> <log>`), build `cd packages/web && npx tsx build.ts`.

**Spec:** `docs/superpowers/specs/2026-12-16-misleading-states-design.md`

## Global Constraints

- Page only: no engine, constants, balance, recognition or save change; saves load as they are.
- Never "his"/"her"/"him"/"himself" for wrestlers (women's division); use `pro(id)` or wording without a pronoun. Stan is male.
- 1952 era words: never "taped", "audition", "pilot fee" or "episode" in page strings.
- Each fix starts with a test that fails; watch it fail before the fix.
- Stage named files only (never `git add packages/web`); remove any `zz-*` shard before `pnpm -s check` or a commit.
- Minus signs in copy are U+2212 (−), as the page already uses.

## Review Focus

1. A selection hidden by a filter, then the filter cleared: the panel stays closed (no ghost reselection) and the row can be picked again. → Task 3, check 278.
2. Unknown values in a descending sort (unscouted Potential, Hard's banded grades): still last. → Task 2 unit test `missing last both ways`.
3. A saved list state from Version 225 (`payoff-list-<id>` with one `sort`/`dir`): loads without error and seeds only the view it belongs to. → Task 2 unit test `legacy state`.
4. A recognition of exactly the mark (0.45) and one a hair under (0.4499): counts / reads "under 45%". → Task 4 unit tests.
5. The guide after the owner changes the pairing and then restores the booker's: names whichever pairing is on the card now. → Task 5, check 280.

---

### Task 1: One signed formatter (no "−0.00")

**Files:**
- Create: `packages/web/src/signed.ts`
- Modify: `packages/web/src/main.ts` (the signed two-decimal and one-decimal sites: lines near 8792, 10690, 11627, 12564)
- Test: `packages/web/test/signed.test.ts`

**Interfaces:**
- Produces: `signedFixed(x: number, dp: number): string` — rounds to `dp` places first; a value that rounds to zero is `0.00` (no sign); otherwise `+`/`−` (U+2212) and the absolute value.

- [ ] **Step 1: Write the failing test** `signed.test.ts`:
  `expect(signedFixed(-0.001, 2)).toBe('0.00')`, `expect(signedFixed(0.004, 2)).toBe('0.00')`, `expect(signedFixed(0, 2)).toBe('0.00')`,
  `expect(signedFixed(-0.006, 2)).toBe('−0.01')`, `expect(signedFixed(1.234, 2)).toBe('+1.23')`, `expect(signedFixed(-0.04, 1)).toBe('0.0')`, `expect(signedFixed(-2.5, 1)).toBe('−2.5')`.
- [ ] **Step 2: Run** `npx vitest run packages/web/test/signed.test.ts` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `signedFixed` and replace the four `main.ts` sites (the heat preview `${hf.after.toFixed(2)} (…)`, the `num` helper, the episode parts' `toFixed(1)`, and `signedText`) with it.
- [ ] **Step 4: Run** the test and `npx tsc --noEmit -p packages/web` — Expected: PASS, clean. Then `grep -nE "'−'\}\\$\{Math\.abs\([^)]*\)\.toFixed" packages/web/src/main.ts` — Expected: no output.
- [ ] **Step 5: Commit** `signed.ts`, `signed.test.ts`, `main.ts`: "One signed formatter: no −0.00 (Version 226)".

### Task 2: A visible sort for every view

**Files:**
- Create: `packages/web/src/list-sort.ts`
- Modify: `packages/web/src/main.ts` (`ListState`, `listStateOf`, `keepListState`, the `simTable` draw near line 6600, the talent lists near 7041/7084, the draft header near 3448)
- Test: `packages/web/test/list-sort.test.ts`; browser check 277 in `test-browser/smoke.cjs`

**Interfaces:**
- Produces:
  - `type ViewSort = { sort: string; dir: 1 | -1 }`
  - `viewSort(kept: Record<string, ViewSort> | undefined, view: string, valid: readonly string[], fallback: ViewSort): ViewSort` — the view's own kept sort if its key is in `valid`, else `fallback`. Never another view's.
  - `sortShown<T>(rows: T[], cmp: (a: T, b: T) => number, dir: 1 | -1, missing: (r: T) => boolean, tie: (r: T) => string): T[]` — missing rows last in either direction, then `dir * cmp`, then `tie` ascending (name, then ID).
  - `TALENT_SORT_DEFAULTS: Readonly<Record<TalentView, ViewSort>>` — booking, performance, all: Star Power (`-1`); scouting: Potential (`-1`); contracts: the key Contracts uses today. Use the column keys `simTable` already uses.

- [ ] **Step 1: Write the failing unit tests** in `list-sort.test.ts`:
  - `viewSort keeps each view's own`: `viewSort({ contracts: { sort: 'pay', dir: -1 } }, 'scouting', ['pot', 'sp'], { sort: 'pot', dir: -1 })` → `{ sort: 'pot', dir: -1 }`; with view `'contracts'` and valid `['pay']` → `{ sort: 'pay', dir: -1 }`.
  - `a key the view can't show falls back`: kept `{ scouting: { sort: 'pay', dir: 1 } }`, valid `['pot']` → fallback.
  - `missing last both ways`: rows `[{n:'A',v:null},{n:'B',v:3},{n:'C',v:1}]` sorted ascending by v with `dir` 1 → C, B, A; with `dir` −1 → B, C, A (A, unknown, last both ways).
  - `ties by name then id`: two rows with equal v and names 'Zed', 'Abe' → Abe first in both directions.
  - `legacy state`: `viewSort(undefined, 'booking', ['sp'], TALENT_SORT_DEFAULTS.booking)` returns the default.
- [ ] **Step 2: Run** `npx vitest run packages/web/test/list-sort.test.ts` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `list-sort.ts`. Then in `main.ts`: `ListState` gains `sorts?: Record<string, ViewSort>` (kept in localStorage with the rest); the active view's sort is `viewSort(st.sorts, viewOf(st), <that view's sortable keys>, <list default for the view>)`; a header click or the phone picker writes only the active view's entry; `simTable` sorts with `sortShown` (columns gain an optional `missing?: (r) => boolean`; set it where a cell shows "?" or "—", at least Potential and the unscouted grades). Remove the "A view without the sorted column keeps the list's order" fallback. Header arrow, phone picker value and `aria-sort` all read the active view's `ViewSort`. Typing a filter must not touch it. In the draft table (`draftTable`, ~line 3448) make `aria-sort` describe what is shown — the keys there are negated, so `desc: false` shows high to low: announce `descending` and use ▼; `desc: true` → `ascending`, ▲ (the roster's convention: ▲ ascending, ▼ descending).
- [ ] **Step 4: Run** the unit tests and tsc — Expected: PASS, clean.
- [ ] **Step 5: Write browser check 277** (append before `  await browser.close();\n  server.close();`): Play Demo → Roster → Contracts view, sort by Pay/wk high to low → Scouting view: assert an active sorted header exists, its `aria-sort` is `descending`, and it is Potential (not Pay); the first row isn't the Contracts leader unless it also leads Potential. Back to Contracts: Pay/wk is the active header again. In Free agents → Scouting, sort Potential ascending: an unscouted row ("?" in Potential) is after every graded row. Draft (New Game → sandbox draft): the Star Power header's `aria-sort` agrees with the first two rows' values (descending when the first is the larger). Type in the search box: the active header and its `aria-sort` do not change.
- [ ] **Step 6: Run** check 277 against a build of the commit before Step 3 (stash `main.ts`, build, run, unstash) — Expected: FAIL; then rebuild and run — Expected: `ok`. Also run checks that touch the roster tables: `grep -n "talent-view\|roster-board\|free-agents" test-browser/smoke.cjs` and run those check numbers. Expected: all `ok`.
- [ ] **Step 7: Commit** `list-sort.ts`, its test, `main.ts`, `smoke.cjs`: "Every view keeps its own visible sort; unknowns last; the draft's sort announced as shown (check 277)".

### Task 3: Roster actions follow the visible selection

**Files:**
- Modify: `packages/web/src/main.ts` (`simTable`'s `SimSelect` near 6573 and its draw; the Talent panel near 7117; the list switch near 6915)
- Test: browser check 278

**Interfaces:**
- Consumes: Task 2's `simTable` draw (the shown rows after filters and search).
- Produces: `SimSelect<T>` gains `hidden?: () => void`, called from the draw when `selected` is not among the shown rows (all of them, not only the page shown by `limit()`).

- [ ] **Step 1: Write browser check 278**: Play Demo → Roster → select The Weasel (panel title shows the name, Release enabled). Search `zzzz`: the panel is gone (no `#talent-panel-title`), no enabled Raise/Release/Turn button anywhere for The Weasel, and the table shows "No wrestlers match" with a `Clear filters` button; clicking it restores the rows and focus goes to the search box; the panel stays closed. Select The Weasel, filter to the alignment the Weasel isn't (Face or Heel, read from the row): panel gone. Select The Weasel, sort by another column: the panel stays on The Weasel. Search `Lou Tolliver`: The Weasel's row is shown. Select a wrestler, switch to Free agents: no panel.
- [ ] **Step 2: Run** check 278 on the current build — Expected: FAIL (panel still open after `zzzz`).
- [ ] **Step 3: Implement**: in the draw, after filtering, call `select.hidden?.()` when `select.selected` isn't shown; the Talent lists pass `hidden: () => { talentSelected = null; <re-render the panel only, keeping focus in the search box> }`. Zero shown rows renders "No wrestlers match" and a `Clear filters` button (clears `st.on` and `st.q`, redraws, focuses the search). Switching Roster ↔ Free agents sets `talentSelected = null`. Before Raise, Release, Turn or Sign applies, check the wrestler is still in the shown rows; if not, do nothing and close the panel.
- [ ] **Step 4: Run** check 278 — Expected: `ok`; and checks 277 and the roster checks from Task 2 Step 6 — Expected: `ok`.
- [ ] **Step 5: Commit** `main.ts`, `smoke.cjs`: "Roster actions follow the visible selection; No wrestlers match (check 278)".

### Task 4: The Bids goal's mark beside "known"

**Files:**
- Create: `packages/web/src/face-goal.ts`
- Modify: `packages/web/src/main.ts` (Books' "Known from television" near 8608 and 8951; the plan checkpoint line near 15192; the result lines near 15099; where the goals' `detail` is shown for the Bids ending, override `id === 'face'`)
- Test: `packages/web/test/face-goal.test.ts`; browser check 279

**Interfaces:**
- Consumes: `TV_BIDS.faceRecognition` (0.45) and `TV_BIDS.faceTowns` (3) as the page already imports them; `knownWord` from `presence.ts` for the tier.
- Produces:
  - `markPct(v: number, bar: number): string` — `"42%"`; a value under `bar` that would round to it or above reads `"under 45%"` (with the bar's percent).
  - `faceProgress(rec: Readonly<Record<string, Readonly<Record<string, number>>>>, away: readonly string[], bar: number): { id: string | null; towns: string[]; closest: { town: string; v: number } | null }` — the wrestler with the most away towns at or over `bar` (ties: higher away sum, then id order, as the engine's `bestKnown`); `closest` is that wrestler's highest away town under `bar`, or null.
  - `faceLine(p: ReturnType<typeof faceProgress>, need: number, bar: number, name: (id: string) => string, town: (id: string) => string): string` — `"One wrestler needs 45% recognition in 3 towns outside <home>."` is the caller's label; this returns `"Sid Tully · 2 of 3 towns. Fairview is closest at 42%."`, `"Sid Tully · 3 of 3 towns: Port Adair, Millbrook and Fairview."`, or `"No wrestler reached 45% in an away town."`.

- [ ] **Step 1: Write the failing unit tests** in `face-goal.test.ts` with towns `home, a, b, c, d` (away = a–d), bar 0.45:
  - `markPct`: `markPct(0.2499, 0.45)` → `'25%'` (under the 25% tier but far from the mark, so it rounds normally); `markPct(0.4499, 0.45)` → `'under 45%'`; `markPct(0.45, 0.45)` → `'45%'`; `markPct(0.5, 0.45)` → `'50%'`; `markPct(0.42, 0.45)` → `'42%'`.
  - home over the mark doesn't count: `{ x: { home: 0.9, a: 0.5, b: 0.5 } }` → towns `['a','b']`.
  - two wrestlers covering three towns together don't meet it: `{ x: { a: 0.5, b: 0.5 }, y: { c: 0.5 } }` → id `'x'`, 2 towns; `faceLine(…, 3, …)` contains `'2 of 3 towns'`.
  - one wrestler with three: `{ x: { a: 0.45, b: 0.5, c: 0.6, d: 0.1 } }` → 3 towns; line lists them.
  - closest: `{ x: { a: 0.5, b: 0.5, c: 0.42, d: 0.3 } }` → closest `{ town: 'c', v: 0.42 }`, line ends `'C is closest at 42%.'` (with the town namer capitalising).
  - nobody: `{}` → `'No wrestler reached 45% in an away town.'`; a 0.4499 closest reads `'closest at under 45%'`.
- [ ] **Step 2: Run** `npx vitest run packages/web/test/face-goal.test.ts` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `face-goal.ts`; wire: on a Television Bids run, Books' television recognition marks each away town at or over the mark (a visible "counts for the goal" marker or column, not hover-only) and states the mark once ("The face ending counts 45% or more in a town besides <home>."); the checkpoint line and the result's face line use `faceLine`; the ending's face goal shows `faceLine` instead of the engine's detail. Runs without Bids are unchanged.
- [ ] **Step 4: Run** the unit tests and tsc — Expected: PASS, clean.
- [ ] **Step 5: Write browser check 279** on the `tv-bids-0.53.0.json` fixture (as checks 275/276 load it): Books' television recognition shows the mark's sentence and, where any away town is at or over 45%, a marker on it; every percent shown under the mark never reads "45%" or more; the plan or goal line matches `/· \d of 3 towns|No wrestler reached 45%/`.
- [ ] **Step 6: Run** check 279 against the previous build — Expected: FAIL; rebuilt — Expected: `ok`. Run checks 275 and 276 — Expected: `ok`.
- [ ] **Step 7: Commit** `face-goal.ts`, its test, `main.ts`, `smoke.cjs`: "The Bids face goal's 45% mark beside known, the closest town and the shortfall (check 279)".

### Task 5: The guide follows the card

**Files:**
- Modify: `packages/web/src/main.ts` (the guide's step 2 near 9591: `title = 'Step 2 of 4 · Call the main event'`)
- Test: browser check 280

- [ ] **Step 1: Write browser check 280**: Play Demo with the guide on → on the cards step, open Different pairing or format and change the main event to The Weasel vs "Steady" Sam Calder: the guide's text names The Weasel and Calder and not the booker's original pair (it may mention the booker's pick only as "the booker had picked …"). Choose a draw: the guide's text does not contain "pick a winner" or "Choose the winner", and its next instruction is the finish or Lock. Change back to the booker's pairing: the guide names that pairing again.
- [ ] **Step 2: Run** check 280 — Expected: FAIL (guide names the original pair).
- [ ] **Step 3: Implement**: step 2's pair comes from the current loop build's main event when the owner has one, else the proposal's; the instruction is derived from that bout's state: no winner and not a draw → "pick a winner, then a finish, then Lock"; a draw → "a draw has no winner: choose its finish, then Lock" (or "then Lock" if the finish is set); winner and finish set → "then Lock".
- [ ] **Step 4: Run** check 280 and the guide checks (`grep -n "guide" test-browser/smoke.cjs` for their numbers) — Expected: all `ok`.
- [ ] **Step 5: Commit** `main.ts`, `smoke.cjs`: "The guide follows the card: the pairing on it, and a draw never asks for a winner (check 280)".

### Task 6: December's reason, said once

**Files:**
- Modify: `packages/web/src/main.ts` (the December headliner shortlist, L1: find the screen with `grep -n "headliner" packages/web/src/main.ts` and Stan's quoted line `${bookerName()}: “`)
- Test: browser check 281

- [ ] **Step 1: Write browser check 281**: open a save at week 40 or later with the headliner shortlist showing (use an existing fixture that reaches it; `grep -n "shortlist" test-browser/smoke.cjs` names the checks and fixtures that do). Assert: Stan's recommendation reason appears once in the screen's text (split the text into sentences; no sentence of 30+ characters appears twice); no `“` … `"` … `"` … `”` (a nickname's straight quotes inside Stan's curly quotes).
- [ ] **Step 2: Run** check 281 — Expected: FAIL. If it passes on the current build, the repeat the audit saw is elsewhere: compare its text with the audit's "The December screen repeated the reasoning after Stan's quotation", fix the check to catch it, and record a ruling if it can't be reproduced.
- [ ] **Step 3: Implement**: keep Stan's quote as the one reason and drop the restatement after it; inside Stan's quoted lines, print nicknames without their quotation marks (a helper `plainName(name: string): string` that strips `"` around a nickname, used only inside quotes).
- [ ] **Step 4: Run** check 281 and the shortlist checks — Expected: `ok`.
- [ ] **Step 5: Commit** `main.ts`, `smoke.cjs`: "December's pick: one reason, no quotes inside Stan's quotes (check 281)".

### Task 7: Docs, suite, review, ship

**Files:**
- Modify: `docs/DECISIONS.md` (new **I359** at the top of the I-entries: What was checked, What changed, Checks, Rulings); `docs/BACKLOG.md` (a new item for the Polish Audit: release 1 done in Version 226, the refinement-cycle items listed as open: phone layouts, type scale, purpose-built tables, Contracts' Deal split and renames, near-equal forecasts disclosure, label proofreads, Books jump list, Night-by-night Back position, 44 px targets)

- [ ] **Step 1:** Write I359 and the BACKLOG item; `pnpm -s check` — Expected: exit 0.
- [ ] **Step 2:** `npx vitest run packages/web/test` and `npx tsc --noEmit -p packages/web` — Expected: all pass, clean.
- [ ] **Step 3:** Full browser suite in three shards (`$S/r2suite.sh` on a fresh copy) — Expected: every check `ok` (221 across shards is the known artefact: rerun it with 44).
- [ ] **Step 4:** Whole-branch review by a fresh reviewer; fix Critical/Important test-first; record deferred minors in I359.
- [ ] **Step 5:** Commit, merge to main after Version 225 (`--no-ff`), tree check, push, rebuild, publish "Version 226", notify the owner.
