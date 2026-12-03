# Salaries: personal deals, yearly renewals and the market (audit and plan, D156)

**Status (2026-12-03): planned, not built.** The audit below was measured on `main` at `e431def`. The designer's choices are D156. Nothing here changes an existing save: the new pay rules belong to an economy version that only new starts write (see *Saves and versions*).

## The designer's choices (2026-12-03)

- **A personal deal per wrestler.** Each wrestler has his own weekly guarantee, which replaces the flat $75 retainer, and his own **points**, which weight his cut of the nightly payoff. The payoff stays: it's the game's namesake and the 1950s way of paying a card.
- **Yearly renewals.** A deal runs 52 weeks from signing, so renewals fall at different times through the year. At renewal he asks for a raise. The owner accepts, counters or lets him go. When the owner has delegated, and in stock worlds, the AI owner decides.
- **Success raises the market.** What a wrestler asks for scales with the promotion's Prestige and its recent gate per show, as well as with his own Star Power. A hot territory pays more to keep its stars; a struggling one can hold the line.
- **An underpaid wrestler may jump.** Being paid below his current market value lowers his Promoter Loyalty and raises his chance of leaving. When he goes, the inbox says he jumped to another territory for money. This replaces today's bottom-quartile pay flag.

## The audit: how pay works today

**The rules** (spec §5.6; overrides O13, O21, O87, O102 and O104; `packages/engine/src/econ/settlement.ts`):
- **The payoff.** Each night, `PAYOFF_PCT` of the gate goes into a pool for that night's card: 46%, 51% or 56% by the owner's archetype, moved by his Negotiation and capped at 75%. The pool is split by `w_pos × (1 + ln(1 + Star Power))`. Card position runs from 1.0 (main event) down to 0.15 (opener). Anyone not booked that night earns nothing.
- **The retainer.** $75 a week for every roster wrestler, moved by the owner's Negotiation. It's paid while he's injured, but not while he's suspended or away.
- **Signing costs nothing in cash.** The sandbox's tier charges ($5,000 / $2,500 / $1,000) draw on a notional allowance, not on money (D135).
- **Where pay feeds behaviour.** Only through a wrestler's weekly **pay rank** on the roster, never through the dollar amount:
  - Promoter Loyalty gains `0.05 × (rank − 0.5)` a week, at most ±0.025;
  - the bottom quarter of the roster is 1.5× as likely to depart;
  - the AI owner releases the wrestler with the lowest value per dollar of trailing pay;
  - paying off a refusal costs twice his last four weeks' pay.
- **No individual salary, raise, contract or demand exists.** The design doc deferred them on purpose: "Star guarantees and contracts arrive in later eras" (§17). Poaching by off-map offices, "offers you can counter, decided by Promoter Loyalty and money", is planned for the first beta (§18).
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
1. **Pay barely tracks the wrestler.** Across the roster's whole range of Star Power (about 50 to 1,200), the split's Star Power factor moves only 1.6×, while card position moves 6.7×. In seed 1, a wrestler with 1,120 Star Power and one with 501 earned $1,035 and $960 a week. Whoever is booked high is paid; who he is hardly matters.
2. **Nothing grows.** A wrestler's pay changes only when his card position or the gate changes. Prestige triples over five years, but talent's share of revenue doesn't move and no one asks for more.
3. **Success piles up as cash.** The 30-year calibration's median final cash is $1.40M. In these runs, stock seed 1 goes from $100,000 to $972,000 in five years with nothing to spend it on. Revenue peaks in year 2 or 3 while Prestige keeps climbing, so Prestige isn't becoming money either.
4. **The spread is in the wrong place.** Top to bottom is 5–18×, but the bottom is mostly the wrestler left off the card, earning the $75 alone. Among wrestlers who work every night, the spread is narrow.
5. **Departures already end most careers.** In the calibration, 4,533 departures against 439 retirements; the median tenure is 2.7 years. Pay is only a small input to them today. That makes them the natural lever for "he left for more money", rather than a new exit to add on top.

## The design

### A deal

Each wrestler on the roster carries a deal:

```ts
interface Deal {
  readonly guarantee: Cents;   // per week, paid like today's retainer (not while suspended or away)
  readonly points: number;     // his weight in the nightly split, in place of (1 + ln(1 + S))
  readonly signedWeek: number;
  readonly endsWeek: number;   // signedWeek + 52
}
```

- **The split** becomes `w_pos × points`. The pool's size doesn't change: `PAYOFF_PCT × gate`. Points only decide who gets which part of it.
- **The points are set at signing and held for the deal's term.** A wrestler who catches fire mid-year doesn't earn more until his renewal, which is what makes a renewal matter. Meanwhile he's underpaid, which shows.
- **The guarantee replaces the retainer:** paid weekly, whether or not he's booked, except while he's suspended or away.

### Market value

At any week, a wrestler's market value is what he could ask for:

```
worth   = GUARANTEE_BASE × (1 + S / S_REF)^ALPHA × market × temperament
points  = (1 + S / S_REF)^BETA × temperament
market  = clamp((Prestige / PRESTIGE_REF)^A × (gate per show, last 8 weeks / GATE_REF)^B, MARKET_MIN, MARKET_MAX)
temperament = 1 + EGO_K × (Ego − 50)/50 + BIZ_K × (Business Sense − 50)/50 − LOYAL_K × (Loyalty − 50)/50, and a small personal draw
```

- **Star Power** carries most of the spread. The starting targets: about $40 a week for a green prospect, $250–350 for the territory's top star in year 1, so guarantees spread 6–8× from bottom to top.
- **The market** is the promotion's success: its Prestige, and its gate per show over the last eight weeks. It's the same for everyone on the roster. It's 1.0 for a typical year-one promotion, and moves within limits such as 0.8 to 2.0.
- **Temperament** comes from the hidden traits that already exist. Ego and Business Sense ask for more; Loyalty asks for less. A small personal draw means two wrestlers alike on paper don't ask for exactly the same.
- **Division is never an input.** A woman's worth follows her Star Power, her temperament and the market, exactly as a man's does (D143).
- **The numbers are calibrated, not fixed here.** The harness gates below decide them.

### Signing

- **Every signing gets a deal at his worth.** That covers a hire from the talent pool, a draft pick, and the roster a world is generated with.
- **Initial deals are staggered.** A generated roster or a draft would otherwise all renew at once. Their first deals end at different weeks, spread evenly through the next 52 by roster order. In *Road to December*, the inherited roster's deals end across the coming year, so two to four renewals fall in the scenario's twelve weeks.
- **The sandbox's allowance is unchanged.** It's still a rule for the opening (D135); now the draft also shows what each pick will cost a week.

### Renewal

At the start of the week his deal ends, the wrestler asks for his current worth and points, and never less than he has now.

The owner has three choices:
- **Accept:** a new 52-week deal at his ask.
- **Counter:** a new deal partway between what he has and what he asks (for example, half the gap). He takes it with a probability that rises with his Promoter Loyalty and his Loyalty trait, and falls with the size of the gap. If he turns it down, he leaves at the end of the week.
- **Let him go:** he leaves at the end of the week. The inbox says where he went.

**When delegated, and in stock worlds,** the AI owner decides by archetype:
- the Money Man counters anyone whose value per dollar is below the roster's median;
- the Old-Schooler accepts for anyone above the card's middle;
- the others accept when the projected payroll stays inside a share of trailing revenue.

**Any time before renewal,** the owner can tear up a deal and re-sign him at his current ask for a fresh 52 weeks. This is how to keep a rising star from feeling underpaid.

### An underpaid wrestler

His **underpay** is how far his current worth is above his guarantee: `u = max(0, ln(worth / guarantee))`.

- **Promoter Loyalty:** the pay-rank term in the weekly update (`+0.05 × (rank − 0.5)`) becomes `−UNDERPAY_PL_K × u`, a steady pull for as long as he's underpaid.
- **Departures:** the bottom-quartile multiplier (×1.5) becomes `× exp(UNDERPAY_DEPART_K × u)`, capped. A wrestler paid at his worth is no more likely to leave than he is today.
- **The departure names its cause.** When an underpaid wrestler leaves, he jumped to one of the outside offices the world already knows (`OutsideContact`), "for better money". Other departures read as they do today.

### What the player sees

