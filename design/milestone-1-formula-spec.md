# ProWrestling SIM — Milestone 1 Formula Spec (v0.3)

*Companion to the Design Doc (v0.9). Defines the math for **Milestone 1: the headless world** — one local 1950s promotion running the authentic territory loop, simulated for decades with no player and no UI. The same engine code powers the owner prototype that follows it.*

*All constants are **starting values for calibration**, not final. Items marked **[CAL]** are placeholders whose purpose is to be tuned against §11. Items marked **[ASSUMPTION]** are modeling choices made in this spec without an explicit decision.*

**v0.3 changes (after concept review):** finish refusals are reliability-based and mostly backstage, with the owner's four responses and the bluff (§4.12); recovery options after a double-cross (§4.13); per-town popularity (§5.8); the in-ring finish model recalibrated so unannounced double-crosses are extremely rare (§4.4); tick order (§0); refusal-based targets replace the flat 1-in-10,000 target (§11.2).
**v0.2 changes (after two external reviews):** authentic weekly loop & worked calendar (§5); heat Base always > 1, diminishing buildup, minimum blowoff spend, staleness, stronger heat targets (§3.2); finish types with full effects (§4.8); wins/losses move Star Power (§6.5); per-show resource allocation (§4.7); exponential price demand with an interior optimum (§5.3); per-appearance pay + retainer (§5.6); score Method B (§10); payoff scaling fixed and single per-wrestler update (§6.2); Longevity exempt from the universal floor, retuned per night (§6.4); boom-or-bust drawn per person (§2.2); private memory vs. public Do Business weighting (§3.4, §6.3); defined effects for every M1 skill (§8); guards, event order and undefined terms resolved (§0, §12); staged build M1a → M1b (§13).
**Accepted from v0.1:** fixed core traits in M1; one announcer; no turns; cash below zero folds the promotion; heat added before spent.

---

## 0. Conventions & Weekly Tick

Every formula is a **registry entry** (id, inputs, output, formula, constants, tests). The engine executes the registry; the UI displays it; tests verify it.

```yaml
id: longevity.weekly_update
inputs: [L, L_start, age, nights_worked, match_minutes[], constitution, physicality, opp_competed_phases, rng.longevity]
output: L_next
constants: { AGE_BASE: 0.008, WEAR_PER_NIGHT: 0.003, INJ_P: 0.0005, SIGMA_L: 0.10 }
tests: ["Median career (school recruits, start age 20) is 14–22 years on the standard loop"]
```

