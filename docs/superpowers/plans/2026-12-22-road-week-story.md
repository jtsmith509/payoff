# Road Week Story Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Courier tells a loop week as one town's night, and the bout lines and Your Calls stop counting nights.

**Architecture:** Words only, in `packages/web`. `courier.ts` gains a story-night picker and a keyed headline choice; `loopLead` and `boutGroups` change their wording; three sentences in `main.ts` change. No engine or save change.

**Tech Stack:** TypeScript, vitest (`packages/web/test`), the browser suite (`packages/web/test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-22-road-week-story-design.md`

## Global Constraints

- Version 274, decision I407, browser checks 700 onward.
- No count of nights in any loop wording: no "nights running", "N times" for a whole-week repeat, or "on all N nights".
- Same save, same words: every choice comes from the week's facts (week number, day, crowds, stars). No `Math.random`.
- "Again"/"another" only when the story's night is not the first night of the series.
- Mixed results across nights keep today's per-result listing.
- `ideas.ts` and `towns.ts` counts across weeks are unchanged. The bout file keeps its night-by-night table.
- Hard shows no estimates (as today).

## Review Focus

1. A loop of two nights: "both nights", never "all week", and the headline still names a town.
2. A week whose story night is Monday: no "again"/"another" in the headline.
3. Capacity 0 on every night (older saves): no sell-out branch, no "only N turned up" contrast; falls to the biggest crowd.
4. A bout that ran on only some loop nights (added after a substitution) with the same result each time: "each night it ran", not "all week".
5. Reload of a saved week: the same headline (key is week and day, not render order).

---

### Task 1: The story's night and the Courier lead

**Files:**
- Modify: `packages/media/src/index.ts` (export the existing `pickIndex`)
- Modify: `packages/web/src/courier.ts`
- Modify: `packages/web/src/main.ts` (the three `loopLead(` calls pass the week)
- Test: `packages/web/test/courier.test.ts`

**Interfaces:**
- Produces: `export function storyNight(loop: readonly NightLine[]): NightLine | null` and `export function loopLead(nights: readonly NightLine[], week: number): { headline: string; lead: string } | null` in `courier.ts`. `export const pickIndex` from `@payoff/media`.

- [ ] **Step 1: Write the failing tests** (replace the old `loopLead` expectations in the first `describe`)

```ts
it('picks the sold-out night, else a standout main event, else the biggest crowd, earlier on ties', () => {
  expect(storyNight(nights)?.town).toBe('Port Quinlan');
  const noSell = nights.map((n, i) => i === 0 ? { ...n, attendance: 3999 } : n);
  expect(storyNight(noSell)?.town).toBe('Port Quinlan'); // biggest crowd
  const star = noSell.map((n, i) => i === 3 ? { ...n, matches: [{ ...top, critic: 3.5 }] } : n);
  expect(storyNight(star)?.town).toBe('Cedar Falls'); // 3.5 is ≥ 0.5 above the 2.7 average
  expect(storyNight(nights.map(n => ({ ...n, capacity: 0 })))?.town).toBe('Port Quinlan');
});
it('tells one town\'s night without counting the week', () => {
  const lead = loopLead(nights, 12)!;
  expect(lead.headline).toMatch(/Port Quinlan/);
  expect(lead.headline).not.toMatch(/again|another|running|\btimes\b/);
  expect(lead.lead).toBe('4,000 filled the hall in Port Quinlan on Monday, the best house of the week, to see Lefty Logan win on a disqualification. It ended the same way at every stop on the loop; only 142 turned up in Lone Pine.');
  const late = nights.map((n, i) => i === 0 ? { ...n, attendance: 3000 } : i === 3 ? { ...n, attendance: 1200 } : n);
  expect(loopLead(late, 12)!.headline).toMatch(/Cedar Falls/);
  expect(loopLead(late, 12)!.headline).toMatch(/again|another|still/);
  expect(loopLead(nights, 12)).toEqual(loopLead(nights, 12));
  expect(new Set([1, 2, 3, 4, 5, 6].map(w => loopLead(nights, w)!.headline)).size).toBeGreaterThan(1);
  expect(loopLead(nights.map(n => ({ ...n, capacity: 0 })), 12)!.lead).not.toMatch(/filled|only/);
});
```

Keep the existing `toBeNull` cases (one night, a changed result, a missing day, no matches) with the new second argument, and the draw case (`/No winner|level/`).

- [ ] **Step 2: Run it to verify it fails**

Run: `pnpm --filter ./packages/web exec vitest run test/courier.test.ts`
Expected: FAIL (`storyNight` is not exported; old headline text)

- [ ] **Step 3: Implement**

`storyNight`: among the nights `seriesOf` accepts (return null when it returns null), the largest sold-out night (`capacity > 0 && attendance === capacity`); else the night whose main event `critic` is ≥ 0.5 above the mean of the rated main events; else the largest `attendance`; ties to the earlier night.

`loopLead(nights, week)`: key `` `${week}/${night.day}` ``, `pick = xs => xs[pickIndex(key, xs.length)]`, `again = night !== nights[0]`, short names as today (`short`), T = the night's town.

| Result | again | first night |
|---|---|---|
| dq | `${L} thrown out again in ${T}` · `${T} sees ${L} disqualified again` | `${L} thrown out in ${T}` · `${T} sees ${L} disqualified` |
| dirty | `${W} steals another in ${T}` · `${W} gets away with it again in ${T}` | `${W} steals one in ${T}` · `${W} gets away with it in ${T}` |
| clean | `${W} too much for ${L} in ${T}` · `${W} still too much for ${L} in ${T}` (second only when again) | `${W} too much for ${L} in ${T}` · `${W} beats ${L} in ${T}` |
| draw | `No winner again in ${T}` · `${A} and ${B} still level in ${T}` | `No winner in ${T}` · `${A} and ${B} level in ${T}` |

Lead = opener + week clause. Full day names (Mon → Monday). Clause (full names): dq `${winner} win on a disqualification`; dirty `${winner} get away with one over ${loser}`; clean `${winner} beat ${loser}`; draw `${a} and ${b} fight to a draw`.
- sold out: `${n} filled the hall in ${T} on ${Day}, the best house of the week, to see ${clause}.`
- standout: `In ${T} on ${Day}, the week's best main event: ${n} saw ${clause}.`
- biggest crowd: `${n} came out in ${T} on ${Day}, the biggest crowd of the week, to see ${clause}.`
- then ` It ended the same way at every stop on the loop` + (a night other than the story's with `capacity > 0 && attendance * 3 < capacity` and fewer people, the smallest such: `; only ${n} ${fan|fans} turned up in ${town}`) + `.`

Export `pickIndex` from `packages/media/src/index.ts` and import it. In `main.ts` pass `r.week` at lines ~17126, ~17146, ~17379.

- [ ] **Step 4: Run tests**

Run: `pnpm --filter ./packages/web exec vitest run test/courier.test.ts test/october.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git commit -m "Courier: tell the loop week as one town's night (I407)" -- packages/media/src/index.ts packages/web/src/courier.ts packages/web/src/main.ts packages/web/test/courier.test.ts
```

### Task 2: Bout lines, Your Calls and the bout file stop counting

**Files:**
- Modify: `packages/web/src/courier.ts` (`boutGroups`)
- Modify: `packages/web/src/main.ts` (Your Calls near line 2800; bout file summary near line 17260)
- Test: `packages/web/test/courier.test.ts`

**Interfaces:**
- Consumes: nothing new from Task 1.
- Produces: `boutGroups` keeps its return shape `{ runs, decision, critic }[]`.

- [ ] **Step 1: Write the failing tests** (in `every pairing in the Courier`)

```ts
it('says all week, both nights or each night it ran, and names the best night', () => {
  const all = boutGroups(road)[1]!; // four loop nights, same DQ, critic 2.5 each
  expect(all.decision).toBe('Lefty Logan won by DQ all week');
  expect(all.critic).toBe('Critic · 2.5★ every night');
  expect(boutGroups(road.slice(0, 2))[1]!.decision).toBe('Lefty Logan won by DQ both nights');
  const varied = road.map((n, i) => ({ ...n, matches: [n.matches[0]!, { ...top, critic: [2, 2.5, 3, 2][i]! }] }));
  expect(boutGroups(varied)[1]!.critic).toBe('Critic · 2.5★ average, best 3★ in Cedar Falls');
  const late = road.map((n, i) => i < 2 ? { ...n, matches: [n.matches[0]!] } : n);
  expect(boutGroups(late).find(g => g.runs[0]!.m.slot === 'main')!.decision).toBe('Lefty Logan won by DQ each night it ran');
  const draws = road.map(n => ({ ...n, matches: [{ ...top, winner: null, finish: 'draw' as const }] }));
  expect(boutGroups(draws)[0]!.decision).toBe('All week · Time-limit draw · 15 min');
});
```

Update the old `'… four times'` expectation to `'… all week'`. Mixed results (`clean three times` beside `by DQ`) stay as they are.

- [ ] **Step 2: Run it to verify it fails**

Run: `pnpm --filter ./packages/web exec vitest run test/courier.test.ts`
Expected: FAIL (`four times`)

- [ ] **Step 3: Implement**

In `boutGroups`, when every run gives one decision and there is more than one run: suffix ` all week` when the runs cover every loop night passed in (` both nights` when that is two), else ` each night it ran`; a decision containing ` · ` takes the phrase as a capitalised prefix (`All week · …`). Critic when more than one run is rated: all equal → `Critic · ${x}★ every night`; else `Critic · ${avg}★ average, best ${best}★ in ${town}` (earliest town on a tie), with today's ` (r of n rated)` suffix when some are unrated. One rated run stays `${stars}★`.

In `main.ts`, Your Calls: ` on all ${words[n]} nights` becomes the same three phrases (the bout's nights against the week's loop nights), and ` for the ${n}-night average` becomes ` for the week's average`. The bout file summary uses the same three phrases. Its mixed-results line (`N nights: …`) stays.

- [ ] **Step 4: Run tests**

Run: `pnpm --filter ./packages/web exec vitest run`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git commit -m "Bout lines and Your Calls say all week, not a count (I407)" -- packages/web/src/courier.ts packages/web/src/main.ts packages/web/test/courier.test.ts
```

### Task 3: Browser checks, docs, release gate

**Files:**
- Modify: `packages/web/test-browser/smoke.cjs`
- Modify: `docs/DECISIONS.md` (I407, newest first under Implementation decisions), `docs/BACKLOG.md` (127 status: built, Version 274), `docs/INTEGRATION-PLAN.md` (row 274)

- [ ] **Step 1: Update old checks.** `grep -n "nights running\|on all \\\\w+ nights\|times'" packages/web/test-browser/smoke.cjs`: change the regexes in checks near lines 4132 and 6453 to accept `(all week|both nights|each night it ran)` and `for the week's average`. Check near 21970 keeps its negative test.

- [ ] **Step 2: Add check 700.** Start a fresh game, run a loop week with the booker's card (as check near 6453 does), open the results. Assert: the banner and lead match none of `/nights running|\b(two|three|four|five) times\b|on all \w+ nights/i`; the banner names one of the week's loop towns; after a reload the banner text is identical; no console errors.

- [ ] **Step 3: Run the checks.** Build (`pnpm --filter ./packages/web build`), then a `zz-274.cjs` copy limited to 700 and the edited checks via `python3 S0/mkzz.py`; run it with node; delete the copy.
Expected: all pass.

- [ ] **Step 4: Docs and gate.** Write I407 (what changed, the picker rule, the phrase rules, what stayed). Run `VITEST_MAX_WORKERS=1 pnpm check`.
Expected: exit 0.

- [ ] **Step 5: Commit**

```bash
git commit -m "Check 700 and docs for the road week story (I407)" -- packages/web/test-browser/smoke.cjs docs/DECISIONS.md docs/BACKLOG.md docs/INTEGRATION-PLAN.md
```
