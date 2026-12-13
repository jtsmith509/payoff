# Call the Main Event Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every ordinary week opens on one decision, calling the main event's winner and finish, with the Office taken as it stands, and the Courier then leads with that call.

**Architecture:**
- **The Office.** On a week with nothing owed, the Office is answered automatically in `afterChange` (no engine change), from the Office's own draft.
- **The call.** The Cards step opens on a *call*: the existing builder in a compact mode (`Build.call`) on the main-event slot. The winner and finish steps are the builder's own (`boutSteps`), so the numbers can't drift.
- **Locking.** Lock writes the pick onto the booker's proposed main event (`applyCall`). The other bouts stay exactly as Stan proposed them.
- **After the week.** A call made this week is remembered in the save (`Save.called`) and recorded with its forecast when the week runs (`Save.mine.call`). The Courier's lead is built from that record by a pure module.

**Tech Stack:** TypeScript, esbuild single-file page (`packages/web`), vitest, the Playwright browser suite (`packages/web/test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-13-call-the-main-event-design.md` (approved 2026-12-13).

## Global Constraints

- Page only: no change under `packages/engine`, `packages/constants` or the calibration reports; saves load as they are.
- Button copy:
  - "Lock & fill five bouts", where the number is the count of the main event's card's other bouts, in words;
  - "Lock & fill both cards" on a week with a Saturday card;
  - "Book every bout myself";
  - "Different pairing or format".
- Office line copy:
  - "Ticket $1.50, as last week · Change";
  - "Ticket $1.50 → $1.75, the office's suggestion · Change".
- Marks on the call: "Stan's call", using the booker's name from `bookerName()`; "your plan"; "your call".
- The blowoff line: "{Booker} ends the feud tonight" with "Keep it going".
- Phone folds apply at the page's 640 px rule only. Wider screens are unchanged.
- Tap targets on the call are at least 44 × 44 px.
- Page budget 6 MiB; scene budget unchanged.
- House style (docs/NAMING.md, the text plan): plain words, the booker by name, neutral pronouns for the player.
- Repo rules:
  - stage files by name, never `git add packages/web`;
  - remove `zz-*` shard files with a literal `rm -f` before `pnpm check`;
  - don't rebuild while a browser suite runs from that dist;
  - every commit ends with the two attribution lines;
  - merge and publish when the suite passes (standing).

## Rulings made in planning

1. **Lock keeps Stan's undercard.** "Fill five bouts" means his five as proposed. The pick is written onto his main event (`applyCall`) rather than refilling around it with `completeCard`. This is predictable for the player ("Stan's five bouts"), and the undercard doesn't depend on the main event's winner. *Cost if wrong:* a fill that would have changed with the pick doesn't; switch Lock to `completeCard` around the locked slot.
2. **"Run the booker's card" goes from the Cards bar.** `weekBarRule` never offers `run-booker`. The suite's shim maps old `#run-booker` clicks to taking Stan's call (Task 7), so old checks keep their meaning.
3. **The call is shown while no call is made this week, no build is open, and the cards draft is untouched.** It reopens if the player restores the booker's card. That keeps the anti-goal: no run without a call or a delegation.
4. **The forecast's heat** is the pair's heat as the Feuds view reads it, before (at commit) and after (once the week is applied).

## Review Focus

1. **Reload mid-call** with a winner picked: the call reopens with the pick. *Task 3, check 177.*
2. **Change the Office, then answer it again:** the pick survives when the pairing is unchanged. When the Office released a wrestler in the main event, the pick is dropped with a line. *Task 2 unit test (`keepCall`), Task 3 check 177.*
3. **A draw picked on a 15-minute main event:** the run card carries 20 minutes (`DRAW_MIN_MINUTES`). On a blowoff, the draw row is closed. *Task 1 unit tests.*
4. **Hard level:** the estimate and the Courier's lead use words only, with no figures. *Task 6 unit tests.*
5. **Play ahead and delegation never stop at the call or the auto-answered Office.** *Task 7: the suite's play-ahead checks (35, 137–139) pass unchanged.*

---

### Task 1: The call's pure pieces

**Files:**
- Create: `packages/web/src/opening.ts`
- Modify: `packages/web/src/finishes.ts`
- Test: `packages/web/test/opening.test.ts`, `packages/web/test/builder-finishes.test.ts`

**Interfaces:**
- Produces in `opening.ts`:
  - `interface OfficeOwed { firstWeek: boolean; budgetWeek: boolean; tvOffer: boolean; commission: boolean; visitor: boolean; bids: boolean; held: boolean }`
  - `officeOwed(x: OfficeOwed): boolean`: true if any field is true.
  - `officeLine(x: { price: number; was: number }, money: (cents: number) => string): string`: the text before " · Change".
  - `callButton(big: boolean, others: number): string`
- Produces in `finishes.ts`:
  - `callSlot(m: MatchBooking, plan: { winner: string; finish: FinishType } | null): BoutPlan`: `guideSlot(m)`, plus `blowoff: true, blowoffBy: 'booker'` when `m.blowoff`, plus `plannedWinner`/`finish` from `plan`.
  - `applyCall(card: Card, slot: BoutPlan): Card`: the card with its main event (`matches.at(-1)`) taking the slot's `plannedWinner`, `finish`, `falls` (removed when the slot has none), `blowoff`, `blowoffBy` and `minutes`. The minutes are raised to `DRAW_MIN_MINUTES` on a draw. Every other match is identical.
  - `keepCall(prev: BoutPlan, main: MatchBooking): boolean`: true when both pairs match as an unordered pair.

- [ ] **Step 1: Write the failing tests.**
  - `officeOwed`: false for all-false; true for each field set alone (seven cases).
  - `officeLine({ price: 150, was: 150 }, dollars)` is `'Ticket $1.50, as last week'`.
  - `officeLine({ price: 175, was: 150 }, dollars)` is `'Ticket $1.50 → $1.75, the office\'s suggestion'`.
  - `callButton(false, 5)` is `'Lock & fill five bouts'`; `callButton(false, 1)` is `'Lock & fill one bout'`; `callButton(true, 6)` is `'Lock & fill both cards'`.
  - `callSlot`:
    - With a 2-of-3 stip booker main event of 20 minutes and no plan: equals `guideSlot(m)`, with no `plannedWinner`.
    - With `m.blowoff: true`: has `blowoff: true, blowoffBy: 'booker'`.
    - With a plan: has its winner and finish.
  - `applyCall`:
    - On a six-bout card with a `draw` slot and 15-minute main: `matches.at(-1).minutes === 20` and `finish === 'draw'`.
    - The first five matches are deep-equal to the input's.
    - A slot with `blowoff: false` on a booker blowoff clears it.
  - `keepCall`: true for `[a, b]` against a main of `[b, a]`; false when one wrestler differs.
- [ ] **Step 2: Run** `pnpm vitest run packages/web/test/opening.test.ts packages/web/test/builder-finishes.test.ts`. **Expected:** FAIL (missing exports).
- [ ] **Step 3: Implement** the signatures above. `callButton` uses the page's `countWord` (move it to `opening.ts` and export it if it lives in `main.ts`).
- [ ] **Step 4: Run** the same command. **Expected:** PASS.
- [ ] **Step 5: Commit** `opening.ts`, `finishes.ts` and both tests.

### Task 2: The Office taken as it stands

**Files:**
- Modify: `packages/web/src/main.ts`, `packages/web/src/save.ts`
- Test: `packages/web/test-browser/smoke.cjs` (check 176)

**Interfaces:**
- Consumes: `officeOwed`, `OfficeOwed` (Task 1).
- Produces:
  - `Save.officeOpen?: number`: the week the player reopened the Office.
  - `officeOwedNow(d: Extract<Decision, { kind: 'owner' }>): boolean` in `main.ts`. Its facts:
    - `firstWeek`: `game.reports.length === 0`;
    - `budgetWeek`: `isEventBudgetWeek`;
    - `tvOffer`: `tvOfferDue`;
    - `commission`: `commissionDue`;
    - `visitor`: `!!satVisitor()`;
    - `bids`: `bidsSection`'s own open test (`bidsOpen || marketOpen`), extracted as `bidsShown(): boolean`;
    - `held`: `game.officeOpen === week`;
    - the guide's price step also counts as owed.
  - `settleOffice(): void`: called in `afterChange` right after the step is computed. When the step is the Office and `!officeOwedNow(d)`, it sets `game.answers.owner = ownerDecisionOf(d, weekOfficeDraft(d))`, recomputes `step`, and carries on through the rest of `afterChange`. It never calls `answer()`, `save()` or `render()`.
  - `changeAnswer('owner')` sets `game.officeOpen = world.week + 1` first.

- [ ] **Step 1: Write check 176, "Ordinary weeks open past the Office; owed weeks and Change stop at it"** (newcomer off, territory 2):
  1. Week 1 shows `#confirm-owner`, because the opening week is owed.
  2. Click it, run the week (`runCards`), continue the results.
  3. Week 2 shows no `#confirm-owner`. The step strip's current step is Cards. `#office-line` reads `/^Ticket \$\d\.\d\d(, as last week| → \$\d\.\d\d, the office's suggestion)/`.
  4. Click `#office-change`: `#confirm-owner` shows and stays after a 500 ms wait and a reload (Continue).
  5. Click `#confirm-owner`: the Cards step shows again.
  6. Play ahead to the December budget week: it stops on `#confirm-owner`.
