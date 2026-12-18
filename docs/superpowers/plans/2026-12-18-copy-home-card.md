# Copy pass release 1 (Home and the card) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put the copy deck's §2 (Home) and §5 (the card and the booker) lines into the game as written, and remove the
duplicates they replace.

**Architecture:** Copy changes where each line is made: pure hub modules (`hub/next.ts`, `hub/calls.ts`,
`hub/model.ts`), `ideas.ts`, `styles.ts`, `crowd-scope.ts`, one new pure module `builder-copy.ts`, and their wiring in
`main.ts` and `ui/Home.tsx`. Task 1 moves every wording-matched link to a stable key first, so later rewording can't
break focus.

**Tech Stack:** TypeScript, Preact (ui/*.tsx), hand-built DOM `h()` in main.ts, vitest, Playwright smoke checks
(`packages/web/test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-18-copy-home-card-design.md` (approved). The owner's deck is at
`/root/.claude/uploads/0c8c0043-164d-57f3-a845-c0af69538437/8a12247b-PAYOFF-Copy-Deck.md` (§2 L26, §5 L119, §10 L254).

## Global Constraints

- Bold deck lines go in word for word; braces take real game values.
- Never "his/her/him/himself" for a wrestler in code-built copy: use `pro(id)` (or `Pronouns` in pure modules) or no pronoun.
- The booker's short name is the first word of `bookerName` ("Stan Colter" → "Stan"): `bookerShort(name: string): string` in `hub/model.ts`.
- 1952 era words: never "taped", "audition", "pilot fee", "episode" in page strings (the era-words test).
- Minus signs in copy are U+2212 (−).
- No rule, number or forecast changes. Element ids that browser checks use stay unless a task says otherwise.
- Commits: named files only (never `git add packages/web`), trailer as in the repo's recent commits. No model IDs.
- Commands from the worktree root: units `npx vitest run packages/web/test`, types `npx tsc --noEmit -p packages/web`,
  build `cd packages/web && npx tsx build.ts`, targeted browser checks
  `bash $S/runchecks.sh <wt>/packages/web test-browser/smoke.cjs "<ids>" <log>` (S = the session scratchpad).

## Review Focus

1. A Home with one week of gate history: the tile reads **Last week's gate**, never "Avg. weekly gate · 1 weeks" (Task 3 test).
2. The hottest feud is the hero's own pair and no other feud runs: no feud tile, no empty tile (Task 3 test).
3. A plan stop with no conflict list: the week button reads **Review plan**, never an empty "Review conflict" (Task 2 test).
4. The headliner left after the plan was made: one row **{name} is out · Replace headliner**, and no date tile repeating it (Task 3 test).
5. All bouts locked: the handoff button never offers "the other 0" (Task 5 test).

---

### Task 1: Stable keys for wording-matched links

**Files:**
- Create: `packages/web/src/builder-copy.ts`, `packages/web/test/builder-copy.test.ts`
- Modify: `packages/web/src/hub/facts.ts`, `packages/web/src/hub/calls.ts`, `packages/web/src/ui/Home.tsx`, `packages/web/src/main.ts` (whyNot, nextTo, whyClass, nextLink, ideasLock, refreshBout)
- Test: `packages/web/test/hub-calls.test.ts`

**Interfaces:**
- Produces: `Call.after?: 'office' | 'deals' | 'recovery' | 'refusal' | 'card'` (facts.ts), set on every waiting row in `callsFor`.
- Produces (builder-copy.ts): `type LockKey = 'pick-one' | 'pick-pair' | 'stale-call' | 'winner' | 'finish' | 'length' | 'minutes' | 'stip-min' | 'draw-min' | 'feud-call' | 'room'`;
  `lockTarget(key: LockKey): 'step-winner' | 'step-finish' | 'feud-call' | 'length' | null`.
- In main.ts `whyNot()` returns `{ key: LockKey; text: string } | null` with today's texts unchanged.

- [ ] **Step 1: Failing tests.** In `hub-calls.test.ts`: `it('waiting rows carry what they wait on')`: renewal step with call open → the call row has `after: 'deals'`; owner step → `'office'`; recovery → `'recovery'`; broadcastLater at cards → broadcast row `after: 'card'`; at refusal → `'refusal'`. In `builder-copy.test.ts`: `lockTarget('winner') === 'step-winner'`, `'finish'` → `'step-finish'`, `'feud-call'` → `'feud-call'`, each of `'length' | 'minutes' | 'room' | 'stip-min' | 'draw-min'` → `'length'`, `'pick-pair'` → `null`.
- [ ] **Step 2: Run** `npx vitest run packages/web/test/hub-calls.test.ts packages/web/test/builder-copy.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** `callsFor` sets `after` beside each waiting `line`. `Home.tsx` replaces the `BLOCKER` text map with a key map (`office → call-open-office`, `deals → call-open-renewal`, `recovery → call-open-recovery`, `refusal → call-open-refusal`, `card → call-open-call`) and `toBlocker(call.after)`; the fallbacks (`home-first`, `home-call`, `home-continue`, `[data-week-button]`) stay. In main.ts, `whyNot` returns the key with each text, `nextTo` takes the key through `lockTarget` (length still resolves to `bout-minutes` or `step-minutes`), and `whyClass` tests the key (`winner | finish | length`) not the text. No visible wording changes in this task.
- [ ] **Step 4: Run** units and tsc. Expected: PASS, clean.
- [ ] **Step 5: Build and run** browser checks that open the builder's Next link and Home's waiting links (grep smoke.cjs for `goto-next`, `why-call-`, `toBlocker`, `After the`). Expected: all ok.
- [ ] **Step 6: Commit** "Stable keys for the builder's lock reasons and Home's waiting links".

### Task 2: The week button's words

**Files:**
- Modify: `packages/web/src/hub/next.ts`, `packages/web/src/hub/facts.ts`, `packages/web/src/hub/calls.ts`
- Test: `packages/web/test/hub-next.test.ts` (update the 17 old-wording expectations), `packages/web/test/hub-calls.test.ts`

**Interfaces:**
- Produces: `WeekFacts.planConflict: string | null`, the first conflicting plan's text (`planText(c.plan, …)`), or null.
- Produces: `faultLabel(key: string): string` exported from `hub/next.ts`.

- [ ] **Step 1: Failing tests (exact values).**
  - building: `{ label: 'Finish card', sub: null, id: 'week-card', act: 'card' }`.
  - called/booker: `{ label: 'Approve & run ▶', sub: null, id: 'approve-run', act: 'approve' }`.
  - broadcastLater: `{ label: 'Approve card ▶', sub: 'Broadcast next', … }`.
  - step run: `{ label: 'Run week ▶', sub: null, id: 'run-week', act: 'run' }`.
  - one owed call with `who`: label `Answer Sid Tully`, sub its line. One owed call without `who`: label `Answer ${title}` (e.g. `Answer Opening prices`).
  - two owed: `{ label: 'Answer A', sub: '2 calls waiting', … opens the first }`.
  - planAsk with `planConflict: 'Hale vs Boyle: keep it going'`: `{ label: 'Review conflict', sub: 'Hale vs Boyle: keep it going', id: 'week-answer', act: 'panel', panel: 'plans' }`; with `planConflict: null`: label `Review plan`, sub null.
  - fault: `faultLabel('owner') === 'Fix the office'`, `'cards'` → `'Fix the card'`, `'refusal:x'` → `'Fix the refusal'`, `'renewal:x'` → `'Fix the offer'`, `'broadcast'` → `'Fix the broadcast'`, `'error'` → `'Fix the week'`, anything else → `'Fix the broken finish'`; the action's sub is `f.fault.message`.
  - calls: the building call row reads title `Finish card`, line `The card is started`.
- [ ] **Step 2: Run** `npx vitest run packages/web/test/hub-next.test.ts packages/web/test/hub-calls.test.ts`. Expected: FAIL on the new values.
- [ ] **Step 3: Implement** in next.ts and calls.ts; add `planConflict` to `WeekFacts` (main.ts sets it at ~L4103 from `planAsk.conflicts[0]` with the plans strip's `planText`; the test base gets `planConflict: null`).
- [ ] **Step 4: Run** units and tsc. Expected: PASS, clean.
- [ ] **Step 5: Commit** "Week button: Finish card, Run week, Approve & run, Review conflict, Fix {what}".

### Task 3: Home's model

**Files:**
- Modify: `packages/web/src/hub/model.ts`, `packages/web/src/hub/facts.ts`, `packages/web/src/hub/calls.ts`, `packages/web/src/crowd-scope.ts`
- Test: `packages/web/test/hub-model.test.ts`, `packages/web/test/hub-calls.test.ts`, `packages/web/test/crowd-scope.test.ts`

**Interfaces:**
- Produces (model.ts): `bookerShort(name: string): string`; `tileFeud<T extends { a: string; b: string }>(ranked: readonly T[], pair: readonly [string, string] | null): T | null` (the first whose pair differs from `pair`, either order).
- Changes: `HubModel.big.night` now carries the pair label: `"Stan's pick · Mon–Fri · 5 towns"`; `big.pairLabel` is removed. `Tile` gate becomes `{ kind: 'gate'; head: string; figure: string; weeks: readonly number[] }`. `HubFacts.gate` gains `n: number` (weeks averaged).
- Changes: `WeekFacts.headliner` becomes `{ label: string; weeks: number; out: string | null } | null` (shown when there's no plan, or the plan's wrestler is out; `out` is that wrestler's name). `callAction` headliner: `c.act ?? 'Choose headliner'`.
- Changes: `HubFacts.date` gains nothing; `hubModel(f, calls)` skips the date tile when `calls` has a `headliner` row.

- [ ] **Step 1: Failing tests (exact values).**
  - `bookerShort('Stan Colter') === 'Stan'`, `bookerShort('Stan') === 'Stan'`.
  - night line, loop with booker pair: `Stan's pick · Mon–Fri · 5 towns`; one town: `· 1 town`; Saturday: `Stan's pick · {label} · {date} · {town} · 4,000 seats`; editing: `Editing · Mon–Fri · 5 towns`; locked: `Locked · …`; office-first or no pair: the night alone, without "The loop".
  - `bigLine` for building is null.
  - chips: heat chip label `Heat`.
  - `roadChip({ kind: 'range', lo: 6450, hi: 7319, nights: 5 })` → `{ label: 'Forecast for 5 nights', value: '6,450–7,319 paid' }`; one night → label `Forecast`; words → `{ label: 'Forecast', value: text }`.
  - gate: `n: 4` → head `Avg. weekly gate · 4 weeks`; `n: 1` → `Last week's gate`.
  - `tileFeud([{a:'x',b:'y'},{a:'p',b:'q'}], ['y','x'])` → the p/q entry; only the hero's pair → null; `pair` null → the first.
  - headliner row: `{ label: 'Lamplight Classic', weeks: 11, out: null }` → title `Lamplight Classic`, line `11 weeks away`, act `Choose headliner`; `weeks: 1` → `1 week away`; `weeks: 0` → `This week`; `out: 'Hale'` → line `Hale is out`, act `Replace headliner`.
  - `hubModel` with a headliner row and a classic `date`: no `date` tile; without the row: the date tile as before.
- [ ] **Step 2: Run** the three test files. Expected: FAIL.
- [ ] **Step 3: Implement.** `pairLabelOf` uses `bookerShort`. `nightLine` drops `The loop · `. Delete the `pairLabel` field and the `fo-label` paragraph's model.
- [ ] **Step 4: Run** units and tsc. tsc fails in main.ts and Home.tsx until Task 4: fix only type errors there in this task (pass `n`, build the new `headliner` shape at main.ts ~L4112 using `headlinerPlan()` and the plan's wrestler's name, and render `t.head`). Expected: PASS, clean.
- [ ] **Step 5: Commit** "Home model: Stan's pick on the night line, one Classic row, gate and road wording".

### Task 4: Home's screen

**Files:**
- Modify: `packages/web/src/ui/Home.tsx`, `packages/web/src/ui/frame.css`, `packages/web/src/main.ts` (hubFacts ~L4540–4600, onBig, lastWeekLine ~L15230)

**Interfaces:**
- Consumes: Task 3's `tileFeud`, the gate `head`, the `night` with the label.
- Produces: `BigAct` gains `'feud'` (the heat link). The heat chip's value is `<button class="link" id="chip-heat">`.

- [ ] **Step 1:** `Home.tsx`: the `decision-title` heading gets `class="home-head visually-hidden"` and reads `The main event`; no `fo-label` paragraph; `building` shows only Delegate…; `call` on a phone shows only Other ways (the dock carries Call the main event); the heat chip's value is the `chip-heat` link calling `onBig('feud')`; the gate tile's head is `t.head` with no `<small>` line.
- [ ] **Step 2:** main.ts: `onBig('feud')` does what the feud tile's click does for the hero's pair; the feud tile's facts come from `tileFeud(ranked feuds, hero pair ids)`; `gate.n = last4.length`; `lastWeekLine` drops the `See the results` button, the headline becomes `button.link#see-results` holding `b#lw-headline` after `Week 40 · ` (`weekLabel(r.week, false).split(' · ')[0]`), and `data-fold` ends at the net (no "See the results"). Remove `.fo-label` from frame.css.
- [ ] **Step 3:** tsc, units, build. Expected: clean, PASS.
- [ ] **Step 4:** Browser: update and run the Home checks (222, 259 and any check matching `fo-label`, `big-line`, `home-continue`, `see-results`, `tile-gate`, `tile-feud`, `Road crowd`, `Feud heat`, `Your decision`). Add to check 222: the night line starts `Stan's pick · `; with the hero pair hottest, `#tile-feud` shows another pair or is absent; `#chip-heat` opens Feuds. Expected: all ok, at 390 px and 1280 px.
- [ ] **Step 5: Commit** "Home: one Finish card, heat links to its feud, last week's headline is the link".

### Task 5: The card builder's words

**Files:**
- Modify: `packages/web/src/ideas.ts`, `packages/web/src/styles.ts`, `packages/web/src/builder-copy.ts`, `packages/web/src/help-copy.ts`, `packages/web/src/main.ts` (L10371, L12097–12130, L12470–12610, L12640–12650, L12813–12880, L13128)
- Test: `packages/web/test/ideas.test.ts`, `packages/web/test/styles.test.ts`, `packages/web/test/builder-copy.test.ts`, `packages/web/test/help-copy.test.ts`

**Interfaces:**
- Produces (ideas.ts): `ideaLine(idea: BoutIdea, minutes: number, name: (id: string) => string): string`.
- Produces (builder-copy.ts): `handoffLabel(open: number, size: number, booker: string): string`; `lengthLine(best: number, tire: number): string`.
- Produces (help-copy.ts): `forecastHelp(booker: string, starGoal: boolean): HelpSection[]`.

- [ ] **Step 1: Failing tests (exact values).**
  - `ideaLine`: clean → `The Midnight Condor wins clean · 14 min`; dq → `Sid Tully by DQ · 16 min`; dirty → `X wins dirty · 12 min`; settle codes (`settle_payback | settle_best | settle_upset`) → `X ends it clean · 18 min`, `X ends it by DQ · …`, `X ends it dirty · …`.
  - `ideaReason` with `escapes: 2`, Normal, loser pronouns he → starts `That's twice he's slipped away`; `escapes: 3` → `That's three times she's slipped away` (she pronouns); Hard → contains `keeps slipping away` and no count.
  - `crowdSay('Harbor City', mark, ['dq'])` → `Harbor City'll take a DQ.`; mark with `['dirty']` → `Harbor City'll take a dirty finish.`; smart → `Millbrook's had enough.`.
  - `handoffLabel(6, 6, 'Stan')` → `Let Stan book all 6`; `(4, 6, 'Stan')` → `Let Stan book the other 4`; `(1, 6, 'Stan')` → `Let Stan book the last bout`; `(0, 6, 'Stan')` → `Finish card`.
  - `lengthLine(16, 21)` → `Best around 16 min · Fatigue after about 21`.
  - `forecastHelp('Stan', true)` text is `Stan estimates the match. The critic's score can differ. Official stars decide the goal.`; with `false`, the last sentence is absent.
- [ ] **Step 2: Run** the four test files. Expected: FAIL.
- [ ] **Step 3: Implement the pure parts.**
- [ ] **Step 4: Wire main.ts.**
  - Cut the `Build from the main event down…` note.
  - The card note reads `${lockedCount} of ${size} locked`.
  - Each idea button shows `ideaLine(...)`. Only idea 0 carries a badge `${bookerShort(bookerName())}'s pick`; no `Alternative` mark; no separate booking line. The reason line appears only when `reasonAdds(x.why)`.
  - `minWhy` (non-draw, non-stip) and `#forecast-length` use `lengthLine`. `pitchLength` stays.
  - `#range-explain` and `RANGE_KEY` go. A `helpCard('forecast-help', 'About the forecast', forecastHelp(...))` sits after the forecast line. `starGoal` is true only in Road to December and The First Champion runs.
  - Lock reasons read `Choose winner.`, `Choose finish.`, `Choose length.` (keys unchanged). `nextLink` shows the reason itself, with no `Next: ` prefix.
  - `#complete-card` reads `handoffLabel(size - lockedCount, size, bookerShort(bookerName()))`, and its `aria-describedby="handoff-line"` and the line go. `#handoff-body`'s bold line goes. Its note and the guide text at L10371 name the new button label.
- [ ] **Step 5:** units, tsc, build; browser checks matching `booker-ideas`, `idea-0`, `idea-1`, `complete-card`, `handoff`, `range-explain`, `forecast-length`, `goto-next`, `Choose the`, `card-note`, `crowd`. Expected: all ok. Add: 0, 1 and several locked bouts show `Let Stan book all 6`, `the other 5`, `the last bout`; a missing winner's link reads `Choose winner` and focuses the Winner step.
- [ ] **Step 6: Commit** "Card builder: one line per idea, Let Stan book, Best around, forecast help".

### Task 6: Office slip and plan picks

**Files:**
- Modify: `packages/web/src/main.ts` (officePriorities ~L10189, Saturdays plan ~L10050, Bids plan ~L16140)

- [ ] **Step 1:** The deal slip's text is `${name} · Deal ends Week ${wk}`. Then the estimate: on Easy `Estimated value · $191/week`; on Normal `Estimated value · $170–$215/week`, with the same rounding as `worthText`; on Hard nothing. Keep the mark and the file link. Drop the `Coming up · ` prefix for this kind only.
- [ ] **Step 2:** Both plan buttons read `Use this week's picks`. A note beside each lists what pressing changes, joined with ` · `: `{Town} price → {price}` for a price, `{name}'s terms` for a manager's ask. Keep `aria-pressed` and the Edited mark.
- [ ] **Step 3:** tsc, build. Run browser checks matching `office-priority`, `sat-plan-`, `bids-plan-`. Expected: all ok, with assertions updated.
- [ ] **Step 4: Commit** "Office slip: Deal ends Week; plans: Use this week's picks".

### Task 7: Suite, docs, ship prep

**Files:**
- Modify: `packages/web/test-browser/smoke.cjs` (any remaining old wording), `docs/DECISIONS.md` (I365), `docs/BACKLOG.md` (99: §2 and §5 done)

- [ ] **Step 1:** `grep -nE "Booker finishes card|Booker's pick|Alternative|ideal length|main event first ·|See the results|a week at the gate|Card in progress|Run the week|Approve the card|Answer: |Stan Colter's pick|will forgive|tired of finishes|books all|Choose the (winner|finish|length)|Next: Choose|Set this week|deal runs out|No headliner plan|Road crowd|Feud heat" packages/web/test-browser/smoke.cjs packages/web/src`. Expected: no hits except comments about history.
- [ ] **Step 2:** units, tsc, `pnpm -s check` (after removing any `zz-*` file). Expected: PASS, clean.
- [ ] **Step 3:** Full browser suite from a snapshot (`snap-232`). Expected: 0 failed.
- [ ] **Step 4:** Append I365 (the rulings from the spec) and update BACKLOG 99. Commit "Copy pass release 1: docs".

### Amendment: audit fold-ins A01, A02, A05 (owner: "Fold in, run Native")

- **Task 3 adds:**
  - `loopSpan(days: readonly string[]): string` in `hub/model.ts`. Tests: `['Mon','Tue','Wed','Thu','Fri']` → `Mon–Fri`, `['Tue','Wed','Thu','Fri']` → `Tue–Fri`, `['Wed']` → `Wed`, `[]` → `''`.
  - `RoadCrowd` range gains `towns: number` (all loop towns) and `missing: readonly string[]` (names of loop towns with no estimate); `nights` stays the covered count.
  - `roadChip` tests:
    - complete (5 covered, no missing) → `{ label: 'Forecast for 5 nights', value: '6,450–7,319 paid' }`;
    - incomplete (4 of 5, missing `['Harbor City']`) → `{ label: 'Forecast for 4 of 5 towns', value: '1,910–2,780 paid', gap: 'No estimate yet for Harbor City' }`;
    - two missing → `No estimate yet for Harbor City and Lone Pine`.
  - The chip type gains an optional `gap`, which Home renders as a note under the chips.
- **Task 4 adds:**
  - `hubFacts` builds `night.days` from `loopSpan(weekNights(cal).filter(loop).map(day))`, and the Office's `price-label` note uses the same span.
  - `cardCrowdRange` returns `towns` and `missing` by comparing `loopTowns(...)` ids with the forecast's town ids. The call's crowd line (`cardCrowd.line`) appends ` No estimate yet for {names}.` when something is missing.
  - Browser: a new game's Week 1 night line reads `Tue–Fri` (check 222 or the opening check).
- **Task 5 adds `crowdSay` (replacing the deck-only tests):**
  - mark, `['dq']` → `Harbor City'll take a DQ.`; `['dirty']` → `…'ll take a dirty finish.`; `['draw']` → `…'ll take a draw.`;
  - mark, two or more of any → `Harbor City usually gives us some leeway.`;
  - smart, any → `Millbrook's had enough.`;
  - ordinary or empty → null, as now.
