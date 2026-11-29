# Payoff — M1a Overrides (v27)

*v1 2026-11-27 (O1–O16); v2 2026-11-28 (O17–O22); v3 2026-11-28 (O23–O30); v4 2026-11-28 (O31–O35); v5 2026-11-28 (O36–O43); v6 2026-11-28 (O44–O47); v7 2026-11-28 (O48–O55; O30's interim clause lapsed); v8 2026-11-28 (O56–O64); v9 2026-11-28 (O65–O70); v10 2026-11-28 (O71–O75); v11 2026-11-28 (O76–O78); v12 2026-11-28 (O79–O82); v13 2026-11-28 (O83, tuning); v14 2026-11-28 (O84, tuning); v15 2026-11-28 (O85, tuning); v16 2026-11-28 (O86, tuning); v17 2026-11-28 (O87, tuning; O78 floors re-measured); v18 2026-11-28 (O88–O90, the Codex design audit); v19 2026-11-28 (O91–O94, the owner prototype's three-channel incident); v20 2026-11-28 (O95–O97, the owner-prototype review; O92's truth line replaced by O95); v21 2026-11-28 (O98, the tentpole peak; O63's tentpole allocation replaced); v22 2026-11-28 (O100, the December booking fixes after Codex's tentpole review); v23 2026-11-29 (O101–O102, the calibration misses); v24 2026-11-29 (O101–O102 softened, D108); v25 2026-11-29 (O103, the December event budget and promotion reputation; O98's flat lift replaced); v26 2026-11-29 (O104, the 0.11.0 review fixes; amends O101–O103); v27 2026-11-29 (O105, a show's running time). The designer's confirmed rulings for M1a, stated as the rules to implement.*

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


## Generation and the starting world (v3)

**O23. Grade noise on entry (D25).** In spec §2.3 every number gets its own independent N(0, 5) draw: each grade's ceiling and start separately, and the Longevity, Promoter Loyalty and Do Business starts. Face and Heel starts are 0.5 × the base (pre-noise) ceiling. Veterans' Do Business is 70 + N(0, 8) instead.

**O24. Trait rule order (D26).** Ceiling c ~ the source's distribution, clamped to [0, 100]; start = max(5, c − U(10, 40)); for "other" recruits, Athleticism and Constitution starts +10; floor = max(0, start − U(5, 15)); all clamped to [0, 100]. Wrestlers use trait starts (and ceilings) as spec §2.3 says.

**O25. Starting roster (D27).** The starting world has `STARTING_ROSTER_SIZE` = 14 veterans and an empty talent pool; arrivals begin in week 1.

**O26. Staff (D28).** Owner, booker and announcer are characters with veteran-style traits (ceilings N(55, 15)), aged U(35, 60), with U(2, 20) years in the business; the owner archetype is uniform over the four. **Staff grades (§2.4) read trait ceilings**, and so does the "competent owner" test (Business Sense ≥ 50, spec §12).

**O27. Towns (D29).** Every world uses the same loop: A 400k pop / 4,000 seats, B 150k / 2,500, C 90k / 1,800, D 50k / 1,200, E 20k / 600.

**O28. Veteran fast-forward (D30).** Grades are derived at entry age (entry age U(18, 24); years worked = current age − entry age) and developed weekly through the years worked: 5 matches against grade-50 opponents with the §6.1 drivers and `core.dynamic_update` (σ 0.3), Physicality ceiling aging (O8), and +0.06 × Charisma/100 per match on the active alignment grade (inactive unchanged). No §6.2 payoffs or Star Making. Longevity is not fast-forwarded; its age term uses current age.

**O29. Debut alignment band (D31).** Each debut takes the side with the higher announcer estimate (ties toward 50/50). A batch outside 40–60% faces flips its smallest-margin wrestlers from the majority side until inside. A single debut that would breach the band takes the other side.

**O30. Veteran card rank (D32).** Card rank for O9 = mean of Physicality, Persona, Storytelling and the active alignment grade; percentile = rank / (n − 1). (The interim "0 Star Power until step 7" lapsed when step 7 built the O9 warm-up.)


## Relationships (v4)

**O31. Relationships begin at shared employment (D33).** Every pair of people employed by the same promotion (roster and staff) has a relationship from the week they first work together; the starting world creates all of them at week 0. Heat and cooperation memory exist only for wrestler pairs. *Settles spec §3.1 vs design doc §4.*

**O32. Starting Affinity (D34).** One draw sets both directions' starting Affinity (spec §3.1's A_ij); they diverge afterward. Charisma and Ego enter as wrestlers' trait starts and staff's trait ceilings.

**O33. Programs (D35).** A pair's program starts the first week they work together with none running, adds a week for each week they keep working together, and ends at a planned blowoff or after one week apart. A planned blowoff is a match the booker flags `blowoff`, allowed only on big-show and tentpole cards. A program loses E −0.4 in each week after `MAX_RUN`.

**O34. Blowoff weeks (D36).** The week's chapter averages all the pair's matches that week, blowoff included; then only the blowoff spend applies. Without a blowoff, the loop spend uses the mean stars and mean finish factor of the pair's matches (non-blowoff big-show matches included).

