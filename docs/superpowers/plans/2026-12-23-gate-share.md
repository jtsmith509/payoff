# A share of the gate you set Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In new careers you choose what part of every gate goes to the wrestlers. The whole part is paid out each show, it caps the points you can promise, and it sets how big everyone's guarantee is.

**Architecture:**
- A pure module, `econ/share.ts`, holds the seven shares, the guarantee table and the points formula.
- Each deal keeps what its guarantee is at 40%. The dollars paid are worked out from that, so moving the share up and back returns every deal to the same dollar.
- `world.promotion.gateShare` holds the current share. Everything that reads the 75-point limit today reads the share instead, through the existing `pointLimit`.
- The share is decided before the week's renewals, through its own hook, so every ask that week is already at the new share.
- The page's sums live in one new pure file, `gate-share.ts`. The draft, the Office and the Books all read it.

**Tech Stack:** TypeScript monorepo (pnpm), vitest, `packages/web/test-browser/smoke.cjs` for browser checks, harnesses run with `pnpm exec tsx`.

**Spec:** `docs/superpowers/specs/2026-12-23-talent-market-design.md`, Release 2 (approved 2026-12-23).

**Numbers:** Version 296, I429, browser checks 980–989. Branch `build/gate-share`, started from `build/living-market` once Q25 is in it. Ship only after the owner's go-ahead.

## Global Constraints

- New Promotion Mode careers only, with `gateShare: 'share-v1'` on `CareerOpening`. A world without it must give the same `worldHash`, tick for tick. Never work it out from the installed version.
- "30%, 35%, 40%, 45%, 50%, 55% or 60% of every gate goes to the wrestlers. You choose it at the draft, and 40% is preselected."
- "It's a hard cap. The points you've promised can't add up to more. It replaces the fixed 75."
- "**The whole share is paid out every show.** Promised points come first. What's left is split evenly among everyone who worked that night."
- "You can change it in the first week of each quarter. You can't take it below the points you've promised."
- "When you change it, everyone's guarantee changes with it … Points and end dates stay."
- "Changing the share must never make a signed wrestler count as underpaid."
- "The even split goes through the same `payoff` ledger entry, one per wrestler. The odd cents stay with the promotion."
- "The computer's office keeps today's rules. It hires when it's short and doesn't swap people." It never changes the share.
- No new random draws. The draft, matches and tickets draw exactly as they do in release 1.
- **Limits, on 40 worlds for two years.** If one can't be met, stop and take the numbers to the owner.
  - With a steady office, no share is best in more than 60% of worlds, and every share is best in at least one.
  - With a steady office, the middle two-year profits of the best and worst shares are within $30,000.
  - An office that chases names makes no more at its best share than a steady office does at its best.
  - An office that changes its share every quarter makes no more than 10% over the best fixed share.
  - The top draw is at least 50 Star Power higher at 50% than at 30%.
  - No more promotions go broke at any share than today.
- The page stays under 3 MiB.
- House style for copy: short plain sentences, no em dashes, no AI-sounding words. Pronouns come from `pronouns()`.
- No model IDs anywhere. Stage named files only. `zz-*` files are never committed.

## Calls made in this plan

The spec left these open. The owner hears them with the numbers.

- Choosing 60% at the draft gives the same deals as choosing 40% and moving to 60% later. So points don't depend on the share, and Version 271's trade is worked out on the 40% guarantee.
- The first change comes in week 14. Week 1 was just decided at the draft.
- The $15 floor on a guarantee stays at every share.
- A visiting star is paid from your part, not the wrestlers' share.
- A wrestler with promised points who doesn't work that night isn't paid them. Their part joins what's split evenly.

## Review Focus

1. **Trading points away at the draft.** Someone who asks for 0.6 points and takes a bigger guarantee must not end up under half a point, or below nothing. Test in Task 1.
2. **A share change and a renewal in the same week.** The ask, the room for points and the signed deal are all at the new share. Test in Task 3.
3. **Someone with no points at renewal.** Accepting, countering with fewer dollars, letting go and raising all work, and nothing divides by zero. Tests in Task 4.
4. **A share picked in the Office, then a signing that no longer fits under it.** The week refuses with the points over, as it does at 75 today, and keeps the player's other choices. Check 984.
5. **Reloading in the quarter's first week, or rebuilding a save from its decisions.** The same share and the same guarantees. Check 986.

