# Trust pass (proposal A) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix every defect the 0.66.0 playtests confirmed in the code (proposal A), on the review-066 branch, with no new screens.

**Architecture:** Each fix is the smallest change at the source of the defect. Where a fix is a rule, it is a pure function with a unit test (`packages/web/src/*.ts`, `packages/web/test/*.test.ts`). Each user-visible fix also gets a browser check in `packages/web/test-browser/smoke.cjs`. Proposal B later replaces some of these fixes with the hub's week model. Each such fix is marked "stopgap", so B can find it.

**Tech Stack:** TypeScript, Preact (hub UI), vitest, Playwright (`smoke.cjs`), pnpm.

**Spec:** `docs/superpowers/specs/2026-12-14-playtest-review-design.md`, section "Proposal A".

## Global Constraints

- Work in `/tmp/claude-0/-home-user-payoff/0c8c0043-164d-57f3-a845-c0af69538437/scratchpad/wt-r066`, branch `review-066`. The engine is unchanged; this pass is web only.
- Game copy never says "his" or "her" of a wrestler, because there is a women's division. Copy about the booker may name the booker.
- Each difficulty level keeps its precision:
  - Hard (`blind()`) shows no estimated figures, only words.
  - Easy shows the narrow central range (`EASY_NARROW`).
  - Normal shows the office's range.
- New browser checks are numbered 220 to 226, in `smoke.cjs` after check 219. Check numbers 211 to 217 belong to the match-show branch; do not use them.
- To run one browser check, follow these steps:
  1. From `packages/web`, run `python3 /tmp/claude-0/-home-user-payoff/0c8c0043-164d-57f3-a845-c0af69538437/scratchpad/wrapsub3.py test-browser/smoke.cjs test-browser/zz-t.cjs <N>`.
  2. Run `pnpm -C ../.. build:web`.
  3. Run `node test-browser/zz-t.cjs`.
  4. Delete the file with `rm -f /tmp/claude-0/-home-user-payoff/0c8c0043-164d-57f3-a845-c0af69538437/scratchpad/wt-r066/packages/web/test-browser/zz-t.cjs`. Do this in its own Bash call, with nothing else in the call, before any commit or `pnpm check`.
- Unit tests: `pnpm vitest run packages/web/test/<file>` from the repo root. Before each commit, run `pnpm typecheck && pnpm lint` from the repo root.
- Stage named files only. Never stage `packages/web` wholesale, and never stage `zz-*` files.
- Commit messages end with these exact lines:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01NHnCSYJ5BGtXnXmPib5Zv2
  ```
- Comments follow the file's own style: a sentence on why, citing "the 0.66.0 playtest (proposal A)".

## Review Focus

1. A big week where the guided call is open on Saturday's main event and the player pins a different headliner. The call must reopen on Saturday's new pair, not the loop's.
2. A save loaded mid-call after the main event changed. This is the existing `restoreHeld` path. It must still drop the call once, with one line, not two.
3. A Classic week on Hard. Home shows seats and the sellout take (known facts, allowed on Hard), and no estimate.
4. New Game straight after a finished run, in the same tab. No green line from the old career appears on the new Home.
5. A Show File the player reopens from the results' link. Closing it still returns to that link, not to the top.

---

### Task 1: The call follows the card

**Files:**
- Modify: `packages/web/src/finishes.ts` (`applyCall`)
- Modify: `packages/web/src/main.ts`:
  - `afterChange` (~line 1930);
  - a new `dropStaleCall(d)` beside `openCall` (~655);
  - the call's `whyNot` (the builder's reason function, ~10150–10200).
- Test: `packages/web/test/builder-finishes.test.ts`; `smoke.cjs` check 220.

**Interfaces:**
- Produces: `applyCall(card, slot, c?)` throws `Error('The call is not on the main event')` when `slot.wrestlers` is set and `!keepCall(slot, main)`.

- [x] **Step 1: Write the failing unit tests.** Add to `builder-finishes.test.ts`:
  - `applyCall refuses a call whose pair is not the main event`. Use a card whose main is A vs B and a slot whose `wrestlers` are C vs D with `plannedWinner: 'C'`. Expect `applyCall` to throw.
  - `applyCall takes the same pair either way round`. The slot is B vs A with winner A. Expect the main's `plannedWinner` to be A.
- [x] **Step 2:** Run them. The first fails, because `applyCall` writes C onto A vs B.
- [x] **Step 3: Make the tests pass.** Add the guard to `applyCall`.
- [x] **Step 4: Drop a stale call.** Add `dropStaleCall(d: CardsDecision): void` to `main.ts` and call it in `afterChange`, just before `openCall(step.decision)`.
  - For each of `loop` and `big` whose build has `call: true`, take the card's main from the draft when `game.draft.key === d.key`, else from `d.proposal`.
  - When the build's slot 0 fails `keepCall`, delete the build.
  - When the dropped pick had a winner or a finish, set `callNote` to the existing wording from `restoreHeldCards`: `${a} vs ${b} is no longer the main event; ${bookerName()}'s new pairing is below.`
  - `openCall` then opens on the new pair.