**O35. Heat update order and scope (D37).** For a pair that worked: program week → buildup → spend → staleness → same-town repeats → clamp E ≥ 0. For a pair apart: E × 0.95. Only relationships between current employees update or drift; the rest freeze.


## The match (v5)

**O36. Slot timing and position multiplier (D38).** t_opt by slot: opener 8, 5th 10.4, 4th 12.8, 3rd 15.2, semi 17.6, main 20 minutes. Position multiplier: opener 0.95, 5th and 4th 0.98 ("lower"), 3rd 1.00 ("middle"), semi 1.05, main 1.10. *Settles spec §4.6.*

**O37. Production dial (D39).** f_prod = (1 + 0.08 × (p_m × N − 1)) × dial (0.95 / 1.00 / 1.05), clamped to [0.9, 1.25]. *Settles spec §4.6's placement of the dial.*

**O38. Allocation after a drop (D40).** If a match is dropped mid-week, a default allocation is recomputed from slot weights on the smaller card; a booker's custom allocation is rescaled over the surviving matches so each resource sums to 1 again.

**O39. Individual execution skill (D41).** In spec §4.10, s_i = 0.8 × Storytelling_i/100 + 0.2 × MatchMaking_booker/100.

**O40. The announcer's estimates; observation (D42).** The announcer's call/sell decision uses his own estimates (§1.6) of each wrestler's Physicality, Storytelling and Persona, with skill Framing/100. In M1a every observer sees every match the promotion runs: n_obs grows by each wrestler's matches worked, counted at end of week.

**O41. Unfocused matches (D43).** With f_m = 0 the booth multiplier is 0.95, but the announcer still chooses call or sell, and sells still count for plug value and promoter Affinity.

**O42. Segments (D44).** A segment features a wrestler (and optionally a target) booked in a match on the same card. It runs before that night's matches when they are on tonight's card, adds to the pair's heat chapter once that week, and earns no extra pay.

**O43. Blown-finish shocks (D45).** The no contest and 2.0★ cap are applied on the night. The Affinity shocks (victim toward offender −20, both ways if both competed; booker and owner toward each offender −25) and the offender's Do Business −35 are applied at end of week, in match order, after that match's §3.3 Affinity change.


## The economy (v6)

**O44. Advertised matches (D46).** In spec §5.2, appeal_show sums the three highest-appeal matches on the night's card.

**O45. Plug value (D47).** In spec §5.4, plug_value uses the sells and phases called at that town's show.

**O46. Buzz from a show (D48).** avg_stars_town_week is the mean unrounded stars of the matches at the town's show, no contests included at their capped stars. Occupancy is that show's attendance / capacity. Finish crowd costs are summed over the show's matches. A town without a show this week only decays.

**O47. Buzz, then popularity (D49).** Each week each town updates buzz first, then popularity from the new buzz, in loop order.


## Ratings over time (v7)

**O48. Weekly development for everyone (D50).** Every roster wrestler gets one `core.dynamic_update` per grade each week (σ 0.3), whether or not he worked; the Physicality ceiling ages first (O8). The active alignment grade gets +0.06 × Charisma/100 per match; the inactive alignment grade is unchanged.

**O49. Star Making (D51).** In matches whose announcer-focus share is at least the average (1/N), the wrestler's Persona development drivers for that match are multiplied by 1 + 0.10 × StarMaking/100. *Settles spec §8.*

**O50. Workload for injuries (D52).** "nights_last_4_weeks" counts nights worked in the previous four completed weeks, frozen at the start of the week. Starting-world veterans begin with 5 nights in each of those weeks; later recruits begin with 0.

**O51. Segment exposure weight (D53).** A segment's w_pos for Star Power exposure (§4.11) is the w_pos of the wrestler's match on the same card that night.

**O52. Pay rank (D54).** In spec §6.6, pay_rank_percentile ranks this week's payoffs plus retainer among the roster, from 0 (lowest) to 1 (highest), ties sharing their mean rank. "Not booked" means on neither of the week's locked cards (suspension excluded).

**O53. Prestige inputs (D55).** In spec §6.7: attendance_week is all the week's shows; avg_stars_week is the mean unrounded stars of all the week's rated matches; buzz_avg is the towns' mean buzz after this week's update. Prestige updates after buzz and popularity, before the weekly settlement.

**O54. One weekly Persona update (D56).** The §6.1 development drivers, the §6.2 payoff deltas and the §4.11 segment bonus (+0.04 × Charisma/100 per segment) are summed and applied in one weekly Persona update.

**O55. The veteran warm-up (D57).** typical_weekly_gain (O9) is measured by `VETERAN_WARMUP_WEEKS` (8) discarded weeks of the generated world on streams derived from the seed under separate names. It uses the real match model, draw and injuries, booked by card rank (faces vs heels, best pair on top, clean finishes, optimal lengths), and is the main-event pair's mean weekly performance gain, transfers excluded.

---

## The AI (v8)