- [ ] **Step 2: Build and run check 176.** Use `pnpm -s build:web`, then the shard script with check list `176`. **Expected:** FAIL at step 3 (`#confirm-owner` shows).
- [ ] **Step 3: Implement** `Save.officeOpen`, `officeOwedNow`, `settleOffice` and the `changeAnswer` flag. Render `#office-line` (the text plus a `link` button `#office-change` "Change") at the head of the Cards desk when `game.answers.owner` was set by `settleOffice` this week. Record that in `Save.officeAuto?: number` (the week); don't show the line when the player answered the Office themselves.
- [ ] **Step 4: Build; run check 176 and checks 21, 32, 38.** **Expected:** 176 PASS. Record the others' results in the ledger. They will be migrated in Task 7.
- [ ] **Step 5: Commit** `main.ts`, `save.ts`, `smoke.cjs`.

### Task 3: The call (loop weeks)

**Files:**
- Modify: `packages/web/src/main.ts`, `packages/web/src/page.html`
- Test: `packages/web/test-browser/smoke.cjs` (check 177)

**Interfaces:**
- Consumes: `callSlot`, `applyCall`, `keepCall`, `callButton` (Task 1); `#office-line` (Task 2).
- Produces:
  - `Build.call?: true`.
  - `Save.called?: { week: number; which: 'loop' | 'big'; id: string }`: the main event's match id.
  - `openCall(d: CardsDecision): void`:
    - It replaces `autoOpenBuilder`'s body and is also called after "Restore the booker's card".
    - When no call is made this week, no build is open, and the cards draft is untouched (Ruling 3), it creates `builds[which]` on the main event: `slots[0] = callSlot(main, planOf(main))`, the rest `null`, `active: 0`, `call: true`.
    - `which` is `'big'` when the proposal has a big card, else `'loop'`.
    - `planOf` returns the winner and finish of a `scriptBeats` beat for this week whose pair is the main event's, else `null`.
  - `callLock(): void` (in `builderView`), which runs:
    1. `whyNot()`;
    2. `setDraft('cards', { ...latest(), [which]: applyCall(cardOf(which), slot) })`;
    3. `game.called = { week, which, id: main.id }`;
    4. `delete builds[which]`;
    5. `commitNote('You called the main event: {A} over {B}, {finish words}.', 'cards')` (a draw: 'You called the main event: a draw between {A} and {B}.');
    6. `save(); render()`.
