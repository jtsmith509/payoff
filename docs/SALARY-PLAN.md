# Salaries: personal deals, yearly renewals and the market (audit and plan, D156, D157)

**Status (2026-12-04): built and on by default (D175, I223).** Steps 1–3 are built (I183, I185, I186), Codex's review (step 4, D160) and its fixes are in (I190, I192), and calibration round 2 added raises mid-term (I193). Every new game starts on personal deals; the legacy retainer is a development option, `?legacy`.
- The audit was measured on `main` at `e431def` and reproduced by Codex at `8abddc9`.
- The designer's first choices are D156; the choices after Codex's review are D157.
- Nothing here changes an existing save. The new pay rules belong to an economy version that only new starts write, and a save made before it rebuilds under the old rules (see *Saves and versions*).

**Codex's verdict:** build with changes. Personal pay deals fit Payoff: a wrestler who becomes a draw should eventually give the owner a decision about keeping him, and the nightly gate split stays central. Three things needed settling before building, and the designer settled them in D157:
- what counts as underpay;
- what a failed renewal does to that week's card;
- how a saved run gets back to the same economy on replay.

The exact salary bands come out of the harness.

**The playtest that matters:** a headliner gets hot, his renewal comes due, and the player can explain why they paid him, countered, or let him walk.

## The designer's choices

**D156 (2026-12-03), after the audit:**
- **A personal deal per wrestler.** Each wrestler has his own weekly guarantee, which replaces the flat $75 retainer. He also has his own **points**: his negotiated share weight in the nightly payoff. The payoff stays; it's the game's namesake and the 1950s way of paying a card.
- **Yearly renewals.** A deal runs 52 weeks from signing. At renewal he asks for his worth; the owner accepts, counters or lets him go. When the owner has delegated, and in stock worlds, the AI owner decides.
- **Success raises the market.** What a wrestler asks for scales with how well the promotion is doing, as well as with his own Star Power.
- **Being paid short weighs on him.**

**D157 (2026-12-03), after Codex's review:**
- **Underpay means short on guaranteed money, and it weighs on loyalty only.**
  - A wrestler is underpaid when his guarantee is materially below his current worth, for longer than a grace period. The screen always shows it beside what the nightly split is actually paying him.
  - It pulls his Promoter Loyalty, by a bounded amount.
  - In the first version it doesn't raise his departure chance directly. That waits until tenure has been measured with the loyalty effect alone.
  - A departure reads "jumped to another territory for money" only when the pay effect changed that draw's outcome.
- **A failed renewal works the advertised week.**
  - Renewals resolve before that week's booking. A wrestler who isn't renewed works the week on his old deal, and leaves at the next week boundary.
  - A champion's belt is dropped or vacated at that boundary.
  - Renewals run in a stable order, and the AI keeps a legal card and division depth in view before letting anyone go.
- **A renewal can be lower than the deal he has.** The guarantee holds for the term. At expiry, his ask follows his current worth, and the owner can offer less when the market or the wrestler has cooled. He can refuse. A downturn is a negotiation, not a ratchet.
- ***Road to December* has one authored renewal.** One recognizable wrestler's deal comes due mid-run, away from the Lamplight Classic's week. The rest of the inherited deals end after the scenario, so its twelve weeks hold one real decision.

**Taken as Codex recommended:**
- the market signal;
- what each difficulty level shows;
- how saves carry the economy;
- the harness's measures;
- the build order.

Each is below.

**This changes the era plan on purpose.** The design doc's §17 said "Star guarantees and contracts arrive in later eras". D156 brings a limited form of negotiated deals into the 1950s: a guarantee and a share of the gate, renewed yearly. The design doc records this.

## The audit: how pay works today

**The rules** (spec §5.6; overrides O13, O21, O87, O102 and O104; `packages/engine/src/econ/settlement.ts`):
- **The payoff.** Each night, `PAYOFF_PCT` of the gate goes into a pool for that night's card:
  - 46%, 51% or 56% by the owner's archetype;
  - moved by his Negotiation;
  - capped at 75%.

  The pool is split by `w_pos × (1 + ln(1 + Star Power))`. Card position runs from 1.0 (main event) down to 0.15 (opener). Anyone not booked that night earns nothing.