**O56. Owner pricing (D58).** In the first week of each calendar month from month 2, with at least 4 weeks of books (the world keeps the last 8 weeks, `HISTORY_WEEKS`), the owner hill-climbs: split the loop shows (newest first) into the run at the current price and the run before it at the previous price; contribution per loop show = gate + concessions − payoff pool − rent. If the current price did at least as well, move PRICE_STEP further the same way; otherwise return to the previous price. With no earlier price in the books, probe +PRICE_STEP if loop occupancy ≥ 75%, else −PRICE_STEP. Never below PRICE_FLOOR. Dials stay normal.

**O57. Owner value per cost (D59).** value_i = trailing 4-week mean weekly (gate + concessions) × (SP_i + 1) / Σ_roster (SP + 1); cost_i = trailing 4-week mean weekly retainer + payoffs paid to i (from the books, floor 1¢). The release candidate is the lowest value/cost among active wrestlers; ties by ID.

**O58. Owner roster moves (D60).** buffer = buffer weeks × trailing 4-week mean weekly outflow (Old-Schooler 12, Money Man 4, Showman 8, Expansionist 8); forecast cash = cash + 4 × trailing mean weekly net. Release (O57) when cash < buffer **and** the trailing mean weekly net < 0, while more than 2 × MIN_CARD_MATCHES are active. Otherwise hire the pool prospect with the best estimated Physicality + Storytelling + Persona when the active roster < ROSTER_TARGET (12; Expansionist 14) and forecast > buffer. At most one roster move a week; none with fewer than 4 weeks of books. Released wrestlers leave the territory. Owner decisions run at the start of the week, after retirements and before booking.

**O59. Booker programs (D61).** The booker's programs are the running pairs (spec §3.2 program set) among available wrestlers, hottest estimated Heat first, at most PROGRAMS_MAX, nobody in two; a program at MAX_RUN or beyond is kept only if it blows off this week (O61). If fewer than PROGRAMS_MIN remain, he starts disjoint opposite-alignment pairs ranked by estimated match value (O60) × estimated heat Base. The booker keeps no memory between weeks.

**O60. Booker card building (D62).** Estimated match value = mean of the four Q_base phases from his estimated grades × ALIGN_MULT (estimated Face/Heel) × heat_mult(estimated Heat), × exp(σ_f × z) with σ_f = 0.25 × (1.1 − CrowdReading/100), one `ai` normal per roster pair in sorted order each week. Estimated Heat = B̂^E: the exponent E is observable. Programs first, then fill to MAX_CARD_MATCHES with the best remaining pairs, opposite alignments before same-alignment. Order: ascending value × estimated Heat (× 1.5 for programs); the highest is the main event. The big card uses the loop card's pairings.

**O61. Finishes, lengths, blowoffs (D63).** On a big or tentpole card, a program that has run ≥ BLOWOFF_MIN_WEEKS (4) blows off: clean finish. Other program matches get DQ in the main event, dirty elsewhere; non-program matches are clean. Minutes: round(t_opt) of the slot on the loop; +5 on big cards; +3 more for a blowoff main event.

**O62. Winners (D64).** The better prospect (estimated Persona + Storytelling) is booked to win. Outside a blowoff, a top-3 Star Power wrestler never loses a clean finish (the winner is swapped). In a significant match (loop main event; every big-show and tentpole match), if the loser's Do Business < 40, swap the winner unless the new loser is a protected star in a clean non-blowoff or also has Do Business < 40; otherwise the finish becomes a DQ.

**O63. Segments and tentpole allocation (D65).** Each building program (not blowing off) gets one segment on the loop card: the heel speaks, aimed at the face (same alignment: the higher estimated Persona speaks). Big cards have no segments. Allocation is the §4.7 default, except on the tentpole card: programs with estimated Heat ≥ HOT_HEAT (1.3) get all focus, production and hype (one: 100%; two hottest: 60/40).

**O64. Substitutes (D66).** Within each O4 fallback tier, the booker picks the candidate with the highest estimated match value (O60, without noise) against the remaining opponent; ties by ID; no draw.

## Refusals and recovery (v9)

**O65. Change the finish (D67).** A booked clean or dirty loss becomes a DQ loss for the refuser; a booked DQ loss becomes a DQ win for him. A planned blowoff is called off (the program continues). Other effects per spec §4.12.

**O66. When a called bluff is decided (D68).** When the bluff is called, one `refusal` float picks the night it is decided, uniformly over the card's nights that week. On that night (or, if he isn't in the match that night, his next night in it) the double-cross formula decides his finish (1 normal, 1 float). Doing business holds for the week; on every other night the match runs normally.

**O67. Making it right (D69).** Always the free return show, charged in the weekly settlement (`make_it_right`, by town) and not simulated as a show: rent's base (no gate) + that night's travel + production. Popularity +5 in that town; declining −8. When the offender is fired, it is free (+5, no charge).