- Element ids:
  - `#call`: the call's section;
  - `#call-format`: e.g. "Two of three falls · 20 min, Stan's";
  - `#call-blowoff` and `#call-keep` / `#call-end`;
  - `#step-winner`, `#step-finish`: the builder's own;
  - `#call-why`: Stan's reason;
  - `#call-estimate`;
  - `#call-lock`: the primary;
  - `#call-book-all`;
  - `#call-change`.

- [ ] **Step 1: Write check 177, "The week opens on the call"** (week 2, as check 176 reaches it):
  1. `#call` is visible, and no `#step-winner .step-opt[aria-pressed="true"]` or `#step-finish ...[aria-pressed="true"]` exists.
  2. Exactly one winner option and one finish option carry `.booker-call` reading "Stan's call". They match the proposal's main event: read `saved().world` via the page's cards draft, `plannedWinner` and `finish`.
  3. `#call-lock` is disabled and reads `/^Lock & fill \w+ bouts?$/`. No `#run-booker` exists.
  4. Pick the non-Stan winner and Stan's finish. Reload and Continue: the pick is still pressed (Review Focus 1).
  5. Click `#office-change`, then `#confirm-owner`: the pick is still pressed (Review Focus 2).
  6. Click `#call-lock`: the Cards screen shows `#approve-run` as the primary, the main event row is marked "your call", and the other bouts' pairs equal the proposal's.
  7. At 360 × 800 (touch) on a fresh week 2: `#step-winner`, `#step-finish` and `#call-lock` are each fully inside the viewport, and every `.step-opt` is at least 44 px tall.
