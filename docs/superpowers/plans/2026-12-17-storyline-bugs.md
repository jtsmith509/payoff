# The storyline bugs (Version 229) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the five storyline bugs the Promotion Mode audit found: a filled vacancy called "A first champion", Office
edits dropped by Delegate and Play ahead, Road's late headliner warning, winning verdicts that show routes as failures,
and Channel 6's home goal stuck on the renewal.

**Architecture:** Page only (`packages/web`). Each bug is fixed where its cause is, and every decision is moved into a
small pure function with a vitest test. `main.ts` keeps only the wiring. One browser check per bug proves the page path.

**Tech Stack:** TypeScript, vitest, Playwright through `test-browser/smoke.cjs`.

**Spec:** `docs/superpowers/specs/2026-12-17-storyline-bugs-design.md`. The root-cause notes, with file:line, are in the
session scratchpad at `pm/bugs-title.md` and `pm/bugs-verdicts.md`; this plan carries what they decided.

## Global Constraints

- No engine change, no retune and no save-format change. `packages/engine` is not touched.
- Copy rules:
  - never his/her/him/himself for a wrestler;
  - minus signs are U+2212 (−);
  - none of the words taped, audition, pilot fee or episode in page strings;
  - Stan is male.
- The calendar's Dec 31, 1951 start, the sandbox's auto-crowning and its TV offer are Promotion Mode's. Leave them alone.
- Commands, from the worktree root:
  - units: `npx vitest run packages/web/test`;
  - types: `npx tsc --noEmit -p packages/web`;
  - repo check: `pnpm -s check`;
  - build: `cd packages/web && npx tsx build.ts`.
- Browser checks are run one at a time through the session's `runchecks.sh`. Number new checks from 296.

## Review Focus

1. **A sandbox belt won again after its champion leaves** must read "A new champion", exactly like the Vacant Belt. Task 1's
   moment test pins this: it uses no scenario, only an earlier reign.
2. **An Office whose only change is a television answer** must still count as an edit, as it does today. Task 2's helper test
   pins this.
3. **Road under the old rules (no feud declarations)**: booked together still counts as started, so there are no new
   warnings in old saves. Task 3's test pins this with `feudRules` unset.
4. **Verdicts from saves made before this release** must lay out correctly. The roles come from goal ids, never from a new
   field. Task 4's tests build verdicts in the stored shape.
5. **Channel 6 on Hard** has no forecast: the gate line drops the forecast and says nothing about it. **After Week 38**
   there is no gate line at all. Task 5's formatter tests pin both.

---

### Task 1: A filled vacancy is "A new champion"