---

### Task 1: The shares, the table and the asks

**Files:**
- Create: `packages/engine/src/econ/share.ts`; export it from `src/index.ts`
- Modify: `packages/engine/src/econ/payroll.ts`, `model/types.ts` (`Deal`), `model/world.ts` (`CareerOpening`)
- Test: `packages/engine/test/gate-share.test.ts`

**Interfaces — Produces:**

```ts
export const SHARES = [30, 35, 40, 45, 50, 55, 60] as const;
export type GateShare = (typeof SHARES)[number];
export const SHARE = { DEFAULT: 40, POINTS: 3.5, REF: 600, EXP: 1.5, LEAST: 0.5,
  GUARANTEE: { 30: 1.55, 35: 1.275, 40: 1, 45: 0.8, 50: 0.6, 55: 0.4, 60: 0.2 } } as const;
/** Whole dollars, never under the floor. `at40` is in cents and needn't be a whole dollar. */
export function guaranteeAt(at40: Cents, share: GateShare): Cents;
/** The 40% figure for a guarantee agreed at `share`. */
export function guaranteeAt40(guarantee: Cents, share: GateShare): Cents;
export function sharePoints(starPower: number, temperament: number): number;
/** The same deal at another share. Points, key and dates are untouched. */
export function dealAt(deal: Deal, share: GateShare): Deal;
```

`tradeTerms(ask, u, rule?: 'share')` keeps today's trade without the third argument. With it, points never drop under `SHARE.LEAST`, the dollars stop where the points do, and an ask with no points comes back unchanged. `sharePoints` rounds to hundredths and returns 0 under `SHARE.LEAST`.

`Deal` gains `readonly at40?: { readonly guarantee: Cents; readonly traded?: Cents }`. `worthOf`, `dealFor` and `draftTerms` take an optional `share`. With it they return points from `sharePoints`, the guarantee through `guaranteeAt`, and `at40`.

- [ ] **Step 1: Write the failing tests**

```ts
expect(SHARES.map(s => guaranteeAt(cents(10_000), s))).toEqual([15_500, 12_800, 10_000, 8_000, 6_000, 4_000, 2_000]);
expect(guaranteeAt(cents(4_000), 60)).toBe(1_500);            // the $15 floor
expect([150, 260, 600, 750].map(s => sharePoints(s, 1))).toEqual([0, 1, 3.5, 4.89]);
// Every whole dollar agreed at any share comes back to itself.
for (const s of SHARES) for (let d = 15; d <= 900; d++) expect(guaranteeAt(guaranteeAt40(cents(d * 100), s), s)).toBe(d * 100);
// Up and back is the same deal.
expect(dealAt(dealAt(dealAt(deal, 60), 30), 40)).toEqual(deal);
// Trading for a bigger guarantee stops at half a point. Someone who asks for none doesn't trade.
expect(tradeTerms({ guarantee: cents(30_800), points: 0.6 }, 0.1, 'share').points).toBe(0.5);
expect(tradeTerms({ guarantee: cents(9_000), points: 0 }, 0.9, 'share')).toEqual({ guarantee: 9_000, points: 0 });
```

`deal` is a signed deal with a trade. Also assert that `draftTerms` without a share is unchanged for seeds 1–5.

- [ ] **Step 2: Run them and see them fail.** `pnpm exec vitest run packages/engine/test/gate-share.test.ts`. Expected: FAIL, no `econ/share`.
- [ ] **Step 3: Implement.** `signDeal` allows zero points only on a deal with `at40`. Register the table and the points formula with `defineEntry`, then run `pnpm gen:docs`.
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** as "Work out guarantees and points from the share of the gate".

### Task 2: A night pays the whole share

**Files:**
- Modify: `packages/engine/src/econ/settlement.ts`, `sim/tick.ts` (the point limit and the nightly settlement), `model/types.ts` (`Promotion.gateShare?: GateShare`), `ai/view.ts` (`OwnerView.gateShare?`), `ai/price-forecast.ts`
- Test: `packages/engine/test/gate-share.test.ts`

**Interfaces — Produces:**

```ts
export interface ShareRecipient { readonly id: string; readonly points: number }
/** One amount for each person who worked: their points, then an even part of what's left, in whole cents. */
export function shareGate(gate: Cents, share: GateShare, worked: readonly ShareRecipient[]): readonly { readonly id: string; readonly amount: Cents }[];
```

