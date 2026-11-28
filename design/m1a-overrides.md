# Payoff — M1a Overrides (v2)

*v1 2026-11-27 (O1–O16); v2 2026-11-28 (O17–O22). The designer's confirmed rulings for M1a, stated as the rules to implement.*

## Precedence

**This file > formula spec v0.3 > build brief v1.1 > design doc v0.9.**

Where an override and an earlier document disagree, the override wins. When the formula spec and build brief are next revised, these rules fold into them and this file empties. Each override cites the decision it records (`docs/DECISIONS.md`, D-numbers), which holds the options considered and the reasoning.

A new override needs the designer's confirmation and a version bump of this file.

---

## Calendar and timing

**O1. Year and months (D8).** A year is 52 weeks in 4-4-5 quarters: months of 4, 4 and 5 weeks, 12 months a year. The monthly big show is Saturday of week 4 of each month. In a 5-week month, week 5 is an ordinary loop week. December is weeks 48–52; its big show (week 51) is the annual tentpole and replaces December's ordinary big show.

**O2. Big-show weeks (D9).** The Saturday big show in Town A replaces that week's Monday Town A show. Every town sees exactly one show a week, and a wrestler booked all week works 5 nights. *Overrides spec §5.1's "+1 on big-show weeks".*

**O3. Injuries are rolled and charged on the night (D2, D15).** *Overrides spec §6.4's weekly injury term and fixes its timing within brief §3a.*
- Each match rolls the injury chance (§6.4's `P = INJ_P × (1 + nights_last_4_weeks/20) × (1.5 − Constitution/100)`) on the night it is worked, on the `longevity` stream.
- On a hit, the drop `U(4, 16)` is subtracted from Longevity **immediately and once**.
- If the drop is ≥ `INJURY_UNAVAILABLE_THRESHOLD` (8), the wrestler misses the rest of that week's nights.
- The end-of-week Longevity update has **no injury term**: `ΔL = −age_drift − wear + rest + SIGMA_L × N(0,1) − ceiling_pull`.
- If an injury takes Longevity below the retirement threshold (O11), retirement takes effect at the start of next week as usual.

**O4. Substitution (D3, D4).** Booker substitutes for unavailable wrestlers on the remaining nights with the legal-card fallback: a same-alignment match, or drop the match. A card never goes below `MIN_CARD_MATCHES` = 4. If 4 legal matches can't be filled, it is logged as a roster-shortage emergency. Substitutes do not trigger refusal checks; checks happen once, at card lock. *Overrides the brief §3a minimum of 3.*

**O5. Double-cross recovery timing (D10).** The owner decides recovery right after the night of the double-cross. A suspension or firing takes effect from the next night. *Overrides spec §0 step 6.*

**O6. Star Power within a week (D11).** Per-match Star Power gains and win/loss transfers are computed from the frozen start-of-week Star Power values and applied once, at end of week. *Overrides spec §6.5's "per match" application.*

## Generation and grade bounds

**O7. Inverted bounds at generation (D16).** When generating wrestler grades (§2.3), keep the drawn start and ceiling and set `floor = min(start − 15, ceiling)` (also min 0). A start above its ceiling is allowed; the ceiling pull (§1.4) brings it down.

**O8. Aging below the floor (D17).** After each Physicality-ceiling aging step (§2.3), set `floor = min(floor, ceiling)`. Age may push a wrestler below his old floor; the floor never holds him above what aging allows.

**O9. Veteran starting Star Power (D14a).** `typical_weekly_gain` = the average weekly Star Power gain of a main-event pair in a short warm-up run of the generated world (its own fixed seed derivation; discarded). `card_rank_percentile` = the veteran's rank among starting veterans by derived wrestler grades (0 = lowest, 1 = highest).

## Ratings, money and AI

**O10. "A 5★ match" (D1).** `starsDisplay = 5`, i.e. `starsRaw ≥ 4.875` (`FIVE_STAR_DISPLAY_THRESHOLD`).

**O11. Retirement threshold (D5).** A wrestler retires when Longevity < 100/15 (the F− band edge, 6.6667), not the literal 6.67 in spec §0, §1.1 and §6.4.

**O12. Card position in Promoter Loyalty drift (D14b).** In spec §6.6, card position runs from −1 (opener) to +1 (main event), evenly spaced by slot on that night's card, middle = 0, averaged over the week's appearances.

**O13. Payoff percentage (D12).** Old-Schooler 40%, Money Man 30%, Showman and Expansionist 35%, fixed per owner. Other M1a dials stay at normal. *Refines spec §7.1's "dials fixed at normal".*

**O14. Cents (D6).** Settlement amounts round to cents half away from zero.

**O15. Constants without values (D13).** `PROMO_VALUE` and `QUALITY_SCALE` (§4.5), `PROMO_BASE` (§5.2) and `APPEAL_SCALE` (§5.3) get provisional values derived from the spec's stated intent, each derivation recorded in `DECISIONS.md`.

**O16. RNG streams (D7).** Ten named streams: the spec's seven (talent, match, longevity, draw, ai, belief, refusal) plus `relationship` (§3.1 creation, §3.3 Affinity walk), `development` (§6.1 development noise, §6.6 Promoter Loyalty noise) and `town` (§5.8 popularity noise). Suspension effects and owner threat/payoff resolution use `refusal`; attendance noise uses `draw`.


## Cards, substitution and settlement (v2)

**O17. Card positions on short cards (D19).** The last match is the main event, the next-to-last the semi, the first the opener; the rest count down from the top as 3rd, 4th, 5th. A 5-match card: opener, 4th, 3rd, semi, main. A 4-match card: opener, 3rd, semi, main. A card that shrinks mid-week is relabeled the same way. *Settles spec §5.2 / §12 for cards under 6 matches.*

**O18. Travel crew (D20).** Crew per show = that night's wrestlers + the booker + the announcer. The owner doesn't travel. *Defines "crew member" in spec §5.6.*

**O19. Emergency cards (D21).** If a mid-week loss leaves a card unable to stay at `MIN_CARD_MATCHES`, the short card runs, flagged as an emergency card and logged once per card per week as a roster shortage. A card below the minimum at booking is illegal.

**O20. Substitutes inherit the booking (D22).** A substitute takes the slot exactly as booked, including a booked win and the finish type, and keeps it for the rest of the week while available. A match dropped for lack of a substitute stays dropped for the week. Candidates are active, available roster wrestlers not already on that night's card.

**O21. Retainers (D23).** Every roster wrestler is paid the weekly retainer except while suspended, including a wrestler sidelined by injury and one in his final week before retirement takes effect.

**O22. Whole-number attendance (D24).** `attendance = floor(min(capacity, demand × exp(0.10 × N(0,1))))`. *Settles spec §5.3's rounding.*

---

## Amendment to the brief's worked week (§3a)

The brief's worked week 23 must, in addition to its listed checks, assert:
- The Wednesday-injured wrestler works exactly 3 nights (Mon–Wed) and is replaced on Thursday and Friday (2 substitutions), each logged.
- The injury costs exactly 11 Longevity in total, recorded separately from that week's ordinary drift (age, wear, rest, noise, ceiling pull).
- Each town is visited once, and each booked wrestler's appearances are counted.
- Every nightly payout and the weekly settlement reconcile to the cent, and closing cash equals opening cash plus the ledger's net.