**O68. Owner refusal responses (D70).** Old-Schooler: call the bluff if Do Business ≥ 50, else threaten. Money Man: pay if the payoff ≤ `MONEY_MAN_PAYOFF_GATE_SHARE` (0.10) × the card's expected gate this week (trailing 4-week mean gate per show × the card's shows this week), else call the bluff. Showman: change the finish. Expansionist: call the bluff. Do Business is the public record. Trailing pay is the mean weekly retainer + payoffs over the last 4 weeks of books (the retainer when there are none); with no books the expected gate is 0.

**O69. Owner recovery (D71).** Old-Schooler: fire an offender with Do Business < 40, else suspend 4 weeks; make it right. Money Man: suspend 2 weeks; make it right only if the town's population ≥ the loop's median. Showman: story angle (with a victim) + make it right. Expansionist: suspend 2 weeks + make it right. No suspension or firing that would leave fewer than 2 × MIN_CARD_MATCHES available; then the story angle instead (with a victim). Lengths are clamped to [SUSPENSION_WEEKS_MIN, SUSPENSION_WEEKS_MAX] = [2, 8].

**O70. Recovery mechanics (D72).** Recovery is decided right after the night of every blown finish (called bluff, unannounced or mutual; mutual has no victim and no story angle). A suspension of N weeks covers the rest of that week plus N full weeks; its Promoter Loyalty change applies at once and its Do Business change joins the week's other DB events, applied after the per-match updates and blown-finish shocks (with doing business +3 and firing −20). A story angle sets the offender–victim pair's storyAngleWeeksLeft to STORY_ANGLE_WEEKS (8) after that week's drift. Firing: released from the next night, Star Power × 0.6 after the week's Star Power update, Promoter Loyalty 0 at once; he leaves the territory. Precedent has no floor. The refusal check uses the wrestler's true Do Business, Ego and Promoter Loyalty plus p_i + the roster-wide precedent; all draws are on `refusal` in the order of DECISIONS I67 (plus O66's night draw).

## Talent flow (v10)

**O71. Timing and stream (D73).** Start of week, in order: retirements, departures rolled last week, suspension countdowns, arrivals, unsigned expiries, owner decisions (the owner may sign a prospect the week he arrives). Arrivals: Poisson(ARRIVAL_SCHOOL_RATE) school graduates, then Poisson(ARRIVAL_OTHER_RATE) "other" recruits, one float each by inversion. Departures: rolled at the end of the week after the Promoter Loyalty update, one float per roster wrestler in ID order (skipped for a pending retirement), effective at the start of next week; a pending retirement takes precedence. All on the `talent` stream.

**O72. A new prospect (D74).** Generated per spec §2.2–2.3 (rookie: Star Power 0, Do Business 70 + N(0, 5), precedent 0, no matches, recentNights all 0), status `prospect` in the pool. The announcer assigns his debut alignment on arrival from his own estimates, balanced against the current roster (§7.3, 40–60% faces). Names from the existing name lists until the naming generator is approved; names stay unique across the world, archive included. A prospect unsigned after UNSIGNED_WEEKS (8) leaves at the start of the following week (status `unsigned`).

**O73. Departure inputs (D75).** Bottom-quartile pay: this week's pay rank ≤ 0.25 (O52). Unbooked streak: consecutive weeks on neither locked card; suspension weeks neither count nor reset it; the indicator is streak ≥ 3. Suspended wrestlers may depart. P is capped at 1.

**O74. Roster shortage (D76).** With fewer than 2 × MIN_CARD_MATCHES available at booking, a card below MIN_CARD_MATCHES is legal (same-alignment matches allowed) and logged as a roster shortage; with 2 × MIN_CARD_MATCHES or more available it remains an error. A card with no match cancels that card's shows for the week: no attendance, gate or show costs (rent, travel, production, payoffs); weekly costs are charged and towns without a show decay as usual.

**O75. World size (D77).** Prospects who leave unsigned move from `characters` and `wrestlers` to the append-only `World.pastProspects` (character, final state, arrival and departure weeks). Estimate records about anyone who has left the territory (as target, or either side of a pair target) are dropped at the end of the week they leave. Outcomes are unchanged.

## Scoring (v11)

**O76. Baseline (D78).** With no pre-simulated history, each character's first counted year (O77) is X_0 and scoring begins with the next. The starting world's year-1 peak is to be removed by calibrating the starting world (step 13), not by changing this rule.

**O77. Counted years (D79).** Calendar years, closed at week 52 (`YearRecord`). Staff count every 52-week year plus the year of a fold; a shorter first year (a run started mid-year) is not counted. A wrestler counts only calendar years he ended every week of on the roster. Metrics: owner = the year's Δcash (cents); booker = Organization Prestige at the year's end; announcer = Σ starsRaw × attendance/1000 over rated matches (no contests at their capped stars); wrestler = Σ perf × attendance/1000 over his matches (segments excluded).

**O78. FLOOR (D80).** Per-metric constants set to 5% of the standard scenario's median (12 worlds × 30 years, all counted years pooled): first `SCORE_FLOOR_PROFIT` $6,860, `SCORE_FLOOR_PRESTIGE` 44.1, `SCORE_FLOOR_ANNOUNCER` 90.5, `SCORE_FLOOR_WRESTLER` 3.84; re-measured in calibration. Re-measured after tuning T1–T5 (100 seeds × 30 years): $9,600, 161, 224, 7.52.

