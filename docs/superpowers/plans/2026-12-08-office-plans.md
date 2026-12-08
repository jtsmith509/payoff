# The Office's Plans, Said Once — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On Easy, each fact of the Office's plan advice is said once: a status on the Office's top line, the figures in the plans box, one line of why on the broadcast desk; plus two Office minors.

**Architecture:** Page-only edits in `packages/web/src/main.ts`, with two pure helpers unit-tested on their own (`plan-status.ts`, new; `price-row.ts`, changed). Browser assertions join the checks that already walk these screens (128, 142, 143) rather than new walks.

**Tech Stack:** TypeScript, vitest (`pnpm -s test` at the root), Playwright browser suite (`packages/web/test-browser/smoke.cjs`, after `pnpm build:web`).

**Spec:** `docs/superpowers/specs/2026-12-08-office-plans-design.md` (follows `docs/TEXT-PLAN.md`, I300).

## Global Constraints

- No engine, save or balance change. Normal and Hard screens don't change (Normal gains only the Bids box's average line, which replaces the same figure in its plan cards).
- State words, exactly: `ahead` or `on` → "on track"; `behind` → "behind"; `lost` → "out of reach"; no checkpoint → the plan's name alone.
- Top-line forms: `{Plan} · {state}`; behind with a fix: `{Plan} · behind. {fix}`.
- Copy rules of the pilot: plain words, one home per fact, the booker's voice untouched.
- Scratch files go in `$S` (the scratchpad), never the repo. Remove `sub.cjs` before lint.
- Commit trailer on every commit (Co-Authored-By and Claude-Session lines). No model names in code, commits or docs.

## Review Focus

1. **The plan's pick outside the desk's shortlist** (bout or speaker not among the visible rows): the badge must still be findable — the "Every bout and speaker" fold opens and carries the badge. Test in Task 3.
2. **A plan that airs no interview** (`pick.interview === null`): the badge sits on "No interview", not nowhere. Test in Task 3: the badge keys on `planNow.pick.interview`, null included, and check 142 asserts the badged row's input is the plan's interview, whichever it is.
3. **The Bids "deal" why** after the letters are answered: it is the steady state, so the top line must be the short status, not the sentence, every week after the deal. Test in Task 1 (check 142 reads a post-deal week).
4. **A week whose loop shows were all cancelled, after week 1:** no "Opening price"; Easy/Normal show the forecast, Hard a plain no-shows line. Test in Task 4 (unit).
5. **No plan with a record checkpoint** (counter answered or no counter): the Bids box has no average line at all, not an empty one. Test in Task 2 (check 142 reads a week after the counter).

---

### Task 0: Worktree ready

- [ ] **Step 1:** In `$S/wt-oplans` (branch `office-plans`, from main 769ad99): `pnpm install --frozen-lockfile > $S/oplans/install.log 2>&1; tail -3 $S/oplans/install.log`. Expected: done, no errors.
- [ ] **Step 2:** `pnpm -s test > $S/oplans/unit0.log 2>&1; tail -5 $S/oplans/unit0.log`. Expected: 1872 passed.
- [ ] **Step 3:** Measure before: `pnpm build:web`, then the pilot's `node $S/text-pilot/measure.cjs` with its output kept as `$S/oplans/measure-before.log` (add the Bids Office on Easy, week 40 and week 42, if the script lacks them).

### Task 1: The top line is a status

**Files:**
- Create: `packages/web/src/plan-status.ts`, `packages/web/test/plan-status.test.ts`
- Modify: `packages/web/src/main.ts` (`satPriorities` ~6829–6838, `bidsPriorities` ~12136–12147)
- Test: `packages/web/test-browser/smoke.cjs` checks 142, 143

**Interfaces:**
- Produces: `export type CheckState = 'ahead' | 'on' | 'behind' | 'lost'` and `export function planStatus(name: string, state: CheckState | null, fix: string | null): string` in `plan-status.ts`.

- [ ] **Step 1: Write the failing unit test** `plan-status.test.ts`:

```ts
expect(planStatus('Money', 'on', null)).toBe('Money · on track');
expect(planStatus('Money', 'ahead', null)).toBe('Money · on track');
expect(planStatus('Money', 'behind', 'Charge $3.50 on his dates.')).toBe('Money · behind. Charge $3.50 on his dates.');
expect(planStatus('Money', 'behind', null)).toBe('Money · behind');
expect(planStatus('A face', 'lost', null)).toBe('A face · out of reach');
expect(planStatus('Millbrook', null, null)).toBe('Millbrook');
```