**Weekly tick order** (cross-formula inputs use the previous tick's values unless stated):
1. Talent arrivals; retirements and departures from last week take effect
2. Owner AI decisions (dials monthly; talent weekly)
3. Booker AI builds the week's loop card (and the big-show card in big-show weeks)
4. **Backstage refusal checks** for wrestlers booked to lose significant matches; the owner responds (§4.12)
5. For each show night, in calendar order: draw (attendance) → segments → matches in card order → nightly settlement (gate, nightly payoffs, rent, travel, production)
6. **Recovery decisions** after any double-cross that week (§4.13)
7. Weekly aftermath: heat (one update per pair per week), Star Power, development, relationships, Do Business, beliefs, buzz, town popularity, Prestige
8. Weekly settlement: retainers, staff salaries, promotion spend, overhead; **fold check** (cash < 0 → promotion folds; logged)
9. Weekly drift: Longevity, Promoter Loyalty, Affinity reversion, precedent decay, other decay terms
10. Year-end (week 52): scoring snapshots

**Rules that apply everywhere:**
- Internal values use **unrounded** stars and ratings; rounding is for display only.
- A segment never affects a match on the same night; heat updates once per week (§3.2).
- Each shock (e.g., the blown-finish Affinity hit) is applied **once**, in the section that defines it.
- Retirement (Longevity < 6.67) takes effect **at the start of the next week**; the wrestler finishes the current week's bookings.

---

## 1. Foundations

### 1.1 Grade scale `core.grade_scale`
Internal **g ∈ [0, 100]**; normalized **x = g/100**. **15 equal letter bands (6.67 wide):** F− [0, 6.67), F, F+, D−, D, D+, C−, C, C+, B−, B, B+, A−, A, A+ [93.33, 100]. For Longevity, < 6.67 = retired from the role.

### 1.2 Standing scale `core.standing_scale`
Standing ratings (Star Power, Legendary, Reputation, Organization Prestige) are **unbounded nominal values ≥ 0** (clamped at 0). Where standing feeds another formula it enters as **ln(1 + S)**.

### 1.3 Random numbers `core.rng`
One seeded PRNG per world (e.g., xoshiro256**), split into **named streams** (talent, match, longevity, draw, ai, belief, refusal). Same seed → identical world, week for week.

### 1.4 Dynamic update `core.dynamic_update`
For grade g with hidden floor f and ceiling c:
```
Δg = drivers + SIGMA_g × N(0,1) − K_CEIL × max(0, g − c) + K_FLOOR × max(0, f − g)
g_next = clamp(g + Δg, 0, 100)
```
**K_CEIL = 0.20, K_FLOOR = 0.20** (applied per weekly update).
**Exception: Longevity does not use the floor push** (§6.4 is authoritative).

### 1.5 Skewed noise `core.skewed_noise`
For skill s ∈ [0,1]:
```
z ~ N(0,1);  σ_up = SIGMA_BASE × (1 − 0.6 s);  σ_down = σ_up × (1 + KAPPA × (1 − s))
noise = (z ≥ 0) ? z × σ_up : z × σ_down
```
**SIGMA_BASE = 0.10, KAPPA = 1.0** [CAL].

### 1.6 Fog of war `core.belief`
Observers: **owner, booker, announcer, the public.** Each holds an estimate of hidden values it needs.
- **M1a (simple, per review):** estimate = true value + persistent error. For each (observer, target, attribute): `e ~ N(0,1)` drawn once; `σ = σ0(skill) / sqrt(1 + n_obs/10)` where `σ0 = 20 × (1.2 − skill)`, n_obs = matches the observer has seen the target work. Estimate = true + e × σ. Error shrinks with exposure, and the estimate tracks true changes.
- **M1b (full):** Kalman belief updating (prior σ = 20 × (1 − 0.5 skill); observation σ_obs = 15 × (1.3 − skill)/sqrt(audience_factor); weekly drift Q = 0.5) and ceiling inference.
- **Skills used:** owner = Talent Evaluation; booker = Talent Eval (creative) for grades and alignment, Match Making for heat Base; announcer = Framing for alignment aptitudes; public = 0.5 and sees every match (its σ is the "career record" fog).
- **Heat Base estimate:** `B̂ = B + e × 0.08 × (1.1 − MatchMaking/100)`.

---

## 2. Characters

### 2.1 Core traits `char.core_traits`
Athleticism, Constitution, Charisma, Creativity, Business Sense, Work Ethic, Loyalty, Ego; hidden start/floor/ceiling on 0–100. **Fixed after generation in M1.**

### 2.2 Generation `char.generate`
| Source | Age | Trait ceiling c |
|---|---|---|
| Local school | U(18, 24) | N(55, 15) |
| "Other" (bouncers, collegiate) | U(20, 30) | **Per person:** with p = 0.15 the person is a **boom** (all traits' ceilings drawn from N(78, 8)); otherwise a **bust** (N(38, 10)) |
| Veteran (starting world) | U(25, 40) | N(55, 15) |
For each trait: `start = c − U(10, 40)` (min 5); `floor = start − U(5, 15)` (min 0). "Other" recruits: +10 to Athleticism and Constitution starts. Clamp to [0, 100]. Hidden alignment leans `f_lean, h_lean ~ U(0,1)`.

**Veteran initialization:** years worked = age − U(18, 24); fast-forward development (§6.1) at the standard schedule for those years using average opponents (grade 50); initial Star Power = `200 × typical_weekly_gain × card_rank_percentile`; Do Business = 70 ± N(0, 8).

### 2.3 Wrestler grades on entry `char.derive.wrestler`
(Each + N(0, 5), clamped.)
| Grade | Ceiling | Start |
|---|---|---|
| Physicality | 0.8·Athl_c + 0.2·Const_c | 0.8·Athl_s + 0.2·Const_s |
| Persona | 0.7·Char_c + 0.3·Creat_c | 0.6 × (0.7·Char_s + 0.3·Creat_s) |
| Storytelling | 0.7·Creat_c + 0.3·Char_c | 0.4 × (0.7·Creat_s + 0.3·Char_s) |
| Face | Char_c × (0.55 + 0.45·f_lean) | 0.5 × ceiling |
| Heel | Char_c × (0.55 + 0.45·h_lean) | 0.5 × ceiling |
| Longevity | — | clamp(0.7·Const_s + 30 − 1.2·max(0, age − 25), 10, 100) |
| Promoter Loyalty | — | 50 + 0.4·(Loyalty − 50) |
| Do Business | — | 70 |
Floors = start − 15 (min 0), except Longevity (no floor). Rookie Star Power = 0. Each wrestler also carries a **refusal precedent** p_i = 0 (§4.12).

**Physicality ceiling and age [ASSUMPTION, CAL]:** from age 32, −1.0/yr; from 38, −1.5/yr. Persona and Storytelling ceilings unchanged.

### 2.4 Staff grades `char.derive.staff`
X = min(1, years_in_business/10). Owner (Talent Evaluation, Negotiation, Promotion, Financial Mgmt, Locker Room Leadership), Booker (Match Making, Long-Term Planning, Talent Eval, Crowd Reading, Locker Room Mgmt), Announcer (Framing, Selling the Story, Credibility, Damage Control, Star Making, Promoter Loyalty), each derived from core traits:

| Role | Grade | Formula (0–100) |
|---|---|---|
| Owner | Talent Evaluation | 0.6·Creativity + 0.4·(100·X) |
| | Negotiation | 0.6·Business + 0.4·Charisma |
| | Promotion | 0.6·Business + 0.4·Creativity |
| | Financial Mgmt | 0.6·Business + 0.4·Work Ethic |
| | Locker Room Leadership | clamp(0.5·Charisma + 0.5·Loyalty − 0.3·(Ego − 50)) |
| Booker | Match Making | 0.6·Creativity + 0.4·(100·X) |
| | Long-Term Planning | 0.6·Creativity + 0.4·Work Ethic |
| | Talent Eval (creative) | 0.6·Creativity + 0.4·Charisma |
| | Crowd Reading | 0.6·Creativity + 0.4·(100·X) |
| | Locker Room Mgmt | clamp(Charisma − 0.5·(Ego − 50)) |
| Announcer | Framing | 0.5·Charisma + 0.5·Creativity |
| | Selling the Story | 0.6·Creativity + 0.4·(100·X) |
| | Credibility | 0.6·Charisma + 0.4·Loyalty |
| | Damage Control | 0.6·Creativity + 0.4·Work Ethic |
| | Star Making | 0.5·Charisma + 0.5·Creativity |
| | Promoter Loyalty | 50 + 0.4·(Loyalty − 50) |

**Staff are fixed in M1 calibration runs** (no aging, no growth, no succession); outputs are labeled "fixed staff." [ASSUMPTION]

---

## 3. Relationships

### 3.1 Creation `rel.create`
Created at first interaction (match, segment, or shared employment).
- **Heat Base (always > 1):**
  ```
  skill_ij = mean(Storytelling_i, Persona_i, Storytelling_j, Persona_j) / 100
  u = clamp(0.35 + 0.30 × (skill_ij − 0.5) × 2 + 0.18 × z, 0, 1),  z ~ N(0,1)
  B_ij = 1.02 + 0.23 × u            # range 1.02 (slow builder) to 1.25 (natural rivalry)
  ```
- **Heat exponent:** E_ij = 0 (Heat = 1.0).
- **Affinity:** `A_ij = clamp(50 + 10z + 0.1·(mean Charisma − 50) − 0.1·(mean Ego − 50))`.
- **Cooperation memory:** `C_i←j = DoBusiness_j / 100` (each direction).

### 3.2 Heat `rel.heat`
```
Heat_ij = B_ij ^ E_ij,   E_ij ≥ 0 always
```
**Heat updates once per week per pair** (a feud's "chapter" is the week on the loop, which every town sees once).

**Weekly buildup (diminishing):**
```
chapter = clamp(0.4 + 0.6 × (avg_stars_week / 5) + 0.3 × [segment this week] × framing_mult, 0, 1.5)
E += G × (0.8 + 0.4 × LongTermPlanning/100) × (1 − E / E_MAX) × chapter × story_mult
```
**G = 1.5, E_MAX = 8** [CAL]; framing_mult = 0.8 + 0.4 × Framing/100; story_mult = 1.3 during a double-cross story angle (§4.13), else 1.0. Applies only if the pair worked or had a segment that week.

**Spending (the battery discharge), applied after buildup:**
- **Planned blowoff** (big show, program ending): `reset = max(R_MIN, clamp((stars − 2)/3, 0, 1)) × finish_factor`, **R_MIN = 0.5** — ending a program always spends at least half its heat, even if the match disappoints.
- **Loop matches:** spend only when very good: `reset = 0.5 × clamp((avg_stars_week − 3)/2, 0, 1) × finish_factor`.
- `E ← E × (1 − reset)`.
- **Finish factor:** clean 1.0 · dirty 0.6 · DQ/count-out 0.3 · no contest 0.

**Staleness and decay:**
- **Staleness:** a program running more than **MAX_RUN = 10** weeks without a blowoff loses `E −= 0.4` per extra week.
- **Same-week repeat:** a pair booked in the same town twice in one week: appeal penalty (§5.2), and `E −= 0.25`.
- **Apart:** weeks with no match or segment: `E ← E × 0.95`.
- Clamp E ≥ 0.

**Strength targets** [CAL]: at B = 1.10, six weeks of average chapters reach E ≈ 5.7, Heat ≈ 1.72, giving **≈ +25% blowoff match quality** (HEAT_MULT exponent 0.41) and **≈ +45% draw** (appeal exponent 0.69). Strong chemistry (B = 1.25) roughly doubles that; weak chemistry (B = 1.02) gives ≈ +5%.

**Display:** heat grade = `50 + 50 × tanh(ln(Heat) / 0.5)`.

### 3.3 Affinity `rel.affinity`
Per match (phase-weighted, per wrestler i toward j):
| Outcome | ΔA_i←j |
|---|---|
| Both cooperated | +0.45 |
| i cooperated, j competed | −1.2 |
| i competed, j cooperated | −0.3 |
| Both competed | −0.45 |
Weekly: σ = 0.5 random walk; reversion toward 50 at 1%/week. (Blown-finish shock: §4.9.)

### 3.4 Cooperation memory (private) `rel.coop_history`
After each match: `C_i←j ← 0.9 × C_i←j + 0.1 × coop_private_j`, where coop_private_j uses **ordinary phase weights** (the finish is not up-weighted). Repeated stiff work is remembered privately even if the finish was honored. (The public record, Do Business, up-weights the finish: §6.3.)

---

## 4. Matches

### 4.1 Inputs `match.inputs`
Wrestlers i, j; true grades; Heat_ij; alignment (announcer-set); booker-set time t, card position, finish type, planned winner; announcer grades and **focus share** f_m; match production share p_m; hype share h_m; whether a refusal bluff was called (§4.12).

### 4.2 Phases `match.phases`
| Phase | w_k | Grade weights (Phys / Story / Persona) |
|---|---|---|
| Opening | 0.10 | 0.3 / 0.4 / 0.3 |
| Heat / control | 0.25 | 0.2 / 0.5 / 0.3 |
| Comeback | 0.25 | 0.5 / 0.3 / 0.2 |
| Finish | 0.40 | 0.3 / 0.4 / 0.3 |

### 4.3 Base quality `match.base`
Per grade: `pair_G = 0.6 × min(x_i, x_j) + 0.4 × max(x_i, x_j)`; `Qbase_k = Σ_G weight_{k,G} × pair_G`.

### 4.4 Wrestlers' dilemma `match.dilemma`
**Match multiplier:** CC 1.00 · CD/DC 0.70 · DD 0.45.
**Individual performance multiplier (row player):** C vs C 1.00 · C vs D 0.60 · D vs C 1.25 · D vs D 0.75.

**AI cooperation probability:**
```
p̂ = C_i←j                                        # expected opponent cooperation
temptation = (Ego_i/50) × [p̂ × 0.25 + (1 − p̂) × 0.15] / 0.25
logit P(C) = BETA_0 + PHASE_BIAS_k
           + 1.5 × (50 − Ego_i)/50 + 1.0 × (A_i←j − 50)/50
           + 1.5 × (C_i←j − 0.5) × 2 + 0.5 × (PromoterLoyalty_i − 50)/50
           + 0.5 × (LockerRoomMgmt_booker − 50)/50
           − 1.0 × temptation
```
**BETA_0 = 1.5; PHASE_BIAS:** opening 0.0, heat 0.3, comeback 0.0, **finish 10.5** [CAL].
**The finish:** at PHASE_BIAS 10.5, an **unannounced** in-ring double-cross (no backstage refusal first) is extremely rare for any wrestler. **Real double-crosses come almost entirely from called bluffs** (§4.12): if the owner called a refusing wrestler's bluff, that wrestler's finish choice is decided by §4.12's double-cross formula instead of this logit.

### 4.5 Announcer `match.booth`
One announcer in M1. Each phase: **Call** or **Sell**.
- **Call:** `booth_k = 1 + 0.12 × skill_a × focus_mult_m`, where `skill_a = (Framing + SellingStory)/200` and `focus_mult_m = min(2.5, sqrt(f_m × N_matches))`.
- **Sell:** `booth_k = 0.97`; adds plug value to buzz (§5.4) and +0.2 to the promoter's Affinity toward the announcer.
- **Unfocused matches** (f_m = 0): `booth_k = 0.95` regardless of choice.
- **Decision rule (weighs the tradeoff):**
  ```
  gain_call = w_k × Qbase_k × (booth_call − 0.97)            # match quality: his metric
  gain_sell = 0.2 × PROMO_VALUE                               # standing with the promoter
  wL = PromoterLoyalty/100
  logit P(Sell) = 6 × [ wL × gain_sell − (1 − wL) × gain_call × QUALITY_SCALE ]
  ```
  PROMO_VALUE, QUALITY_SCALE [CAL] so a neutral announcer sells mostly in the opening and calls the finish.
- **Damage Control:** `dilemma_mult' = dilemma_mult + (1 − dilemma_mult) × 0.3 × DamageControl/100`; also scales the buzz hit of a no contest by `(1 − 0.4 × DamageControl/100)`.

### 4.6 Multipliers `match.multipliers`
- **Alignment (booked orientation):** `align = Heel_h/100 × Face_f/100`; `ALIGN_MULT = 0.70 + 0.60 × sqrt(align)`. **Same-alignment matches** (allowed when the card can't be filled otherwise): ALIGN_MULT = 0.85.
- **Heat:** `HEAT_MULT = Heat_ij ^ 0.41`.
- **Build:**
  - Time: `f_time = min(1, t/t_opt)^0.5 × (t > t_stamina ? exp(−(t − t_stamina)/10) : 1)`; `t_opt` by position (opener 8 → main 20 min); `t_stamina = 10 + 25 × mean(Physicality)/100`.
  - Position: opener 0.95 · lower 0.98 · middle 1.00 · semi 1.05 · main 1.10.
  - Production share: `f_prod = 1 + 0.08 × (p_m × N_matches − 1)` × dial (0.95 / 1.00 / 1.05), clamped [0.9, 1.25].
  - Hype share: `f_hype = 1 + 0.06 × (h_m × N_matches − 1)` (+0.05 during a double-cross story angle, §4.13), clamped [0.95, 1.25].
  - `BUILD = f_time × f_position × f_prod × f_hype`

### 4.7 Per-show resource allocation `match.allocation`
Each show has three finite resources the booker (or player) spreads across matches, each summing to 1 across the card: **announcer focus f_m, production p_m, hype h_m.**
- **Default:** proportional to card-position weight (§5.2).
- **Concentration:** putting nearly everything on the main event raises its build and booth multipliers (up to roughly +40% combined) while the undercard drops toward the unfocused floor. This is how a less-than-elite roster can reach a five-star main event at the cost of the rest of the card; only well-built promotions get both.

### 4.8 Match result `match.result`
```
q_k   = Qbase_k × dilemma_mult_k × booth_k
raw   = Σ_k w_k × q_k
M     = raw × HEAT_MULT × ALIGN_MULT × BUILD
s     = 0.8 × mean(Storytelling_i, Storytelling_j)/100 + 0.2 × MatchMaking_booker/100
M_out = M × (1 + skewed_noise(s))
stars = clamp( 5.3 / (1 + exp(−(M_out − STAR_MID) / STAR_WIDTH)), 0, 5 )
q     = stars / 5
```
**STAR_MID = 0.58, STAR_WIDTH = 0.10** [CAL] — tuned so ordinary cards meet the median target and the perfectly prepared tentpole fixture meets the peak target (§11).

**Finish types** (booker-set): **clean, dirty** (cheating win), **DQ/count-out**. Effects:
| | Heat spend factor | Star Power transfer factor | Crowd (buzz) cost |
|---|---|---|---|
| Clean | 1.0 | 1.0 | 0 |
| Dirty | 0.6 | 0.5 | −0.015 |
| DQ / count-out | 0.3 | 0.2 (loser protected) | −0.03 |
| No contest (blown finish) | 0 | 0 | −0.10 |

### 4.9 Blown finish `match.blown_finish`
If either wrestler competes at the finish: **no contest**; booked result void; stars capped at min(stars, 2.0); offender's Do Business shock (§6.3); **A_victim←offender −20** (if both competed, both directions); booker's and owner's Affinity toward each offender −25; buzz −0.10 in that town (softened by Damage Control, §4.5). The owner then chooses recovery options (§4.13).

### 4.10 Individual performance `match.performance`
```
perf_i = Σ_k w_k × Qbase_i,k × perf_mult_i,k × booth_k × ALIGN_MULT × (1 + skewed_noise(s_i))
```
Qbase_i,k uses i's own grades (no pairing). Wrestler metric input.

### 4.11 Segments `match.segment`
Segment with i (and target j): contributes to that week's heat chapter (§3.2); Persona +0.04 × Charisma/100; Star Power exposure: `0.3 × (Persona_i/100) × framing_mult × attendance/1000 × w_pos`.

### 4.12 Backstage refusals & the bluff `match.refusal`
**Trigger:** a wrestler booked to **lose** a **significant match** (loop main event, any big show match, the tentpole, or a title match once titles exist).

**Stakes:**
```
stakes = base × finish_mult
base: loop main event 0.3 · big show 1.0 · tentpole 1.5 · title on the line +0.5
finish_mult: clean loss 1.0 · dirty loss 0.6 · DQ/count-out loss 0.3
```

**Refusal probability** (checked once per booking, before the week's shows):
```
logit P(refuse) = R0 + 2.5 × (50 − DB_i)/50 + 1.5 × (Ego_i − 50)/50 − 1.0 × (PromoterLoyalty_i − 50)/50
                + 1.0 × stakes + 0.8 × [S_i > S_opponent] + precedent_i + N(0, 0.5)
```
**R0 = −6.0** [CAL]. Illustration: a trustworthy wrestler (DB 70, Ego 50, Loyalty 50) at a big show ≈ 0.25%; an unreliable one (DB 30, Ego 70) ≈ 3% per big match.

**Owner responses** (decision card; each a registry entry):
| Response | Effect |
|---|---|
| **Change the finish** | Refuser doesn't take the clean loss (finish becomes a win, DQ or count-out); program plan disrupted; refuser precedent +0.3; opponent's Promoter Loyalty −2 and Affinity toward refuser −5 |
| **Pay him off** | Cost = 2 × refuser's trailing average weekly pay; resolves the refusal with P = 0.9 (otherwise treated as a called bluff); refuser precedent +0.2 |
| **Threaten** | `P(comply) = logistic(0.5 + 2 × (LockerRoomLeadership_owner − Ego_i)/50)`; complies → loses as booked, Promoter Loyalty −8; refuses → treated as a called bluff, Promoter Loyalty −8 |
| **Call his bluff** | Booked as planned. At the finish, his choice is decided by the double-cross formula below |

**Double-cross after a called bluff** (Do Business plus random noise, pressured by stakes):
```
logit P(double-cross) = D0 + 3.0 × (50 − DB_i)/50 + 1.0 × (Ego_i − 50)/50 + 0.8 × stakes + N(0, 0.8)
```
**D0 = −1.5** [CAL]. If he double-crosses: §4.9 blown finish. If he does business after all: loses as booked, DB +3, precedent −0.2.

**Precedent** p_i: accumulates as above; decays 50% per year. A roster-wide precedent term (from story angles, §4.13) adds to every wrestler's p_i.

**AI owner policy (M1, headless):** choose the response with the best estimated outcome given archetype: Old-Schooler leans threaten or call the bluff; Money Man pays when cheap relative to the match's estimated gate; Showman changes the finish to protect the show; Expansionist calls the bluff. All use estimated Do Business (§1.6).

### 4.13 After a double-cross: recovery `match.recovery`
The owner may combine options:
| Option | Effect |
|---|---|
| **Story angle** | For 8 weeks, programs involving the offender and the victim get heat buildup × 1.3 (§3.2) and hype +0.05 (§4.6). Cost: offender precedent +0.8 and **roster-wide precedent +0.2** (both decay 50%/yr): it can happen again |
| **Suspension** (2–8 weeks, owner's choice) | Not booked, not paid (no retainer). `ΔDB ~ N(+4, 6) + 2 × (Loyalty − 50)/50`; `ΔPromoterLoyalty ~ N(−4, 5) − 2 × (Ego − 50)/50`; normal drift continues afterward |
| **Make it right** (in the affected town) | Free return show (rent and payoffs, no gate) or 50% discount on the next visit; **town popularity +5** (§5.8). Declining: **popularity −8** |
| **Damage control** | Automatic (§4.5) |
| **Cut your losses** | Release him (always available). **Make it right becomes free** (popularity treated as +5 at no cost); fired wrestler: DB −20, Star Power × 0.6, Promoter Loyalty toward this promotion reset to 0 |

**AI owner policy (M1):** archetype-driven defaults (e.g., Old-Schooler fires or suspends; Showman runs the story angle; Money Man skips making it right unless the town is large).

---

## 5. Calendar, Draw & Money

### 5.1 The authentic loop `econ.calendar`
- **Towns:** 5 towns, one venue each (capacities 600–4,000; populations 20k–400k). Town A is the largest.
- **Week:** a show in each town on a fixed night (Mon A, Tue B, Wed C, Thu D, Fri E; Saturday travel/off). **Every town sees the promotion once a week.**
- **The loop card:** the booker books **one card per week**, run in all five towns (mostly identical; up to 1 match may vary by town for roster availability).
- **Big shows:** in week 4 of each month, **Saturday in Town A** replaces Monday's regular Town A show. Blowoffs happen here.
- **Annual tentpole:** the December big show; owner may allocate extra production/promotion budget.
- **Schedule per wrestler:** a booked wrestler typically works **5 nights a week** (+1 on big-show weeks).

**Worked four-week calendar:**
| Week | Mon | Tue | Wed | Thu | Fri | Sat |
|---|---|---|---|---|---|---|
| 1 | A | B | C | D | E | — |
| 2 | A | B | C | D | E | — |
| 3 | A | B | C | D | E | — |
| 4 | — | B | C | D | E | **A (big show)** |
Feud chapters (heat updates) happen once per week; blowoffs occur on the Saturday big show.

### 5.2 Appeal `econ.appeal`
```
w_pos: main 1.0 · semi 0.6 · 3rd 0.4 · 4th 0.3 · 5th 0.2 · opener 0.15
match_appeal = w_pos × Heat_ij^0.69 × (1 + 0.15 × (ln(1+S_i) + ln(1+S_j))) × ALIGN_MULT × f_hype
appeal_show = Σ (top-3 advertised matches) match_appeal
            × (1 + 0.10 × ln(1 + OrgPrestige))
            × (1 + 0.15 × (0.5 + Promotion_owner/100) × ln(1 + promo_spend/PROMO_BASE))
            × exp(buzz_m) × fatigue_m
fatigue_m = 1 − 0.20 × (extra shows in town m this week)      # the normal weekly visit is not penalized
```

### 5.3 Demand & attendance `econ.attendance`
Exponential demand gives a **real best price below a sellout**:
```
demand = fans_m × APPEAL_SCALE × appeal_show^0.8 × exp(−LAMBDA × (price/PRICE_REF − 1))
attendance = min(capacity, demand × exp(0.10 × N(0,1)))
```
**LAMBDA = 0.8** (price elasticity at the reference price = 0.8; revenue-maximizing price ≈ 1.25 × reference before concessions), **PRICE_REF = $1.50**. `fans_m` per §5.8. **Price floor $0.50.** APPEAL_SCALE [CAL] so that **profit-maximizing** owners land at 40–80% occupancy **across the circuit** (per-town occupancy may range wider).

### 5.4 Buzz `econ.buzz`
Weekly per town:
```
buzz_m ← 0.85 × buzz_m + 0.05 × (avg_stars_town_week − 2.0) × occupancy
        + Σ finish crowd costs (§4.8) + plug_value
plug_value = 0.02 × (Credibility/100) × (sells that week / phases called)
clamp buzz_m to [−1, 1]
```
Decays even in weeks without a show in that town.

### 5.5 Revenue `econ.revenue`
Gate = attendance × price. Concessions = attendance × $0.25.

### 5.6 Costs `econ.costs` [CAL — 1950s nominal placeholders]
- **Nightly talent payoffs:** `pool = PAYOFF_PCT × gate` (owner dial 30/35/40%), split among **that night's card** by `w_pos × (1 + ln(1 + S_i))`. Unbooked (or suspended) wrestlers earn nothing that night.
- **Weekly retainer:** $15 per roster wrestler × (1.1 − 0.2 × Negotiation/100); none while suspended.
- **Staff:** booker $150/wk, announcer $75/wk.
- **Venue rent:** $50/show + 10% of gate.
- **Travel:** $3 per crew member per show × (1.1 − 0.2 × FinancialMgmt/100).
- **Production:** $20/show × dial (0.7/1.0/1.5); tentpole extra budget optional.
- **Promotion:** low $25 / normal $75 / high $200 per week.
- **Overhead:** $100/week × (1.1 − 0.2 × FinancialMgmt/100).
- **Refusal payoffs and make-it-right costs:** per §4.12–4.13.
- **Starting cash:** $10,000 (scaled by difficulty later; difficulty affects resources only).

### 5.7 Cash & folding `econ.cash`
Cash settles nightly (show items) and weekly (§0 step 8). **Cash < 0 at the weekly fold check → the promotion folds** (M1 shortcut; debt/receivership come later). Folded worlds are logged and **included** in survival statistics.

### 5.8 Town popularity `econ.town_popularity`
Each town has a longer-term **popularity** Pop_m ∈ [0, 100] (goodwill toward the promotion), separate from short-term buzz. Start at 50 (new promotion) or from pre-simulated history.
```
Weekly: Pop_m ← Pop_m + 1.5 × buzz_m + events − 0.005 × (Pop_m − 50) + 0.2 × N(0,1)
events: made it right after a no contest +5 · declined to make it right −8
fans_m = population × FAN_SHARE × (0.6 + 0.8 × Pop_m/100)        # FAN_SHARE = 0.03 (1950s)
```
Clamp [0, 100]. Popularity is where how you treat a town accumulates; buzz is how last week felt.

---

## 6. Development & Ratings Over Time

### 6.1 Wrestler development `dev.wrestler`
Per match (≈5/week), for Physicality, Storytelling, Persona:
```
ΔG_opp = 0.08 × (WorkEthic/100) × clamp((G_j − G_i + 5)/25, −1, 1)
ΔG_exp = 0.06 × (WorkEthic/100) × max(0, 1 − career_matches/1500)
```
Summed over the week, then applied with `core.dynamic_update` (σ = 0.3/week). Active alignment grade: +0.06 × Charisma/100 per match worked in it.

### 6.2 Payoff deltas `dev.payoffs`
**One update per wrestler, from his own row only.** Per match, summed over phases weighted by w_k (Σ w_k = 1, so a full match equals the table):
| Outcome for i (i's choice / opponent's) | ΔPersona_i |
|---|---|
| C / C | +0.03 |
| C / D (i was used) | −0.04 |
| D / C (i shined at j's expense) | +0.06 |
| D / D | 0.00 |
Do Business is **not** in this table; it is updated only by §6.3. Other payoff dimensions: Affinity (§3.3), private memory (§3.4), Longevity wear from a competing opponent (§6.4), standing with the promoter (booker/owner Affinity, §4.9).

### 6.3 Do Business (public record) `dev.do_business`
Per match:
```
coop_public = phase-weighted cooperation with the finish counted at 10× (renormalized)
audience_weight = clamp(attendance/1000, 0.5, 2.0)
DB ← DB + 0.01 × (100 × coop_public − DB) × audience_weight
```
Then the **blown-finish shock** if applicable: `DB ← DB − 35`. Then other DB events (§4.12–4.13). Then clamp [0, 100].

### 6.4 Longevity `dev.longevity` (authoritative; no floor push)
Weekly:
```
age_drift = AGE_BASE + 0.0015 × max(0, age − 30)^1.5
wear      = Σ matches: WEAR_PER_NIGHT × (t/15) × (1.2 − 0.4 × Physicality/100)
            + 0.01 per phase the opponent competed (working stiff)
rest      = +0.02 if nights worked < 3
injury    = per match: P = INJ_P × (1 + nights_last_4_weeks/20) × (1.5 − Constitution/100);
            if hit, drop U(4, 16)
ceiling   = soft ceiling at L_start + 5 (pull 0.10 × excess)
ΔL = −age_drift − wear + rest + SIGMA_L × N(0,1) − injury − ceiling_pull
```
**AGE_BASE = 0.008, WEAR_PER_NIGHT = 0.003, INJ_P = 0.0005, SIGMA_L = 0.10** [CAL]. Rough budget at age 20–30 on the standard loop: ≈ 0.05/week (≈ 2.7/year), dominated by injuries, accelerating after 30. **Tune injury frequency and severity first.** **Retire when L < 6.67**, effective next week. (Suspension counts as rest.)

### 6.5 Star Power `dev.star_power`
Per match:
```
gain_i = perf_i × (attendance/1000) × w_pos × (1 + 0.5 × (Heat_ij − 1))
```
**Wins and losses (Star Power transfer):** if the match has a decisive result:
```
u = clamp(1 + (S_loser − S_winner) / (S_loser + S_winner + 1), 0.5, 2.0)   # upsets swing more
T = TAU × finish_transfer_factor × u × S_loser
S_winner += T + WIN_BONUS × gain_winner;   S_loser −= T
```
**TAU = 0.003 per loop match, 0.015 at big shows; WIN_BONUS = 0.2** [CAL]. Finish transfer factors in §4.8.
Weekly: `S ← S × (1 − 0.005)`; clamp S ≥ 0. Steady state under constant weekly gain g is ≈ 200g (138-week half-life).

### 6.6 Promoter Loyalty `dev.promoter_loyalty`
Weekly: `+0.05 × (pay_rank_percentile − 0.5) + 0.03 × (avg card position − middle) − 0.3 × [not booked this week, excluding suspension] + 0.02 × (LockerRoomLeadership_owner − 50)/50`, reversion toward the Loyalty trait at 1%/week, σ = 0.3. Plus event effects (§4.12–4.13).

### 6.7 Organization Prestige `dev.org_prestige`
Weekly:
```
OP ← OP × (1 − 0.003) + 0.002 × attendance_week × (avg_stars_week / 2.5) × max(0, 1 + buzz_avg)
clamp OP ≥ 0
```

---

## 7. AI Decision Rules

All AI uses its own estimates (§1.6), not true values.

### 7.1 Owner `ai.owner`
- **M1a:** one transparent budget rule: dials fixed at normal; price adjusts monthly by ±$0.25 toward the price that maximized trailing-4-week contribution (gate + concessions − payoffs − rent); hire when roster < 12 and forecast cash > buffer; release the lowest estimated value-per-cost wrestler when cash < buffer. **Value-per-cost uses incremental effects:** estimated change in gate from adding/removing the wrestler vs. his retainer plus expected payoff share.
- **Refusals and recovery:** archetype policies in §4.12 and §4.13.
- **M1b:** full dial search (price, promotion, production, payoff %) over a 4-week forecast with archetype risk aversion.
- **Archetype bounds:** Old-Schooler (risk-averse, payoff 40%, buffer 12 weeks), Money Man (payoff 30%, buffer 4 weeks), Showman (high promotion/production), Expansionist (aggressive hiring). Traits drawn within bounds.

### 7.2 Booker `ai.booker`
- **Programs:** maintain 2–3 feuds; prefer high estimated heat Base and opposite alignments.
- **Build vs. blowoff:** loop weeks book programs with moderate time and **dirty or DQ/count-out finishes** (preserve heat) or segments; the big show books the **blowoff: long time, clean finish**, then the program ends. Programs end after their blowoff or at MAX_RUN.
- **Winners:** protect top estimated Star Power from clean losses except in planned blowoffs; put over wrestlers whose estimated Star Power growth best serves Prestige.
- **Allocation:** default proportional; at the tentpole, concentrate focus/production/hype on the top 1–2 programs if their estimated heat is high.
- **Risk:** avoid booking wrestlers with estimated Do Business < 40 to lose significant matches (they're the likeliest to refuse).
- **Legal card fallback:** 5–6 matches; if opposite-alignment pairs run out, book same-alignment matches (ALIGN_MULT 0.85) or shrink the card to 4.
- **M1a:** greedy ranking by estimated match value. **M1b:** ≈20-sample Monte Carlo of expected stars.

### 7.3 Announcer `ai.announcer`
- **Alignment at debut:** argmax(estimated Face, estimated Heel); ties go to whichever side keeps the roster closer to 50/50; roster held within 40–60% faces. No turns in M1.
- **Call/Sell:** §4.5.

### 7.4 Wrestlers `ai.wrestler`
Per-phase cooperation: §4.4. Refusals: §4.12.

---

## 8. Skill Effects in M1 (every skill used has a defined effect)

| Role | Skill | Effect (section) |
|---|---|---|
| Owner | Talent Evaluation | Estimate accuracy (§1.6) |
| | Negotiation | Retainer cost (§5.6) |
| | Promotion | Promotion spend efficiency (§5.2) |
| | Financial Mgmt | Travel and overhead costs (§5.6) |
| | Locker Room Leadership | Roster Promoter Loyalty drift (§6.6); success of threats (§4.12) |
| Booker | Match Making | Heat Base estimate (§1.6); execution skill s (§4.8) |
| | Long-Term Planning | Heat buildup rate (§3.2) |
| | Talent Eval (creative) | Grade and alignment estimates (§1.6) |
| | Crowd Reading | Forecast error for attendance and stars: σ_forecast = 0.25 × (1.1 − CR/100) |
| | Locker Room Mgmt | Cooperation pressure (§4.4); Do Business estimates |
| Announcer | Framing | Segment heat (§3.2); booth call (§4.5); alignment estimates (§1.6) |
| | Selling the Story | Booth call (§4.5) |
| | Credibility | Plug value (§5.4) |
| | Damage Control | Softens damaged phases and no-contest buzz hits (§4.5) |
| | Star Making | +10% Persona development for wrestlers in matches he calls with focus ≥ average |
| | Promoter Loyalty | Call/Sell weighting (§4.5) |

---

## 9. Talent Flow

- **Arrivals:** weekly school graduates ~ Poisson(0.30), "other" ~ Poisson(0.10); available for 8 weeks, then leave if unsigned (counted as "unsigned," not washouts).
- **Retirement:** Longevity < 6.67, effective next week.
- **Leaving (off-map drift):** weekly `P = 0.002 × exp(−(PromoterLoyalty − 50)/15) × (1 + 0.5 × [bottom-quartile pay]) × (1 + 1.0 × [unbooked 3+ consecutive weeks])`. Logged separately from retirement.
- **Releases:** owner AI (including firing after a double-cross, §4.13).
- **Outside world (offers and trades):** not in M1; arrives with the first beta.

---

## 10. Scoring (Method B)

For each character, yearly metric values X_1 … X_T against a starting baseline X_0:
```
score = (1/T) × Σ_{y=1..T} (X_y − X_0) / max(|X_0|, FLOOR)
```
- **Baseline X_0:** the trailing 52 weeks before the career starts (from pre-simulated history); if none exists, year 1 is the baseline and scoring begins in year 2.
- **FLOOR:** 5% of the era's median value for that metric.
- **Flows vs. stocks:** profit and performance are **annual sums**; Organization Prestige is the **year-end value**.
- Scores and leaderboards are **separated by difficulty level** (difficulty affects resources only).

| Role | X |
|---|---|
| Owner | Annual profit |
| Booker | Organization Prestige (year-end) |
| Announcer | Σ stars × attendance/1000 over matches called |
| Wrestler | Σ perf × attendance/1000 |

---

## 11. Calibration Targets & Tests

### 11.1 Outputs
Weekly: every show (town, attendance, price, gate, costs, town popularity), every match (participants, time, position, finish, allocation shares, per-phase choices, M_out, stars, result), every refusal (wrestler, stakes, owner response, outcome), every recovery decision, every character's true grades and each observer's estimates, relationships, cash. Yearly: scores. Labeled with seed, owner archetype and "fixed staff."

### 11.2 Targets
| Measure | Target |
|---|---|
| Star distribution (ordinary cards) | median 1.5–2.5★; ≥ 4★ in 2–5% of matches; 5★ ≤ 0.5% overall |
| **Perfect card (elite tentpole)** | mature elite promotions (top decile by Prestige, year 5+): **≥ 2 five-star matches on 40–70% of December tentpoles**; ordinary promotions < 2% |
| **Concentration** | a non-elite roster with full concentration on the main event reaches a 5★ main event on 5–15% of big shows, with undercard average falling ≥ 0.5★ |
| **Backstage refusals** | a few per year per territory, concentrated in wrestlers with Do Business < 40; trustworthy wrestlers (DB ≥ 70) refuse less than once per decade each |
| **In-ring double-crosses** | a normally run territory: about once every 5–10 years, almost all following a called bluff; unannounced double-crosses essentially never |
| Career length (school recruits) | retirement: median 14–22 years, 90th percentile ≥ 25; **careers still active at year 30 are censored**; off-map departures reported separately |
| "Other" recruits | of signed recruits, ~15% (the booms) reach top-quartile Star Power; most busts are released or leave within 3 years |
| Occupancy | 40–80% across the circuit for profit-maximizing owners, at launch and after Prestige matures |
| Heat | pre-blowoff lift ≈ +25% match quality / +45% draw at B ≈ 1.10; post-blowoff E drops ≥ 50% |
| Feuds | typical program builds 4–10 weeks to a big-show blowoff |
| Top Star Power | after warm-up (year 3+), territories with ≥ 10 eligible wrestlers: top-1 ≥ 2× median of top-10; also log main-event share per wrestler |
| Town popularity | stays within 35–75 for a competently run promotion absent disasters; a mishandled double-cross visibly dents one town for a year or more |
| Survival | "competent" owners (Business Sense ≥ 50) survive 30 years in most seeds; weak draws can fold in 5–15 years; folded worlds included |

### 11.3 Test types & fixtures
- **Unit:** each registry entry with fixed inputs and seed.
- **Property:** dilemma ordering T > R > P > S holds; grades in [0, 100]; standing ≥ 0; E ≥ 0; Heat ≥ 1; popularity in [0, 100].
- **Fixtures:**
  - *Average card:* all-50 workers, cooperating, neutral heat, default allocation → stars near the target median.
  - *Perfectly prepared tentpole:* elite workers, 6-week strong-chemistry feuds, high cooperation, concentrated allocation, strong booth → meets the perfect-card target.
  - *Concentration:* average roster with full main-event concentration → meets the concentration target.
  - *The risky heel:* a DB-30 heel booked to lose a big-show blowoff → refusal rate, each owner response's outcome distribution, and double-cross rate after a called bluff.
- **Statistical:** 100 seeds × 30 years; all targets checked; run ledger first at **fixed prices**, then with owner pricing enabled.
- **Replay:** same seed → identical world.

---

## 12. Definitions (resolving implementation ambiguities)

- **audience_weight** = clamp(attendance/1000, 0.5, 2.0).
- **Segment-equivalent performance** = (Persona/100) × framing_mult.
- **w_pos for every card slot:** §5.2.
- **Expected opponent choice for temptation** = C_i←j.
- **Significant match** (for refusals): loop main event, any big-show match, the tentpole, or a title match.
- **Precedent:** a per-wrestler term added to the refusal logit; raised when refusing (or double-crossing) is seen to pay; decays 50%/year.
- **Heat Base learning:** observers estimate B with the error in §1.6; no inference from outcomes in M1a.
- **Ceiling knowledge:** M1a uses estimate error only; ceiling inference arrives in M1b.
- **Buzz without a show:** still decays weekly.
- **Fatigue:** only extra shows in the same town in the same week are penalized.
- **Price:** floor $0.50; steps of $0.25.
- **Star rounding:** display only.
- **Both wrestlers compete at the finish:** no contest; both take the Do Business shock; Affinity hit in both directions.
- **"Competent" owner:** Business Sense ≥ 50 (any archetype).
- **Unfinished careers at the end of a run:** censored, not counted as completed.

---

## 13. Build Order

- **M1a (first runnable world):** fixed calendar (§5.1), legal cards, weekly ledger, simple estimate error (§1.6), greedy booking, the one owner budget rule (§7.1), refusals and recovery with archetype policies (§4.12–4.13), town popularity (§5.8), all core formulas. Purpose: test careers, gates, cooperation, refusals, heat and stars immediately.
- **Owner prototype (next):** the same engine with a player in the owner's chair: the Dolan–Sabre program, card editing, a talent decision, booker proposals, and a backstage refusal as a live decision card.
- **M1b (only where needed):** Kalman beliefs, ceiling inference, Monte Carlo booking, full owner dial search. Add each only if M1a or prototype results show it's needed.