## Calibration metric definitions (v12)

**O79. Pass bands (D81).** "A few refusals per year": 1–6 per territory-year. "≈ 15%" "other" recruits reaching the top quartile: 10–20%. Heat lift "≈ +25% / +45%": within ±10 / ±15 points. Popularity "within 35–75": ≥ 80% of town-years. "Most" competent owners survive: > 50%. Weak owners "can fold in 5–15 years": at least one does. "E drops ≥ 50%": ≥ 95% of blowoffs.

**O80. Career cohorts (D82).** A career starts at signing; starting veterans are excluded from career length. Career to retirement: Kaplan–Meier with retirement as the event and departures, releases, folds and active careers censored; career to any exit and exits by kind are reported alongside. Top-quartile Star Power: in the top quarter of the active roster (and > 0) at any week's end.

**O81. Heat targets (D83).** Lift from each planned blowoff's start-of-week Heat (heat_mult − 1; Heat^HEAT_APPEAL_EXP − 1), comparison set B ∈ [1.08, 1.12]. Drop: the share of the week's built-up E the blowoff spends (`reset`).

**O82. Elite and concentrated (D84).** Elite: top decile of pre-show Prestige among seeds that year, year ≥ 5 (also the elite cut for concentration). Concentrated: a big or tentpole card whose main event got ≥ 80% of the focus share.

## Tuning (v13)

**O83. Finish crowd costs and town popularity reversion (T1).** The §4.8 finish crowd costs become `FINISH_COST_DIRTY` = 0.003 (spec 0.015) and `FINISH_COST_DQ` = 0.006 (spec 0.03); the no contest's 0.10 is unchanged. The §5.8 reversion becomes `POP_REVERSION` = 0.02 per week (spec 0.005). The other buzz and popularity terms keep their spec values, now named constants (`BUZZ_RETENTION`, `BUZZ_STARS_WEIGHT`, `BUZZ_STARS_PIVOT`, `FINISH_COST_NO_CONTEST`, `PLUG_VALUE`, `POP_BUZZ_WEIGHT`, `POP_NOISE`).

**O84. Injuries, wear and departures (T2).** `INJ_P` = 0.00025 (spec 0.0005), `WEAR_PER_NIGHT` = 0.0015 (spec 0.003), `DEPART_BASE` = 0.001 (spec 0.002). The formulas are unchanged.

**O85. The star curve (T3).** `STAR_MID` = 0.68 (spec 0.58), `STAR_WIDTH` = 0.4 (spec 0.1). The §4.8 formula is unchanged: starsRaw = clamp(5.3 / (1 + exp(−(M_out − STAR_MID)/STAR_WIDTH)), 0, 5). At M_out = 0 a match now rates about 0.82★.