In a world with the rule, `pointLimit` is `promotion.gateShare`, `ownerView.payoffPct` is the share over 100, and the price forecast uses that instead of the past weeks' ratio.

- [ ] **Step 1: Write the failing tests**
  - $2,500 at 40%, ten people with 25 points between them: the total is exactly $1,000, and someone with no points gets $37.50.
  - $1,000.01 at 35% with three people and no points: each gets 11,666 cents, and 2 cents stay with the promotion.
  - Every point of a full 40 working: nobody gets less than their points, and the total never passes the share.
  - Someone who only cut a promo is paid once. Someone who wrestled and cut a promo is also paid once.
  - A real world with the rule, 12 weeks: on every night the `payoff` entries come to the share of the gate, less under one cent for each person.
  - The price forecast for next week changes when only the share changes.
- [ ] **Step 2: Run them and see them fail.** Expected: FAIL, no `shareGate`.
- [ ] **Step 3: Implement.** Clamp what's left at zero, since rounding can put the points a cent over.
- [ ] **Step 4: Run them again,** with `contract-points`, `payroll`, `economy` and `worked-week`. Expected: PASS, and the old suites unchanged.
- [ ] **Step 5: Commit** as "Pay the whole share out every night".

### Task 3: Change the share

**Files:**
- Modify: `packages/engine/src/econ/share.ts`, `sim/hooks.ts`, `sim/tick.ts` (just before renewals), `sim/events.ts`
- Test: `packages/engine/test/gate-share.test.ts`

**Interfaces — Produces:**

```ts
/** Weeks 14, 27 and 40 of the first year, then weeks 1, 14, 27 and 40 of every later one. */
export function canChangeShare(week: number): boolean;
/** Why a share can't be set now, or null. */
export function shareProblem(week: number, share: number, promised: number): string | null;
// hooks.ts
gateShare?(input: { constants: Constants; view: OwnerView }): GateShare | undefined;
```

The event is `gate_share` with `{ from, to, guaranteesFrom, guaranteesTo }`, in weekly cents.

- [ ] **Step 1: Write the failing tests**
  - `canChangeShare` is true for 14, 27, 40, 53 and 66, and false for 1, 2, 13, 15 and 52.
  - From 40% to 50%: every deal's guarantee is `guaranteeAt(at40, 50)`. Points, keys and end weeks are the same.
  - With 38.2 points promised, 35% is refused and names the 38.2. So is 42%, and so is any change in week 15.
  - A deal that ends in week 14, with the share moved to 60% that week: the ask is at 60%, `renewalRoom` counts to 60, and a counter agreed in whole dollars is paid at exactly those dollars.
  - Moving the share from 30% to 60% and back, a year of quarters: nobody's `weeksShort` differs from the same world left alone at the week each change is made.
  - No hook, or `undefined`: nothing changes and no event is written.
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement.** A refused share throws `DecisionRejected('share', 'share:' + week, …)`. Work out underpay from the 40% figures (worth, trade and guarantee), so rounding and the floor can't move anyone over the line.
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** as "Let the owner change the share each quarter".

### Task 4: Deals with no points, and the computer's office

**Files:**
- Modify: `packages/engine/src/econ/payroll.ts` (`counterGap`, `counterProblem`), `ai/owner.ts` (`renewalPolicy`, `raisePolicy`)
- Test: `packages/engine/test/gate-share.test.ts`

- [ ] **Step 1: Write the failing tests**
  - An ask of $90 and no points, offered $80: the gap is `ln(90 / 80)`, the whole weight on the guarantee.
  - The same ask offered 0.5 points is refused: "the ask has no points". An ask with points offered none is still refused.
  - `renewalPolicy` for someone with no points returns finite choices at every archetype, with and without room.
  - A raise for someone with no points signs, and takes no room.
  - Without the rule, `renewalPolicy` gives the same answers as before over seeds 1–10, one year.
- [ ] **Step 2: Run them and see them fail.** Expected: `NaN` or `Infinity` in the first and third.
- [ ] **Step 3: Implement.** With the rule on:
  - A wrestler's cost is their guarantee plus their points on the recent weekly gate. It never divides by the old deal's points.
  - The office can afford a renewal while guarantees stay under `0.3 × SHARE.GUARANTEE[share]` of revenue. The whole-payroll test in use today can't pass at 60%, because the share alone fills it. Task 6 may tune the 0.3.