- [ ] **Step 2: Build and run check 177.** **Expected:** FAIL (`#call` missing).
- [ ] **Step 3: Implement** `openCall`, `Build.call`, `Save.called` and the call mode of `builderView`:
  - **What the call view leaves out:** the running order, matchups list, minutes step and `suggest-bout`.
  - **What it shows, top to bottom:**
    1. `#office-line`;
    2. the goal line (the first line `goalsPanel` shows, extracted as `goalLine(): string | null`);
    3. "Call the main event" with the pair and portraits;
    4. `#call-format`, plus `#call-blowoff` when `slot.blowoff && slot.blowoffBy === 'booker'`;
    5. `boutSteps`' winner and finish steps;
    6. `#call-why`;
    7. `#call-estimate`: `cardCrowd(d, cardOf(which)).short` (crowd), and once picked, the finish table's heat and star-power figures for the pick, by level;
    8. `#call-change`.
  - **Bar actions:** Delegate…, `#call-book-all` (secondary, `startBuild(which)`), `#call-lock` (primary, disabled until `whyNot() === null`).
  - **In `boutSteps`, when `b.call`:**
    - "Stan's call" marks the proposal main event's `plannedWinner`/`finish`, not `ask(askFor('pairing'))`;
    - `#call-why` is `ideaReason(hisIdea(...).why, ...)` or nothing;
    - a slot from `planOf` shows "your plan" in place of Stan's mark and starts ticked.
  - **`#call-change`** deletes `b.call`, so the ordinary builder opens on the same slot.
  - **`weekBarRule`** always returns `runBooker: null`; when `game.called?.week === week` the approve button is the primary.
  - **Reopening:** if the Office answer changes and `keepCall` fails, drop the pick and write the line "{A} vs {B} is no longer the main event; Stan's new pairing is below." in `#call-note`.
- [ ] **Step 4: Build; run check 177.** **Expected:** PASS.
- [ ] **Step 5: Commit** `main.ts`, `page.html`, `smoke.cjs`.

### Task 4: Big weeks, plans and the feud's ending

**Files:**
- Modify: `packages/web/src/main.ts`
- Test: `packages/web/test-browser/smoke.cjs` (check 178)

**Interfaces:**
- Consumes: Task 3's `openCall`, `callLock`, `#call-blowoff`.
- Produces: `#call-keep` sets `slot.blowoff = false` and adds the pair to `builds.keep`. `#call-end` restores the booker's blowoff.

