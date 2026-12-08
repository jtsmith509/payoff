# Text Pilot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Three Saturdays opening and Office, the broadcast desk and an ordinary week's results quick to read. Each fact gets one home, and the controls get three degrees of depth everywhere. The game's information and voice stay.

**Architecture:** Approach A from the design: edit each screen where it is drawn in `packages/web/src/main.ts`. The copy that can be pure moves into small modules with unit tests: `saturdays.ts` (existing), and new `price-row.ts`, `broadcast-copy.ts` and `results-copy.ts`. The DOM is proven by browser checks in `smoke.cjs`, because no web unit test imports `main.ts`. Styles change in `page.html` only.

**Tech Stack:** TypeScript, the `h()` hyperscript helper, vitest (`packages/web/test`), Playwright smoke suite (`packages/web/test-browser/smoke.cjs`), pnpm.

**Spec:** `docs/TEXT-PLAN.md` (approved 2026-12-08, with decision 9). Read it beside this plan. This plan argues from it and does not repeat its sketches.

## Global Constraints

- Page only. Change `packages/web/src/*.ts`, `page.html`, `packages/web/test/*`, `smoke.cjs`, plus one engine *test* assertion (Task 2). No engine source, save version, balance or harness change. `ENGINE_VERSION` stays.
- Keep the information: "Each screen still shows on every level what it shows now. Explanations move into details the player can open; no fact is removed."
- A deadline, a cost, a target or a risk stays beside its choice.
- No leaking across levels. Normal and Hard gain none of Easy's advice. No level gains a figure, except the rent warning.
- I297 Saturday rules stand. Easy shows the central estimate, with the range in a detail. Normal shows the range. Hard shows none.
- Where the same words must appear twice, one function writes both.
- Saves and old reports load and read as before. Saved reports keep their saved decision lines.
- Text checks read `innerText` (I297). Checks that read changed wording are updated to the new wording, never loosened.
- Sizes: phone 390 × 844, desktop 1440 × 900. Both themes.
- Copper (`.primary`) is only for the button that moves the week forward (decision 9).
- Repo rules:
  - No temp files in the repo; scratch goes in `$S` (`/tmp/claude-0/-home-user-payoff/0c8c0043-164d-57f3-a845-c0af69538437/scratchpad`).
  - No model IDs anywhere.
  - Never force push.
  - Don't rebuild `dist` while a browser suite runs from it.
  - Every commit ends with:
    ```
    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
    Claude-Session: https://claude.ai/code/session_01NHnCSYJ5BGtXnXmPib5Zv2
    ```
- Work in `$S/wt-text` on branch `text-pilot`. The shell cwd resets after each command, so set `S=` and use absolute paths every time.

## Spec corrections (found mapping the code; settled here, written back into TEXT-PLAN in Task 9)

| The spec says | The code has | Settled as |
|---|---|---|
| `#price-row` | The road row is a `div.form-row` with no id (main ~7903) | Task 2 gives it `id="price-row"` |
| Port Adair fix merges before the pilot | Already in: `satDraftPrice` uses `officeSatPrice`; check 147 covers it | Build on it; nothing to redo |
| Checks read "Monday to Friday" (1) | No check reads it (only a comment in 104) | Nothing to update |
| Five checks read the opening's `intro-*` ids | 128 reads Three Saturdays' ids; 1, 42, 48, 49, 52, 100, 101, 112–118 and 132 read other scenarios' ids | Only 128 changes. The others' panels are untouched, and the run must keep them passing |
| Checks 142 and 144 read `#broadcast-plan-use` | Only 142 does | Keep 142 passing |
| "keep the 44px phone targets" | No such rule exists (form-row controls are 36px) | New controls (price steps, Talent, the slip's action) get `min-height: 44px` at `max-width: 640px`. Existing controls are unchanged. *(My call: a global 44px rule would re-lay every phone screen, which the pilot doesn't decide)* |
| Hide "Your calls" when there are none | Checks 112 and 114 `waitForSelector('#fp-calls')`; 121 reads `#bout-call` /^(Your\|You approved)/ from `r.decisions` | 112 and 114 wait for `#front-page`. The booker line stays in the report data (kind `booker`), so the bout file's `#bout-call` keeps it |

## Review Focus

1. **No visitor on the roster, or no prospect** (`satMen()` returns nulls). The opening shows no booker line, never a plan the Office isn't showing. The slip is absent when there is no visitor. Pinned by the unit tests for `satBookerLine` and `satSlip` (Tasks 4 and 5).
2. **An old saved report whose decision lines have no `kind`.** Every line still shows under "Your calls", as saved. Pinned by the `splitDecisions` unit test (Task 7).
3. **The price at the ends of its list.** − at the lowest price and + at the highest are disabled, and `stepPrice` clamps. Pinned by the `stepPrice` unit test and check 149 (Task 2).
4. **Hard leaks nothing new.** No rent warning, the road consequence is last week only, and broadcast choices carry no reach suffix. Pinned by unit tests (Tasks 2, 6) and check 149's Hard leg.
5. **A town that can't cover its rent even full** (`need > capacity`, today's "not even full"). It warns on Easy and Normal without a crowd figure. Pinned by the `rentWarning` unit test (Task 2).

---

### Task 0: Baseline: branch up to date, scratch tooling, before-measures and before-screens

**Files:**
- Create (scratch, not the repo):
  - `$S/text-pilot/measure.cjs`
  - `$S/text-pilot/allshots.cjs`
  - `$S/text-pilot/sheet.py`
- Modify: none in the repo except the merge commit

**Interfaces:**
- Produces:
  - `DIST=<dist dir> OUT=<dir> node $S/text-pilot/measure.cjs` gives `audit.json` and per-screen `.txt`/`.png` for the four audit screens at both widths.
  - `DIST=<dist dir> OUT=<dir> node $S/text-pilot/allshots.cjs` gives `<screen>-<light|dark>-<phone|desk>.png` for every screen.
  - `python3 $S/text-pilot/sheet.py <before> <after> <out.html>` gives a side-by-side contact sheet.

- [ ] **Step 1: Wait for review-058 to merge into main** (it is merging and publishing as v171 now). Then bring text-pilot up to date with a merge, not a rebase, because the branch is pushed:

```bash
S=/tmp/claude-0/-home-user-payoff/0c8c0043-164d-57f3-a845-c0af69538437/scratchpad; cd $S/wt-text && git fetch -q origin main && git merge --no-ff origin/main -m "Merge main (0.59.0, v171) into text-pilot" && pnpm install --frozen-lockfile && pnpm -s build:web
```
Expected: the merge is clean (the branch holds only docs), and the build succeeds.