**O86. Do Business, refusals and double-crosses (T4).** `DB_RATE` = 0.001 (spec 0.01: §6.3's per-match rate), `REFUSAL_R0` = −3.75 (spec −6), `DOUBLE_CROSS_D0` = −0.5 (spec −1.5). `DB_FINISH_MULT` keeps the spec's 10×. The formulas are unchanged.

**O87. Costs (T5).** Every fixed and per-show cost in §5.6 ×5: `RETAINER_WEEKLY` $75 (spec $15), `STAFF_BOOKER_WEEKLY` $750 ($150), `STAFF_ANNOUNCER_WEEKLY` $375 ($75), `OVERHEAD_WEEKLY` $500 ($100), `TRAVEL_PER_CREW` $15 ($3), `PRODUCTION_PER_SHOW` $100 ($20), `PROMOTION_SPEND_LOW/NORMAL/HIGH` $125/$375/$1,000 ($25/$75/$200), `RENT_PER_SHOW` $250 ($50; the 10% gate share is unchanged). `PROMO_BASE` ×5 with them ($375, from D13's $75) so promotion buys the same draw. Payoff percentages, concessions, prices, demand and starting cash are unchanged.

**O88. Disclosed facts (D85).** The event log is the simulation's truth. Nothing player- or character-facing (news media, the inbox, a future scouting view) reads it directly; it reads **facts** disclosed from it (`sim/disclosure.ts`). Every event records its town and show occurrence (`W<week>-<day>`). Every event type has a disclosure policy giving zero or more facts, each with an audience (public · office · involved), the people it's about, its firsthand witnesses, whether the crowd saw it, its source, whether it is presented in character, and content limited to what that audience could know. Events with no fact (refusal rolls, double-cross decisions, heat) are known to no one in the world. A match discloses its result publicly; the booked finish reaches the office only when someone broke it. One incident is reported once. Amends design doc §23 (media and inbox read facts, not the log) and brief §3.5.

**O89. Do Business as the player sees it (D86).** O68 stands for the M1a AI: Do Business is an exact 0–100 number, used by the owners' refusal responses. From the owner prototype on, the player and the AI owners see a **reliability band** (for example reliable · some doubts · trouble) plus **dated examples** they could know (from facts: "worked all three dates", "refused a finish, Town C, week 40"). The exact number stays internal, for the simulation and calibration.

**O90. Television in the starting era (D88).** Amends design doc §23: early television exists in the 1950s. A territory may start without its own TV slot while a nearby station or a syndicated show already makes outside wrestlers known in some towns, modelled as a station footprint plus an occasional billed appearance or preview. No TV business system (production, rights) until later eras. Promoter-published wrestling magazines fit the 1950s; insider newsletters that reveal booking plans to fans belong to later eras.

**O91. Outside offices, channels and the owner's inbox (D89, D90).** The world holds `CONTACT_OFFICES` fictional outside booking offices in neighbouring territories, generated with it on a new `info` RNG stream (added last, so no other stream changes). Each office has a promoter, a region and a hidden honesty ~ N(`CONTACT_HONESTY_MEAN`, `CONTACT_HONESTY_SD`) clamped to 0–100. Every starting veteran, and an "other" recruit with probability `CONTACT_TIE_P_OTHER`, is tied to one office (uniform) with its stake in him: friend (`CONTACT_STAKE_FRIEND`), grudge (`CONTACT_STAKE_GRUDGE`) or neutral. Channels are data (sender, audience, claims, delay, reliability, bias, framing, eras). Three exist: the town's **sports page** (public results of broken finishes, the next morning, in character), the booker's **office memo** (the planned finish and who broke it, the same night; later his finding, a deferral note, the dressing room's reaction) and the **phone call** (an outside office's account of an offender who worked for it, after the week's shows; heard by the owner only). Disclosed facts (O88) become dated inbox items on the channels that carry them; the owner, player or AI, decides only from items delivered by the time he decides. Prose is rendered outside the engine (`@payoff/media`).

**O92. Reliability: the truth and the band (D90, D91).** A wrestler is truly reliable when his Do Business is at least `RELIABILITY_LINE` (50). The owner sees a band of his record, not the number (O89): trouble below `RELIABILITY_BAND_LOW` (40), reliable at or above `RELIABILITY_BAND_HIGH` (60), some doubts between. An outside office's account is the truth with probability honesty/100, otherwise its stake talks (a friend says reliable, a grudge unreliable, a neutral office guesses). All of these judge the offender by his record **before** the incident (his Do Business at the start of that week), not after its −35 shock.

**O93. Having the booker look into it (D91).** Once per incident, and only after an outside office has called, the owner may defer his decision a week and have the booker look into the offender. The finding arrives at the start of the next week: the truth with probability 0.5 + 0.5 × Locker Room Management / 100, otherwise the opposite. The offender works on, undisciplined, in the meantime. Consequences follow the truth, not the story: firing a truly reliable wrestler costs every remaining roster wrestler `UNJUST_FIRING_LOYALTY` (3) Promoter Loyalty, and the office hears the dressing room didn't like it; keeping a real repeat offender leaves his true record driving his refusals.

**O94. When the owner answers a broken finish (D92).** Amends brief §3a and O70. The owner decides his recovery at the start of the week after the incident, before his other decisions, from his inbox; a suspension then starts with that whole week and lasts exactly its length; make-it-right's cost and its ±popularity land in that week. The AI owners: the Old-Schooler fires every offender he believes unreliable (the booker's finding if he has one; otherwise trouble → yes, reliable → no, some doubts → the outside account, none → no) and suspends the rest 4 weeks; when an outside account conflicts with the band or settles a doubtful one, he first has the booker look into it. The other archetypes are unchanged (O69). Without an outside call, every owner decides exactly as under O69.

**O95. Reliability is a hidden disposition, and the owner weighs evidence (D93).** Replaces O92's truth line and O94's belief rule. A wrestler's truth is his **trouble score**: the persistent part of the refusal logit (§4.12) at the start of the incident's week, 2.5 × (50 − DB)/50 + 1.5 × (Ego − 50)/50 − 1.0 × (Promoter Loyalty − 50)/50. He is truly reliable when it is at most `RELIABILITY_TROUBLE_LINE` (0). His record's band (O89, O92) is evidence, never proof. The outside account and the booker's finding are drawn against this truth. The owner's belief that an offender is reliable starts from a prior by band (`OWNER_PRIOR_RELIABLE_HIGH` 0.85, `_DOUBTS` 0.5, `_LOW` 0.15). Each report multiplies the odds by a/(1−a) if it says reliable, or (1−a)/a if not, with a = `OWNER_ASSUMED_OFFICE_ACCURACY` (0.7) for an office he has no history with, and his booker's known accuracy (0.5 + 0.5 × Locker Room Management/100) for a finding. No source simply overrides another. He believes an offender unreliable below 0.5. The Old-Schooler fires when he believes every offender unreliable. He has the booker look into it only when a finding could change that call.