- **The retainer.** $75 a week for every roster wrestler, moved by the owner's Negotiation. It's paid while he's injured, but not while he's suspended or away.
- **Signing costs nothing in cash.** The sandbox's tier charges ($5,000 / $2,500 / $1,000) draw on a notional allowance, not on money (D135).
- **Where pay feeds behaviour.** Only through a wrestler's weekly **pay rank** on the roster, never through the dollar amount:
  - Promoter Loyalty gains `0.05 × (rank − 0.5)` a week, at most ±0.025;
  - the bottom quarter of the roster is 1.5× as likely to depart;
  - the AI owner releases the wrestler with the lowest value per dollar of trailing pay;
  - paying off a refusal costs twice his average weekly pay over up to four prior weeks.
- **No individual salary, raise, contract or demand exists.**
  - The design doc deferred them on purpose (§17).
  - Poaching by off-map offices is planned for the first beta (§18).
- **No per-wrestler earnings total is kept.** The books keep the last eight weeks.

**What it produces.** Three seeds, the AI office playing, on both the stock world and the sandbox's Booker's draft:

| | Year 1 | Years 1–5 |
|---|---|---|
| Talent's share of revenue | 42–51% | 41–52%, **flat from year to year** |
| Payoff : retainer | about 87 : 13 | the same |
| A wrestler's weekly pay (on the roster ≥ 8 weeks) | median $413–658; top $1,035–1,359 | median $356–549; top $959–1,395 |
| Top earner ÷ median | **2.0–2.6×** | 1.9–3.9× |
| Prestige | 680–863 | rises **2.4–3.5×** by year 5 |
| Cash | $100,000 → $144,000–272,000 | → **$340,000–1,076,000** |

**The findings:**
1. **The split values card position far more than the wrestler.** Card position moves a wrestler's weight 6.7× across its range. Star Power moves it 1.6× across the roster's range (about 50 to 1,200).
2. **Nothing grows.** Talent's share of revenue doesn't move from year to year, while Prestige triples, and no one asks for more.
3. **Success piles up as cash.** The 30-year calibration's median final cash is $1.40M. Revenue peaks in year 2 or 3 while Prestige keeps climbing. In stock seed 3, year five's revenue (about $699,000) is near year one's and well below year three's $844,000 peak, and the year's cash gain is only $16,462.
4. **Departures already end most careers.** The calibration has 4,533 departures against 439 retirements, and the median tenure is 2.7 years.

**Codex's caveats on the audit,** which `sim pay` fixes:
- The 1,120-versus-501 comparison is weaker evidence than the formula's leverage. The script compares final Star Power with earnings accumulated over the run.
- The script's cohort ("on the roster ≥ 8 weeks") counts weeks in the pay ledger.
- It counts every positive ledger line as revenue, so a December budget refund would count too.
- It runs the sandbox without its vacant championship.

## The design

### A deal

Each wrestler on the roster carries a deal:

```ts
interface Deal {
  readonly key: string;        // stable: "<wrestler id>/<signing number>", for the decision log and the indexed draws
  readonly guarantee: Cents;   // per week, paid like today's retainer (not while suspended or away); positive
  readonly points: number;     // his negotiated share weight in the nightly split, in place of (1 + ln(1 + S)); finite, positive
  readonly signedWeek: number;
  readonly endsWeek: number;   // signedWeek + 52 (or the staggered first term)
}
```

- **The split** becomes `w_pos × points`. The pool's size doesn't change: it's still `PAYOFF_PCT × gate`, and it reconciles to the cent as today.
- **Points are frozen for the term.** A wrestler moving up the card still earns more, through his position and a bigger gate. What stays fixed until renewal is his negotiated share weight. That gives the renewal its purpose.
- **The guarantee replaces the retainer.** It's paid weekly whether or not he's booked, except while he's suspended or away.

### Market value

At any week, a wrestler's worth is what he could ask for:

```
worth   = GUARANTEE_BASE × (1 + S / S_REF)^ALPHA × market × temperament
points  = (1 + S / S_REF)^BETA × temperament
market  = clamp(gate^A × prestige premium, MARKET_MIN, MARKET_MAX)
```

**The market's main signal is a smoothed ordinary-show gate.** That's the gate per loop show over recent weeks, compared like for like:
- a Saturday big show is compared with big shows, and loop nights with loop nights;
- the Lamplight Classic and other tentpoles are left out;
- so are weeks with a reduced schedule.

It's measured against a fixed starting reference. With no usable shows (an empty history, or a run with none yet), it's the reference itself, with a floor.

**Prestige gives a smaller, capped premium** on top: a famous territory asks a little more, but Prestige alone can't push asks past what the gates pay.

**Profit is not an input to the ask.** Otherwise an owner's decision to spend heavily on December would lower a wrestler's market value. What the owner can afford is a separate question: the AI owner uses recurring cash flow and cash runway for that (see *Renewal*).

**Temperament** comes from the hidden traits that already exist, plus a small personal factor:
```
temperament = 1 + EGO_K × (Ego − 50)/50 + BIZ_K × (Business Sense − 50)/50 − LOYAL_K × (Loyalty − 50)/50 + personal
```
- Ego and Business Sense ask for more; Loyalty asks for less.
- The personal factor is an indexed draw keyed by the seed and the wrestler's stable identity (see *Saves and versions*).
- **Division is never an input.** A woman's worth follows her Star Power, her temperament and the market exactly as a man's does (D143).

**The numbers come out of the harness.** The starting targets are about $40 a week for a green prospect and $250–350 for the territory's top star in year one. At unchanged gates, the three stock seeds leave room for about $1,026–1,242 a week in total guarantees, roster-wide and including the top star, at the +5% boundary.

### Signing

- **Every signing gets a deal at his worth.** That covers a hire from the talent pool, a draft pick, and the roster a world is generated with. A new hire's books are empty, so his first deal uses the worth formula alone.
- **First deals are staggered.** A generated roster or a draft would otherwise all renew at once. Their first deals end at different weeks, spread through the next 52 by roster order.
- ***Road to December* is authored** (D157):
  - one recognizable wrestler's deal ends mid-run, away from the Classic's week;
  - the rest end after the scenario.

  The harness checks how deadlines fall across seeds.
- **The sandbox's allowance is unchanged.** It's still a rule for the opening, separate from both cash and payroll (D135). The draft now also shows each pick's weekly guarantee.

### Renewal

**Renewals resolve at the start of the week a deal ends, before that week's booking** (D157).

**The ask.** He asks for his current worth and points. That can be less than he has now, if he or the market has cooled.

**The owner's choices:**
- **Accept:** a new 52-week deal at his ask.
- **Counter:** a new deal at terms the owner sets, below his ask. He takes it with a chance that:
  - rises with his Promoter Loyalty and his Loyalty trait;
  - falls with the gap between the offer and the ask.

  The draw is indexed by the deal's key, so the same counter gets the same answer if the decision is reopened or the game reloaded.
- **Let him go.**

**If he isn't renewed** (let go, or he turns down the counter):
- he works that week on his old deal, as advertised, and leaves at the next week boundary;
- if he holds the championship, the belt is dropped or vacated at that boundary, by the title's existing vacancy rules;
- a wrestler already retiring, suspended or away at expiry isn't asked; his deal lapses when he leaves or returns, and a returning wrestler gets a renewal then.

**Order and money:**
- Renewals run in a stable order (by deal key).
- Payroll is reserved as each deal is accepted, so the next renewal sees what's already committed.

**The AI owner** decides by archetype, within two hard limits:
- it never lets the roster fall below next week's legal card, or below a division's legal depth;
- it uses recurring cash flow and runway to judge what it can afford.

Within those limits:
- **value per cost** for a renewal uses the offered guarantee plus the payoffs his points would earn, estimated from recent cards, not trailing pay;
- the **Old-Schooler** stretches to keep a headliner;
- the **Money Man** counters anyone whose value per dollar is below the roster's median;
- the **others** accept when the projected payroll stays inside a share of recurring revenue.