- [ ] **Step 4: Run them again.** Expected: PASS.
- [ ] **Step 5: Commit** as "Renew and raise wrestlers who ask for no points".

### Task 5: The draft at a share

**Files:**
- Modify: `packages/engine/src/gen/draft.ts` (`draftContracts`, `draftTerms`, `createDraftWorld`)
- Test: `packages/engine/test/gate-share.test.ts`

**Interfaces — Produces:** `draftContracts(pool, c, economy, openingPay, share?)` with `limit: share`. `createDraftWorld` takes `share?: GateShare`, required when the career has the rule and refused when it doesn't.

- [ ] **Step 1: Write the failing tests**
  - For seeds 1–40, the Booker's picks fit at all seven shares, with at least 10 people. The middle opening fourteen at 40% comes to 20–30 points.
  - Terms at 60% equal terms at 40% passed through `dealAt`, for every candidate in seeds 1–10.
  - The random streams of a world drafted with the rule match the same picks without it.
  - A career with the rule and no share throws. So does a share without the rule.
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement,** then run them again. Expected: PASS.
- [ ] **Step 4: Commit** as "Draft a roster under the share".

### Task 6: Measure and tune

**Files:**
- Create: `packages/cli/src/share-harness.ts`, `docs/SHARE-REPORT.md`

Three offices, on seeds 1–40 and again on 201–240, two years each:
- **Steady:** the computer's own, at each of the seven shares.
- **Chasing names:** at each share, swaps its lowest-billed wrestler each week for anyone on the list with at least 75 more Star Power whose ask fits.
- **Changing every quarter:** the better of two, one that alternates 30% and 60%, and one that goes to 60% after a losing quarter and 30% after a winning one.

- [ ] **Step 1:** Write the harness with four workers, the way `market-harness.ts` does it. It prints every limit above with pass or miss. Aim for under ten minutes for a full sample.
- [ ] **Step 2:** Check the office first. At 40%, it should renew as often as release 1's does, within 5 percentage points, and close no more promotions. Tune only the 0.3 from Task 4 to get there.
- [ ] **Step 3:** Run every limit. Tune in this order, one at a time, on seeds 1–40 only: the guarantee table's ends (30% between 1.4 and 1.7, 60% between 0.15 and 0.35, the steps between staying in proportion), then `SHARE.POINTS` between 3 and 4. Then run 201–240 once.
- [ ] **Step 4:** Write the report with today's figures beside the new ones, both samples, and every miss in bold. If a limit still misses, stop here and take it to the owner.
- [ ] **Step 5: Commit** as "Measure the share of the gate".

### Task 7: New careers take the rule