- [x] **Step 5: Refuse a mismatched call at Lock.** The call's `whyNot` returns "The main event changed; call it again." when `!keepCall(b.slots[0], cardOf(which).matches.at(-1))`. This is a backstop, so Lock is disabled with the reason.
- [x] **Step 6: Browser check 220.** On a Road to December week where the call is open:
  1. Pick a winner and finish on the call.
  2. Pin as headliner a shortlisted pair that is not the main event. Use the headliner panel's "Make it the headliner plan" path, as check 61-era tests do; find an existing check that pins a headliner and copy its steps.
  3. Assert the call now shows the new pair's names (`#call .versus`), and `#call-note` contains "is no longer the main event".
  4. Pick a winner from the new pair and Lock. Assert no "Illegal card" text anywhere and that the week runs.
- [x] **Step 7:** Run the unit tests and check 220. Remove `zz-t.cjs`, run typecheck and lint, then commit with the message "The call follows the card: a changed main event reopens the call, and Lock refuses a pair that isn't on it".

### Task 2: Crowd figures carry their scope

**Files:**
- Create: `packages/web/src/crowd-scope.ts`
- Modify:
  - `packages/web/src/hub/facts.ts` (`HubFacts`: replace `crowd: string | null` with `road: RoadCrowd | null` and add `classic: { seats: string; take: string } | null`);
  - `packages/web/src/hub/model.ts` (chips, ~line 124–134);
  - `packages/web/src/main.ts` (`hubFacts` ~3939; the call editor's `est` ~10805).
- Test: `packages/web/test/crowd-scope.test.ts`, `packages/web/test/hub-model.test.ts`; `smoke.cjs` check 221 and the existing check 219.

**Interfaces:**
- Produces in `crowd-scope.ts`:
  - `type RoadCrowd = { kind: 'range'; lo: number; hi: number; nights: number } | { kind: 'words'; text: string }`
  - `roadChip(r: RoadCrowd): { label: string; value: string }`. A range gives label `Road crowd` and value `6,345–7,495 · 5 nights`, using `nights === 1 ? 'night' : 'nights'`. Words give label `Road crowd` and value `text`.
  - `classicChips(seats: number, priceCents: number): { seats: string; take: string }`. These are `4,000 seats` and `$7,000 at a sellout`, with dollars as `dollars()` prints them. If `dollars` lives in `main.ts`, take a formatter argument instead.

- [x] **Step 1: Unit tests.** In `crowd-scope.test.ts`:
  - `roadChip` of a range gives `{ label: 'Road crowd', value: '6,345–7,495 · 5 nights' }`;
  - one night says `1 night`;
  - words pass through;
  - `classicChips(4000, 175)` gives `{ seats: '4,000 seats', take: '$7,000 at a sellout' }`.

  In `hub-model.test.ts`, update the existing chip expectations:
  - a loop week has a `Road crowd` chip and no `Crowd a night`;
  - a big Saturday has `Saturday house`, `Gate` and `Road crowd`;
  - a Classic (`night.kind === 'tentpole'`) has `Seats` and `At a sellout` chips, with no house estimate.

  Run the tests and watch them fail.
- [x] **Step 2: Implement `crowd-scope.ts`, then the facts and model changes.**
  - In `hubFacts`, build `road` from `cardCrowd`'s inputs at the road price and the loop card:
    - on Hard, `{ kind: 'words', text }` from the existing blind comparison;
    - otherwise a range whose bounds are the ones `cardCrowd` prints (`crowdRange` of `fMine.crowd`; Easy narrowed), with `nights = loopTowns(...).length`.
  - The cleanest change is a small `cardCrowdRange(d, card): { lo; hi } | null` beside `cardCrowd`, sharing its forecast call. `cardCrowd` keeps its strings for the card's own lines.
  - Set `classic` only when `which === 'big' && night.kind === 'tentpole'`, from the hall's capacity and the Saturday price (`satPriceOf`).
- [x] **Step 3: Fix the call editor's crowd line.** In the call editor (`est`, ~10805):
  - a loop call keeps `cardCrowd(d, cardOf('loop'))`'s short line, followed by ` · N nights`;
  - a big Saturday call uses `saturdayHouse(town, satPrice).house` with ` expected`;
  - a Classic call uses `classicChips(...).seats` with ` · ${take}`;
  - Hard keeps words or nothing.
- [x] **Step 4: Browser check 221, plus check 219.**
  - On a loop week, Home's chips include a `Road crowd` chip whose value ends `5 nights`, and none says `a night`.
  - Extend check 219 (Three Saturdays): the road chip's value ends `4 nights` on a big week.
  - On the Classic week, use any existing check that reaches Week 51 of Road to December, or the prepared late-season save the suite already loads. Assert `Seats` reads `4,000 seats` and no chip's value contains a number above 4,000 followed by "expected".
- [x] **Step 5:** Run the tests and checks. Remove `zz-t.cjs`, then commit with the message "Every crowd figure says what it covers: the road week with its nights, Saturday's own house, the Classic's seats and sellout".

### Task 3: Home tells the truth about this week

**Files:**
- Modify:
  - `packages/web/src/hub/calls.ts` (the plans row, ~line 69–80);
  - `packages/web/src/hub/model.ts` (`dateLine`);
  - `packages/web/src/hub/facts.ts` (`date.headliner` gains `headlinerOut: string | null`);
  - `packages/web/src/main.ts` (`hubFacts` ~3900: the pair `ids`; the `date` block).
- Test: `hub-calls.test.ts`, `hub-model.test.ts`; `smoke.cjs` check 222.

**Interfaces:**
- Produces: `WeekFacts.planAsk` is read by `callsFor`. When it is true, the plans row is pushed to `owed` with `stamp: 'owed'` and the line `Play ahead stopped: answer your plans`.

- [x] **Step 1: Unit tests.**
  - `hub-calls`: with `planAsk: true` and `planWarnings: 0`, `callsFor` has an owed `plans` row.
  - `hub-calls`: with `planAsk: false` and `planWarnings: 2`, the row stays optional, as today.
  - `hub-model`: `date` with `headliner: true` and `headlinerOut: 'The Weasel has left'` gives the line `The Weasel has left. Find a new headliner.`, and `opens: 'headliner'`.

  Run them and watch them fail.
- [x] **Step 2: Implement.**
  - In `main.ts`, find the check behind the planner's "can no longer be booked" wording (search `no longer be booked`) and reuse it for the headliner plan's pair. Also treat as out any wrestler not on this week's roster.
  - Set `date.headlinerOut` to `${name} has left` or `${a} and ${b} can no longer be booked`. These are stopgaps: proposal B replaces them with the plan check.
  - Home's pair: when no call is open and a build's main slot (`builds[which].slots.at(-1)`, as the running order numbers it; confirm against `slotTitle`) has `locked` and `wrestlers`, use those wrestlers.
- [x] **Step 3: Browser check 222.**
  1. Lock a main event by hand with a pair that is not the booker's, in an ordinary build: Book every bout myself, then lock the last slot.
  2. Before delegating, return Home and assert `#home` shows the locked pair's names.
  3. Then, in a Road to December save where Play ahead stops on a plan (check 218-era helpers or the plans checks), assert that the row for plans carries the owed stamp and that the main button reads `Answer: Your plans`.
- [x] **Step 4:** Run the tests and checks. Remove `zz-t.cjs`, then commit with the message "Home pictures the bout you locked, a plan stop is owed in the list as on the button, and a headliner who can't run isn't 'chosen'".

### Task 4: Notices belong to their career; small false screens

**Files:**
- Modify:
  - `packages/web/src/main.ts`: `resetViews` ~1747; `feudStartPanel`'s empty text ~5151; `openFile` ~1775 and the calendar section inside the Feuds view;
  - `packages/web/src/page.html` (the `--tf-*` variables ~907, `.tf-sheet` ~919).
- Test: `smoke.cjs` check 223.

- [x] **Step 1: Clear notices on a new career.** In `resetViews`, clear `committed = null`, `callNote = ''` and `startNotice = ''`. `planAck = null` is already cleared.
  - Check `resume` and `newGame`. Any notice they write after calling `resetViews` (the dropped-data line in `resume`, `startNotice` in `newGame`) must still be written after the reset. Move the reset earlier if the order is wrong.
- [x] **Step 2: Fix the "Lay it out" empty text.** The table's `empty` text shows only when no pair is preselected in `feudStart.form`. With a pair preselected and no other candidates, the table area shows nothing.
- [x] **Step 3: Give the Circuit card its paper colours.** Copy the `--tf-paper`, `--tf-ink`, `--tf-muted`, `--tf-rule`, `--tf-navy`, `--tf-ox` and `--tf-cream` definitions so they also apply to `.tf-sheet`: add `.tf-sheet` to the selector at ~907, or define them on `.tf-sheet`. The Circuit card then renders on paper with dark ink.
- [x] **Step 4: Land the calendar links on the calendar.** `openFile('calendar')` sets `view = 'feuds'` and then focuses and scrolls to the calendar's heading in the Feuds view. Find its id; if the calendar section has no focusable heading, give it one, `tabindex: -1`. Use the existing `focusAfter` mechanism.
- [x] **Step 5: Browser check 223.**
  - Finish or abandon a run, then start a New Game in the same tab. Assert no `.home-commit` is shown before the player commits anything this career.
  - Open "Lay it out" from the shortlist. Assert the text "No pair is free" is absent while the form shows the pair.
  - Open the Circuit tab. The computed `background-color` of `.wc-sheet` is not transparent, and the computed `color` of `.wc-tagline` has contrast of at least 4.5:1 against it. Compute the contrast in the page with the WCAG formula.
  - Click `#circuit-calendar`. `document.activeElement` is inside the calendar section.
- [x] **Step 6:** Run the check. Remove `zz-t.cjs`, then commit with the message "A new career starts with no old notices; Lay it out, the Circuit card and the calendar links tell the truth".

### Task 5: The big night shows the finish first

**Files:**
- Modify: `packages/web/src/main.ts`:
  - `commitWeek`'s automatic Show File (~2485–2489): `back: 'results-bill'`;
  - the dialog's `onclose` (~2610–2618);
  - `ringScene`'s `said` strings (~5366–5441);
  - wherever the painted finish frame is chosen (`finishPlanOf`).
- Test: `packages/web/test/finish-words.test.ts` or a new `finish-alt.test.ts`; `smoke.cjs` check 224.

- [x] **Step 1: Return to the top of the results.** On the automatic path, set `back: 'results-title'`, so closing lands on the results heading at the top of the results. The heading must be focusable. Keep `'results-bill'` for `openShow()`, the player's own open.
  - In `onclose`, when the target is `results-title`, scroll to the top, `{ block: 'start' }` below the sticky header, instead of centring.
- [x] **Step 2: Describe the painted frame.** Find how the painted finish frame is chosen (`finishPlanOf`, `finish-plan.ts` / `finish-art.ts`) and what referee pose each frame shows. Derive the alt words from the chosen frame's pose: "the referee points to the winner" against "the referee raises the winner's hand". Do not derive them from `m.kind`.
  - Unit test: for each frame the plan can pick, the description names that frame's pose.
  - Replace "while the referee raises his hand" with "while the referee raises the winner's hand". Do the same for any `his`/`her` in these strings.
- [x] **Step 3: Browser check 224.**
  1. Run a big Saturday with the automatic Show File on, at 1280×720.
  2. Close it with "On to the results".
  3. Assert `window.scrollY` is less than the top of the painted finish image (`#ring-scene` or the finish frame's id) and that `document.activeElement.id === 'results-title'`.
  4. Reopen the File from `#results-bill`, close it, and assert focus returns to `#results-bill`.
- [x] **Step 4:** Run the tests and checks. Remove `zz-t.cjs`, then commit with the message "After a big show the results open at the top with the finish in view; the finish is described as it is painted".

### Task 6: The week's money adds up; docs; ship

**Files:**
- Modify:
  - `packages/web/src/main.ts`: the results' nightly money line ~11981–11986 and the report head's week net ~13193;
  - `docs/DECISIONS.md` (append the next I-number after I335);
  - `docs/BACKLOG.md` (item 91's status);
  - this plan's checkboxes.
- Test: `packages/web/test/report.test.ts` or a new pure helper test; `smoke.cjs` check 225.

**Interfaces:**
- Produces: `weekMoneyLine(nightsNet: number, weekNet: number): string` in a small pure module, `packages/web/src/week-money.ts`. For 498500 and 171700 (in cents) it returns `Nights +$4,985 · the week's guarantees, staff and office −$3,268 · week +$1,717`. When the two are equal, it returns `Nights +$4,985 · week +$4,985`.

- [x] **Step 1: Unit tests.** Test `weekMoneyLine` for the two cases above and for a loss week (negative nights). Run them and watch them fail.
- [x] **Step 2: Implement and show it.** Implement `weekMoneyLine` and render it in place of the sentence "The week's guarantees, staff and office are in the Books."
  - The difference is `weekNet - nightsNet`. If `WeekReport` itemizes weekly costs (TV money, refunds, signings), name them only when the itemized total matches the difference. Otherwise keep the one generic phrase.
- [x] **Step 3: Browser check 225.** After any loop week's results, the line is present, and its three figures satisfy nights + other = week, parsed from the text.
- [x] **Step 4: Docs.**
  - Append to `DECISIONS.md` an I-entry: "the 0.66.0 playtest review (proposal A, approved by the owner 2026-12-14)". List the seven fixes in one line each and point to the spec.
  - Set BACKLOG 91's status to "built (proposal A); B and C approved, planned".
- [ ] **Step 5: Ship.**
  1. Run `pnpm check`, then the full browser suite in three shards (the controller does this).
  2. Merge `origin/main` into `review-066`.
  3. Push `review-066` and `HEAD:main`.
  4. Publish `packages/web/dist/payoff.html` as Version 202, then notify the owner.

## Self-review notes

- Spec coverage. A1 is Task 1; A2 is Task 2; A3 is Task 3; A4 and A5 are Task 4; A6 is Task 5; A7 is Task 6.
- The "four nights" label is covered by Task 2's `N nights`.
- Proposal B replaces these stopgaps: the plan-stop row in Task 3, the `headlinerOut` reason, and the notice resets.