**The player's decisions go in the decision log** under the deal's key: accept, or a counter's terms, or let go. On replay:
- an answer for a deal that no longer exists, or isn't due, is dropped;
- invalid terms (a counter above the ask, or not positive) fall back to the office's choice, and are counted the same way rebuild counts other fallbacks.

### An underpaid wrestler (D157)

His shortfall is how far his current worth is above his guarantee: `u = max(0, ln(worth / guarantee))`.

- **It counts only when it's material.** That means `u` is above a threshold, and it has lasted longer than a grace period of some weeks.
- **It pulls Promoter Loyalty, bounded.**
  - The pay-rank term in the weekly update (`+0.05 × (rank − 0.5)`) becomes a pull that grows with `u` and is capped.
  - Codex's check: a weekly coefficient of 0.10 at a lasting 2× gap would settle about 6.9 points lower under the current reversion term. That's roughly 1.6× the loyalty-driven departure risk on its own. The cap and coefficient are chosen with that in view.
- **The direct departure multiplier is off in the first version.** The bottom-quartile flag goes, and nothing replaces it until tenure has been measured with the loyalty effect alone.
- **"Jumped for money" is attributed, not assumed.** In the same departure draw, a departure is a jump for money only when the draw would have stayed under the departure chance without the pay effect. A wrestler who'd have left anyway gets the ordinary departure story. The jump names one of the outside offices the world already knows (`OutsideContact`).

### Existing readers of pay

- **Refusal payoffs** keep their unit: twice his average weekly pay over up to four prior weeks, from the books. A new deal changes the quote only as its pay reaches the books.
- **The price forecast** already subtracts the whole payoff pool and rent. Points don't change the pool, so it's unchanged. The guarantees stay in the payroll and cash view.
- **`WeekRecord.pay`** stays the realized regular pay: guarantees plus payoffs, excluding refusal payoffs. Any new split of the ledger reconciles to the cent.

### What the player sees

**The terms are shown on every difficulty level:** his ask, his guarantee and his points. They're the terms on the table.

**The read on him follows the level** (D128 H3):

| | Easy | Normal | Hard |
|---|---|---|---|
| His worth | a figure | a range | the booker's word |
| The chance a counter is taken | an estimate | a range or a plain read | the booker's word |

A Hard player who previewed one counter after another would otherwise learn the hidden odds.

**On the screens:**
- **The inbox:** a heads-up four weeks before a deal ends, as a preview of what's coming. Then the decision in the week it ends, showing:
  - his current deal and his ask;
  - the weekly payroll change if accepted;
  - what happens if he turns down the counter (he works this week and leaves, and the belt if he holds it).
- **The roster:** each wrestler's guarantee, points and the week his deal ends, with a mark when he's materially short.
- **Signing:** his ask, before you sign him.
- **The Office:** an early, basic payroll receipt for the week: guarantees and payoffs.
- **The Books:** payroll split into guarantees and payoffs, with this year beside last.
- **The year-end review:** the payroll's growth, renewals won and lost, and who jumped.

## Saves and versions

**A new economy version.**
- A world without an `economy` field is the legacy economy. Every existing save, and the legacy regression, keep their hashes and replay exactly.
- New starts write `economy: { version: 1 }`, and each wrestler's deal is a new optional field on his state.
- The numbers live in an engine table (`PAYROLL`, like `DRAFT`), versioned with the economy. They stay out of the pinned constants, which would move every save's constants hash (I154 did the same for the draft).