**Files:**
- Modify: `packages/engine/src/sim/career.ts` (the third parameter release 1 added to `careerOpening`), `packages/web/src/scenarios.ts` (`Drafted.gateShare`), `main.ts` (`RunRules`, the draft's stored choices), `save.ts` (the career record, the drafted share, and the answer `share:WEEK`)
- Test: `packages/web/test/save.test.ts`, `scenarios.test.ts`

- [ ] **Step 1: Write the failing tests.** A new career's save round-trips with its share. A rebuild from its decisions, with changes in weeks 14 and 40, gives the same `worldHash`. A save with a share of 42, or a share on a career without the rule, is refused with the ordinary message. A career from before the rule loads and plays with 75 points.
- [ ] **Step 2: Run them, implement, and run them again.** Expected: FAIL, then PASS.
- [ ] **Step 3: Commit** as "Start new careers with a share of the gate".

### Task 8: Choose it at the draft and in the Office

**Files:**
- Create: `packages/web/src/gate-share.ts`
- Modify: `packages/web/src/main.ts`, `contracts.ts` (`sampleWeek`), `page.html`
- Test: `packages/web/test/gate-share.test.ts`, browser checks 980–986

**Interfaces — Produces:**

```ts
/** Four recent weeks, or the draft's sample week, in cents. `running` has no pay and no one-time spending. */
export interface GateBook { gate: number; concessions: number; running: number; rentShare: number; nights: number; guarantees40: number[] }
export interface Hundred { share: number; guarantees: number; costs: number; extra: number; keep: number; cover: number | null }
/** What $100 at the door turns into at a share. `cover` is the nightly gate that breaks even, or null if none does. */
export function outOfHundred(book: GateBook, share: GateShare): Hundred;
export function gateBook(history: readonly WeekRecord[], deals: readonly Deal[], rentShare: number): GateBook | null;
```

`running` is `outflow − oneTime − pay`. `extra` is concessions, shown as its own row so the column adds up: `keep = 100 + extra − share − guarantees − costs`. `cover` solves for the gate at which the week nets nothing, with rent's share of the gate counted as a cost that grows.

The panel, the same in both places:

```
Out of every $100 at the door        40%       50%
  Wrestlers' share                   $40       $50
  Guarantees                         $24       $14
  Rent and running costs             $31       $31
  Concessions bring in               $12       $12
  You keep                           $17       $17
Points promised   25.6 of 40
A house that covers the week         $2,140 a night
```

- At the draft, seven buttons sit above the wrestlers, with 40% chosen. Picking one changes every guarantee in the list, the points meter and the estimate at once. The picks stay. Shares under the points already picked can still be chosen there, and the meter shows how far over you are.
- In the Office, the control appears only in a week when the share can change. It says when the next chance is. Shares under the points promised are greyed with the reason.
- Jobber and Veteran compare the share you have with the one you're considering, and show the change in this week's guarantees. Champion shows only the current one, from last month's books.
- Leaving it alone keeps the share. It never becomes a step you must answer.

- [ ] **Step 1: Write the failing unit tests.** The rows add up for every share. `cover` put back through the sum nets under a dollar. One-time spending is left out. Fewer than four weeks of books uses what there is, and none returns null.
- [ ] **Step 2: Write the failing browser checks.**
  - **980** Draft at 50%: the terms, the meter's limit, the estimate and the started career all say 50%.
  - **981** Seven buttons work by keyboard, say which is chosen, and fit at 320 and 390 px with 44 px targets.
  - **982** Week 13 has no control. Week 14 does, and moving to 50% changes the payroll shown before the week runs.
  - **983** A share under the points promised can't be picked, and says why.
  - **984** Take 35%, then sign someone who no longer fits: the week refuses with the points over, and the card and other Office choices stay.
  - **985** Champion shows one column. Jobber and Veteran show two.
  - **986** Pick a share, reload, and it's still picked. Run the week, export, rebuild, and every guarantee matches.
- [ ] **Step 3: Implement,** then run both. Expected: PASS.
- [ ] **Step 4: Commit** as "Choose the wrestlers' share at the draft and each quarter".

### Task 9: The Books and every other place that explains pay

**Files:**
- Modify: `packages/web/src/main.ts` (`payrollTable`, the draft help, the renewal panel), `help-copy.ts`, `renewal-copy.ts`, `paper.ts` (the pay envelope), `year.ts` (the review)
- Test: `packages/web/test/` for each, browser checks 987–989

- [ ] **Step 1: Find the wording.** Search for `points`, `75`, `CONTRACT_POINT_CAP` and "of the gate" in `packages/web/src`. List each place in the commit message. Every one either reads the rule or is right in both.
- [ ] **Step 2: Write the failing checks.**
  - **987** The Books show the panel with the current share, and a line for each change of share that year.
  - **988** Someone with no points reads "No points. An even part of what's left each night." in the draft, the free agent list, the roster and a renewal. Their counter has no points field.
  - **989** The pay envelope shows the guarantee, the points and the even part for a week, and they add up to the ledger.
- [ ] **Step 3: Implement,** then run them. Expected: PASS.
- [ ] **Step 4: Commit** as "Explain pay by share in the Books and contracts".

### Task 10: Whole suite, docs and review

- [ ] `pnpm check` and the whole browser suite. Check 326 and the opening checks read the draft's height, so run them first.
- [ ] I429 in `docs/DECISIONS.md`, the version's row in `docs/INTEGRATION-PLAN.md`, `pnpm gen:docs`.
- [ ] A new career played to week 40 on each level, on a phone and a desktop, changing the share once. Pictures of the draft control, the Office control and the Books panel in `design/gate-share/`.
- [ ] One review of the whole branch by a fresh reviewer, with the Review Focus above.
- [ ] Bring the owner the report's numbers and the calls listed above before asking to ship.
