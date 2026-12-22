# Trade for points: opening contracts in new Promotion Mode careers

**Status:** Approved by the owner on 2026-12-22 ("Remember each wrestler's trade, write it up"). Backlog 118. This builds on Codex 23's study (`docs/PAY-OPTIONS-REPORT.md` on `study/pay-options`, commit `730389a9`). Version 271 is reserved for it, with decision I404 and browser checks 640–659.

## Why

Every new wrestler today asks the price one formula sets. Two wrestlers of the same rating cost almost the same, so the draft is a sum, not a set of choices. The owner's playtest says play feels mechanical and predictable (backlog 123).

The study tested three ways to vary opening contracts. It recommended **trade for points**: each wrestler's opening guarantee moves up or down, and the dollars traded come back as gate points (or the other way). On the booker's 14 this doubled the pay gap between similar teammates, from $22 to $44 a week. No promotion folded in 120 starts, and the trade finished ahead of today's pay in 26 of 40 matched territories. A cheap guarantee suits a wrestler you'll bench. A busy headliner may be cheaper on a high guarantee.

The study also found the flaw that must be fixed with it. The underpay check compares only the guarantee with what the wrestler is worth. A wrestler who chose fewer dollars for more points still counts as short, and complaints rose from 633 to 759 weeks.

## Goals

- New Promotion Mode careers open with traded contracts. The draft becomes a choice between wrestlers whose terms differ, not a sum of near-identical prices.
- A wrestler who chose a lower guarantee is judged against the guarantee he chose, not the one he gave up.
- The player can see each trade and judge it: what he gave up, what he got, and the one weekly gate at which every trade breaks even.
- Every price is stable: reloading, redrafting, changing picks or roster size never changes it.

## Non-goals

- No trades at renewal, on raises or for free agents hired later. Those sign at the ordinary price, as in the study. Offering trades later is a separate decision.
- No change to sandbox, Channel 6, the written storylines or existing careers. All of them keep today's pay.
- No change to the worth formula, the market, renewal counters or the 75-point limit's value.
- No player-negotiated terms at the draft. The trade is the wrestler's own preference at signing.

## Anti-goals (a failure even if it works)

- A save that loads with different prices than it was drafted with.
- A wrestler on a trade who still turns sore over pay he agreed to.
- An unexplained price. A random-looking discount with no reason shown is worse than today.
- Any change to an existing career, a storyline's goals or its win rate.

## Approaches considered for the underpay fix

- **A. The contract remembers the trade (chosen).** The deal records the dollars traded. The check judges the guarantee against worth less those dollars. It's exact, explainable and needs no guess about the gate. It ends with the contract.
- **B. Count expected gate money.** Add the points' value at a typical gate to both the contract and the worth. That's closer to real pay, but it depends on an estimated gate, can drift with the schedule and is hard to explain.
- **C. Switch the check off for traded contracts.** Simplest, but it hides real underpay if the market rises a lot during the term.

The owner chose A.

## The design

### 1. Pricing the opening contracts (engine)

Use the study's rule 3 exactly (`docs/PAY-OPTIONS-REPORT.md`, "Exact opening rules", and `scripts/pay-options-study.ts`):

- **The ask.** G is the wrestler's current weekly ask in whole dollars and P is the point ask, both from `worthOf` at handover.
- **The draw.** u is the first `nextFloat()` of `RngStream(seedKeyedStream(seed, 'opening_terms', wrestlerId))`.
- **The swing.** It is the smaller of $100 and G/4, rounded to the nearest dollar with halves up.
- **The new guarantee.** Subtract the swing for u < ⅓, leave G alone for ⅓ ≤ u < ⅔, and add it otherwise. Floor the result at $15.
- **d.** d = new guarantee − G, in dollars, after the floor.
- **The new points.** `(round(100 × P) − d) / 100`. Each dollar given up buys 0.01 points, and each extra dollar costs 0.01.

The deal gains one optional field, **`traded`**: the dollars given up, as Cents. It is `G − new guarantee`, positive when he took less. It is absent when nothing was traded (u in the middle third). Any later deal (renewal, raise, re-signing) is made without it.

Price the whole pool before the draft shows any pick. The draft's cost lines, the 75-point check (the sum of **offered** hundredths, at most 7,500, bench contracts included), the booker's picks and the AI's choices all use the traded terms.