- [ ] **Step 2:** `pnpm -s vitest run packages/web/test/plan-status.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement `planStatus` in `plan-status.ts`.
- [ ] **Step 4:** Same command. Expected: PASS.
- [ ] **Step 5: Write the failing browser assertions.**
  - Check 143 (Three Saturdays, Easy, weeks 23–28): each week, read `#office-priority[data-kind="sat-plan"]` text. Assert it matches `/^(This week · |Coming up · )?(Money|A local star|Millbrook) · (on track|behind|out of reach)/` or, in a switch/lost week, starts with the why sentence (`/won't put|can't make its ending/`); and never contains a checkpoint figure (`/forecasts|on pace for|rated .* before|wants .* before/` absent).
  - Check 142 (Bids, Easy): the same on `[data-kind="bids-plan"]` with names `Money|A face|The new market`, including one week after the deal (the "deal" why is not on the line: `/On the deal you took/` absent); checkpoint figures (`/averaged|would draw about|known well enough|On pace for/`) absent.
  - Build and run: `pnpm build:web && cd packages/web/test-browser && python3 $S/subset.py smoke.cjs sub.cjs 142,143 && node sub.cjs > $S/oplans/t1-red.log 2>&1; tail -20 $S/oplans/t1-red.log`. Expected: both FAIL on the new assertions.
- [ ] **Step 6: Implement.** In both priority functions: switch or lost (Bids: switch, lost, none) → the why sentence, plus ` Fix: {fix}` when behind; otherwise `planStatus(name, checkpoint?.state ?? null, behind ? fix : null)`. The Bids last call appends `planDecisionText` as today. Tier, `short`, `go` unchanged. "deal" and "reach" and "kept" and "provisional" whys are status weeks.
- [ ] **Step 7:** Rebuild, rerun 142,143. Expected: PASS. `pnpm -s test`: all pass.
- [ ] **Step 8: Commit** `plan-status.ts`, its test, `main.ts`, `smoke.cjs`: "Office plans: the top line is the plan's status (Easy)".

### Task 2: The Bids plans box says each figure once

**Files:** Modify `packages/web/src/main.ts` (`planCheckText` record branch ~12050, `bidsPlans` ~12094–12117); Test `smoke.cjs` check 142.