- [ ] **Step 2: Copy `$S/text-audit/measure.cjs` to `$S/text-pilot/measure.cjs`.** Replace its two hard-coded `wt-main` paths: the served site comes from `process.env.DIST`, and Playwright is resolved from that worktree's `node_modules`. Run it against wt-text's dist into `$S/text-pilot/before/`. Expected: the four screens' word, prose and height figures match the "Why" table in TEXT-PLAN within a few percent. If they don't, stop and report.

- [ ] **Step 3: Write `$S/text-pilot/allshots.cjs`** from smoke.cjs's head (helpers `fresh`, `newRun`, `playOfficeWeek`, `runCards`, `playAheadTo`, `shimResults`).
  - Every screen in light and dark (`colorScheme`), at 390 × 844 and 1440 × 900.
  - The screens:
    - the title and New Game;
    - each scenario's opening and Office (Road, Channel 6, First Champion, Vacant Belt, Three Saturdays, the Bids, Sandbox);
    - the Cards and the builder;
    - Feuds, Roster, Inbox, Books;
    - the Talent file, the Show File, the calendar;
    - the broadcast desk (Channel 6 week 14, from the prepared position `c6-w14`);
    - an ordinary Road result and a big-week result;
    - the finale.
  - Then `sheet.py`, an HTML page of before/after pairs per screen.
  - Run it into `$S/text-pilot/before/all/`. Expected: one PNG per screen × theme × width, with no blank or error page. Look at five at random.

- [ ] **Step 4: Commit and push the merge** (the scratch tooling is not committed):

```bash
S=/tmp/claude-0/-home-user-payoff/0c8c0043-164d-57f3-a845-c0af69538437/scratchpad; cd $S/wt-text && git push -q origin text-pilot
```

---

### Task 1: Controls everywhere: three degrees of depth, the plans' secondary button, the step strip

**Files:**
- Modify: `packages/web/src/page.html`:
  - early button block ~73–94;
  - D146 controls block ~1557–1580;
  - `.steps` ~215–219 and ~2195–2196;
  - fields ~88.
- Modify: `packages/web/src/main.ts`:
  - `satPlans` ~6908 (`sat-plan-${id}-use`);
  - `bidsPlans` ~11954 (`bids-plan-${id}-use`);
  - `broadcastPanel` ~10610 (`broadcast-plan-use`).
- Test: `packages/web/test-browser/smoke.cjs`, new check **148**.

**Interfaces:**
- Produces:
  - the class `secondary` is the raised, non-copper button;
  - `.primary` is only on buttons that move the week forward;
  - `.steps li.current` and `li.done` read at a glance.

- [ ] **Step 1: Write check 148, "controls: one primary, raised secondaries, a visible focus ring, a readable step strip".**
  - Setup: Three Saturdays, Easy, Office of week 23 (the takeover), after `#intro-close`.
  - Assertions:
    - the visible `button.primary` elements in `main` and `#action-bar` are exactly `['confirm-owner']`;
    - `#sat-plan-star-use` has class `secondary`;
    - `getComputedStyle(#sat-plan-star-use).boxShadow !== 'none'`;
    - after `page.keyboard.press('Tab')` until `#price` is focused, the computed `outlineWidth` is `'2px'` and `outlineColor` equals the computed `--accent` (as rgb);
    - `.steps li.current` has a computed `backgroundColor` other than `rgba(0, 0, 0, 0)`;
    - `select#price` has a computed `boxShadow` containing `inset`.
  - Repeat the primary and focus assertions with `colorScheme: 'dark'`.
  - Then, in a context with `reducedMotion: 'reduce'`: press the mouse down on `#sat-plan-star-use`, and the computed `transform` is `'none'`.

- [ ] **Step 2: Run 148 alone** (the subset runner used for review-058: the head of smoke.cjs up to `// 1. Territory 1`, plus check 148 and the tail). Expected: FAIL on the primary list (`sat-plan-star-use` is primary on Easy) and on the focus colour (today `--focus` is amber).

- [ ] **Step 3: Implement the styles.**
  - Fields: an inset `box-shadow`.
  - Buttons: a 1px lighter top and darker bottom edge, from the existing `--raised`, `--line-2` and `--ink-line` tokens.
  - Pressed: sinks (`translateY(1px)` plus an inset shadow), and does neither under `@media (prefers-reduced-motion: reduce)`, which also drops the .08s transitions.
  - Focus: `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px }` for buttons, selects, inputs and summaries, both themes.
  - `.steps`:
    - 13.5px;
    - the current step a pill (`--accent-soft` background, `--ink`, 600);
    - done steps `--ok` with their existing "✓" text;
    - pending `--muted`;
    - separators `--muted`, not `--line-2`;
    - no svg (check 120).
  - Exact values are the builder's, checked for contrast in both themes: at least 3:1 for edges and the ring against the surface, 4.5:1 for the step text.

- [ ] **Step 4: Decision 9 in main.ts.**
  - `sat-plan-*-use` and `bids-plan-*-use`: `class: 'secondary'`, replacing `easy && id === (mine ?? rec) ? 'primary' : ''`. `aria-pressed` is unchanged.
  - `broadcast-plan-use`: `class: samePick(...) ? 'ghost' : 'secondary'`, replacing `''`, which `h()` writes as an empty class that misses `button:not([class])`.
  - Grep for any other `'primary'` that can render on the Office, Cards or desk without moving the week forward, and make it `secondary`. List each one changed in the commit message.

- [ ] **Step 5: Run 148, then 120, 142, 143, 144 and 146** (they find the plan buttons by `.bid-plan.suggested button[id$="-use"]` and `aria-pressed`, not by class). Expected: PASS.

- [ ] **Step 6: Commit** `Controls: three degrees of depth; plans' buttons secondary (decision 9); readable step strip`.

---

### Task 2: The road price row: control → consequence, the rent warning

**Files:**
- Create:
  - `packages/web/src/price-row.ts`
  - `packages/web/test/price-row.test.ts`
- Modify:
  - `packages/web/src/main.ts`: `ownerPanel` road row ~7903–7913, `attendanceLine` ~844–859, `hallsLine` ~834–843;
  - `packages/web/src/page.html`: the row, the steps, the 390px wrap;
  - `packages/engine/test/price-forecast.test.ts`: one assertion.
- Test: `smoke.cjs`
  - update checks 14, 22, 23, 28, 42, 107b (`#price-road` only), 134 and 144;
  - new check **149**.

**Interfaces:**
- Consumes:
  - `priceForecast(view, price, C, scheduled?) → { crowd{low,mid,high}, gate{low,mid,high}, towns: {townId, capacity, low, mid, high}[] }`;
  - `EASY_NARROW` (main 204);
  - `hallFee`, `coverNeed(flat, share, price)` (`saturday.ts`).