### 2. The underpay fix (engine)

Add one pure function in `econ/payroll.ts`, beside `shortfall`. It gives the guarantee a wrestler is judged against:

```
judgedWorth(worthGuarantee, deal) = max(FLOOR, worthGuarantee − max(0, deal.traded ?? 0))
```

- Every place that tests underpay uses it in place of raw worth: the weekly pull in `sim/tick.ts`, the scenario checkpoint in `play/scenario.ts`, the AI's raise logic, the page's Short column and badges, and the renewal panel's advice.
- **The adjustment only lowers the bar.** A wrestler who took more dollars and fewer points (a negative `traded`) is judged against plain worth, exactly as today. *Release owner's call, after the builder check:* raising his bar instead would make him short while he is still paid above market. The existing remedy, a raise to current worth, would then be a pay cut, and the engine refuses that ("a raise must pay more"). Lowering the bar only means "short" still always means "paid under worth", so raises, the AI's raise filter and the page's underpay fix all work unchanged.
- Add a `describe` entry with worked examples, as `underpayPull` has.

### 3. Versioning and saves

- `CareerOpening` gains an optional `openingPay: 'trade-v1'`. When it's missing, the career uses today's opening path.
- New Promotion Mode careers created after this release get it. The draft record (`Drafted.careerRecord`) carries it through resume, redraft, restart, Replay and log rebuild. Never infer it from the installed build.
- Existing careers and unfinished drafts load unchanged, and their deals have no `traded` field.
- **Before release:** do a forced rebuild of a traded career, including a pending counter and a batch of roster changes. It must match the original world, decisions, events and ledgers exactly.

### 4. What the player sees (page)

**Draft your roster.** Each traded wrestler shows both terms, plus one line under his name. These figures are illustrative:

```
"Big" Bert Garrity     $231 / wk · 5.35 pts
  Took $77 less for +0.77 points
"Red" Harv Baker       $428 / wk · 4.24 pts
  Took $99 more, gave up 0.99 points
```

**Where every trade breaks even.** Because each dollar trades for exactly 0.01 points, every trade breaks even at the same point: when the wrestler works **$10,000 of houses in a week**. That's five $2,000 loop nights. Below that, a lower guarantee saves money; above it, the extra points cost more. A busy headliner on points therefore costs more than his ask, and a wrestler you bench costs less. The break-even is the same for everyone, so say it once, in the draft's pay note and the help card, not on every row.

- Untraded wrestlers show today's terms with no extra line.
- **The Talent File and the Roster** show the same line while the opening contract runs.
- **The Short badge and the renewal panel** judge against the traded figure, and say so in their help text: "He took $77 less for points, so he's judged against $77 under his worth."
- **The help card** for pay explains the trade in two or three sentences. Stan comments only where he already comments on pay.

### 5. Checks and tests

- **Unit tests:** pricing boundaries (u at ⅓ and ⅔, the floor at $15, small asks where G/4 < $100) and `judgedWorth` for positive, negative and absent `traded`. Price stability across pick order, roster size and a JSON round trip. The 75-point check against offered terms.
- **Harness:** rerun the study's Promotion Mode comparison on the built engine, with today's pay, the trade, and the trade with the fix. Report pull weeks, departures, folds and closing cash at 10, 14 and 18 picks. The aim is for pull weeks to fall back to today's level or below.
- **Browser checks 640–659:**
  - the draft shows both terms and the trade line
  - an untraded wrestler shows no line
  - the point limit uses the offered terms
  - a reload and a redraft keep every price
  - the Talent File line
  - the Short badge doesn't appear for a traded wrestler paid his chosen guarantee
  - an old Promotion Mode save loads with today's prices
  - a storyline start is unchanged

## Left to the builder

- Where exactly the pool is priced, and how the page receives offered terms.
- The wording of the help card, within the house copy rules.
- Whether `traded` is stored in cents or whole dollars, as long as it matches `guarantee`.
- How the AI owner and booker read offered terms, as long as one function supplies them everywhere.

## Release

- Engine version bump; I404 in `docs/DECISIONS.md`.
- Update backlog 118's Status and Open.
- The owner plays a new Promotion Mode career on the preview before it ships.