**Interfaces:** Consumes nothing new. Produces `#bids-average` (a span in the box's lead, Easy and Normal) when a plan's checkpoint is `record` with `now !== null`.

- [ ] **Step 1: Failing assertions in check 142.**
  - In a week before the counter is answered: the text `averaged` appears exactly once in `#bids-plans`, inside `#bids-average`; no `.bid-plan` contains it.
  - In a week after the counter is answered: `#bids-average` absent (Review Focus 5).
  - In the letters week: no `.bid-plan .row .note` repeats its Deal line (no note matching `/^(Take|Counter|Stay with)/`); the last call's market note still shows (`/Book .*'s Saturday/`) where check 142 reaches it.
- [ ] **Step 2:** Build, run 142. Expected: FAIL.
- [ ] **Step 3: Implement.** `planCheckText` record text drops "Its last episodes averaged X."; `bidsPlans`' lead (both `#bids-recommend` and `#bids-plans-lead`) appends `h('span', { id: 'bids-average' }, ' Channel 6\'s last episodes averaged X.')` from the first plan whose checkpoint is `record` with `now !== null`; the button row keeps its note only when `p.decision.market !== undefined`.
- [ ] **Step 4:** Rebuild, run 142. Expected: PASS.
- [ ] **Step 5: Commit** "Office plans: the episodes' average and each plan's answer said once (Bids)".

### Task 3: The desk's plan block is one line

**Files:** Modify `packages/web/src/main.ts` (`broadcastPanel` ~10652–10800: the `#broadcast-plan` block, `speakers()`, the second-bout fieldset, the `#broadcast-more` fold); Test `smoke.cjs` check 142.

**Interfaces:** Produces badge ids: `bc-plan-badge` (option, exists), `bc-plan-speaker-badge` (the plan's speaker row in "Who talks", or "No interview" when the plan's interview is null), `bc-plan-second-badge` (the hour's second bout), and inside the fold `bc-plan-bout-more-badge` / `bc-plan-voice-more-badge` on the plan's bout and speaker rows.

- [ ] **Step 1: Failing assertions in check 142**, on each Easy desk it visits with `#broadcast-plan`:
  - `#broadcast-plan` has no `.bc-o-what` and its text has no " vs " (the restated pick is gone); it holds one `p` and `#broadcast-plan-use`.
  - `#bc-plan-speaker-badge` exists and sits in the row whose input is the plan's speaker (after `#broadcast-plan-use` is pressed, that input is checked).
  - When the plan's bout is not among `.bc-option`s or its speaker not among `#broadcast-speakers` rows, `#broadcast-more` is open and carries the matching `-more-badge` (Review Focus 1; force the case once by choosing the week where the shortlist lacks it, or assert the implication on every desk visited).
  - In an hour (two-bout slot) week: `#bc-plan-second-badge` on the plan's second bout when it has one.
  - Words before the first choice (text of `#broadcast` up to `#broadcast-options`, `#broadcast-stakes` folded): log the count to the check's JSON.
- [ ] **Step 2:** Build, run 142. Expected: FAIL.
- [ ] **Step 3: Implement.** `#broadcast-plan` = `p(b('{Plan}: '), why)` + the button. Badges as above, on Easy only, where the row's id equals `planNow.pick` (`interview === null` → the "No interview" rows). `#broadcast-more` opens when `!inList` or the plan's bout or speaker has no visible row above it.
- [ ] **Step 4:** Rebuild, run 142. Expected: PASS.
- [ ] **Step 5: Commit** "Broadcast desk: the plan's block is one line; its pick is badged (Easy)".

### Task 4: Two Office minors

**Files:** Modify `packages/web/src/price-row.ts` (`roadConsequence`), `packages/web/src/main.ts` (`roadForecast`/`roadConsequenceText` ~846–862, `satSlipBox` ~6813–6822); Test `packages/web/test/price-row.test.ts`, `smoke.cjs` check 128.

**Interfaces:** `roadConsequence(level, f, last, played: boolean)`: `played` is whether any week has been played (`v.history.length > 0`).

- [ ] **Step 1: Failing unit tests** in `price-row.test.ts`:

```ts
expect(roadConsequence('easy', null, null, false)).toBe("Opening price. We'll have attendance to go on next week.");
expect(roadConsequence('easy', { mid: 7217.4, low: 6000, high: 8000, gateLow: 1148200, gateHigh: 1318700 }, null, true)).toBe('~7,217 paid · $11,482–$13,187 at the gate');
expect(roadConsequence('standard', { mid: 7217, low: 6900, high: 7600, gateLow: 0, gateHigh: 0 }, null, true)).toBe('6,900–7,600 paid');
expect(roadConsequence('hard', null, null, true)).toBe('no loop nights ran last week');
```

  Existing cases gain `true`.
- [ ] **Step 2:** `pnpm -s vitest run packages/web/test/price-row.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement; `roadConsequenceText` passes `v.history.length > 0`.
- [ ] **Step 4:** Same command. Expected: PASS.
- [ ] **Step 5: Failing browser assertion in check 128:** in its week loop, in the visiting star's last-date week (the slip's action is the loss ask), click `#sat-slip-go` and assert `document.activeElement.id` starts with `visitor-loss-`. Build, run 128. Expected: FAIL (focus on a town select).
- [ ] **Step 6: Implement** in `satSlipBox`'s `go`: focus `#visitor-counter`, else the checked `input[name="visitor-loss"]` (else the first), else the first select.
- [ ] **Step 7:** Rebuild, run 128. Expected: PASS.
- [ ] **Step 8: Commit** "Office minors: Opening price only before the first week; the slip focuses the loss ask".

### Task 5: Measure, docs, suite, merge, publish

**Files:** Modify `docs/DECISIONS.md` (new I-entry after I300: I301 unless taken), `docs/BACKLOG.md` (57: the rollout's first slice built; the deferred minors list loses the two fixed).

- [ ] **Step 1:** `pnpm build:web`; measure after with the same script → `$S/oplans/measure-after.log`. Record before → after in the I-entry, with the desk's words before the first choice against the 60-word target (met or missed, said plainly).
- [ ] **Step 2:** Write the I-entry: what changed, the state words, the checks touched (128, 142, 143), the measures; update backlog 57.
- [ ] **Step 3:** `pnpm check` (remove `sub.cjs` first). Expected: clean.
- [ ] **Step 4:** Full browser suite from the built dist, output to `$S/oplans/suite.log`. Expected: all pass (365 + 0 new checks), exit 0. Don't rebuild while it runs.
- [ ] **Step 5:** Commit docs; whole-branch review (executing-plans' final review); fixes as that skill says.
- [ ] **Step 6:** Merge `office-plans` into main, push; build in `$S/wt-main`; publish to https://claude.ai/artifact/KPKjPcxMHdncsVmhiM6Mbw.