- Produces (`price-row.ts`):
  ```ts
  export type Level = 'easy' | 'standard' | 'hard';
  export function stepPrice(list: readonly number[], current: number, dir: -1 | 1): number;
  export function priceChange(current: number, draft: number): string | null;
  export function roadConsequence(level: Level,
    f: { mid: number; low: number; high: number; gateLow: number; gateHigh: number } | null,
    last: { paid: number; price: number } | null): string;
  export function rentWarning(level: Level, town: string, capacity: number,
    f: { low: number; mid: number }, need: number): string | null;
  export interface HallRow { town: string; seats: number; need: number | null; rent: number }  // need null = not even full
  ```
  Prices are in cents; `gateLow` and `gateHigh` are cents (Easy's narrowed range).

- [ ] **Step 1: Write the failing unit tests** in `price-row.test.ts`:
  - **`stepPrice`**:
    - `stepPrice([150,175,200], 175, 1) === 200`;
    - `stepPrice([150,175,200], 200, 1) === 200`;
    - `stepPrice([150,175,200], 150, -1) === 150`;
    - a current not in the list moves to the nearest in that direction: `stepPrice([150,200], 175, -1) === 150`.
  - **`priceChange`**: `priceChange(175, 175) === null`; `priceChange(175, 200) === '$1.75 → $2.00'`.
  - **`roadConsequence`**:
    - Easy: `roadConsequence('easy', {mid:7217.4, low:6000, high:8000, gateLow:1148200, gateHigh:1318700}, {paid:7104, price:175}) === '~7,217 paid · $11,482–$13,187 at the gate'`;
    - Normal: `roadConsequence('standard', {mid:7217, low:6900, high:7600, …}, …) === '6,900–7,600 paid'`;
    - Hard: `roadConsequence('hard', null, {paid:7104, price:175}) === 'last week 7,104 at $1.75'`;
    - no history, any level: `roadConsequence(level, null, null) === "Opening price. We'll have attendance to go on next week."`.
  - **`rentWarning`**:
    - `rentWarning('easy','Lone Pine',600,{low:50,mid:70},93) === 'Lone Pine: ~70 paid, 23 short of the rent'`;
    - `rentWarning('easy','Lone Pine',600,{low:80,mid:105},93) === "Lone Pine: ~105 paid; a thin night falls short of the rent's 93"`;
    - `rentWarning('standard','Lone Pine',600,{low:80,mid:105},93) === 'Lone Pine may not cover the rent'`;
    - `rentWarning(any,'Lone Pine',600,{low:93,mid:120},93) === null` (low covers it);
    - `rentWarning('hard', …) === null`;
    - `rentWarning('easy','Lone Pine',600,{low:50,mid:70},700) === "Lone Pine can't cover the rent at this price, even full"`, and the same text on `'standard'`.

- [ ] **Step 2: Run** `pnpm --filter @payoff/web exec vitest run test/price-row.test.ts`. Expected: FAIL (module missing).

- [ ] **Step 3: Implement `price-row.ts`.** Use a local `money(cents)` ("$1.75") and `dollars(cents)` ("$11,482"), following `bids.ts`. Round crowd figures with `Math.round` and format them `toLocaleString('en-US')`.

- [ ] **Step 4: Run the unit test.** Expected: PASS.

- [ ] **Step 5: Add an engine test assertion.** The rent warning reads the loop forecast's own `towns[]`, so the towns add up to the loop line. In `engine/test/price-forecast.test.ts`, assert that for a three-town loop `Math.abs(sum(towns.mid) - crowd.mid) <= towns.length`. Run it. Expected: PASS. If it fails, stop and report: the spec's "towns add up" premise is then false.

- [ ] **Step 6: Rebuild the road row in `ownerPanel`** as `div.form-row#price-row`:
  - The label is "Road price · Mon–Fri" under the admission rules. Otherwise it stays "Ticket price". `label[for=price]`'s text stays exactly 'Road price' / 'Ticket price'; " · Mon–Fri" goes in a `span.note` outside the label, so check 135 holds.
  - The control, in a `span.price-control`:
    - `button.secondary#price-down` (aria-label "Lower the road price");
    - the existing `select#price`, inset;
    - `button.secondary#price-up` (aria-label "Raise the road price").
    - The steps call `set({ price: stepPrice(prices, o.price, ±1) })` and are `disabled` at the ends.
    - The steps are at least 44px tall at `max-width: 640px`.
  - On the same line, `span.num#price-attendance`: `roadConsequence(level(), …)`. `f` comes from the `priceForecast` call `attendanceLine` already makes, with Easy's narrowed crowd mid and gate.
  - `span.note#price-change`: `priceChange(current, o.price)`, only when non-null.
  - `details.note#price-assumptions`, summary "Last week and the forecast's assumptions". Body: today's `lastText` ("last week, N over K loop nights at $P; Saturday S"), and on Easy the central planning range sentence with "Saturday aside".
  - The rent warnings: one `p.warn.note.rent-warning` per loop town with a non-null `rentWarning`. Each uses that town's entry in `f.towns`, and `need` from `hallFee` plus `coverNeed` (as `hallsLine` computes it).
  - `details.note#price-halls`, summary "Paid seats needed to cover rent": a `table` with columns Town, Seats, Paid needed, Rent. Rows are the `HallRow`s `hallsLine` computes today; it is absent when `world.halls` is absent.
  - `#price-goal`, `#price-ladder` and `#price-road` keep their ids and text, in the same detail as last week's nights.
  - At 390px the consequence wraps under the control, never into a squeezed column.

- [ ] **Step 7: Update the checks to the new wording.**
  - 14: `#price-change` equals `` `${pick.from} → ${pick.t}` `` when changed; absent when not.
  - 22: Normal `#price-attendance` matches `/^[\d,]+–[\d,]+ paid$/`; `#price-assumptions` matches `/last week, [\d,]+ over \d loop nights? at \$\d\.\d\d/`; the `#price` option rule is unchanged.
  - 23: `#price-assumptions` matches `/Saturday aside/`.
  - 28:
    - Hard: `#price-attendance` matches `/^last week [\d,]+ at \$\d\.\d\d$/` and not `/–/`;
    - Easy: it matches `/^~[\d,]+ paid · \$[\d,]+–\$[\d,]+ at the gate$/`, and `#price-assumptions` matches `/central planning range of [\d,]+–[\d,]+ on the loop \(centre [\d,]+\)/`.
  - 42: read `#price-assumptions` for `/over \d loop nights? at \$/`.
  - 134: read `#price-halls tr` (one per loop town, Harbor City's "Paid needed" equal to the break-even it computes now); not clipped; absent on the 0.52 save.
  - 144: `#price-row` and `#sat-now` are not clipped at 390.
  - 107b: unchanged ids.

- [ ] **Step 8: Write check 149, "the road price row at each level".**
  - Road territory 3, week 2, on each level.
  - Easy: forces a thin town by selecting the top price. Expect `.rent-warning` to match `/^Lone Pine: ~[\d,]+ paid(, [\d,]+ short of the rent|; a thin night falls short of the rent's [\d,]+)$/`, with Lone Pine standing for whichever town the page names.
  - Normal: the same week and price give `/^[A-Z][\w ]+ may not cover the rent$/` for the same town.
  - Hard: `.rent-warning` count 0.
  - Keyboard: focus `#price-up` by Tab, press Enter, and `#price` moves one step. Shift+Tab to `#price`, ArrowDown moves it. At the top price `#price-up` is disabled.
  - The towns add up: evaluate in the page and compare `Math.round(sum of the towns' mids)` against the loop's `~mid` within the number of towns.
  - The page exposes no forecast globals today. The towns' mids are read from a `data-mid` attribute on each `#price-halls` row. Add that attribute in Step 6.

- [ ] **Step 9: Run** `pnpm --filter @payoff/web test`, then checks 14, 22, 23, 28, 42, 107b, 134, 135, 144 and 149 in the subset runner. Expected: PASS.

- [ ] **Step 10: Commit** `Road price row: control → consequence, rent warning (Easy, Normal), halls table`.

---

### Task 3: The Saturday row, the status line, Talent

**Files:**
- Modify: `packages/web/src/main.ts`:
  - `ownerPanel` Saturday row ~7914–7926, status lines ~7899–7900, `#talent-row` ~7927;
  - `saturdayLines` ~784–808;
  - `payrollReceipt` ~7778.
- Modify: `page.html`.
- Test: `smoke.cjs`, updating checks 1, 27, 74, 80, 114, 135, 138, 139 and 147.

**Interfaces:**
- Consumes: the effective Saturday price `satPrice()` inside `ownerPanel` (= `satDraftPrice()` outside it), `saturdayLines(pr, v)`, `gateGoalLine`.
- Produces: `#sat-row` with these ids:
  - `#sat-price`;
  - `#sat-eff` ("= $1.75");
  - `#sat-expected` (the consequence);
  - `details#sat-range`;
  - `#sat-line` (date · town, seats · cover);
  - `#sat-cover`;
  - `#sat-note` and `#sat-office` (unchanged texts);
  - `#price-goal` and `#price-ladder`.

- [ ] **Step 1: Update the checks first.**
  - 135:
    - `#sat-eff` equals `` `= ${want}` ``;
    - `#sat-line` matches `/^Sat\. [A-Z][a-z]+ \d+ · ([^,]+), ([\d,]+) seats · covers the hall at ([\d,]+) paid \(\$[\d,]+\)$/`, and its paid figure equals the `need` the check computes now;
    - `#sat-expected` matches Easy `/^~[\d,]+ paid · ~\$[\d,]+ at the gate$/`, Normal `/^[\d,]+–[\d,]+ paid$/`, or the unchanged "No estimate: …" sentence;
    - `#sat-cover` is removed from the check (its fact moved into `#sat-line`).
  - 138: `#sat-line` matches `/^Sat\. .+ · Harbor City/`.
  - 139: `#sat-line` matches `/^Sat\. /`.
  - 74 and 80: read `#payroll-receipt` (the id stays on the payroll part of the joined line).
  - 1:
    - `#talent-summary` is exactly `` `No roster changes · ${n} on the roster, ${m} free agents` `` with no change;
    - it starts with `Signing ${name}` after a signing.
  - 27: it includes `Turning ${name}`.
  - 114: it includes or excludes `Releasing ${name}`.
  - 147: unchanged.

- [ ] **Step 2: Run those checks.** Expected: FAIL on the new strings.

- [ ] **Step 3: Implement the Saturday row** per TEXT-PLAN §3 "Saturday price":
  - The labelled `select#sat-price` keeps today's options and values (checks 139, 142 and 147).
  - `span.num#sat-eff`: `= ${price(satPrice())}`.
  - On the same line, `#sat-expected`: Easy `~{mid} paid · ~{dollars(mid*pr)} at the gate`; Normal `{low}–{high} paid` (or the sold-out "at least … up to a full house" form); Hard nothing; the tentpole and no-history "No estimate: …" sentences unchanged.
  - Easy only: `details.note#sat-range`, summary "Range", beside it, folded.
  - The second line, `#sat-line`: `Sat. {saturdayWords(week)} · {town}, {seats} seats · covers the hall at {need} paid ({rent})`, then today's last-Saturday-there clause when present.
  - Under it, unchanged: `#sat-note`, `#sat-office`, `#price-goal` and `#price-ladder`. These are Channel 6's ceiling and the target ladder, D184/I292, in their short form.
  - `saturdayLines` returns `{ expected, range, line }` built from these parts; `cover` folds into `line`.

- [ ] **Step 4: Implement the status line.** "Lately about $X a week at the gate", the payroll sentence and "Last week: …" become one `p.note.office-status` joined with " · ". `#payroll-receipt` wraps its part, and `#payroll-leaving` keeps its own line when present. At 390px, if the joined line runs past two lines in the phone screenshot, keep them on separate lines (the builder's call, per the spec).

- [ ] **Step 5: Implement Talent.**
  - `#open-talent` becomes `button.secondary` with the roster icon and the label "Talent", at least 44px on phone.
  - `#talent-summary` reads "No roster changes" or the changes joined with " · " ("Signing Pete Rourke · Releasing Al Burke · Turning Dan Kosky"), then " · N on the roster, M free agents".

- [ ] **Step 6: Run** the checks from Step 1, plus 107b, 134, 142 and 144. Expected: PASS.

- [ ] **Step 7: Commit** `Saturday row: effective price, consequence on the line, date/town/cover line; one status line; Talent button`.

---

### Task 4: The Three Saturdays opening, its goals, and the champion on the Cards

**Files:**
- Modify:
  - `packages/web/src/saturdays.ts`;
  - `packages/web/src/main.ts`: `introPanel` ~4445, `satIntro` ~6686–6704, `satGoals` ~6706–6720, `attractionLine` ~5694 (and its live update ~8094 uses the same function);
  - `page.html`: `.telegram` ink.
- Test: `packages/web/test/saturdays.test.ts`; smoke check 128.

**Interfaces:**
- Produces (`saturdays.ts`):
  ```ts
  export interface SatEndingFacts { money: number; hall: string; without3: number; endDate: string; starGain: number; starHouse: number; town: string; townHouse: number }  // cents for money/without3
  export function satEndings(f: SatEndingFacts): Array<{ id: 'money' | 'star' | 'town'; title: string; text: string }>;
  export function satBookerLine(o: { easy: boolean; prospect: string | null; hedgeTown: string | null }): string | null;
  ```
- Consumes:
  - `barsOf(THREE_SATURDAYS, world)` (`money`, `starGain`, `starHouse`, `townHouse`, `endWeek`, `dates`, `townIndex`);
  - `scenario.without`;
  - `saturdayWords`, `satMen()`, `satAdvice()`, `satChosen()`, `satPlanName('town')`.

- [ ] **Step 1: Write the failing unit tests.**
  - With `{money:450000, hall:'Harbor City', without3:994300, endDate:'July 12', starGain:10, starHouse:3000, town:'Millbrook', townHouse:2350}`, `satEndings` returns exactly:
    - `{id:'money', title:'The money', text:'$4,500 over three full Harbor City houses without him ($9,943)'}`;
    - `{id:'star', title:'A local star', text:'a man who faced him headlines July 12, Star Power +10, before 3,000'}`;
    - `{id:'town', title:'Millbrook', text:'one of his dates there, then July 12 there, 2,350 or more'}`.
  - `satBookerLine`:
    - `satBookerLine({easy:true, prospect:'Johnny Landry', hedgeTown:'Millbrook'}) === "Put Johnny Landry across from him, and send his second date to Millbrook: if his manager won't put Johnny Landry over, we can still make a Saturday there."`;
    - `satBookerLine({easy:false, prospect:'Johnny Landry', hedgeTown:'Millbrook'}) === 'Put Johnny Landry across from him. Whoever stands with him on the poster comes out a bigger man.'` (Normal and Hard never get the hedge);
    - `satBookerLine({easy:true, prospect:'Johnny Landry', hedgeTown:null})` gives the same judgment line;
    - `satBookerLine({easy:true, prospect:null, hedgeTown:'Millbrook'}) === null`.

- [ ] **Step 2: Run** `pnpm --filter @payoff/web exec vitest run test/saturdays.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement both functions.** Run the tests. Expected: PASS.

- [ ] **Step 4: Rebuild `satIntro`** to TEXT-PLAN §1's sketch:
  - `introPanel` skips `p.history` when `satRun()`. Its tagline stays. Other scenarios are unchanged.
  - `#intro-telegram` leads, with dark ink at full contrast in both themes (AA).
  - One line: `A national name, Star Power {n}: more than anyone you have.`
  - `dl#intro-facts`:
    - "His dates": `Sat. {d1} · {d2} · {d3}`;
    - "After he leaves": `Sat. {end}`;
    - "His terms": `#intro-terms` with `{termsText(deal)}.` and "His manager's counter is open until Sat. {d1}."
  - "Any one of these wins", then `ul.plain#intro-endings` from `satEndings`. Each `li` is `b(title + ': ')` followed by the text.
  - `#intro-booker`: `satBookerLine({ easy: level()==='easy', prospect: name or null, hedgeTown })`. `hedgeTown` is `satPlanName('town')` only when `satAdvice()?.adv.recommended === 'star'`, `satChosen()` is null or `'star'`, and `satAdvice()!.adv.plans.star.ask?.towns?.length`. Otherwise it is null. No blockquote when the line is null.
  - `button.secondary#intro-see-terms` "See his terms" does what `toOffice()` in `satPriorities` does: scroll to `#visitor` and focus `#visitor-counter`.
  - Removed:
    - `#intro-accountant` (its figure is now the money ending);
    - `#intro-champ`;
    - "He doesn't lose unless … belt" from the terms.

- [ ] **Step 5: Make `satGoals` use `satEndings`.** Each `.goal` keeps its id (`sat-goal-money`, `sat-goal-star`, `sat-goal-town`) and reads `{title}: {text}`, plus today's progress suffix in parentheses. "One is enough." stays.

- [ ] **Step 6: Extend `attractionLine`'s deal branch.** After the loss-rule sentence, append `He doesn't work for the belt.`. When `satMen().champion` is set, also append ` {champion}: “He can have the Saturdays. He doesn't get near the belt.”`. It shows wherever the line shows, so only when the visitor is on the card.

- [ ] **Step 7: Update check 128.**
  - `#intro-telegram` keeps its regex.
  - `#intro-terms` matches `/\$1,000 a date, plus 15% of each gate over \$7,000\. His manager's counter is open until Sat\. June 21\./`.
  - `#intro-endings li` count is 3, the first matching `/^The money: \$[\d,]+ over three full Harbor City houses without him \(\$[\d,]+\)$/` and the third `/^Millbrook: /`.
  - `#intro-endings li` texts equal the `#sat-goals .goal` texts up to each goal's parenthesised progress (one function).
  - `#intro` does not include the history (`/since 19\d\d/` absent) and has no `#intro-accountant` or `#intro-champ`.
  - Easy: `#intro-booker` matches `/send his second date to Millbrook/`. Normal: it matches `/^“Put .+ across from him\. Whoever stands/`.
  - Clicking `#intro-see-terms` focuses `#visitor-counter`.
  - On the Cards, `.attraction-line` matches `/He doesn't work for the belt\./`, and the champion's quote when a champion exists.
  - The rest of 128 is unchanged.

- [ ] **Step 8: Run** the unit tests, then checks 1, 128 and 132 (the Bids opening shares `#intro-endings` and `#intro-booker` ids but not these functions). Expected: PASS.

- [ ] **Step 9: Commit** `Three Saturdays opening: telegram first, civil dates, one endings function, booker tied to the shown plan`.

---

### Task 5: The Three Saturdays Office: the booking slip and his block

**Files:**
- Modify:
  - `packages/web/src/saturdays.ts`;
  - `packages/web/src/main.ts`: `desk()` ~5603–5629 (insert the slip after `plansStrip()`), `satPriorities` ~6722, `visitorSection` ~7739–7770;
  - `page.html`: the slip surface.
- Test: `saturdays.test.ts`; smoke check 128.

**Interfaces:**
- Produces (`saturdays.ts`):
  ```ts
  export function satSlip(o: { now: number; dates: readonly [number, number, number]; counterOpen: boolean; townsMovable: boolean; lossOpen: boolean; words: (wk: number) => string }): { action: 'Review terms' | 'Review his dates'; when: string } | null;
  ```
- Consumes: `counterOpen`, `lossOpen`, `movableSaturdays`, `satVisitor()`, `portraitOpts(id)`, `saturdayWords`, `satDraftPrice()`, `feeFor`.

- [ ] **Step 1: Write the failing unit tests.** `words = wk => ({25:'June 21',26:'June 28',27:'July 5'})[wk]`, `dates = [25,26,27]`.
  - `now 23, counterOpen` → `{action:'Review terms', when:'Counter closes Sat. June 21'}`.
  - `now 24, !counterOpen, townsMovable` → `{action:'Review his dates', when:'Towns set by Sat. June 21'}`.
  - `now 24, !counterOpen, !townsMovable` → `null`.
  - `now 26` → `{action:'Review his dates', when:'He works Sat. June 28'}`.
  - `now 27, lossOpen` → `{action:'Review his dates', when:'His manager hears a loss ask this week'}`.
  - `now 28` → `null`.

- [ ] **Step 2: Run them.** Expected: FAIL. **Step 3: Implement.** Run them. Expected: PASS.

- [ ] **Step 4: Render the slip** in `desk()` on the Office step only (not the Cards), when `satRun()` and `satVisitor()` exist and `satSlip(…)` is non-null. It is `div.slip#sat-slip`, its own surface, containing:
  - the ticket icon;
  - `portraitOpts(visitor)` at small size;
  - `b` `{name} · Sat. {words(dates[0])}`;
  - `button.secondary#sat-slip-go` with `action`, at least 44px on phone, which scrolls to `#visitor` and focuses `#visitor-counter` or the first `#visitor` select;
  - `span.note` with `when`.
  - While the slip shows, `satPriorities` drops its two `visitor`-kind items (one home). The `sat-plan` and `visitor-after` items stay.
  - On the Office only, the desk head's `weekLabel` line is omitted for Three Saturdays, because the masthead gives it. The Cards keep their line.

- [ ] **Step 5: Change his block** (`visitorSection`).
  - `#visitor-terms`: `{His terms | His manager's counter, taken}: {termsText(deal)}, paid from each Saturday he works. {n} dates left. A full {hall} house at {price(satDraftPrice())} pays him {dollars(feeFor(deal, hall.capacity * satDraftPrice()))}.` This uses the effective Saturday price, which today wrongly uses the road price.
  - The counter row, in a `label.check-row` holding `#visitor-counter`: `Take the counter: {termsText(counter)} (a full house pays him {fee}) · open until Sat. {words(dates[0])}`.
  - `#visitor-towns-help` moves into `details.note#visitor-towns-help` inside the Town `th` of `#visitor-dates`, summary "?" with `aria-label="About the towns"`, folded.

- [ ] **Step 6: Update check 128.**
  - Replace `#office-priority, .office-priority` /first date is week 25/ with: on the Office, `#sat-slip` matches `/· Sat\. June 21/`, `#sat-slip-go` is "Review terms", and the `.note` is "Counter closes Sat. June 21".
  - `#office-priority`'s `data-kind` is not `visitor`.
  - Clicking `#sat-slip-go` focuses `#visitor-counter`.
  - On the Cards, `.office-priority` still matches /first date is week 25/ (the Cards keep today's line).
  - After `#visitor-counter` is checked and the week is run, week 24's slip reads "Review his dates" / "Towns set by Sat. June 21".
  - Week 27's slip `.note` is "His manager hears a loss ask this week".
  - `#visitor-terms` matches `/A full Harbor City house at \$\d\.\d\d pays him \$[\d,]+\./`, and that price equals `#sat-eff`'s.

- [ ] **Step 7: Run** the unit tests and checks 128, 129, 143, 145 and 146. Expected: PASS.

- [ ] **Step 8: Commit** `Three Saturdays Office: the booking slip; his block is the one home for his terms`.

---

### Task 6: The broadcast desk

**Files:**
- Create:
  - `packages/web/src/broadcast-copy.ts`
  - `packages/web/test/broadcast-copy.test.ts`
- Modify: `packages/web/src/main.ts`, `broadcastPanel` ~10508–10659 and `tvPhase` ~10441.
- Test: smoke checks 101 and 142.

**Interfaces:**
- Produces:
  ```ts
  export type Finish = 'clean' | 'dirty' | 'dq' | 'draw';
  export function choiceTitle(finish: Finish | null): 'Settles a pairing' | 'Keeps the rematch open' | 'Interview only';
  export function reachText(range: { low: number; high: number }, target: number | null): string;
  ```
- Consumes:
  - `COUNTER_BAR`;
  - engine `recordWeek` (import as `bidsRecordWeek`, because main already imports a `recordWeek` from `./year`);
  - `bidsFiguresOf(world, C, startCash, barsOf(TV_BIDS, world))`;
  - `game.reports`.

- [ ] **Step 1: Write the failing unit tests.**
  - `choiceTitle`:
    - `choiceTitle('clean')` and `choiceTitle('dirty')` give 'Settles a pairing';
    - `'dq'` and `'draw'` give 'Keeps the rematch open';
    - `null` gives 'Interview only'.
  - `reachText`:
    - `reachText({low:18.4,high:20.1}, null) === '18.4–20.1'`;
    - `reachText({low:18.4,high:20.1}, 22.5) === '18.4–20.1, short of 22.5'`;
    - `reachText({low:21.1,high:23.4}, 22.5) === '21.1–23.4, can reach 22.5'`;
    - `reachText({low:22.6,high:24}, 22.5) === '22.6–24.0, clears 22.5'`;
    - `reachText({low:19,high:19}, null) === '19.0'`.
  - *(My call: the spec's sketch shows only "short of". The two other suffixes make "says whether its range reaches it" explicit.)*

- [ ] **Step 2: Run them.** Expected: FAIL. **Step 3: Implement.** Run them. Expected: PASS.

- [ ] **Step 4: Rework the desk** to TEXT-PLAN §4.
  - **One status line**, `p#broadcast-status`: `{phase.label} · episode {n} · judged weeks {A}–{B} at {bar} · last week {x}` (each part only when it exists).
    - In audition weeks, the judging weeks are said once, so `#station-line`'s duplicate goes.
    - In judged weeks, `#broadcast-need` keeps `renewalLine` as its own line (check 107b).
    - `#broadcast-phase` keeps its label text, which check 101 reads.
  - **The lead** (`p.lead`) stays.
  - **The counter week:** when `bidsRun()` and `bidsRecordWeek(fig)` (on every level), `p#broadcast-target`: "This week's audience answers your counter: {COUNTER_BAR} or better." On Easy and Normal, each choice's outlook uses `reachText(range, COUNTER_BAR)`. Hard keeps its words, with no suffix.
  - **The three general paragraphs** move into `details#broadcast-stakes`, summary "How TV affects the gate", with today's level gating inside. It is `open` when `!game.reports.some(r => r.tv?.episode)`, otherwise folded.
    - First confirm `compactReports` (`year.ts` ~240) keeps `tv`. If it doesn't, keep `tv.episode` in the compaction, since the page already writes it.
  - **Titles:** each option's `b` is `choiceTitle(finish of its bout or null)`. "Air the … instead", "Give the station a result" and "Tease …" go.
  - **Badges:** "Booker's pick" as today, plus `span.badge.plan#bc-plan-badge` "Plan's pick" on Easy on the option where `samePick(option, plan.pick)`. No badge when no option matches.
  - `#broadcast-plan-use` stays, with Task 1's class.

- [ ] **Step 5: Update check 101.**
  - `[2]` title is still exactly 'Interview only'.
  - The 3 distinct titles become: the set of titles ⊆ {'Settles a pairing','Keeps the rematch open','Interview only'}, with ids still distinct.
  - `#broadcast-phase` still starts `Early pilot · Pilot auditions`.
  - The renewal-weeks sentence appears once in `#broadcast` innerText (`match(/decided by weeks 21–26|judged weeks 21–26/g).length === 1`).
  - `details#broadcast-stakes` is open in week 14's first airing and closed the week after.

- [ ] **Step 6: Extend check 142** (Easy Bids, territory 21).
  - In week 40, `#broadcast-target` is "This week's audience answers your counter: 22.5 or better.", and every `.bc-o-outlook` matches `/, (short of|can reach|clears) 22\.5$/`.
  - In an airing week where `#broadcast-plan-use` shows, a `#bc-plan-badge` is either present on the option the plan picks or absent with the button still there.

- [ ] **Step 7: Run** checks 101, 107, 107b, 118, 132, 133 and 142. Expected: PASS.

- [ ] **Step 8: Commit** `Broadcast desk: one status line, counter-week target, choices by what they do, TV explainer folded after the first airing`.

---

### Task 7: An ordinary week's results

**Files:**
- Create:
  - `packages/web/src/results-copy.ts`
  - `packages/web/test/results-copy.test.ts`
- Modify:
  - `packages/web/src/report.ts`: the `decisions` element gains `kind?: 'call' | 'booker' | 'money' | 'territory'`;
  - `packages/web/src/main.ts`: `decisionLines` ~1791, `callLines` ~11038, `frontPage` ~11091, `weekReview` thin-town take ~10860, `resultsScreen` foot ~11154, the Office confirm handler (writes `Save.calls`);
  - `packages/web/src/save.ts`: `Save.calls?`.
- Test: smoke checks 76, 94, 95, 112, 114 and 121.

**Interfaces:**
- Produces (`results-copy.ts`):
  ```ts
  type Line = { text: string; go?: 'books' | 'inbox'; bout?: string; kind?: 'call' | 'booker' | 'money' | 'territory' };
  export function splitDecisions(ds: readonly Line[] | undefined): { calls: Line[]; booker: Line[]; money: Line[]; territory: Line[] };  // no kind ⇒ call
  export function priceCallText(o: { which: 'Road' | 'Saturday'; from: number; to: number; drew: string }): string;
  export function rosterCallText(o: { hired: string[]; released: string[] }): string | null;
  export function feudEndLine(ends: ReadonlyArray<{ a: string; b: string; how: 'blowoff' | 'apart' }>): string | null;
  export function thinTake(o: { towns: ReadonlyArray<{ name: string; paid: number; cap: number }>; verdict: 'under' | 'about' | 'some' | null; again: boolean }): { line: string; detail: string | null };
  ```
- Save: `calls?: { week: number; road?: true; sat?: true }`. It is written on `#confirm-owner`:
  - `road` when the draft's price differs from the proposal's `ticketPrice`;
  - `sat` when the draft set a manual Saturday price (`!o.satOffice && o.sat !== undefined`) that differs from the proposal's.
  - It is not saved into the log or the rebuild.

- [ ] **Step 1: Write the failing unit tests.**
  - `splitDecisions([{text:'a'},{text:'b',kind:'booker'},{text:'c',kind:'money',go:'books'}])` puts `calls` = [a], `booker` = [b] and `money` = [c]. A legacy array with no kinds is all `calls`.
  - `priceCallText({which:'Road', from:175, to:200, drew:'7,412 paid on the loop'}) === 'Road price $1.75 → $2.00: 7,412 paid on the loop.'`
  - `rosterCallText({hired:['Pete Rourke'], released:[]}) === 'Signed Pete Rourke.'`, `rosterCallText({hired:[], released:['Al Burke','Dan Kosky']}) === 'Released Al Burke and Dan Kosky.'`, and `rosterCallText({hired:[],released:[]}) === null`.
  - `feudEndLine`:
    - `feudEndLine([{a:'Conley',b:'Novak',how:'apart'},{a:'Wilder',b:'Wade',how:'apart'}]) === 'Conley–Novak and Wilder–Wade are over: they stopped working together.'`;
    - one apart gives `'Conley–Novak is over: they stopped working together.'`;
    - a blowoff gives `'Conley–Novak was blown off.'`;
    - both kinds give the blowoff sentence first, then the apart sentence, separated by a space;
    - `[]` gives `null`.
  - `thinTake`:
    - `thinTake({towns:[{name:'Lone Pine',paid:153,cap:600}], verdict:'under', again:false})` gives `line` = `"Lone Pine: 153 of 600, under the forecast. One visit isn't a trend."` and `detail` = `'Under the forecast means a worse night than the price and the card called for.'`;
    - with `again:true`, `line` = `'Lone Pine: 153 of 600, under the forecast. It came in under it on the last visit too.'`;
    - with `verdict:null`, `line` = `'Lone Pine: 153 of 600.'` and `detail` = `null`;
    - two towns give `'Lone Pine 153 of 600 · Ashby 180 of 700: under the forecast. …'`.
    - `about` and `some` keep today's explanations ("The office forecast about that crowd…", "Some of that the office foresaw…") as the `detail`. Their lines say "about what the office forecast" and "partly foreseen by the office".

- [ ] **Step 2: Run them.** Expected: FAIL. **Step 3: Implement.** Run them. Expected: PASS.

- [ ] **Step 4: `decisionLines` writes kinds.**
  - Refusal and the owner's main events: `call`.
  - "You approved the booker's …": `booker`.
  - Cash: `money`.
  - Broken finish: `territory`.
  - New `call` lines:
    - **Price:** from `priceCallText`, when `g.calls?.week === week` and the flag is set and the price differs from last week's (`g.world.promotion.ticketPrice` or `saturdayPrice`, read before the world is replaced). `drew` is the same loop and Saturday figures `attendanceLine`'s `lastText` reads, taken from `result.world`'s newest history.
    - **Roster:** `rosterCallText` from `used.owner.hire` and `release`, as names.
    - **Broadcast:** when `rep.tv?.episode?.pickedBy === 'owner'`, `Channel 6: you aired {bout or an interview only} over the booker's pick.`
    - **Scenario answers**, one short line each, naming the answer only (the outcome stays in `visitorLines` and `bidsLines`):
      - "You took his manager's counter.";
      - "You moved his week N date to {Town}.";
      - "You put the loss ask to his manager.";
      - and the Bids' "You sent the counter." / "You took {station}'s offer." / "You put the hour on the market."
  - A week left to the booker produces no `call`.

- [ ] **Step 5: Render the kinds.**
  - `callLines(r, true)` renders `splitDecisions(r.decisions).calls` only, and returns null (no `#fp-calls`) when there are none.
  - The `money` line goes into `.fp-money` after `#results-money`, with its "Open the Books" button.
  - The `territory` line goes into "Around the territory" after `#fp-nights`, with "Open the Inbox".
  - `booker` lines render nowhere on the front page. `boutFile`'s `#bout-call` still reads them, unchanged.
  - The desk's `weekReview` callLines (the first-week guide) shows `calls` + `booker`, as today.
  - Feud endings use `feudEndLine`.
  - `#lead-take` is `b('Try this week: ')` + `thinTake(…).line` + the existing `#take-visits-lead` link, plus `details.note#lead-take-why`, summary "What that means", holding `detail` when non-null. Only the thin-town takeaway changes. The other takeaways keep their text.
  - The foot `p.ab-next` reads "Open a night for its card." The Continue button keeps its label.

- [ ] **Step 6: Update the checks.**
  - 94:
    - the lock leg `#fp-calls li` [0] still matches `/^Your loop main event: /`;
    - the suggest/booker leg has no `#fp-calls`;
    - `#fp-nights` includes the main event's result once;
    - the bout file's `#bout-call` still matches `/^You approved the booker's loop main event: /`.
  - 112 and 114: `waitForSelector('#front-page')`.
  - 121: unchanged (it books a main itself).
  - 76: unchanged where the owner booked. Where it reads a cash line, read it from `.fp-money`.
  - 95: `#lead-take` matches `/^Try this week: (.+?: )?[\d,]+ of [\d,]+( · .+)?(, (under the forecast|about what the office forecast|partly foreseen by the office))?\./`; `#take-visits-lead` still opens the Books.
  - 58: the Continue label regex is unchanged; add that `#results-screen .ab-next` reads "Open a night for its card."

- [ ] **Step 7: Run** the unit tests and checks 42, 44, 58, 61, 76, 94, 95, 112, 114 and 121. Expected: PASS.

- [ ] **Step 8: Commit** `Results: Your calls only for what the owner set; pointers to their own lines; one feud line; hint with its detail`.

---

### Task 8: The three screens' questions in one walk (check 150)

**Files:**
- Test: `smoke.cjs`, new check **150**.

**Interfaces:**
- Consumes: the ids from Tasks 2–7.

- [ ] **Step 1: Write check 150**, asking each screen the Goals questions.
  - **Three Saturdays, Normal, week 23:**
    - `#intro-terms` includes "open until Sat. June 21", and `#intro-see-terms` sits in the same panel;
    - `#intro-endings li` count is 3;
    - the history is not in `#intro`, and opening `#mast-crest` shows `#promo-history`;
    - dismiss, and the Office shows `#sat-slip` with "Counter closes Sat. June 21";
    - on the Cards with the visitor booked, `.attraction-line` includes the champion's quote.
  - **The Bids, Easy, territory 21, week 40:** `#broadcast-target` is present and every outlook says whether it reaches 22.5.
  - **Road, territory 3, Normal:**
    - week 2 left to the booker: no `#fp-calls`;
    - week 3 with `#price-up` clicked at the Office: `#fp-calls li` matches `/^Road price \$\d\.\d\d → \$\d\.\d\d: [\d,]+ paid on the loop\.$/`;
    - `#results-screen .ab-next` reads "Open a night for its card."

- [ ] **Step 2: Run 150.** Expected: PASS. A failure means a task missed a piece of the spec: fix it in the owning code, not in the check.

- [ ] **Step 3: Commit** `Check 150: the pilot's screens answer their questions`.

---

### Task 9: Measure, screens, docs, suite, merge, publish

**Files:**
- Modify:
  - `docs/DECISIONS.md` (new **I300**);
  - `docs/BACKLOG.md` (backlog 57: the pilot done, the rollout next, with the non-goals listed);
  - `docs/TEXT-PLAN.md` ("Spec corrections" above, written into the Constraints, and the check list made accurate);
  - generated docs via `pnpm gen:docs` if `check:docs` asks.

- [ ] **Step 1: Build and measure the after state.**

```bash
S=/tmp/claude-0/-home-user-payoff/0c8c0043-164d-57f3-a845-c0af69538437/scratchpad; cd $S/wt-text && pnpm -s build:web && DIST=$S/wt-text/packages/web/dist OUT=$S/text-pilot/after node $S/text-pilot/measure.cjs && DIST=$S/wt-text/packages/web/dist OUT=$S/text-pilot/after/all node $S/text-pilot/allshots.cjs && python3 $S/text-pilot/sheet.py $S/text-pilot/before/all $S/text-pilot/after/all $S/text-pilot/sheet.html
```
Expected: the after figures exist for all four screens at both widths. Compare them with the targets: the opening about 90 words besides the goals and half its height; the Office's prose down a third; the desk's prose before the first choice under 60 words; no sentence repeated in the ordinary result. Misses are reported, not gates.

- [ ] **Step 2: Glance test on the screens.** On the Office, the slip is the only surfaced object, the price's consequence is on the price's line, and "Review cards" is the only copper button. Look at the phone and desktop screenshots in both themes. Note every screen where the control styles break a layout, and fix it in `page.html`.

- [ ] **Step 3: Play a few routine weeks** on Three Saturdays (Easy and Normal, weeks 23–28) and the Bids (Easy, weeks 38–42) with a headed-off Playwright script in `$S`. Read the Office, desk and results text for anything said twice or missing. Fix it in the owning task's code.

- [ ] **Step 4: Write I300** in DECISIONS:
  - what the pilot changed per screen;
  - the before/after measure table;
  - decision 9;
  - the spec corrections;
  - the new checks 148–150 and the updated ones;
  - what the rollout takes next.
  
  Update BACKLOG 57 and TEXT-PLAN.

- [ ] **Step 5: Run** `pnpm check`. Expected: typecheck, lint, all tests and check:docs pass. If check:docs fails, run `pnpm gen:docs` and rerun.

- [ ] **Step 6: Commit and push** `Text pilot: I300, measures, docs`. Then run the full browser suite in the background without rebuilding during it:

```bash
S=/tmp/claude-0/-home-user-payoff/0c8c0043-164d-57f3-a845-c0af69538437/scratchpad; cd $S/wt-text && pnpm -s build:web > $S/buildpilot.log 2>&1 && node packages/web/test-browser/smoke.cjs > $S/suitepilot.log 2>&1; echo "suite exit $?" >> $S/suitepilot.log; tail -3 $S/suitepilot.log
```
Expected: `suite exit 0` with checks 1–150 ok.

- [ ] **Step 7: Merge and publish when it passes.**
  - In `$S/wt-main`: `git merge --no-ff text-pilot -F $S/merge-pilot.txt` (message with the trailer), then `git push origin main` and `pnpm -s build:web`.
  - Publish `$S/wt-main/packages/web/dist/payoff.html` to https://claude.ai/artifact/KPKjPcxMHdncsVmhiM6Mbw.
  - Send the designer the contact sheet (`$S/text-pilot/sheet.html`) and the measure table.