- [ ] **Step 1: Write check 178, "A big week calls Saturday's main event"** (`toFirstBig`):
  1. `#call` heading names "Saturday" and the town.
  2. `#call-lock` reads "Lock & fill both cards".
  3. Lock with Stan's picks: the loop card equals the proposal's loop card, and the big card's main event carries the pick.
  4. Then a Road week where Stan's card ends a feud on the main event (territory 2's first planned blowoff, found by `playTo` until `#call-blowoff` shows; cap at week 52): `#call-blowoff` reads `/ends the feud tonight/`, and `#finish-draw` is disabled. Click `#call-keep`: `#finish-draw` is enabled, and after lock the run card's main event has no blowoff.
  5. A headliner script (check 61's setup) in its beat week: the call opens ticked with "your plan", and `#call-lock` is enabled.
- [ ] **Step 2: Build and run check 178.** **Expected:** FAIL at the first assertion that Task 3 didn't cover.
- [ ] **Step 3: Implement** the heading for big and tentpole cards ("Saturday, {town}" / the Classic's name), `#call-keep`/`#call-end`, and `planOf`'s "your plan" path.
- [ ] **Step 4: Build; run check 178.** **Expected:** PASS.
- [ ] **Step 5: Commit.**

### Task 5: Phone folds and the guide

**Files:**
- Modify: `packages/web/src/main.ts`, `packages/web/src/page.html`
- Test: `packages/web/test-browser/smoke.cjs` (check 179; update checks 38 and 173)

**Interfaces:**
- Produces:
  - `foldLine(id: string, text: string, open: () => HTMLElement): HTMLElement`: a one-line button `#${id}-fold` with `aria-expanded`. It opens the full element in place below it.
  - At ≤640 px, `#week-turn` and `#last-week-line` render through it. Above 640 px they render as today. Use CSS on `.fold-line` / `.folded`; the JS renders both and does no media query.
  - `weekTurn()` also shows on the Cards step while `builds[which]?.call` and `game.officeAuto === week`.
  - The guide:
    - Steps are `price` (Office), `details` (the call), `finish` (Run week) and `result`, with "Step N of 4".
    - `reconcileGuide` maps `book` to `details`.
    - `guideBookMain` and `#guide-book` are removed.
    - `guideTarget` for `finish` is `approve-run`.

- [ ] **Step 1: Write check 179, "Folds on a phone, whole on a desk"** (360 × 800, week 2):
  - `#week-turn-fold` and `#last-week-line-fold` are each a single line (height ≤ 48 px).
  - `#last-week-line-fold` text matches `/^Week \d+: .+ · [+−]\$[\d,]+ · See the results$/`.
  - Tapping `#week-turn-fold` shows `#week-turn` with `aria-expanded="true"`.
  - At 1100 × 900, `#week-turn` and `#last-week-line` show and no `-fold` element is visible.

  Update check 38 (the guide) to the new steps: price → call (`#step-winner` outlined) → `#call-lock` → `#approve-run` → result. Update check 173 (the guided main event keeps the booker's format): read `#call-format` for "Two of three falls · 20 min".
- [ ] **Step 2: Build; run checks 179, 38 and 173.** **Expected:** 179 FAIL; 38 and 173 FAIL on the old guide.
- [ ] **Step 3: Implement** `foldLine`, the CSS, the `weekTurn` condition and the guide changes.
- [ ] **Step 4: Build; run checks 179, 38, 173, 177.** **Expected:** PASS.
- [ ] **Step 5: Commit.**

### Task 6: The Courier leads with the call

**Files:**
- Create: `packages/web/src/call-lead.ts`
- Modify: `packages/web/src/main.ts`, `packages/web/src/save.ts`
- Test: `packages/web/test/call-lead.test.ts`, `packages/web/test-browser/smoke.cjs` (check 180)

**Interfaces:**
- Produces in `call-lead.ts`:
  - `interface CallRecord { week: number; which: 'loop' | 'big'; a: string; b: string; winner: string | null; finish: FinishType; crowd: { lo: number; hi: number } | null; heatBefore: number | null; level: 'easy' | 'normal' | 'hard' }`. `a` and `b` are names.
  - `interface CallOutcome { winner: string | null; finish: FinishType; crowd: number | null; heatAfter: number | null; ended: boolean }`. `crowd` is the average paid per night on the call's card.
  - `callLead(r: CallRecord, o: CallOutcome, words: { finish: (f: FinishType) => string }): string[]`
  - `nextCall(x: { a: string; b: string; winner: string | null; ended: boolean; ready: boolean; need: string | null }): string | null`
- Produces in `main.ts`: `Save.mine.call?: CallRecord`. It is written in `commitWeek` when `game.called?.week === week`:
  - `crowd`: from `cardCrowd`'s figures, extracted as `cardCrowdFigures(d, card): { lo: number; hi: number } | null`, loop only. A big card records `null`.
  - `heatBefore`: the pair's Feuds-view heat.
  - `level`: `level()`.

- [ ] **Step 1: Write the failing unit tests.**
  - `callLead` for Easy, with `crowd {lo 1900, hi 2300}`, actual 2140, heat 1.2 → 1.6, Condor over Tully, a clean finish:
    ```
    ['You called Condor over Tully by pinfall. Condor won.',
     'Forecast 1,900–2,300 a night; they drew 2,140.',
     'Their feud's heat went from 1.20 to 1.60.']
    ```
  - When the result differs from the call (only possible after a refusal or a broken finish): the first line ends "Tully won instead."
  - Hard (`crowd: null`, heat words): no digit in any line; heat reads `/heated up|cooled|held/`.
  - `heatBefore: null`: no heat line.
  - `nextCall`, in order of priority:
    - `ended` → `'Next week: find Condor a new opponent.'`;
    - `need: 'a title match by week 50'` → `'Next week: a title match by week 50.'`;
    - `ready` → `'Next week: run Condor–Tully back or end it.'`;
    - else → `'Next week: keep building Condor–Tully.'`.
- [ ] **Step 2: Run** `pnpm vitest run packages/web/test/call-lead.test.ts`. **Expected:** FAIL.
- [ ] **Step 3: Implement `call-lead.ts`.**
  - **Wire it in.** `frontPage` puts `callLead` and `nextCall` first, as `#courier-call`, and `weekReview` puts them first as `#review-call`. Both happen only when `g.mine?.call?.week === r.week`.
  - **Where `nextCall`'s inputs come from:**
    - `ended`: from `r.feudsEnded`;
    - `ready`: the pair's built weeks are at least `C.BLOWOFF_MIN_WEEKS`;
    - `need`: the headliner plan's next need text, if the pair is the headliner.
- [ ] **Step 4: Write check 180, "The Courier leads with the call"** (week 2): lock a call, run, and on the results `#courier-call` starts with "You called" and names both wrestlers. `#review-call` holds a line starting "Next week:". A week run through Delegate… has no `#courier-call`.
- [ ] **Step 5: Build; run the unit tests and check 180.** **Expected:** PASS.
- [ ] **Step 6: Commit.**

### Task 7: The suite, the docs, the release

**Files:**
- Modify: `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md` (D214, I318), `docs/BACKLOG.md` (78 status), `docs/INTERACTIONS.md` if `check:docs` asks.

**Interfaces:**
- Consumes everything above.
- Produces suite helpers in `smoke.cjs`:
  - `takeCall(page)`: press each `.booker-call` option not yet pressed in `#step-winner` and `#step-finish` (the `your plan` slot is already ticked), then click `#call-lock`.
  - The shim (`shimResults`) gains two rules:
    - `#confirm-owner`: when the selector is absent but `#call` or `#approve-run` shows, the click is a no-op.
    - `#run-booker`: when absent, the click runs `takeCall` and then clicks `#approve-run`.
  - `finishWeek`, `untilResults`, `runCards` and `toCards` wait for `#confirm-owner, #call` where they waited for `#confirm-owner`.

- [ ] **Step 1: Add the helpers and shim rules.** Build. Run the full suite in three shards in parallel (`python3 $S/wrapsub.py test-browser/smoke.cjs test-browser/zz-sK.cjs all K/3`). Then `rm -f` each `zz-s0.cjs`, `zz-s1.cjs`, `zz-s2.cjs` by its literal path.
- [ ] **Step 2: Triage every failure:**
  - a selector that moved: update the check;
  - a check of the old opening's behaviour (21, 32, 65, 94, 125, 172): rewrite it to the call's equivalent, or retire it with a ledgered ruling naming the new check that covers it;
  - a real bug: fix it with a failing check first.
- [ ] **Step 3: Rerun** the failed checks until they pass. Then run `pnpm -s check`, with no `zz-*` files present. **Expected:** typecheck, lint, vitest and `check:docs` all green.
- [ ] **Step 4: Docs:**
  - D214 records the owner's five answers and the spec's calls.
  - I318 records the release: page only, saves unchanged, the new checks 176–180, the retired checks.
  - The BACKLOG 78 status says "the first three minutes" shipped and the remaining releases are next.
- [ ] **Step 5: Final whole-branch review** (fresh reviewer, the Review Focus list), one fix pass, and the full suite green.
- [ ] **Step 6: Merge to main (`--no-ff`), push, build, publish "Version 190" to the game's artifact,** ping the owner and switch back to the branch.