**O96. The dressing room reacts to what it believes (D94).** When the owner fires an offender, each remaining wrestler calls it a raw deal with probability (truly reliable ? `LOCKER_ROOM_READ` : 1 − `LOCKER_ROOM_READ`) + `LOCKER_ROOM_AFFINITY_SWAY` × his Affinity with the fired man/100, clamped to 0.02–0.98. That is one `info` float each, in roster order. The office hears "a lot of the boys think he got a raw deal" when at least half say so. The loyalty cost (O93) still follows the truth, whatever the room says.

**O97. Cases, sanctions and who may know what (Codex review of the owner prototype).**
- *Decision requests:* each names its case (the match occurrence) and phase (first, or after the finding). The same request goes to the AI owner and the player, with roster availability.
- *Suspensions:* overlapping suspensions keep the later return date. Only active offenders count against the card's depth when the owner considers sidelining them.
- *Offenders who leave:* if every offender has left before the decision, the personnel side closes (`closed: offenders_gone`) and the owner still answers the town.
- *Folds:* a fold closes every open case (`case_closed`, reason fold).
- *Who may know what:* office facts name the staff roles that may know them (the books are the owner's; personnel and discipline the owner's and booker's; in-ring matters everyone's). Private facts name their exact recipients, separate from witnesses and the speaker. Public facts say whether they were observed or announced; attendance reaches the public as an announced count.
- *Inbox items:* each delivery has its own ID, a numeric sequence, separate occurrence, publication and delivery times, a reserved correction reference, and the names as published. The stored inbox and every view use one delivery order.
- *The O9 warm-up:* it runs without refusals, so no incident (or its handling) reaches the starting world.

**O98. The tentpole peak (D95, T6).** Replaces O63's tentpole allocation and amends O61 and spec §11.2's perfect-card target.
- *The booker builds to December:* on the big shows of the `TENTPOLE_BUILD_MONTHS` (2) months before the tentpole (October and November), programs don't blow off; they get the program finishes (DQ in the main event, dirty elsewhere) and are saved for the tentpole.
- *The split:* at the tentpole, the main event and the semi-final (his two best-valued matches) split the focus, production and hype 50/50.
- *The occasion:* the tentpole lifts its matches' quality ×`TENTPOLE_OCCASION_MULT` (1.3), for the big-night crowd and the extra production budget the spec allows (§5).
- *The target:* the peak becomes **a 5★ match at 20–35% of elite tentpoles** (under 5% for ordinary ones). The perfect card (two 5★ on one card) is reported as a rare legend, not targeted. Ordinary promotions' perfect cards stay under 2%.

**O100. The December booking, corrected (Codex review of 0.7.0).** Amends O98 and O61.
- *Saving feuds:* on the build months' big shows, the booker saves at most `TENTPOLE_SAVED_FEUDS` (2) of the hottest feuds due a blowoff whose program weeks at the tentpole stay within MAX_RUN. They keep their loop promos. Every other due feud blows off on schedule.
- *Lengths:* every match is booked at most ⌊10 + 25 × the pair's mean *estimated* Physicality/100⌋ minutes, the stamina the booker believes they have (§4.6).
- *Events:* events record their phase in the week.
- *Inbox:* items are published when their channel creates them.
- *Requests:* recovery requests carry their legal actions, and illegal plans are refused.