**Files:**
- Modify: `packages/web/src/moment.ts` (`RingMoment.title`, `ringMoment`)
- Modify: `packages/web/src/title.ts` (`titleNote`)
- Modify: `packages/web/src/main.ts` (the ring scene's label, about line 5878; `titleNote` call about line 10009)
- Test: `packages/web/test/moment.test.ts`, `packages/web/test/title.test.ts`, `packages/web/test-browser/smoke.cjs` (check 115)

**Interfaces:**
- Produces:
  - `RingMoment.title: { name: string; from: string | null; first: boolean }`;
  - `titleNote(m, holder, hadChampion = false): string`.

- [ ] **Step 1: Write the failing tests.**
  - moment.test.ts, next to "the vacant title won: a first champion, from nobody". A crowning with `from: null` gives
    `title.first === false` when `reigns` holds a reign with `won < r.week`. It gives `true` with no reigns, and `true` when
    the only reign is the new one (`won === r.week`).
  - title.test.ts: `titleNote(m('B','clean'), null, true)` gives `' · title match: a new champion'`. The existing
    `titleNote(m('B','clean'), null)` still gives `' · title match: a first champion'`.
- [ ] **Step 2: Run them.**
  Run `npx vitest run packages/web/test/moment.test.ts packages/web/test/title.test.ts`.
  Expected: FAIL, because `first` is undefined and the third argument is ignored.
- [ ] **Step 3: Implement.**
  - `first = from === null && !reigns.some((x) => x.won < r.week)`.
  - `titleNote` returns "a new champion" when `hadChampion`.
  - main.ts: the label becomes `from ? 'The title changes hands' : first ? 'A first champion' : 'A new champion'`.
  - The preview passes `!!titleOf(game!.world)?.lineage.length` as the third argument.
- [ ] **Step 4: Run the units again.** Expected: PASS.
- [ ] **Step 5: Browser.** Extend check 115, the Vacant Belt, after April's title win (W17):
  - `#ring-moment` `dataset.kind === 'belt'`, and `#ring-moment .label` reads `'A new champion'`.
  - The First Champion check that asserts `'A first champion'` must still pass.
  - Rebuild, then run checks 115 and the First Champion check (search `A first champion` in smoke.cjs). Expected: both ok.
- [ ] **Step 6: Commit.** "Vacant Belt: a champion on a belt with a past is a new champion, not the first (check 115)".

### Task 2: Delegate and Play ahead keep every Office edit

**Files:**
- Modify: `packages/web/src/office-draft.ts` (add `officeEdited`)
- Modify: `packages/web/src/main.ts` (`pendingEdit`'s `'owner'` case, about line 9909)
- Test: `packages/web/test/office-draft.test.ts`, `packages/web/test-browser/smoke.cjs` (new check 296)

**Interfaces:**
- Produces: `officeEdited(mine: unknown, stans: unknown, television: boolean): boolean`, exported from office-draft.ts.
  It is true when `television` is set, or when the two answers differ in JSON.

- [ ] **Step 1: Write the failing test** in office-draft.test.ts. Use two `OwnerDecisions`-shaped objects built in the
  same key order.
  - They differ only in `commission` (`undefined` against `{ name: 'Harbor City Heavyweight Championship', crowning: 21 }`): true.
  - They differ only in the commission's `name`: true.
  - They differ only in `saturdayPrice`, `visitor` or `bids`: true each.
  - Identical answers: false.
  - Identical answers with `television: true`: true.
- [ ] **Step 2: Run it.** Run `npx vitest run packages/web/test/office-draft.test.ts`. Expected: FAIL, because it isn't exported.
- [ ] **Step 3: Implement `officeEdited`.** In `pendingEdit`, replace the field-by-field test with
  `if (!officeEdited(ownerDecisionOf(d, o), ownerDecisionOf(d, init), !!o.television)) return null;`.
  This works because `ownerDecisionOf` builds its keys in a fixed order and rounds the budget.
- [ ] **Step 4: Run the units again.** Expected: PASS.
- [ ] **Step 5: Browser.** Add check 296, "a belt chosen at the Office survives Play ahead and Delegate". It needs no fixture.
  - **Leg 1.** Start a New Game with `#scenario-first-champion`, then `#start-scenario` (Week 14, at the Office).
    1. Tick `#commission-on` and select the `#commission-name` option that starts "Harbor City".
    2. Open `#play-ahead summary`. Assert that `#play-keep` exists and `#play-go` does not.
    3. Click `#play-keep`.
    4. Expect the stop text not to be "the championship is announced this week".
    5. Expect no `#commission` at the next Office.
    6. Expect the world's title (read through the page's champion panel or `#title-lines` after the crowning, whichever
       the run reaches first) to name "Harbor City Heavyweight Championship".
  - **Leg 2**, the tester's path, in a fresh context.
    1. Play ahead untouched from Week 14 until the Office shows `#commission`.
    2. Select the Harbor City name.
    3. Open the delegate fold and assert `#keep-delegate` is offered.
    4. Click it, run the cards, and assert the title lines name "Harbor City Heavyweight Championship".
  - Run it on the old build first. Expected: FAIL, because `#play-keep` is absent. Then rebuild. Expected: ok.
- [ ] **Step 6: Commit.** "Office: Delegate and Play ahead keep any edit the Office would answer, the belt included (check 296)".

### Task 3: Road warns on the last week a headliner can start

**Files:**
- Modify: `packages/web/src/plans.ts` (`PlanContext`, `planConflicts`'s not-started branch)
- Modify: `packages/web/src/feud-table.ts` (`blockedStarts` gains `minWeeks` and returns `lastStart`)
- Modify: `packages/web/src/main.ts`:
  - `planCtx` sets `feudRules: feudRulesOn()`;
  - the plan-fix applier around line 8357: under the feud rules a `start` fix calls `setFeudCall('declare', a, b, true)`,
    and books the pair only if it isn't already on the cards;
  - the Play ahead blocked-start stop, around line 2317.
- Test: `packages/web/test/plans.test.ts`, `packages/web/test/feud-table.test.ts`, `packages/web/test-browser/smoke.cjs` (new check 297)

**Interfaces:**
- Produces:
  - `PlanContext.feudRules?: boolean`;
  - `blockedStarts(scripts, rels, drops, week, minWeeks): Array<{ a; b; headliner?; blockers; lastStart: number }>`, where
    `lastStart = s.end - minWeeks`.

- [ ] **Step 1: Write the failing tests** in plans.test.ts, in "the Classic headliner". Use a headliner End plan until 51,
  `running: () => false`, `minWeeks: 4` and `feudRules: true`.
  - **Week 47, pair booked together, no declaration:** exactly one conflict.
    - It matches `/haven't started their feud, and this is the last week it can start/` and `/the Classic loses its headliner/`.
    - Its fix is `{ label: 'Book this pairing', book: ['x','y'], start: true }`.
  - **Week 47, booked and declared** (`cards.feuds = { declare: [{ a: 'x', b: 'y' }] }`): `[]`.
  - **Week 48, not booked:** the text matches `/can no longer be ready/` and does not match `/last week it can start/`.
  - **Week 46:** `[]`.
  - **Week 47, booked, `feudRules` unset (old rules):** `[]`.
  - The existing Week 47 not-booked assertion stays.
  - In feud-table.test.ts, `blockedStarts` reports `lastStart === end - minWeeks`.
- [ ] **Step 2: Run them.** Run `npx vitest run packages/web/test/plans.test.ts packages/web/test/feud-table.test.ts`.
  Expected: FAIL.
- [ ] **Step 3: Implement.**
  - **What counts as started:**
    - `declared` means the pair is in `cards.feuds?.declare`.
    - `starts = running || (ctx.feudRules ? declared : worked)`.
    - The existing "aren't booked together … so their feud ends" branch is unchanged: running and not worked.
  - **The warning, for an `end` plan with `!starts` and `week < p.until`.** Let `last = p.until - ctx.minWeeks`:
    - **`week === last`:** "X and Y haven't started their feud, and this is the last week it can start: a blowoff needs 4 weeks,
      so if it doesn't start this week it can't end at {the Classic | its show}{, and the Classic loses its headliner}."
      It carries the existing fix.
    - **`week > last`:** "X vs Y can no longer be ready for {the Classic | its show}: started now it would have N of 4 weeks.
      {Choose another headliner | Move the blowoff to a later show}." For a script plan, add a reschedule fix.
    - **Earlier weeks:** nothing.
  - **The Play ahead stop:** take a block whose `lastStart === world.week + 1` even when it was blocked at the press. The
    text is "Paused before Week 47: the last week X vs Y can start and still end at the Classic. {why}."
- [ ] **Step 4: Run the units again.** Expected: PASS.
- [ ] **Step 5: Browser.** Add check 297, modelled on check 161.
  1. Start a new Road run. Lay a headliner script for a blocked pair from `world.week + 2` to the Classic.
  2. Play ahead to the Classic. It stops at the start week, as today.
  3. Press Play ahead again without ending the other feud.
  4. Expect the stop before Week 47 (`world.week + 1 === 47`), with `#recap` matching `/last week .* can start/`.
  Run it on the old build first (expected: FAIL, the run passes Week 47), then rebuild (expected: ok). Check 161 still passes.
- [ ] **Step 6: Commit.** "Road: the headliner warns on its last week to start, before that week runs (check 297)".

### Task 4: A win leads with its route

**Files:**
- Create: `packages/web/src/verdict-rows.ts`
- Modify: `packages/web/src/main.ts` (`satEnd`'s and `bidsEnd`'s `#end-goals`)
- Modify: `packages/web/src/styles.ts` (`.goal.other`: neutral ink, not the miss red)
- Test: `packages/web/test/verdict-rows.test.ts`, `packages/web/test-browser/smoke.cjs` (the Three Saturdays and Bids ending checks)

**Interfaces:**
- Produces:
  - `type RouteRole = 'won' | 'other' | 'missed'`;
  - `routeRows(v: ScenarioVerdict, routes: readonly string[], common?: readonly string[]): { won: GoalResult[]; common: GoalResult[]; rows: Array<{ goal: GoalResult; role: RouteRole }> }`;
  - `wonThrough(names: readonly string[]): string`, which gives "Won through A", "Won through A and B" or "Won through A, B and C".

- [ ] **Step 1: Write the failing tests** in verdict-rows.test.ts. Build the verdicts by hand in the stored shape
  `{ finished, won, goals: [{ id, label, met, detail }] }`.
  - **Three Saturdays won through town only:** `won` holds only the town goal; money and star are `'other'`; nothing is `'missed'`.
  - **Three Saturdays lost:** all three routes are `'missed'`.
  - **Bids won through market, floor met** (`common: ['house']`): `common` holds the house goal; market is `'won'`; money
    and face are `'other'`; `rows` excludes house.
  - **Bids lost on the floor:** `common[0].met === false`; every route is `'missed'`.
  - **`wonThrough`:** `wonThrough(['Millbrook'])` is `'Won through Millbrook'`; `wonThrough(['the money','Millbrook'])` is
    `'Won through the money and Millbrook'`.
- [ ] **Step 2: Run it.** Run `npx vitest run packages/web/test/verdict-rows.test.ts`. Expected: FAIL, the module is missing.
- [ ] **Step 3: Implement the module, then wire both screens.**
  - **In a win**, under the heading, add `p#end-route` with `wonThrough(names)`. The route names are:

    | Scenario | money | second route | third route |
    |---|---|---|---|
    | Three Saturdays | the money | star: a local star | town: the town's name |
    | Bids | the money | face: a face across the towns | market: the market's name |

  - **Bids' floor**: its own row `#end-common`, `class="goal met|miss"`, first in `#end-goals`, labelled "Every ending needs".
  - **Route rows:**
    - `'won'`: `goal met` with ✓.
    - `'other'`: `goal other` with "·" and the text "Another route: {label}: {detail}".
    - `'missed'`: `goal miss` with ✗, as today.
  - The Bids face row keeps its own text.
- [ ] **Step 4: Run the units again.** Expected: PASS.
- [ ] **Step 5: Browser.** Extend the played-through endings (search `#end-goals` in smoke.cjs).
  - **Three Saturdays wins:** no `#end-goals .goal.miss`, and `#end-route` matches `/^Won through /`. The town approach
    names its town.
  - **Bids win:** `#end-common` is `.goal.met` and comes first, there is no `.goal.miss`, and `#end-route` is present.
  - **Losses:** keep their ✗ rows.
  - The existing counts still hold: one met for a single-route win, three `.goal` rows for Saturdays, at least four for Bids.
  - Run on the new build. Expected: all ok.
- [ ] **Step 6: Commit.** "Endings: a win leads with its route; unneeded routes aren't failures; the Bids floor stands apart".

### Task 5: Channel 6's goal moves on after the renewal

**Files:**
- Create: `packages/web/src/gate-lead.ts`
- Modify: `packages/web/src/main.ts`:
  - `goalsPanel`'s `tvRun()` branch: the renewal row is `goal done` with ✓ once renewed, `goal miss done` with ✗ once passed;
    the gate row gets `id="tv-goal-gate"` and the `gateLead` text.
- Modify: `packages/web/src/positions.ts` (the c6-w38 question: $7,000 becomes $9,500)
- Test: `packages/web/test/gate-lead.test.ts`, `packages/web/test-browser/smoke.cjs` (new check 298)

**Interfaces:**
- Produces:
  - `gateLead(x: { week: number; goal: number; price: number; capacity: number; forecast: string | null }): string`.
    Money is in cents and `week` is the scenario's week number.

- [ ] **Step 1: Write the failing tests** in gate-lead.test.ts.
  - **Normal case**, with `{ week: 38, goal: 950000, price: 250, capacity: 4000, forecast: '3,600–4,000 of 4,000' }`:
    `'Week 38: the big show must gross $9,500 · at $2.50 a sellout grosses $10,000 · 3,800 paid needed · forecast 3,600–4,000 of 4,000'`.
  - **Short at this price** (price 225): the text contains `a sellout grosses $9,000, short of $9,500` and no "paid needed".
  - **No forecast** (`forecast: null`, for Hard): the text ends at "paid needed", with no "forecast".
- [ ] **Step 2: Run it.** Run `npx vitest run packages/web/test/gate-lead.test.ts`. Expected: FAIL, the module is missing.
- [ ] **Step 3: Implement and wire.**
  - **The gate row's text:**
    - While `now <= CHANNEL_SIX.endWeek` it is `gateLead(...)`. The inputs are the end week's big-night town capacity,
      `satPriceOf(game.answers.owner, world.promotion)`, the goal `barsOf(CHANNEL_SIX, world).houseGate`, and the
      `saturdayHouse(town, price)?.house ?? null` forecast.
    - After the end week it keeps today's plain text.
  - **The renewal row** once settled: "Channel 6 renewed the show ✓" with `goal done`, or "Channel 6 passed ✗" with
    `goal miss done`.
  - **The goal line:** `goalLine` already skips `.done`, so Home's goal tile and `#call-goal` lead with the gate.
- [ ] **Step 4: Run the units again.** Expected: PASS.
- [ ] **Step 5: Browser.** Add check 298 on `#playtest-open-c6-w38`.
  - Read the save's `tv.status`. If it isn't `'renewed'`, set it in `localStorage` and reload, as check 161 does for scripts.
  - Home's `#tile-goal` matches `/Week 38/`, `/\$9,500/` and `/paid needed|sellout grosses/`, and does not match `/renewal/`.
  - The first `#tv-goals .goal:not(.done)` is `#tv-goal-gate`.
  - The renewal row has `.done`.
  - Check 107b's Week 26 assertion ("5 of 6 counted" while the pilot runs) still passes.
  - Run on the old build first (expected: FAIL, the tile shows the renewal), then rebuild (expected: ok).
- [ ] **Step 6: Commit.** "Channel 6: the renewal is done once answered; Home leads with Week 38's gate (check 298)".

### Task 6: Docs and suite

**Files:**
- Modify: `docs/DECISIONS.md` (a new I362 before I361: "The storyline bugs (Version 229)", one paragraph per bug,
  checks 296–298, check 115 extended)
- Modify: `docs/BACKLOG.md` (record the audit's five bugs as fixed in Version 229 under Promotion Mode's entry, or a new
  item if none exists)
- Modify: `packages/web/test-browser/smoke.cjs` (migrate any existing check whose wording changed; add 296–298 to shard line 3)

- [ ] **Step 1:** Run the whole unit suite, the types and the repo check: `npx vitest run packages/web/test`,
  `npx tsc --noEmit -p packages/web` and `pnpm -s check`. Expected: all green, exit 0.
- [ ] **Step 2:** Write the docs. Commit "Docs: I362, the storyline bugs (Version 229)".
- [ ] **Step 3:** Rebuild, then run the full browser suite in three shards. Expected: every check ok. Rerun 221 with 44 on
  its known flake.