**The version travels with every way a run can start again** (Codex's P1). The save's record of how it began (D153) holds the economy version, and every path takes it from there:
- stock generation;
- *Road to December*'s 39 AI-played weeks before the takeover;
- sandbox creation and the saved draft;
- rebuild-by-replay, where `def.start` is called with the seed and the draft record;
- Replay this scenario.

A missing field always means the legacy rules, during a rebuild as anywhere else, so an old save never picks up the new economy.

**Replay this scenario repeats the save's economy.** As D153 put it, a rebalanced start doesn't change a career already under way. A fresh start under the current rules is New Game.

**Draws.** The economy adds no global stream. Appending one to the current list would change every legacy world's RNG snapshot. It uses the existing indexed helper (`seedIndexedStream`) instead:
- the personal factor is keyed by the seed and the wrestler's stable identity;
- each counter's answer is keyed by its deal's key.

**Tests:**
- an intact legacy save;
- a forced legacy rebuild;
- an economy-1 save paused at a counter, then reloaded and replayed.

Each comparing worlds, events and ledgers.

## The harness

`sim pay` plays each seed paired against the legacy economy on the same seed, on both the stock world and the sandbox (with its vacant championship, as the page starts it). Its report:
- splits earnings into guarantee, payoff and total, per wrestler;
- uses one cohort throughout, the same one for the baseline and the gate: wrestlers booked at least half the nights while on the roster;
- counts operating revenue as gate plus concessions;
- keeps refusal payoffs apart from regular payroll, and the allowance apart from both cash and payroll;
- shows the AI's ticket pricing and December spending explicitly;
- includes a **controlled test**: the same card, gates and positions with different Star Power. That shows whether the formula values the wrestler. The live runs show whether the booker gives such wrestlers the dates and positions that turn that value into pay.

**Gates:**
- **Opening cost.** Talent cost within ±5% of legacy, on stock and sandbox, over year one *and* over the first 8–12 weeks, so a comfortable year-end average can't hide a bad opening.
- **Folds.**
  - D112's bands: ≤ 10% of weak owners fold in years 1–2, 20–50% in years 3–15.
  - Competent owners survive 30 years (§11.2).
  - The sandbox's D135 gates.
  - D135's check that median Prestige is ≥ 90% of stock's.
  - Results reported by owner archetype and starting type.
- **Growth.** The median guarantee rises ≥ 1.5× by year 5 only where the ordinary-show gate has grown in a sustained way. The median is reported both for a fixed roster and for the whole roster, so replacing cheap prospects with veterans doesn't pass for raises.

**Diagnostics** (reported, not gated, at first):
- talent's share of revenue (50–58% was the first guess);
- the top earner ÷ the median (≥ 3× was the first guess);
- survivor cash in weeks of recurring outflow;
- the 10th-percentile cash trough.

The 30-year cash band stays unset until there are results.

**Exits:**
- per eligible wrestler-week, with tenure;
- top-draw retention;
- split into retirement, owner release, ordinary departure, jump for money and failed renewal, so churn can't move between categories and look stable.

## The build, in steps (Codex's order)

1. **Versioned deals and settlement, behind a harness option.**
   - The `economy` version through every start path.
   - `Deal`, worth and the `PAYROLL` table.
   - Guarantees replace the retainer, and points enter the split.
   - Staggered first deals, and the indexed personal draw.
   - Proof:
     - legacy replay parity (the three save tests above);
     - positive guarantees and finite points;
     - the pool reconciling to the cent;
     - the opening-cost gate.
2. **One complete renewal path.**
   - Accept, counter and let go, resolved before booking, with the advertised week and the belt.
   - Delegated play and the AI owner's limits.
   - The decision log.
   - A save and reload in mid-decision, and the next week's card.
   - The Office's payroll receipt, so the decision can be judged as a player.
   - *Road to December*'s authored renewal.
3. **Calibrate pay pressure, and show it.**
   - Underpay in Promoter Loyalty, with the grace period and the cap.
   - The harness's exits and tenure.
   - The Books, the roster, the inbox and the year review, each at the right level.
   - The jump for money, once the attribution holds.
4. **Codex's review** with the harness report and screenshots.

## Left for later

- **Early re-signing,** holdouts, and interactive outside offers (a rival office's named offer you can counter). These wait until standard renewals are worth interrupting a week for.
- **The direct departure multiplier for underpay,** if tenure with the loyalty effect alone calls for it.
- **Multi-year deals,** and stars' "guarantee or percentage, whichever is more" terms.
- **The owner's Negotiation in renewals.** Today it moves the gate share and the retainer; it could move the counter's chance instead.
- **The lean start (D153) as a payroll start:** cheaper deals in smaller halls.