**O101. Rosters, booms and aging (D101, T8).**
- *Roster floor:* an AI owner keeps at least `ROSTER_FLOOR` (10) active wrestlers. He hires the best prospect below it whatever his cash, and never releases down to it.
- *Booms:* an "other" recruit is a boom with probability `OTHER_BOOM_P` (0.08, spec 0.15), ceilings drawn around `OTHER_BOOM_MEAN` (78).
- *Aging:* past `AGE_ACCEL_FROM` (32, spec 30), aging wears Longevity at `AGE_ACCEL` × (age − 32)^1.5 a week (0.0009, spec 0.0015; softened by D108).
- *Wear:* `WEAR_PER_NIGHT` 0.0008 (T2's 0.0015).
- *Occupancy:* the fixed-price occupancy test is reported, not targeted; owner-priced occupancy is the target.

**O102. Owner skill on the books, and a leaner economy (D107, T8).**
- *The skill factor:* every skill-moved cost uses × (1 + k × (`OWNER_SKILL_PIVOT` − skill)/100), clamped to 0.5–2, with pivot 60.
- *Negotiation* moves the talent's share of the gate (`NEGOTIATION_PAYOFF_K` 0.8, softened by D108) and retainers (`NEGOTIATION_COST_K` 1.5).
- *Financial Mgmt* moves travel and overhead (`FINANCE_COST_K` 1.5).
- *The talent's share of the gate:* 46/51/56% by archetype (spec 30/35/40%).
- *Starting cash:* $100,000 (spec $10,000).
- *Result:* most weak owners survive launch and bleed slowly; the unlucky fold in years 3–15. A competent owner usually survives (D108).

**O103. The December event budget and promotion reputation (D98, D109).**
- *Commitment:* in the first week of the build window (week 40) the owner may commit one budget for this year's tentpole, split into production and promotion. It is paid at once (ledger `event_budget`) and may not exceed the cash on hand.
- *Production:* the tentpole's matches are lifted × (1 + (`TENTPOLE_OCCASION_MULT` − 1) × (1 − e^(−production/`EVENT_PROD_SCALE`))). No budget, no lift. This replaces O98's flat × 1.3.
- *Promotion:* `EVENT_PROMO_NIGHT_SHARE` of it is added to the tentpole's promotion spend in the show's appeal. The rest is spread evenly over the build weeks (weeks 40–50); each week adds `EVENT_BUZZ_K` × ln(1 + weekly/`PROMO_BASE`) × trust to the tentpole town's buzz.
- *AI owners:* budget = `EVENT_SPEND_SHARE`[archetype] × spare cash (cash above the buffer): 1.6% Old-Schooler, 0.65% Money Man, 2.4% Showman, 1.3% Expansionist. It is split by `EVENT_PROD_SHARE`[archetype] (75/50/40/50% production). Rich promotions go bigger (T9).
- *The peak target (D111):* a 5★ match at 10–25% of elite tentpoles, under 5% for ordinary ones (replacing O98's 20–35%).
- *Promotion reputation:* every town has a reputation on 0–100, starting at 50 (letter grades on the usual scale). Each show promises `REP_PROMISE_BASE` + `REP_PROMISE_PER_LOG` × ln(1 + spend/`PROMO_BASE`) + `REP_PROMISE_CARD` × ln(advertised appeal/2) stars. The spend is the weekly dial's, plus the whole event promotion budget at the tentpole. Delivered is the mean stars of the three advertised matches. The change is `REP_K` × √(spend/`PROMO_BASE`) × gap, with a gain counting `REP_GAIN_SHARE`, and reputation reverts `REP_REVERSION` a week toward 50.
- *Effects of reputation:* trust = reputation/50 (0–2) multiplies the promotion term of the show's appeal and the build weeks' buzz; demand × (1 + `REP_CROWD` × (reputation − 50)/50).
- *Disclosure:* the commitment is an office fact; fans see only the advertising.

**O104. The 0.11.0 review fixes (D112; Codex review of engine 0.11.0).** Amends O101–O103.
- *The promise is the card as announced:* the advertised matches are the three highest-appeal matches of the locked card, priced from the week's frozen state before any substitution or drop. Delivered = their mean credited stars: as advertised, its stars; with a substitute, stars × min(1, appeal now / appeal advertised); dropped, 0★; unrated (a no contest), left out. A cancelled show's change is −`REP_K` × √(spend/`PROMO_BASE`) × `REP_CANCEL_STARS` (0.5). A cancelled tentpole's prepaid budget is lost and recorded on the `show_cancelled` event.
- *Recurring books:* the week's books carry one-time outflows (`oneTime`: the event budget) separately. The owner's buffer, forecast and losing test use outflow and net without them. Cash, the ledger and affordability still see the payment.
- *The roster floor:* below `ROSTER_FLOOR_HARD` (8) active wrestlers the AI owner always hires. Below `ROSTER_FLOOR` (10) he hires only if he isn't losing money or has `FLOOR_RUNWAY_WEEKS` (8) weeks of recurring outflow in cash. He still never releases below `ROSTER_FLOOR`.
- *The talent's share of the gate:* pool = gate × min(`PAYOFF_SHARE_CAP` (0.75), PAYOFF_PCT × the Negotiation factor). The validator requires `PAYOFF_PCT_HIGH` ≤ the cap.
- *Buzz:* the event budget's build-week buzz is added before the one clamp to [−1, 1].
- *AI budgets after a sellout:* if the promotion's last tentpole sold out, the AI keeps `EVENT_SELLOUT_PROMO_KEEP` (0.5) of its promotion share and moves the rest to production. The promotion remembers its last tentpole's crowd. To offset the extra production, `EVENT_PROD_SCALE` became $10,000 (T10).
- *Measures:* the career median and p90 come from the controlled aging test (2,000 school recruits, 5 nights a week of 12-minute matches, aging, wear and injuries only). Weak owners' folds are targeted at ≤ 10% in years 1–2 and 20–50% in years 3–15. Event-budget adoption counts years that reached the commitment week. Promise gaps are reported by show kind and spend.

**O105. A show's running time (D116).** A card's booked match minutes plus `PROMO_MINUTES` (3) per promo segment must not exceed `SHOW_MINUTES_LOOP` (100) for the loop card, or `SHOW_MINUTES_BIG` (130) for a big show or the tentpole. Card validation rejects a longer card (`sim.card.show_time`).

## Amendment to the brief's worked week (§3a)

The brief's worked week 23 must, in addition to its listed checks, assert:
- The Wednesday-injured wrestler works exactly 3 nights (Mon–Wed) and is replaced on Thursday and Friday (2 substitutions), each logged.
- The injury costs exactly 11 Longevity in total, recorded separately from that week's ordinary drift (age, wear, rest, noise, ceiling pull).
- Each town is visited once, and each booked wrestler's appearances are counted.
- Every nightly payout and the weekly settlement reconcile to the cent, and closing cash equals opening cash plus the ledger's net.