What's shown follows the difficulty level, as with the other projections (D128 H3):
- **The roster:** each wrestler's guarantee, points and the week his deal ends, and a mark when he's underpaid. Easy shows his worth; Normal shows a range; Hard shows only the mark.
- **The inbox:** a renewal item four weeks before the deal ends, then the decision in the week it ends. It shows his ask, what he has now, what he drew lately, and the three choices. A counter shows the chance he takes it, the same way on each level.
- **Signing:** his ask, before you sign him.
- **The Books:** payroll split into guarantees and payoffs, with this year beside last.
- **The year-end review:** the payroll's growth, renewals won and lost, and who jumped.
- **Re-sign early:** on his row in the roster.

## Saves and versions

- **A new economy version.** A world without an `economy` field is the legacy economy: every existing save, and the legacy regression, keep their hashes and replay exactly.
- **New starts write `economy: { version: 1 }`.** Each wrestler's deal is a new optional field on his state. The draft's record of how the save began (D153) gains the economy version.
- **The new numbers live in an engine table** (`PAYROLL`, like `DRAFT`), versioned with the economy, not in the pinned constants. Moving them would otherwise change every save's constants hash (I154 did the same for the draft).
- **The personal draw comes from the `talent` stream at signing, only in version-1 worlds,** so legacy worlds draw exactly as before. Whether that is enough, or the deal needs a new named stream, is for the build to decide. A new stream may only be added to version-1 worlds.

## Calibration gates

The office plays each seed, paired against the legacy economy on the same seed (a `sim pay` harness, beside `sim draft`):

- **Year one costs the same.** On the stock world, year-one talent cost (guarantees plus payoffs) is within ±5% of the legacy economy's. Today's fold rates were tuned on it.
- **The spread.** Among wrestlers booked at least half the nights, the top earner makes at least 3× the median (today 2.0–2.6×). The top guarantee is 6–8× the bottom.
- **Growth with success.** For promotions whose Prestige doubles by year 5, the median guarantee is at least 1.5× year one's, and talent's share of revenue is 50–58% by then. Median final cash after 30 years falls well below today's $1.40M; the band is to be set after the first run.
- **Folds stay in their bands:**
  - weak owners: ≤ 10% fold in years 1–2, 20–50% in years 3–15 (D112);
  - competent owners survive 30 years (§11.2);
  - the sandbox's gates (D135): ≤ 2% folds in the first year, median closing cash ≥ $100,000, 10th-percentile lowest cash ≥ $25,000.
- **Departures.** The total departure rate is within ±20% of today's. Of the departures, the share that were jumps for money is reported, and so is how often the AI owner's renewals succeed.
- ***Road to December* still plays as it does.** Its victory terms are checked on the acceptance replay and the scenario harness, since renewals now cost money inside its twelve weeks.

## The build, in steps

1. **Deals and worth (engine).**
   - The `economy` version, `Deal` on the wrestler, `worth`, and the `PAYROLL` table.
   - Guarantees replace the retainer and points enter the split; deals are made at every signing, with staggered first deals.
   - Unit and registry entries; the legacy regression; the `sim pay` harness with its first calibration pass.
2. **Renewals and jumps (engine).**
   - Renewal at the end of a deal: the ask, accept, counter and let go, and re-signing early.
   - The AI owner's policy by archetype, and the player's decision hooks.
   - Underpay in Promoter Loyalty and departures, with the jump's destination.
   - The harness's gates, tuned to pass.
3. **The page.**
   - The roster's pay columns, the renewal in the inbox, the ask at signing, the Books' payroll and the year review, each at the right difficulty level.
   - The draft shows each pick's weekly cost.
   - Browser checks.
4. **Review.** A Codex packet with the harness report, the paired legacy runs and screenshots.

## Left for later

- Poaching by name: an outside office makes an offer for one of your wrestlers, and you can counter it (design doc §18). The jump in step 2 is its first half.
- Multi-year deals, and stars' "guarantee or percentage, whichever is more" terms.
- Holdouts: a star refusing dates until he's paid, through the refusal rules.
- The owner's Negotiation in renewals. Today it moves the gate share and the retainer; it could move the counter's chance instead.
- The lean start (D153) as a payroll start: cheaper deals in smaller halls.
