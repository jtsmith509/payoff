# Decisions

Every ambiguity resolved during the build, in two sections (brief §9.1).
**Needs designer decision** items change simulation outcomes; each has a provisional
rule behind a named constant or flag (or, where the code doesn't exist yet, the
rule it will get), and is listed at every checkpoint until the designer decides.

---

## Needs designer decision

**Open items: none.** Everything raised through step 13 and the Codex reviews has been decided by the designer (2026-11-27 and 2026-11-28). M1a's build steps are complete; tuning with the calibration report is under way (see *Tuning* below).

### Tuning (with the designer, from the calibration report)

Each tuning change is a designer decision (brief §9.3: constants change only in `constants.json`, noted here or in the report), tested by controlled reruns on the same seeds before it is chosen.

**T1. Town popularity collapse** (report item 1; 2026-11-28).
- *Problem:* popularity fell to 0 in every town by year 3: 0% of town-years within 35–75, mature occupancy 38%.
- *Experiments* (20 seeds × 30 years, same seeds; buzz and popularity terms first made into named constants at their spec values, outcomes verified identical to the cent):

| Variant | Popularity by year (y1/2/3/5/10/20/30) | In 35–75 | Mature occupancy |
|---|---|---|---|
| Baseline | 29/9/0/0/0/0/0 | 0% | 38% |
| Dirty/DQ cost 0 | 54/55/50/46/46/53/39 | 69% | 65% |
| Dirty/DQ cost ÷5 | 49/46/39/31/27/30/21 | 36% | 57% |
| Popularity buzz weight 1.5 → 0.5 | 43/36/30/22/15/13/12 | 6% | 44% |
| Reversion 0.005 → 0.02 | 35/27/22/20/22/22/21 | 3% | 49% |
| Stars pivot 2 → 1 | 40/25/10/0/0/0/0 | 9% | 44% |
| Costs ÷5 + reversion 0.02 | 49/47/43/42/45/45/41 | 93% | 62% |
| Costs ÷10 + reversion 0.01 | 52/50/45/41/44/44/39 | 78% | 62% |
| Costs 0 + reversion 0.02 | 53/52/49/47/50/49/47 | 97% | 66% |

- *Cause (controlled):* the per-match finish crowd costs. With the booker's 2–3 protective finishes a show, they held buzz near −0.37. The weak §5.8 reversion then let popularity run to 0.
- *Decision:* costs ÷5 (dirty 0.003, DQ 0.006) and reversion 0.02. Finishes still cost the crowd; a −8 dent keeps about a third of its effect after a year. → override O83.
- *Result* (100 seeds × 30 years): 92.5% of town-years within 35–75 (median 43); occupancy 74% at launch, 62% from year 5, 77% → 70% at fixed prices. 12 of 29 measures now meet their target (from 9).
- *Side effects:* median final cash rises from about $4.3M to about $10M (tuning item 5, money). Buzz still runs slightly negative because ordinary matches average 0.75★, below the 2★ pivot; fixing the star distribution (item 2) should lift it.

**T2. Departures and careers** (report item 2; 2026-11-28).
- *Problem:* school recruits who stayed retired after a median 10.5 years (target 14–22; p90 16.5, target ≥ 25), and most careers ended in departure after about 1.9 years.
- *Measured causes* (6 seeds × 10 years, under-30 wrestlers):
  - Longevity loss was about 4.45 a year against the spec's budget of about 2.7: injuries 2.94 (0.30 a year, 1.19 per 1,000 matches), wear 0.70, working stiff 0.43, age 0.42.
  - Promoter Loyalty settled near 41 (Loyalty trait starts median 37), so departures ran at 10–17% a year.
- *Experiments* (20 seeds × 30 years, same seeds):

| Variant | Retire median | Retire p90 | Any exit | Median stars |
|---|---|---|---|---|
| Baseline | 10.5 | 16.5 | 1.9 | 0.75★ |
| `INJ_P` 0.00025 | 13.7 | 20.3 | 1.8 | 1.00★ |
| `DEPART_BASE` 0.001 | 10.3 | 16.9 | 3.3 | 1.00★ |
| `DEPART_BASE` 0.0005 | 10.7 | 17.9 | 4.9 | 1.25★ |
| `INJ_P` 0.00025 + `DEPART_BASE` 0.001 | 15.7 | 21.1 | 3.3 | 1.00★ |
| … + `WEAR_PER_NIGHT` 0.0015 | 16.9 | 24.2 | 3.5 | 1.25★ |
| `INJ_P` 0.00015 + `DEPART_BASE` 0.001 | 17.3 | 22.6 | 3.4 | 1.25★ |
| `INJ_P` 0.0002 + `DEPART_BASE` 0.0005 | 15.4 | 21.8 | 5.4 | 1.50★ |

- *Decision:* injuries, wear and departures each halved: `INJ_P` 0.00025, `WEAR_PER_NIGHT` 0.0015, `DEPART_BASE` 0.001. → override O84.
- *Result* (100 seeds × 30 years):
  - Career to retirement: median 16.6 years (meets); p90 23.0 (still under 25, limited by starting Longevity and the 30-year horizon).
  - Career to any exit: 3.1 years. Median ordinary match: 1.25★ (from 0.75★).
  - Popularity in band: 96.2%; mature occupancy 63.6%.
- *Side effects:*
  - "Other" recruits reaching the top quartile: 27% (target about 15%).
  - Ordinary promotions' perfect-card rate edged to 2.1% (target < 2%).
  - Median final cash about $11.0M.
- *Left for later:* the Promoter Loyalty reversion target (the raw trait, median 37) is unchanged; departures still end most careers.

**T3. The star distribution** (report item 3; 2026-11-28).
- *Problem:* median ordinary match 1.25★ (target 1.5–2.5), 22% at 4★+ (target 2–5%), 9.6% at 5★ (target ≤ 0.5%).
- *Measured cause* (12 seeds × 30 years): match quality M_out is wide. Ordinary matches run p10 0.21, p50 0.46, p90 0.81, p99 1.10. Against the spec's steep curve (midpoint 0.58, width 0.1) that piles matches up at both ends.
- *Elite tentpoles:* their matches are no better than ordinary ones (median M 0.49, p90 0.81), so no curve can produce the perfect-card target.
- *Experiments* (20 seeds × 30 years, full simulation; stars feed back into heat, buzz and Prestige):

| Variant | Median | ≥ 4★ | 5★ | Measures meeting |
|---|---|---|---|---|
| Baseline (0.58, 0.1) | 1.25★ | 22.1% | 9.64% | 12 |
| 0.56, 0.2 | 2.00★ | 14.7% | 2.05% | 13 |
| 0.585, 0.25 | 2.00★ | 12.2% | 0.92% | 13 |
| 0.61, 0.3 | 2.00★ | 7.8% | 0.12% | 14 |
| 0.64, 0.3 | 2.00★ | 7.7% | 0.34% | 14 |
| 0.64, 0.35 | 2.00★ | 5.3% | 0.05% | 13 |
| 0.67, 0.35 | 1.75★ | 5.4% | 0.06% | 14 |
| 0.68, 0.4 | 2.00★ | 4.1% | 0.03% | 15 |

- *Decision:* midpoint 0.68, width 0.4. → override O85.
- *Result* (100 seeds × 30 years): median 2.00★, 4★+ 3.55%, 5★ 0.008% (388 matches in 3,000 territory-years, about one every 7–8 years per territory; the 20-seed run had suggested one every two years). 15 of 29 measures meet.
- *Side effects:*
  - Popularity in band 100% (median 48).
  - Occupancy 79% at launch and 66% mature with owner pricing; at fixed prices it now runs 84% (over the 80% ceiling).
  - Median final cash about $13.0M.
  - Heat lift +27% / +50% (still meets).
- *Still structural:* perfect cards and concentrated 5★ main events read 0%; they need elite tentpole matches far above ordinary ones. That is a separate item.

**T4. Do Business and refusals** (report item 4; 2026-11-28).
- *Problem:* refusals ran 0.07 a year (target a few) and double-crosses 0.002 a year (target 0.10–0.20); nobody ever had Do Business below 40.
- *Measured cause* (8 seeds × 10 years):
  - Cooperation is near-universal: 94% / 95% / 94% / 100% by phase. Mutual cooperation builds cooperation memory, which raises cooperation further.
  - With the finish counted 10× (87% of the public weight), Do Business converges to 98–99 within months for everyone. Even with no extra finish weight it would sit at 94–98.
  - A blown finish (−35) leaves a double-crosser near 64, so the refusal formula's "unreliable wrestler" (centered on DB 50) never exists.
- *Experiments* (20 seeds × 30 years, same seeds; `DB_RATE` and `DB_FINISH_MULT` first named at their spec values, verified identical):

| Variant | Refusals/yr | Checks at DB < 40 | Trustworthy/decade | Double-crosses/yr | DB median y1/5/10/20/30 |
|---|---|---|---|---|---|
| Baseline | 0.07 | 0 | 0.06 | 0.002 | 98/99/99/99/99 |
| `DB_RATE` 0.002 | 0.10 | 0 | 0.08 | 0.007 | 82/93/92/96/95 |
| `DB_RATE` 0.001 | 0.13 | 1 | 0.10 | 0.005 | 76/85/86/91/88 |
| `DB_RATE` 0.0005 | 0.16 | 0 | 0.12 | 0.007 | 73/79/80/82/82 |
| `DB_FINISH_MULT` 1 | 0.08 | 0 | 0.06 | 0.002 | 96/98/97/97/98 |
| `REFUSAL_R0` −3 | 1.30 | 0 | 1.03 | 0.030 | 98/99/99/99/99 |
| R0 −3, D0 0 | 1.35 | 2 | 1.06 | 0.125 | 98/99/99/99/99 |
| R0 −3.25, D0 0 | 1.13 | 1 | 0.88 | 0.112 | 98/99/99/99/99 |
| `DB_RATE` 0.001, R0 −3.5, D0 0 | 1.62 | 104 | 1.04 | 0.312 | 76/83/87/89/90 |
| `DB_RATE` 0.001, R0 −4, D0 +1 | 1.06 | 159 | 0.68 | 0.362 | 76/84/84/88/87 |
| `DB_RATE` 0.001, R0 −4, D0 0 | 0.96 | 14 | 0.66 | 0.138 | 76/86/87/91/87 |
| `DB_RATE` 0.001, R0 −3.75, D0 −0.5 | 1.40 | 35 | 0.88 | 0.197 | 77/83/86/91/85 |

- *Decision:* `DB_RATE` 0.001, `REFUSAL_R0` −3.75, `DOUBLE_CROSS_D0` −0.5. The slower record keeps the generation spread and lets a double-cross mark a wrestler for years (the spec's intended feedback: refusals → called bluffs → double-crosses → low DB → more refusals). → override O86.
- *Result* (100 seeds × 30 years), all refusal and double-cross targets met; 18 of 29 measures meet:
  - refusals 1.24 per territory-year;
  - refusal rate by Do Business band: < 40 24.6% (75/305), 40–69 3.5%, ≥ 70 0.81%;
  - trustworthy wrestlers 0.82 refusals per decade;
  - double-crosses 0.184 a year, 23.5% of called bluffs;
  - unannounced double-crosses still essentially never.
- *Noted, not targeted:* a town's popularity 52 weeks after a double-cross is +1.4 on median. Most owners make it right (+5), and reversion is now 2% a week, so the "visible dent for a year" the spec describes only shows when the owner declines. Worth a look with the designer.

**T5. The money** (report item 5; 2026-11-28).
- *Problem:* a 52% profit margin. Revenue was about $15,300 a week; payoffs and rent (proportional) took about 43%, while the fixed and per-show costs (the spec's 1950s placeholders) were about $1,100 a week. Median final cash was $12.9M and nobody folded.
- *Owner skill barely shows:* weak and competent owners earned the same (Business Sense moves only small cost lines by about ±10%).
- *Experiments* (40 seeds × 30 years, same seeds; "costs ×k" multiplies every fixed and per-show cost and `PROMO_BASE`):

| Variant | Margin | Profit y1/5/30 | Final cash | Competent survive | Weak fold | Short cards |
|---|---|---|---|---|---|---|
| Baseline | 52% | $414k/$401k/$452k | $12.9M | 100% | 0 of 12 | 0 |
| ×4 | 29% | $232k/$225k/$258k | $7.6M | 100% | 0 of 12 | 0 |
| ×5 | 21% | $171k/$172k/$199k | $5.8M | 100% | 0 of 12 | 1 |
| ×6 | 14% | $110k/$103k/$151k | $3.4M | 96% | 0 of 12 | 316 |
| ×7 | 10% | $83k/$64k/$115k | $1.5M | 50% | 4 of 12 | 471 |
| Retainer $400 only | ~20% | $154k/$162k/$196k | $5.3M | 100% | 0 of 12 | 0 |

- *Findings:*
  - Costs alone cannot make weak owners fold while competent ones survive: at ×7 half of all owners fold whatever their skill.
  - Past ×5 losing owners release to 8 wrestlers and never hire back, so rosters starve (hundreds of short cards).
- *Decision:* costs ×5. → override O87.
- *Result* (100 seeds × 30 years):
  - Profit $169k in year 1, $215k in year 2, $173–192k after.
  - Median final cash $5.8M (lowest $3.5M).
  - Everything else unchanged: 18 of 29 measures meet; occupancy 79% at launch, 66% mature, 83% at fixed prices.
  - The year-1 profit peak is gone (year 2 now exceeds year 1).
- *Scoring floors re-measured* (O78's rule; they had been set before tuning): profit $9,600 (from $6,860), Prestige 161 (44.1), announcer 224 (90.5), wrestler 7.52 (3.84).
- *Left for later, both structural:*
  - making owner skill matter enough that weak owners can fail;
  - an owner hiring floor, so a losing owner can't let his roster starve (the gap I87 exposed).


**D107. How weak owners can fold** — D101 (D3). Owner skill barely moved the books: weak owners earned $184k a year against competent owners' $191k, and even the worst tenth cleared about $146k from a $10k start. No skill effect could make anyone fold without swamping everything else.
- *Options:* (a) skill drives real money **and** the economy gets leaner, so a typical promotion earns a modest profit (recommended); (b) skill only, strongly, with the target changed to "weak owners clearly underperform"; (c) folds come from weak owners' bad decisions.
- **Decision: (a).** → override O102; tuned in T8.

**D108. When weak owners fold** — T8. At 100 seeds the first lean economy (J1) folded 28 of 39 weak owners, 12 within two years: a poor negotiator paid up to two-thirds of the gate to talent. The career p90 also slipped to 24.0 years.
- *Options:* soften the skill effect so weak owners bleed slowly and retune aging (recommended); accept the early folds; or give weak owners a cushion (credit, a cheaper first year).
- **Decision: soften and retune.** Most weak owners survive launch; the unlucky fold in years 5–15. → O101, O102 amended; tuned in T8 (rounds 5–6).

**D109. The event budget's open questions** — D98 ("still to specify"). Asked one at a time on 2026-11-29.
- *What promotion buys:* **build-up and night** (rec.). It is spread across the build weeks as buzz in the tentpole town, and the rest is added to the night's promotion spend. A sellout caps the payoff, so over-promoting a full building wastes money.
- *The cap:* **cash on hand.** This revises A4 (a share of trailing gate): the player may bet the company on one night. AI owners still spend a share of their gate by archetype (A5), never dipping into their cash buffer.
- *What counts as a letdown:* **promise vs delivery** (rec.). The spend and the advertised card set the stars a show promises. Reputation falls with the shortfall times the promotion spend, and rises a little when the night beats its promise. Small spends risk little.
- *What reputation does:* **promotion and crowd.** It scales how well promotion sells shows in the town (burned fans ignore the ads) and adds a small direct demand multiplier. It recovers slowly.
- → override O103.

**D110. Crowd character** — raised by the designer on 2026-11-29. Each town's crowd gets "Mark" and "Smart" letter grades for its nature.
- *Options:* two independent grades (recommended); one mark-to-smart scale; a mix of mark and smart fans in shares.
- **Decision: two independent grades.** Mark scales how far heat, alignment and angles drive the draw and buzz. Smart scales how far match quality, finishes and repeats do. Both drift with the era and with what the promotion feeds the crowd. → BACKLOG item 16, scheduled after the event budget.

**D111. The tentpole peak under the event budget** — T9. No budget setting met both peak targets: elite promotions hit a 5★ tentpole about 3.3 times as often as ordinary ones whatever the spend, and the targets (20–35% and under 5%) need 4 times. The dream-match booking (B1) changed nothing, because the booker's weekly pairings already are his strongest.
- *Options:* retarget elite to 10–25% (recommended); let AI owners scale their spend with Prestige (the feedback Codex warned about); loosen ordinary to under 8%; leave both and fix via talent (B2).
- **Decision: retarget elite to 10–25%.** A 5★ tentpole becomes a real achievement even for a top promotion (about one December in six or seven); ordinary promotions stay under 5%. → O103; T9.

**D112. The 0.11.0 review's design questions** — Codex's review of engine 0.11.0 (2026-11-29). Asked one at a time; every answer chose the recommended option.
- *A changed card:* **credit by replacement.** The promise is fixed when the card is announced. A substitute's match counts at its stars × min(1, the replacement's appeal / the advertised appeal). A dropped advertised match counts as 0★. A cancelled show costs a fixed, smaller penalty (`REP_CANCEL_STARS` 0.5★ × √(spend/`PROMO_BASE`)), and a prepaid event budget is lost (recorded on the cancellation).
- *The roster floor:* **hard at 8, soft to 10.** Below 8 active wrestlers the AI always hires. From 8 to 10 he hires only if he isn't losing money or has 8 weeks of recurring outflow in cash. This amends D4.
- *Weak owners' folds:* **a launch floor plus a middle range.** At most 10% of weak owners fold in years 1–2, and 20–50% fold in years 3–15. Folds are counted by calendar year and reported in years 1–2, 3–4, 5–15 and 16+.
- *The talent's share of the gate:* **capped at 75%**, however poor the negotiator. Correction to the question: the game's generated owners top out near 67%, but an Old-Schooler with Negotiation near 0 would reach 83%. So the cap is enforced in the payoff itself (it binds only for an Old-Schooler negotiating below about 18), and the validator keeps the high dial under it.
- *The aging target:* **a controlled aging test.** The career median (14–22) and p90 (≥ 25) are judged on simulated careers with a set workload and no departures, releases or folds. Live runs report exits by kind, tenure to any exit, and the share retired by 25 years, with other exits as competing outcomes; none of these is targeted. (The question was asked about the p90; the median has the same censoring problem, so it moved with it.)
- *AI spending:* **skip ads for a sure sellout.** If last year's tentpole sold out, the AI keeps `EVENT_SELLOUT_PROMO_KEEP` (half) of its promotion share for the build-up and moves the rest to production. Spare cash stays the affordability limit and the driver.
- → override O104.

**D113. The playable owner prototype** (D102; asked 2026-11-29).
- *Interface:* **a web page** (rec.). The engine runs in the browser. The page is published as a private claude.ai page and can be played by link, including on a phone. It starts phase 1 of the release plan (BACKLOG item 5). Saves live in the browser's storage.
- *The first scenario:* **Road to December** (rec.). The player takes over at the start of week 40, commits the December event budget, builds a feud through the October and November big shows, and blows it off at the tentpole in week 51. The win conditions: a tentpole blowoff rated 4★ or better, a tentpole crowd of at least 90% of the house, and more cash at the end than at the start of week 40.
- *Built to the earlier rulings (D102):*
  - the owner's weekly decisions (price, signing, release, and the December budget in week 40);
  - the booker proposes every card and the owner approves or edits it (winners, finishes, lengths, order, who works, blowoffs);
  - refusals and broken finishes come to the owner's desk;
  - one week per turn, with "let the office decide the rest";
  - star ratings shown as a ringside critic's estimate (D99 B4), with the official ratings revealed at the end.

**D114. The playable owner review** (Codex's review of the prototype on engine 0.12.0; 2026-11-29). Two questions, both answered with the recommended option.
- *When a match can be a blowoff:* **a running feud built long enough.** Only a pair in a running program of at least `BLOWOFF_MIN_WEEKS` (4) weeks can be blown off; the engine rejects anything else, and the editor shows which bouts qualify. A substitute can't inherit a feud's payoff: when someone is swapped in (by the player or mid-week), the blowoff is called off. Before this, the editor could start and end a feud in one week, and that bout would have counted toward the 4★ goal.
- *Advice on the desk:* **attributed, with no tells.** Refusals and broken finishes come with the booker's opinion and a reason, drawn only from what the office knows: the public reliability band (O89), the stakes, the cost against the gate, outside accounts and his own findings. No option is marked as the right one, and his reliability shows as a broad label, not a percentage. Before this, the advisers' highlighted choice revealed which side of 50 a wrestler's hidden Do Business was on.
- *Fixed without a ruling:*
  - A territory that folds before the handover returns to the picker with a reason.
  - A save is checked for shape, engine, rules and constants before it loads, and a rejected save can be discarded.
  - A storage warning stays on the play screen.
  - Typing no longer re-renders the page, so one click confirms. Focus moves to each new decision and is kept within one.
  - Engine rejections name their own decision (`DecisionRejected`), and anything else is reported as a simulation fault.
  - Names come from the decision views and from the world after the week, so a new hire is named.
  - The fold end screen has its own heading.
  - Contrast fixes, a standalone preview build, critic estimates per show night, and unsubmitted edits that survive a refresh.
  - On the card editor: a cross-bout trade, a notice when a promo is dropped, and feud ages on the bouts.
  - A Feuds file shows each feud's age, heat estimate, last finish, and whether it can reach a December blowoff.
  - The office explains a zero budget suggestion, and territory 2 is offered as the named challenge.
- *Deferred to the backlog:* a segment editor, adding and dropping bouts (with the minimum card size shown), and timing a week with several refusals and recoveries before optimizing the replay.

### Decided by the designer: the design interview (2026-11-28)

The designer answered 52 questions through a Codex interview chat while traveling (one question at a time, options with a recommendation; answers recorded verbatim). Each item gives the interview ID and the ruling. Answers marked "rec." chose the recommended option.

**D116. A show's running time** (raised by the designer from the prototype, 2026-11-29: "a show can only be so long").
- *Options:* a hard running-time limit (recommended); a soft limit with a cost (lost buzz, overtime); the full show-time model of BACKLOG item 2 now.
- **Decision: a hard limit.** A show's matches plus `PROMO_MINUTES` (3) per promo must fit in `SHOW_MINUTES_LOOP` (100) on the loop card, or `SHOW_MINUTES_BIG` (130) at a big show or the tentpole. A longer card is rejected against the cards. The editor shows the minutes used and left, and approval waits until the card fits. The booker's own cards already fit: at most 84 match minutes plus 3 promos on the loop (93), and 114 at a big show. → override O105; engine 0.14.0. The full model (era, entrances, intermission) stays BACKLOG item 2.

**D117. Match lengths are whole minutes, 1 to 60** (Codex's third review of the prototype found the engine accepting 61 and 12.5).
- *Options:* whole minutes from 1 to 60 as a game rule (recommended); whole minutes of any length; an editor-only limit.
- **Decision: a game rule.** A bout is booked in whole minutes, from 1 to 60. The engine rejects anything else against the cards, and the editor shows the error on the field and won't approve until it's fixed. One-hour broadways can come later, with time-limit draws (BACKLOG item 14).

**D118. Ring names** (the designer, from the prototype: "it's hard to remember which wrestler is which without some monikers or nicknames"; completes the generator review, H5).
- *Options:* wire in the naming generator (recommended); a quick nickname list; leave names as they are until the generator is reviewed.
- **Decision: wire in the generator.** Every wrestler is billed under a ring name from `gen/naming`, matched to his side, his heritage (read from his legal name) and the territory's region, which the seed fixes. About half are decorated: a quoted nickname ("Smilin'" Walt Sutter), a title (Doctor Zeller, Captain Jim McCall), a masked man (The Masked Inquisitor) or a foreign-menace heel (Baron Gunther von Lindenau). The rest work under their own names.
- *Telling men apart:* a ring name is unique in the territory and shares no gimmick word with a name already billed there: no second "Red", no Crimson Defender beside a Crimson Challenger.
- *Records:* the legal name stays on the wrestler, and the office knows it. The owner's roster entry carries `legalName` when the ring name hides or changes it, and the Roster file shows "Real name …". Everything the fans, the papers and the cards see uses the ring name.
- *No result moves:* ring names come from a new `naming` stream, and legal names are still drawn from `talent`. Engine 0.15.0, because names in event payloads and inbox items change.

**D119. The UI/UX pass** (the designer: the page's UI/UX "is making testing difficult"; Codex's walkthrough of 0.15.0, decided item by item, the recommendation each time).
1. *Office form at phone width:* labels sit above controls, full width; the hire and release menus list names only, and the chosen wrestler's grades, star power and record show underneath.
2. *Office screen:* "Current $2.00 → Proposed $2.25"; one compact budget box (production, promotion, total, cash left, the production estimate, one line on promotion raising expectations); the button reads "Confirm and review cards".
3. *Delegating with unsaved edits:* two buttons, "Keep my edits and delegate the rest" (only when the edit is valid) and "Use the office's proposals". The Ready screen gives a receipt of what will run and whose choice each was. The decision's controls come before delegation in keyboard order.
4. *Fast paths:* "Approve and run" beside "Approve and review"; "Delegate and run this week". A refusal or broken finish still owed opens before running. The Ready screen stays reachable.
5. *Play to week…:* pick a target (next big show, the tentpole, any week). The office decides the weeks between with the normal simulation, stopping at the target's first decision or a fold. An optional "Pause for refusals and broken finishes". A recap of each skipped week. An unsaved edit gets item 3's choice first.
6. *Card editor:* Loop and Saturday tabs with running times; one compact row per bout, opening one at a time; a sticky bar with the running time, "Go to first error" and Approve; swap menus grouped "Available" and "Trade with [bout]", with what happens to the other bout. Element IDs stay.
7. *Refusal:* the card and the planned finish on one line under the matchup; short action labels with one-line consequences; the booker's advice attributed; the wrestler files behind a disclosure.
8. *Broken finish:* a summary at the top; one expandable, attributed row per source; two modes, "Decide now" and "Look into it until next week", keeping unfinished choices; the final button names everyone affected.
9. *Results:* a summary at the top after Run (cash change, nights, the best match, any incident linked to its night); every night listed, expanding to its matches; critic's stars labelled.
10. *Feuds:* each feud leads with its status ("Eligible this Saturday · 21 completed weeks"); heat below; staleness on demand; the Saturday card links to eligible feuds.
11. *Files:* one wrestler file opened from anywhere a name appears; Roster search by ring or real name; broken-finish evidence links to its Inbox item; a Books week opens its report, with a cash and budget summary.
12. *Calendar:* the first file. Weeks to the tentpole, expanding to nights and towns; budget week, big shows and tentpole labelled; eligible blowoffs on each big show; played weeks with gate and best match. A "Next big show" link in the header.
13. *Layout:* a header with week, cash and next show, and an Office ✓ → Cards → Run step line. Desktop: desk left, files pinned right with goals. Phone: Desk / Files / Results tabs and one sticky action; switching keeps drafts and focus.
14. *Start and end:* start with a one-line setup, the guided challenge, "Enter a territory number", the last territory as a quick button, and the rules under "How to win"; a failed setup keeps the number and focuses the error. End leads with the deciding match, occupancy and cash gained; Saturday first with Official and Critic stars; "Replay territory N" and "Choose another territory".
15. *Look:* "territory office": the condensed display face for mastheads and headings, mixed-case Public Sans for matchups and controls, tabular figures; warm paper, ink and rust in light, navy and rust in dark, with clearer separators; states carry text labels as well as color.
- *Build:* three phases, each merged and published: A (items 1–5, 9), B (6, 10, 12, 13), C (7, 8, 11, 14, 15). One HTML file, vanilla DOM, no new libraries; the smoke-test IDs stay.

**D120. A title screen and New Game setup for the beta** (the designer's brief: Payoff is the game, Road to December its first scenario; the menu should grow into a choice of scenarios and, later, Open Play).
- *Title:* PAYOFF in Big Shoulders Display as the focus, with "Run a wrestling territory in the 1950s." under it, a small rust "Beta" kicker, and the menu framed by a thin ink rule with a short rust mark. On a fresh launch, New Game is the primary action. When a resumable save exists, Continue leads, with "Road to December · Territory 2 · Week 43" under it, taken from the save itself (older saves carry no menu labels, so nothing new is stored). A finished save isn't resumable. A damaged save is reported with Discard, as before. The page now opens on the title instead of resuming straight into the game.
- *New Game:* one screen. A scenario list (one card today: Road to December, "Beta scenario", the description, and three victory conditions under an expandable section) sits beside a compact setup panel; they stack below 760 px. The list is a radio group fed by a `SCENARIOS` table, so a second scenario is one more entry. Open Play is left out until it can be launched; it will sit beside the scenarios.
- *Setup panel:* Territory defaults to 2, the guided challenge. "Enter a territory number" sits under Advanced setup, with "Use territory 2" and a "Last played" shortcut. Difficulty shows Standard as a labelled setting: no presets exist in the engine, so the selector waits until presets have defined effects. A failed takeover (territory 172) returns here with the number kept, the reason beside the field, `aria-invalid`, and focus on the field. Back returns to the title and keeps the choices for the session.
- *Replacing a save:* Start scenario asks first when a resumable save exists, naming it. "Keep my game" closes the question and returns focus to Start scenario; "Replace it and start" begins the new run.
- *In and out of a run:* the masthead has "Main menu (your game is saved)". The verdict screen offers "Replay this scenario", with the same scenario, territory and Standard difficulty, and "Main menu".
- *Focus:* New Game focuses its heading; Back focuses New Game; Continue lands on the decision's heading; leaving a run focuses Continue.
- *Unchanged:* the engine, the save format, the single-file build, and every gameplay control ID. Only the start-flow IDs changed: `#new-game`, `#continue`, `#start-scenario`, `#back-to-title`, `#seed` (now under Advanced setup), `#seed-error`, `#confirm-replace`, `#cancel-replace`, `#to-menu`, `#replay` and `#main-menu` (was `#play-again`). `#start-challenge` and `#start-seed` are gone.
- *Tests:* the browser suite starts runs through New Game and resumes after a reload with Continue. New checks, in light and dark at 390 px: the fresh launch, the setup defaults and victory conditions, Back keeping the choices, focus after each step, Continue's caption and landing, and the replace question both ways. The territory-172 check now looks beside the field.

**D121. A working-desk visual design** (the designer: replace the generated-dashboard look with the density and hierarchy of a PC management sim built for repeat play).
- *Type and colour:* Public Sans in sentence case for everything a player reads or operates, with tabular figures and right-aligned numbers wherever values are compared. Big Shoulders Display only for the PAYOFF wordmark and event titles (the big show and tentpole bills, the scenario name, the verdict). A few neutral surfaces, thin dividers and one muted rust accent, in light and dark. Green, amber and red are kept for game states (goals, warnings, errors) and always come with words.
- *Shared parts:* status messages (`.msg` with `bad`, `warn` and `ok`, a left rule, a tint and a leading word); one badge style, used only for actionable states (Eligible, Blowoff, Broken finish, Booker's advice); ruled lists; tables with right-aligned figures; and three button weights: primary, default and quiet (`ghost` and `link`) for switching views, resetting and going back. Every decorative pill is gone.
- *The desk:*
  - A compact sticky header shows the territory, week, next big show (linking to the Calendar), weeks to the tentpole and cash.
  - A one-line strip covers last week: net, seats, gate and the best match, with broken finishes as linked warnings.
  - The decision sits on the page's only raised surface, headed by the week's steps, with hand-off controls in a quiet footer.
  - On desktop, the files are pinned on the right. On a phone, Desk, Files and Results are tabs.
- *The cards:*
  - On desktop, each card is a lineup: slot, matchup (with feud, estimate and heat underneath), winner, finish, minutes, blowoff on the big card (Eligible, or "3 of 4 wk", or "No feud"), and Edit.
  - One bout opens below its row for swaps and moves. The running time sits beside the card's title, in red only when over.
  - The sticky bar holds what needs fixing, "Back to the booker's version", "Approve and review" and "Approve and run", left to right in reading and keyboard order.
  - At 390 px each bout stacks: slot and Edit, the matchup, then winner, finish and minutes, then blowoff.
- *Other screens:*
  - The Office is a form in ruled rows, with help beside each control.
  - Refusal answers are ruled rows with their consequences; the payoff states its share of the gate.
  - The receipt is three columns.
  - The Calendar is a week list that opens to tables of nights.
  - The Roster is a comparison table (Ring, Talk, Look, SP) with a detail line.
  - The night-by-night report is a table with Min, Official and Critic right-aligned, and "sold out" beside a full house.
- *Period styling with a purpose:*
  - The title is a fight program's cover with double rules.
  - Event bills use the display face.
  - Newspaper clippings are set in a serif with a display masthead; office memos are typewritten.
  - Booking controls and financial tables stay plain.
- *New Game:* a list of scenarios (one entry) beside a detail and setup pane: the scenario's bill, description, victory conditions, then Territory and Difficulty rows, with Back on the left and Start scenario on the right. The flow of D120 is unchanged.
- *Unchanged:* the simulation, saves, keyboard behaviour, the single-file build and every tested gameplay control ID. Reports now also record each inbox item's channel; older saves lack it and show plain items.

**D122. Building a card bout by bout** (the designer: make the active bout the main screen; booking one match should feel like a complete turn, with the booker doing as much of the rest as the owner hands him).
- *Two ways in, per card:* the booker's proposal opens as a complete card, as before. "Book the main event" (loop) or "Build the card" (Saturday) opens the sequential editor at the main event for that card alone. "Use the booker's proposal instead" goes back. The card keeps the booker's usual size; "Bouts on this card" sits in the card's settings rather than being asked on entry.
- *One bout:* pick a running feud or two wrestlers. The feud list shows the pairing, the booker's feud grade (labelled as his estimate of the feud's heat, not a match rating), completed weeks, and whether it can end on this show. Wrestlers already booked on this card are unavailable, and the picker says which slot they're in. A pair already feuding shows the same feud line. Picking a pairing fills in the booker's winner, finish and length, which the owner edits. An eligible feud on a big show offers "End the feud in this match".
- *Lock and continue:* locking keeps the pairing, slot, winner, finish, minutes and blowoff, reserves both wrestlers on this card, and moves focus to the next open slot. A compact list shows the locked bouts, the slot being booked and the open slots; "Edit" reopens a locked bout. Locking is held back, with the reason beside the button, until a pairing is chosen, the length is whole minutes from 1 to 60, and the locked bouts fit the show.
- *The booker's two actions:*
  - "Booker suggests this bout" fills the slot, keeping a pairing the owner picked.
  - "Booker completes the card" fills every open slot around the locked bouts, within the time and the wrestlers left.
  - The booker shortens only his own bouts, down to 5 minutes, never a locked one or a length the owner set.
  - When the card can't be filled, he says what blocks it ("Cut 14 minutes", "Only 4 bouts can be filled…") and offers a specific fix: "Shorten the main event to 31 min" or "Book 4 bouts instead".
  - The completed card opens for review, then approval as before, where the refusal and show rules take over.
- *Primary actions:* on the loop, the proposal with Approve, and "Book the main event". On a big show or the tentpole, once a bout is locked, "Booker completes the card" becomes primary. While a card is being built, approval waits and its bar stops floating. The builder's own sticky bar keeps the running time, the reason Lock is unavailable, and the three actions in reach.
- *Engine:* `ai/assist.ts` (`feudOptions`, `feudGrade`, `suggestBout`, `completeCard`, `boutsToMatches`, `keptSegments`, `ringMinutes`). It is pure and draws nothing, so the simulation and the calibration report are unchanged. It follows the greedy booker's rules for winners, finishes, blowoffs (at the tentpole, or at a big show when the feud can't reach December fresh) and stamina. The feud grade puts estimated heat on a log scale: heat 1 is F-, 2 about D+, 3 about C+, and 6 A+.
- *Left out of this version:* "Rebook unlocked bouts". Persisting a half-built card across a page refresh: a refresh returns to the proposal, and the saved draft holds only complete cards. Shorter cards: show sizes are unchanged, because card size changes wrestler exposure, feud opportunities and the tuned economics.
- *The suggested playtest:* book one match on each October and November big show and two at the tentpole, then see whether those four choices shape the season.
- *Tests:* engine tests cover feud options and grades, a suggestion that keeps a chosen pair, completion around a locked 24-minute blowoff that the engine accepts, squeezing, a card that can't fit and its working fix, and wrestlers running out. Browser checks cover the brief's tentpole session end to end, the conflict note on a busy feud, the primary action on a big show, approval waiting while building, and an overlong loop card's fix.

**D123. The title is for the game; eras belong to scenarios** (the designer: the landing page is for Payoff, not the 1950s; Road to December happens to be set in the 1950s, and other scenarios will explore other eras).
- *Title:* no era. The line under PAYOFF reads "Own the promotion. Book the cards. Make the night pay off." The page title is "Payoff".
- *New Game:* a scenario selector and a difficulty selector. Each scenario carries its own era and span. Road to December reads "The 1950s · Beta scenario" in the list and "Beta scenario · The 1950s · October to December, year one" in the detail pane.
- *Difficulty:* a selector backed by a list of presets (`DIFFICULTIES`). Standard is the only preset with defined effects, so it is the only choice, with "More difficulty levels arrive once their effects are defined." Presets slot in as list entries once their effects are set; D120's labelled setting becomes this selector. The verdict's Replay line names the chosen difficulty.

**D124. Images, icons and portraits in a flat, modern-sim style** (the designer: the page reads as plain flat text; add images, icons and texture, following game-design practice).
- *Practice followed:* icons carry recognition beside their words, in one consistent family. Every person in a cast-driven sim gets a face, generated from parts with a limited palette. Portraits read differently from event art. Thematic art goes in the frame and in documents, never in the data tables. Contrast separates primary from secondary.
- *Style:* "Modern sim, flat", chosen over a fight-program print look and an arena-night look. Everything is drawn in code as inline SVG (`packages/web/src/art.ts`), so the page stays one file. Colours come from theme tokens, so light and dark both work. Side colours appear only in portraits: a face's blue singlet, a heel's red.
- *Portraits:* every wrestler has a procedural head-and-shoulders portrait fixed by his ID: face shape, skin tone, hair and colour, facial hair, brows set by side (level for a face, angled for a heel), and greying with age. A masked identity wears a mask. The engine's new `isMaskedRingName` reads masked status from the billed name's template ("The <colour> <role>", "The Masked …", "Mr. …"), so nothing is stored and worlds and saves are unchanged. Portraits appear in:
  - the roster (32 px) and the lineup and feud picker (overlapped pairs);
  - the builder's and the refusal's face-off (44–48 px);
  - the wrestler's file (88 px);
  - event banners and newspaper photos.
- *Icons:* one 24-unit family, 1.8 stroke, decorative and always beside words. They cover:
  - the header figures, the file tabs and the Desk/Files/Results views;
  - the week's steps, and a glyph for each decision on the desk;
  - the last-week strip and the roster's grade columns (with titles);
  - the states: Eligible, Blowoff, Broken finish, sold out;
  - the inbox channels (newspaper, memo, call);
  - the builder's and approval actions, Edit, Back and Start.
- *Larger images:*
  - Event banners (lights, crowd, ropes, the main event's portraits facing off) head the big show and tentpole cards and the verdict, with a plain rope strip on the loop card.
  - A territory map heads the Calendar: towns sized by population, the loop route in show order, and Saturday's town ringed.
  - The title has a flat ring scene under the menu.
  - Road to December has scenario art: an arena marquee on a snowy December night.
  - Venues are drawn by capacity: an arena, a hall, an auditorium, or a fairground tent.
  - Sports-page clippings carry a halftone photo of their subjects, so report items now also record `subjects`.
- *Texture:* minimal, as suits a flat style: soft light beams on banners and the title. The booking tables and money stay plain.
- *Unchanged:* the simulation, saves, every control ID, and the single-file build.

**D125. Management information: forecasts, boards and the week in review** (the designer, from play: pricing and booking are guesses without estimates of their effect; the Feuds tab is squished text; lists need standard sim filtering and sorting; results don't feed back into the next decisions in any way that tells the player something).
- *Rule:* every forecast is an estimate from what the office or the booker knows, shown as a range (fog of war). It never reads the true state and draws no random numbers, so the simulation is unchanged.
- *Ticket price (E1):* each price in the dropdown shows the week's expected gate. Below it, a per-town table for the chosen price: expected crowd range out of capacity, gate range, and the week's total with the take after payoffs and rent, against the current price. Each town's demand is worked back from its last loop crowd at its known price through the price response; a sold-out town shows only a floor. The range widens with fewer weeks of books and a weaker owner.
- *Card (E2):* per bout, expected stars as a range and the feud's heat now → after (▲/▼), with "ends the feud" for a blowoff. For the card: the expected best and average, which bouts are advertised, and the week's projected crowd and gate with this card against the booker's proposal. Live as the winner, finish or minutes change, in the lineup editor and the builder.
- *Feuds (E3):* a full-width Feuds board as a sortable table: both faces, a heat bar with last week's change, a weeks-built bar marked at the blowoff threshold, a status chip (Can end now, Ready by December, Going stale, Too late for December), the last result with stars, and where it's booked this week. The sidebar tab keeps a compact list with the same chips and bars, sorted by heat, and opens the board.
- *Lists (E4):* one reusable sim table for Roster, Feuds, Books and future lists: click a header to sort (again to reverse), filter chips, the search box, and a count ("7 of 10"); sort and filters are remembered per list. The Roster opens as a full-width board (side, age, the grades, star power, record, feud, this week's slot, pay); the sidebar tab gets a sort menu and the same chips.
- *Feedback (E5):* a "Week in review" replaces last week's strip at the top of the Office step. Each town's crowd is set against the forecast the player saw and its last visit, with the office's read of why it moved (price, the card's draw, town buzz, promotion) as estimates. Matches are set against the booker's star forecast, with each feud's heat move. Two or three takeaways link to the decision they bear on. The Books gain trend charts: weekly gate, crowd and net, and occupancy by town.

**D126. The Road to December playtest** (a playtest on v18/v19: the sequential builder works; book the marquee match, hand off the rest. Fix the draft loss, the verdict, booking advice and the phone flow first, so the next playtest can ask whether a player learns enough in October and November to make a better call in December).
- *Keep:* the sequential builder and the existing card sizes.
- *Default rhythm (F1):* on a big-show week, the Cards step opens straight into the Saturday builder at the main event; the loop card is the booker's unless the player opens it. After the main event is locked, "Booker completes the other N bouts" is primary and "Book the semi-main" secondary. On a loop-only week, "Use the booker's loop card" is primary, with editing one click away.
- *Never lose a lock (F2):* a hand-off checks both cards before clearing anything (I121), a refused week keeps the builds, "Change the cards" reopens the cards that were submitted rather than the stock proposal, and Continue resumes on the card and slot being edited.
- *The verdict (F3):* the end screen features the match the scenario's goal judged, by the official grade it used, and says how close it came ("Weasel vs Calder, 3.25★ · 0.75★ short of 4★").
- *Booking advice (F4):* the booker's recommended length sits beside the minutes field. Well beyond it, a plain-language warning says the likely cost for this pairing. The results say when a bout ran long for its pairing, where the simulation's time factor attributes the loss. This is D125's per-bout forecast (E2), done first.
- *Continue or end the feud (F5):* for an eligible feud, "Continue the feud" and "End it tonight" are an explicit choice: neither preselected, the booker's advice tagged on one with its reason, and Lock waits for the choice. The picker shows each feud's age and freshness (Fresh, Peaking, Going stale) beside the grade.
- *Phone flow (F6):* picking a feud collapses the feud list and brings the bout details into view; a compact summary (winner, finish, minutes, the feud call) sits above Lock.
- *Order (D125 and D126):* F2 (with the resume), then F3, then F4 with E2, F5, F6 and F1; then E1, then E3 and E4, then E5.

**D127. A sim's tagline, attendance without the money, a living December budget, and finishes that move heat** (the designer, from play).
- *Tagline (G1):* the title reads "Every feud. Every card. Every crowd." It is for a pro wrestling sim, not one role or one scenario.
- *Ticket price (G2, revises D125 E1):* the money was too obvious. The dropdown shows prices only. Beside it, one line gives the week's expected attendance on the loop as a range, with last week's crowd and price, updated when the price changes. The town table and the gate and take figures go. The week in review keeps crowds against the forecast but no longer suggests price moves in dollars.
- *Prospects (G3):* signing a prospect uses the Roster's look: portraits, names, side, age, record, the letter grades, and the file on a click. The release choice gets the same treatment for consistency.
- *Feuds and Roster boards (D125 E3, E4):* still to build, as decided.
- *The December budget (G4):* set in week 40 as now. From then on it stands in the Office every week with Raise and Cut. A raise buys less per dollar the closer the tentpole is (a rush premium), and a cut refunds less of what was committed (already spent and contracted), both worsening toward December: roughly 90¢ and 85¢ on the dollar in week 41, down to about 40¢ and 20¢ by week 50. The AI owner still commits once, so its calibration is unchanged. → override O107; engine 0.16.0.
- *Finish and heat (G5):* in an ongoing feud, a clean finish settles a little of the score (slightly less heat built that week), while a dirty finish or a DQ leaves it unresolved and builds a little more. The crowd's small goodwill cost for those finishes stays. The effect is modest, so match quality still leads. The forecast and the feud call show it. This changes the simulation: an engine update, with the calibration report re-run. → override O106; engine 0.16.0.
- *Order:* G1–G3 (page), then E3 and E4, then G4 and G5 (engine).

**D128. A promotion with a name, a Talent screen, difficulty as information, turns, a real calendar, and matchups for every bout** (the designer, from play).
- *Identity (H1):* the beta's promotion gets an authored profile, stored as promotion data: Harbor City Wrestling · HCW, "Promoting wrestling on the Harbor Circuit since 1946", home town Harbor City (by its town ID), a short history ("HCW made its name on weeknight cards in five towns. In the smaller halls, the same fans sit ringside every week and remember who cheated whom. Harbor City gets the big Saturday cards, and the Winter Classic is where the promotion settles its biggest score of the year."), a booking identity (long-running grudges and big Saturday rematches) and a brand preset (navy and oxblood). The circuit gets a display name (the Harbor Circuit), and the December tentpole a scenario event label (the Harbor City Winter Classic) while the schedule and scoring keep the tentpole's identifier. `Promotion.name` stays the source of the company name. History and identity are descriptive only for now. The page shows the introduction at the takeover, the name in the masthead, and the Winter Classic on the calendar, the December booking and the final report. Older saves get the same defaults. Later, Create a Promotion fills the same fields, and generated worlds use the existing promotion-name generator.
- *Talent (H2):* a full Talent screen replaces the Roster tab, with sub-tabs Your roster, Free agents (this week's prospects) and Other promotions (shown, locked until a later milestone). Signing and releasing happen there; the Office keeps a one-line summary with a button to open Talent, so it fits on one screen with the ticket price and the December budget. Standard sports-sim table: sortable, filterable, searchable.
- *Difficulty (H3):* three levels that change only what the page shows; the simulation is identical. Easy: projections with narrower ranges and the numbers behind them, so trial and error works. Normal: today's fogged ranges. Hard: no projections or forecast numbers, only letter grades, the booker's words and results after the fact. Chosen at the start and fixed for the run.
- *Turns (H4):* every wrestler shows a Face grade and a Heel grade (the simulation already keeps both skills). The owner can turn anyone from the Talent screen, counting on this week's cards. The new side starts at a discount that fades over about four weeks while crowds come round; a running feud whose two wrestlers end up on the same side is worth same-side value until it ends. One turn per wrestler per about 13 weeks. The computer owner never turns. An engine change.
- *Calendar (H5):* a real month grid (Monday to Sunday columns, one cell per show with its town; big shows and the tentpole marked), compact in the sidebar and wide in a dialog like the boards, instead of the diary list.
- *Matchups (H6):* the loop card is built like Saturday's, bout by bout, with the booker able to complete the rest. Each bout opens on a Matchups table: every reasonable available pair (both able to work, opposite sides first), the top 25 by projected stars, with projected stars, the heat it would build, feud status, weeks built and freshness. Running feuds are included and marked. Sortable, with filters (Feuds, New pairs, Can end tonight, Same side). Pick wrestlers stays for anything off the list.
- *Order:* H1 identity, H5 calendar, H2 Talent, H6 matchups, H4 turns (engine), H3 difficulty (once every forecast surface exists).

**D129. A bout's details one step at a time, with each option's outcome** (the designer, from play).
- *Steps:* once a matchup is picked, the bout's details are chosen in order: Winner, then Finish, then Minutes. Nothing is prefilled; each step opens when the one before is chosen, any step can be changed afterwards, and Lock waits for all three. The booker's call is marked on each step but not selected. "Booker fills in the details" still sets all three at once.
- *Each option shows its outcome:* Winner, the star power the win moves this week; Finish, the heat it leaves the feud with and how much of the star-power swing it allows, with the crowd's view of a dirty finish or a DQ; Minutes, the projected rating at that length. Easy shows the likeliest figure and its centre, Normal the fogged range, and Hard no projection: only the booker's call, marked, with his reason in words.
- *Minutes:* a row of lengths around the booker's (short of his, his own, longer, and past the pair's stamina), each with its projected stars and a "rushed" or "tired" mark, plus a box for any other whole number from 1 to 60.

**D130. The Feuds tab plans to December** (the designer, from play: "the Feuds tab still isn't useful").
- *What it's for:* planning each feud to the Winter Classic.
- *A strip at the top* names the Winter Classic's candidates: the feuds that can end there without going stale, by projected heat.
- *Each feud gets:*
  - its heat now, weeks built and whether it's on this week's cards;
  - a timeline of the weeks left to the Winter Classic, marking the big shows, where it can end, where it goes stale and its projected heat along the way (fogged by difficulty; none on Hard);
  - the booker's plan in one line: blow it off at a named big show, save it for the Winter Classic, still building (ready from week N), too young for December, or not booked this week, so it will end.
- *The loop card's banner* (a thin strip of crowd and ropes with no names) is removed: it read as stray red lines.

**D131. The weekly flow should feel like running a promotion, not managing an interface; the Winter Classic gets its own look** (a playtest of v34, Territory 2, Normal, desktop and 390 px).
- *Milestone:* a new player can open an ordinary week and run the booker's card without scrolling, book one Saturday main event without losing sight of the next action, and see which feuds the booker intends to end before approving. Then the Winter Classic should look and read like the night they spent twelve weeks building toward.
- *J1, the week's opening:* the Cards step opens on the booker's running order (compact, read-only) with two choices at the top: Run the booker's card, and Book the main event. On ordinary weeks running it is the primary action and fits without scrolling; on big Saturdays and the Classic, booking the main event is primary. No builder opens by itself (revises D126 F1 and D128 H6). Once a bout is locked, the one primary action is Let the booker finish the card, and the sequential builder stays for whoever chooses it. Beside approval and the hand-off, the booker's planned blowoffs are listed ("The booker plans to end two other feuds"), each of which the owner can keep going from there.
- *J2, a tighter bout screen:* once a winner is chosen, the step shrinks to an editable line and Finish comes into view; likewise Finish to Minutes. The tray keeps one summary line and one primary action, so the space goes to comparing the choices.
- *J3, the feud question answered:* hottest feud, strongest projected match and eligible to end tonight answer different questions, and the Feuds tab and Matchups say which is which.
- *J4, quick ordinary weeks and big nights:* an ordinary week's results read as one headline in the game's voice ("Harbor City sold out. Three towns missed the office's estimate."), with the tables a click away; the recap, the week in review and the results become one. No implementation status ("No forecast saved"). Big Saturdays get a named show bill with the announced main event, and a next-morning result that leads with what happened in the ring. A refusal gets room and names the card it affects.
- *J5, the look:* a restrained management interface with a local promotion's character. Keep the wordmark, the HCW crest, the compact running order and readable tables. The Winter Classic gets one piece of period show art: a two-colour letterpress fight poster in HCW navy and oxblood on newsprint, its name, date and hall in condensed type, the main event set in type, the Harbor City skyline and harbour, and no enlarged cartoon faces. It's reused as the calendar tile, the booking header and the result (with a RESULT stamp). Big Saturdays get a type-led bill instead of the generic ring banner. Working screens get fewer bordered boxes, a clear difference between primary and secondary buttons, and more room for the decision.

**D132. Start, stop and come back knowing what you were trying to do** (a playtest of the D127–D130 build and v35).
- *Order:* save slots, then a playable first week, then pinned plans. Five other features go to the backlog in the order given (BACKLOG 29–33): settings and dependable keyboard controls; undo for unsubmitted decisions with a "what approval commits" view; retry from the start of Classic week; a Promotion History of finished campaigns with personal bests by difficulty; and a recurring outside relationship that offers opportunities, plus a little sound and ceremony with a mute control.
- *K1, saves:* Continue, Load Game and Save As. Named slots, a rolling backup and export/import. Each slot shows the promotion, scenario, difficulty and week, so a Hard run needn't replace an Easy one. Every save from now on records each week's decisions. A save made by an older version is rebuilt by replaying those decisions on the new version from the same territory. A decision that no longer fits falls back to the office's or booker's choice, and the slot says "rebuilt on a new version: results may differ". Saves made before the log existed are kept read-only and exportable, with "Start again with these settings".
- *K2, the first week:* a short, skippable guide in week 40, offered on a first campaign and from the menu later.
  1. Accept the office's ticket price, with one line on what it does.
  2. Open the loop main event the booker picked and choose its winner and finish, seeing the projected outcomes.
  3. Let the booker finish the card and run the week.
  4. Read the result headline.

  "Blowoff" is explained the first time a feud call appears. On Easy each step also says why the recommended option works.
- *K3, pinned plans:* four plan types, pinned from the Feuds and Talent screens:
  - keep a feud going until a named show;
  - end a feud at a named show;
  - a wrestler doesn't lose before a show;
  - a wrestler gets a clean win before a show.

  The plans show in a "Your plans" strip at the Office and Cards steps. When the booker's card, a hand-off or your own edit conflicts with one, a warning names the plan and offers a one-click fix. When approval or a hand-off is about to break a plan, it asks first. Plans met or missed are noted in the week's headline.

**D133. Make the twelve-week story as easy to plan as a single bout** (a UI/UX and gameplay review of v39: territory 2 on Easy with the guide, territory 24 on Normal, territory 2 on Hard to the first big Saturday, 390 px in both themes).
- *Verdict:* it's a game now, for players who like a few consequential calls, watching the roster respond, and handing routine work to the booker. What holds it back most is that a single bout is easier to plan than the twelve-week story it's part of. The strongest approach found was to delegate routine weeks and take over when a result matters.
- *L1, a December plan from Week 40 (shortlist and nominate):*
  - The Feuds tab offers two or three headliner candidates, running feuds or new pairings, scored on time to build, the booker's likely stars at the Classic, and drawing power. The hottest feud and the best shot at 4★ are kept apart.
  - **Book this pairing** starts one this week. **Make it the headliner** pins one plan that follows it through the big shows to the Classic and always says the next thing it needs.
- *L2, the featured bout (choices first, list on demand):*
  - The picker opens on the booker's pairing, any plan due tonight (the headliner first), and **Choose another matchup**, which opens the full table.
  - On a phone each matchup is one full-width row.
  - Once a pair is picked, by the player or by "Booker suggests", the list folds and focus goes to the next unanswered decision, the feud call included. A blocked Lock links straight to it.
- *L3, closing the loop (your decisions, then your season):*
  - Under each week's headline goes one line for each owner decision that changed something: a refusal answer, a bout the owner booked and how it came out, a plan kept or missed.
  - The finale keeps the billed main event and its real result on the poster, shows the judged blowoff beside the goals, and lists the season's plans with their outcomes.
- *Smaller findings, fixed with these:*
  - The guide shows the takeover introduction before the price, and moves focus to the first winner option when it opens the bout.
  - The Office's "Last week" crowd is labelled as the loop nights, with Saturday listed separately.
  - A forecast range that crosses a target says it *can* clear it, not that it's "on course".
  - A save's name survives export and import, and Load Game shows each save's stage (for example *Cards approved*, *Classic finished*).
  - **Change the cards** sits beside **Run anyway**.
  - The week's line links to Books or the Inbox when a cash swing or a backstage incident makes them relevant.

**D134. Tabs across the top, and a feud planner that books the weeks** (the designer, 2026-12-01: "The sideboard approach with the roster isn't working… The calendar view isn't useful yet… We need some kind of feud builder where, when you lay the feud out, it shows the match each night of the loop, with the impact of the match").
- *M1, tabs:* **This week · Feuds · Roster · Inbox · Books** across the top, at every width. They replace the right-hand sidebar and the phone's Desk/Files/Results switcher.
  - This week is the decision desk with last week's result under it.
  - The calendar stops being a view of its own: its dates, towns and big shows live in the planner's week columns.
- *M2, the feud planner (a week-by-week script the booker follows):* for a pairing, the player lays out each week from now to the show where it ends:
  - a match, with winner and finish;
  - a promo, one cutting on the other;
  - the blowoff at a big show or the Classic.
  
  The booker's proposed cards book the script: its bouts are placed and locked, and the booker completes the card around them. The plan check warns when a week's cards stray from the script. The headliner plan (D133 L1) becomes a script ending at the Classic.
- *M3, the impact of each planned week, as the simulation works:*
  - **Night by night:** the same bout runs every loop night, as now (per-night cards were rejected: a large simulation change, with more decisions every week). For each night: the town, the expected crowd and gate, and the star power the winner takes.
  - **Week by week:** heat going in and coming out, since the simulation updates heat once a week from the week's matches, and the booker's star range for the bout.

**D215. The game hub: a franchise home screen inside a frame, every route leading back to it** (the owner, 2026-12-14: "I want B, franchise Home Screen. The circuit and grids can be pages or [tabs] on it.", "Let's plan on always going back to a central hub.", "A" [the 1952 fight poster], "A" [a call opens in a panel over the hub], "B" [through the night, then home], "Yes, let's do it. Let's take the time to get it right. Nobody is expecting this." [B built the C way], "shouldn't it be era agnostic and unbounded?" [Prestige], "Apply the hub amendments, then resume Task 5" [the design review]; spec `docs/superpowers/specs/2026-12-14-game-hub-design.md`, plan `docs/superpowers/plans/2026-12-14-game-hub.md`, mock `design/hub/`). Step 1 of four (the hub and the frame; then decisions as cards, the pages one at a time, television-style big moments). The owner, on This week: "This still feels very much like a website form, and not a viable AAA game yet."
- *The central board:* a franchise home screen (Home) in place of This week: the week's night and its main event as a face-off, this week's calls, and tiles for the top star, the hottest feud, the gate, the big date and the Courier. Chosen over a territory map or a feud web.
- *The frame:* a top bar with the crest, the week, cash, the scenario's countdown, the promotion's Prestige, a menu and one week button, the frame's only primary; tabs Home, Card, Roster, Feuds, Circuit, Books, Inbox, Office. On a phone, a bottom bar of Home, Card, Roster, Feuds and More, the week button full width above it.
- *Prestige:* the promotion's own (`world.promotion.prestige`), an unbounded standing value, so it is shown as a number ("Prestige 1,240"), never a letter, the same at every difficulty, with no change figure in step 1.
- *Calls and panels:* every decision of the week is a call on Home, stamped in words (Needs an answer, Your call, Waiting, Optional). Tapping one opens a panel over the hub (a native modal dialog; a sheet from the bottom on a phone) holding today's section for it, unchanged.
- *The hub rule:* every in-game route leads back to Home. Run the week goes through the night (the results in the frame), then Home. Panels, Escape on a tab and Play ahead land there too.
- *The look:* the 1952 fight poster (cream stock, navy ink, rust red and gold), with a night version, as a new token set that every old page takes through its remapped tokens. Chosen over a modern broadcast look, borrowing its big numbers and its bright end-turn button.
- *How it's built:* B built the C way: a new frame in Preact (11.2.0, pinned exactly, the page's only runtime dependency) around today's pages, which move into components as step 3 redesigns them; its view models are pure, unit-tested functions. A one-shot rewrite (C) was the right end state and the wrong path to it.
- *The design review's amendments (2026-12-14):*
  - the frame's phone layout applies at 760 px and narrower (the mock's rule); the old pages keep their 640 px rules;
  - a panel that hosts a desk is page-wide, `min(940px, 100vw − 48px)`, the call's 480 px, and the builder never goes in a panel (at the cards the desk is the Card tab);
  - changing the Office from any door goes through `reopenOffice`, which keeps the call and the built bouts;
  - the week button has two lines, the label and what pressing does or where it stops, and no state leaves it disabled;
  - the Inbox carries no unread count: Home's count is the owed calls only;
  - no change figures on step 1's tiles (they wait for the Progress design's weekly record);
  - heat is shown through one helper, `heatShown`, which on Hard gives the grade, its bar snapped to the grade's band.

**D216. The shortlist is the same on every difficulty** (the owner, 2026-12-14: "Keep the shortlist the same on every difficulty"). Difficulty is information only (H3): it changes what the player is shown, never what the game or the office does. The December headliner shortlist and the big show's shortlist beside it ("Best match on paper") pick the same pairings, in the same order, with the same tags on Easy, Normal and Hard at the same game state, by the Normal logic: the heat going in, the booker's stars, the 0.75★ credible window. The Home date tile's count of the shortlist's running feuds is therefore equal on every level. Hard still shows no figure: its rows keep the heat as a grade and no star figures or heat decimals, and a tag names only the goal mark ("Best shot at 4★"), which Hard already shows. Supersedes the Hard-only shortlist ("Hottest now", no best shot, ranked by today's heat).

**D225. New Game opens on A year from scratch, with the storylines behind one menu** (the owner, 2026-12-12: "I want the sandbox to be the default mode, then you can pick storylines within it if you want. Also, on full size screens, I want to avoid having things below the scroll line."; 2026-12-14: "There's no scroll options here. Didn't I have an idea of collapsing all storylines behind a menu?"; "just do it" on the design below). A screen redesign only: a storyline still starts its own state, so choosing one starts that storyline, not the sandbox.
- *The default, on every press:* New Game opens on A year from scratch (`setup.scenarioId` starts as the sandbox's id, and every press of New Game sets it, and the booking style, back to the sandbox's, so a storyline chosen earlier or the demo's Road doesn't carry over; the territory number, level and guide are kept for the session as before). Play Demo, redraft, Start again with these settings, Replay and the beta playtest launcher each set the scenario they need and are unchanged.
- *The list goes:* the left column of scenarios is removed; the feature panel (scene, title, challenge, description, span, Victory conditions or How it's scored, then Difficulty, Random territory, Customize and Start) takes the full width.
- *One Storylines menu in the head row,* beside the heading and Back: a quiet bordered button reading "Storylines" (sandbox chosen) or "Storyline: <title>". Open, it is a popover: A year from scratch first with "The full game: draft a roster, year after year", then the six storylines in the old order, each with its title, pitch and "era · badge". The radios keep their ids (`scenario-<id>`, `name="scenario"`) and their handler. Between the sandbox row and the storylines a small label reads "Or start from a storyline". Only a click, Space or Enter on a row chooses it (the arrow keys move between rows without choosing); choosing closes the menu, redraws the panel and puts focus on the scene's title. The menu is always drawn closed. Escape closes it and returns focus to the button; so does a click outside, unless the click lands on a control that takes focus (then that control keeps it); Tab or a click that leaves it closes it, and a click on a control that redraws the page (Random territory, a level) closes it first.
- *No page scroll on a full-size screen:* at 1280×800 and 1440×900, for the sandbox and every storyline, with Victory conditions and Customize closed, the whole setup fits. On a window under 861px tall the scene is cropped from its foot (the empty cobbles) by 60px at 4×, keeping whole pixels per scene pixel; no copy is cut. The open menu overlays the page. A phone may scroll but never sideways.
- *Not chosen:* keeping the list and shrinking it (still a column of seven that crowds the panel); making storylines lenses on the sandbox (the later project, BACKLOG 71 and 86).

**D226. The title as an arena on wide screens** (the owner, 2026-12-15, on an iPad: "On an iPad, slash page is unnecessary shrunk to the middle of the screen."; then "Arena-dark, edge to edge").
- *The problem:* the title painting is a strip about 3.8 to 1. Held to 1100px on paper, it filled a third of a 4:3 iPad and left paper above and below; filling the screen by cropping would cut away most of the painting.
- *The look:* where the menu sits on the painting (880px wide and up), the title screen's page is the painting's own dark (#142337, its plain right side), the painting runs edge to edge, and its top and bottom fade into that dark, so a tall screen reads as the arena. The menu stays on the painting's right; the rare notes and the beta's panels sit on cards under it. Narrower than 880px, and on every other screen, the page is paper as before.
- *Not chosen:* a taller painting (best on an iPad, but waits on new art; it can replace this strip later without changing the layout's rule); a wider strip on paper (still paper above and below on an iPad).

**D222. The title on one screen: the menu on the painting, Continue opens your game, the fine print in Settings & info** (the owner, 2026-12-14, on the live title: "The vertical stacking seems like a waste of screen space. Also, 'continue' should bring up a menu, not show the details on the screen. It's too messy. Get rid of the fine print at the bottom."; "Your game + Resume" [the card]; the fine print into a panel rather than dropped; "Approve, build it" [the spec]; spec `docs/superpowers/specs/2026-12-14-title-menu-design.md`, plan `docs/superpowers/plans/2026-12-14-title-menu.md`).
- *The menu on the painting:* on a wide screen Continue, Load Game and New Game sit under PAYOFF and the tagline in the painting's plain right column, then a small Settings & info link; the title fits the window with no scroll. On a phone it stacks: painting, cover, buttons. Beta testers' playtests and replies stay below.
- *Nothing printed under a button:* the line under Continue goes; Play Demo's and Resume roster draft's lines become the buttons' tooltips.
- *Continue opens a card:* your game (promotion; scenario and difficulty; week, date, stage and territory; "rebuilt on this version" when it applies), a primary Resume (which reads the autosave when pressed, as Continue did) and an Other saves link to Load Game. A finished game's paper still due reads "Read the final paper" on the title and on the card.
- *Settings & info:* the Motion setting (and Sound when it lands), feedback, a signed-in tester's line, then the build, privacy, copyright and Credits, in a panel. The card and the panel are dialogs like the page's others: Escape or Close shuts them and focus goes back to the button that opened them; Feedback and Reports close the panel first.
- *Kept as warnings, not fine print:* the last game that can't be continued, the roster draft's notice and a damaged autosave's Discard show under the menu, in its column.
- *Not chosen:* dropping the fine print outright (loses Motion's home and the build number testers quote); merging Continue into Load Game (the commonest action would need a pick from a list).

**D221. Star power in numbers, for each wrestler** (the owner, 2026-12-13, from the phone: "Being able to see the numerical impact of the feud and heat really helps. The same would be true [for] star [power], although we likely need to show it for both fighters individually"; "A" [numbers for the booker's winner until a pick, labelled]; "Yes" [the spec], and the plan approved "as written"; spec `docs/superpowers/specs/2026-12-13-star-power-numbers-design.md`).
- *The table:* the Finish step's Star Power cell reads "Reilly +10.5" over "Mangler −10.5" for every finish (a draw "0" for both; a change that rounds to zero is "0", never "+0" or "−0"). The header reads "Star Power, if Reilly wins": the owner's pick, else the booker's marked winner, else his first idea's winner. Easy shows one decimal, Normal whole numbers, Hard none (no column, no note). One note under the table: "Star power before what the match itself earns them."
- *The Winner cards:* each shows "Star power 38 → 48.5 with a clean win" (or the chosen finish; just "Star power 38" for a draw or a move under 0.05) as its one star power line. The owner, 2026-12-14: "Keep only the new line", so the call fits a 360-px phone; the old "takes about ... star power from ..." sentence stays only in the card's tooltip, and a refusal risk still shows. Hard is unchanged (no numbers).
- *Amounts:* the engine's own sum, `winTransfer` (exported from the engine and used by the week's tick, so the page cannot drift): start-of-week star power, the finish, the 2-0 sweep's x1.25 and the premise blowoff's payoff (+15%), times the nights the bout runs this week. The one gap: a blowoff won with the winner's signature move lifts by the town's recognition of the move on the night, which isn't known when booking, so it isn't shown. The bar is sized by the winner's gain at each finish on the one scale over the table, replacing the old shares of the swing. The Winner card reads "Star power 38" with no arrow when the two ends round alike, as the table's "0" does.

**D218. The promo ends: the opener warms the house, the closer sells the next show** (the owner, 2026-12-14: "Build the rules now", "He uses them on purpose" [Stan opens or closes the show when it pays], "Make it noticeable" [the opener's size, below]; spec `docs/superpowers/specs/2026-12-14-promo-ends-design.md`, plan `docs/superpowers/plans/2026-12-14-promo-ends.md`). BACKLOG 81, option B: the first release (D211) gave the show's opening and closing promos only a promo's own effects.
- *The rule (engine 0.66.0, on every new game; older saves keep D211's promos):* a promo before the night's first bout (the opener, at the bottom of the card as it reads) multiplies that bout's rating by `PROMO_OPENER_LIFT` (1.08), one lift a bout however many promos open; a promo after the main event lifts that town's next show's demand by `PROMO_CLOSER_LIFT` (2%), spent at the next show there whenever it is, one waiting lift a town, a newer one replacing it. A spot counts as D211's place does: the speaker works that bout, or, before the first bout, his target does. The market's show takes no closer's lift and leaves none; a cancelled show spends nothing. Its own flag on the world (`promoEnds`), read only with the promo rules.
- *The sizes (`sim promos`, docs/PROMOS-REPORT.md):* the spec asks for a lift "a player notices, but smaller than one step of a feud's heat on the same bout".
  - *The closer:* +2% of a lifted show's demand, the largest round size under one step (a step is +2.6% on a main event's demand; a full house can't grow, so the crowd it brings is about +1.1%).
  - *The opener:* on an opener the spec's two halves conflict. One step of a feud's heat there is only ×1.035, about +0.02–0.03★, so the largest lift under it (×1.03) added +0.02★ to a lifted bout: invisible in a rating shown to the ¼★, and "+0.01★" or "+0.00★" in the editor. Told of the conflict, the owner ruled (2026-12-14): "Make it noticeable". So "smaller than one step" gave way. ×1.08 is the smallest round size at which a typical first bout gains +0.05★ or more (the plan's target): the median first bout (about 1.5★) gains +0.067★, and on seeds 1–100 every night's first bout gains +0.070★ on average, 77% of them +0.05★ or more. The booker's own lifted openers gain +0.060★. That is more than one step of a feud's heat on an opener (+0.026★ on the same bouts).
- *Stan:* he puts a building feud's promo before the opener when its pair works the opener and the spot is worth more than after the bout (`openingWorth`: the bout's lift before it, the before-promo's heat and the opener's together, against what the same promo after a loss adds to the bout's heat multiplier through the feud's heat), still one promo a feud on the loop card; a main-event feud's promo, after its bout as before, closes the show. Over a season he opens the show less than once and closes it about 44 times; the closer's crowds are worth about $4,000 a season to him.
- *The page:* the promo editor names the spot ("Opens the show: first bout +0.07★", "Closes the show: next crowd in Millbrook +2%"; Easy the range, Hard words only), and at an end whose place doesn't count says what it needs. An opener that counts never reads "+0.00★" or "+0.01★": a weak first bout reads "under +0.02★ (a weak bout gains little)". The results add the lift to the promo's line, and a night a closer lifted says "Crowd +2% from the last closing promo here". A night already full says so, with no claim of a bigger crowd: "A full house, 1,800 of 1,800: the last closing promo here lifted demand +2%, but the hall held no more" (Hard: "A full house: the last closing promo here had no room to bring more").

**D214. Every ordinary week opens on the player's call of the main event** (the owner, 2026-12-13: "A" [every routine week opens on the call], "A" [the Office as one line on it; weeks with Office business owed still open on the Office], "A" [big weeks call Saturday's main event], "A" [nothing pre-ticked, the booker's choice marked], "A" [the week turn and last week fold to one line each on a phone], "Approve" [the spec]; spec `docs/superpowers/specs/2026-12-13-call-the-main-event-design.md`, plan `docs/superpowers/plans/2026-12-13-call-the-main-event.md`). BACKLOG 78's "first three minutes": testers ran weeks on the booker's card without noticing they had decided nothing.
- *The opening:* a week with nothing owed takes the Office as it stands (the office's suggestions or the player's pending edits) and opens on the call: the booker's main-event pairing and format, a Winner step and a Finish step from the builder's own steps (so the figures can't disagree), nothing ticked, the booker's winner and finish marked "Stan's call" with his reason. Owed business (the opening price, the December budget, a station's offer, the commission, a visitor's or a bidder's ask, the guide's price) still opens on the Office. The Office shows as one line on the call, "Ticket $1.50, as last week · Change".
- *Lock:* "Lock & fill five bouts" ("Lock & fill both cards" on a big week) writes the pick onto the booker's main event and keeps his other bouts as proposed (the plan's ruling, against the spec's refill around the slot: the undercard doesn't depend on the winner). "Book every bout myself" opens the builder; "Different pairing or format" opens it on the main event. "Run the booker's card" leaves the routine bar; handing the week over stays in Delegate….
- *Plans and the blowoff:* a main event the player already scripted opens ticked, marked "your plan"; the booker's planned blowoff reads "Stan ends the feud tonight" with "Keep it going".
- *Big weeks:* the call is Saturday's (or the Classic's) main event; Lock fills both cards.
- *On a phone:* the week turn and last week's results fold to one line each above the call (640 px rule only).
- *The guide:* its steps are the Office, the call, the run and the result; the call is the guide's main-event step.
- *The Courier:* a week with a call leads with it: what was called against what ran, the forecast crowd a night against the house (Easy and Normal), the feud's heat before and after (words on Hard), and one decision for next week. The week in review ends on that decision. A delegated week has no lead.

**D217. The title page opens on the painting, with PAYOFF on its plain right side** (the owner, 2026-12-14, on the live title at about 1000×560: "This is our homepage, and our primary image isn't fully visible on the homescreen with scrolling."; then "Go with PAYOFF on the painting"; spec `docs/superpowers/specs/2026-12-14-title-hero-design.md`, plan `docs/superpowers/plans/2026-12-14-title-hero.md`).
- *Wide (above 640px):* one banner opens the page: the whole title painting at full strength, up to 1100px, with the kicker, PAYOFF and the tagline on its plain right 42% (the side the painting leaves quiet for a wordmark), sized to the banner and in fixed light ink whatever the theme; the menu and the footer follow. At 1000×560 the painting, Load Game and New Game all show without a scroll.
- *Phones:* the banner is the painting's lit ring; the cover, with its double rules, sits under it. The flat fallback art never takes text on it.
- *Not chosen:* moving the strip above the wordmark as it was (B): at 1000×560 the full-size wordmark pushed both buttons below the fold.

**D213. The match finishes painted as layers the game assembles, heads from the portraits** (the owner, 2026-12-13: "A, with one important refinement" [layered compositing], "C" [a women's style frame now], "B" [two paintings per finish], "A" [separate files, loaded when needed], "Approved" [the brief]; brief `docs/art/FINISH-BRIEF.md`). BACKLOG 76's next step, after the scenes (D212): the finishes are "the emotional payoff of the entire game."
- *The art:* the seven ring-shot finishes (belt, knee, slam, tap, stoppage, decisive, called off), each as two paintings, the moment and the hand raised, in the 1950s program-cover treatment, in the painted arena under its lights, one camera at 5:3. Bodies are painted for every build (light heavyweight, heavyweight, giant; lean and strong for the women) as winner and loser, with separate grey skin and trunks layers the game tints; the heads are the existing portraits cut out, placed by a manifest (chin, crown, turn, shade), faces within 35° of camera or covered, never mirrored. The biggest risk named: the pasted-on head, above all in submissions and on the mat.
- *Review first:* style frames (the Midnight Condor raising the belt; Abe Slade and Flash Radford in a submission, both ways; a women's submission) reviewed at 200 px and 480 px before anything else is painted.
- *In the game (later, once the art lands):* finish art ships as separate files beside the page, loaded when a finish is shown, with today's pixel ring shot as the fallback; the page stays under its 6 MiB budget.

**D212. The painted scenes inside the game file, the game's words on their signs** (the owner, 2026-12-12: "Go ahead with wiring the painted scenes", "Ok" [batches 1–3 now, batch 4 after], "That works." [the plan]; spec `docs/superpowers/specs/2026-12-12-scenes-design.md`, brief `docs/art/SCENE-BRIEF.md`, plan `docs/superpowers/plans/2026-12-12-scenes.md`). BACKLOG 76's second step, after the portraits (D210).
- *The art:* batches 1–3 from `scenes-art`: the Harbor City arena outside (with its snow variant, bulbs and walkers), inside (an empty house with each stand's crowd, the standing row, the cheer, the ringlight and the belt as layers), the marquee close-up (ladder, crate and arm), the title, the road (snow variant, car and beam), the small hall (snow variant), the four circuit buildings and the Courier's ring. Masters are 4× the game's drawing units.
- *In the file:* `pnpm art:scenes` derives WebP copies (q80, alpha q80) at 0.75 of the master (the title at 0.5) into `art/scenes/derived/` with an index in game units; the build packs them as data URLs into one `#scene-data` block **ahead of the script** (the title screen draws them in the first render), under a 1.25 MiB scene budget and the 6 MiB page budget (the build fails past either). `img-src data:` holds.
- *The words are the game's:* every sign is blank in the painting and set by the game in the display face, in capitals, in the sign's ink, shrunk to fit its box: the marquee, the blade, the route sign, the halls' signs and boards. The marquee close-up sets its letters as equal tiles, so a change of bill still puts the new name up one letter at a time.
- *The moments stay:* the bulbs, walkers and snow on New Game; the arena's crowd revealed to each stand's share of the seats (ringside from the centre, the side stand from the right, the far stand bottom-up), the standing row and cheer on a sellout, the belt on a crowning night; the road's car driving in; the marquee's letters down and up. Reduced motion and Motion off show the stills.
- *Rulings:* the standalone belt isn't packed (the arena's belt layer shows it now; batch 4's wall and frame bring their own); falling snow stays as soft dots over the snow variants; the far stand is one layer. A scene missing from the file draws as the pixel art, with no error.
- *Next:* batch 4 (the wall and the paper), approved (2026-12-13) on `scenes-art` (b153725), in the release after this one.

**D211. The owner books the promos: rows in the running order, each with a focus and a tone** (the owner, 2026-12-12: "Promos as rows in the running order", "Split, managers and valets in release 2", "All three." [costs of a self push], "B. …tweener…" [off-side tone costs a little of the current side], "Approved, plan and build it"; spec `docs/superpowers/specs/2026-12-12-promo-editor-design.md`, plan `docs/superpowers/plans/2026-12-12-promo-editor.md`). BACKLOG 75, release 1.
- *The rule (engine 0.65.0, the promo rules, on every new game; older saves keep today's promos):* a promo has a speaker (in a bout that night, or there for the promo only), an optional target on the card, a **focus** (sell the match or sell himself) and a **tone** (get over or get heat), and is placed **before or after a bout**. Selling the match builds the feud's heat as today with a small Star Power gain; selling himself pays the speaker much more Star Power, but gives the feud nothing that week, cools it and costs his feud rival a little Star Power when aimed at him, and pays less each week in a row. Tone builds the grade it points at; off his side, it also costs a little of his current side's grade. Before a bout it lifts that bout's heat tonight; after it, the winner's self push pays more and the loser's match push for heat turns the loss into feud heat. A promo-only speaker weighs as the opener and is paid; one hurt or away that night doesn't run. Constants in `rel/promos.ts`, tuned by `sim promos` (docs/PROMOS-REPORT.md): the dilemma holds both ways, and the booker's own promos stay within a tenth of a season's spread of today's.
- *The booker:* still books promos on the loop card only, one per building feud, selling the match on its side's tone after the pair's bout, a rare self push; his call is marked on the editor's Focus and Tone steps, with his reasons on Hard.
- *The page:* the card's running order holds promo rows between the bouts, the main event at the top as the card always read, so a promo after a bout sits above it. "+ Promo here" between any two rows; each row moves up or down, switches between after the bout above and before the bout below, drops, and opens the step editor (Speaker, Target, Focus, Tone) with each choice's effects (Easy ranges, Normal numbers, Hard words only). The time bar counts every promo row and says when another would cost a match. A promo whose bout leaves the card needs a place, and the cards can't run until it has one. The results put each promo in the night's running order with what it did; the week in review names the biggest; the Talent file lists a wrestler's last six promos and what his promos of the last eight weeks did to his Face and Heel grades.
- *Next:* release 2, managers and valets as speakers; ringside interference later.

**D210. Painted portraits inside the game file, matched from the world** (the owner, 2026-12-12: "Inside the game file, go with your pick", "Design approved, write the plan"; spec `docs/superpowers/specs/2026-12-12-portraits-design.md`, brief `docs/art/PORTRAIT-BRIEF.md`). The flat geometric faces gave way to painted busts, the first step of BACKLOG 76's art direction.
- *The art:* 18 named portraits (territory 2's fixed cast, the Weasel and the Midnight Condor to Professor Kruger, and Stan Colter), a pool of 78 by division, mask, build and age, and 4 staff stand-ins for bookers elsewhere; masters in `packages/web/art/portraits/`, each reviewed on a contact sheet.
- *In the file:* `pnpm art:portraits` derives a 144 px head and a 300×400 bust per portrait (WebP, committed under `derived/`); the build packs them as data URLs into one `#portrait-data` script, under a 3.5 MB portrait budget and a 6 MB page budget (the build fails past either). The page stays one file and the site's `img-src data:` policy holds.
- *Who gets which:* read from the world alone, so saves carry nothing new and every older save shows portraits. The named cast by id and legal name on territory 2, with the mask matching; the booker by name, else a staff stand-in of his age; everyone else from the pool by division, mask and build, in the same age band or the next one over (never under-30 to 37 and over), scored 10 × uses + 30 × veterans who wore it + 4 for the next age band + look mismatches, handed out over everyone the world has created in id order, departed prospects included, so nobody's face changes when someone comes or goes. No match keeps the drawn face.
- *On the page:* every portrait the page draws (roster, files, cards, Show File, Courier photographs, champion's photograph) shows the head up to 72 px and the bust above it, in the same frame; ink prints tone the painting. The booker's notes carry his 48 px face. The arena's crowds stay drawn.
- *Next:* the rest of BACKLOG 76's direction (scenes, type and palette), then the promo editor (75) and the universe (71).

**D209. A feud is declared or grows, and the Feuds tab is one table** (the owner, 2026-12-11, on 0.63.0's Feuds tab: "Let's deprecate all parts of the Feud tab except for this part at the bottom [the All feuds table]… That same format should be used to identify and select feuds, too", "I want it to be that a feud can be declared by the booker explicitly, or can develop naturally if heat gets above a certain threshold. I also want buttons on each row for 'select this feud'. Like booking a match", and on the week-by-week planner, "It sits in a liminal area between full auto booking… or full manual booking… So I'm not sure it really adds much"; `docs/superpowers/specs/2026-12-11-feuds-table-design.md`). Any two wrestlers who shared a card became a program that week and one week apart ended it, so the tab filled with one-week "feuds" that were only pairings.
- *The rule (engine 0.64.0, the feud rules, on every new game; older saves keep the old rule):* a feud is **declared** (by the owner on the week's cards, in the decision log; or by the booker, as the programs he starts) or **grows** when a working pair's heat crosses `FEUD_GROW_HEAT` (1.2: two good matches for a median pair) from below. A pair that works together and isn't a feud still builds and spends heat, with no built weeks, staleness or blowoff. A declared feud never ends for a week apart: it lapses after 3 weeks in a row without a match (`FEUD_LAPSE_WEEKS`; a week either is out pauses the count); a grown one fades under 0.85 of the line (`FEUD_FADE`); any feud ends at a blowoff, a wrestler leaving, or a Drop. After a blowoff or a Drop the pair cools down for 8 weeks (`FEUD_COOL_WEEKS`): it can't grow and the booker won't declare it; the owner can. One feud per wrestler. Measured in docs/FEUDS-REPORT.md.
- *The page:* the Feuds tab is the All feuds table. Start a feud above it lists pairs that aren't feuding, in the same row (heat, forecast stars, style fit), and opens the storyline (the booker's three routes, his pick marked), the ending show and the premise in the row; Start this feud declares it. Every row has **Book this feud**, which puts the pair in the next open bout with this week's planned winner and finish, locked, and opens it in the builder; with no open bout it asks which bout it replaces, in the same row format. A row opens to its storyline, the next weeks in words, the booker's call, the last result, and Change storyline, Change ending, Drop (or Take it over for a feud the booker runs). An Ended filter, labels for the hottest, the best on paper and the eligible, and "⚑ Week N off script" when a week strays, with **Re-plan from here** beside Book it as scripted. The goal panels and the Classic strip moved to This week; the Book a feud panel, the week-by-week planner, the Running feuds panel with its heat strips and the quick chips went. The December shortlist uses the same row.
- *The storylines under the rules:* Road to December's blowoff bar is 3.25★ at a sellout (4★ before), The First Champion's defense 3★ (3.25★), Television Bids' money $26,000 ($28,000); the others unchanged (docs/FEUDS-REPORT.md). Three Saturdays' Easy star plan now trails `local-loss` on fresh seeds (recorded, not tuned).
- *The designer's calls:* a grown feud the booker keeps stays grown, and every feud counts toward his cap; the tuning target is the total starts, matched to the old booker's programs that ran a second week (29.5 a year; 25.9 at the line), so the rate won over "about three matches"; the declaration week never counts toward the lapse; under the rules Start a feud always starts this week; the owner's declares and drops ride on the week's cards as a desk carrying its week, so a stale desk never re-declares; Book this feud works on the builder's slots and starts from this week's card when the builder is untouched, so the booker's other bouts stay his; it books the big card only on the payoff week, and clears any other unlocked bout that books one of the pair; the row's flag reads the plan check, so it shows once the card is finished, while the builder's reads the bout; a missed week flags too; a declared feud's ending replaces the pinned End plan for that pair, and pair plans aren't offered on a scripted feud.
- *Next:* the booker declares late toward December: in 26 of 100 Road runs the office reaches the Classic with no feud built long enough to blow off (a change to him is the owner's call).

**D208. The screen is the game, help looks like help, and a table holds values, not sentences** (the owner, 2026-12-11, on the Free agents page: "This page, especially the 'more than is left' column, feels very LLM/template generated. Fix it, and change the house style to avoid things like that", then "The text on the screen feels very meta. We need pop up windows, or tooltips, or something else. But the game should feel like the game, and things to help you in the game should be identifiable and different."). D183 put mechanics on demand for This Week; the Talent screen still explained itself in its own prose, and its table said the same words on every row.
- *The finding:* every unaffordable free agent carried "more than is left" in red beside a dead Sign, while the one fact that explained it (what was left) sat in a caption only a screen reader heard. The Record column said "reliable record" fourteen times under the header Record; Potential said "Not yet scouted" and Side "to be decided" row after row; the rules (one signing a week, the allowance's departures rule, turns, what the grades are) sat in notes above and under the table, in the same type as the game.
- *The rules (added to the shared rules, docs/SHEET-PLAN.md):* **Game and help** and **No template phrasing**. The screen shows the world's facts and the characters' judgment; how the game works goes in a help card, drawn in its own colour (indigo, used for nothing else) with a **?** mark and a **Help** kicker, opened from a dashed button beside the screen's heading. A condition true of many rows is said once above the table, as a figure; a cell is a value; red is for a loss or a broken rule, not a price.
- *The Talent screen, the first pass:* "Hiring allowance: $X left, for signings through week 8" above the Free agents; Sign off with no note, described by that line, its title giving the charge against what's left; the Charge column in ink; Record reads Reliable, Mixed or Trouble; an unread grade is "?" and an unset side or slot "—"; the room to hire reads as figures; "This week:" names only the moves set ("no roster changes" when none); the rules and the estimates note move into **How talent works** (signing and releasing, the allowance or the room to hire, the grades, turns, the record).
- *The owner's playtest, the same day (four reports and one ask):* "The game seems to be firing my wrestlers on its own. I never told it to release any wrestlers"; "You can't scroll right on this screen"; Channel 6's withdrawal, "Why did I get this? I never had an option to respond"; the renewal panel, "Some of this is better, some of this is meta"; and "make 'Book a different main event' a prominent button on the bottom of this screen".
  - *Nothing is chosen in the owner's name.* The Office's draft started from the office's proposal, signing and release included, so a week whose office wanted a release opened with "Releasing …" already set, and Review cards carried it out. The draft now starts with nobody signed or released; the office's picks are advice, said beside the Talent summary and on the Talent screen ("The office would release …"), and a pick the owner makes that matches it reads "(the office's pick)". An unsaved Office from before the rule loses the picks that only echoed the office's when it loads. Delegate and Play ahead still hand the week to the office, which signs and releases as it proposes. *Cost if wrong:* an owner who leaned on the office's roster moves must now click them; the advice line names them.
  - *The station's offer takes an answer.* "No answer this week is a no" (D174) let Review cards and Delegate run the week past the offer with no word from the owner, and the next week's letter withdrew it. Review cards now waits for Accept or Decline ("Answer Channel 6's offer first"); the hand-off says the offer needs the owner's answer at the Office and offers only to keep edits that answer it; and an answer counts as an edit, so Delegate after answering keeps it. Play ahead still stops for the letter. The rule that no answer is a no stays in the engine, for a week run by other means.
  - *The roster tables keep their ends in view.* The tables scrolled, but the scrollbar sat under fifteen rows (and Safari hides it), so Turn, Raise, Release and Sign were out of reach. Above phone width the wrestler column and the buttons column are pinned and the grades scroll between them.
  - *A renewal says the office's real reason.* The booker's "We can't carry what he's asking" stood even when the ask was below the current deal; the office lets a man go when it is losing money, short of its cash buffer, and he draws less than the roster's middle for what he'd cost. The advice says that. The payroll change is a figure ("Payroll at the ask: $11 a week less"); what points are, what letting go does, what a refused offer does and the term are in a **How renewals work** help card; the departure is said once, on Let him go.
  - *Booking the main event is in the bar every week.* D191 put a loop week's on the main event's row as a link, where it read as a footnote; it is a button in the bottom bar now, "Book a different main event", beside Run.
- *Next:* the same help card on the other screens, one at a time, with each screen's rules moved off it (a question for the owner after this release).

**D207. Falls, draws and stipulations on the card: the clock and the second fall matter again** (the owner, 2026-12-11: approach 1, the fall score part of the booked finish, all four stipulations in the builder, and paced matches; Parking lot 14, finishing D150's steps 2–3; `docs/superpowers/specs/2026-12-11-falls-and-draws-design.md`). The owner counted 72 surviving Iowa cards, 1950–58: 9.2% of results were time-limit draws (12% of world title matches), half were two out of three falls, and of those 63% went 2–1, 25% 2–0 and 6% were draws. The engine had the rules since 0.22.0 (D150) but nothing booked them, so they never happened.
- *The owner's rulings:* the fall score (2–1, 2–0, 1–1 on time) is booked like the winner and the finish, and has small effects (a sweep moves more Star Power and rates a little lower; a 2–1 takes the full falls lift); falls is an ordinary main-event format on any card, loop nights included; no disqualification, the cage and loser leaves town stay on big shows and the Classic; a draw is a finish on any card, its minutes its time limit (20 or 30, 45 or 60 more on a big show); falls matches and draws are paced, so a well-conditioned pair goes 60 minutes; the booker books them with Iowa's habits and a reason; every result surface words what happened; old saves play as they did. Not in it: the crowd's memory of predictable finishes (universe project 4), tag teams, mask and hair matches, the owner choosing the first fall.
- *Three Saturdays under the rules (the owner, 2026-12-11, "Second date; record the miss"):* Easy's Millbrook plan sends his second date while it can move (bar 3 met again); bar 2 is recorded as missed.
- *The designer's calls:* a new versioned rule flag, the finishes rules, on every new game and absent on every older save (absent is today's behaviour exactly, hashes included); falls under the rules doesn't fade on the loop (its house lift is a big-show lift and fades with big-show uses only); paced is twice the stamina with no penalty inside the pair's length range, since "minutes past stamina at a third" failed the spec's own 60-minute check; a sweep's stars ×0.97 in place of the falls lift; "even" for a draw is Star Power within 15%; a sweep can close any main event won clean or dirty; a main event under 20 minutes is lengthened to 20 for falls; the trimmer never shortens a draw; loser leaves town never sends one of the roster's top three Star Powers away (the first calibration missed two bands on it); who took the first fall is text from a hash, so the random stream is unchanged; old saves see today's builder, with no Stipulation step and no draw; a plain bout keeps each surface's old words. The retunes: Road to December's tentpole a sellout, First Champion's defense 3.25★, Three Saturdays' Millbrook 2,400; Channel 6, the Vacant Belt and Television Bids keep their bars.
- *Next:* the crowd's memory of predictable finishes, with universe project 4's freshness (BACKLOG).

**D206. The page's television speaks 1952: live broadcasts, trial broadcasts, the station's fee** (the owner, 2026-12-11: "Fix the on-screen wording next: auditions, tapes, pilot fee", then "The three words plus episode, go ahead"; Parking lot 73's deferred wording). The mail already spoke the era (D205); the page's own screens still said "tapes its first episode", "Auditions (not counted)" and "pilot fee". The rulings on the words:
- *episode → broadcast.* A week's television is a broadcast ("Broadcast 3 of 6", "Audience by broadcast", "1 broadcast: production …"). Not "program": the Show File already prints an arena program, and the Bids screens already said "broadcast". *Cost if wrong:* the word is a touch formal for a weekly show; it is one table of strings to change.
- *tapes / taped / taping → live.* Videotape came in 1956; in 1952 the bout went out live, as the station's letter already says ("live from the opening night"). "carries its first broadcast this week", "Live Mon from Millbrook", "First broadcast", "the first broadcast goes out live in week 14", and the desk's lead "Channel 6 goes out live Wednesday from Millbrook for broadcast 3 of the pilot". *Cost if wrong:* none in period; a kinescope recording was possible, but no station would call that the broadcast.
- *auditions → trial broadcasts.* The station's own letter calls the early weeks "trial programs"; the page says "Trial broadcasts, not counted: N" and "Early pilot · Trial broadcasts". Only the weeks before the judged ones are trials: the desk calls any pilot week "broadcast N of the pilot", not a trial.
- *pilot fee → the station's fee.* "the station's fee $200 against $400 production a week"; "($400 production less the station's $200 fee)".
- *Kept:* "pilot" (a trial run, in use well before television) and "loop card" (the game's own term for the touring card); the engine's field names (`auditions`, `pilotFee`, `episodes`) stay, as names no one reads. A test reads every string in the page's source and fails on the four modern words, and the Channel 6 browser check reads the whole screen at the desk and in the Books for them.

**D205. The Inbox on 1952 paper: real documents, the wire, and call letters no real station held** (the owner, 2026-12-11: approach 3, arrangement A, "1, and change the call letters"; Parking lot 73; `docs/superpowers/specs/2026-12-10-inbox-paper-design.md`).
- *The papers:* every piece of mail is a document of one of five kinds: a business letter on letterhead, signed (the stations, the networks); the booker's inter-office memo; the switchboard's "While You Were Out" slip; a telegram, in capitals with STOP; a clipping from the town paper. Each says only what the game knows, in the words of 1952, dated on the 1952 calendar.
- *The pile:* the Inbox is one row per piece, newest first, and the open paper on the desk; the rows open their papers by click and keyboard.
- *The wire:* a jump to a named office comes as that office's promoter's telegram (a new channel, `telegram`); a jump with no named office stays the booker's memo. A saved run keeps its past memos.
- *Richer facts:* the mail about a man carries his age (a retirement, a jump, a vacated belt, a returned charge) and a deal the week it was signed, so a paper can say "At 41, he has retired" without making anything up.
- *Call letters:* every call sign the game gives a station was searched against real US stations, then and now; each one a real station held is replaced, and a saved game keeps the letters it has:

| Station (town) | Was | Found | Now |
|---|---|---|---|
| Channel 6 (Harbor City) | WHCT | real: Hartford's channel 18 from 1956, now WHCT-LD | WHCV |
| Challenger's Harbor City station | WKHC | real: 97.1 FM Hatteras, N.C. | WHQZ |
| Challenger's Millbrook station | WMBK | none found | WMBK (kept) |
| Challenger's Fairview station | WFVT | none found | WFVT (kept) |
| Challenger's Cedar Falls station | WCFL | real: Chicago Federation of Labor, 1000 AM, 1926–87 | WCFZ |
| Network flagship (Harbor City) | WMRH | real: WMRH-LP 101.7 Linwood, N.J. | WZHC |
| Network affiliate (Port Adair) | WPAD | real: 1560 AM Paducah, Ky., since 1930 | WPAJ |
| Affiliate (Riverlee) | WRVL | real: 88.3 FM Lynchburg, Va. | WRLQ |
| Affiliate (Grantham) | WGRT | real: 102.3 FM Port Huron, Mich. | WGJT |
| Affiliate (Spencer) | KSPN | real: 710 AM Los Angeles; 103.1 FM Aspen | KSZP |
| Affiliate (New Haverly) | WNHV | real: 910 AM White River Junction, Vt., 1966–2010 | WNHQ |
| Affiliate (Marlowe) | KMLD | real: 94.5 FM Casper, Wyo. | KMJW |
| Affiliate (Thornbury) | WTRB | real: 1570 AM Ripley, Tenn., since 1954 | WTQB |
| Affiliate (Cedarton) | KCDR | none found | KCDR (kept) |
| Affiliate (Elmhurst) | WELM | real: 1410 AM Elmira, N.Y., since 1947 | WEZM |
| Affiliate (Willow Bend) | KWLO | real: 1580 AM Springville, Utah | KWQB |
| Affiliate (Brookfield) | WBRK | real: 1340 AM Pittsfield, Mass., since 1938 | WBQZ |

Candidates searched and rejected as real: WKHB, WHRX, WPDQ, WGTQ, WKHZ, WMHQ, WGHQ, KSPJ, WHBJ, WHZR, KSQN, WTJB, WEJM, KWJB, WBJF, WKJH, KQSP, WEQM, WBQK, WXHC, WBZF, WQHC, WBXF.
Method: one web search per sign, "<letters>" radio OR television station, 2026-12-11; "none found" means no station by those letters in the results (not proof that none ever held them).

**D204. The hiring allowance gives back what a man the office didn't let go was charged** (the designer, 2026-12-10: option (a) and the wording; Parking lot 70).
- *The rule:* while the allowance is open (weeks 1–8), a retirement, or a man leaving without the player's say (off the map, or a jump), returns exactly the charge recorded when he was drafted or signed. A release, a firing, a contract not renewed (let go, or a counter refused) and a tour ending return nothing; so does a departure at the top of week 9, and a save made before the charges were recorded.
- *On screen:* a results line and an office memo when a charge comes back; the Free agents caption says what is left and the last week for signings; the rule is written under the table while the allowance is open; a Sign button the allowance can't cover says why. From week 9 the page shows the room to hire: weekly payroll against the weekly gate over the last four weeks, before rent and costs.

**D203. Signature moves go to the Parking lot** (the designer, 2026-12-10: "remove them from play").
- *The rule:* a new game starts without the move rules (`NEW_GAME` is halls and admission). The move rules' engine stays; saves that have them (0.49.0 onward) load and play with them, as they were.
- *What stays:* each wrestler's file names his signature move (`signatureMoveId`, `moveName`), as information only: no grades, no switch, no paper lines.
- *The goals:* every written scenario's goals measured again without the move rules, under halls and admission, against its old win rate, and moved only where the rate moved (I302).
- *The Parking lot:* `docs/BACKLOG.md` becomes the Parking lot, one list of every idea not yet built, each with its status and pointer; built items move to Shipped. Entry 64 says how to bring the moves back.

**D202. Easy's Three Saturdays benchmark: three plans, a provisional pick and the checkpoint after his first date** (the designer, 2026-12-07: Easy's third benchmark, decided one question at a time).
- *The rule:* the Office gives three plans with his terms, one per ending: money (his dates at $3.50 in Harbor City), a local star (the prospect against him on every date, the loss asked for at his last date, the prospect over on the Saturday after) and Millbrook (one of his dates and the Saturday after there). The star plan charges the money price on his later dates. Easy recommends the star plan from the takeover, the provisional pick, with the booker's forecast for the first meeting shown but not deciding; the checkpoint after his first date keeps it when the manager will put the prospect over, else recommends money if his dates are on the line's pace, else Millbrook. Normal lists the plans with no pick; Hard shows none. The advice reads only the figures the page shows (`saturdaysFiguresOf`), and one pure function (`saturdaysAdvice`) feeds the page and `sim saturdays`.
- *The hedge:* the star plan sends his second date to Millbrook before they meet, at the office's price there. A date can only be moved in a week before it, so without it a refused loss could reach only his third date (found after the first judgment missed, below).
- *The bar, set before the work:* (1) the advice at least 5 points over the best fixed policy, and at least 60%; (2) on the seeds the best fixed policy loses, the advice wins at least a third; (3) each plan's policy meets its own ending at least as often as the fixed policy aimed at it. A miss is fixed in the advice, never the bars.
- *The seeds:* tuned on 1–40, judged on 201–300, on a miss fixed on 1–40 and judged on 301–400. 201–300 ran by mistake without the New Game rules the page plays under, so it was not a judgment; 301–400 missed bar 1 (61% against 65%). The designer then chose a fix on 1–40 and one judgment on fresh seeds 401–500, which met all three bars (`docs/SATURDAYS-REPORT.md` records every look).

**D201. Easy's Television Bids benchmark: the Office's plans, its pick and its checkpoints** (the designer, 2026-12-07: Easy's second benchmark, after Channel 6's, decided one question at a time).
- *The rule:* the Office gives three plans with the letters, one per ending (money, a face, the new market), each with its deal, its counter, its broadcast and its Saturday. Easy recommends one with its reason, warns each week at the plan's checkpoint with a fix in the priority line, and recommends a switch when the plan can no longer be met. Normal lists the plans with no pick; Hard shows neither. The advice reads only the figures the page shows (`bidsFiguresOf`), and one pure function (`bidsAdvice`) feeds both the page and `sim bids`.
- *The bar, set before the work:* on held-out seeds, (1) the advice within 5 points of the best fixed policy and at least 60%; (2) on the seeds the forecast policy loses, the advice wins at least half; (3) each plan's policy meets its own ending more often than any fixed policy aimed elsewhere. A miss is fixed in the advice, never the bars.
- *The seeds:* tuned on 1–40, judged on 41–100. After 41–100 had been looked at three times while the face plan was fixed, the designer retired them: the fix was made on 1–40 alone and judged once on fresh seeds 101–160 (`docs/BIDS-REPORT.md`).

**D200. The moments that change the promotion, animated from the settled result** (the designer, 2026-12-07: an animation pass in three slices, presentation only).
- *The rule:* the ring shot on the results shows only what the settled result recorded; the simulation is untouched and every outcome is identical. One shot a featured night (the week's big night), the result in words beside it, played once per stable key (`ring:<week>:<night>:<bout>` in the save) from when it's on screen, after the Show File closes; a click, Escape or Continue settles it; a reload, a reopened paper and reduced motion show the still.
- *The belt raise:* only a holder change found by wrestler ID (the week's title change for that bout and night, or for an older report the reign the lineage dates there). A defense, a DQ that keeps the belt, a vacancy and a cancelled show get none. A dirty win that changes the holder still gets it, with the house split.
- *Otherwise, the main event's finish:* the deciding knee drop, the slam and press, a deciding hold (a tap, or for the sleeper the referee's stoppage) when the result kept that move as the deciding fall, which the engine records only on a clean win; any other win is the referee's signal and the raised hand; a DQ, a broken finish or a no contest is the referee waving it off, no one raised. No pin or count is drawn: the result doesn't establish one. A move only tried is never drawn.
- *The house:* the night's paid share of the seats, shaped by the finish: a thin house one small cluster with the empty rows showing, a good one two or three sections in turn, a sellout a ripple and a standing row; a payoff or a crowning the fullest the house allows; a dirty win, a DQ or a broken finish short uneven bursts with fists. No new stat, no audio.

**D199. Saturday's own price** (the designer, 2026-12-06: the 0.53.0 review's second half, I288 and backlog 67; planned in `docs/SATURDAY-PRICE-PLAN.md`).
- *The rule:* Saturday admission apart from the road's, under the Saturday rules a New Game starts with. Saturday charges the road's price until the owner sets its own, through the forecast, the reports, the hand-off and replay. One Saturday price for every Saturday show: the monthly big show, the Classic, an added Saturday and Port Adair's.
- *With it:* Port Adair's demand set at the reference price, then moved by price, then capped by its hall; the AI owner judges a road price change on the towns that played at both prices, under the Saturday rules only, so the stock calibration and older saves play as before.
- *The written scenarios:* each one's bars retuned to its old win rate under the new rules.
- *The hall defaults:* a versioned table in the engine (`HALL_RATES[1]`), named by the save's hall rules; not `constants.json`, whose change would send every save to a rebuild. A short `sim rent` check joins `pnpm check`.

**D198. Hall rent: money the player feels** (the designer, 2026-12-06: the opening screen's critique led to "what should make money harder", asked one question at a time; planned in `docs/RENT-PLAN.md`).
- *The answers:* the squeeze is fixed costs, carried by hall rent set by the hall's size; in every game, with each authored scenario's goals retuned to their old win rates (difficulty stays about information); tight enough that the booker's own year from scratch ends about even; each town's break-even house beside the price, the rent on the gate tally, and a territory sketch in the promotion file; no new player levers (a smaller hall, a skipped night) until rent has been played.

**D197. The Television Bids: two offers for a proven local telecast** (the designer, 2026-12-06: a follow-up to Wrestling on Channel 6, D166; backlog 66; planned in `docs/TV-BIDS-PLAN.md`).
- *The choice:* a territory that has proved it can produce a local telecast gets two offers. The player accepts one, counters on one term, or stays local.
- *The two offers (fictional, after the period's patterns):* a DuMont-style challenger with a dependable early Saturday evening hour, more guaranteed dates and fewer stations (room to introduce a prospect and build a feud across several broadcasts); an NBC-style network with a late half-hour, fewer dates and more markets (one strong bout and a short interview to make an impression). The period basis: DuMont carried wrestling in prime time while most network sport moved out of those hours.
- *What the engine tracks:* which stations carry the show and when it airs. A reliable hour can make a wrestler known in three neighbouring towns; a late half-hour reaches farther and gives a reason to try a paid show in a new market. Either deal can cost the home gate if it gives away the rematch (the free-vs-paid rule of D166 at a larger scale).
- *Prototype:* one authored scenario on the paper system (D179): two offer letters, a TV listings clipping and the accountant's report.
- *Reference:* the period's network wrestling contracts and listings (https://cdm17103.contentdm.oclc.org/digital/api/collection/p17103coll10/id/1005/download#page=19).
- *The designer's answers (2026-12-06, all six as recommended):* an authored start in the autumn of year one, Harbor City's territory with Channel 6 renewed, the letters on the desk in week 40 and the run judged at the December Classic (week 51); the half-hour's new market is a sixth town outside the circuit (about 120,000 people, a 3,000-seat hall), reached only by the network's stations, which can host one added Saturday; the challenger's hour carries two bouts and an interview from the running card; the player may counter one term on one offer, answered by the office's Channel 6 audience, a refusal leaving the original; the run has separate endings (money, a face known in three towns besides Harbor City, the new market's house), each needing the Classic's house above a floor; the sandbox gets the bids later, once the scenario plays well.

**D196. Signature moves: the one move a crowd learns to look for** (the designer, 2026-12-06; planned in `docs/MOVES-PLAN.md`; backlog 64).
- *The move:* every wrestler has one. Veterans arrive with theirs. For a prospect, Stan suggests two that suit his style and experience; the player picks one in the talent file and gives him a few dates with a reliable opponent. If it never gets much response, he tries the other.
- *Feedback:* one line from the road: "Millbrook started hollering when Calder went for the spin. Try it again Saturday."
- *The engine tracks two things that grow at different rates:* how reliably he hits it, and which crowds recognize it (town by town). The opponent and the bout's length matter. A move can be reliable in the ring and mean little to a town seeing it for the first time. It gives a reason to ask for a particular match, and it is not a flat star bonus.
- *The payoff:* booking around a move the crowd already knows. Easton slips away from Calder's spin on the road; in May Calder finally wins with it in Harbor City. A win with it in a feud's blowoff; the Courier reports *how* he won (after the Medford Mail Tribune, 1950, and the Milwaukee Journal, 1952, as models for how results are written); the next picture card (D194) bills him "Master of the Airplane Spin".
- *First release:* Stan handles moves in routine booking. On feature bouts the player gets one optional call: try it, save it for the return, or win with it tonight.

**D195. Grades for judgments, numbers for quantities** (the designer, 2026-12-06; replaces backlog 13's rule from D100, C5; backlog 65).
- *The rule:* letter grades for judgments against the standards of the day; numbers for quantities with units, and for ratings whose scale is deliberately held constant across eras. Match ratings stay in stars, with the critic's rating shown apart from the official record.
- *By kind (the designer's table):*

| Area | Grades | Numbers |
|---|---|---|
| Wrestlers and staff | Ring work, Talk, Look, face and heel effectiveness, potential, TV Presence, negotiating and scouting ability | Age, billed height and weight, dates worked, bouts, title defences, pay, contract terms |
| Cities and crowds | Wrestling appetite, taste for decisive finishes, local media strength, the crowd's trust in the promotion | Population for a dated geography, travel miles and hours, paid attendance, households reached where measured |
| Venues | Atmosphere, sightlines, acoustics, condition, local standing, ease of securing a date | Seats in the wrestling setup, occupancy, rent, dates available, gate and sellouts |
| Promotions and titles | Local reputation; a belt's standing among its contemporaries | Cash, revenue, payroll, roster size, reign length, any valuation with a defined method |
| Matches and feuds | The office's read on feud heat; how well a bout fits its audience | Match time, meetings, attendance and gate; stars for match ratings, the critic's apart from the official record |

- *Why:* a value stored on a 0–100 scale says how the engine uses it; the display follows what it means. 0.48.0 is partway there: the wrestler file shows Ring, Talk, Look, Potential and TV Presence as letters, and the venue sheet shows capacity, attendance and occupancy as numbers.
- *The benchmark:* a grade is relative to a benchmark wider than the roster: the era and the division, and for TV Presence (D178) the medium. Difficulty changes the certainty (Easy B, Hard "B− to B+"), never the meaning. A scouting report keeps the benchmark it was written against, so an old report still reads as it did.
- *Money in artifacts:* the 1952 ticket and pay envelope show the dollars actually paid. When the Books compare eras they show the dollars at the time and the inflation-adjusted dollars, with the base year named. A house shows as "4,000 paid" beside "100% full".
- *Star Power:* stays a number for current goals and records (scenarios use thresholds like 500). Its gains scale with attendance, so a man in bigger buildings has more chance to build it. Before any ranking across eras, choose between total drawing reach (rewards scale) and standing among contemporaries (an era-relative grade).
- *Gaps against the rule today:* the letter bands use fixed thresholds with no era benchmark (`packages/engine/src/core/grades.ts`); Easy shows raw scores for some traits that are letters elsewhere; backlog 8 still asks to grade a venue's capacity and a town's travel distance (both are numbers under this rule; settle it before the town and venue systems grow).
- *First application:* the venue sheet (`venueCard` in `packages/web/src/main.ts`): "600 seats · Atmosphere A · Local appetite B+".

**D194. Picture cards: a Harbor City Wrestling series** (the designer, 2026-12-06: "I'd make wrestler cards one of Payoff's signature artifacts. Programs remember the night. Trading cards remember who the promotion was selling at the time"; planned in `docs/PICTURE-CARDS-PLAN.md`; the first pass is next).
- *The series:* a fictional HCW picture-card series handed out at selected Saturday shows, after the Exhibit Supply Company's arcade cards and Parkhurst's 1954–55 set, with a local sponsor on the back.
- *The card:* a large portrait in one ink on a cream border, the ring name and a number, readable at about 128 × 176; the back in the promotion's public voice (billed hometown, height and weight, a two-sentence pitch, the issue date). Kept as issued: a lost belt or a new name never reprints it.
- *Issues:* six on the opening series, a champion's card when the belt changes hands, later a Classic two-shot, a new portrait after a change of billing, and a visiting star's guest card (D192).
- *Where:* a Picture card among the Show File's printed pieces, the wrestler's printings in his file, and the printer's checklist as the collection.
- *First pass:* the six opening cards and the belt-winner variant. Its test: does the player go looking for Calder's first card after seeing his champion's?

**D193. Save, resume and recovery on 0.46.0: protect the roster draft** (a playtester, 2026-12-06, testing reloads mid-booking, export to a fresh profile, the 0.45.0 → 0.46.0 upgrade, two tabs and Play Ahead; with the designer's note on the running order's buttons; built, I264).
- *What held:* a reload mid-booking reopened the open semi-main with the locked main event; an import into a fresh profile kept the name, the lock and the open bout, and a truncated import changed nothing; a Week 2 save ran the same card to the same finish, rating, five towns' houses and gates and closing cash on both versions; one tab's edit stopped another from overwriting it, and loading an earlier backup after Play Ahead kept the later one.
- *1. The roster draft (first):* removing one pick and refreshing returned to the title screen, and reopening the draft gave the default 14 picks. The draft is now kept, apart from any campaign, at every change, and the title screen offers **Resume roster draft** with its territory, picks, allowance and level until the run starts (Back abandons it).
- *2. Where a save resumes:* "Office done" said nothing of the card being booked. A save past the Office now says, for example, "Booking the loop · 1 bout locked · editing the semi-main".
- *3. The export's file name:* two named branches of one week downloaded under the same name. The save's name now leads it ("payoff-branch-a-hcw-standard-week-1.json").
- *The running order's buttons (the designer):* "Edit" reads like software; a booker changes a bout. The running order's Edit is **Change**.

**D192. Three Saturdays: what the territory has when a national star leaves** (the designer, 2026-12-06, proposing a scenario: "A nationally known wrestler's tour has a gap, and his manager offers Harbor City three dates… Your job is to decide what you want the territory to have when he leaves"; planned in `docs/THREE-SATURDAYS-PLAN.md`; answered; the engine built, I266, engine 0.47.0; its terms, lift and bars set by `sim saturdays`, I267, engine 0.48.0; the page built, I268; the paper and cards, I269; the acceptance run, I270).
- *The scenario:* a telegram offers Vane for three Saturdays at a guarantee plus a share of the gate. Money and dates are agreed up front; opponents and finishes stay open to negotiation after each show. It ends one Saturday after he leaves, with the accountant's settlement and the newspaper.
- *Three ways to win, each with its own ending:* cash in (his dates' net after his cut), make a local star (the headliner of the Saturday after he leaves, by Star Power and house), or build a second Saturday town (Millbrook's house without him).
- *Paper:* the telegram, the settlement, the Courier, and the first trading cards: Vane's guest card, and the local's next card if the local headlines the last Saturday.
- *What it needs that the game lacks:* Saturdays outside the monthly big show (and in a town other than Harbor City), a national attraction's larger lift, a guarantee-plus-share deal paid from the gate, and the manager's answer to a requested finish. *The designer's answers (2026-12-06):*
  - **Dates:** three Saturdays in a row, added to the calendar (any can be in Millbrook), then the Saturday after he leaves; about five weeks.
  - **Start:** the stock Harbor City territory in summer, with a veteran champion and an authored face prospect.
  - **A loss for Vane:** only on his last date, only for a local whose first match with him drew well, and for a fee; otherwise the manager refuses and says why.
  - **The belt:** Vane is a non-title guest.
  - *Defaults taken:* one choice of split (higher guarantee or higher share), no haggling; the trading cards start here, as Vane's guest card and the local's next card.

**D191. The Cards read as a booker's running order** (the designer, 2026-12-06: "The card is the thing you came here to book, and it starts halfway down the screen", asking for a private running order a 1952 booker would work from; the first pass: "the shorter header, the compact running order, and the one-action footer. Judge it at 1280 × 720"; built, I263).
- *The head:* the circuit and the week's dates, in the display face. One line under it: the admission (it opens the Office) and the week's date to watch ("Vacant title · April 26"), each its own control. "No signings" goes.
- *The booker's notes:* his note on a town stays on the bout it's about; promos sit on the running order beside their bout; why he proposed the card moves into Forecast details.
- *The rows:* the main event is billed first in the display face, with its own way to rebook it on a loop week; the other bouts are ruled rows whose winner, finish and minutes look like values and open as controls (with focus outlines). Per-bout stars and heat go into Forecast details; "92 of 100 min · 7,428–8,450 expected" stays on the card.
- *The bar:* "Six bouts set"; one primary (Run the booker's card, or Run week); Delegate…; and More… holding Review changes and Restore the booker's card. In a short window only the primary stays in the sticky bar.
- *Kept:* the dark palette; hierarchy by type and spacing. At 1280×720 the main event is near the top and all six bouts are above the bar.
- *Later (backlog 61):* the Play ahead sheet, Jump to card actions, the narrow roster.

**D190. A keyboard-only playtest of 0.45.0: what gets in the way** (a playtester, 2026-12-06; recorded as backlog 61, the first item to be built next).
- *Short windows:* at 640×360 the sticky bars hide what has focus. The results headline sits under the Continue panel; the booking bar takes 176 of 360 pixels; Edit buttons take focus behind the top navigation. The playtester's first fix: one compact row for the primary action, the secondary actions out of the sticky area, and a focused control always scrolled clear of both bars.
- *Delegate → Play ahead* opens partly offscreen at 640×360: a dialog or full-width sheet when the window is short, with one scroll area and the confirmation in view.
- *Run the booker's card* is 47 Tabs from the heading: a "Jump to card actions" link by the heading that moves focus to the action bar.
- *The roster at 390px* is a 1,499-pixel table in a 332-pixel scroller, and tabbing to pay pushes the name offscreen: a compact roster at narrow widths (name, program, availability), with pay in the talent file, or a frozen name column.
- *Keep:* the talent file and the pay envelope focus their titles, and Escape returns to the control that opened them. That's the model for the others.

**D189. New Game shows the level and Start; the rest is under Customize** (the designer, 2026-12-06, on The Vacant Belt's setup: "Other than difficulty, I don't want any of these shown. I want a button or a menu that says "customize", and they can be hidden there. But I do want a button that randomly selects one of the seeded worlds."; built, I262).
- *Shown:* the level, Random territory (with the territory it picked, once it has picked one), and Start.
- *Under Customize* (closed by default, and opened by the page only to show an error in the territory number): what you feature and how you build the roster, Show me around my first week, and the territory number with its help and links. It replaces Advanced setup.
- *Random territory* picks any of the 99,999 territories but the challenge's and the one already chosen; the line beside it says "Territory 47922 · picked at random", and a typed number says "your choice". The number is also in Customize, so a random territory can be noted and played again.

**D188. The crowd remembers what a payoff settled** (the designer, 2026-12-06, on D187's choices: "make the crowd remember too"; built, I261, engine 0.46.0; docs/SETTLED-PLAN.md step 2).
- *The rule:* a settled rematch's appeal loses a share, 0.5 the week after the blowoff and fading to nothing over 26 weeks, on every card (the owner's as well as the booker's), until a turn or a new champion reopens it. The booker's forecast of the bout's draw and his value of the pair read the same share.
- *Why 0.5:* below about 0.3 a discounted rematch still out-draws the next pairing, so remembering costs the booker money; at 0.5 his memory earns $23,000 a year over booking as if he'd forgotten, in all 25 seeds. Returns within 26 weeks fall from 73% to 14%; a year has 4.8 champions instead of 2.8, and the two commonest hold 55% of the reigns instead of 87%.
- *What it costs:* about $26,000 a year against today's (−19% of the median cash), whatever the share from 0.3 up: the year's best pair kept apart. No run folds; the playtest's Normal year doubled its cash, so there is room (D185's balance item still stands).
- *Where:* new sandbox runs (A Year From Scratch), where the playtest found it. Not yet the authored scenarios: played by the AI, Road to December's wins fall 13 → 5 of 25 (its 4★ December blowoff 14 → 7) and Channel 6's 11 → 1 (renewals 17 → 5), because their goals lean on the territory's best pair and were set without the rule. Each gets the rules when its goals are measured again with them (backlog 59).
- *On the page:* the bout editor says it on a settled pair ("Settled 3 weeks ago: Bob Tully beat The Phantom Terror clean in the blowoff. The crowd pays about 50% less to see it again; …"), a share on Normal and Easy, words on Hard; Book a Feud lists it as a limit. The booker's own line and the Courier's headline for a reopened pair are step 3.

**D187. A payoff settles something: measured, and the crowd doesn't care** (D185 item 1, backlog 59; docs/SETTLED-PLAN.md; step 1 built behind the settled rules, off in every game, I260; 2026-12-06).
- *Measured first (`sim settled`, 25 years from scratch):* 73% of blowoffs see the pair back in a main event or semi-main within 26 weeks, 4.1 weeks later on average; 71% of featured bouts are between a pair blown off earlier in the year; 2.8 champions a year, the two commonest holding 87% of the reigns, one pair in 81% of the title bouts. The playtest's year is the usual one.
- *Step 1, the booker remembers:* a clean blowoff settles the pair (a disputed result settles nothing); for 26 weeks the booker takes a fading share off the pair's value, everywhere he uses it (starts, fill, order, so the challenger); a turn, or one of them holding a championship that has changed hands since, reopens it.
- *What it does:* at 0.5, returns fall to 14% and the belt goes around (4.7 champions, holders' share 0.56). But every cost loses money in nearly every seed: 0.1 costs about $6,000 a year, 0.15 $13,000, 0.5 $24,000 (cash today $141,776). The crowd doesn't remember a settled story: the year's best pair draws as well after its blowoff as before, so a booker who avoids the rematch leaves money in the box office, and a player who ignores him earns more.
- *Open, for the designer:* (1) the crowd's side: a settled rematch draws less until something reopens it, so avoiding it pays and Stan's cost forecasts real money (recommended; an economy change with its own measurement); (2) the booker's side alone at 0.1; or (3) leave it off until the payoff spread (backlog 59 item 2) lands and measure both together.

**D186. The Vacant Belt's underdog: the price beside the target, the prospect's plan** (a playtest of The Vacant Belt on 0.45.0, Normal, Develop Prospects, Captain Cliff Calder over Otto Rourke, through May's verdict, 2026-12-05; the price row built, I259; the rest backlog 60).
- *The run:* Calder (358 Star Power; look A, ring F+, microphone F) won the belt clean from Rourke in April before 4,000 (1★ from the critic; 376 after the week), beat Easton clean in May to end their feud, and headlined an $8,000 sellout at $2 ($1,000 over the target). He finished at 379 against 500: "A Champion, Not Yet a Star". A believable outcome; the game let the player put the belt on him and gave little help with what would make people come back for him. Moving Calder and Easton from fourth to the top of the loop dropped the crowd's range from 7,580–9,508 to 6,037–8,896, and five clean wins moved him 359 to 362.
- *1. A prospect's plan (backlog 60):* the brief suggests Calder and the goals say how far he is from 500; his file's pins ("don't lose", "win clean by") don't say whether he needs better opponents, more exposure or more time. Stan's recommendation with a checkpoint ("Put him with Easton for two weeks. Let Ed talk. We'll see whether Calder can carry a semi-main in Millbrook."), then what changed, and the player decides whether to move him up. Test the authored route over several starts before touching the 500: a clean title win, regular work and a clean defence still left him 121 short. (D185's development assignment is the same tool.)
- *2. Saturday's price beside its target (built, I259; v140's ceiling was not in 0.45.0):* the May office proposed $1.50, a $6,000 ceiling under $7,000, and the forecast beside it covered the loop only. Now, in the big show's week, the ceiling at the chosen price, the prices that make it ("To make $7,000: $1.75 needs a sellout · $2.00 needs 3,500 paid · $2.25 needs 3,112 paid") and, every week, the road's towns at their last visit ("Lone Pine 189 of 600 at $2.00 (week 13)"). One price for the whole week, though: Harbor City sold out at $2 while Lone Pine drew 189 of 600. Pricing Saturday apart from the road is an engine change (backlog 60).
- *3. Book for Saturday from the shortlist (backlog 60):* Feuds recommended Calder vs Rourke and why; the main-event picker's list (the 25 best projections and the running feuds) didn't have the pair, so the player rebuilt it wrestler by wrestler. A Book for Saturday on the shortlist that opens the winner, finish and time with both names filled in; keep the warning that both are faces.
- *4. The champion's rise in the verdict (backlog 60):* the photograph on the wall was the run's best moment. Beside it, his path (358 on arrival, 376 after the belt, 379 after the defence) with links to the towns and bouts that moved it, so the player can decide how to book June.
- *Order:* the playtester's: the May price first; the prospect plan is the bigger opportunity.

**D185. A year from scratch: the office holds, the booking forgets** (a playtest of A Year From Scratch on 0.45.0, Normal, all 52 weeks of 1952, 2026-12-05; the office numbers built, I258; the rest backlog 59).
- *What worked:* the office reads as a business: the pay envelope (Tully's numbered $514.77 check beside a $95 guarantee and five nightly payoffs explained why a man wants the card faster than any panel), the renewals, the December budget. 1952: gate $717,727, payroll $410,301 ($60,859 guaranteed), profit $117,205, cash $100,000 to $217,205; 21 feuds blown off; 14 renewals kept, one on a counter; the Lamplight Classic 4,000 of 4,000 for $7,000. Channel 6 declined; routine weeks mostly to Stan.
- *What didn't:* by autumn the booking kept restarting. The Iron Stranger and "Cyclone" Carl Mullins held all five reigns (the vacant belt in week 8, then weeks 17, 25, 34, 38) and met again at the Classic; The Phantom Terror and "Flash" Earl Radford were blown off in February and August and still headlined December as "finally catches". Any one return is fine; together they make settled stories meaningless.
- *1. A payoff changes what's booked next (backlog 59):* two memories for Stan: how recently a town saw a finish (the town rules have it, but a blowoff clears it, `rel/towns.ts`), and what changed the last time a story ended. Keep a longer record of settled pairs for booking; a recently settled pair takes a temporary penalty when Stan starts a feud or picks a challenger, unless something identifiable reopens it (a title claim, a disputed result); when he brings a pair back, that development is the Courier's headline.
- *2. Spread the payoffs (backlog 59):* February and the Classic each had three blowoffs on one bill: a feud due ends on the next big show (`runningPrograms`, `ai/booker.ts`), save the Classic build and some styles. Stan should choose which feud the night sells, which can finish underneath, and which is better in another town or month, with roster, crowd and calendar pressure before any more noise on finishes. A second or third payoff still makes the card when it earns it.
- *3. Development as a decision (backlog 59):* Lefty Logan, the draft's cheap swap for Captain Fred Thorne ($1,500 of the allowance, $89 a week), slid from 25 to 22 Star Power and off the card by midyear. An assignment the player can carry ("six minutes with a steady hand on the road for a month") and a short report on whether he earned another look; and the economy should show the trade between dates for tomorrow's draw and the names who fill the hall now. With cash doubled and every renewal kept on Normal, the balance needs several starts before tuning.
- *4. The screens (backlog 59):* the decision first, the explanation a click away: the December budget leads with the projected house and the last comparable gate, the ×1.04 multiplier in the detail. Reserve the main event and the title bout from the feud plan; the results said "his main event" after the player moved the payoff to the top and added the title. The year-end review as an artifact, like the envelope: the accountant's close, the title lineage, the December clipping, Most Improved with its before and after, and the critic's and the official stars named when they sit together (4.25★ critic, 4.5★ official).
- *5. Two office numbers (built, I258):* the pilot's line said "$2,600 net over its 13 episodes", a cost that read as income; now "Pilot costs us $200 a week · $2,600 over 13 weeks". Tully's ask showed 1.72 points but was 1.716, so a counter of $130 and 1.72 was "above his ask"; counters now compare at the hundredth the page shows and takes, and sign at his exact points.
- *Order:* the playtester's: the office numbers now; the biggest gameplay step is item 1, Stan's memory of what a payoff settled and what would justify a rematch.

**D184. Channel 6's numbers beside the decisions** (a playtest of Wrestling on Channel 6 on 0.45.0, Normal, territory 2, January to September, 2026-12-05; items 1–2 built, I256).
- *What worked:* the broadcast choice reads as a promoter's decision (a DQ on the air to sell the rematch, the interview to try a talker); the station and the box office pull different ways, and the best decision of the run used both (a clean semi-main for the station, the live feud's finish kept off the air, its heel on the microphone); the letters and the ledger give the season milestones. Renewed at 20.89 against 20.50; the finale sold 4,000 seats for $7,000; $182,864 from $100,000.
- *1. One renewal count (built):* in week 26 the Office's goal and the station's line showed 20.98, the last six aired (week 20's audition among them); the desk showed 20.86 over the five that counted and 18.70 needed tonight; the Books' "What the station judges" table held the same wrong six. Now one engine count (`renewalCount`) on every screen, led by "5 of 6 counted · 20.86 average · 18.70 needed tonight"; the Books list the judged weeks and group the earlier broadcasts as Auditions (not counted). The full history stays in the episode table.
- *2. Saturday's ceiling beside the price (built):* the Office said Saturday needed $7,000 but its forecast covered the loop; at $1.50 a 4,000-seat hall grosses at most $6,000. In the big show's week the price now says "Saturday's ceiling at $1.75: $7,000 from 4,000 seats · target $7,000 · 4,000 paid needed", or that a sellout falls short. Also May's Saturday in the Vacant Belt. A Saturday attendance estimate waits for the office to have one (backlog 58).
- *3. One TV effect, in the forecast and the simulation (backlog 58):* the card's "two broadcasts made Hale–Boyle draw 55% less in Harbor City" is a separate calculation of the pair's recent finishes; the live draw also reads recognition and Presence. Compute it from the live draw model with what the office may see, label it bout appeal, give a whole-card gate estimate apart, and let Stan say it in the row ("Harbor City's already seen this settled twice") with the town figures a click away.
- *4. Television in the booking (backlog 58):* Run the booker's card opens the picker, Air your pick opens Run the week; each sounds final. Review broadcast → Set broadcast → Run the week; a line from Stan on the set before leaving Cards ("Give Channel 6 the semi. Keep Saturday's return bout for the hall."); audience, live-gate effect and interview together in the picker.
- *5. 1952 (backlog 58):* the offer is promised for week 12 and arrives in week 13's Inbox for a pilot already arranged: call it "Pilot terms confirmed". Separate recording and air dates on the letter and the rundown, in the period's words (a live telecast or a filmed kinescope, not "taping"), so it's plain why a broadcast reaches one paid date and misses another.
- *Order:* the playtester's: the renewal and gate displays first; then 3, 4 and 5.

**D183. Facts in the interface, judgment in the characters' voices, mechanics on demand** (the designer's review of This Week, 2026-12-05; built, I255).
- *The finding:* This Week explained the game while asking for a card. The crowds' two paragraphs ("Smart 35", two percentages against an ordinary town) read like the formula behind the game; a standing instruction repeated the bar's two buttons; an empty week said "The booker ends no feuds this week"; the card's head stacked five lines of numbers; the same "Build the feud" reason restated each row's winner and finish; the footer repeated the office's price, unchanged.
- *The rule (added to the shared rules, docs/SHEET-PLAN.md):* keep the information; change who says it, when it appears and how much shows by default. A line that helps choose a bout, a winner, a finish or a time sits beside that choice; one that explains a calculation goes in a details box; one that repeats a button or a value on screen goes. The booker gives judgment in his voice. The first-week guide stays explicit.
- *This Week, the first pass:*
  - **The crowds:** one note from the booker, a short phrase a town ("Harbor City will give us another week. Millbrook won't stand for a DQ."), and the figures behind **Crowd forecast**, labelled as effects on demand, not on the final attendance. The levels keep what they knew: Easy the grade and the figures, Normal a word once the town is read (and the note only then), Hard the note alone.
  - **The card's head:** one line to scan (75 / 100 min · 3 promos · 8,500–9,226 expected, with the change against his card when it differs), then **Forecast details**: minutes in the ring and to spare, his best bout and average, the crowd's range and its basis, who's on the microphone.
  - **The rows:** the star range alone; Easy's centre moves into the bout's Edit panel. The booker's reason shows only when it says more than the winner and finish (evidence, a star's protection, the Classic, a refusal); "wins, but not cleanly: the feud stays unresolved" doesn't.
  - **Cut:** the week's standing instruction (the guide explains the hand-off), "The booker ends no feuds this week" (a planned ending, or one kept going, still gets its line), "Edit a row to swap or move a bout".
  - **The footer:** problems only (a card over its time, a length to fix), and what the week runs with that differs from today, beside Run: "This week's office: tickets $2.00 → $2.25". An office that changes nothing says nothing.
- *Left for later (backlog 57):* the booker's reasons in the week's own terms ("Keller gets out on a foul. Save the clean finish for Saturday."), a line when a planned payoff slips, and the same editing pass on the other screens.

**D182. Feuds that develop, and what the engine can see** (two reviews of 0.41.0 and `main`, 2026-12-05; planned in `docs/VARIETY-PLAN.md`) *Release 1 built (I251, engine 0.43.0); release 2 built (I252, engine 0.44.0); release 3 built (I253, engine 0.45.0); the interaction map built (I254).*
- *The finding:* the planner sends every pair through the same story (the bigger draw wins dirty every build week, then one clean finale), and it skips the booker's own judgment. More broadly, the engine's weakest links are between what a fan can see (a style match-up, a town that has seen this finish) and what the simulation reads. Match and gate randomness already vary; they stay as they are.
- *Release 1, the booker lays out a feud:* the planner walks forward with the booker's legal ideas; three routes (the heel keeps escaping, the rivals trade results, the favourite holds on), the booker's pick with a reason, switchable, every beat editable, close calls broken by a stable seeded key; the premise tiebreak by recent use; the plan's finale forecast at its projected heat (agreeing with the shortlist); the shortlist's spare place to a different reason; the paper's leads by development, chosen by event id. Measured on 20–30 matched seeds against the old planner, with 4★ matches, sellouts and completion alongside.
- *Release 2:* a town's repeat cost for the same beat on consecutive visits (pair, winner, kind of finish), shown before it costs, read by the planner.
- *Release 3:* small, phase-specific ring-style fits that need cooperation and time, named in the forecast.
- *Then:* the interaction map (what each variable changes directly, what it reaches, when it decides a booking), then title history in demand. Price sensitivity by town and short-term fatigue go to the backlog, each with its matched-seed test.
- *The questions (answered):* the planner first; the booker picks the route and you can switch; the premise tiebreak now, its second routes later; the shortlist's spare place to a different reason; the paper's leads with the planner; the repeat cost first; style small, phase-specific and shown; the map, then title history.

**D181. Close the small gaps: where a link lands, what a button commits, whether it saved** (a playtest of 0.41.0, 2026-12-05; planned in `docs/FINISH-PLAN.md`; release 1 built, I250).
- *The finding:* the game feels less finished where the player has to wonder what just happened, whether it saved, or what to do next. Close those gaps before new art or systems.
- *Release 1, the tester's first four, together:* Open bout opens the bout and closes back to the recap; a link carries what was meant (the shortlist's Lay it out fills in the Classic, a contract opens the wrestler's file); one vocabulary for feud timing, computed once, so the board and the detail can't disagree; a short button with a line beside it saying what it commits.
- *Release 2:* saves you can see (Week 41 saved · at the Office; Load Game led by promotion, scenario, week and stage; Export and Import together); the game remembers where you were looking; a whole booking by keyboard.
- *Release 3:* staff notes with a point of view, the last result beside the next booking, quiet screens that say when to look again.
- *The test:* play one week from a fresh save, reload, open the main event's result, set the December headliner: each link lands on the right record, each confirmation says what it commits, Continue returns to the expected stage.
- *The questions (answered):* Open bout opens **a bout record** over the results (your call at the top, the nights grouped, closing back to the recap); feud timing takes **the tester's words** everywhere: Eligible for a payoff, Next payoff date · Oct. 25, Eligible by December, Fresh / Stale in December.

**D180. This Week in the Books' hand** (the designer's review of 0.41.0, 2026-12-05; planned in `docs/SHEET-PLAN.md`; the first release built, I249).
- *The finding:* the Books reads as Harbor City Wrestling's own office; This Week reads as a web dashboard in the same colours, because different jobs get the same treatment (a box for every thought, several colours each saying "look here", repeated modules, an icon or chip on everything, grey copy doing the explaining). Bring This Week and Cards closer to the Books before new fonts or more art.
- *Six slices:* the shared rules with the results line and the Office as one sheet; Cards as a running order; Feuds (one list, one selected plan, the whole calendar with its landmarks, the warning at its date); the title screen and New Game; Roster and the portraits; the gate report in the ledger's structure and the Inbox as a correspondence tray.
- *The shared rules:* sections are spacing and a rule; one selection treatment; rust for the primary action only, amber for a decision that needs attention, ordinary statuses in ink and every coloured marker with a word; working text 14–15 px with tabular figures; links underlined, focus ringed; icons for states and objects only; the fact in the main line and the explanation beside its control.
- *The questions (answered):* the Office **stays editable until Run** (Review cards commits nothing; the owner's bouts survive a change, the booker's untouched ones are proposed again); the **first release is the shared rules with slice 1**, Cards next; portraits go **square everywhere**, one per wrestler in the file's treatment, The Weasel and The Midnight Condor first.

**D179. One night from both sides of the curtain: the office's paper** (the designer, 2026-12-05; planned in `docs/PAPER-PLAN.md`; slice 1 built, I248).
- *The idea:* one wrestling night through the paper each person kept: the fan's ticket and program, the booker's penciled card, the office's settlement and checks. Each tells the player something different about the same night: what the office planned, what the crowd was promised, and what actually happened. The Show File already has the fan's paper for the big Saturdays; this adds the office's side of an ordinary week and paper for the loop nights.
- *Five slices, in the designer's order:* the payoff check and pay envelope; the office's memo; the booker's marked-up card behind Open bout; a ticket for every town; feud clippings in the scrapbook. The designer's list of a hundred pieces is kept as an inventory; nothing on it is planned before the five.
- *Rules:* every piece opens from a figure already on the page; every fact comes from the save; the in-world writing carries no star ratings (O88, O97); money is the owner's own, so exact at every difficulty; 1952 throughout (no magnetic-ink strip on a check).
- *The questions (answered):* a wrestler is paid by a **weekly check** covering his guarantee and every night, the slip itemising the nights (not a cash envelope each night); the memo is written by **a named bookkeeper** made with the promotion, signing with initials (not "the office" or the owner's own note); and it appears **only when a rule fires**, at most once a week (not every week, nor with a monthly summary).

**D178. Television changes who has leverage** (the designer, 2026-12-05; planned in `docs/LEVERAGE-PLAN.md`, nothing built yet).
- *The thesis:* television should change who has leverage in the promotion, not just add a revenue line. Before it, the champion carries Harbor City; after it, an undercard wrestler with a look and a knack for the camera draws in towns that barely knew him, a rival office notices, and the champion wants a better deal. The first end-to-end story: pick a feud that fits, put the overlooked wrestler on television, watch him draw in a new town, decide what he's worth when another office calls.
- *When (answered: after the style plan's step 6):* planned once the step 6 review packet and test report were sent; each slice gets a detail pass before it's built.
- *Five slices, in the designer's order:*
  1. feud premises;
  2. TV Presence and one visible shift in what covered towns pay for (the broadcast's feedback fixed first);
  3. personal deals calibrated, the house split as the owner's decision, and one real outside offer;
  4. backstage consequences and early title credibility (Legit, tested in The First Champion);
  5. the association and a barnstorming scenario, each an authored start with its own rules.
- *Slice 1's premises (answered):* **Cut Him Down to Size**, **Last Word** and **The Old Guard**, since each reads what the game already keeps (size and Star Power, Talk, the experience bands). One Fall to Settle It overlaps Ring-first's featured-match call (D158) and Bad Blood needs a remembered incident in the save; both come later.
- *The house split (answered: set per term, override per show):* today's payoff dial (46%, 51% or 56% of the gate, by the owner's archetype) becomes the owner's, for a term, with special terms for one show (a featured guest, a big date). It's shown at a weak, an expected and a sold-out house. The archetype stays the default; no weekly slider.
- *Slice 1's questions (answered):* the effects start at route × 1.15, stall × 0.75 and payoff + 0.15, tuned by the harness; a stall only slows the feud; and the AI office picks premises in slice 1. So premises come with their own rules (`world.premises`), started where the style rules start; a world without them plays exactly as engine 0.38.0.
- *Principles:* TV Presence (how a wrestler comes across on this broadcast) is separate from TV recognition (how many have seen him); losing a wrestler to an outside offer can be the right decision; Legit becomes a grade on every card only after The First Champion shows it earns its place; nothing reaches the sandbox from the association or an earlier era before its scenario works.

**D177. The Vacant Belt** (the designer, 2026-12-05, D158's step 5b and BACKLOG 37's hand-built scenario; harness in `docs/BELT-REPORT.md`).
- *Where and when (answered: Harbor City, a vacant belt):* the stock Harbor City territory, handed over before week 14 with its belt vacant. The AI ran it with a title from January, crowned on its first Saturday. The hall sells out every Saturday, so the office kept it full by cutting the price, and the Saturday gate slipped three shows running ($6,000, $5,000, $4,000 on seed 2). At week 12 the champion jumped to another office (a jump the tick already records: the belt is vacated the next week). The run is eight weeks to May's Saturday, week 21, with April's Saturday (week 17) between.
- *The style is the player's (answered: chosen at the start):* New Game asks for the feature style and roster philosophy, as the sandbox does; Feud-first and Mixed are preselected, Harbor City's own.
- *The two people the takeover hands over:* a reliable veteran (the roster's best Star Power among the veterans who do business, his reliability at least the high band) and an authored prospect: a credible face newcomer, a specialist's persona, who starts at the roster's fourth Star Power, below the veteran. Every contract is squared past the run, so no renewal interrupts it.
- *Judged on May's Saturday:* a new champion, May's Saturday gate $7,000 or more, and the champion's Star Power 500 or more. A fold is a loss. The bars come from the harness: the veteran clears 500 by himself but his house is the risk; the prospect draws the house but has to climb to 500, so each strategy gives the owner a different reason to take a risk (the plan's test). The office's own cards with a raised Saturday price also win about four runs in ten, crowning whoever its booker likes: the scenario doesn't forbid that, and the finale says who wore the belt.
- *Two releases (answered):* the engine, judging and harness first (engine 0.38.0, I242), then the page and its art.

**D176. An invited beta and a public demo** (the designer, 2026-12-05; `docs/BETA-PLAN.md`).
- *Public demo, separate address (answered):* a second Worker serves the same build in demo mode, Road to December on Easy with no tester features, still not indexed. The tester area stays behind Cloudflare Access.
- *Sign-in is Cloudflare Access:* testers already get emailed one-time codes, the gate protects the build itself, and its token carries a stable user ID the Worker keys everything to. No username or password until players need one.
- *Tester data in D1 (answered):* reports with their context and an optional save, replies, cohorts and assignment progress, behind a small `/api` in the Worker.
- *Assignments from a file, by cohort (answered):* `beta/assignments.json`, versioned in the repository; testers get a cohort letter, so no email goes in the repository.
- *Prepared positions are built, not shipped:* a test position is a scenario, seed, difficulty, week and stopping point, played to on the tester's machine with the office's own decisions. It runs under its own autosave, so the tester's campaign is untouched.
- *Saves stay local for now,* with export and import, and the load screen says so. Cloud saves wait until lost progress or device switching hurts a test.

**D175. Personal deals by default** (the designer, 2026-12-04, after the salary fixes and calibration round 2; `docs/SALARY-PLAN.md`).
- *Every New Game starts on personal deals:* Road to December, the sandbox, the First Champion and Channel 6. The economy was built, reviewed and fixed (I183–I193), Road's week-45 renewal and the raise lever were made for it, and the First Champion's and Channel 6's goals were tuned on it.
- *No player-facing choice of the old pay.* The flat retainer stays for development and testing only, behind `?legacy` (or `payoff-dev = legacy`), the way `?pay` worked before.
- *Saves keep their rules.* A run keeps the economy it started with through a reload, Replay, a restart or a redraft (D160), so existing legacy runs play on as they were.

**D174. Channel 6 in the sandbox** (TV-PLAN step 5, 2026-12-04).
- *When it offers:* from week 12, the first week Harbor City (the station's home, where its signal is clearest) has been at least 60% full over the last eight weeks' shows there (at least two of them), with cash for 13 weeks of production. The letter arrives after the week before, so it is read before the Office that answers it. A station that comes back after a no, a pass or a show taken off the air waits at least a year (52 weeks) before it can write again. The terms are the scenario's: $600 a week production, a $400 pilot fee, $900 renewed.
- *Answering:* the owner accepts or declines at the Office in the letter's week; no answer is a no. Play ahead stops for the letter and never answers it. Accepted, the pilot is the scenario's: the first episode two weeks later, the station's view six weeks in, its decision on the last six episodes at twelve.
- *Leaving:* once a show is on the air, the Office can take it off after that week's episode, with no fee; the station then stays away a year. Taken off in a week the station would have written (its view or its verdict), it doesn't write.
- *Renewal:* renewed, the show runs a 13-week season at the higher fee, and the station judges that season's last six episodes at its end against the same bar: another season or a pass.
- *Old saves:* only sandbox runs started on this version have a station. Existing saves load and play as they were; a rebuild keeps what its save had, and Road to December, the First Champion and Channel 6 itself are unchanged.

**D173. Trust and legibility after the Books and Show File redesign** (the designer's review, 2026-12-04).
- *Which save can load:* a save is offered a rebuild only when the rebuild can work, as far as that's known before replaying anything. A sandbox save whose draft isn't recorded, or whose pool this version no longer generates (its fingerprint at its own recipe doesn't match), and a save with pay rules this version doesn't know, are listed as older saves that can't be continued here, saying why, with Export original and Start a fresh draft (Start again with these settings outside the sandbox). The title says the same where Continue would be. A save whose decisions only fail on replay still fails then, with the original kept.
- *The Show File's tabs:* the selected piece's label is the file's dark ink with the oxblood underline, in either theme; the others stay muted.
- *Rematches in Book a Feud:* a pair not in a feud whose last meeting was a blowoff is a **restart** ("Restart feud · ended last week"); one that met outside a feud is a **rematch** ("Rematch · met 3 weeks ago"). Neither is called new: the heat column shows the heat left, the booker's read and the preview say what restarting builds on against something fresh, and the table's kinds are New pairs, Restarts and rematches (both on by default) and Running feuds. The ranking is unchanged: the label lets the owner weigh it.
- *The common payoff date:* when more than half the pairings would end at the same show, the Payoff header names it once ("Most: …") and those rows say Same; only rows whose timing differs give their own show, as Sooner or Later.
- *Circuit returns' lead:* one observation, not every town twice. The biggest move on the visit before, with every town that made it and the price ("Cedar Falls and Lone Pine each gained 12 percentage points on the visit before at $2.25"), then the lightest house ("Lone Pine still drew the lightest house"). With no visit before, how the houses met the office's forecast (a miss first); with no forecast, the fullest house; a full circuit is "Every town sold out". The table keeps the rest.
- *The ledger's date:* the Books are headed "Last closed week", so the accounts' week and the game's header (the week being played) read together.

**D172. Wrestling on Channel 6's goals and its page** (the designer, 2026-12-04, D166 steps 3–4; `docs/TV-PLAN.md`).
- *The paid house:* September's big show (week 38) must **gross $7,000 or more**. Harbor City sells out about nine nights in ten, so its share of the house can't judge the run; the gross can. In the harness, the three goals together are met by 46% of runs that tease the marquee on the air, 40% that build to the paid show, 32% that give the marquee away and 28% on the booker's picks.
- *The cash goal:* more cash than at the start, as in the other scenarios.
- *The weekly pick:* its own desk step. After the cards lock, a broadcast week shows a Channel 6 step with the booker's pick ready (the semi-main, and the best talker in the hottest pairing): the owner can change the bout (or air none) and the interview (or none). It's skipped like the other steps when the booker runs the week (Delegate, Play ahead). A kept pick airs as the booker's.
- *The letters:* the offer (week 12), the halfway review (week 20) and the renewal (week 26) arrive in the Inbox as letters from the station. Each week's results add a short rundown: the bout and how it ended, the interview, the audience and the money. The Books get a Channel 6 panel: the deal so far, the signal by town, the episodes and their audiences.
- *Easy:* the desk step explains the stakes in full: what airs free is seen for free, a clean finish on the air costs the paid rematch for two weeks, a dirty one about half that, a DQ or a draw builds, an interview only builds.

**D171. The Show File's newspaper ad** (the designer, 2026-12-04, the last of backlog 44's printed pieces).
- *Where:* a fifth printed piece in the Show File, the Courier ad, clipped with the paper's name and date. Not on the results page.
- *When it ran:* the Thursday of the show's week, after the bill went to the printer at the week's commit, so it carries the bill as advertised.
- *What it carries:* WRESTLING, the night and bell, the date, the hall, the main event with its billing, the semi-main and "and four other bouts", admission and "Tickets at the box office". Black ink on newsprint.
- *The Classic:* a bigger ad, two columns wide, its name reverse-printed on a band, the skyline in halftone at the foot.

**D170. The Show File's ticket and folded program** (the designer, 2026-12-04, backlog 44's slice 2).
- *The program:* the card and the tale of the tape. A cover (the promotion, "Official program", the night, the hall, 10¢); inside, the evening in running order from the first bout, each wrestler with where he's billed from, his height and weight; the main event across the facing page with both faces; on the back, the champion as the program went to press and the next big show's date, with no card promised for it. Every fact comes from the save.
- *After the night:* the ticket is torn at the perforation; the program stays as printed. Results stay in the clipping and the box office.
- *The ticket's number:* after the night, the stub carries the last ticket sold, the paid house ("No. 3,982"). Before it, the proof's stub is blank.
- *The Classic:* its ticket and a souvenir program are in the deluxe bill's livery (I214).

**D169. The First Champion's first defense is judged on its stars alone** (the designer, 2026-12-04, from the threshold harness; `docs/CHAMPION-REPORT.md`).
- *The finding:* `sim champion` played 100 territories through the scenario under five booking policies: the office's proposals; the belt moved into the main event on its two nights; and that with the price cut by a fifth, raised by a quarter or raised by half for those weeks. Harbor City's 4,000-seat hall sold out on 96–99% of defense nights, and on 85% even at a quarter over the office's price. The 85% house test almost never decided a run. The defense's official stars (median 3★ for the office, 3.25★ with the belt on top) and the cash goal (met in about 71% of runs under every policy) decided them.
- *The choice:* the first defense is a title match with a champion in it, rated **3★ or better (official)**. The house isn't judged, and the finale still shows the crowning's and the defense's houses. Whole-verdict wins: about 42% for the office's proposals and 53% with the belt in the main event. The alternatives, recorded: 2.75★ (50% / 58%); a gate test (the defense's gate at 1.5× the April Saturday's), which only a raised price passes (the office's proposals 4%, a quarter over 53%) and which an underpriced April could game; or the shipped 3★ with 85% of the house.
- *The copy:* the challenge reads "Announce the belt. Crown a champion. Deliver the first defense."

**D168. The First Champion: founding a championship as a scenario** (the designer, 2026-12-04, after a proposal to make founding a title a short storyline; plan in `docs/CHAMPION-PLAN.md`).
- *The premise.* A territory that sells tickets but has never crowned a champion. Over three big shows the owner announces a belt, crowns its first champion, and books the first defense. The scenario ends on the first evidence of a championship people care about.
- *One new state:* a promotion with no title yet. Commissioning the title (its name, the crowning date, how contenders earn their places) is the owner's decision and a public occasion. From then on, the local championship's rules (D138) carry the vacant belt, the crowning, defenses and vacancies. In the sandbox, the opening state is optional.
- *The first route* is two named contenders, offered as complete pairings with the booker's case for each. Qualifiers (four wrestlers, two bouts, a final) come later. No hidden Prestige gate.
- *A failed crowning* (a DQ, a draw, a no contest, a finalist backing out) leaves the title vacant. It brings a real choice at the next Office meeting: rebook, substitute or move the date. The Courier reports it, and the finale judges the recovery.
- *The finale* judges a champion crowned, a credible first defense, and sound finances across the big shows. Its thresholds are calibrated from harness runs with several booking policies.
- *The unlock is staged with D167's art:* the wall, the belt on the bill and beside the ring, the champion's portrait, and a lineage entry that opens the night's bill and clipping.
- *Order:* built before Wrestling on Channel 6 (D166). Found a Championship comes to the sandbox afterward.

**D167. Pixel art that shows time passing and decisions landing** (the designer, 2026-12-04, after a proposal to use the pixel scenes for consequences; plan in `docs/ART-PLAN.md`).
- *Rules for every scene:*
  - the exact numbers are always beside it, never hidden behind it;
  - it draws real totals in a stable pattern and claims nothing it didn't track;
  - it plays once, when the event happens, recorded in the save. A reopened report, a reload or the Show File shows the finished still;
  - it can be skipped and never blocks play;
  - one Motion setting, defaulting to the system's reduced-motion preference. With Motion off, the scenes stay as stills.
- *The first slice:* one fixed interior shot of the Harbor City arena, from the back corner. It's filled from the actual attendance over capacity, in a stable seating order (ringside first, the back rows last). It shows light, strong and sold out, with the biggest reaction kept for a real sellout. It goes on the results screen of Harbor City's Saturdays and the Classic, beside the attendance and the gate. Only the Harbor City arena for now; small-hall silhouettes later.
- *Then:*
  - the week turn: a short, skippable scene at the top of the Office, under about a second for an ordinary week. It's the road with the next town on a sign, or, some weeks, a program insert about a wrestler worth watching, built only from save facts, with a show line only for a confirmed bout;
  - the marquee substitution (with the Show File's Change of Bill) and the title-change photo;
  - the rest: a feud payoff, an attraction's arrival, the Classic's snow returning with the owner's main event and gate, and television's ON AIR light.
- *The order of builds from here:*
  1. the Books ledger (the designer's ledger note, I208);
  2. the arena interior;
  3. the week turn;
  4. the Show File's slice 2 with the marquee substitution;
  5. the title-change photo;
  6. The First Champion (D168);
  7. the Show File's slice 3;
  8. Wrestling on Channel 6 (D166).

**D166. Local television as a scenario, and the commercial polish order** (the designer, 2026-12-04, after a review of the live build against commercial management sims and a proposal for a local-television scenario; plan in `docs/TV-PLAN.md`).

**The finding.** Payoff looks like a commercial indie sim in its best moments (the marquee, the talent file, the Courier) and like a beta in the transitions between them. The gap shows in the work that repeats: comparing options, knowing what was handed to the booker, and using results for next week's decision.
- *The table.* At an ordinary desktop width the matchup table clipped the centre estimate after a star range, and in a fresh save the Feud and Fresh columns were mostly dashes.
- *The handoff.* The opening week's unlocked main event, finished by the booker, was called "Your loop main event" by the Courier.
- *The stars.* A 2.25★ critic average beside a 2.75★ booker expectation can read as a plain forecast miss.

**The designer chose:**
- *Polish in this order, after the booker (D165) ships:*
  - the matchup table: the full range always visible, the centre estimate in the selected row's detail, empty columns collapsed, room above the sticky bar;
  - the booker handoff as the routine week's default: Run the booker's card or Book the main event, "your main event is locked; the booker fills five bouts", and "you booked" kept apart from "you approved" through to the Courier;
  - results that teach: what each rating is, what's compared, and Books links that land on the relevant towns;
  - then the Show File's slices 2–3.
- *Reopen D88 for a scenario:* Wrestling on Channel 6.
  - Three quarters: before television, a pilot, then the renewal.
  - The pilot is part of the setup.
  - One featured bout and one interview are chosen from a card already running.
  - Recognition is kept by town.
  - The free show competes with the paid one through the advertised pairing and its timing.
  - The deal and the station's reviews go in the Books.
  - A three-policy harness on the same seeds.
  - *Plan now, build after the polish passes.* The sandbox gets the offer only once the scenario changes how you book.
- Kept: the 1950s pixel venues and portraits with period print. Future eras change the promotion's public face, not the navigation or the booking controls. D88's footprint for outside wrestlers stays.

**D165. The booker: a reason for each match, then a length range** (the designer, 2026-12-04, after measuring the booker's patterns on eight stock territories; plan in `docs/BOOKER-PLAN.md`).

**The finding.** In weeks 1–20 of eight stock territories: every loop card ran longest at the top (160 of 160), loop main events were booked to end by DQ (158 of 160), Saturday cards ran in descending lengths (23 of 32), returning loop pairings got last week's planned winner (636 of 655) and Saturday blowoffs were booked clean (54 of 54). The slot ladder (8 to 20 minutes) and the match formula's reward for reaching the slot's ideal length explain the lengths; the booker's fixed rules (DQ main, dirty below for a program, the better prospect wins) explain the rest. The harness (`pnpm sim booker`) reproduces each number.

**The designer chose:**
- *Change the booker before adding fog of war or randomness.* The booker infers each bout's job (put someone over, build the feud, settle the score) from the matchup, recent results, the feud's stage and the next show, so last week's result can change this week's advice. He offers two materially different ideas with a reason each. The automatic booker and "Booker finishes card" share the judgment.
- *Test a tired escape.* If DQ stays the automatic way to build heat, test a diminishing benefit for the same escape repeated in the same program.
- *Measure, then turn it on.* A bout's length from the pair and the match type is prototyped beside the slot ladder and becomes the default only if show quality, legal cards and December stay in range on the same seeded territories, with a report.
- *Condition later.* Short-lived condition goes to the backlog, built only if cards still feel predictable.
- Kept: a blowoff's clean finish as the usual recommendation; the slot's weight with the crowd and the show; the stamina penalty.

**Outcome (engine 0.29.0, I204).** Built and measured (`docs/BOOKER-REPORT.md`). The jobs brought the loop main event's DQs from 98% to 38% and last week's winner again from 97% to 42%, and a program's DQ after a DQ from 67% to 14%. Because the DQ stopped being automatic, the tired escape wasn't built. The length range met every acceptance target on the plan's eight seeds and became the default (`LENGTH_RULE` 1, the ladder kept as 0). The designer then chose the dirty turn for the loop's main event: a clean one there raised refusals and double-crosses and cost ≥4★ matches. The calibration stays on target except double-crosses, 0.203 a year against a 0.20 ceiling (a marginal miss, on the record), and the launch occupancy miss carried from 0.28.0.

**D164. Talent: specialists, the speaker's promo, ring styles and special attractions** (the designer, 2026-12-04, after an audit of engine 0.25.0's talent; plan in `docs/TALENT-PLAN.md`).

**The finding.** Opening rosters cluster around C: none of 1,120 stock wrestlers, 473 Road wrestlers or either full sandbox pool had a current A-range grade, though ceilings reach A. Entry grades start Talk and Look low, and veterans fast-forward against grade-50 opponents, whose pull holds them down. The match engine already rewards a specialist when one exists. Two gaps: a promo's heat ignores who gives it, and Look has no direct effect on the draw.

**The designer chose:**
- *Split it in.* The talent harness, the speaker's promo and specialist recipes come first, after calibration round 2. Ring style and billing come with the wrestler card (D160, D161). The Special Attraction comes with D158's Attraction-led philosophy.
- *Every world.* The promo rule and the attraction's draw effect apply to every world, with an engine version bump; older saves rebuild by replaying their logs. Specialists come in new recipe versions (a new Road opening, a new sandbox pool recipe), so an older save keeps its opening.
- *An authored floor.* A specialist's dominant grade is set directly with a floor near it; the development formula is unchanged.
- *Road and the sandbox first.* Road gets one authored specialist and one Special Attraction on a limited tour. The sandbox pool gets zero to two seeded specialists. The stock run is unchanged.
- Kept: the letter thresholds, the match weights, the weaker-partner weighting and the star curve. No style-against-style bonus table.

**D163. Stale deals: raises mid-term** (the designer, 2026-12-04, after calibration round 2's harness breakdown).

**The finding.** With the Money Man signing fair renewals and Road opening on one stale contract, the pay harness splits the wrestlers paid under their worth: across 40 seeds over five years on personal deals, 11% of wrestler-weeks are below market but not yet sore, and 17.7% are sore, past the eight-week grace and losing loyalty. The cause is the year-long deal: a wrestler's Star Power and the market grow while his guarantee stays put, and nobody can do anything about it until the deal ends.

**The designer chose:**
- *Raise mid-term.* The owner can re-sign anyone at his worth from the Roster at any time: a new year-long deal at his ask, his weeks short cleared. The AI owner gives a sore wrestler a raise when it can afford one. The booker's heads-up points to it.
- The threshold, the grace period and the pull stay as built.

**D162. Records: the promotion's record book** (the designer, 2026-12-04, after a proposal for a Records page; the plan is `docs/RECORDS-PLAN.md`).

**The proposal.** Each save gets a record book with This Season and All Time and three boards of five: Best Matches (by official rating), Biggest Crowds (by paid attendance, capacity beside it) and Peak Star Power (one entry per wrestler, kept after he leaves). Each entry opens the match, show or wrestler behind it. The boards are views over durable facts kept at the weekly commit: occurrence keys that survive repeat loop bouts, wrestler and town IDs kept in archived reports, a Star Power peak per wrestler per season, and a small versioned run record for comparing runs later. Older saves backfill what their reports hold and say where Star Power tracking starts; Road's AI weeks before the takeover stay out; a rebuilt save is labelled rebuilt.

**The designer chose:**
- *Facts now, boards later.* The save starts keeping the facts right after the salary review's fixes; the Records page comes after Book a Feud and the cards, so its rows open them.
- *Under the Books,* with a quiet "New promotion record" line on the morning-after paper once the results under it are reliable.

**D161. Cards for wrestlers, the promotion, the circuit and its buildings** (the designer, 2026-12-04, after a proposal to add wrestler cards with the feud-builder revamp; the plan is `docs/PROFILES-PLAN.md`).

**The proposal.** Clicking a name opens a card, and closing it returns exactly where the owner was. A wrestler's card reads like a program (portrait, billed-from line, height and weight, a one- or two-sentence blurb with a detail to remember) over the office file the game already has (availability, feud, deal, the booker's read, recent results). The same card frame carries the promotion (crest, history, Known for), the circuit (the route in order, its nights and crowds) and each of the five buildings (a name, one memorable detail, capacity, the next show and its record). Permanent identity resolves from a catalog keyed by the character, with its own seeded source, so opening a card never changes a draft, a replay or a result. The live record comes from the game under the disclosure rules.

**The designer chose:**
- *Build the wrestler card with Book a Feud,* as the revamp's first step after the salary fixes, with View Profile beside Select Wrestler. The promotion, circuit and venue cards are the second slice.
- *A from-scratch sandbox is a new company:* founded that run, no past, on the Harbor Circuit with its five buildings. Road to December keeps Harbor City Wrestling's 1946 history.
- *Road's opening roster and the curated sandbox veterans are hand-written;* prospects and arrivals get generated billing and blurbs that repeat for the same wrestler.
- *Readable profiles now; editing and gameplay effects later.* Known for and a crowd's character are descriptions until the simulation uses them.

**D160. Personal deals after Codex's review; Book a Feud** (the designer, 2026-12-04, after Codex's review of the salary steps on `a6e7607` and a proposal for the feud planner; the feud plan is `docs/FEUD-PLAN.md`).

**The review.** Steps 1–3 hold up: every test and browser check passed, the five-year harness reproduced byte for byte, and 52 weeks of legacy output matched the prior build across 12 runs. The week-45 negotiation gives the owner a real decision before the Classic. Two faults block the default: a replay, a redraft or a restart from the same draft can switch a run's economy (the launch flag fills in for a legacy run), and several renewals in one week each judge depth against the same opening roster, so the AI can let enough go to leave fewer than a legal card. Behind them: the Office's payroll misses the week's raises, the sandbox's draft still estimates the old $75 retainer, the first tap on a counter can be lost to the field's blur, the harness's bounds are p10 and p90 and individual seeds spread widely, and the Underpaid mark's detail is in hover text.

**The designer chose:**
- *Keep personal deals, behind `?pay` for now.* Deals, guarantees, points and the moderate pay pressure stay as built while the fixes and calibration come in.
- *Salary fixes first, in Codex's order:* economy inheritance and same-week roster depth; then the Office's payroll, the draft's preview and the one-tap counter (with the harness's labels and the Underpaid detail); then calibration: the Money Man renews affordable, near-market asks; Road opens with one conspicuously stale contract rather than half the roster sore; below market and sore are counted apart; the weak- and competent-owner long-run checks; Prestige before and after the first renewal wave; the Books show guarantees and payoffs per paid week and an incumbent's raise beside a prospect's deal. The global threshold and grace period stay until that breakdown shows where the problem is.
- *Book a Feud starts with its first match.* The planner becomes a roster picker: pick either wrestler, compare opponents the way the card builder does, or Ask the Booker for a few different ideas. Book the First Match is the primary action; Ask the Booker to Lay It Out and Lay It Out Myself are the full-plan options. Planned now, built after the salary fixes.

**D159. Decision flow: from recommendation to result** (the designer, 2026-12-04, after a playtest review of the live build; the plan is `docs/FLOW-PLAN.md`).

**The problem.** Booking one main event, delegating the rest, changing a finish when a wrestler refuses and reading Saturday's paper already plays like a management game. The rough parts are the handoffs: what explains why to make a call and what shows what came of it sit in different places, at different levels of detail. Paying a refuser promised "He does the job as booked" though it works 90% of the time. The finish options put their figures in different places. The owner's calls sat below the paper.

**The designer chose:**
- *Plan all five of the review's changes; build pass 1 now:* the refusal copy, the finish comparison and the Courier's decision line, one complete sequence. Pass 2 is the Office's one priority, links between files, and the pacing of ordinary and big weeks.
- *The Office's priority is deadline first:* this week's decision, then a deadline within four weeks, then a warning from last week's results.
- All of it is page work: no engine rule, save format or simulated result changes, and every level keeps what it reveals.

**D158. Promotion and circuit style** (the designer, 2026-12-04, after a proposal reviewed against `a423bc9`; the plan is `docs/STYLE-PLAN.md`).

**The problem.** Payoff has promotion identity and a working circuit, but almost no style. Harbor City's written booking identity is text only: changing it changed none of 360 simulated shows. Every promotion books and hires by the same game-wide priorities, and every town answers a finish the same way.

**The designer chose:**
- *Plan now, build after pay.* The style plan is written now; building starts after the salary plan's step 3, so the two changes to the AI's decisions aren't tuned at the same time.
- *A booking philosophy of two independent choices:* what you feature, and how you build the roster (Veteran-led, Mixed, Develop prospects; experience by career matches).
- *All four feature styles,* each with a different job on the card. Ring-first decides the featured match, Feud-first which rivalry gets a promo and another week, Attraction-led who is advertised on a big card. Balanced is today's booker, exactly. Styles are small nudges among close candidates, after legality, locks, protection, titles and stamina, and they never change the random draws.
- *The first crowd difference is the first piece of D110:* a per-town Smart grade scaling what a finish costs that town's buzz, starting with two Harbor towns. It grows into D110's Mark and Smart grades rather than being replaced.
- *Harbor City is Feud-first under the new rules,* so its written identity becomes true in play. Legacy worlds and old saves stay Balanced and unchanged.
- *Versioned like the economy:* a style record only new starts write, absent meaning today's rules byte for byte, and a paired harness (`sim style`) with parity, "style is felt" and D135 gates.

**D157. Salaries after Codex's review** (the designer, 2026-12-03; the revised plan is `docs/SALARY-PLAN.md`).

**Codex's verdict:** build with changes. Personal deals fit, and the nightly split stays central. Codex reproduced the audit exactly, and asked for three things to be settled first: underpay, a failed renewal's week, and the economy on replay.

**The designer chose:**
- *Underpay is being short on guaranteed money, and it weighs on loyalty only.*
  - The guarantee materially below his worth, past a grace period, shown beside what the split actually pays him.
  - A bounded pull on Promoter Loyalty.
  - No direct departure multiplier in the first version.
  - A departure reads "jumped for money" only when the pay effect changed that draw's outcome.
- *A failed renewal works the advertised week.*
  - Renewals resolve before booking. He works the week on his old deal and leaves at the next week boundary; the belt is dropped or vacated there.
  - Renewals run in a stable order.
  - The AI keeps a legal card and division depth in view.
- *A renewal can be lower.* At expiry, the ask follows his current worth; the owner can offer less, and he can refuse. No ratchet.
- *Road to December has one authored renewal,* a recognizable wrestler mid-run, away from the Classic's week. The other inherited deals end after the scenario.

**Taken as Codex recommended:**
- *The market signal:* the main one is a smoothed gate per show, compared like for like, without tentpoles, with a reference and a floor. Prestige adds only a capped premium. Profit never sets the ask; affordability uses cash flow and runway.
- *Saves:* the economy version travels with every start path (rebuild, the takeover's AI weeks, the draft, Replay), and a missing version means legacy. Replay repeats the save's economy. Draws use `seedIndexedStream`, keyed by wrestler and by deal; no global stream is added. Three save tests.
- *What each level shows:* the terms on every level, and the read on him by level. Hard gets the booker's word, never the odds.
- *The harness:* one cohort, a controlled Star Power test, operating revenue only, refusal payoffs apart, and the sandbox with its championship. The opening gate also covers the first 8–12 weeks. Growth is gated only where gates grew. Exits are split by kind. The share of revenue and the top-to-median ratio are diagnostics, and the 30-year cash band is unset.
- *The build order:* deals behind a harness option; one complete renewal path; calibration and the screens; review. Early re-signing waits.

**Recorded in the design doc:** D156 brings a limited form of negotiated deals into the 1950s, on purpose (§17).

**D156. Salaries: personal deals, yearly renewals and the market** (the designer, 2026-12-03, after a salary audit; the plan is `docs/SALARY-PLAN.md`).

**The audit**, three seeds over five years, stock and sandbox:
- Pay barely tracks the wrestler. Card position moves the split 6.7×, Star Power only 1.6×, so the top earner makes 2.0–2.6× the median.
- Nothing grows. Talent's share of revenue stays at 41–52% every year while Prestige triples.
- Cash piles up: $100,000 becomes up to $1.08M in five years, and $1.40M is the 30-year median.

**The designer chose:**
- *A personal deal per wrestler.* A weekly guarantee in place of the flat $75 retainer, and points that weight his cut of the nightly payoff. The payoff pool itself stays as it is.
- *Yearly renewals.* Deals run 52 weeks from signing, staggered through the year. At renewal he asks for a raise; the owner accepts, counters or lets him go. The AI owner decides when delegated.
- *Success raises the market.* His ask scales with his Star Power, his temperament (Ego, Business Sense and Loyalty), and the promotion's Prestige and recent gate per show. Division is never an input.
- *An underpaid wrestler may jump.* Pay below his worth lowers Promoter Loyalty and raises his chance of leaving. This replaces the bottom-quartile flag. The inbox says he jumped to another territory for money.

**How it's built:**
- It's a new economy version that only new starts write. Existing saves and the legacy regression keep their hashes.
- The numbers live in a versioned engine table, not the pinned constants.
- A paired `sim pay` harness gates it:
  - year one costs within ±5% of today;
  - the top earner makes ≥ 3× the median;
  - guarantees grow ≥ 1.5× where Prestige doubles;
  - folds and departures stay in their bands.
- It's built in four steps: deals and worth; renewals and jumps; the page; then Codex's review.

**D155. New Game after Codex's review** (the designer, 2026-12-03). Codex kept the redesign. On a desktop it passes the across-the-room test; on a phone the way in was a scroll away. Codex found no P1s. The designer chose:
- *The marquee: both fixes.* Keep the whole-pixel scaling (I180), and also give LAMPLIGHT / CLASSIC a larger hand-lettered sign with more space between the letters.
- *Motion: once, then still.* The bulbs come up and a short snowfall settles within five seconds, the first time each scene is drawn. Nothing loops. Reduced motion is still from the start.
- *The phone: Start in a bar.* One Start button sits in a low bar at the foot of the screen, with room kept so it never covers the difficulty, the guide or the territory's error. The scenario rows get shorter.

The other two findings are fixed as Codex proposed:
- the text over the art has a backing that's dark by the point the letters start, for at least 4.5:1 against any pixel behind it;
- each level has its own description for assistive technology, and an opened section stays open through a redraw.

Next, as Codex suggests: this layout carries Create a Promotion, with the Civic Hall as its invitation. The second official scenario gets its own scene inside the arena: the vacant belt on the timekeeper's table under a pool of light, with empty seats beyond the ropes.

**D154. New Game as one featured scenario** (the designer, 2026-12-03, after Codex's review of the New Game screen). The screen read as three separate pieces of a web template: the same marquee as a thumbnail and again as a cropped banner, the scenarios as radio buttons, the challenge hidden under Victory conditions, and every setting given an equal row. Codex's first revision, kept narrow, is taken as written:
- *One picture per scenario.* The list loses its thumbnails and becomes full-width, text-led rows: the name, one line on what you're taking on, and the era. The selected row has its own surface and an edge in ink; the radios stay, with keyboard focus.
- *The feature is one scene.* *Road to December* is the Harbor City arena on a snowy night with THE LAMPLIGHT CLASSIC on its marquee; the sandbox is a cooler, plainer scene, an empty small-town hall at dusk with OPENING NIGHT on a board out front. The title sits over the scene's open sky, so the art carries part of the title area.
- *The challenge up front,* in one line under the title ("Fill the hall. Deliver a 4★ feud payoff. Finish ahead."); the exact terms stay under Victory conditions.
- *The setup beside Start:* the three levels in one row with the chosen one explained under it, the first-week guide as one checkbox, the territory on one line with Advanced setup.
- *Start says where it goes:* "Start Road to December", or "Go to the draft" for the sandbox. Copper is for that button alone.
- *The header* is the PAYOFF wordmark with a quiet Back.
- *Motion:* snow falls slowly and the marquee's bulbs flicker; reduced motion gets the still.

The test is the one Codex set: from across the room, you can see the venue, the scenario's name and a way in.

**D153. Create a Promotion, then a second scenario, then a small editor** (the designer, 2026-12-03, after Codex's review of the sandbox). The New Game screen keeps two ways in: **Play a Scenario** (take over a particular promotion at a particular moment, with a deadline; *Road to December* first, and prominent for a first-time player) and **Create a Promotion** (pick the business, give it an identity, decide how to build the roster, and start an open-ended career; *A Year from Scratch* is its foundation). The order is the designer's, as Codex proposed:
1. **Create a Promotion:**
   - *Two tested starts:* the existing sandbox opening as the standard one, and a smaller, leaner promotion: less money, a cheaper roster, more modest halls. Each is pitched in a line about life in that save, and shows the facts that matter before it starts: the cash, where it works, and the first obligation or opportunity. The test is that the two starts lead to a different first booking or business decision; if they don't, the lean one needs more character or a sharper constraint.
   - *Identity:* the promotion's name, its initials and one of a few looks (navy and cream for a respectable regional outfit, oxblood and cream for an old fight-poster one), previewed on the setup screen. It shows up afterwards on the Office header, the first bill and the marquee (D152). The paper stays the town's: the *Courier* covers whatever the promotion is called.
   - *The roster:* **Take the booker's picks** (seen before accepting) or **Draft my roster**. Later: pick a few, and let the booker finish the draft.
   - *Difficulty stays separate* from the start: the start is what you inherited, the difficulty is how much help you get.
2. **A second official scenario, by hand:** a vacant championship, a slipping Saturday gate, and eight weeks to establish a credible new headliner. It uses the title, the venue art and the *Courier* together. Track every setting it needed.
3. **A small scenario editor** built from that list: the starting promotion and date (cash, hall, the first shows), the roster and its situation (an incumbent or vacant title, a feud or two, who already draws), the premise and objectives (what's inherited, what must be done, when it's judged), and a preview with test play from the player's seat. It checks for an unplayable opening: a legal first card, dates that come before the deadline, objectives that still make sense with the chosen start. Map drawing, a wrestler database editor and event scripting come later.
- *The foundation now:* every start, scenario or built promotion, writes the same record of how the save began, with a version, and keeps it in the save. A rebalanced start doesn't change a career already under way, two runs from the same opening can be compared on Easy and Hard, and a playtester can be handed the same opening.
- *The first release's playtest:* create two promotions quickly, recognise each on its first poster, and make different decisions by the end of week one.

**D152. Art from three places in the business** (the designer, 2026-12-03, after Codex's art review). The promotion prints the posters; the audience sees the arenas; the local paper records what happened. The art should let a player recognise a wrestler, a building or a good night without reading a label, from a small set of pictures that change with the save: the same Harbor City hall, the same ring, the same dozen faces. The designer chose:
- **Pixel art for the small world, illustrated print for what people in it make.** The arenas, their crowds and the territory map are compact pixel art with a few frames. The bills, posters and the *Courier*'s photographs are print: strong ink, condensed lettering, warm paper, halftone. The portraits bridge the two. The pixel world keeps its own night colours in both themes, as the newsprint does; colour lives in the illustrations (warm marquee bulbs, the Classic's oxblood and gold, the paper), and the Office stays calm.
- **The Harbor City arena,** at one fixed angle, recognisable at thumbnail size: a narrow brick front, a tall vertical sign, a ticket booth set off to one side, the marquee with the bill. Its states are ones the game can report, judged against **that hall's capacity**, so a packed small hall reads as a win:
  - *before the show:* the lights on, the main event on the marquee, the window ready to open. This is the promotion's promise;
  - *a light crowd:* stretches of empty sidewalk and a few small groups; the building still looks cared for;
  - *a strong crowd:* a queue at the booth, more people under the marquee, the doors open on a warm lobby;
  - *a sellout:* only on the actual result, a SOLD OUT card on the booth and a line down the block.
  The exact attendance and capacity sit beside the picture.
- **One face, three jobs.** In the builder a clean headshot; on the show bill a tighter crop in the promotion's ink, refreshed when the main event changes; in the *Courier* the same portraits as dark newspaper art with a dated caption. The poster shows what was sold, the paper what delivered: when an undercard bout beats the main event by half a star or more in the critic's eyes, the undercard gets the photograph.
- **Motion is short and earned.** The marquee lighting and a figure or two walking to the doors take about half a second, with the results readable at once; a new clipping settles onto the page; the bill stamps when the main event changes. Each runs once, the controls work throughout, and reduced motion shows the same last frame. Later, a single ringside shot for an exceptional night (a title change, the Classic's main event), its pose tied to the result: a DQ never gets the raised belt.
- **First, one complete Harbor City Saturday:** the arena, its three crowds and the sellout, the bill with the portraits, and the *Courier*'s photograph, judged by playing a weak Saturday and a sellout side by side. Can you recognise the building and the wrestlers at a glance; can you tell which night went better before reading the attendance; does the morning paper make you want to look back at it later? Then a second, equally recognisable venue (a squat loop hall with a low awning and one bright window) and the first title-change clipping, before more animation.

**D151. A material for each part of the week** (the designer, 2026-12-03, after Codex's look at the live run). The dark palette suits the game. The monotony came from using nearly the same blue-charcoal for the Office, the card builder and the *Courier*: adjacent surfaces were about 1.08:1 apart. Copper also did too many jobs: after accepting the booker's call, the chosen winner, finish and length were copper, and so was Lock & next. The fix gives the three places different materials and keeps the controls the same across them:
- **The Office:** the promotion's navy (`#23344A`) as the header band, edge to edge, where the promotion's name, the week, the next show and the cash live. December's budget gets a navy rule down its side and a navy heading, so it reads as one decision. The fields stay quiet.
- **The builder:** a chosen option is selected slate (`#283B51` with a `#7FA3C0` edge and a check) in the dark theme, pale slate in the light one. The running order sits on its own slate surface. The active slot has an edge stripe and "Booking now". Locked bouts settle back to neutral with a lock. Copper is kept for the one action still to take, and green for the moment a lock lands. The booker's-call tag is outlined, not copper.
- **The *Courier*:** the masthead, the banner, the lead and the territory's nights on one sheet of warm newsprint (`#E7D9BE` with `#24211D` ink, 11.5:1), in both themes. The reports and the action bar below it stay in the game's surfaces.
- **The Lamplight Classic:** oxblood (`#582A33`), aged gold (`#C6A15B`) and cream. The poster turns from navy and red on newsprint to cream and gold on oxblood, and the calendar's Classic, the feud timeline's Classic week and December's strip follow it. Gold is decoration: a warning keeps its own icon and words.
- **The scenarios' art:** Road to December a lit marquee on burgundy brick, the sandbox the territory map's steel blue. The difficulty controls are the same in either.
- Every new text pair meets 4.5:1; the light theme carries the same roles.

**D150. Stipulations, falls and time-limit draws** (the designer, 2026-12-03, after D149). The game's pull is building a feud for three weeks and cashing it in at the month's big show, so the next feature enriches that payoff. The designer chose stipulations, falls and draws ahead of promos, managers, tag teams and the 1960s. Promos are the planned follow-up, for the build between big shows. This is BACKLOG items 6 (an advertised stipulation) and 14 (falls and draws before tag teams). The designer chose:
- **The first set is five:** time-limit draws, two out of three falls, no disqualification / Texas death match, the steel cage, and loser leaves town. Mask vs. mask and hair matches follow once a mask is part of the wrestler, not just a ring-name style (`isMaskedRingName`).
- **Big shows only:** a stipulation can be booked on the monthly big show and the December Classic, never on a loop night. A time-limit draw is a finish, not a stipulation, so any card can have one.
- **Loser leaves town means away for a while:** the loser is unavailable for about three months. He then comes back with a return the crowd wants to see: a lift to his draw and to his first feud's heat for a few weeks.
- **Overuse fades the lift:** each stipulation's lift to the draw and the stars fades if it ran recently in the territory, and recovers with time. The player can always book one; overdoing it just stops paying. There are no hard limits.

*The plan.* Every number below is a starting point, to be set with the season harness before release.
- **A time-limit draw** is a new finish, `draw`, booked at 20 minutes or more:
  - nobody wins: the outcome's winner is null, with no Star Power transfer and no win bonus;
  - it can't be a blowoff, and in a running feud it builds heat faster than any other finish (about ×1.25), because the crowd wants the rematch;
  - in a title match the champion keeps the belt;
  - it costs a little buzz, about as much as a dirty finish.
- **Two out of three falls:** at least 20 minutes, stars about ×1.04, and a small lift to the match's draw (about +10%). It may end 1–1 on time, as a draw.
- **No disqualification / Texas death match:** DQ isn't allowed as the finish. Stars about ×1.06 and draw about +12%. The injury chance for both wrestlers is ×1.5. As a blowoff it cashes in more of the feud's heat (the reset ×1.15).
- **The steel cage:** no DQ. It has the biggest lifts: stars about ×1.08 and draw about +25%. The injury chance is ×1.5, and it's the strongest feud-ender (the reset ×1.3).
- **Loser leaves town:**
  - The loser must lose clean or dirty; DQ and draw aren't allowed. Draw about +30%, and the feud is fully settled.
  - The loser is unavailable for about 12 weeks. His refusal stakes are ×1.5, so a proud wrestler may refuse to go.
  - A champion can only be booked into one with the title on the line, and the winner takes the belt.
  - The return: on coming back he has a draw lift and a heat head start in his first feud, both fading over a few weeks.
- **What all five share:**
  - **Promises:** an advertised stipulation raises what the card promises (O103), so a flat cage match hurts the town's reputation more than a flat ordinary match.
  - **Substitutes:** a substitute drops the stipulation, as a substitute already drops the blowoff (D114). The promise is credited by the appeal ratio, as today.
  - **Freshness:** each stipulation records when it last ran. Its lifts scale with that freshness, which recovers over a set number of weeks for each kind: the cage slowest, falls fastest.
- **The booker:** the AI booker uses them sparingly. It books a stipulation only on a feud's blowoff at a big show, and prefers whichever is fresh, so handing a card to the booker isn't weaker than booking it yourself.
- **Booking warnings:** two new ones, for a stale stipulation and for a loser-leaves-town match that would take away the player's planned December headliner.
- **On the page:**
  - In the builder, a big-show bout gets a Stipulation step (default None), whose options say what each costs and pays. The Finish options follow its rules; for example, DQ is disabled in a cage.
  - The running order, the bar's receipt and the *Courier* bill the stipulation ("LOSER LEAVES TOWN").
  - A wrestler who is away shows when he'll return.
- **Compatibility:** the change is engine 0.22.0. A card without a stipulation or a draw resolves exactly as before. But the AI booker now uses stipulations, so the AI's runs change, and the calibration report and season harness are rerun. Old saves load: the new fields are optional, and a save from 0.21 is rebuilt by replaying its log.

*The build*, in four steps:
1. **The engine:** types, validation, outcomes, heat, the draw, the promise, injuries, the time away and the return, freshness, constants and tests.
2. **The booker and the warnings:** with the harness calibrated on how often stipulations run and what they earn.
3. **The page:** the builder step, the finish rules, the receipts, the *Courier*, the away list and the browser checks.
4. **A Codex review packet.**

**D149. A keyboard shortcut for Lock & next** (the designer, 2026-12-03, after Codex's review of D146). The card builder gets one discoverable shortcut, Ctrl+Enter (⌘+Return on a Mac), which presses Lock & next. The designer chose it over a single L key because it's the usual "submit this" chord, it works even while typing in the minutes field, and it can't be pressed by accident. The key is shown on the button itself. Drag reordering and one-key winner or finish choices stay deferred, as Codex advised.

**D148. On a phone, the running order folds to one line** (the designer, 2026-12-03, after Codex's review of D146). Codex suggested it, and the designer agreed. On a phone the builder's running order folds to a single summary line, such as "Main event locked · 1 of 6", with a button that opens the whole card. On a desktop the running order stays beside the editor. The play style worth polishing first: book the main event, see it on the card, and hand off the rest.

**D147. Standard sizes for options and rows** (the designer, 2026-12-03, after D146). The boxes came out in random sizes: some long, some short, with text deciding each box's size. Professional games standardize this with layouts, and deal with places where text commonly spills over. The rules:
- **A row of options splits its width evenly:** two winners in halves, three finishes in thirds, the lengths in equal columns. Every box in a row is the same width and height, whatever its text.
- **Every option has the same slots:** a title line, the booker's tag in a fixed place, and a detail area of fixed height. A tag never adds height to one box, so titles and numbers line up across the row.
- **Text is clipped to its slot rather than growing the box,** with the full text as a tooltip; numbers use tabular figures.
- **Rows in a list are one height:** a status such as "Booking now" sits on the slot's name line, not on a line of its own.
- **On a phone** the same rules hold with fewer columns.

**D146. A visual and interaction pass on the Office, the card builder and the results** (the designer, 2026-12-03). A desktop management game, with compact controls, a strong selected state, and one consistent place to commit each decision. The *Harbor City Courier* is the reference for how much personality the game can carry, and it keeps its own look.
- **One shared bottom action bar:** each screen has one primary action and clearly labelled secondaries.
- **Compact rectangular controls**, with distinct hover, pressed, keyboard focus, selected and disabled states. The rust accent is kept for the main action and for a meaningful selection. Repeated actions must look unmistakably clickable.
- **The builder as the centerpiece:**
  - on desktop, the main-event-first running order sits beside the bout editor;
  - the running order shows which slot is active and what was booked in each locked slot;
  - winner, finish and time get direct controls;
  - **Lock & next**, **Suggest this bout** and **Booker finishes card** are easy to find and visually distinct.
- **What doesn't change:** the simulation rules, the booking flow, and save compatibility.
- **The acceptance path,** at desktop and narrow widths: adjust the ticket price, book and lock the main event, delegate the remaining bouts, run the show, open a town's results, and advance the week. At every step the next action is visible as soon as it's available, and the player can tell what a click just committed.

**D145. The road after build 2: finish mixed bills, then give the owner a reason to pick up the phone** (the designer, 2026-12-03, after R15). The order of the next major features, each in its smallest version worth playing:
1. **Finish the women's division:** legal mixed bills through manual booking, delegation and injury substitutions (D144's cycle 2, then D142's cycle 3). *The test:* can the player build a wrestler into a Saturday headliner and still have a credible next opponent? Its answer says when the division is ready for a belt.
2. **One manager who can talk:** one client, one paid mouthpiece, one existing promo slot. The player decides who speaks this week and sees what it did for the program. It tests whether managers make a creative decision before stables or interference are added.
3. **A visiting wrestler on a fixed date:** a neighbouring office calls and offers one wrestler for one Saturday, with a fee, a reply deadline and a condition on the finish. The owner books a local challenger, negotiates the finish, or passes. The first visitor is a regular attraction; a visiting champion, with title recognition and protection rules, comes later. This is the next major feature after the manager: the championship gave the player someone to chase after a feud ended, and a visiting attraction gives a reason to stop delegating in the middle of the year.
4. **One town with a date worth fighting for:** an expiring Saturday deal at one venue, and one alternative hall with different rent and capacity. It gives the owner a decision specific to the town (in the designer's playthrough, Harbor City kept selling out while Lone Pine struggled) and gives Hard a real economic trade-off.
5. **Tag teams:** regular 2-on-2 bouts and persistent partners, with one team given a reason to stay together across several shows. It's a big addition, and costly: matches, refusals, injuries, substitutions and reports all have to understand teams.
- *Alongside those cycles, a small promotion record book:* the owner names the promotion; the record keeps title lineage and the major shows, and who came in, who left and why. Year 2 should remind the player which decisions made their territory distinctive (backlog 35; a first slice of backlog 9 and 32).
- *Deferred:* full alliances, rival warfare, a general ambitions menu, and a women's championship. The single visiting date is the test of whether outside relationships are fun: if testers remember the fee they risked, the finish they agreed to, and what it did for their local wrestler, that's the reason to build the world out around it.

**D144. Build 2's second cycle: legal pairings and substitutions, and the three questions before it** (the designer, 2026-12-03, after Codex's review of `7fcfe52`, which made cycle 2 ready to build). Codex's verdicts: I166 is ready for ordinary testers; cycle 1 is ready with two fixes before sign-off (the mixed save's gate, and the harness's hire count and warm-up, both fixed in I168). Each answer took Codex's recommendation.
- *Saves played in cycle 1:* development-only. A mixed save (recipe 3, or a world with divisions) plays only in the development setup; everywhere else it's labelled, refused with the reason, and kept exportable. Once cycle 2 lands, the page offers a restart from the same draft rather than converting it: a silent conversion could rewrite a played season.
- *The AI's division depth:* an affordable hiring preference with release safeguards, not hard quotas and not ordinary ranking alone. A prospective hire can restore useful cover without committing the office to spending it can't afford, and a release that would leave a division without a legal pair is held back.
- *No compatible substitute:* the bout is dropped and the card takes the legal short-card path. No unrelated rebooking and no crossover: the decision stays visible, and the owner has a reason to keep a bench.
- *Codex's cycle 2, in order:*
  1. **Eligibility and usable capacity in the engine:**
     - one pure same-division predicate beside the card rules; `OwnerView`, `BookerView` and `bookerViewOf` carry what it needs;
     - used by `greedyBooker`, program selection, suggestions, `cardSizes`, locked-slot completion and authoritative validation, keeping legacy ordering and RNG behaviour;
     - legal pairs are the sum of `floor(available / 2)` by division (5+3 make three bouts, 6+2 make four); remaining capacity after locks feeds emergency cards and the AI's hiring and releases;
     - tests: both examples, zero legal pairs, the same-alignment fallback, and an affordable hire that restores cover.
  2. **Bell time and feud-producing actions:**
     - `effectiveCard` checks new and continuing substitutes against the original bout's division, including when both originals are out; replacements stay provisional until the bout can go ahead; the effective pair and title eligibility are checked again afterwards;
     - the men's belt can go to the highest eligible undercard bout beneath a women's main event, and with none it stays vacant; a missing champion makes the bout non-title, and an eligible substitute challenger can still compete for it;
     - targeted promos and recovery story angles keep to the rule; ordinary promos and cross-division backstage relationships stay;
     - tests: no spare, two absences, a substitute carried to another night, both vacant-title cases, and an experimental cross-division feud restored from a save.
  3. **The player's paths:**
     - the feud planner, scripted proposals, the matchups table, quick picks, the headliner shortlist, manual locks, delegated fills, swaps and restored edits; a swap can touch two bouts, so both are previewed and validated;
     - excluded opponents explained, and illegal matchups kept out of forecasts at every difficulty;
     - before ordinary play, backlog 34's gendered copy across the Draft, Roster, Free Agents, Potential, Feuds, Cards, the guide and disciplinary controls, results, the paper, calls, memos and the annual review: names or neutral nouns in generic text, one identity-aware helper where pronouns are needed, archived prose kept as published.
- *Cycle 2's exit gates:*
  - **Correctness:** zero illegal proposed, committed or effective bouts, illegal targeted promos, false shortage rejections and ineligible title outcomes. Mixed scripts, substitutions and a completed season round-trip, with legacy parity kept.
  - **Measures:** once the live booker and the AI's roster policy are in, 200 paired seeds × 52 weeks: cash, folds, emergency-card causes and title eligibility, and the Saturday main/semi and blowoff rates. The financial gates stay; D142's 90% headline/semi and 75% blowoff targets are reported as provisional tuning measures, with the number of runs that had enough division depth.
- *Kept from cycle 1:* the cross-runtime fingerprint fixtures (sampling can't rule out values either side of a rounding boundary); the school prospect's distribution for the women's stream, until the legal season is measured; mean card rank as the warm-up's common ranking.

**D143. Build 2's first cycle: a versioned draft and a division that lasts** (the designer, 2026-12-03, after Codex's review of `ed1a09c`, which made D142's step 1 ready to build). Each answer took Codex's recommendation.
- *The six women in the pool:* curated slots with seeded variation. Each pool has a star-tier anchor and regular and prospect choices, with three faces and three heels, on the same tier cuts and charges as everyone. Who fills each slot varies by territory. A random-only draw left 36 of 200 pools without two of each alignment in Codex's control; a fixed cohort would be the same in every territory.
- *New women prospects:* a fixed rhythm, one in week 5 and then one every six weeks (eight in year 1), through ordinary free agency: the school prospect's age and grade models, the allowance's charges, hiring and expiry. Who arrives is derived from the seed, the recipe and the absolute week, so a reload or delegation never rerolls it.
- *Injury cover:* shown and recommended, not enforced. The draft shows the legal pairs by division and what one absence leaves (for example, "10 men and 4 women can form 7 legal pairs. This show uses up to 6. With one woman unavailable, you can still book one women's bout."). Alignment balance is a separate consideration. Any legal roster can start.
- *Codex's cycle 1, in order:*
  1. **A recipe that replays:**
     - a booking division on the persistent character for the new recipe; older records resolve to the men's division without rewriting saved data, and eligibility never reads names;
     - original billed names for the women, reserved against the territory's billed-name history, including archived unsigned prospects' ring names (today's arrival check misses those);
     - recipe v3: on rebuild, `SANDBOX.start` selects the saved recipe before generating the pool; `createDraftWorld` and the draft button keep the actual version, not the latest;
     - v3's canonical fingerprint takes stable IDs, division, billed identities, the starting configuration, and the warm-up and prospect recipe versions, with a defined numeric precision and a fixture pinned across Node and Chromium (Codex saw v2 fingerprints differ between them for one old seed). v1 and v2 hashes stay as recorded.
  2. **The cohort and the default draft:** 22 men and 6 women in the 28. The alignment allocator runs by division. The mixed Booker's picks weigh division, alignment and cost; for example 4 women (1 star, 2 regulars, 1 prospect, $11,000) and 10 men (2 stars, 3 regulars, 5 prospects, $22,500), $33,500 of the $35,000.
  3. **A warm-up for both divisions:** a fixed reference roster of 10 men and 4 women, balanced by alignment within each division and chosen before the player drafts. Legal pairs are ranked by the existing model, opening Star Power uses the common formula, and the warm-up's substitutes are filtered by division in this cycle.
  4. **Replenishment:** the prospect stream above.
- *The mixed setup is gated:* available for development and review in cycle 1, and opened to ordinary play once cycle 2 enforces legal pairings and substitutions.
- *Cycle 1's sign-off:*
  - **Correctness:** zero legacy replay and fingerprint mismatches, zero identity or billed-name collisions, legal warm-up results, deterministic arrivals, and an affordable default in every sampled pool.
  - **Draft harness columns:** tier and alignment by division, viable draft cost, allowance remaining, legal pairs and injury cover, warm-up results, opening Star Power by division, and prospect availability. The legacy economy regression keeps running.
  - **Waiting for cycles 2 and 3:** mixed-season cash, folds, emergency cards, title eligibility, and delegated main-event and blowoff rates. Today's live booker and replacement paths can't establish them yet.

**D142. Build 2's plan, and its three open questions** (the designer, 2026-12-02, after Codex's review of `e2bc0b8`, which turned D141 into a plan of three review cycles). Each answer took Codex's recommendation.
- *The draft steers toward four women:* any legal roster is allowed, but the draft recommends four women and warns below that. It shows how many legal bouts the roster can make, and its injury cover.
- *Replacements:* in the mixed setup, a small deterministic stream of women prospects arrives through ordinary free agency, so the division recovers by normal hiring when undrafted talent leaves or injuries thin it.
- *Targeted promos stay within a division:* a promo can never start a feud that can't be booked. Ordinary promos, and feud promos within a division, are enough to test the loop. Relationships across divisions are kept for other systems.
- *Codex's plan, in order (one review cycle each):*
  1. **A versioned draft and a division that lasts:**
     - an authored booking division on characters, with original billed names, stable IDs and names unique across the territory;
     - try 22 men and six women in today's 28-person pool: four women signable with usable opponents, and a viable men's roster, inside the same $35,000 allowance, with talent at several prices and abilities;
     - `SANDBOX.start` selects the saved generator before it checks the recipe, and the fingerprint adds the division and the recipe's version;
     - the warm-up's reference roster can build legal programs in both divisions before opening Star Power is set; the tier charges stay shared, and what the pool actually costs is checked.
  2. **One pair rule from planning to bell time:**
     - one same-division rule in the owner's picker, the AI's pairing search, running-program selection, the feud planner, scripts, lineup edits, swaps, locked-bout completion, the committed card's validation and nightly substitutions;
     - heat and match quality stay per pair;
     - cards are sized by the legal pairs the roster can form (five men and three women make three bouts; six and two make four), in the draft's warnings, card sizes, the booker's fallback and the AI's hiring and releases;
     - after a substitution, the pair and the belt's eligibility are checked again. A women's main event can share a card with the vacant men's title on an eligible undercard bout; with no eligible bout, the belt stays vacant.
  3. **Mixed bills on the page, and delegation measured:**
     - division shown in the draft, the Roster and Free Agents; legal opponents shown in the builder, and an excluded pairing explained when it's tried;
     - both divisions in one running order, with the same gate, heat, match quality and pay;
     - the booker proposes the strongest eligible programs for each slot.
- *The gates:*
  - **Correctness:** zero illegal proposed, committed or effective bouts, false shortage rejections, or ineligible title outcomes, in fixtures and paired runs. Covers 5+3, 6+2, a legal four-bout fallback, injuries, locked bouts, scripts, delegation and both vacant-title cases.
  - **Replay:** zero mismatches for pinned legacy fixtures. The new draft, an edited card, a substitution and a completed mixed season round-trip. Road to December and the old sandbox recipe keep their results.
  - **Economics:** 200 paired seeds × 52 weeks across draft strategies, holding the Booker's picks gates: at most 2% folds, a median closing cash of at least $100,000, a 10th-percentile low cash of at least $25,000, and a median organization Prestige at least 90% of paired stock. Emergency cards and cancellations are reported by cause.
  - **Delegated visibility (provisional targets):** among runs with at least two available women for at least 40 weeks, 90% book a women's Saturday main or semi and 75% complete a women's blowoff in year 1. Runs that fail the availability condition are counted. A miss is diagnosed as depth, affordability or the AI's ranking before any booking quota is considered.
- *The first playtest asks:* can a player draft a woman to build around, get her into a Saturday main event, and still have a credible next opponent afterward? That's the evidence wanted before a women's championship.

**D141. Build 2's shape: women's singles on mixed bills** (the designer, 2026-12-02, after Codex's review of `d79fb05`, which scoped the smallest build 2). Each decision below took Codex's recommendation.
- *Where they debut:* one sandbox setup. A year from scratch drafts from a versioned pool that includes women: enough across roles, tiers and ability for at least four signable and two alternates, so two can sustain a program and another can step in. Old draft recipes and IDs replay as they were. Road to December is unchanged.
- *Which bouts are legal:* division singles on mixed bills. Women wrestle women and men wrestle men, on the same cards, and a women's bout can be the main event. One pair rule serves the owner's picker, the AI booker, scripts, edits and nightly substitutions. Codex's note stands: substitutions happen after the card is validated, so a replacement must pass the pair rule, and title eligibility is rechecked on the effective pairing.
- *How they draw:* the existing attraction model. The same match quality, heat, pay and draw formulas apply; the program, the slot and the town explain the gate.
- *The women's title:* not in build 2. It arrives once the harness shows the division can sustain repeat defenses. Build 2 keeps the one men's belt (D139), and its vacant belt goes to the highest eligible bout or stays vacant when none is.
- *Build 2's gates:*
  - **Booking:** a women's main event while the vacant men's belt goes to an eligible undercard bout, and a card where it stays vacant;
  - **Thin rosters:** odd and thin rosters, injury replacements and a legal four-bout fallback;
  - **Other paths:** scripted and delegated booking, and deterministic save and replay;
  - **The harness:** the paired draft harness for cash, folds and card shortages, plus whether women get meaningful slots under delegation.

**D140. The week's results screen** (the designer, 2026-12-02). After the loop, the week's results need a screen of their own before the next week's desk, with the results, the newspaper and the rest.
- **When:** after every week the player runs by hand (Run, Delegate and run). Play ahead skips it and keeps its recap table, and any week reopens from the Books.
- **What leads:** the morning paper's front page. The banner is a new champion, else the big show's main event, else who carried the loop. Under it come the week in a paragraph, the title news, each night's main event, and the papers that came in. Below the front page: the money, the office's review, and the night-by-night report.
- **The desk:** the week-review block above the Office shrinks to one line, "Last week: … See the results", so the desk is about this week's decisions.

**D139. The Heavyweight Championship is the men's title** (the designer, 2026-12-02, after Codex's review of the championship on `b917cf3`). Women join the bills in build 2, and a women's headline bout must not inherit the belt by accident. So the belt carries a stable ID (`heavyweight`) and a division (`men`), and one eligibility rule (`titleEligible`) serves the tick's validation, the AI booker and the page's Title tick. Characters carry no gender until build 2, so today everyone is eligible; build 2 adds the check in that one place. A women's title comes once that division can sustain repeat defenses (D138). Storage keeps one belt (`Promotion.title`), as Codex advised: bookings and events name it by ID now, and `titles[]` waits until a second belt is playable.

**D138. The next three builds: a local championship, women wrestlers, a manager** (the designer, 2026-12-02, after Codex's playthrough-and-roadmap review of `da332cd`). Codex played the sandbox to year 2's first big show, plus a Hard run to week 12. It found no P1 bugs, and recommended one focused expansion: a consequence that survives the blowoff.
- *Build 1 (the next review cycle), in this order:*
  1. **Codex's playthrough fixes:**
     - an unavailable wrestler is explained at the Office and Cards as soon as it's known, not as a card omission;
     - one broken commitment shows as one warning;
     - star ratings are labelled where they switch measure;
     - the review's date stays in view until Continue;
     - the refusal recap says both outcomes;
     - Play ahead stops for the December budget.
  2. **A local championship:**
     - **Crowning:** the title starts vacant, and the first champion is crowned in one match at a big show; the player picks the two challengers and books the winner.
     - **Changing hands:** only on a decisive win (a clean or dirty fall). A DQ, a no contest or a cancelled show leaves it with the champion. A champion who leaves vacates it.
     - **History:** a stable title, its holder, its prestige (scaled by title-match quality, design §14) and a dated lineage, carried across years.
     - **Draw:** no extra drawing power for the belt until paired seeds have measured occupancy, Star Power concentration, refusal rates and tentpole quality (the elite 5★ tentpole rate is 19.4%, against a target of 10–25%).
     - **Parity:** existing runs without a title stay byte for byte as they were.
  3. **D137's potential grade and progress rating.**
- *Build 2: women wrestlers as a singles division on mixed bills.* They use the same match, draw, heat and finish models, and a woman can headline. A women's title comes once the division can sustain repeat defenses.
- *Build 3: one on-air manager,* a mouthpiece for one client, who uses the promo slot.
- *After those:* tag teams (a true 2v2 needs sides, legal participants and team outcomes) and one outside booking offer (a visiting date through an existing office contact). Deferred: full alliances, rival promotions, recursive affiliations, belts as objects, weight classes, broad staff customization and a tournament builder.
- *D136 stands:* testers are asked what they want to do next before any explicit ambitions are offered.

**D137. Potential: a headline grade and a progress rating** (the designer, 2026-12-02). To be built after Codex's playthrough-and-roadmap reply, in the first milestone that follows. Every wrestler shows two estimates, never the hidden truth:
- *Potential:* a letter grade for how good he can become. It's his estimated peak on the draft's card-rank scale (Ring, Talk, Look and his better side), the same scale as the grade beside it.
- *Progress:* 0–100, how close he is to that potential. It's his current headline score as a share of his estimated peak; 100 means at his peak. The two read as a pair:
  - high potential, far from it: a project worth investing in;
  - high potential, nearly there: a star now;
  - low potential, nearly there: a finished journeyman;
  - low potential, far from it: filler.
- *By difficulty:*
  - **Easy:** the likeliest value (Potential B, Progress 72).
  - **Normal:** a range that narrows as the booker watches him work (B− to A−, 60–80).
  - **Hard:** the potential's letter and progress in words: raw, developing, nearly there, at his peak.
- *Decline:* from 32 a wrestler's ring ceiling falls (spec §2), so a veteran can end up above his shrinking peak. Progress caps at 100 and he is labelled "past his peak", never over 100.
- *Pace:* not in the number. His file adds a word on how fast he develops ("develops quickly", "slow learner"), from Work Ethic, age and career matches (spec §6.1).
- *How it moves:* only when the read sharpens (more of his work seen) or the truth changes (age). Never because a prediction proved right (backlog 4: checking a scout against hidden ceilings would leak them).
- *The engine:* hidden ceilings already exist on every grade (spec §1.4). Estimating them is new, the "ceiling inference" the spec left for M1b. It reuses the grade estimates' error model (spec §1.6): a persistent error per observer, shrinking with matches seen. The booker's Talent Evaluation drives it for now; scouting staff can sharpen it later.
- *Where it shows:* the draft table, free agents, the Roster tab (sortable columns), the wrestler's file, and the year review ("biggest climber"). It's what a goal such as "build a successor to your top draw" would measure.

**D136. Testers before ambitions** (the designer, 2026-12-01, after Codex's review of the built sandbox). Codex suggested optional ambitions: one for the next quarter, offered at a big show, and one for the next year, chosen at the review, with progress shown at each big show. The designer chose to put the current draft and the first eight weeks in front of testers first. The playtest's question, as Codex framed it: do testers set themselves a new goal after their first payoff, and does it make them want to continue into year 2? Ambitions get designed from what they do.

**D135. A sandbox year from scratch** (the designer, 2026-12-01, revised after Codex's plan review of `3b3a999`). The plan is in `docs/SANDBOX-PLAN.md`.
- *The mode:* a second scenario, an open-world year. A January draft for a fresh territory (fresh talent and staff; the towns and profile as generated), 52 playable weeks, a year-end review, then continue. There is no win or loss; folding ends the run.
- *The budget:* an **opening allowance**, charged per pick by tier (star, regular, prospect). It also covers signings in the first 8 weeks, so drafting cheap and then signing a star doesn't get round it. Estimated running costs are shown apart, and the charges show on every level. The engine has no salaries (pay is a retainer plus a share of the gate), so the allowance is a game rule, not the economy.
- *The roster:* 14 recommended, 12 lean, 10 a deliberate risk (no bench), 18 the most. The draft warns about thin cover and a one-sided roster.
- *Feuds:* the year starts with none. They start as the engine starts them, and the planner can author any of them; a script isn't required.
- *The year end:* a saved checkpoint (`review`, `lastReviewedYear`), with annual facts recorded as they happen and replay crossing year ends. Event dates come from the calendar, not from the scenario's end week.
- *The scorecard:* compares the year with the promotion's previous year. Personal bests across saves come later.
- *Deferred:* rival promotions, staff changes and naming the promotion.
- *Order:* first a fix for script slips (a live D134 bug); then the scenario registry, save identity and checkpoint; then the engine draft and its balance harness (provisional gates: at most 2% folds, median closing cash at least $100,000, 10th-percentile lowest cash at least $25,000, median Prestige at least 90% of stock); then a thin slice from week 1 to week 53 on a fixed draft, with compact reports; then the draft screen and phone layouts.

**D98. The tentpole event budget** (A1–A6a; designs D97).
- *When:* the owner sets one December budget each autumn (A1, rec.).
- *What it buys:* the owner splits it between **production** (match quality on the night) and **promotion** (crowd and gate) (A2).
- *Returns:* production has diminishing returns, approaching the current ×1.3 at a big spend (A3, rec.). Note: since engine 0.9.0 a flat ×1.3 overshoots the targets (I106), so the curve will be retuned to the targets.
- *Scale:* a share of the promotion's trailing gate, so small promotions can't afford big nights (A4, rec.).
- *AI owners:* spend by archetype (A5, rec.).
- *Downside:* a lavish spend on a disappointing show costs money *and* local goodwill (A6). The goodwill is a new **promotion reputation**: a letter grade per town for how far local fans trust the promotion to deliver what it promises, separate from popularity (A6a). An overhyped bad show lowers it.
- *Still to specify:* the promotion share's effect, the trailing-gate window, and what triggers the reputation loss.

**D99. Tentpole, stars and the peak** (B1–B4).
- *Dream matches:* test letting the booker build the tentpole around his two strongest pairings from the whole roster (B1, rec.).
- *Perfect cards:* the path is talent. Plan a later pass on development and ceilings (B2, rec.).
- *Crowd fatigue:* repeated matchups lose their edge, with the strength **set by era**: early crowds tolerate repeats, later ones tire faster (B3, the designer's variant).
- *The player sees stars as a fallible critic's estimate* (B4, option 2), not the true rating. The designer asked whether "five-star match" is a trademark. Answer given: star ratings are generic, but avoid naming or imitating a real critic or publication (the critic is fictional), and check with an IP lawyer before commercial release.

**D100. Information and fog of war** (C1–C6a).
- *Dated examples:* build them next in the information work (C1, rec.).
- *Outside offices:* each has its own history with the wrestler and reports from it (C2, rec.).
- *The dressing-room memo's accuracy* depends on the booker's Locker Room Management (C3).
- *Waiting to verify:* the owner can keep the wrestler off important finishes during the check, at a booking cost (C4, rec.).
- *Display rule (C5, rec. with the designer's rule):* era-agnostic traits (athleticism, the grades) as **letter grades**; measures that must scale through time (money, organization value) as **numbers**; matches as **stars in half- or quarter-star steps** (step to choose).
- *Media are the player's primary window on the world* (C6). Across channels, cover **every match result and describe whole shows**: promos, angles, the night. Backstage matters still reach only those who could know (C6a, rec.).

**D101. The calibration misses** (D1–D6).
- *Careers:* lengthen the top end modestly toward the 25-year p90 (D1, rec.).
- *"Other" recruits:* tone down their booms toward about 15% top-quartile (D2, rec.).
- *Owners:* owner skill must matter more to the books, so weak owners can fold (D3, rec.).
- *Roster floor:* AI owners keep a minimum roster (D4, rec.).
- *Occupancy:* judge it against owner-priced runs; the fixed-price test is reported, not targeted (D5, rec.).
- *Talent recognition:* build it with the playable owner for the first beta (D6, rec.).

**D102. The owner prototype and core gameplay** (E1–E7).
- *The first slice's decisions:* edit cards; accept, tweak or reject the booker's proposals; sign or pass on prospects; handle refusals and broken finishes (E1, rec.).
- *The first playtest:* a guided 8–12-week feud scenario (E2, rec.).
- *Turns:* one week per turn, with skip-ahead (E3, rec.).
- *Delegation:* the AI booker proposes every card and the owner approves or edits (E4, rec.).
- *Goals:* both open careers (scores, records, milestones; folding is a loss) and scenarios with win conditions (E5).
- *Difficulty:* affects resources only, with separate leaderboards (E6, rec.).
- *Milestones:* keep small, non-compounding boosts. The designer likes early standout matches giving a push, and flat debuts leaving momentum to build (E7, rec.).

**D103. Towns, venues and statistics** (F1–F5).
- *When:* town and venue grades come in the first beta (F1, rec.).
- *Discovery:* they are revealed through play: "part of the game is understanding your territory" (F2, rec.).
- *Venue edge:* noticeable but never decisive, about +10–15% to quality or draw (F3, rec.; which of the two is open).
- *First statistics:* cards by average match stars, and wrestlers by the average stars of their matches (F4, rec.), first as a CLI report now (F5, rec.).

**D104. Territory-era fidelity** (G1–G8), all in the first beta unless noted.
- *Booking offices* as relationships (G1).
- *The visiting champion*, after a local title exists (G2).
- *Match variety:* best-of-three falls and time-limit draws first, as simple multipliers that also absorb card time; tag teams later (G3, option 2).
- *Managers* (G4).
- *Social history:* barriers on institutions, venues and routes, never on characters' abilities (G5).
- *Women wrestlers* (G6).
- *Kayfabe exposure:* hurts trust in the promoter more than interest in the show (G7).
- *The early TV footprint* (G8).

**D105. Structure and platform** (H2–H6).
- *Later eras:* plan the data model for them now (H2). Era-specific crowd fatigue and cross-era numbers are the first concrete requirements.
- *The first web screen:* an era-styled desk: the paper, memos, phone slips, the week's cards (H3, rec.).
- *Seeds:* players can share seeds and compare (H4, rec.).
- *The name generator:* review the branch soon and wire it in (H5, rec.).
- *Next playable seat:* the booker (H6, rec.).
- *Skipped:* H1 (the year-1 peak). The earlier ruling stands: fix the starting world.

**D106. Process and goals** (I1–I3).
- *Reviews:* Codex reviews more often than once per milestone (I1).
- *Order of work:* the remaining calibration misses, then the event budget, then the playable owner prototype (I2: "2, then 1").
- *Design goals (I3):* survey other organizational sims for features they share; lots of accomplishments; hyper-realism; events with real consequences. The reference for depth is GTA6.

### Decided by the designer: the 5★ ceiling (2026-11-28)

**D95. The tentpole peak** — spec §11.2 (perfect card), O61, O63; T6. Two 5★ matches on one card need two pairs of truly elite workers, which simulated rosters don't hold, so the perfect card reads about 0% in every variant tested. A 5★ match at an elite tentpole is reachable.
- *Options:*
  - (a) the booker builds to December and splits the tentpole 50/50, the night lifts its matches ×1.3, and the peak target becomes a 5★ match at 20–35% of elite tentpoles (recommended);
  - (b) the same with ×1.4 (about 33%, but ordinary tentpoles at 10%);
  - (c) the December build only, and raise talent in a later round;
  - (d) keep the spec targets as an open miss.
- **Decision: (a).** → override O98.

**D96. Scale the occasion lift with Prestige** (2026-11-28) — tried in T7, *superseded by D97 before adoption*.

**D97. The occasion lift comes from an event budget** — O98; T7; Codex's 0.7.0 review. Codex's review called Prestige self-feeding and asked for the December booking to be fixed before the lift is retuned.
- *Options:* (a) keep the Prestige ramp and retune it after the booking fixes (recommended); (b) a flat ×1.3 during the fixes, then decide the driver; (c) tie the lift to a separately funded tentpole budget the owner chooses to spend, so the lift is earned and accounted for.
- **Decision: (c)**, designed after the booking fixes. Until then `main` keeps O98's flat ×1.3. The event budget needs its own design: how much the owner may spend, what it buys, and how its benefit relates to the production share already in BUILD (Codex). → designer items to come.

### Decided by the designer: the owner-prototype review (2026-11-28)

**D93. What a wrestler's reliability really is** — O92, O94. Codex showed that the owner's band settled the question outside the middle: "reliable" and "trouble" were cut from the same number that defined the truth, so calls and findings only mattered for Do Business 40–60. Worse, letting the finding override the record made the Old-Schooler fire a truly reliable man 25% of the time after a hostile call.
- *Options:* (a) a hidden disposition: the record's band is strong evidence, never proof, and the owner weighs each source by what he knows of it (recommended); (b) keep the truth, allow checks only for doubtful records, and weigh the finding with the call; (c) build O89's dated examples first.
- **Decision: (a).** → override O95.

**D94. How the dressing room responds to a firing** — O93. The reaction appeared exactly when the fired man was truly reliable, so it told the player the hidden verdict.
- *Options:* (a) what the boys believe: each man's noisy read, swayed by his Affinity with the fired man, while the loyalty cost still follows the truth (recommended); (b) keep it exact; (c) remove the memo and keep the cost silent.
- **Decision: (a).** → override O96.

### Decided by the designer: the owner prototype's three-channel incident (2026-11-28)

Backlog item 7's first build: one broken finish reaches the owner through three channels, and what he believes changes a decision that matters.

**D89. How to build it.**
- *Options:* (a) engine channels plus a CLI slice: channels as data in the engine, inbox items in world state so the AI decides from the same inbox the player would, prose in a separate package, a `sim incident` command (recommended); (b) presentation only, rendered from facts with no effect on decisions; (c) a scripted scenario.
- **Decision: (a).** → override O91.

**D90. Who phones, and where his account comes from.**
- *Options:* (a) generated outside contacts: each wrestler with a past elsewhere is tied to a fictional neighbouring office with an honesty and a stake in him; its account is his true record bent by the stake and blurred by honesty (recommended); (b) one regional office for everyone; (c) a scripted caller.
- **Decision: (a)**, the seed of the first beta's booking offices. → overrides O91, O92.

**D91. The choice the information feeds.**
- *Options:* (a) the recovery, with an option to have the booker look into the call first; the finding comes a week later with accuracy from his Locker Room Management, and consequences follow the truth (recommended); (b) only "act, verify or ignore"; (c) what the promoter tells the paper.
- **Decision: (a).** → overrides O92, O93.

**D92. When the owner decides.** For the call (and the finding) to inform the choice, the decision can't stay on the night of the incident.
- *Options:* (a) the start of the next week, with the memo that night, the paper the next morning and the call during the week; the offender works on meanwhile (recommended); (b) the same night, with the call assumed to come in first; (c) the end of the same week.
- **Decision: (a).** Amends brief §3a and O70. → override O94.

### Decided by the designer: the Codex design audit (2026-11-28)

Codex audited the design and M1a against the territory era and against how information reaches people. Its report is summarized in `docs/BACKLOG.md` items 6–7; these are the rulings it called for now.

**D85. Who may know what happened** — design doc §23, brief §3.5. Every interface read one omniscient event log: `match_result` carries the booked finish, the actual result, each wrestler's choices and the offenders, with no record of who may know which part. Once the inbox and the paper are built on that, adding secrecy, reputation and regional media means changing how every system presents its results.
- *Options:* (a) add a minimal provenance layer to the engine now, while the log is small (recommended); (b) make it a binding design rule now and build it at the owner prototype; (c) defer.
- **Decision: (a).** Events record their town and show occurrence; each event type discloses typed facts with an audience, witnesses, source, framing and filtered content. Gameplay doesn't change; the engine goes to 0.4.0. → override O88; implementation I97.

**D86. Do Business for the player** — O68. O68 makes Do Business an exact public 0–100 record. A 1950s owner would know reliability from references and dated examples, not a number.
- *Options:* (a) a reliability band plus a dated record for the player and AI owners, with the number kept internal (recommended); (b) keep the exact number; (c) make it a hidden attribute estimated like a grade.
- **Decision: (a)**, from the owner prototype on; the M1a AI keeps using the number. → override O89.

**D87. Two backlog items reframed** — `docs/BACKLOG.md` items 3 and 4.
- *Names:* the rule "never 'Jose Wong'" rejected real mixed-heritage names. **Decision:** a name must fit the character's own biography and ring name; mixed-heritage names are allowed when the biography supports them.
- *Talent recognition:* growing the skill when a scout's push "proves right" against the hidden ceiling would make progression an oracle. **Decision:** it becomes skill at judging evidence and grows with exposure and experience, never by checking against hidden truth.

**D88. Television in the 1950s** — design doc §23. §23 left TV for later eras; Codex cites archives of early-1950s wrestling broadcasts, syndicated films and station contracts.
- *Options:* (a) TV exists as a footprint: a nearby station or syndicated show makes outside wrestlers known, with no TV business system (recommended); (b) keep §23 as written; (c) a full local TV slot as a business system in the first beta.
- **Decision: (a).** Insider newsletters stay a later-era channel. → override O90.

**T6. The 5★ ceiling** (Codex review of M1a's tuning note; 2026-11-28).
- *The question:* T3's curve puts 5★ (displayed, raw ≥ 4.875) at M_out ≥ 0.68 + 0.4 × 2.44 = 1.656. Perfect cards (two 5★ at an elite tentpole) read 0%.
- *The spec's own fixture passes:* the "perfectly prepared tentpole" (§11) is elite workers, six-week strong feuds, full cooperation, concentrated allocation and a strong booth. Worked through the engine's multipliers, with two programs splitting the card 50/50:

  | Both workers' grades | Main event M | Stars |
  |---|---|---|
  | 80 | ≈ 2.33 | 5★ almost always |
  | 70 | ≈ 1.93 | 5★ usually |
  | 60 | ≈ 1.57 | 5★ only with good luck |

- *Rosters aren't the limit:* at year-ends 5–30 the best worker averages 65 across Physicality, Storytelling and Persona (p90 72), the second 60, against ceilings of 80. Halving or quartering `DEPART_BASE` barely moves this.
- *The tentpole doesn't use them* (20 seeds, years 5–30):
  - The best match's base quality at elite tentpoles is about 0.54. Its multipliers come to ×1.74 at the median, against about ×3 needed.
  - It is the main event at only 33% of elite tentpoles, and 19% of the time a match that got no focus.
  - O63 concentrates on programs with estimated Heat ≥ 1.3 (60/40) and gives every other match nothing.
  - The second-best tentpole match never passed M 1.29 (p90 0.92).
- *Experiments* (20 seeds × 30 years):

  | Variant | Ordinary median | Ordinary ≥ 4★ | 5★ (all) | Elite perfect | Elite 2nd-best M (p50 / p90) |
  |---|---|---|---|---|---|
  | Baseline (0.68, 0.40), O63 | 2.00★ | 3.56% | 0.009% | 0 / 52 | 0.70 / 0.92 |
  | Concentrate 50/50 on the main and semi | 2.00★ | 3.36% | 0.000% | 0 / 52 | 0.70 / 0.97 |
  | Everything on the main | 2.00★ | 3.41% | 0.006% | 0 / 52 | 0.63 / 0.75 |
  | Curve (0.60, 0.35) | 2.00★ | 5.99% | 0.066% | 0 / 52 | 0.70 / 1.06 |
  | Curve (0.55, 0.40) | 2.50★ | 7.70% | 0.044% | 0 / 52 | 0.72 / 0.90 |
  | 50/50 + (0.60, 0.35) | 2.00★ | 6.15% | 0.052% | 0 / 52 | 0.71 / 0.94 |
  | 50/50 + (0.64, 0.35) | 2.00★ | 5.70% | 0.139% | 0 / 52 | 0.75 / 1.12 |
  | 50/50 + (0.55, 0.40) | 2.25★ | 6.03% | 0.036% | 0 / 52 | 0.71 / 0.91 |

- *Reading:* no variant produces a perfect card. Every looser curve breaks the ordinary ≥ 4★ ceiling (5%). The second tentpole match stays near M 0.7 whatever the curve or allocation, so the gap is in what reaches the tentpole's second match (its pair, its heat, its build), not in the curve.
- *Status:* parked at Codex's advice until the paired 0.4.0 vs 0.5.0 comparison explained the 0.5.0 star shift (done: I102), then resumed.
- *The second match, decomposed* (elite tentpoles, medians): best match M 0.87 (base quality 0.53, heat ×1.28, align 1.02, focus 0.40); second match M 0.69 (base 0.55, heat ×1.28, align 1.05, focus 0.40). The best two disjoint pairs the roster could offer had base quality 0.64 and 0.58. Even a perfectly prepared second match comes to about 0.58 × 1.41 × 1.1 × 1.13 × 1.5 ≈ 1.52 < 1.656. Today's rosters can't produce a perfect card at the spec's rate, whatever the curve.
- *Round 2* (20 seeds × 30 years). "Preparation" means no blowoffs at the October–November big shows plus a 50/50 tentpole split between the main and the semi. "Occasion" means the tentpole's matches × a factor.

  | Variant | Ordinary ≥ 4★ | Elite perfect | Elite ≥ one 5★ | Ordinary ≥ one 5★ |
  |---|---|---|---|---|
  | Baseline | 3.18% | 0% | 0% | 0% |
  | Preparation | 3.93% | 0% | 6% | 0% |
  | Occasion ×1.2 | 3.72% | 0% | 4% | 4% |
  | Occasion ×1.3 | 3.60% | 0% | 8% | 6% |
  | Preparation + ×1.2 | 3.23% | 0% | 15% | 1% |
  | Preparation + ×1.3 | 3.27% | 0% | 21% | 4% |
  | Preparation + ×1.4 | 3.16% | 0% | 33% | 10% |
  | Occasion ×1.5 | 4.47% | 6% | 27% | 16% |

  (52 elite tentpoles per variant: about ±6 points.)
- *Decision (D95):* preparation plus a ×1.3 occasion, with the peak target retargeted to a 5★ match at 20–35% of elite tentpoles (under 5% for ordinary ones). The perfect card becomes a rare legend, reported, not targeted. → override O98.
- *The path to perfect cards* is talent: elite workers at the 75–80 the spec's fixture assumed. That is a development and ceilings question for a later round.

**T7. Scaling the occasion lift with Prestige** (I104's open item; 2026-11-28; *not adopted*: superseded by D97).
- *Problem:* with a flat ×1.3, ordinary tentpoles had a 5★ match 6.0% of the time (target under 5%).
- *Tried (D96):* a ramp, lift = 1 + 0.3 × clamp((Prestige − 2,500)/1,800, 0, 1). Prestige at tentpoles (20 seeds, years 5–30): p10 2,388, median 3,306, p90 4,136; it grows through a run.
- *Experiments* (40 seeds × 30 years, 104 elite tentpoles each, about ±4 points):

  | Ramp and maximum lift | Elite ≥ one 5★ | Ordinary ≥ one 5★ | Elite perfect | Ordinary ≥ 4★ |
  |---|---|---|---|---|
  | Flat ×1.3 (0.7.0) | 23.1% | 6.2% | 0.0% | 3.77% |
  | 2,500 → 4,300, ×1.3 | 24.0% | 4.2% | 3.8% | 4.01% |
  | 2,000 → 4,300, ×1.3 | 23.1% | 4.2% | 4.8% | 3.82% |
  | 3,000 → 4,500, ×1.4 | 33.7% | 4.4% | 4.8% | 3.98% |
  | 2,500 → 4,300, ×1.4 | 32.7% | 5.8% | 7.7% | 3.77% |
  | 2,000 → 4,000, ×1.35 | 35.6% | 5.9% | 4.8% | 3.86% |
  | 2,500 → 4,300, ×1.5 | 34.6% | 9.7% | 6.7% | 3.73% |
  | 3,000 → 4,500, ×1.5 | 39.4% | 7.8% | 4.8% | 3.82% |

- *Confirmation* of 2,500 → 4,300 at ×1.3 (100 seeds, engine 0.8.0 on branch `occasion-prestige`): elite 24.2% (63 of 260), ordinary 3.1% (72 of 2,340), elite perfect cards 3.1%. Both targets met.
- *Not adopted:* Codex's 0.7.0 review warned that Prestige is a self-feeding driver (5★ matches already raise Prestige) and that the December booking itself needs fixing first. The designer chose to tie the lift to an event budget instead (D97). The ramp stays on its branch as a record; `main` keeps O98's flat ×1.3 during the booking fixes.

**T8. The calibration misses** (D101, D107; 2026-11-29).
- *Done without tuning:*
  - **D5:** fixed-price occupancy is reported, not targeted; owner-priced occupancy meets.
  - **D4:** AI owners keep `ROSTER_FLOOR` (10) active wrestlers. They hire below it whatever their cash and never release down to it (O101).
- *What the experiments found:*
  - **Booms (D2).** Booms supply the best workers. Every setting that brought "other" recruits to about 15% top-quartile pushed ordinary ≥ 4★ below its 2% floor (boom mean 65–72: 1.1–1.7%).
  - **The career tail (D1).** The p90 was capped near 23 years by the spec's age acceleration, 0.0015 × (age − 30)^1.5 a week. A recruit who starts around 21 retires around 44, whatever the wear: AGE_BASE 0.006–0.007 left the p90 at 22.2. Both values became constants (O101).
  - **Folds (D3).** Every lean economy folded promotions *in year 1*, competent and weak alike, because a promotion started with only $10,000. With $100,000 of capital, the long-run margins decide.
- *Experiments* (30–40 seeds × 30 years each). Round 1 changed booms and aging separately; round 2 the money. Round 3 (40 seeds):

  | Variant | Career median/p90 | "Other" top-quartile | Ordinary ≥ 4★ | Competent survive | Weak folds |
  |---|---|---|---|---|---|
  | Boom 8%, wear 0.0008, age accel 0.0012 | 18.7/26.1 | 17.5% | 2.09% | 100% | none |
  | …, age accel 0.0010 from 32 | 18.4/25.1 | 19.5% | 2.58% | 100% | none |
  | Pay +16 pts, skill k 1.5 (pivot 60), $50k | 16.5/23.0 | 23.0% | 3.19% | 82% | many, years 1–10 |
  | Pay +16 pts, skill k 1.5, $100k | 17.3/n.r. | 29.8% | 3.22% | 89% | years 2–16 |
  | Pay +14 pts, skill k 1.5, $50k | 16.4/22.0 | 27.4% | 3.33% | 93% | years 1–25 |

  Joint round (40 seeds):

  | Combination | Career median/p90 | "Other" | Ordinary ≥ 4★ | Profit: competent / weak | Competent survive | Folds |
  |---|---|---|---|---|---|---|
  | **J1:** age accel 0.0012 + pay +16, $100k | **17.6/26.1** | **17.5%** | **2.51%** | **$74k / −$9k** | **89%** | W11 W8 C4 C30 W8 W2 W4 W16 W7 W4 C2 |
  | J2: 0.0010/32 + pay +16, $100k | 18.2/25.9 | 21.8% | 2.87% | $76k / −$4k | 89% | 10 |
  | J3: 0.0012 + pay +15, $100k | 17.6/25.1 | 16.4% | 2.27% | $83k / −$6k | 89% | 10 |
  | J4: 0.0010/32 + pay +15, $75k | 18.2/26.4 | 20.6% | 2.52% | $79k / −$1k | 89% | 9 |

- *Chosen: J1*, the only combination meeting every target with room:
  - `OTHER_BOOM_P` 0.08 (from 0.15);
  - `WEAR_PER_NIGHT` 0.0008 (0.0015);
  - `AGE_ACCEL` 0.0012 (0.0015);
  - `PAYOFF_PCT` 0.46/0.51/0.56 (0.30/0.35/0.40);
  - `NEGOTIATION_PAYOFF_K`, `NEGOTIATION_COST_K` and `FINANCE_COST_K` 1.5 around `OWNER_SKILL_PIVOT` 60;
  - `STARTING_CASH` $100,000 ($10,000). Normal difficulty; harder difficulties can start leaner (D102, resources-only).
- *Note:* competent owners' median profit is about $74k a year, above the "$20–40k" sketched in D107's question. Weak owners average a loss. The overall typical promotion sits between the two.
- *100-seed check of J1, and the softening (D108).* J1 folded 28 of 39 weak owners at 100 seeds (12 in years 1–2) and left the career p90 at 24.0. Round 5 (40 seeds) softened the talent's-share effect alone; the career p90 at 40 seeds swung 22–26 years with no trend, so round 6 ran on 100 seeds:

  | Variant (100 seeds) | Career median/p90 | "Other" | Ordinary ≥ 4★ | Profit: competent / weak | Competent folds | Weak folds (years 1–2 · 3–4 · 5–15 · 16+) |
  |---|---|---|---|---|---|---|
  | J1 (k 1.5, age accel 0.0012 from 30) | 17.6/24.0 | 17.0% | 2.14% | — | 4/61 | 28/39 (12 · 6 · 8 · 2) |
  | k 1.0, accel 0.0010 | 17.5/23.8 | 17.8% | 2.22% | $72k / −$7k | 3/61 | 24/39 (4 · 5 · 12 · 3) |
  | k 1.0, accel 0.0010 from 31 | 17.9/25.0 | 19.4% | 2.25% | $73k / −$3k | 3/61 | 20/39 (4 · 5 · 8 · 3) |
  | k 1.0, accel 0.0009 from 31 | 18.3/25.7 | 18.8% | 2.10% | $72k / −$7k | 3/61 | 22/39 (4 · 5 · 11 · 2) |
  | k 0.8, accel 0.0010 from 31 | 18.1/24.8 | 19.4% | 2.32% | $74k / +$4k | 4/61 | 16/39 (0 · 7 · 7 · 2) |

  (k is `NEGOTIATION_PAYOFF_K`; the cost factors stay at 1.5.) Aging sets the career tail and the money sets the folds, nearly independently.
- *First choice:* `NEGOTIATION_PAYOFF_K` 0.8 with `AGE_ACCEL` 0.0009 from age 31. The 100-seed calibration report put its career p90 at 24.4 years (a miss): the softer economy keeps more promotions alive and changes which careers are censored. Round 7 (k 0.8, 100 seeds):

  | Aging | Career median/p90 | "Other" | Ordinary ≥ 4★ | Weak folds (years 1–2 · 3–4 · 5–15 · 16+) |
  |---|---|---|---|---|
  | 0.0008 from 31 | 16.7/25.3 | 17.9% | 2.12% | 18/39 (0 · 7 · 7 · 4) |
  | **0.0009 from 32** | **17.4/25.8** | **16.3%** | **2.24%** | **17/39 (0 · 7 · 7 · 3)** |
  | 0.0007 from 31 | 17.5/not reached | 17.7% | 2.09% | 16/39 (0 · 7 · 7 · 2) |
  | 0.0008 from 32 | 18.3/26.8 | 17.1% | 1.96% (miss) | 17/39 (0 · 7 · 7 · 3) |

- *Chosen:* `NEGOTIATION_PAYOFF_K` 0.8 with `AGE_ACCEL` 0.0009 from `AGE_ACCEL_FROM` 32: the most room on the career tail without costing ≥ 4★. Confirmed by the 100-seed calibration report (I107).
- *Tests:* the hand-built fixture territory keeps the brief's worked-example economy (its tests check rules, not tuned levels). Registry boundary cases document the shipped values.

### Decided by the designer: step 13 items (2026-11-28)

All four confirmed the provisional definitions as built.


**T9. The event budget** (D98, D109, D111; 2026-11-29). Experiments on 40 seeds (rounds 1–4), then 100 (rounds 5–6), × 30 years. Targets: elite tentpole 5★ 20–35% (before D111), ordinary under 5%.
- *Round 1 (AI spends a share of gate):* defaults (1% of gate for an Old-Schooler, ceiling ×1.3, scale $5k) gave elite 10.2% / ordinary 4.7%; ceiling ×1.2 2.2/1.3; scale $15k 5.8/1.0; no AI spend 4.7/0.1. Budgets scale with gate, and every promotion plays the same towns, so elite and ordinary spend alike.
- *Round 2:* gate shares ×3 34.5/7.4 (competent profit $40k); adding 2% of spare cash 29.8/7.0; 5% of spare cash 31.8/10.9.
- *Rounds 3–4 (spare cash only):* 3% 30.5/7.6; 1.5% 28.8/5.2; 1.0% 21.2/7.1; 1.25% 21.2/6.9; 1.5% with scale $6.5k 24.8/6.3. The ordinary peak sat near 6–7% at 40 seeds whatever the setting.
- *Round 5 (100 seeds; archetype shares of spare cash, promise base 1.6):*

  | Variant | Elite | Ordinary | Competent profit | Median budget | Reputation median (p10–p90) |
  |---|---|---|---|---|---|
  | **Shares 1.6/0.65/2.4/1.3%, scale $6.5k, ×1.3** | **15.3%** | **4.7%** | **$62k** | **$9.2k** | **50 (44–54)** |
  | Same, ceiling ×1.25 | 12.1% | 4.2% | $65k | $9.3k | 50 (44–54) |
  | Half shares, ×1.35 | 10.3% | 4.7% | $75k | $4.8k | 51 (44–54) |
  | Half shares, ×1.3 | 9.4% | 3.0% | $75k | $4.8k | 51 (44–54) |

- *Round 6 (B1, dream matches at the tentpole):* 15.3/4.6 with the chosen budget, 14.4/3.9 at ×1.25, 9.4/2.9 at half shares; with no AI budget 0.9/0.2. *Not adopted:* no effect, and removed.
- *Chosen:* the round-5 defaults: `EVENT_SPEND_SHARE` 1.6% (Old-Schooler), 0.65% (Money Man), 2.4% (Showman), 1.3% (Expansionist) of spare cash; `EVENT_PROD_SHARE` 75/50/40/50%; `EVENT_PROD_SCALE` $6,500; `TENTPOLE_OCCASION_MULT` 1.3 as the ceiling; `EVENT_PROMO_NIGHT_SHARE` 0.5; `EVENT_BUZZ_K` 0.02; `REP_PROMISE_BASE` 1.6★ (2.0 left reputation sagging to a median of 41), `REP_PROMISE_PER_LOG` 0.3, `REP_PROMISE_CARD` 0.5, `REP_K` 1, `REP_GAIN_SHARE` 0.3, `REP_REVERSION` 0.03, `REP_CROWD` 0.05. The elite target became 10–25% (D111).

**T10. The production scale after the sellout rule** (D112; 2026-11-29). 100 seeds × 30 years. The sellout rule (O104) moves ad money to production, which lifted the ordinary peak to 7.0%. Variants: ceiling ×1.25 left ordinary at 5.2% (a miss); `EVENT_PROD_SCALE` $10,000 met every target; $14,000 dropped elite to 7.4%; `EVENT_SELLOUT_PROMO_KEEP` 1 (no move) also met every target. *Chosen:* $10,000 (from $6,500), which keeps the designer's sellout rule. Confirmed on seeds 1–100 (elite 18.1%, ordinary 4.8%) and fresh seeds 101–200 (17.8%, 4.1%), I109.

**D81. Pass bands for qualitative targets** — §11.2 states several targets in words. **Decision:** as built.
- "a few refusals per year per territory" = 1–6 a year;
- "≈ 15%" of signed "other" recruits = 10–20%;
- "≈ +25% quality / +45% draw" = within ±10 / ±15 points;
- "town popularity stays within 35–75" = at least 80% of town-years;
- "most competent owners survive 30 years" = more than half;
- "weak owners can fold in 5–15 years" = at least one weak owner folds in years 5–15;
- "E drops ≥ 50% after a blowoff" = at least 95% of blowoffs (see D83).

*Alternative:* tighter or looser bands, set by the designer per target. → override O79.

**D82. Career cohorts** — §11.2, brief §7a. **Decision:** as built.
- A career starts when the owner signs him. The starting veterans' careers are excluded from career length, since they began before the run.
- Career length to retirement uses Kaplan–Meier with retirement as the event; departures, releases, folds and careers still active at the horizon are censored. Career length to any exit is reported alongside, and the exits are counted by kind.
- An "other" recruit "reaches top-quartile Star Power" if at any week's end he is in the top quarter of the active roster by Star Power (and above 0). → override O80.

**D83. Reading the heat targets** — §11.2 "pre-blowoff lift ≈ +25% quality / +45% draw at B ≈ 1.10; post-blowoff E drops ≥ 50%". **Decision:** as built.
- *Lift:* computed from each planned blowoff's start-of-week Heat: heat_mult − 1 for quality, Heat^0.69 − 1 for draw. Pairs with B in [1.08, 1.12] are the comparison set.
- *Drop:* the share of the built-up E the blowoff spends (the engine's `reset`). The week's buildup comes before the spend (brief §3a), so against the week's opening E the ratio reads 0.52. Every blowoff spends at least half of what it has. → override O81.

**D84. Elite and concentrated shows** — §11.2 and brief §7a. **Decision:** as built.
- "Elite" = the top decile of Prestige among seeds in that year, year ≥ 5, measured before the show. The same cut marks elite big shows for the concentration measure.
- "Concentrated" = a big or tentpole card whose main event got ≥ 80% of the focus share.
 → override O82.

### Decided by the designer: step 11 items (2026-11-28)

All three confirmed the provisional rule as built. For D78 the designer chose (c): keep the spec's rule and fix the starting world's year-1 peak in calibration (step 13).

**D78. The baseline without pre-simulated history** — spec §10: "Baseline X_0: the trailing 52 weeks before the career starts (from pre-simulated history); if none exists, year 1 is the baseline and scoring begins in year 2." M1a has no pre-simulated history. **Decision:** as built. the spec's fallback, applied per character. Staff take year 1 as the baseline; each wrestler takes his first complete year on the roster. *Measured side effect:* year 1 is a peak. The warmed-up veteran world starts above its steady state: median owner profit is $281k in year 1, $210k in year 2, then $125–150k from year 3 on, and the announcer's metric falls from 4,238 to about 2,000. So owner and announcer scores come out negative in every world (owner median −53%), while the booker's (Prestige, a growing stock) come out positive (+99%). *Alternatives:* (b) a one-year burn-in: year 1 isn't scored, year 2 is the baseline (still declining through year 5); (c) fix the starting world in calibration (step 13) so year 1 is typical, keeping the spec's rule. → override O76.

**D79. Which years count** — spec §10 ("flows are annual sums; Prestige is the year-end value"). **Decision:** as built.
- Calendar years, closed at week 52.
- Staff count every complete year, plus a fold's partial year. A year the run started mid-way (fixtures) is skipped.
- A wrestler counts only calendar years he ended every week of on the roster; his first such year is his baseline.
- The announcer's metric covers every rated match (he calls them all), no contests at their capped stars. A wrestler's covers his matches only (segments don't count).
- Profit is the year's change in cash, everything included. → override O77.

**D80. FLOOR** — spec §10: "5% of the era's median value for that metric." **Decision:** as built. one constant per metric, set to 5% of the median measured over 12 standard-scenario worlds × 30 years (every year pooled; wrestlers: every full year): owner profit $6,860; Prestige 44.1; announcer 90.5; wrestler 3.84. They are `[CAL]` and get re-measured in calibration. *Alternative:* measure the median within each world (scores then aren't comparable across worlds).
 → override O78.

### Decided by the designer: step 10 items (2026-11-28)

All five confirmed the provisional rule already implemented and tested in step 10, so no code changed.

**D73. Timing and stream of talent flow** — spec §9 and brief §3a ("start of week: retirements and departures from last week take effect; talent arrivals; unsigned expiries"). **Decision:** as built.
- Start of week, in order: retirements, then departures rolled last week, then suspensions, then arrivals, then unsigned expiries, then owner decisions. The owner can sign a prospect the week he arrives.
- Arrivals: one Poisson count for school graduates, then one for "other" recruits, each from one float by inversion.
- Departures: rolled at the end of each week after the Promoter Loyalty update, one float per roster wrestler (sorted), skipped for anyone retiring; they take effect at the start of the next week.
- All on the `talent` stream: generation's stream, continued into the run. O16 names no stream for talent flow. → override O71.

**D74. A new prospect** — spec §2.2–2.3, §7.3. **Decision:** as built.
- A rookie per §2.2–2.3: Star Power 0, Do Business 70 + N(0, 5), precedent 0, no matches, no recent nights (O50). Status `prospect` while unsigned.
- His debut alignment is set by the announcer's estimates when he arrives, balanced against the current roster (40–60% faces).
- Names come from the current name lists (`gen/names.ts`) until the new naming generator is reviewed and wired in. → override O72.

**D75. Departure inputs** — spec §9. **Decision:** as built.
- "Bottom-quartile pay": this week's pay rank ≤ 0.25 (O52).
- "Unbooked 3+ consecutive weeks": weeks on neither locked card. Suspension weeks neither count nor reset the streak.
- Suspended wrestlers can still drift off.
- P is capped at 1. → override O73.

**D76. Roster shortage** — brief §6 step 10, O4: "the engine takes a legal, documented action (smaller card, same-alignment matches) and logs it." **Decision:** as built. with fewer than 2 × MIN_CARD_MATCHES (8) available, the booker books as many matches as it can (same-alignment allowed). The short card is legal and logged once as a roster shortage. A card with no possible match (fewer than 2 available) means that week's shows are cancelled: no gate and no show costs (rent, travel, production, payoffs). Weekly costs are still charged, and buzz decays as in a week with no show. With a full roster, a short card is still an error. → override O74.

**D77. Keeping the world small** — not a spec question, but it changes what the world keeps. **Decision:** as built.
- Prospects who leave unsigned (82% of arrivals) move out of `characters` and `wrestlers` into an append-only `World.pastProspects`, with their state when they left.
- Every observer's estimates of anyone who has left the territory (retired, departed, released, unsigned) are forgotten: nobody estimates them again.
- Neither changes any outcome: worlds are identical to the cent with and without it. Together they cut a 30-year world from 9 s to 3.5 s; copying a 7,500-key map every week dominated.
- *Alternative:* keep everything in the live maps and accept the cost, or archive only for outputs.
 → override O75.

### Decided by the designer: step 9 items (2026-11-28)

Five confirmed the provisional rule as built; D68 changed (a random night), implemented and tested.

**D67. "Change the finish"** — spec §4.12: "Refuser doesn't take the clean loss (finish becomes a win, DQ or count-out); program plan disrupted." **Decision:** as built. a clean or dirty loss becomes a DQ loss (he isn't pinned); a booked DQ loss becomes a DQ win for him. A planned blowoff is called off (the program keeps building). *Alternatives:* (b) he always wins (dirty); (c) clean → DQ loss, dirty/DQ → he wins. → override O65.

**D68. When a called bluff is decided** — spec §4.12: "At the finish, his choice is decided by the double-cross formula." A loop main event runs five nights. *Provisional was:* decided once, the first night he works the match. Doing business holds for the week; a double-cross happens that night, and later nights run normally (unless he's suspended or fired). *Side effect:* called-bluff double-crosses always land on the week's first show of that card: Monday in Town A (the biggest town), or Tuesday in Town B in big-show weeks, which matters for the Money Man's make-it-right rule (D71). *Alternatives:* (b) decided on a night drawn uniformly from the nights he works it; (c) re-decided every night. **Decision:** (b) a random night: when the bluff is called, one `refusal` float picks the night, uniformly over the card's nights that week; if he's out that night, it's decided on his next night in the match. Double-crosses now spread across all five towns. → override O66.

**D69. Making it right** — spec §4.13: "Free return show (rent and payoffs, no gate) or 50% discount on the next visit; town popularity +5." **Decision:** as built. always the free return show, charged in the weekly settlement but not simulated as a show: rent's base (no gate, so no gate share and no payoffs) + that night's travel + production, about $1–2. Popularity +5 in that town; declining −8. *Alternatives:* (b) the 50% discount on the next visit (halves that town's price for one show: changes demand and gate); (c) simulate the return show as an extra Saturday night (fatigue, stars, Star Power). → override O67.

**D70. How each owner answers a refusal** — spec §4.12 "AI owner policy". **Decision:** as built.
- Old-Schooler: calls the bluff of a wrestler with Do Business ≥ 50 (expects him to do business); threatens the rest.
- Money Man: pays when the payoff is ≤ 10% (`MONEY_MAN_PAYOFF_GATE_SHARE`) of the card's expected gate this week (trailing mean gate per show × the card's shows this week); otherwise calls the bluff.
- Showman: changes the finish.
- Expansionist: calls the bluff.

Do Business is the public record (§6.3), so no estimate is needed. With no books yet, his trailing pay is the retainer and the expected gate is 0 (the Money Man calls the bluff). → override O68.

**D71. How each owner recovers** — spec §4.13 "archetype-driven defaults". **Decision:** as built.
- Old-Schooler: fires an offender with Do Business < 40; suspends the rest for 4 weeks; makes it right.
- Money Man: suspends for 2 weeks (no retainer while out); makes it right only in a town at or above the loop's median population.
- Showman: runs the story angle (when there's a victim) and makes it right.
- Expansionist: suspends for 2 weeks and makes it right.
- Nobody is suspended or fired if that would leave fewer than 8 available wrestlers (the card would fall below 4 matches); the owner runs the story angle instead (with a victim). → override O69.

**D72. Recovery mechanics** — spec §4.13 leaves several details open. **Decision:** as built.
- Recovery follows *every* blown finish: after a called bluff, an unannounced double-cross, or a mutual one (both competed: no victim, so no story angle).
- *Suspension of N weeks:* the rest of this week plus N full weeks (`suspendedWeeksLeft` counts down at each week's start). Its effects are drawn when it starts: the Promoter Loyalty change applies at once; the Do Business change joins the week's other DB events after the per-match updates and the −35 shock (§6.3 order).
- *Story angle:* covers the offender–victim pair only, for the next 8 weeks (from next week).
- *Firing:* release at once (from the next night). DB −20 joins the week's DB events; Star Power × 0.6 after the week's Star Power update; Promoter Loyalty → 0 at once. He leaves the territory.
- *Precedent:* doing business after a called bluff subtracts 0.2 and can take p_i below 0 (the spec sets no floor).
- *Refusal check inputs:* his true Do Business, Ego and Promoter Loyalty (it's his own decision), plus the roster-wide precedent.
 → override O70.

### Decided by the designer: step 8 items (2026-11-28)

All nine confirmed the provisional rule already implemented and tested in step 8, so no code changed.

**D58. How the owner prices** — spec §7.1 says "price adjusts monthly by ±$0.25 toward the price that maximized trailing-4-week contribution", but four weeks at one price can't say which price maximizes anything. **Decision:** as built. a hill-climb. In the first week of each calendar month (from month 2), split the books (newest first) into the run of loop shows at the current price and the run before it at the previous price. Compare contribution per loop show (gate + concessions − payoff pool − rent). If the current price did at least as well, step another $0.25 the same way; otherwise go back. With no earlier price in the books, probe up if loop occupancy ≥ 75%, else down. Never below PRICE_FLOOR. The world keeps 8 weeks of books (`HISTORY_WEEKS`). *Alternatives:* (b) the owner forecasts contribution at p ± $0.25 from his own demand estimate (closer to M1b's dial search; needs an owner demand model); (c) reprice quarterly. *Measured:* prices wander between $0.75 and $3.00 over 30 years and follow Star Power up, with loop occupancy around 35–40%. → override O56.

**D59. The owner's value per cost** — spec §7.1: "estimated change in gate from adding/removing the wrestler vs. his retainer plus expected payoff share." **Decision:** as built. value = trailing weekly gate + concessions × the wrestler's share of the roster's (Star Power + 1) (Star Power is what drives match appeal, §5.2); cost = his trailing weekly retainer + payoffs from the books. Release the lowest ratio; ties by ID. *Alternative:* value from the owner's estimated grades (quality, not draw). → override O57.

**D60. When the owner releases and hires** — spec §7.1: "release … when cash < buffer." **Decision:** as built. release only when cash < buffer **and** the trailing 4-week mean net is negative. Without the second condition, Old-Schoolers (a 12-week buffer is about $30k against $10k starting cash) released 6 wrestlers in weeks 5–10 while making money, cutting the roster to 8. Buffer = buffer weeks × trailing mean weekly outflow: Old-Schooler 12 and Money Man 4 (spec), Showman 8 and Expansionist 8 (provisional). Forecast cash = cash + 4 × trailing mean net. Hire the best estimated prospect (Physicality + Storytelling + Persona) when the active roster is below ROSTER_TARGET (12; Expansionist 14, provisional) and forecast > buffer. Never below 8 active; at most one move a week; none before 4 weeks of books. Released wrestlers leave the territory (not back into the pool). Hiring is inert until step 10 fills the pool. *Alternative:* the spec's plain "cash < buffer". → override O58.

**D61. Programs** — spec §7.2: "maintain 2–3 feuds." The heat model (§3.2) starts a program for any pair that works together, so most worked pairs carry a running program. **Decision:** as built. the booker treats the hottest running pairs (estimated Heat, at most PROGRAMS_MAX = 3, nobody in two) as his programs; one past MAX_RUN is kept only to blow off this week. If fewer than PROGRAMS_MIN = 2, he starts new opposite-alignment ones, ranked by estimated match value × estimated heat Base B̂. → override O59.

**D62. Filling and ordering the card** — spec §7.2 "greedy ranking by estimated match value". **Decision:** as built. match value = mean Q_base over the four phases (from his estimated grades) × ALIGN_MULT (estimated Face/Heel) × heat_mult(estimated Heat), times Crowd Reading forecast noise exp(σ_f × z), σ_f = 0.25 × (1.1 − CrowdReading/100), one `ai` draw per pair each week. Fill to MAX_CARD_MATCHES with the best remaining pairs: opposite alignments first, then same-alignment. The main event is the best value × heat, with programs weighted ×1.5; the rest descend toward the opener. The big card uses the same matches as the loop card. The booker sees the heat exponent E (the crowd's visible investment), so estimated Heat = B̂^E. → override O60.

**D63. Finishes, lengths and blowoff timing** — spec §7.2. **Decision:** as built. a program blows off at a big show once it has run BLOWOFF_MIN_WEEKS = 4: clean finish. Program matches that aren't blowing off get a protective finish: DQ in the main event, dirty elsewhere. Every other match is clean. Minutes: t_opt of the slot on the loop; +5 on big cards; +3 more for a blowoff main event. → override O61.

**D64. Who wins** — spec §7.2: "protect top estimated Star Power from clean losses except in planned blowoffs; put over wrestlers whose estimated Star Power growth best serves Prestige … avoid booking wrestlers with Do Business < 40 to lose significant matches." **Decision:** as built. the better prospect (estimated Persona + Storytelling) goes over. The top three by Star Power (public) never lose clean outside a blowoff. In a significant match (loop main event, every big-show match), a loser with Do Business < 40 is swapped to the winner unless that would put a protected star down clean or the other man is also below 40; otherwise the finish becomes a DQ. → override O62.

**D65. Segments and tentpole allocation** — spec §7.2, §4.7, §4.11. **Decision:** as built. each building program gets one segment on the loop card: the heel talks, aimed at the face (same alignment: the better estimated Persona talks). Big cards have no segments. Allocation is the default except at the tentpole: programs with estimated Heat ≥ HOT_HEAT = 1.3 get all the focus, production and hype (one program: 100%; two: 60/40). → override O63.

**D66. Substitutes** — brief §3a, O4. **Decision:** as built. within each fallback tier, the booker picks the candidate with the best estimated match value against the remaining opponent; ties by ID; no draw. → override O64.


**Where the rules live:** each designer decision that changes simulation behavior is stated as an implementable rule in [`design/m1a-overrides.md`](../design/m1a-overrides.md) (v1), which takes precedence over the formula spec and build brief. This file keeps the question, the options and the reasoning.

### Decided by the designer: step 7 items (2026-11-28)

All eight confirmed the provisional rule already implemented and tested in step 7, so no code changed.

**D50. Who develops each week** — spec §6.1. **Decision:** every roster wrestler gets one dynamic update per grade weekly, worked or not. The Physicality ceiling ages first; the active alignment grade grows with Charisma per match; the inactive one is unchanged. → override O48.

**D51. Star Making** — spec §8. **Decision:** +10% × StarMaking/100 on that match's Persona development drivers when its focus share ≥ 1/N. → override O49.

**D52. Workload for the injury chance** — spec §6.4. **Decision:** nights worked in the previous four completed weeks, frozen at the start of the week. Starting veterans count a full schedule (5 nights a week); later recruits start at 0. → override O50.

**D53. A segment's w_pos** — spec §4.11. **Decision:** the w_pos of the wrestler's match on that card that night. → override O51.

**D54. Pay rank** — spec §6.6. **Decision:** this week's payoffs + retainer, ranked among the roster (0 lowest … 1 highest; ties share their mean rank). "Not booked" means on neither locked card. → override O52.

**D55. Prestige inputs** — spec §6.7. **Decision:** all the week's attendance, the mean stars of all its rated matches, and the towns' mean buzz after this week's update; Prestige updates after buzz and popularity, before the weekly settlement. → override O53.

**D56. Persona's weekly update** — spec §6.2, §4.11. **Decision:** development drivers, the §6.2 payoff deltas and the segment bonus are summed into one weekly Persona update. → override O54.

**D57. The veteran warm-up** — override O9. **Decision:** as built. 8 discarded weeks on `warmup_*` streams, the real match model, draw and injuries, a card-rank booker (faces vs heels, best pair on top, clean finishes, optimal lengths). typical_weekly_gain = the main-event pair's mean weekly performance gain, transfers excluded. → override O55.

### Decided by the designer: step 6 items (2026-11-28)

All four confirmed the provisional rule already implemented and tested in step 6, so no code changed.

**D46. Which matches are "advertised"** — spec §5.2.
**Decision:** the three highest-appeal matches on the card, so a hot feud booked lower can headline the posters. → override O44.

**D47. Plug value** — spec §5.4.
**Decision:** from the sells and phases at that town's own show. → override O45.

**D48. Buzz inputs from a show** — spec §5.4.
**Decision:**
- Average stars over the show's matches, no contests included at their capped stars (they also carry their −0.10 crowd cost).
- Occupancy is that show's attendance / capacity; finish costs are summed over the show.
- A town without a show only decays.

→ override O46.

**D49. Buzz before popularity** — spec §5.4, §5.8, brief §3a.
**Decision:** popularity reacts to this week's updated buzz (buzz first, then popularity), each town once, in loop order. → override O47.

### Decided by the designer: step 5 items (2026-11-28)

All eight confirmed the provisional rule already implemented and tested in step 5, so no code changed.

**D38. Match length and position multiplier by slot** — spec §4.6.
**Decision:** even spacing. t_opt: opener 8, 5th 10.4, 4th 12.8, 3rd 15.2, semi 17.6, main 20 minutes. Position multiplier: opener 0.95, 5th and 4th ("lower") 0.98, 3rd ("middle") 1.00, semi 1.05, main 1.10. → override O36.

**D39. The production dial** — spec §4.6.
**Decision:** the dial scales the whole factor: f_prod = (1 + 0.08 × (p_m N − 1)) × dial, then clamped to [0.9, 1.25]. → override O37.

**D40. Allocation after a mid-week drop** — spec §4.7.
**Decision:** default allocation is recomputed from slot weights on the smaller card; a custom allocation is rescaled over the surviving matches, keeping their proportions. → override O38.

**D41. Execution skill for individual performance** — spec §4.10.
**Decision:** s_i = 0.8 × Story_i/100 + 0.2 × MatchMaking/100. → override O39.

**D42. The announcer's estimates and who observes** — spec §1.6, §4.5, §7.
**Decision:** the announcer estimates Physicality, Storytelling and Persona with skill Framing/100 and decides call/sell from those estimates. In M1a every observer (owner, booker, announcer, public) sees every match the promotion runs; n_obs grows by matches worked, counted at end of week. → override O40.

**D43. Selling in an unfocused match** — spec §4.5.
**Decision:** the announcer still chooses; a sell still counts for plug value and promoter Affinity; the multiplier is 0.95 either way. → override O41.

**D44. Segments** — spec §4.11.
**Decision:** segments feature wrestlers booked in a match on the same card, run before that night's matches when everyone in them is on tonight's card, add to the pair's heat chapter once that week, and earn no extra pay. → override O42.

**D45. Blown-finish shocks** — spec §4.9, §6.3, brief §3a.
**Decision:**
- On the night: the no contest, the 2.0★ cap and the event.
- At end of week, in match order after that match's §3.3 change: the Affinity shocks (victim toward offender −20, both ways if both competed; booker and owner toward each offender −25), then the offender's Do Business −35.
- Owner recovery decisions (step 9) still follow the night (O5).

→ override O43.

### Decided by the designer: step 4 items (2026-11-28)

All five confirmed the provisional rule already implemented and tested in step 4, so no code changed.

**D33. When relationships are created** — spec §3.1, design doc §4.
**Decision:** at shared employment. Every pair of people employed by the same promotion (wrestlers plus owner, booker and announcer) gets a record in the week they first work together: 136 pairs in the starting world, created at week 0. Heat and cooperation memory exist for wrestler pairs only; staff pairs carry Affinity. → override O31.

**D34. Starting Affinity in each direction** — spec §3.1, §3.3.
**Decision:** both directions start equal (one draw), then diverge through matches and the weekly random walk. Charisma and Ego come from wrestlers' trait starts and staff's trait ceilings. → override O32.

**D35. What a program is** — spec §3.2, §7.2.
**Decision:**
- A program starts the first week a pair works together with none running and adds a week each week they keep working together.
- It ends at a planned blowoff (`blowoff: true`, big-show and tentpole cards only) or after one week apart.
- Staleness (−0.4) applies every week after week 10.

→ override O33.

**D36. A week with loop matches and a blowoff** — spec §3.2, brief §3a.
**Decision:** the chapter averages the stars of all the pair's matches that week, blowoff included; then only the blowoff spend applies. In weeks without a blowoff, the loop spend uses the average stars and average finish factor of the pair's matches, with non-blowoff big-show matches included. → override O34.

**D37. Update order and who drifts** — spec §3.2–3.3.
**Decision:**
- A pair that worked: program week → buildup → spend → staleness → same-town repeat (−0.25 each) → clamp E ≥ 0.
- A pair apart: E × 0.95.
- Only relationships between current employees update or drift; a departed or retired wrestler's relationships freeze until he returns.
- Match-choice Affinity and memory updates apply at end of week in match order; Affinity drift happens in weekly drift.

→ override O35.

### Decided by the designer: step 3 items (2026-11-28)

Seven confirmed the provisional rule already built. D28 changed the code: staff now read trait ceilings. The first time D28 was asked, I misstated the owner distribution (I said about 37% of owners fall below Business Sense 50; under the rule as built it was 87%), so it was asked again with measured numbers.

**D25. What "each + N(0, 5)" covers** — spec §2.3.
**Decision:** an independent draw for every number in the table: each grade's start and ceiling separately, plus the Longevity, Promoter Loyalty and Do Business starts (13 draws). Face/Heel starts are based on half the base ceiling. Veterans' Do Business uses N(0, 8) in place of N(0, 5). → override O23.

**D26. Order of the trait rules** — spec §2.2.
**Decision:** ceilings are clamped to [0, 100] first; start = max(5, c − U(10, 40)); "other" recruits' +10 to Athleticism and Constitution starts is applied before the floor draw, so the floor sits below the boosted start; floor = max(0, start − U(5, 15)). → override O24.

**D27. The starting roster** — spec §2.2, §7.1.
**Decision:** 14 veterans (`STARTING_ROSTER_SIZE`); the talent pool starts empty and arrivals begin in week 1. → override O25.

**D28. Staff generation** — spec §2.4, §7.1, §12.
**Decision:** staff are characters with veteran-style trait draws (ceilings N(55, 15)), aged U(35, 60), with U(2, 20) years in the business and a uniform owner archetype (no archetype trait bounds). **Staff grades read trait ceilings**: staff are established people at their peak. The "competent owner" test (Business Sense ≥ 50) reads the ceiling too.
- Measured over 2,000 seeds: Business Sense ceiling ≥ 50 in 63% of owners (mean 55). Had staff read starts, only 13% would qualify (mean 31).
- → override O26.

**D29. The towns** — spec §5.1.
**Decision:** the same standard loop in every seed: A 400k/4,000, B 150k/2,500, C 90k/1,800, D 50k/1,200, E 20k/600. → override O27.

**D30. Veteran fast-forward** — spec §2.2, §6.1, §2.3.
**Decision (unchanged from the provisional rule):**
- Grades are derived at entry age, then developed weekly: 5 matches against grade-50 opponents, the §6.1 drivers, `core.dynamic_update` (σ 0.3) and Physicality ceiling aging (O8).
- The active alignment grade gets +0.06 × Charisma/100 per match; the inactive one is unchanged.
- No §6.2 payoff deltas or Star Making.
- Longevity is not fast-forwarded; it uses the current-age penalty.
- The history alignment is the debut alignment.

→ override O28.

**D31. Debut alignment band** — spec §7.3.
**Decision:** each debut takes the side with the higher announcer estimate (ties toward 50/50). If the roster is outside 40–60% faces, the wrestlers on the majority side with the smallest estimate margins flip until it's inside. A single later debut that would breach the band takes the other side. → override O29.

**D32. Veteran Star Power before the warm-up** — override O9.
**Decision:** veterans start with 0 Star Power until step 7 measures `typical_weekly_gain`. Card rank = mean of Physicality, Persona, Storytelling and the active alignment grade; percentile = rank / (n − 1). → override O30.

### Decided by the designer: step 2 items (2026-11-28)

Each of these confirmed the provisional rule already implemented and tested in step 2, so no code changed.

**D19. Card-position weights on cards of fewer than 6 matches** — spec §5.2, §12.
**Decision:** keep the opener, drop middle slots. Last match = main, next-to-last = semi, first = opener, the rest count down from the top as 3rd, 4th, 5th. A 4-match card is opener (0.15), third (0.4), semi (0.6), main (1.0). A card shrunk mid-week is relabeled the same way. → override O17.

**D20. Who counts as "crew" for travel** — spec §5.6.
**Decision:** that night's wrestlers plus the booker and announcer (14 on a 6-match card); the owner doesn't travel. → override O18.

**D21. What runs when a card can't stay at the minimum** — override O4, brief §7a.
**Decision:** the short card runs, flagged as an emergency card and logged once per card per week; the harness reports emergency cards separately. A card below the minimum at booking is still rejected. → override O19.

**D22. Substitution details** — override O4, brief §3a.
**Decision:** the substitute inherits the slot exactly as booked, including a booked win and the finish type. He keeps the slot for the rest of the week while available; a match dropped for lack of a substitute stays dropped; candidates are active, available roster wrestlers not already on that night's card. Until step 8, the default pick within a tier is the lowest ID. → override O20.

**D23. Retainers while sidelined and in a wrestler's last week** — spec §5.6.
**Decision:** pay both. Only suspension stops the retainer; it ends the week retirement takes effect. → override O21.

**D24. Whole-number attendance** — spec §5.3.
**Decision:** round down: `attendance = floor(min(capacity, demand × exp(0.10 × N(0,1))))`. No extra random draw. → override O22. *Takes effect:* step 6.

### Decided by the designer (2026-11-27)

Each decision is recorded with the question, the answer, and where it takes effect. Where the answer departs from the formula spec, the spec section is noted.

**D1. What counts as "a 5★ match"** — brief §3.7; spec §4.8, §11.2.
**Decision:** a match whose display rating is 5★, i.e. `starsRaw ≥ 4.875`. Constant `FIVE_STAR_DISPLAY_THRESHOLD = 4.875`. *Takes effect:* steps 5, 13.

**D2. Injury unavailability** — brief §3a; spec §6.4.
**Decision:** a Longevity drop ≥ 8 makes the wrestler miss the rest of that week (brief rule; an addition to the spec). Constant `INJURY_UNAVAILABLE_THRESHOLD = 8`. *Takes effect:* step 2 fixture, step 7.

**D3. Minimum card size** — brief §3a vs spec §7.2.
**Decision:** **4 matches** (spec §7.2), not the brief's 3. If 4 legal matches can't be filled even with same-alignment matches, it is logged as a roster-shortage emergency. Constant `MIN_CARD_MATCHES = 4`. *Takes effect:* steps 2, 8, 10.

**D4. Substitutes and refusal checks** — brief §3a.
**Decision:** substitutes booked mid-week get **no** refusal check; checks happen once, at card lock. *Takes effect:* steps 2, 9.

**D5. Longevity retirement threshold** — spec §1.1, §6.4, §0.
**Decision:** retire exactly when Longevity falls into F−, i.e. `L < 100/15` (6.6667), not the spec's literal 6.67. Implemented as the F− band edge (`BAND_EDGES[1]`), so "F− = done in that role" holds everywhere. *Takes effect:* steps 7, 10.

**D6. Rounding money to cents** — brief §3.8.
**Decision:** round half away from zero (after absorbing float error up to 1e-7 cents). Already implemented in `toCents` (`packages/engine/src/core/money.ts`).

**D7. RNG streams for terms the spec doesn't map** — spec §1.3, brief §3.2.
**Decision:** add named streams so no stream is shared across subsystems. Implemented: `relationship` (relationship creation §3.1, Affinity walk §3.3), `development` (development noise §6.1, Promoter Loyalty noise §6.6), `town` (popularity noise §5.8). Suspension effects and owner threat/payoff resolution (§4.12–4.13) use `refusal`; attendance noise uses `draw`. Total: 10 streams.

**D8. Mapping a 52-week year to months** — spec §5.1, brief §3a.
**Decision:** **4-4-5 quarters.** Each quarter has months of 4, 4 and 5 weeks (12 months/year). The big show is Saturday of week 4 of every month; in a 5-week month, week 5 is an ordinary loop week. December (weeks 48–52) has its big show in week 51, which is the annual tentpole. Flag `CALENDAR_MODE = '4-4-5'`. *Takes effect:* step 2.

**D9. Nights per wrestler in a big-show week** — spec §5.1.
**Decision:** **5 nights.** Saturday's big show replaces Monday's Town A show, so every town sees exactly one show per week; the spec's "+1 on big-show weeks" is treated as an error. *Takes effect:* step 2.

**D10. When double-cross recovery is decided** — spec §0 step 6 vs brief §3a.
**Decision:** **right after the night** of the double-cross (brief §3a); suspension or firing takes effect from the next night. Departs from spec §0's tick order. *Takes effect:* steps 2, 9.

**D11. Star Power timing within a week** — spec §6.5 vs brief §3a.
**Decision:** **accumulate and apply weekly.** Per-match gains and win/loss transfers are computed from frozen start-of-week Star Power and applied once at end of week (brief §3a). Departs from spec §6.5's "per match". *Takes effect:* step 7.

**D12. Payoff percentage in M1a** — spec §5.6, §7.1.
**Decision:** **archetype payoff %**: Old-Schooler 40%, Money Man 30%, Showman and Expansionist 35%. Fixed per owner, with no dial search (that's M1b). Other M1a dials stay at normal. *Takes effect:* steps 6, 8.

**D13. [CAL] constants with no starting value** — spec §4.5, §5.2, §5.3.
**Decision:** derive provisional values from the spec's stated intent and record each derivation in this file for review:
- `PROMO_VALUE`, `QUALITY_SCALE`: a neutral announcer (Promoter Loyalty 50) sells mostly in the opening and calls the finish.
- `PROMO_BASE`: the normal weekly promotion spend ($75).
- `APPEAL_SCALE`: profit-maximizing owners land at 40–80% circuit occupancy.

*Takes effect:* steps 5, 6.

- *Derivation, step 6 (PROMO_BASE, APPEAL_SCALE):*
  - **PROMO_BASE = 75**, the normal weekly promotion spend.
  - Reference launch territory: a grade-50 roster with no heat or Star Power, default allocation on a 6-match card, owner Promotion 55 (the staff average), normal promotion spend, popularity 50, no buzz or Prestige, ticket at PRICE_REF. That gives appeal_show = 2.314 (appeal^0.8 = 1.957).
  - **APPEAL_SCALE = 0.145** puts circuit occupancy at 59.8%, the middle of the 40–80% target. Per town: A 85%, B 51%, C 43%, D 36%, E 28%.
  - At that demand, $1.50 is the profit-maximizing $0.25 price step (contribution per head 0.55 × price + $0.25 after payoffs and rent): $1.25 gives $6,474 a night across the circuit, $1.50 $6,497, $1.75 $6,413. So a profit-maximizing owner at launch fills about 60%.
  - Measured over 40 generated worlds: 58.3% at launch (range 52–65%).
- *Re-derivation, step 7 (APPEAL_SCALE 0.145 → **0.052**):*
  - The step-6 reference assumed no Star Power at launch. With the O9 warm-up, veterans start with real Star Power (steady state 200 × weekly gain), which multiplies match appeal by (1 + 0.15 × (ln(1+S_i) + ln(1+S_j))), roughly ×2–3, and launch occupancy jumped to 99%.
  - The scale is re-derived against generated worlds: launch-week appeal and fans collected from 100 seeds (2,000 shows), solving for 60% circuit occupancy at $1.50.
  - The warm-up's own crowds depend on the scale, so it was iterated to a fixed point: 0.047 → 54%, 0.060 → 69%, 0.065 → 73%, and **0.052 → 60.6%**.
  - $1.50 remains the profit-maximizing step: contribution per show $1,282 at $1.25, $1,316 at $1.50, $1,303 at $1.75.
  - Measured over 40 other worlds: 60.8% at launch (range 51–68%).

**D14a. Veteran starting Star Power** — spec §2.2.
**Decision:** simulated warm-up.
- `typical_weekly_gain`: the average weekly Star Power gain of a main-event pair, measured in a short warm-up run of the generated world. The warm-up uses its own fixed seed derivation and is discarded.
- `card_rank_percentile`: the veteran's rank among the starting veterans by derived wrestler grades (0 = lowest, 1 = highest).

*Takes effect:* step 3, finalized once steps 5–7 exist.

**D14b. Card position in Promoter Loyalty drift** — spec §6.6.
**Decision:** card position is scaled from −1 (opener) to +1 (main event), evenly spaced by slot on that card, with the middle = 0. It is averaged over the week's appearances, so the term `0.03 × position` drifts at most ±0.03/week. *Takes effect:* step 7.

### Decided by the designer after the external review (2026-11-27)

**D15. When injuries are rolled and charged** — spec §6.4 vs D2 and brief §3a (review finding #1).
- Problem: the spec rolls injuries inside the weekly Longevity update, but D2 needs the injury known on the night so the wrestler can miss later nights. Implemented literally, one injury would be charged twice.
- **Decision:** rolled and charged on the night. A hit drops Longevity immediately and once; the weekly update has no injury term. → override O3. *Takes effect:* step 2 fixture, step 7.

**D16. Inverted bounds at generation** — spec §2.3 (review finding #5).
- Problem: noise on start and ceiling plus `floor = start − 15` can give a floor above the ceiling (e.g. start 55, ceiling 35, floor 40), which `core.dynamic_update` rejects.
- Options: cap floor at ceiling; cap start at ceiling; redraw the noise.
- **Decision:** `floor = min(start − 15, ceiling)`; a start above the ceiling is allowed and gets pulled down. → override O7. *Takes effect:* step 3, with forced fixtures.

**D17. Aging below the floor** — spec §2.3 (review finding #5).
- Problem: the aging Physicality ceiling can fall below the floor.
- Options: floor follows ceiling down; floor declines in parallel; ceiling stops at the floor.
- **Decision:** after each aging step, `floor = min(floor, ceiling)`. → override O8. *Takes effect:* step 3 / 7, with forced fixtures.

**D18. One authoritative rule set** — brief §0 (review finding #1).
- Problem: the brief says the formula spec wins on behavior, while D2, D9, D10 and D11 override it.
- **Decision:** a versioned overrides file, `design/m1a-overrides.md`, ranked above the spec and brief. The spec and brief are not edited; the overrides fold into their next revisions.

**B1. Game title** — design doc §1 (name conflict noted there).
**Decision (2026-11-27):** **Payoff: A Pro Wrestling Promotion Sim** (short form: *Payoff*). Replaces the working title "ProWrestling SIM", which clashes with an existing Steam game.
- Why: "payoff" carries three meanings in the game: 1950s per-night pay, paying off a feud, and the payoff table of the wrestlers' dilemma. The subtitle tells Steam browsers the genre, and "pro wrestling" stays searchable. Leading with "Payoff" keeps the distinctive, ownable word first.
- Checked (web search, not a trademark search): no game is titled "Payoff" or "Pro Wrestling: Payoff". Near names: *Payload* and *Payroll* (unrelated Steam games), WWE's event *Payback*.
- To do before a store page: a USPTO/EUIPO trademark search, plus domain and Steam name availability.
- Applied: the workspace is `payoff` and packages are `@payoff/*` (was `@pws/*`). The design documents in `/design` keep the old working title, since they are versioned source documents.

---

## Implementation decisions

**I1. Toolchain.** TypeScript **6.0.3** is pinned. TypeScript 7.0 (the native port) is the newest release, but it ships no JavaScript API, which typescript-eslint needs (peer range `<6.1`). pnpm 10 workspaces, Vitest 5, fast-check 4, ESLint 10 with typescript-eslint. Node: see I23.

**I2. Packages.** `@payoff/engine`, `@payoff/constants`, `@payoff/cli`, `@payoff/harness`. TypeScript sources are consumed directly through package `exports` (no build step); `tsx` runs scripts.

**I3. Purity is enforced, not just intended.** `engine` and `constants` compile with `types: []` and `lib: ES2023`, so no Node or DOM globals (`process`, `console`, `fs`, `TextEncoder`) type-check there. ESLint additionally bans `Math.random`, `Date`, `performance.now`, `process`, `console`, timers, `fetch` and every Node built-in import in those packages.

**I4. PRNG algorithm.** xoshiro128** (the 32-bit member of the family the brief names, "e.g. xoshiro256**"): fast in JavaScript without BigInt, with 128 bits of state per stream (period 2^128 − 1). Verified against the reference output for state {1, 2, 3, 4}.

**I5. Seeding (revised after review finding #3).** (Stream list: see D7.) A world seed is a non-negative safe integer; stream names must match `[a-z_]+`. Each stream's four state words are the first 16 bytes of SHA-256(`"payoff-rng-v2|seed=<decimal>|stream=<name>"`). The first version mixed the seed down to 32 bits, so different seeds could share an entire stream (seeds 27,475 and 48,253 had identical `talent` streams). The full-hash mapping makes that a 128-bit collision; a regression test covers the pair and checks 20,000 seeds × 10 streams for collisions. Streams stay independent, and adding a stream never perturbs existing ones.

**I6. Draws.** `nextFloat` gives 53-bit doubles from two outputs. `normal()` uses Box–Muller and returns one value per call (the pair's second value is discarded), so the four state words alone define the sequence. A formula draws a fixed number of values whatever its parameters (e.g. `core.dynamic_update` draws even when σ = 0), so a stream's position never depends on parameter values.

**I7. Determinism scope.** Results depend on `Math.log`, `Math.cos`, `Math.exp` and similar, which are deterministic for a given V8 build. The Node major version is therefore part of the "pinned engine build" (brief §3.3).

**I8. Run identity.** `ENGINE_VERSION = 0.2.0` (bumped from 0.1.0 for the new seeding; every run differs from 0.1.0), `RULESET_VERSION = formula-spec-0.3`; identity = (seed, scenario ID, engine version, ruleset version, constants hash).

**I9. World state shell.** In step 1, `World` = {identity, week, rng}. `createWorldShell` copies and freezes the identity, so later edits to the caller's object can't change the world's reported seed (review finding #4). `withRng(world, fn)` opens copies of the streams, runs `fn`, and returns a new world carrying the advanced states. The input world is never mutated. It is meant to be used once per tick, at the tick boundary, so a week opens one set of streams and commits them once.

**I10. Letter bands.** Edges are the doubles k × 100/15. Membership is by comparison, so a value exactly on an edge belongs to the upper band; A+ is closed at 100.

**I11. Non-finite values throw.** A NaN or infinity reaching a grade, standing value, money conversion or core formula throws instead of being clamped (brief §9.7). The test comparator treats non-finite values as equal only if identical (NaN never), so a fixture returning `Infinity` can't pass against a finite expectation (review).

**I12. Constants layout.** `constants.json` holds values only (clean diffs, simple hashing). `packages/constants/src/schema.ts` holds each key's spec section, [CAL] flag, description and valid range. `constants.md` is generated from both. Unknown keys are fatal too (they catch typos). All problems are reported together.

**I13. Which numbers are constants (designer-confirmed 2026-11-27).** `constants.json` holds:
- every constant the spec names (UPPER_CASE) or marks [CAL];
- every weight in the behavioral logits: cooperation (§4.4), announcer call/sell (§4.5), refusal (§4.12), threat compliance (§4.12) and double-cross (§4.12). These are promoted when those formulas are built (steps 5 and 9).

Other inline coefficients (e.g. the 0.6 in σ_up = SIGMA_BASE × (1 − 0.6 s)) stay in code, visible in each entry's `formulaText`. Any of them can be promoted later if calibration shows it needs tuning; the promotion is logged here.

**I14. Constants hash.** SHA-256 of canonical JSON (keys sorted, shortest round-trip number form), implemented in pure TypeScript and verified against `node:crypto`.

**I15. Registry.** Each entry is defined in the module that implements it (formulaText and compute together) and grouped by spec section in `registry/entries.ts`. `compute` uses method syntax so mixed entries share one registry; entry constants are typed as schema keys. Ids and sections are validated, and duplicate ids are rejected. Boundary cases for stochastic entries carry **scripted draws** (`ScriptedRng`) and fail if any scripted draw goes unused.

**I16. Grade and standing scales as entries.** `core.grade_scale` and `core.standing_scale` have spec ids, so they are registry entries with boundary cases alongside `core.dynamic_update` and `core.skewed_noise`.

**I17. Largest-remainder split (revised after review finding #2).** Payout weights are quantized to integers at a fixed scale (`PAYOUT_WEIGHT_SCALE` = 10⁶, i.e. millionths). Quotas and remainders are then computed exactly with BigInt quotient and remainder, so exactly equal remainders are detected as ties. The first version recovered remainders by float subtraction, so `split(2¢, [1, 3, 10])` gave `[0, 0, 2]` instead of `[0, 1, 1]`. Ties go to the lower index, so callers must pass recipients sorted by ID. A positive weight under half a millionth gets nothing. The function rejects negative, non-finite or over-scale weights, and a non-zero pool with no recipients or all-zero weights.

**I18. Cents type.** A branded integer type; −0 is normalized to 0; amounts outside the safe-integer range throw. `addCents` checks every partial sum, not just the result, so it can't silently lose a cent (review).

**I19. Estimates deferred.** The brief's layout lists estimates under `/core`, but step 1's list doesn't include them. `core.belief` (§1.6) will be built in the first step that consumes it (step 3 or 8).

**I20. fast-check time cap.** fast-check can shrink some double-valued counterexamples for minutes without converging (observed: 150,000+ shrinks). Unchecked, a failing property hangs CI. `vitest.setup.ts` caps every property run at 10 s and reports an interrupt as a failure, with the best counterexample found so far.

**I21. Generated docs.** `pnpm gen:docs` writes `docs/REGISTRY.md` and `packages/constants/constants.md`. `pnpm check:docs` (part of `pnpm check`) fails if either is stale.

**I22. CI.** `pnpm check` (`pnpm ci` is reserved by pnpm) = typecheck (each package with its own tsconfig) → lint → tests → docs freshness. `.github/workflows/ci.yml` runs it, on the Node version in `.nvmrc`. No git repository existed in the workspace, so nothing has been committed.

**I23. Node version (revised after review).** `engines` is `^22.13.0 || >=24.0.0`, matching the locked ESLint's own requirement (`^20.19 || ^22.13 || >=24`); the earlier `>=22` allowed unsupported 22.0–22.12. `.nvmrc` pins the tested patch, **22.23.5**, which CI uses. `.npmrc` sets `engine-strict=true`. Because results depend on V8's math functions (I7), the exact Node version will be recorded in every output's metadata from step 12 on, beside the run identity.

**I24. Dependency release age.** `pnpm-workspace.yaml` sets `minimumReleaseAge: 20160` (14 days). Every direct dependency is pinned to its newest release at least 14 days old: @types/node 26.6.6, ESLint 10.14.0, fast-check 4.10.2, typescript-eslint 8.72.2, Vitest 5.1.0; the others were already old enough. The reviewer's pnpm refused the original lockfile because 49 locked packages were under two weeks old. The policy also gives a compromised release time to be pulled before the project picks it up.

### Step 2

**I25. Event log and ledger live outside the world.** `tick` returns that week's events and ledger entries; the runner keeps them (the CLI writes them in step 12). The world holds `nextEventSeq` and `nextLedgerSeq`, so IDs are stable and contiguous across the run. Storing ever-growing logs inside an immutable world would mean copying them every week (quadratic over 30 years).

**I26. `world.week` counts completed weeks.** The next tick simulates week `world.week + 1`; a fixture can start at week 22 so its first tick is the worked week 23.

**I27. Hooks for systems not built yet.** `SimHooks` (`sim/hooks.ts`) has seams for booking, substitution choice, refusal checks, attendance, the match resolver, the injury roll and weekly Longevity drift. Step 2 builds the timing contract and ledger around them; each later step replaces one hook with the real system (the table is in the file). AI hooks get a `BookerView` of public information only; resolvers get the week's frozen inputs. Each hook gets its own named stream.
- Placeholder behavior: no refusals; matches go as booked; no injuries; lowest-ID substitute; no drift.
- A refusal returned by the hook throws until step 9 builds the owner responses.

**I28. Validation inside the tick.** The tick rejects:
- cards that don't match the calendar (missing or unexpected big card, wrong kind);
- illegal cards: a wrestler booked twice, a planned winner who isn't in the match, below the minimum at booking;
- booking a suspended, retired or off-roster wrestler;
- attendance outside [0, capacity] or not an integer;
- a match outcome whose winner isn't in the match.

Every week it also asserts that opening cash + Σ ledger = closing cash.

**I29. Settlement rounding.** Each ledger line is converted to cents once (D6). Gate is exact (attendance × price in cents). The payoff pool is rounded once, then split exactly. Retainers are one line per wrestler.

**I30. Constants schema additions.** Optional `integer` (validated) and `override` (e.g. `O3`, shown in `constants.md`) fields. Real ordering relations: card weights rise toward the main event; payoff, production and promotion dial levels are ordered; MIN ≤ MAX card size; price floor ≥ one price step.

**I31. Boundary-case types.** Expected values may state cents as plain numbers (`Unbrand<O>`).

**I32. Fixture territory.** 5 towns, 14 wrestlers (7 faces, 7 heels), showman owner, fixed $1.50 price. The brief says "~10 wrestlers", but a 6-match card needs 12 plus a spare for the worked week's substitution.

**I33. Benchmark (stand-in hooks, no match model yet).** 1,560 weeks (30 years) in 188 ms: about 70,800 events and 160,700 ledger entries. Single worker, in-memory (no output files), Node 22.23.5, 4-core cloud container. This times the tick skeleton only; the brief's 1–2 s per world target applies once the match model and ratings exist.

### Step 3

**I34. Characters and roles.** `World.characters` holds every person (wrestlers and staff), with traits, leans, source, boom flag and birth week. Wrestler state is keyed by the same ID; staff grades live on the promotion's `StaffSet`, which now carries the owner, booker and announcer with their full §2.4 grade sets. Character IDs are `C0001`… in creation order (staff first), with `World.nextCharacterSeq` for later arrivals.

**I35. Streams used by generation.** Generation uses three streams:
- `talent`: names, traits, ages, years in business, archetype and grade noise;
- `belief`: the announcer's estimate errors;
- `development`: the veteran fast-forward.

Every other stream is untouched at week 0. Draw counts per character are fixed (the boom draw is made for every source), except name redraws on a clash, which are still deterministic.

**I36. Estimates (§1.6) built now.** `core.belief` and an `EstimateBook` that draws each (observer, target, attribute) error lazily, in sorted order, and stores it in `World.estimates`. The starting world needs it because the announcer assigns debut alignments from estimates. Brief §2 already lists estimates under `/core`.

**I37. Development and aging built now.** `dev.wrestler` (§6.1 drivers) and `dev.physicality_aging` (§2.3, O8) are registry entries used by the veteran fast-forward; step 7 reuses them in the live simulation.

**I38. Names.** Fictional first and last names from fixed lists (86 × 80 combinations), drawn without repeats within a world. Two wrestlers can share a surname.

### Step 4

**I39. Relationships live in `/rel`.** `rel/relationships.ts` (formulas and registry entries) and `rel/employment.ts` (creation at shared employment, lookup). The brief's layout sketch has no relationships folder; they don't fit `/sim` or `/dev` cleanly.

**I40. Relationship storage (performance).**
- `World.relationships` is an array sorted by pair key, looked up with `findRelationship` (binary search), not a key → record object.
- Per-direction values are fixed fields (`affinity.a` / `.b`, `.a` = the lower ID's), read with `affinityOf` / `coopOf`.
- Reason: V8 handles objects with 100+ string keys, and objects keyed by character IDs, as slow dictionaries. Those were most of the tick's cost.
- The week's frozen relationships reach hooks as a `ReadonlyMap` by pair key.
- New relationships are created only for newly employed people (a full pass only if the world has none yet).
- Measured: a 30-year run (stand-in match model with stars and choices) went from 1.31 s to about 0.41 s warm (0.6 s cold).

**I41. Weeks without star ratings.** Until the match model (step 5) supplies `starsRaw`, a pair's week skips heat buildup and spend but still counts as worked: the program continues, there's no apart decay, and staleness applies. The `heat` event says `rated: false`. Affinity and cooperation memory update only when a match outcome includes per-phase `choices`.

**I42. New event types.** `program_start`, `heat` (one per pair that worked: E before/after, chapter, spend, staleness), `blowoff` (the brief's "feud blowoff") and `program_end` (apart). Relationship creation emits no event (136 at week 0).

**I43. Calibration note (not a decision).** The spec's strength target says six weeks of "average chapters" at B = 1.10 reach E ≈ 5.7 (Heat ≈ 1.72). That needs chapter ≈ 1.0, for example 3★ matches plus a segment. An ordinary 2★ loop week without a segment gives chapter 0.64, and six such weeks reach E ≈ 4.3 (Heat ≈ 1.50, ≈ +18% match quality, ≈ +32% draw). The calibration report should check which one the target means; the test uses chapter 1.0, which reproduces the spec's numbers exactly.

### Step 5

**I44. The match lives in `/match`.** `quality.ts` (phases, base quality, dilemma payoffs, multipliers, stars), `dilemma.ts` (the cooperation logit), `booth.ts`, `allocation.ts` and `resolve.ts` (`resolveMatchModel`). The tick passes a `MatchContext`: the match as it runs tonight, its slot, allocation shares, the frozen week, both streams and the announcer's estimate function. `DEFAULT_HOOKS.resolveMatch` is the real model; `STUB_RESOLVE_MATCH` (booked result, no stars) remains for tests.

**I45. Streams in a match.** Decisions (each wrestler's choice per phase, the announcer's call/sell) draw from `ai`; noise (match quality, each wrestler's performance) from `match`. Fixed counts: 12 floats on `ai` and 3 normals on `match` per match, whatever the inputs (tested).

**I46. Dilemma logit weights are constants.** Per the designer's I13 choice: `COOP_BETA_0`, `COOP_PHASE_BIAS_*`, `COOP_W_*` and `ANNOUNCER_LOGIT_SCALE`, plus the star curve (`STAR_MID`, `STAR_WIDTH`), `HEAT_MULT_EXP` and `FIVE_STAR_DISPLAY_THRESHOLD` (O10). Inline numbers inside formulas (e.g. the 0.12 booth gain, the 0.25/0.15 temptation terms) stay in code.

**I47. Match outcome.** Outcomes now carry `starsRaw`, `starsDisplay` (nearest ¼★, output only), `mOut`, per-phase `choices`, the `booth` choices, individual `perf` and the blown-finish `offenders`. The tick checks that stars are in [0, 5] and that a competed finish is a no contest. Night summaries count booth phases and sells (for step 6's plug value). Events: `segment`, `blown_finish`.

**I48. Benchmark.** 30 years (1,560 weeks, 46,800 matches: the brief's volume) with the real match model and stand-in attendance: about 0.85 s warm, 1.1 s cold, from a bundled build on one worker of a 4-core cloud container (Node 22.23.5), in memory, no output files. The announcer's estimates are memoized within each week (they can't change mid-week).

**I49. Calibration findings (not decisions; for the calibration report).**
- *Ordinary cards.* Measured: median 1.32★, 7.8% ≥ 4★, 1.9% 5★ (target 1.5–2.5★, 2–5%, ≤ 0.5%). The fixture is a 6-match card of grade-35–65 workers with real AI choices and booth, neutral heat. The star curve is steep (STAR_WIDTH 0.10) and the skewed noise has an upside tail, so the median runs low while the top is too generous.
- *Concentration.* §4.7 says full concentration lifts a main event's build and booth by "up to roughly +40% combined", but the formulas allow more. Production and hype each clamp at 1.25 (+56% together over an even share) and the booth's focus multiplier adds ≈ +8%: about +69%. An average (grade-50) roster's fully concentrated main event reached 5★ in 80% of runs (target 5–15%); the undercard fell 0.61★ (target ≥ 0.5★).
- *Perfect card.* The perfectly prepared elite tentpole had ≥ 2 five-star matches on 100% of cards (target 40–70%).
- *Promoter Affinity toward the announcer.* +0.2 per sold phase is about +8 to +10 a week at normal sell rates, far more than the 1% weekly reversion can offset, so the owner's Affinity toward the announcer pins at 100 within weeks.
- The formulas are implemented as written. These are inputs for tuning (and for the designer, on the concentration wording) in the calibration phase.

### Step 6

**I50. The draw is built.** `econ/draw.ts` (match and show appeal, fans, demand, attendance), `econ/town.ts` (buzz, popularity) and `econ/attendance-model.ts` (`attendanceModel`, now `DEFAULT_HOOKS.attendance`). The attendance hook gets an `AttendanceContext`: tonight's card with slots and shares, the frozen town (buzz, popularity), the frozen week (heat, Star Power, alignment, Prestige, staff) and the number of earlier shows in that town this week. It may return its working (appeal, demand), which is logged on the show.

**I51. Model additions.**
- Towns now carry `buzz` and `popularity`; a new world defaults them to 0 and 50 (spec §5.8: a new promotion).
- The promotion carries `prestige` (0 until step 7 updates it).
- Night summaries add price, appeal, demand and the frozen buzz and popularity; the week summary adds each town's buzz and popularity before and after.
- The ticket price stays at PRICE_REF until the owner's monthly pricing (step 8).

**I52. Fatigue.** A town's k-th show in a week has fatigue 1 − 0.2 × (k − 1). The standard loop never repeats a town in a week (tested), so fatigue is always 1 in M1a.

**I53. Benchmark.** 30 years with the real match model and draw (test booker): 1.0–1.3 s warm, 1.4 s cold, from a bundled build on one worker (Node 22.23.5), in memory, no output files.

**I54. Calibration findings (not decisions; for the calibration report).**
- *Occupancy.* On target at launch: 58.3% across 40 worlds (target 40–80%). It drifts to 47% after five years as popularity falls.
- *Survival is out of reach.* At launch a promotion clears about $5,200 a week against $10,000 starting cash, and break-even is roughly 11% occupancy (weekly fixed costs about $1,170 against $1.075 contribution per head at $1.50). No world folded in 5 years (0/40), so the target that weak draws fold in 5–15 years needs cost tuning (spec §5.6 costs are [CAL] placeholders).
- *Town popularity sinks.* Mean popularity fell to 16 after five years (target 35–75 for a competent promotion), with mean buzz −0.16. Two drivers:
  - Low stars: the ordinary-card median of 1.3★ is below buzz's 2.0★ break-even (I49).
  - Dirty and DQ finishes.
  - Popularity is very sensitive: +1.5 × buzz a week against 0.5% reversion gives an equilibrium of Pop ≈ 50 + 300 × buzz, so a steady buzz of −0.11 pins a town near 17.

### Step 7

**I55. Ratings live in `/dev`.** `dev/ratings.ts` (payoffs, Do Business, Longevity and the injury chance, Star Power, Promoter Loyalty, Prestige) beside `dev/development.ts`. The injury roll (`rollInjuriesModel`, two floats per wrestler per match on `longevity`) and the weekly Longevity update are now the default hooks.

**I56. End-of-week order in the tick (brief §3a).**
- End of week: heat → Star Power (frozen start-of-week values, O6) → development and payoffs (4 `development` draws per roster wrestler) → Affinity and cooperation memory → Do Business per match in match order, each followed by that match's blown-finish shock (§6.3's order) → estimates → buzz and popularity → Prestige → weekly settlement → fold check.
- Weekly drift: Longevity (`longevity`) → Promoter Loyalty (`development`) → Star Power decay (× 0.995) and the rolling nights count → Affinity drift (`relationship`).

**I57. Model additions.** Wrestlers carry `recentNights` (the last four completed weeks). The frozen week adds Constitution and nights in the last four weeks. The week summary adds Star Power changes per wrestler (before, gain, transfer, exposure, after) and Prestige before/after.

**I58. Test booker and long runs.** The test booker now fills with same-alignment pairs when opposite pairs run short (spec §7.2). Long test runs stop cleanly once retirements leave fewer than 8 active wrestlers, since talent arrivals come in step 10.

**I59. Benchmark.** A full 30-year world (1,560 weeks, test booker, real match model, draw, development and ratings, no retirements so the roster lasts) takes about 1.5 s warm from a bundled build on one worker (Node 22.23.5), in memory. The announcer's estimates are cached per wrestler per week. This is inside the 1–2 s target, but steps 8–10 add work, so an optimization pass before the step-13 harness is likely.

**I60. Calibration findings (not decisions; for the calibration report).**
- *Longevity budget.* Wrestlers under 30 lose about 4.2 Longevity a year, injuries included (spec budget ≈ 2.7/yr). Measured injury rate: 1.0 per 1,000 wrestler-matches.
- *Careers end fast without arrivals.* About 6 retirements per world over the 6–7 years runs lasted, ending when fewer than 8 wrestlers remained (talent flow is step 10).
- *Top Star Power concentration* (top-1 vs median of top-10) can't be measured yet: no world kept 10 wrestlers for 3 years without arrivals. Unavailable until step 10.
- *Occupancy* rises from 61% at launch to 67% after five years as stars build Star Power. *Town popularity* still sinks (mean 25 after five years; target 35–75).
- *No folds* in 24 worlds; profit about $5,500 a week at launch (I54).

### Step 8

**I61. The AI modules.** `ai/view.ts` builds what each AI may see (brief §3.9): the booker's view holds active roster wrestlers with name, alignment, Star Power and Do Business (public) and his estimated grades, plus wrestler pairs with his estimated heat Base B̂, the exponent E, B̂^E and the running program. The owner's view holds cash, price, archetype, his own grades, the payoff %, roster and pool wrestlers with his estimated Physicality, Storytelling and Persona, and the books (`World.history`, last 8 weeks). `ai/owner.ts` and `ai/booker.ts` are pure functions of their views; the booker also takes the `ai` stream.

**I62. Tick order.** Start of week: retirements → owner decisions (price, then at most one release or hire) → relationships for newcomers → the booker's view and cards → refusal checks → lock. Estimates are drawn on `belief` in a fixed order: the owner's (roster, then pool), the booker's (grades by wrestler, then heat Bases by pair key), then the announcer's during the nights. A new `ownerDecisions` hook (default `ownerPolicy`); `bookCards` and `chooseSubstitute` default to the greedy booker and `substituteByValue`; `FIXED_OWNER` (fixed price, no moves) is used by the O9 warm-up and the test fixtures. New events: `price_change`, `release`, `hire`. The week's books (`WeekRecord`: shows with card kind and lineup, outflow, net, pay per wrestler) are appended at the end of every week.

**I63. Pair estimates aren't refined.** The booker's heat-Base error is keyed by target `a&b`, so `EstimateBook.observe` (which counts matches per wrestler) never shrinks it: his B̂ error is fixed for the pair's life. Spec §1.6 doesn't say how pair estimates learn; left as is for M1a.

**I64. Tests.** `test/ai.test.ts`: three generated worlds run a year on the real AI with legal cards, 2–3 programs and books matching the ledger; monthly ±$0.25 repricing; determinism; AIView invariance: shifting every true Storytelling and Persona by −6 (or every true heat Base by +0.05) while compensating each estimator's persistent error gives identical cards, and the same shift without compensation visibly changes the booker's view; the booker's fallbacks; the owner's release choice and timing. Registry entries `ai.owner.price`, `ai.owner.budget` and `ai.booker` carry boundary cases. Stress probe: 40 worlds × 30 years with the real AI, no illegal card (one bug found and fixed: two running programs sharing a wrestler after a substitution).

**I65. Calibration findings (for the calibration report).**
- *Money piles up.* With the real owner, cash grows from $10k to $0.6–1.0M in 3 years and $1–2M by the time retirements end the run. No world folds; with D60, no owner ever releases anyone.
- *Quality.* The greedy booker's median match is about 2.0★ (1.4–3.2 by world), up from 1.32★ on the step-5 ordinary card.
- *Programs.* About 25 blowoffs a year (two per big show) and two or three segments a night.
- *Speed.* About 0.25 s per 3-year world with the real AI.

### Step 9

**I66. The modules.** `sim/refusal.ts` holds the §4.12–4.13 formulas (refusal logit, responses, double-cross, suspension, firing, make-it-right cost, precedent decay) as registry entries `match.refusal`, `match.refusal_response`, `match.double_cross`, `match.recovery`. `ai/backstage.ts` holds the owner's archetype policies (`ai.owner.refusal`, `ai.owner.recovery`). New hooks `refusalResponse` and `recoveryDecision`; `refusalCheck` now receives the wrestler's logit inputs and defaults to `rollRefusal`. The match model takes an optional forced finish choice for a called bluff (its normal draws still happen, so stream positions never depend on it).

**I67. Draws on `refusal` (O16), in order.** Each refusal check: 1 normal, 1 float. Pay: 1 float. Threaten: 1 float. A called bluff: 1 float when it's called (its night, O66), then 1 normal and 1 float the night it's decided. A suspension: 2 normals. Start-of-week checks run card by card (loop, then big), significant matches in card order.

**I68. Model additions.** `WrestlerState.suspendedWeeksLeft`; `Promotion.rosterPrecedent`; events `refusal`, `double_cross_decision`, `recovery`, `suspension`, `suspension_end` (and `release` with a reason); ledger accounts `refusal_payoff` (weekly, party = the refuser) and `make_it_right` (weekly, by town); the week summary carries the locked cards.

**I69. Tests.** `test/refusals.test.ts` forces every branch, as the brief requires: the four responses (change the finish; pay, both outcomes; threaten, both outcomes; call the bluff, both outcomes) and the recovery options (story angle, suspension, make it right vs declining, cut your losses, automatic damage control). Each asserts the proposed card, the refusal, the final legal card, the cost in cents and the persistent effects (precedent, Do Business, Promoter Loyalty, Affinity, popularity, suspension status), exactly where a control run isolates them. Stress probe: 24 worlds × up to 30 years with refusals forced common (R0 = 0, D0 = +1): 5,165 refusals, 2,501 called bluffs, 1,261 recoveries across all four archetypes, no errors.

**I70. Calibration findings (for the calibration report).**
- *Do Business climbs to 100.* The median goes from 69 at launch to 91 after 26 weeks, 97 after a year and 100 after three; nobody stays below 63. Cooperation at the finish is near-certain and counts 10× in §6.3, so the public record converges up. As a result, refusals are rare: 8 in 150 territory-years (0.05 a year; target "a few per year"), and DB < 40 never occurs after the first months. No double-cross occurred in 150 territory-years (target: one every 5–10 years). The refusal model itself matches the spec's illustrations (DB 70 at a big show 0.25%; DB 30, Ego 70: 3.2%). The fix belongs to the DB dynamics or the refusal intercept, in calibration (step 13).

### Step 10

**I71. The module.** `sim/talent.ts`: Poisson arrivals by inversion (`talent.arrivals`), prospect generation (§2.2–2.3 through the existing `generateCharacter` and `deriveWrestler`), the departure chance (`talent.departure`). New constants `ARRIVAL_SCHOOL_RATE` 0.30, `ARRIVAL_OTHER_RATE` 0.10, `UNSIGNED_WEEKS` 8, `DEPART_BASE` 0.002 (spec values). New statuses `prospect` and `unsigned`; wrestler fields `pendingDeparture` and `weeksUnbooked`; `World.talentPool` entries carry their arrival week; events `arrival`, `unsigned_expiry`, `departure`, `show_cancelled`; character IDs keep the `C0001` sequence (`characterId`).

**I72. Tests.** `test/talent.test.ts`: Poisson rates; rookie entry values by source (and boom share); unique names and IDs; the unsigned window (expires at the start of the ninth week, archived, estimates forgotten); a hire joining the roster with relationships to every employee; the real owner signing prospects; departures (end-of-week roll, next-week effect, retirement first); the unbooked streak with suspension; roster shortage (short legal card; cancelled shows; a short card with a full roster is still an error); 15 years of a generated world with no shortage week.

**I73. Calibration findings (for the calibration report).**
- *Survival.* 12 worlds × 30 years on the real AI: all survive, rosters hold at the owner's target (median 12; Expansionist 14; minimum 9), no shortage weeks. Cash reaches $3–5M.
- *Departures dominate careers.* 3.3 departures per territory-year against 0.5 retirements. The roster's Promoter Loyalty sits low (median 40, 10th percentile 25), and the departure chance doubles about every 10 points below 50. School recruits who do retire have a median career of 7 years (target 14–22; p90 13 vs ≥ 25). Many careers are censored or end in departure. The fix is in the Promoter Loyalty dynamics (§6.6) or DEPART_BASE.
- *The pool turns over.* 82% of arrivals leave unsigned: the owner signs only to fill the roster target.
- *Booms.* "Other" recruits often hold top-quartile Star Power by year 30 (target: about 15% of signed "other" recruits reach the top quartile; measured in step 13).
- *Speed.* 3.5 s per 30-year world on the real AI, flat over time (about 115 ms a year). Over the 1–2 s target; the optimization pass before the step-13 harness remains.

### Step 11

**I74. The module.** `score/method-b.ts`: `methodB` (registry entry `score.method_b`, with the brief's two cases), `scoreFloor` and `scoreboard` (every character's series and score from the world's year records). The tick keeps `World.yearToDate` (opening cash, weeks, the announcer's and each wrestler's running sums, weeks each wrestler ended on the roster) and appends a `YearRecord` to `World.years` at week 52 or a fold, with a `year_end` event carrying the staff scores so far; the week summary carries `yearEnd`. New constants `SCORE_FLOOR_PROFIT`, `SCORE_FLOOR_PRESTIGE`, `SCORE_FLOOR_ANNOUNCER`, `SCORE_FLOOR_WRESTLER`.

**I75. Tests.** `test/scoring.test.ts`: the formula (the brief's 100 → 200 → 200 = 100% and 100 → 100 → 200 = 50%, floors, negative baselines); year records written only at week 52, with profit, Prestige, the announcer's and wrestlers' sums checked against the events; full-year membership; the scoreboard against hand-computed Method B; determinism; a mid-year start (not counted) and a fold (counted for staff).

**I76. Calibration findings (for the calibration report).**
- *Scores by role* (12 worlds × 30 years): owner median −53% (p10 −60%, p90 −45%); booker +99% (+51% to +185%); announcer −62%; wrestlers +36% (−28% to +113%, 600 scored careers). The owner and announcer figures reflect the year-1 peak (D78), not skill.

### Step 12

No step-12 item changes simulation outcomes, so none needed a designer decision (brief §9 two-tier rule).

**I77. Commands.** `pnpm sim run` (`--seed N` or `--seeds 1-10,15`, `--years` default 30, `--mode full|summary`, default full for one seed and summary for several, `--out` default `out/`) and `pnpm sim replay --dir <run> --week W`. Code: `packages/cli/src/{sim,run,replay,outputs}.ts`.

**I78. Output contents.**
- `shows.csv`: one row per show, from the night summaries plus each show event's kind and capacity.
- `matches.csv`: one row per match, from the match events. These now carry the card, slot, the booking (winner, finish, minutes, blowoff), the allocation shares, per-phase choices (`CDCC`) and the booth's calls (`S`/`C`).
- `characters.csv`: weekly, every live wrestler (roster and pool), with true grades, floors and ceilings, ratings, and each observer's current estimate of Physicality, Storytelling and Persona (blank before he has judged him).
- `relationships.csv`: weekly, every pair of current employees.
- `refusals.csv`: one row per refusal check, joined with the response, the bluff's decision night and outcome, and any recovery.
- `ledger.csv` and `events.jsonl`: everything.
- `summary.json`: identity, horizon, status and fold week, archetype and staff, final cash, event counts, year records, the scoreboard, and the world fingerprints.
- Summary mode writes `summary.json` per seed and `harness.csv` (step 13 adds the calibration metrics).

**I79. Run identity and determinism.** Every file records the identity (a `#` header line in CSVs, a `run_identity` first line in JSONL, `identity` in JSON). Outputs are byte-identical for the same identity (tested). Timings live only in `benchmark.json`.

**I80. Replay.** `summary.json` records a world fingerprint (SHA-256 of the world's JSON; the engine's `worldHash`, computed in the CLI with Node's native SHA-256, which is about 1 s faster per 30-year run) at every year end and at the end. Replay regenerates the world from the identity, ticks to week W, checks every fingerprint on the way, and compares week W's events line for line with `events.jsonl` when present. A run made with another engine version, ruleset, scenario or constants hash is refused. Tested: a reproduced week, the final week, a tampered recording, mismatched constants, an out-of-range week.

**I81. Sizes and speed** (one worker, Node 22, this container). A full trace is about 3 MB per simulated year (5 years: 16 MB in 1.3 s). Summary mode is about 3.9 s per 30-year world. The optimization pass comes before the step-13 harness.

### Step 13

**I82. Optimization pass.** Profiling (bundled build, line-level) showed three quarters of a world's time in the tick's own bookkeeping, spread over many lines at about 1% each. Two outcome-neutral changes went in, verified identical to the cent:
- World estimates are a key-sorted array (`World.estimates: EstimateEntry[]`, looked up with `estimateIndex`) instead of an object with 240 string keys rebuilt each week. The next week's book starts from a memoized Map.
- Relationships of people who left the territory move to `World.pastRelationships` (O75's rule extended to pairs).

Gains were small: about 2.8–3.0 s per 30-year world on one worker (bundled), 3.5–3.9 s under tsx, against the 1–2 s target. A 2× gain needs a structural change (mutable working state instead of copy-and-freeze every week). It's left for later; the harness meets its own target (100 seeds × 30 years in about 2 minutes on 4 workers).

**I83. The harness.** `pnpm sim harness --seeds 1-100 [--years 30] [--workers N] [--fixed-price-seeds 1-20] [--rerun KEY=VALUE …] [--rerun-seeds 1-20] [--out out/harness]`. It runs on worker threads (`packages/cli/src/harness*.ts`) in summary mode and writes `harness.csv`, `observations.jsonl`, `metrics.json`, `calibration-report.md` and `benchmark.json`.
- `packages/harness/src/collect.ts` gathers each run's raw observations (counts, lists, year-end series) from tick results.
- `aggregate.ts` pools them into every §11.2 measure with counts, denominators and a status.
- `report.ts` and `diagnosis.ts` render the report, with diagnoses written from the measured values.
- Controlled reruns change one constant on the same seeds and are tabulated against the baseline. Fixed-price runs reprice never but hire and release as usual.

**I84. Tests.** `packages/harness/test/harness.test.ts`: Kaplan–Meier, collector counts against the events, coverage of every §11.2 measure (each reported or unavailable with a reason), the report's sections, determinism. `regression.test.ts`: the fixed regression seed set (1, 2, 3, 5, 8, 13, 21, 34, 55, 89) to 30 years, horizon or valid fold, cash reconciled to the cent. `packages/cli/test/cli.test.ts`: a parallel harness run end to end.

**I85. The calibration report** is committed at `docs/CALIBRATION-REPORT.md` (100 seeds × 30 years, 20 fixed-price runs, controlled reruns of `DEPART_BASE` 0.002 → 0.0005 and `REFUSAL_R0` −6 → −4 on 20 seeds). Its diagnosis section lists candidate drivers with evidence for every miss.

**I86. The year-1 peak is not fixed in this step.** D78/O76 put the fix in the starting world. "Typical" can only be defined once the steady state is tuned (popularity, stars, careers and money all miss), so it is the first item of the tuning phase.

### Fixes found during tuning

**I87. Infinite loop in debut alignments for rosters of 1 or 3** (found 2026-11-28 during the money experiments).
- *Cause:* `assignDebutAlignments` (§7.3, O29) holds the roster within 40–60% faces as a face count in [ceil(0.4n), floor(0.6n)]. For n = 1 or 3 that range is empty (n = 3: [2, 1]), so the balancing loop flipped an arrival back and forth forever. A run hung inside a single tick (costs ×6, seed 40, week 181: a 2-wrestler roster plus one arrival).
- *Why it hadn't shown:* rosters never fell below 8 before.
- *Fix:* when the band is empty, hold the roster as close to 50/50 as possible (floor(n/2) to ceil(n/2) faces). The loop is also guarded to at most one flip per candidate.
- *Effect:* changes only cases that previously hung; every other world is identical. Regression cases added to `ai.announcer.debut_alignment`.
- *Policy gap it exposed:* a losing owner can release down to 8 wrestlers and then, because he hires only when forecast cash exceeds his buffer (O58), let departures and retirements thin the roster to 2. This is raised with the money tuning.


### Codex review of M1a (2026-11-28)

An external review (Codex) of steps 2–13 and T1–T5 reported three high and four medium findings. Each one was reproduced first. Each fix has a regression test that fails on the old code and passes on the new: `packages/engine/test/review-m1a.test.ts`, plus new cases in `packages/harness/test/harness.test.ts` and `packages/cli/test/cli.test.ts`. Three of the fixes change seeded outcomes, so `ENGINE_VERSION` goes to 0.3.0 and the calibration report was regenerated (I95).

**I88. A world reloaded from JSON now evolves identically** (Codex #1, high).
- *Cause:* `EstimateBook.snapshot()` sorted its output, but it cached the next week's Map in the book's own insertion order. A world rebuilt from the snapshot, for example after a save and reload, iterated estimates in sorted order instead. That gave the same week but a different float order later on, so a reloaded world could drift from the original.
- *Fix:* the memo now holds a Map built from the sorted snapshot, which is exactly what a reloaded book holds.
- *Test:* seed 7, weeks 2–12, from the original and from a JSON round-trip every week. Events, ledger and world hash are equal.

**I89. An unsuccessful substitution no longer uses up a spare** (Codex #2, high).
- *Cause:* `effectiveCard` committed the first slot's substitute before it knew whether the second slot could be filled. When the second slot failed, the match was dropped, but the spare stayed taken, so a second match that the spare could have saved was dropped as well.
- *Fix:* substitutes are provisional until both slots fill. A dropped match also frees its fit wrestlers, so they can stand in elsewhere that night.
- *Test:* nine wrestlers, four matches. Monday injuries knock out the opener and one wrestler of the second match. Only the opener is dropped; the second match runs with the spare, Tuesday to Friday.

**I90. The report's identity is checked, and its claims come from the data** (Codex #3, high).
- *Cause:* the committed report was copied before the last `SCORE_FLOOR_*` change, so its constants hash wasn't the shipped one. Its diagnosis also carried hand-written numbers and wording from before tuning ("collapses to 0", retainers $15, "nobody folds"). Sections fired on any miss in a group: the fixed-price occupancy miss printed the popularity-collapse section.
- *Fix:*
  - `diagnosis.ts` is rewritten. Every number is computed from the measures, the evidence series, the constants the run used or the controlled reruns.
  - Each section fires only on its own measures and says which side of the target the miss is on. Banded measures now carry `bounds`.
  - Reruns are cited automatically wherever they bear on a missing measure; otherwise the section says "Untested".
  - The report prints the full constants hash. `pnpm check:docs` rejects a `docs/CALIBRATION-REPORT.md` whose engine, ruleset or constants hash differs from what ships.

**I91. The elite cut is exactly the top tenth, and concentration needs both conditions** (Codex #4, medium).
- *Elite:* a percentile threshold admitted every seed tied at the cut. Now the seeds are ranked by pre-show Prestige with the lower seed winning ties, and exactly max(1, round(n/10)) are elite (O82).
- *Concentration:* it used to meet on the 5★ rate alone. It now needs the rate in 5–15% **and** an undercard at least 0.5★ below the same promotions' unconcentrated big shows. With no such show to compare against, the verdict is unavailable.
- *Tests:* synthetic aggregates for ties, a flat undercard, a large drop, an out-of-band rate and no comparison.
- *Follow-up (not done):* Codex suggested a cleaner experiment: the same card booked twice, once with the default allocation and once concentrated, which removes the selection effect of comparing different shows. Carried forward in I96.

**I92. The veteran warm-up books a legal card from a lopsided roster** (Codex #5, medium).
- *Cause:* `measureTypicalWeeklyGain` paired only opposite alignments. With a roster such as seed 32 at 10 wrestlers, it booked fewer matches than `MIN_CARD_MATCHES` and generation threw in warm-up week 4.
- *Fix:* after the face–heel pairs, the remaining wrestlers are paired by rank (the same-alignment fallback, §4.6), up to `MAX_CARD_MATCHES`.
- *Effect:* it also changes the starting world of seeds whose warm-up roster becomes lopsided after departures: 5 of seeds 1–60 (8, 10, 11, 35, 57).

**I93. Replay distinguishes verified from reconstructed** (Codex #6, medium).
- `sim run` now records two extra things:
  - a 64-bit `closingDigest` of the live state at the close of every week, in `summary.json` `weekDigests`. It covers the calendar, RNG streams, counters, towns, promotion, roster and pool wrestlers, estimates, relationships, books and the archive lengths. It costs about 0.7 s per 30-year run; a full world hash every week would cost about 8 s.
  - `runtime.json`, with the Node, V8, platform and arch. Like `benchmark.json`, it is outside the byte-identical set.
- `sim replay` checks every week's digest up to W, as well as the year-end fingerprints and week W's events. It writes the reconstructed closing world (`replay-week-W-world.json`) and a manifest (`replay-week-W.json`).
- It reports each item as *verified* (compared and equal) or *reconstructed* (nothing recorded to compare against, e.g. events in a summary-mode run). It warns when the recording's runtime differs.
- It no longer prints "identical" for things it didn't compare.

**I94. A pending retirement takes no departure draw** (Codex #7, medium).
- *Cause:* O71 says a retiring wrestler doesn't depart, and the code skipped the departure, but it still drew the departure float. That shifted the talent stream for everything after it.
- *Fix:* the loop skips pending retirements before drawing.
- *Test:* a forced retirement leaves the talent stream exactly one float behind the control.

**I95. Recalibration on engine 0.3.0.** 100 seeds × 30 years, 20 fixed-price runs, reruns of `DEPART_BASE` 0.0005 and `REFUSAL_R0` −4.5 on 20 seeds; report regenerated in `docs/CALIBRATION-REPORT.md` and now checked against the shipped constants.
- *Same verdicts:* 18 meet, 5 miss, 5 reported, 1 unavailable, the same measures as before the fixes.
- *Misses:* elite perfect cards 0 / 260, career p90 22.8 years, "other" recruits 28.6%, fixed-price occupancy 83.6%, no weak-owner folds.
- *Small moves:* 5★ territory-wide 281 → 70 matches (0.006% → 0.001%), ≥ 4★ 3.57% → 3.24%, refusals 1.25 → 1.17 a year, double-crosses 0.194 → 0.164 a year, career median 16.2 → 15.9 years.
- *Concentration:* the rate is now 1 of 19 concentrated big shows (5.3%), with an undercard −0.27★. It is still unavailable (fewer than 20 shows) and would miss on the undercard condition.
- No constant changed; tuning resumes from this baseline.

**I96. Review notes carried forward (not fixed here).**
- *The 5★ ceiling (T3).* Codex notes that T3's star curve puts 5★ at M_out ≈ 1.656 (12 displayed 5★ in 933,594 matches in its sample). It suggests checking ordinary cards, concentrated mains and prepared elite tentpoles on fixed inputs before tuning further. This bears on the perfect-card and concentration misses and is a designer item for the next tuning round.
- *Performance.* Codex suggests separating active state from append-only history, and indexing match contributions once rather than re-deriving them, as the structural change behind I82's "mutable working state". Logged for the optimization pass.
- *Concentration experiment.* The same-card, two-allocation comparison suggested under I91.
- *Hidden-grade leaks.* Codex found none.

### The Codex design audit (2026-11-28)

**I97. Disclosed facts (O88).**
- `SimEvent` gains `townId` and `showId` (`W<week>-<day>`), filled by the tick's `emit` from that week's night plan. Start- and end-of-week events carry neither.
- `sim/disclosure.ts` holds one policy per event type (a `Record<EventType, …>`, so a new event type can't compile without one). `discloseFacts(events)` is pure. `TickResult.facts` carries the week's facts, and a full trace writes `facts.jsonl` beside `events.jsonl`.
- Fact content is picked key by key, never copied from the payload. Hidden grades and relations, probabilities, private choices, model internals (appeal, demand), Prestige and the Method B scores never appear.
- A match gives a public, in-character result (no booked finish, no stars). When someone broke the finish, the office also gets a `finish_deviation` (booked vs actual, the offenders). `blown_finish` adds nothing, so the incident is reported once. An injury tells the crowd someone was hurt and the office that he's out; the severity stays hidden.
- `factReaches(fact, who)` is the first, simplest reach rule (public: everyone; office: the office and the witnesses; involved: the witnesses). Channels will refine reach and timing (backlog item 7).
- *Tests:* `test/disclosure.test.ts`. Four years of seed 7 with every event type the AI produces: every fact traces to its event, time and place; no fact carries a truth key; silent events stay silent; public match facts never hold the booked finish; deviations appear exactly when someone broke a finish; disclosure is deterministic. Plus a forced injury and the reach rule.
- *Effect:* outcomes are unchanged (same seeds, same gates, same careers). The outputs differ (new event fields, `facts.jsonl`) and the identity changes, so `ENGINE_VERSION` goes to 0.4.0 and the calibration report is regenerated with identical measures.

**I98. A report fix found while regenerating it.** The engine 0.3.0 report on `main` said the career 90th percentile was "too long"; it is too short (22.8 years against ≥ 25).
- *Cause:* that report was re-rendered from `metrics.json`, and JSON writes the "no upper limit" bound (`Infinity`) as `null`, which the direction test then compared against.
- *Fix:* `bounds.hi` is `null` for no upper limit, in code as well as in JSON.
- *Test:* a JSON round-trip test. A re-render from `metrics.json` is now byte-identical to the harness's own report.
- The engine 0.4.0 report is otherwise identical to 0.3.0's: the same measures, diagnosis and reruns, as I97 expected.

### The owner prototype's three-channel incident (2026-11-28)

**I99. Building it (O91–O94).**
- *Engine:*
  - `info/contacts.ts`: offices, ties, `contactAccount`, `bookerFinding` and the unjust-firing rule, each a registry entry with boundary cases.
  - `info/channels.ts`: `CHANNELS` as data, `routeFacts` and `InboxItem` (with `deliveredPhase`).
  - `World.contacts`, `World.inbox` (8 weeks after delivery, longer while the incident is open) and `World.pendingRecoveries`.
  - The tick queues broken finishes on the night, places the outside calls at the start of the end of the week, and decides recoveries at the start of the next week (a finding first if one was asked for). It rebuilds the owner's view afterwards; his estimates are memoized, so no new draws.
- *New events, each with a disclosure policy (O88):* `contact_call` (involved: the owner only; the honesty and stake are hidden), `recovery_deferred`, `booker_finding` (whether it was right is hidden) and `locker_room_reaction` (the size of the loyalty dip is hidden).
- *The record before the incident:* found while testing. A reliable wrestler's −35 shock for breaking the finish dropped him below the line before the owner decided, so the truth was being judged after the incident. Each pending incident now stores the offenders' Do Business from the start of that week (`record`). The band, the call, the finding and the locker room all use it, as O69 used the start-of-week value.
- *Prose:* `@payoff/media` (pure, ESLint purity rules): the paper in character (its name derived from the town), the booker's memos, and the phone slip.
- *CLI:* `pnpm sim incident [--seed N] [--week W] [--choose …] [--then …]`. It runs to week W and forces a no contest on the first Monday match whose booked loser has an outside past. It shows the desk, takes the decision (flags, a terminal prompt, or the AI owner) and ends with the consequences and a labelled truth panel.
- *Tests:*
  - `engine/test/incident.test.ts`: the three channels and their timing, who hears the call, the Old-Schooler verifying and then acting on the finding, O69 behaviour without a call, the player's inbox equal to the AI's, unjust and just firings, and a save/reload mid-incident.
  - `refusals.test.ts`'s recovery cases are rewritten for the next-week timing.
  - `media/test/media.test.ts` checks each voice.
  - A `sim incident` CLI test checks determinism, and that the record's number and the caller's honesty appear only in the truth panel.
- *Effect:* outcomes change for runs with broken finishes (about 0.2 a territory-year), and for those only:
  - the decision is a week later;
  - the offender works the rest of the incident week;
  - the Old-Schooler verifies some calls;
  - unjust firings dip loyalty.
  The `info` stream leaves every other stream unchanged. `ENGINE_VERSION` goes to 0.5.0 and the report is regenerated (I100).

**I100. Recalibration on engine 0.5.0.** 100 seeds × 30 years, as before.
- *Same verdicts:* 18 meet, 5 miss, the same measures.
- *Small shifts, consistent with a change that only touches runs with broken finishes:*
  - ≥ 4★ 3.24% → 3.61%;
  - 5★ territory-wide 0.001% → 0.008% (0.2.0 read 0.006%);
  - career median 15.9 → 16.5 years, p90 22.8 → 22.6;
  - "other" recruits 28.6% → 29.2%;
  - double-crosses 0.164 → 0.170 a year.
- *Why they move at all:* a decision taken a week later, and an offender who works the rest of his week, send a run down a different path from that point. The 5★ count is small enough to swing with that.
- No constant changed.

### The owner-prototype review (Codex, 2026-11-28)

Codex reviewed engine 0.5.0: type checks, lint, 733 tests, docs; seeds 3 and 7 with other seeds and weeks sampled; replay of the five-year trace; the 100-seed baseline and 20 fixed-price runs. It found two P1 and three P2 issues, made design points on verification, and listed four groups of regression tests. Each finding was reproduced first.

**I101. The fixes.**
- *P1, a decision could resolve the wrong case.* `sim incident --seed 3 --week 162 --choose right` named Gus Pruitt (a natural Friday case), asked about Sam Wade (the forced Monday case, so the band read "undefined"), and applied the answer to both.
  - Decision requests now carry the case's `id`, `phase` and `week` (O97). The CLI answers only its own case, by ID, and leaves the AI owner to answer any other.
  - It shows only that case's items and effects, takes the headline's night from the case, reports a fold instead of crashing, and keeps exact modifiers (popularity ±) for the truth panel.
  - Release and suspension events carry the case ID.
- *P1, the prose invented evidence:* a packed hall, a promised rematch, "did every job I asked", "two of them won't work with him". `@payoff/media` now renders exactly the claim each item holds:
  - the paper: the result and the referee stopping it;
  - the call: "Says X is trouble" or "a reliable hand", attributed;
  - the finding: "My read: …".
  It uses the names as published (`InboxItem.names`) and a small `Directory` for towns and offices. There is one renderer per claim the channels carry, and anything else throws.
- *P2, sanctions and lifecycle:*
  - Overlapping suspensions keep the later return date (the event carries `returnWeek`).
  - Only active offenders count against the card's depth.
  - An offender who leaves closes the personnel side while the town is still answered.
  - A fold emits `case_closed`.
- *P2, recipients:* facts carry `roles`, `recipients` and `basis`, and `factReaches` and `routeFacts` enforce them (a private fact with the wrong recipient no longer routes). Witnesses and the speaker are separate. Attendance reaches the public as `announcedAttendance`. Items get their own delivery ID (`I<fact>@<recipient>`), a numeric `seq`, occurrence, publication and delivery times, `correctsRef` (reserved) and `recipient`. The stored inbox is sorted by delivery.
- *P2, the information boundary:* the request the AI owner gets is the player's, with roster availability. The dressing room's reaction no longer reveals the verdict (O96).
- *Verification (D93, O95):* the truth is the hidden disposition, and the owner multiplies evidence odds. The Old-Schooler verifies only when a finding could change his call. In the case Codex measured (Do Business 70, a hostile call, a grade-50 booker), he now fires only if the call and the finding both say unreliable.
- *Tests:*
  - `engine/test/incident.test.ts`, rewritten in Codex's four groups:
    - identity and lifecycle: two cases due at once, a new case during a verification, repeat sanctions, a retirement, a fold;
    - evidence and consequences;
    - order and retention: delivery order, a Saturday paper arriving Monday, both sides of the eight-week cutoff with an open case;
    - streams and replay: a tied offender changes only `info`; asking advances no stream; a finding draws one float; save and reload after the request.
  - `disclosure.test.ts`: roles, recipients, the wrong recipient, and basis.
  - `media.test.ts`: renderers against minimal items, with an invented-detail check.
  - `cli.test.ts`: the seed 3 reproduction, the verify-then-fire case's identity, request parity between player and AI, and a fold.

**I102. The paired comparison (Codex: before tuning the 5★ ceiling).** 40 seeds, engine 0.4.0 against 0.5.0, week by week, with events compared without the new fields and event types.
- *Unrelated weeks are untouched:* 38 of 40 seeds are identical every week until their first broken finish, and 5★ counts before it are equal in every seed.
- *Where the extra 5★ come from:* a few changed rosters, not a broad shift. 113 of them come from 6 seeds, 97 from three; seed 9 alone adds 62.
- *Seeds 5 and 7 differed from week 1.* Each had a broken finish inside the O9 warm-up, whose handling changed in 0.5.0, so the measured typical gain (2.961 → 2.951 for seed 5) and every veteran's starting Star Power moved. The warm-up is a measurement of an ordinary week, so it now runs without refusals (O97).

**I103. Recalibration on engine 0.6.0.** 100 seeds × 30 years, as before.
- *Same verdicts:* 18 meet, 5 miss.
- *Small shifts:* 5★ territory-wide 0.008% → 0.003%; ≥ 4★ 3.61% → 3.54%; "other" recruits 29.2% → 28.0%; refusals 1.18 → 1.16 a year; double-crosses 0.170 → 0.166.
- *Why they move:* the refusal-free warm-up changes the starting world of seeds that had a warm-up incident, and the new evidence rule changes some Old-Schooler decisions. I102 showed that such changes move the 5★ count through a few seeds.
- No constant changed.

**I104. Recalibration on engine 0.7.0 (the tentpole peak, O98).** 100 seeds × 30 years: 19 measures meet, 5 miss.
- *Peak:* a 5★ match at 67 of 260 elite tentpoles (**25.8%**, target 20–35%: meets).
- *Ordinary tentpoles:* 141 of 2,340 (**6.0%**, target under 5%: a narrow miss the 20-seed experiment, at 4%, didn't show).
- *Perfect cards:* 3 of 260 elite tentpoles (1.2%, reported) and 4 of 2,340 ordinary ones (0.2%, under 2%: meets).
- *Ordinary cards barely move:* ≥ 4★ 3.54% → 3.68%; 5★ territory-wide 0.003% → 0.016% (749 matches).
- *Correction (Codex 0.7.0 review):* those 749 were **not** nearly all at tentpoles. Codex's rerun found 218 at tentpoles, 500 on loop cards and 31 at other big shows. Four seeds supplied 426 of the 531 outside tentpoles (seed 23 alone: 215, of which 192 were on the loop and 7 at tentpoles). The report now breaks 5★ matches down by card kind and lists the top seeds (I105).
- *Side effects of saving programs for December:* the feud-length p90 rose from 9 to 13 weeks (median unchanged at 8); refusals in the DB < 40 band rose to 261 checks (from 130). Popularity, money and occupancy hold; career p90 22.6 → 22.1 years.
- *Open:* the ordinary-tentpole miss. Options for the designer: an occasion of ×1.25, a lift that scales with Prestige so small promotions' big nights are smaller, or a 6–8% target.

### The tentpole review (Codex, 2026-11-28)

Codex reviewed engine 0.7.0: 764 tests, both incident reproductions, the 20- and 100-seed batches, and 20-seed occasion controls. It confirmed T6's cutoff and the direction of its diagnosis, and found that the December booking weakened the very matches the tentpole showcases.

**I105. The fixes** (engine 0.9.0; override O100).
- *Saving feuds for December* (P2). The 0.7.0 booker admitted an overdue feud to an October or November big show, withheld its blowoff, then dropped it the following loop week once it was past MAX_RUN. In seed 1, `C0013|C0017` was held at week 47 and ended apart at week 48, 12 weeks old. Only 131 of 243 held feuds got a December blowoff. The loop also lost their promos.
  - The booker now saves at most `TENTPOLE_SAVED_FEUDS` (2) of the hottest feuds that can reach the tentpole without going stale (program weeks at the tentpole ≤ MAX_RUN), and every other due feud blows off on schedule.
  - Saved feuds keep their promos. In practice saving happens in November: no feud due in October can reach December within MAX_RUN.
- *Stamina-aware lengths* (P2). Big-show matches were booked at t_opt + 5 (+3 for a main-event blowoff, 28 minutes), past most pairs' stamina: 46 of 47 tentpole main-event blowoffs in Codex's sample. In seed 5, week 415, the time factor was 0.574. Every match is now booked at most ⌊10 + 25 × mean *estimated* Physicality/100⌋ minutes.
- *Where the 5★ matches are* (P2): I104 corrected. The harness records 5★ matches by card kind and the top seeds by 5★ outside tentpoles.
- *The peak and concentration* (P2):
  - The report keeps D95's target (a 5★ match anywhere on an elite tentpole card) and publishes the main-event rate beside it (`tentpole_five_main`).
  - The concentration measure is unavailable in live runs under O98, with a note: its few ≥ 80%-focus shows are exceptions (a headliner dropping out) set against ordinary big shows, so it needs a paired same-card experiment.
- *The CLI* (P2): requests carry their legal actions (`legal`), and `checkRecoveryPlan` refuses illegal or conflicting plans. The CLI checks before rerunning the week, asks again, and stops with a reason (exit 2) if a scripted choice is refused. `verify+fire` and `suspend:9` are refused. The outcome is rendered from the case's disclosed facts: a firing satisfies the town without promising a return show, which is what the engine applies.
- *Timestamps* (P3): events carry their phase in the week (`start_of_week`, `night`, `end_of_week`). A paper is published the morning it's printed, so a Saturday result is published and delivered Monday. A fold's case closure happens, and arrives, at the end of that week.
- *The October–December build in the report:* blowoffs, promos, clean finishes in program matches and running programs' heat, by calendar month, per territory-year.
- *Tests:*
  - `engine/test/tentpole.test.ts`: real feuds carried through weeks 43–51, MAX_RUN, the latest November start, three due feuds with two saved, the 50/50 split and a headliner drop, and lengths within stamina.
  - `match.test.ts`: the "perfectly prepared tentpole" fixture now runs as a tentpole and must reach the spec's perfect-card rate (it gives 100% with grade-90 workers), and the same match as a loop and a tentpole differs by exactly the occasion, with individual performance unchanged.
  - `harness.test.ts`: a 5★ semi only, a 5★ main only, and both.
  - `incident.test.ts` and `cli.test.ts`: legal actions and refused commands.
- *Carried forward, not changed:*
  - The trouble score (O95) is refusal risk *in this promotion*. It includes Promoter Loyalty to the current owner, so it is a poor verdict on what an outside office saw. O89's dated examples would let the player tell the difference.
  - With 13 neutral wrestlers, O96's memo still appears about 94% of the time after a truly reliable firing and 6% otherwise: strong evidence, though no longer proof.
  - Codex's suggestion to choose two disjoint flagship pairs for the tentpole by estimated quality and feud build is the next experiment. The event budget (D97) follows.

**I106. Recalibration on engine 0.9.0 (the December booking fixes, O100).** 100 seeds × 30 years: 18 meet, 6 miss.
- *The booking now delivers the tentpole, and the ×1.3 lift (O98) overshoots*, as Codex predicted ("fix the booking before retuning the lift"):
  - a 5★ match at 99 of 260 elite tentpoles (**38.1%**, target 20–35%) and 413 of 2,340 ordinary ones (**17.6%**, target under 5%);
  - 5★ main events: 31.5% elite, 13.7% ordinary;
  - perfect cards: 3.5% elite (9), 1.2% ordinary (27, under 2%: meets).
- *Cause:* stamina-aware lengths. Main-event blowoffs are no longer booked past the workers' stamina, so the same ×1.3 lift now lands on matches that keep their full time factor.
- *Not retuned here:* the lift is to be replaced by the designer's event budget (D97), whose design is pending (interview questions A1–A6). Until then O98's ×1.3 stands and the two peak measures miss on the high side.
- *Where the 5★ matches are:* 594 on loop cards, 44 at other big shows, 595 at tentpoles. Seed 59 alone produced 414 of the 638 outside tentpoles, from a red-hot loop feud. That is the crowd-fatigue question (interview B3).
- *Other moves:*
  - ordinary ≥ 4★ 3.68% → 3.20% (big-show lengths now capped by stamina);
  - the feud-length p90 is back to 9 weeks (from 13), since saved feuds no longer overstay;
  - "other" recruits 29.5% → 31.3%;
  - occupancy, money and refusals hold.

**I107. Recalibration on engine 0.10.0 (the calibration misses, O101–O102 as softened by D108).** 100 seeds × 30 years: 22 meet, 1 misses.
- *Now meeting:* the career p90 (25.8 years; median 17.4), "other" recruits (16.3%), ordinary ≥ 4★ (2.24%), owner-priced occupancy (67.7% mature, 79.4% at launch), competent survival (57/61), weak owners folding (17 of 39, all between years 3 and 22; none in the first two years), and the elite tentpole peak (31.0%).
- *Still missing:* the ordinary tentpole peak, 11.2% against < 5%. The flat ×1.3 occasion lift serves every promotion alike; the event budget (D98) replaces it.
- *Note:* 2531 territory-years rather than 3000, because folded promotions stop.

**I108. Recalibration on engine 0.11.0 (the December event budget and promotion reputation, O103).** 100 seeds × 30 years: 23 meet, 0 miss.
- *The peak:* a 5★ match at 15.3% of elite tentpoles (target 10–25%, D111) and 4.7% of ordinary ones (under 5%). With no AI budget it nearly vanishes (0.9% elite in T9), so the event budget now makes the peak.
- *Budgets:* committed in 90.6% of years; median $9,188 (p90 $31,026); by archetype, the median Showman spends $18,906, the Money Man $6,305.
- *Reputation:* year-end median 50 (p10 44, p90 54), the same in the tentpole town.
- *Unchanged:* careers (median 17.9, p90 25.7), competent survival (58/61), weak folds (16 of 39), and the rest.
- *Code:* `econ/event.ts` (the production lift, the build weeks' buzz, promise vs delivery), `ai/owner.ts` (`eventBudgetPolicy`), the tick (commitment and payment, the frozen budget, each show's promise, the towns' reputation), and the draw (trust and the reputation demand multiplier). New ledger account and event `event_budget` (an office fact). Harness: `reputation` and `event_budget`, both reported.

**I109. The 0.11.0 review fixes, and recalibration on engine 0.12.0 (O104, D112).** 100 seeds × 30 years: 23 meet, 0 miss.
- *Code:*
  - `sim/tick.ts`: the promise is made from the locked card, credited by replacement, and a cancellation is penalized; the books mark one-time spending; the promotion remembers its last tentpole.
  - `ai/owner.ts`: recurring forecasts, the two-tier floor, and the sellout rule.
  - `econ/settlement.ts`: the 75% cap on the talent's share of the gate.
  - `econ/town.ts`: one buzz clamp.
  - `harness/src/aging.ts`: the controlled aging test.
  - `harness/src/aggregate.ts`: careers, weak-owner fold timing, adoption by years that reached week 40, and promise gaps.
  - `disclosure.test.ts`: broken finishes are forced in weeks 30, 90 and 150 instead of found by seed hunting.
  - New tests: promises on a changed card (substitution, drop, cancellation, exact reputation deltas), the night share and occasion only at this year's tentpole, a duplicate commitment, the build window by `TENTPOLE_BUILD_MONTHS`, and the week-41 roster regression.
- *The production scale became $10,000 (T10).* The first 0.12.0 run put the ordinary peak at 7.0%: owners whose tentpole sells out moved their ad money to production. A 100-seed retune: ceiling ×1.25 left ordinary at 5.2%; scale $10k met every target; scale $14k dropped elite to 7.4%; leaving the sellout savings unspent also met every target. Chose $10k, which keeps the designer's sellout rule.
- *Results (seeds 1–100):*
  - Peak: elite 18.1% (39 of 216), ordinary 4.8% (94 of 1,972).
  - Careers (controlled aging test): median 19.6 years, p90 27.8. Live careers: 2.8 years to any exit, 11% retired by 25 years.
  - Weak owners: 15 of 39 fold, none in years 1–2, 35.9% in years 3–15. Competent owners: 57 of 61 survive.
  - Budgets: 89.6% of years that reached week 40, median $8,871, every prepaid tentpole ran.
  - Reputation: median 51 (p10 44). Promise gaps: shows beat their promise by 0.1–0.2★ on average, with about a third falling short.
- *Fresh seeds 101–200 (Codex's stability check):* 22 meet, 1 miss. Elite 17.8% and ordinary 4.1% agree with seeds 1–100. The miss is the new launch floor: 4 of 37 weak owners folded in years 1–2 (10.8% against ≤ 10%; 3 would pass), within sampling noise. Weak owners fold more on these seeds overall (23 of 37; 45.9% in years 3–15, still in range).

**I110. The playable owner review fixes, and recalibration on engine 0.13.0 (D114).** 100 seeds × 30 years: 23 meet, 0 miss.
- *Code:*
  - `sim/errors.ts`: `DecisionRejected`, thrown by the tick's checks on the owner's decisions, the cards, refusal answers and recovery plans.
  - `play/session.ts`: returns `invalid` with the decision's own key, and `error` for anything else.
  - `sim/tick.ts`: the blowoff rule in card validation, and substitutes no longer inherit a blowoff.
  - `ai/advice.ts`: the booker's advice from public information.
  - `ai/view.ts`: names on the owner's roster and pool entries.
  - `packages/web`: `report.ts` (the week report and critic, tested), the reworked page, a standalone preview build, and `test-browser/smoke.cjs` (`pnpm test:web`: the territory 2 win, the territory 172 setup failure, a refresh mid-decision, blocked storage, and a single-click budget confirmation).
- *Results:* identical to I109 on every measure except the ordinary peak, 4.7% (from 4.8%): a substitute no longer pays off a feud. Elite 18.1%, weak owners 15 of 39 folding with none in years 1–2.

**I111. The play-fixes review (Codex's review of engine 0.13.0's page and fixes).** No ruling needed; engine outputs are unchanged for valid play, so the 0.13.0 calibration report stands.
- *The card editor (P1):* every edit now reads the latest draft and changes a match by its ID, so several edits made without a re-render all reach the saved draft and the approved card. Before this, editing two lengths kept only the last.
- *Saves (P2):* `packages/web/src/save.ts` (`checkSave`) checks every nested field the screens read: each report's nights, matches and items, the verdict's goals, and the draft. The first render of a resumed save runs inside a recovery path that returns to the picker with the reason.
- *Feuds (P2):* the Feuds file lists running feuds from the world's relationships, so it is current even when the player delegates. Heat comes from the booker's latest view, labelled with its week. Eligibility is the engine's rule: "can be blown off now", "by December if it keeps running", or "won't be ready". Past `MAX_RUN` a feud is flagged as going stale, but still eligible. Feuds that ended last week (blown off, or over because the pair stopped working together) are listed.
- *Card boundary (P2):* `checkCard` rejects an unknown finish and a non-finite length. `validateCards` raises `DecisionRejected('cards')` itself, so a fault inside the validator is no longer blamed on the player.
- *Smaller fixes (P3):*
  - A swap menu never offers the bout's own opponent.
  - A new decision's heading is scrolled into view and focused; within one decision, focus is restored without scrolling.
- *Advice:*
  - The refusal request carries the public band (`reliability`), and the booker's advice reads only that; the exact number stays for the AI owner's rule.
  - Recovery advice weighs the sources (record, outside account, his own finding, weighted by his judgment) and says when they disagree. It suggests waiting for a finding only when the sources disagree, none is in yet, and the booker is right at least 70% of the time.
  - "Let the office decide the rest" says it hands the week to the office rather than following the booker's advice.
- *Tests and CI:*
  - Engine tests for an unknown finish and a NaN length, for a substituted tentpole blowoff (it loses its flag and pays nothing off), and for the advice rules.
  - `save.test.ts` for the save checks.
  - Nine more browser checks: several edits, then a refresh and approval; a cross-bout trade; the swap menu; Feuds at weeks 47 and 51; a damaged nested save; the focused heading in view at 390px.
  - Playwright 1.63.0 is pinned in the workspace, and CI gets a separate `browser` job that installs Chromium and runs `pnpm test:web`.

**I112. Show running times, and the owner's own file on a wrestler (D116, O105; engine 0.14.0).** 100 seeds × 30 years: 23 meet, 0 miss, every figure identical to I110, because the booker's cards already fit their running time.
- *Code:* `showMinutes` and `cardMinutes` in `sim/card.ts`, with the `sim.card.show_time` registry entry. `validateCards` rejects an overlong card. The page shows each card's running time, updates it as lengths are typed, and holds approval until the card fits. There are engine and browser checks for both.
- *The owner's file:* asked for by the designer from the prototype. The refusal and broken-finish screens show "your file" on each wrestler involved: the office's grade estimates (ring, talk, look), Star Power, and the public record band. The release list shows the same estimates.

**I113. A fuller roster file for the owner** (requested by the designer from the prototype). The owner's roster entries gain public details: his side (face or heel; none yet for an unsigned prospect), his age on the office's file (corrected from "billed age" in I116: it is his true age), and his record's reliability band (O89). The page's Roster file shows, for each wrestler, his side, age, the office's ring, talk and look estimates, Star Power, record, and current feud with its week, laid out as stacked entries so nothing scrolls off the narrow sidebar. No engine output changes.

**I114. The third review of the playable owner (Codex, on commit 8052055).** No engine output changes for valid play; the 0.14.0 report stands.
- *What the player sees is what gets approved:* a minutes field keeps the text as typed. Anything but a whole number from 1 to 60 is flagged on the field and holds approval (D117).
- *A saved decision replays only in its own week:* saves carry `answersWeek`, and drafts carry their week. On load, answers or a draft from another week are dropped with a note, and the current proposal opens. `checkSave` also checks each match's slot, winner, flags and ratings, the cancelled shows, the ended feuds and the December budget.
- *The card boundary:* `cardShapeProblems` checks shape before any booking rule: card and match IDs, exactly two wrestlers per bout, a planned winner, promo entries and allocation entries. Before offering the booker's cards, `stepWeek` checks that the rules allow them as proposed. If not, that's a simulation fault, not the player's.
- *The Feuds file:*
  - It starts clean in each new campaign, and it follows the office decision's release.
  - It says "old enough for a blowoff; the next chance is …" and names that big show.
  - A heat estimate more than a week old is hidden and no longer ranks the list.
  - Staleness reads "it gets harder to build heat", because buildup still happens and the 0.4 exponent penalty follows.
- *Recovery advice:* evidence is judged per offender with the owner's own belief (`reliabilityBelief`, O95): the record's band as the prior, then each report by its source's accuracy. Waiting for a finding is suggested only when one could change the answer either way for some offender. Disagreement is shown per wrestler. The wording stays probabilistic, and the refusal advice says paying "almost always settles it".
- *Tests:*
  - Engine: lengths of 61, 12.5 and 0; a missing ID, a numeric ID and three wrestlers; null promos and null allocation entries; a faulty booker reported as a fault; and Codex's two-offender advice case.
  - Saves: ended feuds, ratings, and answers from another week.
  - Browser: matches selected by ID with exact winners and lengths after a trade and a move; flagged invalid lengths; answers from another week; a second campaign in the same tab; territory 7's long feud named at week 51; and `playTo` failing loudly when it can't reach a week.

**I115. Ring names wired in (D118; engine 0.15.0).** 100 seeds × 30 years: 23 meet, 0 miss, every figure identical to I112. Three seeds run for three years match main exactly in cash, attendance, stars and event counts.
- *Code:* `gen/ring.ts`: `territoryRegion` (from the seed, on its own `naming_region` stream), `personFromLegal` (the first heritage the legal name fits, else Anglo-American), and `billedName`, which draws from `generateRingName` up to 60 times for a unique, distinct name, then settles for a unique one. `WrestlerState.ringName` is optional, so older worlds still load. The starting roster is billed in `generateWorld`, and arrivals are billed in the tick once their side is set.
- *Where the ring name shows:* arrival events, the facts' `nameOf` (so news and memos), the booker's and owner's views, and the page's `nameIn`. `OwnerRosterEntry.legalName` is new.
- *Tests:* `test/ring-names.test.ts` covers determinism, every man billed, uniqueness over two years of arrivals, no repeated gimmick word in ten territories, a refused clashing candidate, and the legal name never changing. The browser check for territory 7's long feud now reads "Smilin'" Walt Sutter vs. Doctor Zeller, and a new check finds "Real name Mike Zeller" in the Roster file.
- *Still to do:* billed identity by date, so old articles keep the name used then (BACKLOG item 7's event fields); a ring-name change as a booking decision; the generator's town, venue and promotion names (O27).

**I116. The fourth review of the playable owner (Codex, on commit 9ab87d7).** No engine output changes: the advice isn't used by the AI owner, and the tick checks the same cards at the same point. The 0.15.0 report stands.
- *"Back to the booker's version"* clears flagged length text and the card notice along with the draft, so the fields, the running time and the Approve button agree again.
- *One roster for the desk:* the Roster and Feuds files read the same decision-stage roster: this week's office roster (after departures and the recoveries decided before it), less this week's release, plus this week's hire. Once the cards are offered, the booker's roster says who can work. A suspended man stays on the Roster with his status, and his feud reads "On hold". After a resume past the office decision, the page recovers that week's office view (the replay stops before any show).
- *Discipline fits everyone it falls on:* a suspension or a firing applies to every offender of an incident, so the booker recommends one only when the evidence points to deliberate trouble for all of them. In a mixed case he recommends making it right with the town and names whose evidence differs ("points to Sam Calder doing it on purpose, but not Lou Tolliver, and a suspension would sit them all down"). He suggests looking into it only when a finding could change the action he'd recommend. The panel names everyone a suspension or firing would fall on, in the controls and on the Decide button.
- *The booker's proposal is checked where it's offered:* `bookCards` hooks receive an optional `check` (the week's card rules for this roster and calendar). The player's hook runs it on the booker's proposal before offering it, so a missing or illegal proposal is a simulation fault before anything renders. The second simulation, which resolved about 30 matches at week 51 before the editor opened, is gone.
- *Saves:* the load notice appears whenever answers or a draft from another week are dropped, and says what was kept.
- *The owner's file:* the age in the Roster file is his age on the office's file, his true age (I113 corrected; a billed age can come when the game has a reason for them to differ). A wrestler's file falls back to his public record band when the incident gives none, so the opponent and the victim show a record too.
- *Running time:* 100 and 130 minutes stay. A new invariant test checks every card the stock booker books in 12 territories over two years, of every size and show kind, against its limit. A custom match resolver's contract on actual minutes waits for overtime or variable lengths.
- *Tests:* engine tests cover a null proposal, a null loop card, no matches resolved before the cards are offered, and the mixed, all-adverse and decisive-finding advice cases. A save test covers a stale draft with this week's answers. New browser checks cover the reset after invalid text, a stale draft kept answers with a notice, a released wrestler gone from both files (territory 2, week 51), and a week-51 heat estimate seen before the campaign-reset check.

**I117. UI/UX phase A (D119 items 1–5, 9).** Page only; no engine change.
- *The Office:* stacked fields that can't widen the page (390 px holds in weeks 40 and 41); the hire and release menus list names only, and the chosen wrestler's file line (grades, star power, record, age) sits under each. Price reads "Current → proposed/yours". The budget box shows committed and cash left, the production lift and one line on promotion. The button reads "Confirm and review cards".
- *Delegation:* below the decision, after its controls in keyboard order. With no edit: "Delegate and run this week" and "Delegate, then review". With an edit that differs from where the decision started: "Keep my edits and delegate the rest" (disabled while the edit is invalid) and "Use the office's proposals". The Ready screen lists what will run, each marked "yours" or "office" by comparing it with what the office proposed at that point, with links to change the office decisions or the cards.
- *Fast paths:* "Approve and run" beside "Approve and review"; a refusal or broken finish still owed opens instead of running.
- *Play ahead…:* a target week (the next big show by default), an optional pause for refusals and broken finishes, and a recap of each week played (gate, net, broken finishes, feuds ended, cancellations). It stops at the target's first decision, the end, or a fold. With an edit on screen, it asks whether to keep it.
- *Results:* a summary above the desk (net, nights, seats, gate, cash, the best match by the critic, broken finishes linked to their night, ended feuds, cancellations). The report lists every night as an expandable row; big shows, the tentpole and any night with a broken finish open by default.
- *Tests:* four new browser checks: the phone Office width, Approve and run with the summary, a kept edited price through the receipt into next week, and Play ahead to week 51's first decision.

**I118. UI/UX phase B (D119 items 6, 10, 12, 13).** Page only; no engine change.
- *Header:* week, cash, weeks to the tentpole and the next big show, which opens the Calendar. Below it, this week's steps: Office → Cards → Run, plus a broken finish or refusals when there are any, with done steps ticked and the current one marked.
- *Layout:* on a desktop the files panel is pinned beside the desk and scrolls on its own, with the goals below. On a phone (860 px and narrower), Desk, Files and Results tabs stay at the top. Desk shows the recap, last week's summary and the decision; Files shows the files and goals; Results shows the summary and the night-by-night report. A new decision brings the desk forward, and opening a file from a link switches to Files.
- *Card editor:* Loop and Saturday (or Tentpole) tabs with their running times. Each bout is a compact row: pairing, winner, finish, minutes, and the blowoff box on the big card. "Swap · move · estimates" opens one bout's chips, estimates, swap menus and the move buttons. The swap menus are grouped "Available" and "Trade with another bout", and a traded man's option names his bout. A sticky bar at the foot of the cards holds the running times (or what's over, or how many lengths to fix, with "Go to it"), Approve and run, Approve and review, and "Booker's version". The Saturday card lists the feuds on it that are old enough for a blowoff, with a link to Feuds.
- *Feuds:* each feud leads with its status: "Eligible this Saturday · 21 completed weeks", "Eligible at the big show in week N", "Ready by December · needs N more weeks", "Not ready by December", or "On hold". Heat comes next, then the last finish, and staleness folds away under "Going stale".
- *Calendar:* the first file and the default. Each week from 40 to 51 opens to its nights and towns (from `weekNights` and the territory's towns) or, once played, each night's crowd, gate and best match. Big shows, the tentpole, the budget week and this week are labelled; this week and the next big show open by default. Each coming big show lists the running feuds old enough to blow off by then, with a link to Feuds.
- *Fix found on the way:* `.stack { display: grid }` overrode the `hidden` attribute, so a hidden card still showed. A global `[hidden] { display: none !important }` rule settles it for every hidden element.
- *Tests:* the trade check opens its bout first, and the Feuds checks open the Feuds tab and read the new status lines. New checks: the Calendar as the first file, and on a phone the header's next-show link opening Files, the tentpole card's own tab, and the sticky Approve bar within the screen.

**I119. UI/UX phase C (D119 items 7, 8, 11, 14, 15).** Page only; no engine change. Report items now carry their inbox ID, which saves from earlier builds lack.
- *Refusal:* the matchup, then one line naming the card, the slot and the planned loss ("Loop card · main · planned DQ loss for …"), then the booker's advice. Four answer cards follow, each with a short label and a one-line consequence: "Pay him $2,730" with its share of the card's gate, a change of finish that calls off a blowoff, leaning on him, calling his bluff. The booker's choice is marked "the booker's advice". The two wrestlers' files sit behind "Your files on both men".
- *Broken finish:* one line says the day and town, who broke the finish and whom it cost. "The evidence" follows: one row per source (each offender's record, outside offices, the booker's finding with his trust label, each memo, paper and call, and who it cost), each opening to its full text, and each news item linking to its place in the Inbox. Then the advice and "Fill in his plan". Two modes, "Decide now" and "Look into it until next week", keep each other's choices, and only the chosen mode's plan is submitted (`effectivePlan`), so a town remedy left ticked no longer blocks looking into it. The final button names everyone a suspension or firing would fall on.
- *Files:* any wrestler's name, in the Roster, the card editor, refusals, broken finishes and the results, opens his file in a dialog. The file holds his real name, side, status, the office's estimates, star power, record, age, feud and his last eight results with the critic's stars. The Roster has a search box matching ring or real names, which filters in place. The Books open with cash, the change since takeover, the target and the December budget, and each week opens its night-by-night report in the dialog.
- *Start:* one line of setup; then "Continue your game" when there is one, "Start the guided challenge (territory 2)", and the last territory played as a quick button; then "Enter a territory number". The rules sit under "How to win". A failed setup keeps the number typed and moves focus to the reason.
- *End:* leads with the deciding match (the tentpole blowoff, else the main event) with official and critic stars, the house as a percentage, and the cash gained. The goals follow, then "Replay territory N" and "Choose another territory". The final report puts the big night first.
- *Look:* the territory office. The light theme is warmer: paper, ink and rust. The dark theme gets stronger rules and muted text. Matchups are set in mixed-case Public Sans for scanning; the display face stays for mastheads and headings. The step line's arrows sit outside the current step's underline.
- *Tests:* six new browser checks: a failed setup keeps its number and focus, the Roster search, a name opening the file (and Escape closing it), a Books week opening its report, the end screen's headline and Replay, and Replay restarting at week 40.

**I120. The review of the bout builder (Codex, on commit caaa626).** The stock booker's cards are unchanged: its running-programs logic moved into `runningPrograms` (booker.ts), which `greedyBooker` and the builder now share, and the harness and three-seed identity runs match. The builder's own cards change as below. Saves gain an optional `build`.
- *P2-1, Complete bypassed the lock checks:* `completeCard` turns away a length the owner typed that isn't a whole number of minutes from 1 to 60 ("The main event needs a length in whole minutes from 1 to 60."). A slot with one chosen wrestler (`one`) gets an opponent from the booker, never an empty ID. An empty length field hands the length back to the booker. An invalid typed length stays on screen after a refused Complete, so clearing it works.
- *P2-2, resizing:* a size that would drop an occupied slot or change its position label is refused, both in the "Bouts on this card" menu (the options are disabled, with "N bouts would drop or move the …: clear or edit them first") and in the booker's size fixes. Shorten fixes are indexed against the slots as given. In a roster shortage, the emergency size (down to one bout) is offered. Every fix is completed again before it is offered.
- *P2-3, promos and the time:* promos are counted from the final pairings (`keptSegments`, `promoCount`), so a promo whose speaker or target is off the card no longer takes ring time. Each length records who set it (`minutesBy`). The booker shortens only his own lengths, down to `SQUEEZE_MINUTES` (5), and never a locked bout or an owner's length.
- *P2-4, builds lost:* a build in progress is saved with the week it belongs to and restored on reload and Continue. Delegating offers "Complete my card and delegate" and "Discard my build and use the office's proposal"; Play ahead offers the same pair.
- *P2-5, two builders on the page:* only the active card's builder renders, so IDs are unique. Abandoned invalid lengths are cleared when a build starts or finishes. Locking moves focus to the next bout's heading.
- *P2-6, too many blowoffs:* the booker's blowoffs follow the stock booker's programs and reservation rules (`runningPrograms`, the build-month saves, `MAX_RUN`), and an owner's blowoff counts against them. Three territory weeks are tested to stay at or under the stock count.
- *P3:* a slot with a pairing that isn't locked shows a Draft badge, its minutes count, and it has Edit and Clear. The feud picker uses native radios, so arrow keys work. A busy feud row says where its wrestlers are booked. Completing focuses the card's heading. The sticky bar gets scroll clearance. The grade column is "Est. feud heat", with the ordering kept and the comment fixed (heat 3 is B−). On the current roster the heat median is 2.01 and the 90th percentile 2.70, so most feuds read C to D; the scale is to be retuned later.
- *Also fixed:* the winner, finish and blowoff controls were overwriting a length typed since the last render. The loading screen's `.busy` class was styling busy feud rows in the display face; it is now `.loading-screen`.
- *Tests:* nine engine tests in assist.test.ts. Two new browser blocks: an invalid length on Complete, an empty length, a lone wrestler, a resize blocked by locked bouts, and a locked length surviving reload, Continue and delegation; and both builders open, the visible form's feedback, focus after a lock, and arrow keys in the feud list. 56 browser checks pass. The GitHub browser job is still unverified.

**I121. The re-review of the bout builder (Codex, on commit 39b1921).** Codex compared the stock booker against `caaa626` across 12 territories over 104 weeks: all 1,536 cards and the world hashes matched. This round changes only the builder's helpers and the page; the stock booker and the AI owner are untouched, so the engine stays 0.15.0.
- *P2-1, hand-offs cleared a build before checking the other card:* "Complete my card and delegate" and "…and play ahead" now check both cards before clearing either. A card being edited must have no flagged length and fit its show. Each card being built is completed by the booker. Then the week must pass the engine's own checks (`stepWeek` on the cards). On any failure nothing is handed off: the failing card opens with the reason in an alert (`#cards-alert`), focus on the flagged field or the alert, and every build and edit kept.
- *P2-2, Lock held to the provisional promo allowance:* Lock is now held to the show's time less only the promos the booked wrestlers already guarantee (`keptSegments`). Past the provisional allowance, the time line says how much room there is if those promos are all that stay, and Lock says the card fits only if some promos drop. Completion still counts the exact promos kept. When short of time, the booker now leaves out promos no one has booked yet, one more each round: he pairs the open slots without that promo's wrestlers, carries on past a round that doesn't help yet (dropping one promo can just mean booking the other feuds), and keeps the least-over card that fills as many bouts.
- *P2-3, stale automatic blowoffs:* on an unlocked draft, only an owner's blowoff call (`blowoffBy: 'owner'`) sticks; a booker's earlier `true` is recomputed against the current allowance. The one-for-one subtraction rule stays for the beta, as Codex recommended.
- *P2-4, malformed saved builds:*
  - The loader checks each slot's types (pairing, one wrestler, winner, finish, minutes, who set them, lock, blowoff), whole-number indices and the typed text. A damaged card is dropped with a notice; the other card and the game load.
  - On resume, each build is checked against this week's card and roster with the engine's new `buildProblem` (size, lock without a pairing, a wrestler not on this card's roster or booked twice, a winner outside the pairing, an unknown finish). One that fails is dropped with a notice, and the week stays playable.
  - `completeCard` runs the same check first, and `boutsToMatches` refuses a bout without a pairing.
- *P3, size fixes and sizes:* every permissible smaller size is tried and the largest that works is offered, so a 60 + 30 loop of five offers four. The builder's size menu and the booker share one list of legal sizes (`cardSizes`: down to one bout in a roster shortage, up to what the roster can fill), plus the card's current size.
- *P3, lengths:* text the browser can't read as a number ("1e", `validity.badInput`) is an invalid owner length, not a request for the booker's. The typed text is saved with the build, so 12.5 comes back as typed after a reload and can be corrected. "Use the booker's length" hands an owner's length back. The field's label follows the typing.
- *P3, focus:* a shorten fix focuses the shortened bout's row; a size fix focuses the size menu; Clear focuses the cleared slot. The size menu is described by its reason (`aria-describedby`).
- *Tests:* engine assist tests 9 → 14 (stale blowoff in territory 8 week 47, a damaged build, the largest working size, legal sizes, dropping unset promos); web save tests +1 (damaged builds dropped with a notice, typed text kept); browser checks 56 → 63 (hand-off with an invalid or overlong other card by delegate and play ahead, Lock against provisional promos, three damaged saved builds, unreadable text and the booker's length, focus after Clear, the size menu's description). The stale-blowoff and promo-dropping tests were confirmed to fail without their fixes. The GitHub browser job remains unverified; Codex found no Actions records for either SHA.

**I122. The playtest fixes and the booker's forecast (D126 F1–F6, D125 E2 per bout).** The simulation is unchanged: the forecast is a new read-only module (`ai/forecast.ts`) that draws nothing, and the engine stays 0.15.0.
- *Never lose a lock (F2):* a refused week keeps the builds. "Change the cards" (on the receipt or the refusal) reopens the cards as they were submitted, the built card included, with "Your cards are back as you submitted them." The save records the open card (`build.tab`), and Continue resumes there, on the bout being built.
- *The verdict (F3):* the end screen features the tentpole blowoff the goal judged, by its official grade (the best one when there are several), and says how close it came ("0.25★ short of the 4★ target", "Right on", "over").
- *The booker's forecast (F4, E2):* `boutForecast` runs the match's own formulas (§4.6, §4.8) on the booker's grade and heat estimates, this week's production dial, the card's shares and the tentpole's occasion lift. The dilemma and the booth, which he can't see, enter as a typical factor (`TYPICAL_WORK_FACTOR` 1.02) and a spread (`WORK_SPREAD` 0.12). The range is the middle 80%: match noise, his Talent Evaluation, and that spread. It was calibrated on eight territories over October to December (2,751 bouts: bias +0.01★, 81% inside; loop 81%, Saturday 82%, tentpole 89%). Main events run 15 minutes past stamina were forecast at 1.24★ and earned 1.25★. `forecast.test` keeps three territories as a regression check.
  - `recommendedMinutes` is the slot's ideal length within the pair's estimated stamina. `heatForecast` runs the weekly heat update (§3.2) on his heat estimate and the forecast stars of every booking the pair has that week.
  - In the builder: the forecast range, heat now → after (or "ends the feud"), and "He'd book N minutes here; this pair tires after about M", all live as the length changes. Well past stamina, or rushed, a plain warning gives the expected stars against those at his length. "Use the booker's length" appears as soon as the owner types one.
  - In the lineup, each bout shows its forecast and heat change, flagged "long for this pair" or "rushed". The card shows its expected best bout and average.
  - In the results, a bout run 2+ minutes past the pair's true stamina says "Ran long: this pair tired after about N minutes, and the match paid for the other M." That is the time factor's own threshold.
  - The card-level crowd and gate projection waits for the price forecast (E1).
- *The feud call (F5):* for an eligible feud, "Continue the feud" and "End it tonight" are radios, neither preselected. The booker's advice is tagged on one with its reason (going stale, peaking, December is the night, ready to pay off, or can keep building), and Lock waits for the call. Picking a feud no longer carries the booker's blowoff. The picker shows each feud's freshness by weeks built: Building (under 4), Fresh, Peaking (9–10) and Going stale (past MAX_RUN, 10). The Feuds tab's December warning now reads "Past its peak by December", so it no longer contradicts a fresh feud.
- *Phone flow (F6):* tapping a feud folds the list into the chosen feud with "Change feud", and moves focus to the bout's details. Keyboard selection keeps the list open, so arrows still browse. A compact summary (winner · finish · minutes · the feud call) sits above Lock. Portraits stay with their names in the face-off. While a builder is showing, the approval bar sits in the flow and the builder's bar is the sticky one.
- *Rhythm (F1):* on a big-show week the Cards step opens the Saturday builder at the main event, once a week (`build.started` in the save). An untouched builder still means the booker's card: approval and delegation use the proposal. After a lock, an empty next slot first offers "Booker completes the other N bouts" (primary) or "Book the semi-main". On a loop-only week with the card untouched, the primary action reads "Use the booker's loop card and run".
- *Tests:* engine 924 (forecast calibration, recommended length, heat projection, freshness). Browser checks 63 → 68: resume on the Saturday bout, Change the cards, the judged match on the end screen, the builder's fold, call, forecast and warning, and the lineup forecast with "Ran long" in the results. Existing big-week checks now start from the auto-opened builder.

**I123. The ticket-price forecast (D125 E1).** It reads only the owner's own books and draws nothing, so the simulation is unchanged and the engine stays 0.15.0.
- *Engine (`ai/price-forecast.ts`):* `priceForecast(view, price)` reads up to four recent weeks of loop shows per town. Each unsold crowd is worked back to demand at the reference price through the price response (§5.3), weighted toward the latest show, and projected to the new price, capped by the hall. A sell-out only sets a floor, and a town that has only sold out is marked `floorOnly`: its range runs from the floor to the hall.
  - The range covers the night's own noise (×e^0.10z), week-to-week drift from the card and the town's buzz (`PRICE_FORECAST_DRIFT` 0.08), and how few shows were read. It is widened for a weaker owner's Financial Management.
  - Gate is crowd × price. The take is gate plus concessions, less the payoff pool at the share the books show and rent (§5.6).
  - Calibration: across six territories over October to December, 342 town-weeks, the centre's log bias is +0.013 and 81% of crowds fall inside the range. `price-forecast.test` checks that, and that a higher price projects a smaller crowd.
- *Office screen:* each price in the dropdown shows the week's expected gate ("$2.00 · gate ≈ $13.7k"). The centre is used because a sold-out town's top end grows with price and would flatter a raise. Below it, "What $X should draw on the loop" lists each town's crowd range out of its hall and its gate range (a sold-out town as "2,503+"), and the week's totals.
  - Then the take after payoffs and rent, against the current price; last week's crowd and gate; and the office's read (about ±N%, from N weeks of books, assuming cards like recent ones).
  - On a big-show week, it notes that Saturday isn't included.
  - Money from $1,000 up reads "$3.2k", so the table fits a phone.
- *Still to come (E2, card level):* the week's projected crowd and gate on the cards screen, with this card against the booker's proposal.
- *Tests:* engine 926; browser checks 68 → 69. The new check covers the labels, the table following the chosen price, the take, and the office's read. The older price-delegation check now reads the price from its label.

**I124. The trust and judgment passes, part one: the hand-off preview, the cost of the feud call, and booking warnings.** The simulation is unchanged.
- *The hand-off preview (trust):* when a card is being built, the delegation box opens with "What the booker will book". It lists each built card bout by bout (slot, pairing, minutes, "ends the feud") and marks each bout yours or the booker's. If he can't complete it, it shows why, before "Complete my card and delegate" or "…and play ahead" hands anything off.
- *The feud call's cost (judgment):* under each option, live as the finish and length change:
  - "End it tonight" gives the expected stars against the 4★ goal at the tentpole, or "it won't be there to pay off in December" before it, and the share of the feud's heat the finish spends (`blowoffReset`).
  - "Continue the feud" gives the heat now → after and how old the feud will be by December, flagged past MAX_RUN; at the tentpole, a feud left running doesn't count toward the goal.
  - Choosing "End it tonight" now sets a clean finish (the booker's DQ was for a feud he'd continue). The owner can still change it.
  - At the tentpole the booker always advises ending an eligible feud: "the tentpole is the night to pay it off".
- *Booking warnings (judgment, `ai/warnings.ts`):* bookings that work against themselves by the game's own rules, in the lineup under the bout and in the builder with the forecast, and gone once fixed:
  - two of the same side (about 85% of a face against a heel);
  - a loser whose public Do Business is under 40, booked to lose a big match or a loop main event other than by DQ (he may refuse);
  - a blowoff on a dirty finish or a DQ (60% or 30% of a clean payoff);
  - the same pair on Monday's loop and in Saturday's town (the same town twice a week cools the feud);
  - a main event shorter than another bout on the card.
  - A long bout is already covered by the length advice (I122).
- *Tests:* engine 929 (warnings: a sound card is quiet, each rule fires). Browser checks 69 → 72: the feud call's costs and the tentpole advice, the hand-off preview bout by bout, and a lineup warning that clears when fixed.

**I125. The week in review (D125 E5, the judgment pass, part two).** The simulation is unchanged.
- *What's kept:* when a week runs, its report keeps the forecasts the player saw (`WeekReport.forecast`). These are the office's crowd range for each town at the chosen price, and the booker's star range and recommended length for every bout on the approved cards. They come only from this week's views, so a week the office played ahead on its own keeps none. Match lines now carry their match ID. Older saves load without either.
- *Where:* at the Office step, "Week in review" takes the place of last week's strip. The other steps keep the strip.
  - *Crowds against the forecast:* each loop town's crowd (marked full), the forecast range (a floor for a sold-out town), ✓ as forecast, ▲ above or ▼ below, and the change since the town's last visit when there is one.
  - *Bouts against the booker's forecast:* the main events, plus any bout with a reason. Each shows its official stars (averaged over the loop nights) against the forecast range, and the main reason as far as the owner can tell: a broken finish capped it at 2★; it ran long past the pair's stamina, against the booker's length; below the booker's read with no finish or length to blame; or better than his read.
  - *What to try this week:* up to three takeaways, most useful first. A town sold out (demand above the hall, so a higher price may pay) or two or more ran under a third full; these link to the price table. Also: book a pair that ran long nearer the booker's length; give a pair that beat the read a bigger spot, or rethink one that fell short; and a feud ended because the pair wasn't booked.
- *Phone:* the forecast tables drop the Hall column and the "full" note under 520 px, so the gate column fits.
- *Still to come from D125:* trend charts in the Books, the card-level crowd and gate projection, and the Feuds and Roster boards.
- *Tests:* browser checks 72 → 73 (the review after a week with a long main event: crowds against the forecast, the reason, the takeaway). The Approve-and-run check now expects the review at the Office step.

**I126. The fifth review (Codex, on commit 3d202dd).** The simulation is unchanged: every fix is in the read-only forecasts, the warnings or the page. The engine stays 0.15.0.
- *P1, approval could replace a locked bout:* the in-place refresh after a lineup edit enabled approval while the other card was still being built, so "Approve and review" submitted the stock card. One rule, `approvalBlocked` (no card over its time or with a flagged length, and no card being built), now drives the render, the in-place refresh, and both submit handlers. A forced click submits nothing.
- *P2-1, an invalid length erased a saved card:* typed text that doesn't fit (too long, the wrong shape) is dropped on its own, never the card, and text up to 40 characters is kept. The next-step choice is saved with the build.
- *P2-2, the preview differed from the hand-off:* `planHandoff` plans both cards with every check (flagged lengths, the running time, completion, the engine's own checks) and changes nothing. The preview and "Complete my card and delegate" both use it. The preview lists each bout's winner, finish and minutes, and the promos that will be dropped. It refreshes as a length is typed, and shows why nothing can be handed off when the plan fails.
- *P2-3, the calendar:* on a big-show week the loop skips Saturday's town. `priceForecast` takes the week's scheduled loop towns (from `weekNights`), and its test now requires the forecast towns to match the scheduled shows exactly. The same-town warning described a booking the calendar never makes, so it is gone.
- *P2-4, the bout forecast on main events:* without an explicit allocation the forecast now uses the engine's position-weighted shares (`defaultAllocation`), not even ones. It adds two spreads: a big show's wider one, and the error the booker's heat estimate carries, which grows with the feud's exponent (§1.6). Overrunning stamina adds a little more.
  - Refitted on territories 1–12: `TYPICAL_WORK_FACTOR` 0.99, `WORK_SPREAD` 0.06, `WORK_SPREAD_BIG` 0.09, `OVERRUN_SPREAD` 0.003.
  - Checked on held-out territories 13–24: overall bias +0.04★ and 80% inside; main events 75%, Saturday 87%, tentpole 82%, overlong bouts 86%.
  - `forecast.test` now asserts each group on the held-out territories (|bias| < 0.12★, coverage 70–94%), long-bout coverage included.
  - Road to December never changes the production dial, so there is no dial group to test.
- *P2-5, the feud call against the forecast:* both calls and the forecast use one set of the pair's bookings (the other card's bouts, this one, any promo). Each shows the estimated heat before and after; "spends N% of its heat" described the hidden exponent and is gone. At the tentpole the advice is "the 4★ goal needs a blowoff tonight", or a second shot at it when another feud already ends.
- *The week in review:*
  - The forecasts the player approved are kept in the save as decisions are made (`Save.forecast`), taken before Play ahead runs, and used when the week is applied. Changing the price before Play ahead, or reloading after approval, no longer loses or swaps them. A week without one reads "No forecast saved for this week."
  - Pairings are judged on the critic's scale (D99 keeps the official grade for the final verdict). The booker's range is widened by the critic's error over the nights, at the quarter-star precision shown.
  - Results group by the wrestlers who actually worked, so a substitute isn't set against the booked pair's forecast.
  - A broken finish or a long bout names its nights. A single result outside the range is "worth watching", not a verdict.
  - A full house above a bounded forecast reads ▲ above.
  - A price change is suggested only when the office's forecast says the take across the loop would rise. A sell-out alone is not enough.
- *Information rules:* the refusal warning uses the public record's band ("trouble", O89), never the number, and still warns on a DQ, where the stakes are lower. The results' "ran long" note is qualitative; its minute count came from true Physicality. The payoff share read from the books stays.
- *Lower priority:*
  - The sold-out figure is "an uncertain floor", the weekly total is a "Planning range", and a big week says "loop only, Saturday not included" beside it.
  - The same-side warning gives the real multipliers.
  - The promo search tries dropping either participant on its own. Codex's territory 20, week 47 card now completes at six bouts, and a test checks it.
  - Focus returns to the chosen feud after "Change feud". A key press clears a pointer pick that didn't change the selection.
  - The builder's minutes field has its own error description, lineup warnings are announced, and the review's verdict column is named.
- *Tests:* engine 930 (the held-out forecast check by group, the scheduled-town match, the promo search, the warning band). Web save tests cover typed text and the saved choice. Browser checks 73 → 78: a loop edit can't open approval while Saturday is building, and a forced approval submits nothing; the preview follows typing and matches the submission; over-long typed text survives a reload; the price charged after Play ahead is the one reviewed, and a big week forecasts only the scheduled towns; the approved forecasts survive a reload.

**I127. D127 step one: the tagline, attendance without the money, and prospects in the Roster's look.** Page only; the simulation is unchanged.
- *Tagline:* "Every feud. Every card. Every crowd."
- *Ticket price:* the dropdown lists prices only, and the town table with its gate and take is gone. Beside the dropdown, "Expected attendance: about A–B on the loop (last week N at $P)" follows the chosen price. On a big-show week it reads "Saturday aside". It is the same calibrated forecast (I123, I126) summed over the scheduled loop towns.
  - The week in review's price takeaway now only observes: which towns sold out and which ran under a third full, at what price. It leaves the price to the player and links to it.
- *Prospects and releases:* "Sign a prospect" is a radio list in the Roster's look: portrait, name (opening his file), the office's ring, talk and look grades, star power, then side, age and record. "Release a wrestler" uses the same list, folded under "Nobody · N on the roster" until opened, sorted by star power. The lists share the Roster's styles by selector, so the Roster's search filters only the Roster.
- *Tests:* browser checks stay at 78. Check 22 now covers the attendance line: prices only, attendance falling as the price rises, no money on the Office. The release check uses the list, and the title check the new tagline.

**I128. The Feuds and Roster boards (D125 E3, E4).** Page only; the simulation is unchanged.
- *The sim table (`simTable`):* one sortable, filterable table for the boards. Click a header to sort, again to reverse (`aria-sort` follows). Filter chips widen within a group (Face or Heel) and narrow across groups. An optional search box re-renders only the body, keeping its caret, and a count reads "N of M". Each list's sort and filters are remembered for the session and, where the browser allows, across visits.
- *The Feuds board:* opened from the Feuds file ("Open the Feuds board") in a wide dialog. Columns:
  - both faces and names;
  - a heat bar with the booker's estimate and its change since last week's cards (`WeekForecast.heat`, kept as the cards are decided);
  - a weeks-built bar marked where a feud can end (4) and where it goes stale (10);
  - a status chip (Can end now, Ready by December, Too late for December, On hold) and a freshness chip;
  - the last result, with the critic's stars, winner and finish;
  - this week's slots on both cards.
  - Chips: Can end now, Ready by December, Going stale, On the card. Search by name.
- *The Feuds file:* a compact list sorted by heat, with the same bars and chips, the status line, the heat estimate and the last result, and the board's button.
- *The Roster board:* portrait and name (with the real name when the ring name hides it), side, age, the office's ring, talk and look grades, star power, record, feud, this week's slots (or the status when he can't work), and last week's pay. Chips: Face, Heel, In a feud, On the card, Unavailable. It searches ring and real names. The Roster file gets a sort menu (star power, name, the grades, age), side chips, and the board's button.
- *Phone:* the boards scroll sideways inside the dialog. The name column keeps its width, and the other cells stay on one line.
- *Tests:* browser checks 78 → 80: the Feuds board sorts, filters with a count, remembers its sort, and the sidebar shows bars and chips; the Roster board filters by side (either side widens), searches real names, and counts.

**I129. D127 step three: a living December budget and finishes that move heat (O106, O107; engine 0.16.0).** 100 seeds × 30 years: 22 meet, 1 miss.
- *Finish and heat (O106):* a pair's weekly heat build is multiplied by the mean of its ongoing matches' finish factors: clean `FINISH_BUILD_CLEAN` 0.9, dirty `FINISH_BUILD_DIRTY` 1.05, DQ `FINISH_BUILD_DQ` 1.1 (registry `rel.heat.finish_build`). A blowoff week is unchanged. The crowd's goodwill cost for dirty finishes stays. The booker's forecasts run through the same heat step, so the builder's forecast and the feud call show it. The effect is modest by design: at the tentpole, territory 24's semi-main forecasts heat 2.58 after a clean finish and 2.59 after a DQ, because that pair also works the loop that week and its heat is near its ceiling. A young feud booked once a week moves more.
- *The December budget (O107):* `OwnerDecisions.eventBudgetChange` raises or cuts production and promotion from week 41 to week 50 (registry `econ.event.adjust`). A raise is paid in full and adds its amount × the week's raise share. A cut comes off the budget and refunds its amount × the refund share. The shares fall in a straight line from `EVENT_RAISE_EARLY` 0.9 / `EVENT_REFUND_EARLY` 0.85 in week 41 to `EVENT_RAISE_LATE` 0.4 / `EVENT_REFUND_LATE` 0.2 in week 50. The tick refuses a change outside that window, in fractions of a cent, below zero, or past the cash in hand. The ledger posts it under `event_budget`, and the `event_budget` event carries the change, the payment and the refund. The AI owner never adjusts, so this is play-only.
- *The page:* from week 41 the Office has a December budget section with this week's rates, a production change and a promotion change, and an "After:" line with the budget, the occasion lift, what it costs and what it refunds. Week 40's note says it can be changed later at a falling rate. The week's report says "adjusted", and the Books use the latest budget.
- *A fix found by the run:* a wrestler hired in a week could take the ring name of one who had left. The tick now counts every billed name in the world, not only those on the roster.
- *Calibration:* every figure moved a little. The one change in verdict is year-1 occupancy at owner prices: 79.2% → 80.4%, just over the 40–80% target. A controlled year-1 rerun on the same 100 seeds with all three finish factors at 1 gives 79.2%, so the finish rule is the cause. Re-centring does not fix it: 0.85/1.0/1.05 gives 80.2%, and 0.88/1.02/1.07 gives 80.0%. Feuds booked with dirty finishes build faster and draw a little more in the launch year. The rule stays as the designer asked; the miss is left for the designer (the launch-year peak is already a known tuning item).
- *Tests:* engine 941 → 943 (a raise and a cut at week 41's shares; refusals at week 40, below zero, and at week 51). Browser checks 80 → 83: the forecast heat after a DQ beats a clean finish, and week 41 shows the budget, the rates and what a raise buys, which stands the next week at a lower rate. Checks 7, 17, 23 and 24 move from territory 7 to territory 24, because the new engine no longer gives territory 7 its long feud. Territory 24's The Grim Spectre (Otis Jansen) vs "Battling" Mike Zeller runs 22 weeks into December.

**I130. D128 H1: Harbor City Wrestling has an identity.** The simulation is unchanged, and the engine stays 0.16.0: nothing reads the profile, so saves made on 0.16.0 still load.
- *Data:* `Promotion.profile` (optional), a `PromotionProfile` with the short name, founding year, home town by ID, tagline, history, booking identity, brand preset (navy #1f3a5f and oxblood #7a2430), the circuit's display name and the December tentpole's display name. `generateWorld` sets `HARBOR_CITY_PROFILE`, and `promotionProfile()` gives older worlds the same. `Promotion.name` stays the company's name. The schedule and scoring keep "tentpole".
- *The page:* the masthead carries an HCW crest in the brand colours beside the name. The takeover opens with an introduction (the tagline, the history, what the promotion is known for, its home and circuit, and the Winter Classic's week), which can be dismissed. "The tentpole" becomes the Winter Classic on the ticker, the next-show stat, the goals, the calendar, the December card's tab and title, the feud call, the budget notes, the week's report and the end screen, which also names the event under its verdict.
- *Tests:* browser checks 83 → 85 (the introduction and crest; dismissing it). The calendar and phone checks look for the Winter Classic.

**I131. D128 H5: the calendar is a calendar.** Page only.
- *The grid:* the Calendar file shows the season a month at a time (October, November, December), with Monday-to-Sunday columns and a row per week, numbered. Each show is a cell with its town (three letters in the sidebar, the full name in the wide view). Days without a show are hatched. Big Saturdays are tinted and marked "Big", and the Winter Classic is filled in the accent colour. A played night has a bar along its foot showing how full the house was; in the wide view, the crowd too. This week's row is marked, and a key explains the colours.
- *A week in detail:* a click on a cell or a week number shows that week below the grid: its nights (or results, once played), its gate and net, and before a big show the feuds old enough to be blown off by then, with "Back to this week".
- *The full calendar:* "Open the full calendar" opens the same grid in a wide dialog with the week's detail under it. The map stays at the top of the file.
- *Tests:* browser checks 85 → 86: the grid's months, columns, big shows and Winter Classic; a played big Saturday opening its results; and the wide view.

**I132. D128 H2: the Talent screen.** Page only.
- *The screen:* a wide Talent screen with three tabs. **Your roster** is the former Roster board: portrait and names, side, age, the office's ring, talk and look grades, star power, record, feud, this week's slots and pay, with the side, feud, card and availability chips and search. **Free agents** lists this week's prospects the same way. **Other promotions** is shown locked: rosters will appear once scouts cover the neighbouring territories.
- *Signing and releasing:* at the Office step each row has a Sign or Release button. A second click takes it back, and a line at the top says what this week's signing and release will be. They go into the Office's draft and take effect when the office is confirmed. At other steps the screen is read-only and says when moves can be made.
- *The Office:* the two pick lists give way to one Talent line ("Sign nobody · release nobody · 12 on the roster, 4 free agents") with an Open Talent button. The office's own pick is marked. The Office now fits on one screen with the ticket price and the December budget.
- *The sidebar:* the Roster tab is now Talent, with its compact list and an Open Talent button.
- *Tests:* browser checks 86 → 88: signing from Free agents shows in the Office's summary, a second click takes it back, and other promotions are locked. The release check releases from the Talent screen.

**I133. D128 H6: Matchups for every bout, and the loop card in the builder.** Page only; the forecasts are the booker's existing read-only ones.
- *Both cards open in the builder:* the Cards step opens the loop card in the bout-by-bout builder every week, as Saturday's already did. On a big-show week both are open and Saturday's comes first. "Use the booker's proposal instead" returns either card to the lineup editor, and an untouched builder still approves the booker's card in one click.
- *The Matchups table:* the builder's first mode is now Matchups (was From feuds). It lists every pairing of the wrestlers not already on the card, ranked by the booker's projected stars at his own length for this slot (the card's kind, position and production share). It shows the best 25 (`MATCHUPS_SHOWN`) and adds any running feud outside them. Columns: Book, the matchup with both faces, sides and "same side"; projected stars as a range; heat now → after this week ("new" for a pairing with no feud, ▲ when it builds); feud weeks with "Can end tonight", "builds" or the weeks still to go; freshness; and the booker's length. It sorts by any column, searches by name, and filters by Feuds or New pairs (either widens), Can end tonight, and Same side, with a count. Booking a row fills the bout with the booker's details for it, and the list folds to the chosen pairing with Change matchup. Pick wrestlers stays for anyone off the list.
- *Phone:* the table scrolls sideways inside the bout box with Book in the first column; freshness and length are left off below 640 px.
- *Tests:* browser checks 88 → 89: the loop card opens on its matchups, ranked by stars; Feuds narrows to the running feuds; a new pairing books from the table with its forecast. The builder checks pick from the table, and the keyboard books a matchup with Enter. Lineup-editor checks first use the booker's proposal.

**I134. D128 H4: turns (O108; engine 0.17.0).** 100 seeds × 30 years: every figure identical to I129 (22 meet, 1 miss), because the computer owner never turns. Only the engine version and the constants hash changed in the report.
- *The rule (O108, registry `match.align.turn_share`):* `OwnerDecisions.turns` lists wrestlers to switch side this week. The tick flips them after the hire and before the cards, records `turnedWeek` and emits a public `turn` event. A turned wrestler works his new side at `TURN_START_SHARE` (0.7) of his skill for it in the turn's week, rising evenly to full after `TURN_RAMP_WEEKS` (4). That share multiplies his Face or Heel value in the alignment multiplier: in the match, in the crowd's draw, in the booker's match value and in the forecasts. A running feud whose two wrestlers end up on the same side is valued as a same-side match until it ends. A second turn needs `TURN_COOLDOWN_WEEKS` (13). The tick refuses a turn of someone off the roster, a duplicate, or one inside the cooldown.
- *What the office sees:* each roster entry carries the booker's read of the wrestler's face and heel work, where the booker already has one. It's read with a new `EstimateBook.peek`, which adds no records and so draws nothing from the belief stream; prospects show "?". Entries also carry `turnedWeek` and `turnShare`.
- *The page:* the Talent roster gains Face and Heel columns (the current side in bold) and a Turn face / Turn heel button at the Office step. A second click takes the turn back. The side reads "heel → face this week" while pending, then "turned, N% there" until it's complete. The button is held through the cooldown and says when he can turn again. The Office summary and the receipt list the week's turns.
- *Identity (I130) shipped on 0.16.0; it's named in this version's note.*
- *Tests:* engine 943 → 952: the share ramp and the cooldown; a turn flips the side on this week's cards at the start share and emits its event; refusals; the office's face and heel read; and a week with no turns giving the same world as the AI's own. Browser checks 89 → 91: a turn shows in the Office and on the matchups that week, then comes round and can't be repeated until week 1 of next year.

**I135. D128 H3: difficulty as information.** Page only; the simulation is the same at every level.
- *The levels:* New Game offers Easy (open books), Normal and Hard (gut feel), chosen at the start, saved with the run (`Save.difficulty`; older saves are Normal) and shown in the masthead. Replay keeps the run's level.
- *Normal:* unchanged: the booker's and the office's projections as their middle-80% ranges.
- *Easy:* each projection shows its middle 50% (the likeliest range, by a normal approximation: × 0.674/1.282 either side of the centre) with the centre itself: bout stars in the matchups, the lineup and the builder, and the loop crowd. The attendance line adds the gate that crowd would bring. The intervals are narrower because they're a different, labelled interval, not because the forecast is more certain.
- *Hard:* no projected numbers. The ticket price shows only last week's crowd. The matchups lose projected stars and the heat forecast, list every pairing by name (no ranking that would leak a projection) and show only a running feud's current heat letter. The builder gives the booker's read in words ("he thinks it can work"), and the heat forecast becomes "the feud should build" or "may cool". Length advice keeps the pair's stamina and the booker's length but no stars. The feud call names no stars or heat. The lineup's card forecast is hidden, and the budget's lift multipliers become words. The Feuds file and board show heat as a letter with an arrow. The week in review shows crowds and the bouts that stood out, without forecasts.
- *Tests:* browser checks 91 → 93: Hard shows no attendance forecast, no projected stars and the booker's read in words; Easy shows the likeliest crowd with its centre and the gate, and centres in the matchups and the forecast. The New Game check lists the three levels.

**I136. D129: a bout's details one step at a time.** Page only; the simulation is unchanged.
- *The steps:* picking a matchup (or two wrestlers) books the pairing only. Under it, three numbered steps:
  - Winner: both wrestlers.
  - Finish: clean, dirty, DQ. It opens once a winner is chosen.
  - Minutes: it opens once a finish is chosen.
  Nothing is preselected. The booker's call is marked on each step ("booker's call", from `suggestBout` for the pairing). Any choice can be changed afterwards. Lock says what's missing: the winner, the finish, the length, then the feud call. "Booker fills in the details" still sets everything at once. The feud call no longer sets a clean finish when you choose to end the feud.
- *Each option's outcome:*
  - Winner: the star power the win takes from the loser over the card's nights this week (`starPowerTransfer` from the public Star Power, at the chosen finish or clean), and "may refuse to lose" when `bookingWarnings` flags the loser's record.
  - Finish: the feud's heat now → after (the same one-set-of-bookings forecast as the feud call), the star power that finish moves (or "the full swing", "half", "a fifth" before a winner), and "the crowd minds a little" or "more" for a dirty finish or a DQ.
  - Minutes: five lengths (six and three short of the booker's, his, three over, and three past the pair's stamina), each with its projected stars and a "rushed" or "tired" mark, plus an Other box (the old minutes field, with its validation).
- *By difficulty:* Easy shows each figure with its centre (the likeliest range, star power to one decimal). Normal shows the fogged range and whole star power; heat is shown to two decimals on both, as in the bout forecast. Hard shows no figures: the booker's call is marked, with his reason in words under each step ("He'd put … over: the bigger draw", "He'd go clean: it settles who's better", "He'd book N minutes; this pair tires after about M"), and the finish options say whether they settle the feud or leave it unresolved.
- *Tests:* browser checks 93 → 96, at each level: nothing preselected; Finish waits for a winner; the winner, finish and length options carry their outcomes (Easy with centres, Hard with none and the booker's three reasons); and Lock opens once all three are chosen. The builder checks choose the winner and finish through the booker's calls, read the booker's length from the chosen option, and accept any finish on an ended feud.

**I137. D130: the Feuds tab plans to December, and the loop banner goes.** Page and read-only engine helpers; the simulation is unchanged.
- *Engine:*
  - `heatPath` (ai/forecast.ts) projects a feud week by week to a target week if it keeps being booked. It uses one bout each loop night at a given rating, with a dirty finish, through the engine's own weekly heat update on the booker's estimates. For each week it gives the completed weeks, the heat, whether it's a big show, whether the feud could end there, and whether it's stale.
  - `bookerViewOf` (ai/view.ts) rebuilds the booker's view between weeks from the estimate records already in the world. It adds no record and draws nothing; a wrestler or pair without a record is left out. Its pair estimates match the next cards step's.
- *The Feuds tab:*
  - A Winter Classic strip names the feuds that can end there without going stale, by projected heat.
  - Each feud shows its heat now with an arrow, weeks built and whether it's on this week's card (red at the Cards step if it isn't). Below that, a timeline from this week to the Winter Classic: a heat bar per week, big shows tinted, the Classic filled, stale weeks hatched, ◆ where it could end and ★ at the Classic.
  - Then the booker's plan in one line, in this order:
    - "not on this week's cards, so it will end unless you book it" (at the Cards step);
    - "too young to end by December";
    - "past its peak … end it at" the next big show;
    - "save it for the Winter Classic" (with its projected heat);
    - "blow it off at the week-N big show … before it goes stale in week M";
    - "ready to end from …" for a feud still short of four weeks.
  - The ratings fed to the path are the booker's forecast for a semi-main loop bout. The view is this week's cards view, or the rebuilt one at the Office step or after Play ahead, so a plan is always there.
  - On Hard there are no bars and no heat figures in the plan or the strip; heat shows as letters.
  - The Feuds board (the wide table) is unchanged.
- *The loop card's banner,* a 40 px strip of crowd and ropes with no names, is removed from the lineup and the builder. Saturday's and the Winter Classic's banners stay.
- *Tests:* engine 952 → 954: the path's built weeks, end weeks and staleness; `bookerViewOf` draws nothing and matches the next cards step. Browser checks 96 → 98: at Normal and at Hard, the strip, a timeline ending at the Classic for every feud and the booker's plan, with no heat at Hard, and no loop banner. The week-47 and week-51 Feuds checks read the plan, and the board check reads its weeks cell.

**I138. The Codex review of D127–D130 (on commit ece6e3b).** Engine 0.17.1: the only output change is in the owner's books after a player's budget cut. AI runs are unchanged, and the calibration report matches 0.17.0 figure for figure.
- *P1, a chosen card size could be ignored:* a builder whose size the owner changed is now an edit (`Build.resized`, saved with the build), even with nothing booked. Approval waits for it, and delegation books the chosen size. One-click approval of a truly untouched proposal stays. "Use the booker's proposal instead" asks before discarding a build with anything in it ("Discard 2 locked bouts and your build…? Discard / Keep building").
- *P2, forecasts from different weeks:*
  - Every heat forecast in a builder (the forecast line, both feud calls, the finish options) reads the other card as the owner has it. That means its builder's booked bouts when he's building it, otherwise the draft, with only the promos the booked wrestlers keep.
  - "End it tonight" uses the finish chosen, not a clean one.
  - The Matchups heat column says it assumes this card only with a clean finish.
- *P2, the Feuds tab:*
  - The header and the timeline read one view: this week's cards view, or the booker's view rebuilt from the world, which now carries the turn share like the tick's. The heat no longer changes on reload. At the Office step the tab says the figures are provisional until the week's releases, turns and injuries are settled.
  - The timeline shows the heat going into each week (`HeatPathWeek.heatIn`), so the Classic's bar is what a blowoff there pays off. It's described as a planning scenario (booked every loop night with a dirty finish), not a forecast.
  - The Winter Classic strip separates three things: who can end there (tonight in the Classic week), whom the booker would save or end, and who is stale (as a warning). The booker saves or ends the strongest two, for the featured bouts.
  - The plan says "Can end tonight at the Winter Classic" in the Classic week, adding "and should" for a stale feud. A third eligible feud is told to end at an earlier big show or lower on the card, not to "save it".
  - On Hard the strip's order is the visible heat letter, then name.
- *P2, Talent:* a wrestler marked to turn can't be released, and the other way round. Each button says why, and the week's note says so too. The decision drops a turn for a wrestler being released, as a guard. Turning a wrestler who's out is allowed; the button says the turn and its four weeks of coming round start now.
- *P2, Hard:*
  - The refusal screen keeps the price of paying him but not the gate estimate or the share.
  - The Matchups heat sort uses the current heat he can see.
  - The week in review picks and explains rows from results alone.
  - Replay passes the run's level explicitly, so a reloaded Hard run replays on Hard.
- *P2, the owner's books (engine 0.17.1):* `WeekRecord.oneTime` is the event budget's gross spending, and a refund is `oneTimeIn`. Both are kept out of the recurring outflow and net, so a cut's refund no longer reads as extra running cost in the owner's buffer.
- *Calibration:* the report now carries the three paired 100-territory reruns: neutral finish factors 80.4% → 79.2%; 0.85/1/1.05 → 80.2%; 0.88/1.02/1.07 → 80.0%. Codex's recommendation, kept: the O106 rule and the recorded miss stand, and launch occupancy is to be tuned separately with headroom (BACKLOG 28).
- *Polish:*
  - Easy's crowd range is called "a central planning range", and the Matchups tooltip on Easy says so too.
  - The hand-off preview says "your pairing · booker's details" when the booker filled in the details.
  - Typing a length in Other clears the preset button.
  - Opening a night in the wide calendar keeps focus on that night.
- *CI:* the GitHub `browser` job ran green on the D129 and D130 pushes (for example run 46378565941 on main).
- *Tests:* engine 954 (the books' gross one-time figures; `bookerViewOf(world, c)`). Browser checks 98 → 103, each reproducing Codex's scenario:
  - a four-bout resize can't approve the stock card, asks before discarding, and delegates four bouts;
  - turn and release are exclusive;
  - the Feuds heat is the same after a reload, and marked provisional;
  - territory 24's Classic week separates eligible, recommended and stale;
  - a reloaded Hard run replays on Hard.

**I139. D131: the weekly flow, and the Winter Classic's look.** Page only; the simulation is unchanged (engine 0.17.1).
- *J1, the week's opening:* no builder opens by itself. The Cards step opens on the booker's running order under two choices: Run the booker's card and Book the main event. On an ordinary week Run is the primary action, and it fits without scrolling at 1280×800 and 390×844. On a big Saturday or the Winter Classic, booking that card's main event is primary. The sticky bar offers Approve and run only once the cards differ from the booker's, so there's never a second "run". The lineup no longer repeats the book button for the card the choice already offers.
  - The booker's planned blowoffs are listed under the choices: "The booker plans to end 3 feuds this week", each with where it is and a Keep it going link. That link edits the draft or, while building, is remembered (`builds.keep`, saved with the week) and applied when the booker finishes a card (`keepGoing`). The list sits beside the hand-off too. Your own blowoffs are listed apart.
  - After a lock, the one primary action is Let the booker finish the card, in the next-step choice and the tray. "Booker completes the other N bouts" and "Booker completes the card" are the same action under that name.
- *J2, a tighter bout screen:* a chosen winner folds to one line ("1 Winner The Weasel, takes about 7 star power…, Change"), and focus moves to the finish options so Finish comes into view; a chosen finish folds the same way. Minutes stays open with its Other box.
  - The tray is one line (what's chosen and "53/91 min"; the full runtime sentence is kept for screen readers) plus one primary button. The others are links. Lock's reason stays visible only when the steps don't already show it.
  - At 390 px the tray drops from about 230 px to 136 px.
- *J3, three questions:* the Feuds tab tags each feud as Hottest feud (the crowd's investment), Best match on paper (the booker's star forecast for a main event at the next big show; not on Hard) and Can end, with a short note saying which question each answers. Matchups names the same three above its table, and adds "Stars win the rating; heat fills the house and is what a blowoff pays off" when the top two differ. The Classic strip no longer prints an empty "would save", and it sums up a long stale list.
- *J4, quick weeks:*
  - The Office step's week panel leads with a headline in the game's voice, for example "Harbor City sold out. Three towns missed the office's estimate.", or on a big night "Saturday in Harbor City: The Weasel beat "Steady" Sam Calder in the main event (3★ critic), ending their feud, before a sold-out house."
  - Under the headline come one "Try this week" line and, after Play ahead, a one-line recap with Dismiss. The tables (the played-ahead weeks, crowds, bouts and takeaways) fold under "The week's numbers".
  - "No forecast saved for this week" is gone; without a saved forecast the crowds simply show without forecast columns.
  - A refusal shows the card it hits (title, day and town) with its running order and the refused bout marked.
- *J5, the look:*
  - The Winter Classic has one poster (`classicPosterSvg`): a two-colour letterpress bill in HCW navy and oxblood on halftone newsprint, the name in condensed type, the date and hall, the main event set in type, and Harbor City's skyline with a lighthouse and crane over the harbour. There are no faces.
  - It heads the Classic week's choice and its booking screen (wide), marks the calendar's Classic cell (tile), and carries the result (tall), where a RESULT stamp sits below the bill so the names stay readable.
  - Big Saturdays get a type-led bill ("HCW presents · Saturday night in Harbor City", the main event, the date and seats) instead of the ring banner. The generic ring-and-spotlights banner and its enlarged portraits are gone from every screen.
  - Primary buttons get a little lift; secondary ones on the week's choice and the tray are quieter; the bout steps lose their boxes.
- *Tests:* browser checks 103 → 110:
  - the week's opening at desktop and phone size;
  - a big Saturday's primary, keeping a planned blowoff going, and finishing after a lock;
  - the phone tray and the folded winner;
  - the three questions;
  - the one-headline week, the folded recap, a Saturday's ring-first result and a refusal's card;
  - the Saturday bill, the Classic poster on the week, the calendar and the stamped result.

  Test helpers book through the week's choice (`buildLoop`, `openBig`) and run through it (`runCards`).

**I140. D132: saves, the first week, and pinned plans.** Page only; the simulation is unchanged (engine 0.17.1).
- *K1, saves:*
  - The title screen offers Continue (the autosave), Load Game and New Game; the masthead has Save as… beside Main menu.
  - Load Game lists the autosave, named slots and backups, each with the promotion, scenario, difficulty and week (for example "Harbor City Wrestling · Road to December · Hard · Week 41"), with Load, Export and Delete. Import reads an exported file back in as a slot.
  - Each new week first keeps the autosave as it stood as a backup; three are kept, and when storage is full the oldest backups go first. A named slot is never dropped to make room.
  - Every played week's decisions are logged in the save (`log`). A save from an older version is rebuilt by replaying that log on this one: a decision this version refuses goes to the office or the booker and is counted, the old file is kept as a backup, and the player is told once ("rebuilt on this version by replaying your decisions, so results may differ"). A save made before decisions were logged can't be rebuilt; it's listed with Export and "Start again with these settings".
- *K2, the first week:* a guide card at the head of the desk, offered on New Game ("Show me around my first week", on until a guide has been finished or skipped, then off by default):
  1. the office's price, with the price box outlined;
  2. "Choose its winner and finish" opens the booker's loop main event with his length;
  3. pick the winner and finish, then lock;
  4. Let the booker finish the card, and run;
  5. the result's headline, and Got it.

  Each step outlines the control it's about. On Easy each also says why the recommended choice works. Skip the guide works at every step. The first feud call explains "Blowoff" in one line with Got it, once for good.
- *K3, pinned plans* (`plans.ts`, pure and unit-tested):
  - Four kinds, each running to a big show or the Classic: keep a feud going until the show, end it at the show, a wrestler doesn't lose through the show, a clean win by the show. A feud's plan is pinned from its entry in the Feuds file ("Plan"); a wrestler's from his file, which Talent's names open. Ending is offered only at shows where the feud will be old enough to blow off.
  - "Your plans" sits under the head of the desk at the Office and the Cards. At the Cards each plan reads on track, or says how the cards break it ("…is booked to lose to The Weasel"), with a one-click fix: keep it going, make it the blowoff, put him over, give him the clean win, or (an end plan whose feud isn't booked) open the big card's builder with it as the blowoff main event. While a card is being built the check waits until it's finished or handed off.
  - Run, Approve and every hand-off ask first when the cards would break a plan ("Before you run: this breaks one of your plans", with the fixes, Run anyway and Not yet). Play ahead pauses at a week whose booker's cards break one.
  - After each week the plans it decides are settled (met, or missed with why) from what happened in the ring: the week's headline adds "Your plans: ✗ … lost to …", and the play-ahead recap notes them. Plans are saved with the game and replayed with a rebuilt save.
- *Tests:* unit tests for the save list (`saveInfo`) and the plans (conflicts, fixes, settling, validation). Browser checks 110 → 118: Save As, Load Game, backups, export and import, a rebuilt save and an unrebuildable one; a newcomer's guided week on Easy, Skip, and the blowoff note; plans from Feuds and a wrestler's file, a clash and its fix, Run asking first, a reload, and a missed plan in the headline.
  - Browser checks set the returning-player flags after the first load, not in an init script: storage written by an init script at document start was sometimes lost on a later reload of the file:// page.
  - Export goes through the published page's file-save service (the `downloads` capability), which asks the viewer to confirm: the viewer blocks a plain download link, so Export did nothing on v36. Opened as a local file, where there is no such service, it keeps the plain link.

**I141. The Codex review of D131–D132 (on commit a5cc7a9).** Page only; the simulation is unchanged (engine 0.17.1). The reviewer blocked the next beta on save integrity first, then on the card that runs honouring what was approved.
- *P1, saves:*
  - **Storage full.** New Game keeps the current campaign as a backup first and replaces nothing if that backup can't be stored. Loading another save needs the same backup. Nothing is deleted before the replacement is written.
    - The autosave makes room by dropping the oldest backups, one at a time, never the backup just made to switch games, then retries.
    - The saved-week marker moves only once a write lands, so a failed week is backed up and saved again next time.
  - **A slot is one key** (`slots.ts`): its description on the first line, then the save, written in one step. A slot can no longer be stored without being listed, or the other way round. K1's slots (the save alone, described in the old index) still read; the index is no longer written.
  - **Rebuilds need a complete record.** A save is rebuildable only with one log entry per played week, in order, from the scenario's first week through the saved week (`completeLog`). The replay must also reach that week, or the original stands.
    - A save resumed from before decisions were recorded is listed as "its record of decisions is incomplete": exportable, with Start again, never rewound.
    - A newer version's save is listed as such, and a file without a save's shape is "not a Payoff save". Odd week values show no week rather than throw.
  - **Continue doesn't rebuild to draw the title.** The rebuild happens on the click: the exact source text is backed up first (whatever changed: version or rules), and the rebuilt game and its acknowledgment are saved at once, so a reload doesn't rebuild or back up again.
  - **The finale keeps its campaign.** Main menu no longer deletes the finished game. The finale offers Save As and Export (the masthead's Save as… and "Save or export this campaign"), and Load Game lists a finished run at the week it finished ("Week 51 · finished").
  - A damaged autosave's Discard keeps it as a backup first.
- *P2, the card that runs:*
  - **One plan check, at commitment.** Before any week commits, whichever button got it there (Run, Approve and run, every delegation, Run the week, Play ahead, a refusal's or recovery's delegation), its plans are checked against the cards it will actually run. These are read back from the week's result after refusals and recoveries are settled (`cardsRun`). A clash stops it with the week's decisions kept, and the desk shows the question. Play ahead stops at that week ("Paused … its decisions are kept for you to fix or run").
    - The approval-time and hand-off gates are gone. The strip still flags clashes at the Cards step, and after approval it shows them from the cards that will run.
  - **Run anyway covers exactly what it was asked about** (`planKey`: this save, week, the cards that run and the plans). On acceptance it's checked again: a new plan, an edit or a fix asks again. Loading another save or starting one clears any pending question.
  - **Fixes are bout edits by match ID** (`BoutEdit`), applied to the cards as they are when clicked: the draft at the Cards step, the approved cards after. An unrelated edit made since is kept. When two protected wrestlers meet, the text and the fix name who then loses.
  - **Feud plans:**
    - *End* is met only by a blowoff at its show; a feud that ends apart that week misses it.
    - *Keep* and *end* are flagged in any week before the show when the pair has no match and no promo between them on either card, since that ends the feud. This warning has no fix.
    - "Book it as the main event" is offered only for wrestlers on the roster after the Office, and only with a big card.
  - **The week's Run button follows inline edits** (label, state, and whether the bar's Approve and run shows).
  - **Keep it going holds for the whole week:** in a hand-off, a card that isn't being built has the booker's blowoffs of kept feuds turned into continuations too.
  - **The guide:**
    - "Choose its winner and finish" picks up a loop card already being built instead of replacing it.
    - Any first week played (even delegated from the price step) moves the guide to its result.
    - A step whose controls aren't on screen moves to one whose are (`reconcileGuide`). With no loop card being built, the details step shows the booking step again.
    - The copy says a feud ends at a blowoff or when the pair stop working together.
- *Recovery and portability:*
  - Load Game is always on the title, so Import can be reached from an empty browser.
  - Import checks a file before storing it. A current save is stored as checked (re-serialized, not verbatim); an older one with a complete record is rebuilt and stored rebuilt; anything else is turned away with the reason, and nothing is stored. Plans about wrestlers the world doesn't know are dropped on load.
  - Export waits for the published page's file-save service, with the button showing "Preparing…", and never falls back to the link the viewer blocks. Cancelled, busy, a refused file type and an unavailable service are told apart. A local browser keeps the link.
  - File names are built from the promotion, level and week only (`safeFileName`), never a slot's own name.
  - **Two tabs:** when another tab saves the game, a tab left behind stops with "This game is open in another tab" and Reload, so it can't overwrite the newer week. A write of exactly what this tab last saved is ignored.
  - Load Game's backup note now says when backups are taken (the first save of each new week, so after Play ahead the backup is from before the jump).
- *Polish:*
  - Load Game's actions are named in context ("Load: …", "Export: …", "Delete: …").
  - Import's label shows keyboard focus (the input is inside it).
  - Focus returns to the plans after a fix or an unpin, and to the desk after the guide.
  - Long save names wrap; the finale heading wraps.
  - The wide Classic poster keeps its title block and main event in separate columns, compressing a line that would overflow.
  - On a big-show week the loop is "Tuesday to Friday" everywhere it's named.
- *Calibration report:* a rerun that changes several constants together is labelled a candidate setting, not attributable to any one constant. The report's wording says only a single-constant rerun is causal. The numbers are unchanged.
- *Tests:*
  - The browser suite now serves the page from a local HTTP origin instead of file://. The unexplained file:// storage loss is not chased further: storage for file URLs is undefined behaviour.
  - `runCards` clicks Approve and run instead of recursing.
  - The J1 keep check now requires a planned blowoff.
  - Browser checks 118 → 134, one per reported scenario: full storage (autosave eviction, Save As, New Game), a gapped log, an unrelated import, Load Game in an empty browser, the plan check on Keep my edits and play ahead, a fix keeping another edit, a new plan voiding Run anyway, the Run label, Keep it going for an untouched Saturday, the guide with a locked bout and after a delegated first week, Export through a slow service, two tabs, a long name at 390 px, poster fit, and the finale.
  - Unit tests cover the classifier (complete log, gaps, newer, not a save, odd weeks, finished week, unknown plan subjects) and the plans (unbooked feuds, end by blowoff, roster-aware fixes, protected tradeoffs, edits by bout).

**I142. Closing I141: the remaining exact-path checks, and what a save file holds.** Page only; the simulation is unchanged (engine 0.17.1).
- *Hidden ratings in save files (accepted, documented):* a save, exported or not, is the whole game: the world with every wrestler's true grades, hidden ratings and the office's estimate records, because resuming or rebuilding needs all of it. A player who opens an exported file can read what the office can't see.
  - Kept as it is. Obscuring the file wouldn't stop a determined reader, and it would make a save harder to inspect when something goes wrong.
  - The page says so where files are made: Load Game ("A save file is the whole game, so it also holds what your office can't see…") and Save As, beside Export.
- *Checks for the exact paths the review reported* (browser checks 134 → 144), territory 2:
  - Week 40:
    - protecting both wrestlers of the loop main event names the tradeoff ("Put Calder over (The Weasel then loses)");
    - Complete my card and play ahead stops at the plan check;
    - a plan pinned after Approve and review is checked by Run the week;
    - loading another save drops a pending question;
    - a fix taken inside the question keeps an earlier edit to another bout (the semi-main stays at 17 minutes);
    - loading another save with no room for a backup loads nothing.
  - A rebuild whose replay stops short of the saved week is refused, and the original stays, exportable.
  - Week 43:
    - Calder refuses his loop DQ loss. Delegating from the refusal stops at the plan check with the question on the desk.
    - Answering the refusal with "Change the finish" changes the loop result. The check then asks only about his Saturday loss, which shows it reads the cards as the refusal left them.
    - An End plan for Sid Tully vs The Midnight Condor, with their bout taken off both cards, misses with "not with a blowoff". With Gil Boyle released at the Office, "Book it as the main event" isn't offered for his feud.
  - Discarding the guide's build brings back its booking step.
- *Unchanged, as I141 says:* backups are taken at the first save of each new week (once per Play ahead), and focus moves explicitly only when the guide ends, not between its steps.

**I143. D133: the December plan, the featured bout, and closing the loop.** Page only; the simulation is unchanged (engine 0.17.1).
- *L1, the December plan:*
  - **The shortlist.** The Feuds tab opens on "Plan December: who headlines the Winter Classic?", with up to three pairings, each one that can be blown off at the Classic if booked together every week (`headlinerCandidates`, `toClassic`):
    - a running feud, from now;
    - a new pairing, from the start week that brings the most heat into the Classic (searched week by week).

    They're tagged for different reasons: **Best shot at 4★** (the booker's forecast for a Classic main event; not on Hard), **Hottest going in** (running feuds only, the crowd's investment; on Hard, the hottest now by its letter) and **Biggest draw** (Star Power). Each says how long it has built, whether it will be stale by the Classic, and, for a new pairing, when to start it and which feuds it would break up.
  - **Stale isn't disqualifying.** By week 51 every running feud in territories 2 and 24 is past `MAX_RUN` (10 weeks), yet each can still be blown off there; staleness drains heat, and the heat going in already counts it. So the shortlist ranks rather than excludes.
  - **Make it the headliner** pins one end plan for the Classic (`Plan.headliner`; one at a time).
    - The panel then shows the feud at each remaining big show (could end here, still building, stale) and the next thing it needs. That's "Start it in week 41", "Book them together this week, or the feud ends", "On the card together this week ✓", or, at the Classic, "book it as the main event and end it".
    - **Book this pairing** puts the pair into the loop card's builder as its main event.
    - Until a headliner is chosen, the Office and the Cards show a one-line "Plan December" link to it (not during the guide).
  - **Plans for a pairing that hasn't started:** they aren't flagged for not being booked until it's the last week the feud can start and still end at its show. Then the warning offers **Book this pairing** (`PlanContext.running`, `minWeeks`).
- *L2, the featured bout:*
  - **Choices first.** A bout being built opens on cards rather than the table: any plan due tonight (the headliner first, or a headliner pairing due to start or to keep on the card), then the booker's own pairing for the slot, each with its feud status and forecast and **Book this pairing**, then **Choose another matchup**, which opens the full table.
  - **Picking moves you on.** Picking a pair, by any means, folds the list, and so does "Booker suggests this bout". Focus goes to the next unanswered decision: winner, finish, minutes, the feud call, then Lock (`nextDecision`). Focusing a step lands on its first option and brings it to the middle of the screen, clear of the sticky tray.
  - **A blocked Lock** shows "Next: Choose the winner" (or whatever's missing) as a link that goes there.
  - **On a phone** each matchup is one full-width row (pairing and Book on top; stars, heat and feud below). Long names wrap, and the page stays 390 px wide.
- *L3, closing the loop:*
  - Under each week's headline is one line for each owner decision that changed something (`decisionLines`, `WeekReport.decisions`):
    - **a refusal's answer, and what came of it**, for example "Calder refused his loss: you changed the finish. Calder beat The Weasel by DQ on all four nights (3★ critic, average). On Saturday, as booked: The Weasel beat Calder clean.";
    - **the main events the owner booked** (changed from the booker's; noted when the cards are answered, `Save.mine`), and how they came out;
    - **a cash swing**, linking to the Books;
    - **a broken finish**, linking to the Inbox.

    Each bout is told once. Plans kept or missed keep their own line.
  - **The finale.** The poster bills the night's actual main event and its real result (it had shown the judged blowoff as MAIN EVENT). The judged blowoff stays beside the goals, and "Your plans this season" lists every plan with ✓, ✗ or "not settled" and why.
- *Smaller findings:*
  - A new game opens on the takeover introduction, focused, instead of scrolling past it.
  - The Office's last-week crowd names its loop nights ("3,322 over 4 loop nights at $2.25; Saturday 4,000"), on Hard too.
  - A Classic blowoff whose range crosses 4★ is "able to clear the 4★ goal: the range 3.5–4.5★ crosses it", not "on course for".
  - The question before a run has **Change the cards** beside Run anyway.
  - Load Game shows each save's stage (At the Office, Office done, Cards approved, Classic finished).
  - An exported named save carries its name and comes back under it on import.
- *Tests:*
  - Browser checks 144 → 149:
    - the territory 24 shortlist and headliner tracking;
    - the choices-first picker, folding, focus and Lock link at 390 px;
    - the decision lines for an owner-booked main event and a refusal;
    - Change the cards, save stages and a named round trip.
  - Older builder checks open the full list with "Choose another matchup" (the `openList` helper).
  - Unit tests cover headliner wording, a pairing not yet started, and the flag's validation.

**I144. D125's leftovers: the crowd a card should draw, and the Books' trends.** These close what remained of D125 after E1 (I123, trimmed by D127 G2), E3 and E4 (I128) and E5's week in review (I125). The simulation is unchanged: one new read-only engine module that draws nothing, and the engine stays 0.17.1.
- *The card's crowd (E2 card level, waiting on E1 since I122):*
  - **The engine.** `cardDrawEstimate` (`ai/draw-forecast.ts`) is the show appeal's card term (§5.2): the top three advertised matches' appeal, from slot, heat, Star Power, alignment and hype, on the booker's own estimates. Everything else in a show's appeal is the same for any card that week, so two cards compare by it alone. `drawFactor` = (this card's draw ÷ the base card's)^0.8, demand's exponent on appeal (§5.3). `priceForecast` takes it as an optional factor on each town's demand, before the hall's cap.
  - **On the Cards screen.** Under the loop card's star forecast: "Expected crowd with this card: about 5,636–7,387 on the loop, against 5,897–7,545 with the booker's (−4%)", at the chosen ticket price, live as the card is edited. A change that doesn't move the draw (a length, a winner, a finish) says "the same draw as the booker's card".
  - **By level.** Crowd only, no money (D127 G2). Easy shows its central planning range. Hard says it in words: "a bigger draw", "a smaller draw" or "about the same draw as the booker's".
  - **What it assumes.** The base is the Office's price forecast, which assumes cards like recent ones; the booker's proposal stands for those.
- *The Books' trends (E5):* from the second week, above the week table, three single-series column charts (gate, crowd and net by week, Saturdays included) and occupancy by town as a heatmap.
  - The charts follow the house chart rules: one hue, columns at most 24 px with a rounded data end on a zero baseline (net can go below it), the latest value labelled, and a tooltip on every column.
  - The heatmap is one hue, fuller is darker, with a 2px gap; Saturday shows are their own row; each cell's tooltip gives the crowd and the hall, with an Empty–Full scale.
  - The week table below is the table view. Light and dark use the theme's accent and text tokens.
- *Tests:*
  - Engine 2 new: a card against itself is 1, a weaker main event draws less, nothing in the world changes, and the price forecast scales and stays capped.
  - Browser checks 149 → 151: the crowd line (a length edit, a moved main event, Hard's words) and the four charts, with sane dollar figures.

**I145. The Codex review of 30233bb (R8): save integrity first, then plans, the shortlist and feedback.** Codex held the beta on three save-integrity paths and reported five P2s and four smaller findings. All are fixed. The simulation is unchanged; the booker's view gains a read-only story-angle flag, and the engine stays 0.17.1.
- *P1, save integrity:*
  - **No write over newer progress.** Every autosave write first checks that the stored autosave is the one this tab expects (what it last wrote, or what it found when it took the game over). If another tab has saved since, the tab stops with Reload, whether or not a storage event reached it. Continue and Load Game's autosave row read the autosave when pressed, and the title and Load Game redraw when another tab saves. A title tab left open can no longer continue the save it found and write it back over a newer week.
  - **The finale is never silently unsaved.** If the Classic's save fails, the finale shows the storage warning with Export beside it. Main menu and Replay retry the save. If it fails again, the finished campaign stays on screen with Export it, Leave without saving, or Stay.
  - **Discard keeps the only copy.** Discard clears the autosave only after its backup is stored, and only if the autosave is still the one it backed up. With no room for a backup, it stays, with Export it and a permanent delete that is asked twice ("Delete it permanently…", then "Yes, delete it permanently").
- *The backup rules (Codex's other findings):*
  - Only a load that rebuilds now keeps the original: `rebuilt` records where a save came from and no longer triggers a new backup on every Continue.
  - The original of an autosave rebuilt on this version is kept as a named slot, "Before the rebuild (version …)", so no rolling backup drops it.
  - The backups held this session (the game replaced by New Game or Load) are protected from Save As, Import and the rolling trim, as well as from the autosave.
- *P2:*
  - **A headliner plan is kept only as the main event.** At the Classic, a headliner booked to end lower on the card is a plan conflict: "booked to end tonight, but not as the main event". Its fix, **Make it the main event**, swaps the two bouts' pairings and bookings, so each slot keeps its place. Settlement needs the blowoff in the big show's last bout ("ended at the show as its main event, as planned"). An ordinary End plan is still kept by any blowoff at its show.
  - **The shortlist belongs to its campaign.** The cache is keyed to the territory and to the view it was worked out from, and New Game and Load clear it.
  - **December claims use December's heat.** The star estimate for the Classic's main event now reads the heat the pair is projected to go in with, as the heat label does ("about 3.5★ on paper as the Classic's main event, with that heat"). On Hard the office uses today's heat.
  - **Biggest draw means draw.** It ranks by the pairing's appeal as the Classic's main event (§5.2, new engine helper `boutDrawEstimate`), not by combined Star Power.
  - **Start weeks.** A new pairing shows its best start and its last start apart.
  - **Feuds a new pairing could end.** Every feud a new pairing could displace is named, a wrestler's second feud included, with "it could end … unless that pair keeps working together each week too (a promo counts)".
  - **The plan check reads every night.** `cardsRun` keeps each loop night's version of a bout (a substitution can change it between nights) and only the promos that ran (`ran: false` no longer counts as working together). Bouts are read as booked, never as a double-cross turned them. Settlement still reads actual winners.
  - **Owner actions are credited however the week runs.** Play Ahead with Keep my edits notes the kept edits as the owner's; a plan's fix at Ready adds its bouts to what was already credited.
  - **"As booked" is checked.** A refusal's line says "On Saturday, as booked" only when that bout had no refusal of its own and no broken finish, and went the way the approved card had it.
- *Smaller fixes:*
  - **The tray's Next link.** It is built from the same reason Lock gives, and refreshed in place as a length is typed. A bad or too-long length ("Book it in whole minutes, 1 to 60") links straight to the length field.
  - **The card's crowd says what its range assumes.** "The range assumes the booker's card draws like recent weeks' cards." The comparison between two cards is unchanged.
  - **Story angles in the draw estimate.** A running story angle's hype now counts in the draw estimate, as it does in the engine: `BookerPair.storyAngle`, set only when true.
  - **The Books' figures are readable as text.** The Books table gains a Crowd column. The heatmap has a folded "Occupancy as a table" (town with Saturday apart, week, seats filled, % full), and its accessible name points to it.
- *Tests:*
  - Unit tests:
    - a headliner booked as the semi-main, flagged and swapped to the top;
    - settling a headliner by a main-event blowoff, and an ordinary End plan by any blowoff;
    - `boutDrawEstimate`, covering projected heat, a story angle and an unknown wrestler.
  - Browser checks 151 → 161. New check 44:
    - a title tab left open continues the newest autosave;
    - a save written behind a tab's back stops the tab instead of being overwritten;
    - Discard with no room for its backup keeps the save, offers Export, and deletes only when asked twice;
    - a headliner booked below the main event is caught before the Classic and fixed;
    - a Classic whose save fails warns on the finale and asks before leaving;
    - territory 24's shortlist after territory 2 matches a fresh territory 24;
    - 61 minutes keeps a Next link to the length field;
    - an edit kept through Play ahead, plus a fix at Ready, is credited in the week's lines.
  - Updated browser checks:
    - check 37: the migration original is a named slot, and continuing again adds no copy;
    - check 43: the Books table's Crowd column and the occupancy table.

**I146. Ready to host: ownership, typefaces, the tentpole's name and privacy.** These come before putting the game online for playtesters. The simulation is unchanged, and the engine stays 0.17.1.
- **Ownership.**
  - A proprietary `LICENSE`: © 2026 Joshua Smith, all rights reserved.
  - Both package manifests are marked `"license": "UNLICENSED"`, npm's word for proprietary.
  - The title screen shows "© 2026 Joshua Smith. All rights reserved."
- **The typefaces come with the page.** Big Shoulders Display (700, 800), Public Sans (400–700) and IBM Plex Mono (400, 600) are all under the SIL Open Font License 1.1. They no longer load from Google Fonts:
  - The build inlines each weight's Latin subset as WOFF2, from Fontsource's packages (pinned dev dependencies).
  - The page makes no outside request and works offline, which the desktop build will need too. It grows from 684 KB to 855 KB.
  - Each font's copyright notice and licence go with it, as the OFL asks: in `third-party/fonts/`, cited by `LICENSE`, and as inert text at the end of the built page.
  - The title's **Credits** names the three typefaces and their licence, and says every name, promotion and event in the game is invented.
- **The tentpole is the Lamplight Classic** ("Harbor City Lamplight Classic"; the designer chose it from four proposals). The NHL uses "Winter Classic" for its outdoor game.
  - `promotionProfile` reads a world saved under the old name with the new one.
  - The map labels the Classic's Saturday "Sat · Classic", which fits beside the other towns.
- **Privacy.** The title says "Payoff collects nothing: your games are saved only in this browser."
- **The lineup at laptop widths.** Found while checking the rename's screenshots, and already in v42: between 861 and about 1,350 px wide, the lineup's fixed columns beside the Files column left the matchup a few pixels, one letter per line. The stacked layout now follows the lineup's own width (a container query at 840 px), not the window's. At 1100 px each bout stacks; at 1400 px the table keeps a 262 px matchup column.
- *Tests:*
  - Engine: `promotionProfile` names the Lamplight Classic and reads an old world's Winter Classic as it, leaving other profiles alone.
  - Browser checks 161 → 164. New check 45:
    - the fonts load with every request outside the page blocked;
    - the title shows the copyright, the privacy note and the credits, and the page carries the three licences;
    - a save made under the old name shows the Lamplight Classic;
    - the lineup's matchup has at least 200 px at 1100 px.
  - Older checks now expect "Lamplight Classic".

**I147. Hosting the playtest on Cloudflare Pages, behind Cloudflare Access.** The designer chose Cloudflare Pages with Access as the first real home for playtests. The repository side is done here; the account side is written out in `docs/HOSTING.md`.
- **The deployable site.** The web build also writes `packages/web/dist/site/`. Pages builds it with `pnpm build:web` and serves that folder.
  - `index.html` is a full document: title, description, light and dark theme colours, and an inline "P" icon in the accent colour.
  - `_headers` sets a strict content security policy: nothing loads but the page itself (inline script and styles, inlined fonts and icons; no network connections, frames or forms). It also sets `nosniff`, `no-referrer`, a closed permissions policy, and `X-Robots-Tag: noindex, nofollow` while the playtest is private.
- **Tests run against the deploy folder.** The browser checks serve `dist/site/index.html` with the headers from its `_headers` file. In every check, anything the content policy blocks counts as an error. Check 45 confirms the policy and the no-index header are served. Browser checks 164 → 165.
- **Access.** Testers are allowed by email address and sign in with a one-time code, and the gate comes down by deleting one Access application. The Pages toggle alone protects only preview addresses, so the application has to be extended to the production hostname, as `docs/HOSTING.md` explains.

**I148. A feedback address for the playtest.** The game has its own address, payoffwrestling@gmail.com, kept apart from the designer's personal one.
- The title shows "Feedback and bugs: payoffwrestling@gmail.com", a mail link with the subject "Payoff playtest feedback".
- The finale asks: "How did that feel? Send what worked, what confused you, and whether you'd play again". Its mail link's subject names the run, for example "Payoff feedback: territory 2, Normal, won". The subject carries only the territory, the level and the result, and nothing is sent unless the player sends it.
- Mail links are ordinary navigation, so the site's content policy allows them.
- *Tests:* check 45 checks the title's link, and check 36 the finale's. Browser checks 165 → 166.

**I149. The playtest is served by a Cloudflare Worker, not Pages.** The designer's first deploy created a Worker, `payoff.jtsmith509.workers.dev`, from the dashboard's "Hello world" starter: Cloudflare now defaults new sites to Workers. Rather than start over on Pages, the Worker serves the site.
- `wrangler.jsonc` at the root names the Worker `payoff` and gives it one job: serve `packages/web/dist/site` as static assets, with its `_headers`. A Wrangler dry run reads both files.
- Workers Builds connects the Worker to the repository. It installs the dependencies itself, then runs `npx wrangler deploy`, which builds the site first through the config's `build.command` (`pnpm build:web`). The first build ran without one: it cloned the commit before the config arrived and had no build step, so the deploy found no site.
- Access is one click on the Worker: Settings → Domains & Routes → Enable Cloudflare Access, for both workers.dev and preview addresses. Its policy allows the testers' emails, and requires the one-time PIN login.
- `docs/HOSTING.md` is rewritten for this route. I147's Pages steps no longer apply; the build output and its headers are the same.
- *Done, 2026-12-01.* The Worker serves the build, byte-for-byte identical to `dist/site/index.html`. Played from the live address in a browser, it ran a week with no errors, the fonts loaded and the game saved. Its headers are served.
- *Access.* Access covers all traffic. The policy for now is Cloudflare's "Cloudflare account" (the owner only): the Worker's access dialog offers only ready-made policies until a custom one exists. From the build container, the address answers with a 302 to the team's Cloudflare Access sign-in, and the game isn't served. The testers' email policy comes when the playtest starts (`docs/HOSTING.md`, step 3).

**I150. First-impression pass: shorter copy and a link preview.** Before testers arrive, the first session was measured screen by screen: the title, setup, the guided first week, the result and Feuds. Each was checked at 1280 and 390 px, counting the words a player can see. The layout and art held up. The weight was copy: every control carried a full sentence, and a few warnings read like formulas. The simulation is unchanged; one engine warning is reworded.
- **Copy, one short plain sentence each:**
  - The difficulty descriptions on New Game ("Projections as ranges, only as sharp as your staff"), and the first-week guide's offer ("four short steps through your first week; skip any time").
  - The guide's steps: the Office, the main event's winner and finish (the feud-ending lecture is gone; the blowoff is explained where it's chosen), and how it went.
  - The Office: the gate line, the December budget ("You can change it later, but late money buys less") and the delegation note.
  - The Cards: the same-side warning, now "Two faces in the third bout: with nobody to boo, the crowd holds back (×0.85). Put a face against a heel to give them a side." It was "works at 0.85× its base quality, where a face against a heel runs 0.70–1.30×…". The crowd line's basis is now "Ranges are based on recent weeks' cards."
  - The map caption and the week report's footnote.
  - The Feuds tab's three notes: the headliner shortlist, the tags key ("Hottest feud sells the house… Best match on paper wins ratings… Can end means old enough to blow off") and the heat basis.
- **Less on screen in the guided week:** "What the booker will book" starts folded while the guide runs; it's open as before afterwards.
- **Measured** at 1280 px, the visible words on each screen, sidebar included (much of the sidebar is calendar labels): setup 191 → 140; the guided Office 477 → 440; the guided Cards 646 → 605; the guided builder 723 → 687; the result 619 → 585; Feuds 872 → 786.
- **The link preview.** The site's `index.html` carries Open Graph and Twitter card tags: the title "Payoff · a wrestling promotion sim", a description, and a 1200×630 image.
  - The image is the title screen without its menu, rendered by `packages/web/scripts/og-image.cjs` and kept at `packages/web/public/og.png`; the build copies it into the site.
  - The address comes from `PAYOFF_SITE_URL`, by default the workers.dev one.
  - While Cloudflare Access is on, link previews show nothing, because the preview fetcher can't sign in. The card appears once the gate comes down.
- *Tests:* the crowd-line check follows the new wording.

**I151. D134 built: tabs across the top, and the feud planner.** The simulation is unchanged. The engine gains one read-only function, `scriptedHeatPath`, and stays 0.17.1.
- *M1, the tabs:*
  - **This week · Feuds · Roster · Inbox · Books** run across the top in a sticky bar at every width, replacing the right-hand sidebar and the phone's Desk/Files/Results switcher. On a phone the tab icons are dropped, so all five fit at 390 px.
  - **This week:** one centred column holding the takeover, the recap, the week's headline, the desk, last week's report and the goals.
  - **Feuds:** the planner, the December plan and the feud timelines, then the full Feuds board (formerly a pop-up).
  - **Roster:** the full Talent screen. The sidebar's compact roster is gone.
  - **Inbox and Books:** as they were.
  - **Navigation:** buttons that opened a sidebar file or a board switch tabs. Booking a pairing or applying a plan fix brings you to This week. Escape on another tab returns to This week.
  - **Removed:** the month calendar, its dialog and the sidebar's Calendar file. The territory map now sits beside a planned week's nights.
- *M2, the planner (Feuds tab):*
  - **Lay out a feud:** pick two wrestlers, or a running feud from "Your feuds", and the show it ends at. Only big shows the feud will have run long enough for are offered.
  - **Defaults, the booker's way:** the bigger draw goes over, dirty, every week; the blowoff is clean, the face winning when there is one.
  - **Each week:** shows its beat, heat in and out (in the blowoff week, the heat it pays off) and the booker's stars. A week opens to set the winner and finish.
  - **One plan per wrestler at a time:** a wrestler can't be in two scripts in the same weeks.
  - **Storage:** scripts are saved with the game (`Save.scripts`, validated on load and kept by a rebuild). Each has a companion End plan (`script-<id>`) for the plan check and the season's record. Removing a script removes its plan.
  - **The headliner:** "Make it the headliner" lays out a script to the Classic from the week it should start, unless it clashes with another script; then it stays a plain plan, as before.
- *The booker follows it:*
  - **Where it plugs in:** `stepScripted` wraps the engine's step, so a cards decision's proposal is `scriptedProposal`: the script's bouts locked in (the slot the booker gave the pair, or the highest open; the blowoff on the big card), and the rest completed by the booker's own `completeCard`.
  - **What uses it:** the week's running order, Run the booker's cards, "the booker's version", Delegate, Play ahead and the week review's comparisons.
  - **When a script changes:** the proposal follows it, unless the owner is already editing the cards.
  - **Strays:** the plan check flags a card that strays from the week's beat (`scriptConflicts`: not booked, or another winner or finish), with **Book it as scripted** or **Book this pairing**. The blowoff week is the End plan's.
- *M3, the impact:*
  - **Heat, week by week:** `scriptedHeatPath` is `heatPath` with each week's own finish and the blowoff where the script ends it. It starts a feud for a pairing that has none, and stops at a skipped week.
  - **Night by night:** the town, the crowd and the gate at today's price (from the office's forecast), and the winner's running star-power total. This shows the gate on Normal too, because the designer asked for crowd and gate here; elsewhere D127 G2's crowd-only rule stands.
  - **Hard:** the beats and the heat's letter only, with no numbers.
- *Tests:*
  - Engine: 4 for `scriptedHeatPath`.
  - Web: 3 for the scripts (each week's beat, strays and their fixes, validation).
  - Browser checks 166 → 169:
    - checks that read the sidebar now read the active tab, and act on the desk from This week;
    - check 7's month calendar became the planner's dated weeks to the Classic;
    - new check 46: the tabs; laying out a feud with each week and five nights; the cards booking the script; a stray flagged and fixed; a reload; 390 px; Hard.

**I152. D135 H built: a feud script that slips.** Codex's plan review found it: a script whose feud missed a week (and so restarted, with fewer than `BLOWOFF_MIN_WEEKS` built) still proposed its blowoff. The engine turned the card away, and Delegate and Play ahead submitted that card. The simulation is unchanged; the engine stays 0.17.1.
- *The booker never proposes a blowoff the feud can't have:*
  - `scriptedProposal` books the end week's bout as an ordinary bout when the pair's running feud has fewer than `BLOWOFF_MIN_WEEKS` weeks built.
  - `stepScripted` checks the scripted proposal with `stepWeek` and falls back to the booker's own proposal if the engine would reject it, so Delegate and Play ahead never submit a card the engine refuses.
  - A headliner's script takes the main event slot.
- *The plan check says why:* in the end week, `scriptConflicts` says "X vs Y has run N weeks, so it can't be blown off here: a blowoff needs 4", with **Reschedule the blowoff**. That replaces the End plan's own "isn't booked to end tonight" for the same plan (`withScriptConflicts`).
- *A script has a state* (`FeudScript.state`, `settled`; validated on load):
  - after each week, `settleScripts` marks a running script **missed** when the pair wasn't booked together, the feud ended apart or was blown off early, a wrestler left, or its end week passed without the blowoff; and **completed** when it's blown off in its end week;
  - a missed script books nothing more. The Feuds tab shows it with why, **Reschedule from this week** (to the first big show the feud can reach from now, keeping the beats set for the weeks it still covers) and **Remove it**;
  - a completed script drops out of the planner after its week.
- *A script and its plan go together:* Unpin on its End plan (the plans strip or the plan dialog) removes the script too.
- *Tests:*
  - Web: 2 new (the blowoff-too-soon conflict and its dedupe; settling each way), and validation of the new fields.
  - Browser checks 169 → 171: new check 47 lays out a script blown off too soon, plays ahead and delegates (no card turned away), sees the plan check's reason, the script marked missed, and Reschedule laying it out to the next reachable show.

**I153. D135 S1 built: scenarios, the save identity and the year-end checkpoint.** Road to December plays exactly as before; the engine is unchanged and stays 0.17.1.
- *The scenario registry* (`packages/web/src/scenarios.ts`): each scenario has its id, title and New Game copy, how a run starts (`start`), its first week, whether the guide is offered, how far ahead it can be played (`horizon`), when it's over (`over`), how it's judged (`judge`) and whether it ends in a verdict or a year scorecard (`goals`). Road to December is the one entry; New Game, a rebuild and the end of a run all go through it.
- *Event dates from the calendar,* not from `scenario.endWeek`:
  - `nextTentpole(week)` is the Classic the run is building to. Once a run is over, it's the Classic the run ended at. It drives the masthead countdown, the planner's ends, the headliner panel and nudge, the plan shows, the poster, the feud outlook and the Feuds board.
  - `horizon()` is how far Play ahead and the pins reach: the scenario's end for Road to December, the year's end for the sandbox. `yearEnd` and `yearOf` are there for S3.
  - A show is "the Classic" when its calendar week is the tentpole.
- *The save identity:*
  - a save loads if its scenario is any registered one and its engine is this version or one in `COMPATIBLE_ENGINES`;
  - the list is empty while 0.17.1 is current; when S2 adds the draft API (0.18.0), 0.17.1 goes on it, so Road to December saves don't take the rebuild path;
  - a rebuild starts the save's own scenario;
  - a fixture, `test/fixtures/road-0.17.1-half-card.json`, is a real 0.17.1 Road to December save (week 40, a loop card half built, made by the page at `fb307ab`). It loads unchanged, both on this build and with a stand-in 0.18.0 that declares 0.17.1 compatible.
- *The year-end checkpoint* (`packages/web/src/year.ts`):
  - `Save.year` records the year's facts as each week commits: weeks played, cash in and out, the gate, the best-rated match (any slot), the biggest crowd, the Classic's house and main event, feuds blown off and ended apart, and each plan as it settles (with the week), and a fold;
  - after week 52 the year closes into `Save.reviews`, with the engine's own profit and Prestige for that year, and `lastReviewedYear` will record which review the player has seen. `reviewDue` says which one to show; the screen itself is S3;
  - a rebuild crosses year ends, recording facts and closing reviews as it replays, and keeps `lastReviewedYear`. It never stops for a review;
  - everything is validated on load, and dropped if damaged.
- *The archive shape:* `ArchivedWeek` and `archiveWeek`, a week older than the last 8 kept as its nights' crowds, houses and gates, its main event, the feuds it ended and its plans. They're defined now so S1's saves are forward-compatible; S3 uses them.
- *Labels:* save rows, export names and file names read "Year 2 · Week 3" (`year-2-week-3`) from a run's second year. Year 1, all of Road to December, keeps "Week 40", so the browser suite's exact labels stand.
- *Tests:*
  - Web: 10 new, for the registry and dates, the fixture loading unchanged and with a compatible engine, an unknown scenario, the year fields' validation, the year's facts, closing a year, the archive, and a real year that the office plays to week 52.
  - Browser checks: the whole suite, unchanged.

**I154. D135 S2 built: the draft in the engine, the opening allowance, and the balance harness.** Engine 0.18.0. Every existing run is unchanged. Road to December and stock worlds, and their events, hash the same as 0.17.1's over a full year on six and two seeds, so 0.17.1 saves are declared compatible and load as they are.
- *The pool* (`generateDraftPool`, `packages/engine/src/gen/draft.ts`):
  - staff and 28 candidates, drawn in `generateWorld`'s order and streams; debut alignments across the whole pool; each fast-forwarded and given a ring name;
  - everything about a candidate is frozen before any pick: id, name, grades, Star Power, tier and charge;
  - Star Power is O9's formula, ranked across the whole pool. The warm-up's reference is a fixed, balanced 14 (every other candidate by card rank). It is never the picks, so no pick changes anyone's Star Power, and a strong class doesn't inflate itself. The plan asked to compare this reference with the top 14; I used the balanced one only. The harness's Prestige gate (below) is where a skewed reference would show.
  - a fingerprint (the candidates hashed, with `DRAFT_POOL_VERSION`) lets a saved draft check that its seed still names the same people.
- *Tiers and the allowance:*
  - by card rank across the pool: the top 6 are stars ($5,000), the next 12 regulars ($2,500), the last 10 prospects ($1,000);
  - the opening allowance is $35,000, so Booker's 14 (3 stars, 6 regulars, 5 prospects) uses it all, and a star-heavy 12 (5 stars) or a deep 16 also fits;
  - the draft's numbers live in the engine's `DRAFT`, not in the pinned constants, so adding the sandbox leaves Road to December's rules, and its saves' constants hash, as they were.
- *The world from picks* (`createDraftWorld`):
  - the picks must be in the pool, with no repeats, 10–18 of them, within the allowance (`draftProblem`); they become the roster;
  - the promotion carries the allowance they left (`Promotion.allowance`) through week 8;
  - relationships, outside offices and ties are drawn as in `generateWorld`;
  - the booker's estimates of the roster and every pair are drawn up front, so his view is full at week 0 (14 wrestlers and 91 pairs for Booker's picks);
  - the undrafted go to the talent pool and leave one by one, best first, from week 6 to week 16, through the pool's own expiry rule.
- *Early signings:*
  - through week 8 a signing charges its tier against what's left and can't overdraw it (the tick refuses it), so drafting cheap and signing a star in week 1 costs what drafting him would have;
  - the office sees what's left and each prospect's charge (`OwnerView.allowance`), and considers only those it can pay for;
  - the allowance is dropped after its weeks;
  - new arrivals are tiered by the pool's cuts.
- *The office's drafts* (`officeDraft`): Booker's picks (balanced 14), a star-heavy 12, a depth-first 16 and a weak 10 (the cheapest prospects). All are legal by construction.
- *The harness:* `pnpm sim draft --seeds 1-50 [--out out/draft]` drafts each seed four ways, plays each 52 weeks with the AI office beside the paired stock world on the same seed, and writes `draft.csv` and `draft-report.md`. 200 held-out seeds (1001–1200) are in `docs/SANDBOX-DRAFT-REPORT.md`, and every gate for Booker's picks passes:

  | Measure | Gate | 50 seeds (1–50) | 200 held-out seeds |
  |---|---|---|---|
  | Folds | at most 2% | 0% | 0% |
  | Median closing cash | at least $100,000 | $141,656 | $139,214 |
  | 10th percentile of the lowest in-season cash | at least $25,000 | $76,881 | $73,657 |
  | Median Prestige, against the paired stock run | at least 90% | 103% | 108% |

  - **The other drafts** on the held-out seeds:
    - the star-heavy 12 and the deep 16 are about as safe;
    - the weak 10 folds 9 times in 200 (4.5%), with a median closing cash of $90,223 and Prestige of 499. It is a bad start that's usually recoverable, as the plan asked; it isn't gated.
  - **Also tracked:** emergency cards (1 in 200 years for Booker's picks), and January losses (a median of −$2,997 over the first four weeks, against the stock run's −$3,879).
- *Tests:*
  - Engine: 13. The pool is deterministic and tiered. A tampered pool is refused. The picks only partition it. Star Power is independent of the picks. The allowance is what the picks left. The booker's view is full at week 0. The undrafted leave on schedule, as the week rules agree. Illegal drafts are refused. Every office strategy is legal at its size. Early signings are charged, refused when over and dropped after week 8. The office sees, and keeps to, what it can pay for. A stock world has no allowance.
  - CLI: 2 for the harness (deterministic paired runs, and the gates).
  - Web: 1 for the live build loading the 0.17.1 fixture as it is.

**I155. D135 S3 built: the sandbox's thin slice, week 1 to week 53 and on.** "A year from scratch" is on New Game, with Booker's picks as its only draft for now (the draft screen is S4). Road to December is unchanged, and the browser suite passes as before. The engine is unchanged (0.18.0). Its scenario state's id is now any string, a type-only change.
- *The scenario* (`SANDBOX` in `scenarios.ts`):
  - it generates the pool, drafts Booker's picks and builds the world from them;
  - the save keeps the draft (`Save.drafted`: the picks, the pool's version and fingerprint). A rebuild replays from the same picks, and a pool that changed is refused, not replayed;
  - the horizon is the year's end; the run is over only by folding;
  - the New Game screen lists "How it's scored", and territory 2 is "the standard territory".
- *January:*
  - **Intro and goals:** the intro says the booker drafted the roster, that nobody is feuding yet, that the office has no crowds to go on, that the first big show is week 4 and the earliest payoff week 8. The goals panel becomes "Year N so far", the facts the review will read.
  - **The office:** it says there's no gate yet (not "$0 a week").
  - **The guide:** its first step says the price is the standard one, with no December budget.
  - **The planner:** "No estimate yet" where it has no crowd forecast, with the hall's capacity as a tooltip, not passed off as a crowd.
  - **December's shortlist:** searched from October (week 40) or when the player asks (Look for candidates now); before then, Feuds says when it starts. Road to December starts in week 40, so it's unchanged there.
- *Rhythm:*
  - Play ahead defaults to the next big show and lists the weeks to the year's end, plus "Through the year's end, to its review", which plays week 52 and stops at the review.
  - In a sandbox it also pauses when the roster drops under `ROSTER_FLOOR` active wrestlers, or cash under `FLOOR_RUNWAY_WEEKS` of recent costs, when that wasn't already so when it started.
  - The week's head is unchanged: the last week's review or result, then the desk.
- *Compact reports:*
  - a sandbox keeps the last 8 weeks in full; older weeks are archived (`archiveWeek`): every bout's result line (so the year's best match can be a January undercard, and a wrestler's or pair's history still reads back), each night's crowd, house and gate, the money, the feuds ended, the decisions and the plans;
  - their inbox and forecasts go;
  - in storage an archived week is packed (`packWeek`: names once, bouts as positional lines), about a third of its archived size, and unpacked on load, so everything that reads reports reads it as before;
  - a week file for an archived week says what it keeps;
  - no separate indexes are needed, since the result lines stay;
  - the Books chart the last 26 weeks and add a line a year (`#years-table`).
- *The year's end:*
  - after week 52 the review takes the desk's place (the tabs stay): weeks, best match, biggest crowd, the Classic, feuds blown off, plans, gate, profit, Prestige and cash, set against the year before, with the better side marked;
  - **Continue** records it as read (`lastReviewedYear`) and opens week 53's Office;
  - a reload, Save As, export, import and a rebuild by replay all keep it.
- *A fold* ends the run with its own finale: when it folded, the year so far, the years before, and Start this territory again.
- *Measured:* one save, the whole browser set (autosave and backups), cold load and rebuild by replay, played by the office through each year:

  | After | One save | The whole set | Cold load | Replay (same world) |
  |---|---|---|---|---|
  | Year 1 | 365 KB | 471 KB | 145 ms | 0.38 s ✓ |
  | Year 2 | 539 KB | 1.0 MB | 147 ms | 0.49 s ✓ |
  | Year 5 | 1.16 MB | 3.4 MB | 186 ms | 0.73 s ✓ |
  | Year 10 | 2.15 MB | 4.1 MB | 248 ms | 1.33 s ✓ |

  - **The year-1 budget** (400 KB) is met. Before packing, it was 562 KB.
  - **The whole set's budget** is about 4.5 MB, under a browser's usual 5 MB. It holds because the rolling backups (3) are dropped oldest first as saves grow: by year 10 one backup fits beside the autosave, and a named slot is never dropped.
  - **Still growing:** each year adds about 180 KB: reports (about 100 KB), the decision log (55 KB) and the world's past prospects and relationships (about 30 KB).
  - **Not done yet:** compacting the log and the world is left for later, if long runs need it. A rebuild that can't keep the original refuses with its reason, as before.
- *Tests:*
  - Web:
    - the sandbox scenario: its start, draft, horizon, fold, the same picks rebuilding the same world, and a changed pool refused;
    - archiving a week and keeping the last 8 whole;
    - packing and unpacking exactly, with a save round-tripping through its text.
  - Browser checks 171 → 177. New check 48:
    - the sandbox opens on week 1, with the cold start;
    - December's shortlist waits until asked;
    - Play ahead stops at week 4, then plays through the year's end to its review;
    - the review survives a reload, Save As, export and import, and Continue opens year 2;
    - the save list names the year, and a rebuild by replay crosses the boundary;
    - year 2 closes against year 1 and opens week 105;
    - the Books keep a line a year, and a fold in year 3 ends the run.

**I156. D135 S4 built: the draft screen, and the sandbox on a phone.** Starting "A year from scratch" now opens the draft before week 1; the engine is unchanged.
- *The screen* (`draftScreen`): territory N's 28 candidates, frozen before any pick, as a sortable table, opening on Booker's picks:
  - **The table:** pick, wrestler, tier and its charge, side, Star Power, Ring, Talk, Story and age.
  - **Grades:** the territory's word on each man's work: letters, or numbers on Easy. The booker's own read starts once they're signed.
  - **Sorting:** by any column, by its header, either way.
- *The meters:* the allowance (a bar, and what's left or over); the roster (N of 10–18, 14 recommended); the running cost (about N × $75 a week in retainers, plus the payoff, 51% of each night's gate, which is shared by whoever works and doesn't grow with the roster).
- *Warnings and the start:*
  - `draftProblem` says why a draft can't start (outside 10–18, over the allowance), beside the meters and in the sticky footer by the button, so it's in view on a phone;
  - **thin cover** (under 12: how few can be lost before a four-bout card can't be filled);
  - **one-sided** (fewer than a third on one side: few face-against-heel bouts; a turn can even it later).
- *The buttons:* Booker's picks, Clear, Back (to New Game) and Start the year.
  - Start the year sets up the run from the picks (`newGame(seed, drafted)` → `SANDBOX.start` with the draft), the same path a rebuild takes.
  - With a game in progress, New Game asks before replacing it ("Replace it and draft") and replaces it only on Start the year.
- *Phones (390 px):*
  - the draft stacks its meters, drops the Side, Story and Age columns (the side goes beside the name), and heads Star Power "SP";
  - the year's review tightens its table;
  - neither scrolls sideways.
- *Tests:* browser checks 177 → 180. Check 48 now starts the year from the draft. New check 49:
  - the draft opens on Booker's picks with the allowance spent;
  - Clear, and the ten best by Star Power over the allowance, can't start, with the reasons, thin cover and one-sided;
  - Booker's picks less two is a legal 12 that becomes the roster, keeping what's left of the allowance;
  - Back returns to New Game;
  - the draft and the review fit 390 px.

**I157. D135 S5 built: polish for a fresh territory and a long run.** I played a sandbox year and searched every tab's text for wording that assumed Road to December's takeover, then fixed what was wrong for a fresh territory or a long run. Road to December is unchanged.
- *Signings while the allowance lasts:* through week 8, the Roster tab's free agents add a Charge column. The caption says what's left ("a signing draws on the allowance: $N left"), and Sign is off, with the reason, for anyone the allowance can't pay for. Before this, the page offered signings the engine would refuse.
- *December, in its season:* the Feuds list's Classic strip ("Can end there…", "Stale by then…") waits with the shortlist: from October, or once the player asks (Look for candidates now). In January, nothing running reaches the Classic, so it was only noise. Asking resets with a new game.
- *The guide's last step* in a sandbox points to laying out a feud and playing ahead to the next big show, not "plan December".
- *The Books over a long run:*
  - the week table lists this year's weeks under the years table, saying so; earlier years are summed up in their own lines;
  - the December budget line shows only this year's budget, so last year's isn't carried into January.
- *The Inbox* says "Nothing new in the last three weeks" once weeks have run, not "Nothing on your desk yet".
- *Tests:* browser checks 180 → 182. New check 50:
  - the free agents' charges, with Sign off when unaffordable (Booker's picks spend the allowance);
  - the Classic strip held back until asked;
  - at the turn of the year, the Books (this year's weeks, the years table, no budget carried over) and the Inbox's wording.

**I158. Codex's review of the built sandbox (on `6e71754`), fixed.** Codex's verdict: ready for testers after targeted fixes. It confirmed that Road to December and stock worlds are unchanged (624 full tick results across 12 seeds), and it reproduced the draft harness's gates. All seven findings are fixed, along with the smaller points in its answers. The engine stays 0.18.0: no simulation changed.
- *P1. Leaving with an unsaved game:*
  - the masthead's Main menu now goes through the same save check as the finale's exits (`leaveFinale`);
  - when the save won't write, the screen stays with one shared panel (`unsavedPanel`): Try saving again, Export it, Leave without saving, Stay;
  - the button's tooltip no longer says "Your game is saved" when it isn't.
- *P1. Rebuilds keep the run's own record:*
  - **The roster:** a drafting scenario refuses to rebuild without its draft ("its draft isn't recorded…") instead of guessing Booker's picks.
  - **The log:** each week's log entry records the plans and running scripts in force (`WeekLog.plans`, `.scripts`) when they differ from the last ones logged.
  - **The replay:** a rebuild applies them week by week, so the record of what the player pinned (and the year's plan facts) is rebuilt. Pins made after the last week played stand as saved. Logs without snapshots replay as before.
- *P1. An import keeps a long run's weeks packed:* it writes with `saveText`, as every other save does.
- *P2. Scripts and plans agree:*
  - pinning a keep or end plan for a laid-out pair replaces its script, compared by pair, not by order;
  - a plan fix is recomputed against the cards and scripts as they are when it's clicked (`conflictsNow`), and the plan check's key includes the week's script beats, so changing a beat asks again;
  - Reschedule is offered only when there's a show the feud can reach and no other laid-out feud books either man in those weeks (`reschedulePlan`); otherwise it says why;
  - a headliner's script completes only as the main event, as its plan does.
- *P2. Restarts use the run's own scenario:* Road to December's Replay, and Load Game's "Start again with these settings", set the saved run's scenario. A sandbox restart opens a fresh draft ("Draft this territory again").
- *P2. The year's boundary:*
  - **Load Game:** a save waiting on its review lists as "Week 52 · Year N review pending" (and exports as week 52).
  - **A fold in week 52:** it shows that year's closed facts as the year to the end, not as history before it.
  - **Weeks in text:** those of a later year read "week 41 next year" (`wkNo`).
  - **December's window:** it opens only for this year's Classic (from week 40) or for the Classic it was asked for, so week 52 doesn't open next year's shortlist.
  - **lastReviewedYear:** kept only if it names a year the save has closed.
- *P2. The draft:*
  - **Keeping the picks:** a start that can't keep the old game's backup returns to the draft with its picks and the reason.
  - **Difficulty:** grades follow the new game's difficulty (Easy: numbers), not the old campaign's.
  - **Columns:** Ring, Talk and Look as on the Talent screen (Physicality, Storytelling, Persona).
  - **Sorting on Hard:** by the letter band shown, so a tie inside a band leaks nothing.
  - **The intro:** it credits a draft the player changed to the player (`Drafted.mine`).
  - **The deadline:** the lead says the allowance and the 18 limit end with week 8.
- *From the answers:*
  - the pool's fingerprint covers the whole starting recipe (`DRAFT_POOL_VERSION` 2: the candidates, the staff, the allowance, the warm-up's gain, the streams, the estimates and the next character number);
  - drafts saved with version 1 are still checked by version 1's print (`draftFingerprint(pool, version)`).
- *Not done here:* Codex's suggestion of an optional ambition for the next quarter and a Year 2 ambition at the review is a design question for the designer. So are its suggested player policies for the harness (fixed prices, waiting out the allowance), the next compaction target (the decision log), and measuring the save set with named slots at years 5 and 10.
- *Tests:*
  - **Engine:** a fingerprint test (the whole recipe; version 1 still known).
  - **Web:** a version-1 draft rebuilds; a rebuild without its draft is refused; a headliner's script needs the main event.
  - **Browser checks** 182 → 189:
    - check 48 now also checks the pending-review label, the week-52 file name, and that an import keeps 44 packed weeks;
    - new check 51: a keep plan replaces a script; Main menu with a failing save; Road's Replay stays Road;
    - new check 52: the draft's difficulty and columns, picks kept on a failed start, the player credited, plan snapshots replayed, a draftless rebuild refused;
    - new check 53: week 52's Feuds and a fold that week.

**I159. D138 build 1, part 1: Codex's playthrough fixes (R10a).** The simulation is unchanged.
- *An unavailable wrestler is explained where it's first known.* A plan or a laid-out feud whose wrestler can't work says why at the Office ("has left the promotion", "is suspended", "isn't fit to work this week"…) and that the pair can't be booked, rather than surfacing later as a card that left them out (`unavailableConflict`). A single-wrestler plan conflicts only when he has left or is leaving.
- *One commitment, one warning.* A plan whose script already warns is not warned about again (`withScriptConflicts`), and a script with an unavailable wrestler is skipped by the script check.
- *Ratings are labelled where the measure switches:* the year's facts and the review say "official".
- *The review keeps its own week:* the masthead shows week 52 while the year's review is due.
- *The refusal recap says both halves:* what the owner did and whether it settled it, then how the night went ("In the end he did the job", or "He went into business for himself and broke the finish").
- *Play ahead stops for December's budget,* in the week it's committed, rather than let the office decide it.
- *Tests:* web 55 (a wrestler who can't work); browser check 54; the browser helper `playAheadTo` carries on past the budget stop as a player would.

**I160. D138 build 1, part 2: the local championship (R10b).** Engine 0.19.0. Promotions without a title are unchanged: Road to December and stock worlds, and their events, hash the same as 0.18.0's over a year on six and two seeds, so 0.18.0 saves are declared compatible.
- *The model:* `Promotion.title?: Championship` (name, holder or null, Prestige 0–100, a dated lineage of `TitleReign`s: who, the week, night and town he won it, whom he beat, clean or dirty, the official rating, his defenses, and when and how it ended). `MatchBooking.title?: true` marks the title match. The rules live in `sim/title.ts`, not the constants, so constants hashes don't move.
- *Booking:* a title match is on a big-show or tentpole card, at most one a card, with the champion in it (any two wrestlers while it's vacant); the tick rejects any other (`titleProblems`).
- *Resolution:* after each title match's result. A clean or dirty win by the challenger changes hands (or crowns, while vacant), closing the old reign as lost; a DQ or a no contest leaves it with the champion and counts as a defense; while vacant, no decisive winner leaves it vacant. A cancelled show or a dropped match runs no match, so nothing changes. If a substitution took the champion out of the match, nothing was on the line.
- *Vacancy:* before the booker builds the week, a champion who has retired, departed or been released (by the owner or a firing) leaves the title vacant, dated, with the reason; Prestige falls 10.
- *Prestige* moves a fifth of the way toward each title match's worth (its official rating × 20: 2.5★ is worth 50, 5★ 100), starting at 25. In AI runs it settles between about 45 and 80 by year 2. It is descriptive: no draw bonus, as D138 says, until one is measured.
- *Stakes:* the refusal check passes `title` for a title match (+0.5 stakes, the registry's existing rule).
- *Events and facts:* `title_change`, `title_defense` and `title_vacated`, each disclosed publicly (the crowd sees a change or a defense; a vacancy is announced). The booker's view carries the holder.
- *The AI booker:* on a big card, the champion's bout is the title match; while it's vacant, the main event is, with a DQ finish made dirty so someone wins it.
- *The sandbox* opens with a vacant "Heavyweight Championship" (`createDraftWorld(…, { title })`, default on). The run's draft records it (`Drafted.title`), so a run drafted on 0.18.0 rebuilds without one and keeps playing as it was.
- *The page:*
  - **Cards:** a new big card's title match is set the booker's way; the lineup has a Title tick beside Blowoff (any bout while vacant, the champion's once held), a badge on the title bout, and a note when there's none or the champion isn't booked. A swap that takes the champion out moves the title to his bout or takes it off (`keepTitleLegal`); nothing puts one back that the owner took off.
  - **Results:** the week's review, the results strip and Play ahead's recap each give a line per title event ("X won the vacant Heavyweight Championship, beating Y clean in Harbor City: a new champion"; "Y won by disqualification, but a title doesn't change hands on a DQ").
  - **Files:** a Champion badge on the Roster; the Books' lineage table (each reign, newest first, with how it began and ended); "Year N so far" names the champion, since when and with how many defenses, and the title's Prestige.
  - **The year's review** has a Championship row (the champion at the year's end, the new champions that year, Prestige), against the year before; it's kept with the review (`YearReview.title`).
- *The draft harness* still passes every gate for Booker's picks on its 200 held-out seeds (no folds; median closing cash $138,261; 10th-percentile low $73,589; median Prestige 108% of the paired stock run).
- *Tests:* engine 18 (clean and dirty changes, DQ and no contest retain, a vacant title crowned or left vacant, a substitution, Prestige, vacating by departure and by release, illegal bookings, determinism over two years with one lineage entry per change, no title in Road to December or a pre-title sandbox); web 8; browser check 55 (vacant title on week 4's main event, off and on again, a clean win crowns, results, Roster, Books, the year so far and a reload) and a Road to December check with no Title tick.

**I161. D138 build 1, part 3: D137's potential and progress (R10c).** The simulation is unchanged: the read is the page's, built in `web/src/potential.ts`, and draws nothing from the engine's streams.
- *The truth it estimates:* his peak is his card-rank score (O30: Ring, Talk, Look and his active side) at each grade's hidden ceiling; his current headline is the same score at today's values. From 32 the Ring ceiling falls (spec §2.3), so a veteran's peak can drop below what he is.
- *The read:* the true peak plus an error that is persistent for him (a hash of the run's seed and his ID, as the critic's error is), times a spread of 10 × (1.15 − Talent Evaluation/100) ÷ √(1 + matches seen/25). "Matches seen" are his bouts on the run's own cards (counted from its week reports), plus an eighth of up to 400 of the rest of his career (what the office hears), so a stranger's read starts wide however long he's worked elsewhere. The read moves only as it sharpens or as age changes the truth, never because a guess proved right. It never reads a peak below what he is now, unless he's 32 or older.
- *Progress:* his current headline as a share of the read peak, capped at 100. At 32 or older and at or above that peak, he's "past his peak".
- *By difficulty:*
  - **Easy:** the likeliest letter and progress ("B− · 88").
  - **Normal:** the 80% range ("C+ to B · 82–100"), narrowing with matches seen (82–88 after 400).
  - **Hard:** the letter, and progress in words (raw under 65, developing, nearly there from 85, at his peak from 97, past his peak). Sorting follows what's shown, so Hard sorts by letter band.
- *Pace* is in words, from Work Ethic, youth and the experience still ahead (spec §6.1's drivers): develops quickly, develops steadily, slow learner.
- *Where it shows:* a Potential column in the draft table (sortable), Potential and Progress columns on the Roster and free agents, a line in the wrestler's file ("Potential B− · progress 79–93 · develops steadily"), and the year's review: "Biggest climber", the roster wrestler whose progress rose most since the year's first week (`YearFacts.climb`, `YearReview.climber`; by name; in words on Hard).
- *Tests:* web 9 (the read is deterministic and narrows with matches seen and the booker's skill, never under the current headline while young, caps at 100 and marks the past-peak veteran; each difficulty's text and sort; pace); browser check 56 (the draft, the Roster and the file; Hard's words), and check 48 now finds the review's Championship and Biggest climber rows.

**I162. Codex's review of the championship and potential (on `b917cf3`), fixed.** Codex's verdict: ready for testers after four targeted fixes. It found no P1. It confirmed parity over 728 tick results, and found that the title gave its playthrough a goal after the first payoff (a program against the champion) and a starting point for year 2 (D136). Engine 0.19.1. Runs without a title are unchanged: Road to December and stock worlds and events hash as before, so 0.19.0 saves are declared compatible.
- *P2. A champion released at the Office went stale on Cards.* By the time the cards are booked, the week has already vacated his belt, but the page read the world from before the week. Cards now use the booking-stage view's holder (`bookingBelt`, from `CardsDecision.view.title`) in `builtCardOf`, the lineup's edits and the Title tick. Browser check 57 releases the champion in week 8 and checks the vacant badge, the open ticks, an edit keeping the mark, and the DQ note.
- *P2. The DQ recap named the wrong winner.* `title_defense` and `title_change` now carry the night's `winnerId`, and their public facts do too. `titleLine` uses it: "X kept the title, beating Y by disqualification" or "Y won by disqualification, but a title doesn't change hands on a DQ". A 0.19.0 event without it names no winner.
- *P2. Potential readings crossed between saves.* The observation count was a memo keyed by seed and report dates, which two runs can share. It's now `Save.seen`: each wrestler's bouts on this run's cards, by ID, counted as weeks commit. An older save is counted once from its reports, by name.
- *P2. Biggest climber rewarded a sharper read.* It's replaced by **Most improved** (`YearReview.improved`). That's the rise in the booker's estimate of his current headline, better side so a turn alone earns nothing. It runs from his baseline in his first week on the roster that year (`YearFacts.growth`, so midyear signings count), among wrestlers who worked at least 10 bouts since. The booker's estimate errors are persistent, so the change is growth, not narrowing. It shows numbers on Easy and letters otherwise ("improved within C" for a rise inside one band). 0.19.0's `climber` and `climb` are kept in old saves and not shown. Progress stays out of goals and rewards.
- *Potential, as Codex advised:*
  - Progress and the under-32 floor use the headline the office shows (the Roster's Ring, Talk and Look and the booker's side read, `estimatedHeadline`), never his true current score. The draft keeps the territory's known grades, which it shows.
  - The peak takes his better side, as D137 says.
  - From 32, "past his peak" needs his headline above the top of the read's range. Inside it, he's "near his peak".
  - Pace reads as expected development from here: should improve quickly, should improve steadily, little development ahead.
- *The belt by ID (D139):*
  - `Championship.id` and `division`; `MatchBooking.title` is the belt's ID (`true`, as 0.19.0 booked it, still reads as the one belt; `isTitleBout`).
  - A booking naming another belt is turned away.
  - `titleEligible` is one rule for the tick, the booker (`BookerView.title.eligible`; while vacant, the highest eligible bout carries it) and the page (`canBeTitleBout`).
- *P3:*
  - **Reports:** the week's night-by-night report (older weeks included) shows the title lines.
  - **Dates:** lineage, "since" and the review give the year ("year 1, week 4").
  - **Wording:** the review says "reigns began", not "new champions".
  - **Booking screens:** the hand-off preview marks the title match and says it's the booker's choice for a card he completes; the Ready receipt names the title bout; a DQ on the title bout says "A DQ leaves the title vacant" or "keeps the title with the champion".
  - **The paper:** it covers a new champion and a vacancy (`sports_page` carries `title_change` and `title_vacated`).
- *From the playthrough (D136):* Play ahead now pauses after a week in which the title changed hands or was vacated, so a new champion isn't found months later.
- *Not changed:* the single stored belt (D139); the substitution rules (a replacement challenger can win a held title, a substitute a vacant one), as Codex advised keeping them; and Prestige, a descriptive rating, as Codex found it suitable. A draw bonus, if added, is to be measured as Codex set out: title on with zero bonus against title on with the bonus, on the same seeds and drafts, plus a same-card comparison.
- *Tests:*
  - **Engine:** 22 title tests (the belt by ID, `true` still read, another ID refused, eligibility, the DQ winner).
  - **Web:** 75 tests (`potential.test.ts` rewritten for the estimated headline, the better side, near/past and pace; `title.test.ts` for the booking-stage belt, IDs and the DQ lines).
  - **Browser:** new check 57; checks 48, 55 and 56 updated (Most improved; the new words); the Play ahead helper carries on past title pauses.

**I163. D140 built: the week's results screen.** The simulation is unchanged.
- *When it shows:*
  - **Running a week:** a week the player runs (`commitWeek`) sets `Save.resultsDue` to its week. The week tab then shows `resultsScreen` in place of the desk, ahead of a due year-end review, until Continue clears it. A reload keeps it; `checkSave` keeps the field only if that week's report is in the save.
  - **Exceptions:** Play ahead never sets it. The first-week guide's result step keeps the full review on the desk, as its coach points at it.
- *The screen:*
  - **The front page** (`frontPage`): the paper of the home town (`paperName`) and the week's date and edition. The banner (`frontHeadline`): "X is champion" after a crowning or a change, else the big show's main event ("X beats Y"), else who carried the loop. Then the week in a paragraph (`weekHeadline`), the title lines, each night's main event with its house, feuds ended, cancellations, and the week's sports-page clippings.
  - **Below it:** the week's cash, gate and crowd; then **Continue to <next week>**; the office's review (`weekReview` without its headline or title lines, which the front page has); the night-by-night report; and Continue again. Focus goes to the banner.
- *The desk:* last week is one line (`lastWeekLine`): the week, the banner, and **See the results**, which reopens the screen with "Back to this week". A broken finish still shows its alert, and its link opens the night on the results screen. The old results strip (`resultsSummary`) is gone; the night-by-night report moved to the screen.
- *Tests:*
  - **New check 58:** the paper after a crowning (banner, focus, title news, five nights, money, the review and the night-by-night report); a reload keeps it; Continue leads to the one-line desk; See the results reopens it; Play ahead skips it; on a phone it fits 390 px and opens on its banner.
  - **The rest of the suite:** a shim (`shimResults`) has a check that waits for or clicks something past the screen press Continue first, as a player would. Checks of the review find its ids on the screen.

**I164. Codex's review of the results screen (on `d79fb05`), fixed.** Codex's verdict: ready for testers after a short fix pass. It found no P1, and confirmed that three of the four P2 fixes from I162 held. It also confirmed parity: 728 no-title tick results matched. Engine 0.19.2. Runs without a title are unchanged: Road to December and stock worlds and events hash as before.
- *P2. Most improved still rewarded a sharper read.* Two booker estimates taken at different times don't compare: the error narrows as he's seen, by up to 20 points in Codex's probe. Growth is now measured on his headline as it truly stands (better side) at both ends, `YearFacts.growthTrue`. It's shown against the booker's estimate now, the figure the Roster shows. The 10-bout minimum stays. The older `growth` stays in saves, unused.
- *P2. Title news never reached the sports page.* The paper's filter for match results (broken finishes only, in the prototype) applied to every claim. It now applies to match results alone. A crowning is in the next morning's paper, from its town. A vacancy, which has no host town, comes over the wire (`press:wire`).
- *P2. The last week run by hand skipped its paper.* Road to December's last week, or a fold, went straight to the finale. An unread last paper now comes first (`lastPaperDue`). Its button says where it leads: "See the season's verdict", or "See how it ended" after a fold. Play ahead still goes straight to the finale.
- *P3. Losing or carrying over a paper:*
  - **Rebuild:** a rebuild keeps an unread paper when it's the last week the replay reached.
  - **Switching runs:** a reopened paper (`resultsOpen`) closes when the run changes (`resetViews`).
  - **Resuming:** resuming on an unread paper lands on its banner.
- *P3. Misleading actions:*
  - **Ticket price:** the paper's Ticket price link continues to the Office and lands on the price.
  - **Week 52:** the paper's button says "Review year N" where the review follows.
- *P3. Old reports' DQ lines:* a 0.19.0 report kept its wrong sentence ("the challenger won by DQ"). Where the week's own result shows the champion won the DQ, it now reads that way; where it can't tell, it names no winner (`legacyDqLine`).
- *From the play notes:*
  - **Headlines from facts:** reports keep the week's last title change as a fact (`WeekReport.champ`: a new champion by name, or a vacancy). The banner reads it, not the wording of the recap. A vacancy and a cancelled Saturday get headlines of their own.
  - **A shorter ordinary edition:** the week's net, cash and gate sit with the headline, beside the first Continue. Loop nights with the same main event and result fold into one line, with any sold-out town called out (`nightLines`).
  - **The desk's one line:** it carries the week's net and a sold-out or thin town, for the price.
  - **Smaller fixes:**
    - a new arrival with no read yet shows "Not yet scouted";
    - the hand-off says "the highest eligible bout";
    - on Hard the Roster's grade and side columns sort by letter band, so equal-looking letters keep one order either way.
- *Not changed:* Play ahead's stop for a title change or vacancy, as Codex advised keeping it. Codex's build 2 notes are in D141, including the substitution check.
- *Tests:*
  - **Engine:** 23 title tests: the crowning's clipping arrives the next morning, and a vacancy comes over the wire.
  - **Browser:**
    - **Check 58:** now checks the money and Continue by the headline, the folded loop, the desk line's net, and the focus after a reload.
    - **New check 59, without the results shim:** Road to December's last week shows its paper before the verdict, the sandbox's week 52 paper leads to the review, and a paper's Ticket price link lands on the price.

**I165. Codex's review of the paper's fixes (on `e2bc0b8`), fixed.** Codex's verdict: ready for testers after three fixes. It found no P1. The simulation is unchanged (engine 0.19.2), so the calibration and draft reports stand.
- *P2. An upgrade cleared the week's confirmed decisions.* A rebuild replayed the log and started the current week afresh, so an Office already confirmed, or a card build in progress, was lost. The rebuild now brings this week's answers, draft and card build with it, when the replay reaches the same week. Each answer is checked by stepping the week: one the new version rejects is dropped, and the resume notice names what to make again ("Make again for this week: the cards"). Otherwise it says "This week's decisions came with it." (`rebuildSave`, `Save.rebuilt.kept` and `reentry`).
- *P2. A finished run's unread final paper had no Continue.* The title offered Continue only for a run in play, so a reload on the final paper left it reachable only through Load Game. A finished save whose last paper is unread is now offered as "Read the final paper", described as "Final paper unread" (`SaveInfo.paperDue`). Starting a new scenario still asks before replacing only a run in play.
- *P2. A Saturday's clippings arrived a week late.* A clipping from the last night of the week is delivered at the start of the next, so the report for the week it happened left it out, and the next week's report carried it. A week's report now holds what arrived during the week and what's on the desk the next morning, so a crowning is in its own week's paper. The Inbox also shows this morning's mail that an older report left out, each item once (`weekReport`, `inboxFile`).
- *P3:*
  - **Old reports' DQ line:** `legacyDqLine` (now in `title.ts`) reads only Saturday's or the Classic's bout, where a title is at stake. Where the pair also met on a loop night, or the result can't settle it, the line names the champion who kept the title and no winner.
  - **Most improved:** the review showed a start figure the booker never held (his estimate now minus the true gain). It now shows who, the booker's grade for him now, and the bouts ("…: now B−, over 22 bouts"). Old reviews keep their `from`, unused.
  - **Ticket price:** the paper's link to the price shows only when the Office comes next. It's not offered on the final paper, before a year's review, at a refusal or broken-finish call, or once the Office is done.
- *D142:* the designer's answers to Codex's three build 2 questions, and Codex's plan and gates.
- *Tests:*
  - **Unit:** the save list's `paperDue` (finished and the last paper only); a title change's clipping in its own week's report and in no other, with no item shown twice across the year; the legacy DQ line for a loop-night meeting.
  - **Browser, new check 60:** an upgrade keeps the confirmed Office and says so; a finished run with its final paper unread is offered on the title, opens on the paper, and has no Ticket price link; a Saturday crowning's clipping is in that week's paper and once in the next morning's Inbox.

**I166. Codex's review of the R13 fixes (on `ed1a09c`), fixed.** Codex's verdict: ready for testers after one Inbox fix. It found no P1. It confirmed that R13's upgrade, final paper, clipping, DQ line, Most improved and Ticket price fixes hold, and that 728 tick hashes match `e2bc0b8`. The simulation is unchanged (engine 0.19.2).
- *P2. The new report window could drop mail.* R13's window took a week's mail as what arrived during it and the next morning, leaving anything dated to the week's own start to the week before. That held for a Saturday's clipping, already on the desk, but not for a booker's finding the week itself creates and dates to its start: no report took it. A report now also owns mail dated to its week's start that wasn't on the desk before the week ran (`ownsMail`, with the inbox before the tick).
  - **Older reports:** one made before 0.19.2's window change left a Saturday's clipping for the next week, whose report doesn't take it, so it showed once and then vanished. The paper and the Inbox now show, with the week it belongs to, any item the world still holds that no report kept (`mailOf`). Each item shows once.
- *P3. An upgrade lost credit for the owner's edits.* The owner's own bouts on an approved card that comes through a rebuild stay his (`Save.mine`, for bout IDs still on the card), so the result still says "Your loop main event".
- *P3. Stale answers and damaged builds on an upgrade:*
  - **Stale answers:** an answer is kept only if the week reaches its decision with the answers in hand. An answer to a refusal that never comes up is dropped, so the receipt no longer shows it. One made after an answer that's turned away depends on it, so it's dropped too and named for the player to make again.
  - **Damaged builds:** the card build and the unsaved edit are checked as a load checks them (`checkBuild`). A damaged build is dropped with the usual notice; it no longer fails the whole rebuild. Neither is kept when an earlier decision must be made again.
- *From the play notes:* a run that ends in the first week while the guide is on now shows its last paper before the finale, and the guide ends with it.
- *D143:* the designer's three answers for build 2's first cycle, with Codex's plan and sign-off.
- *Tests:*
  - **Unit:** `ownsMail`, covering a weeknight's mail, a Saturday's next-morning clipping, mail on the desk before the week, a finding dated to the week's start, and an older report without the before-set.
  - **Browser, new check 61:**
    - an upgrade on an approved card with the owner's edited winner, a stale refusal answer and a damaged build: it rebuilds, drops the two, keeps the owner's bout, and the result says "Your loop main event";
    - a report missing its Saturday clipping, as an older one would: the clipping is on its paper and once in the Inbox, before and after the next week runs.

**I167. Build 2's first cycle: a versioned draft and a division that lasts (D143), built.** Engine 0.20.0. The mixed setup is gated to development: the sandbox drafts it only when the page is opened with `?mixed`, or when the browser holds `payoff-dev = mixed`. Recipe 2, Road to December and the stock run are unchanged. Worlds and events hash as on `main` (6 Road to December seeds over a year, 2 stock worlds over 60 weeks, and 3 recipe 2 sandbox years with their pool fingerprints), and 0.19.2's saves load as they are (`COMPATIBLE_ENGINES`).
- *The data:*
  - **The division:** `Character.division` (`'men' | 'women'`) is set on every wrestler of a mixed world, and only there. A character without one is in the men's division (`divisionOf`), so older records resolve without rewriting saved data. Eligibility reads the field, never a name. A mixed world also carries `World.divisions`: the setup version and the prospect stream's version, start and interval. Every other world leaves it out, so its hashes don't move.
  - **Women's names:** a separate first-name list of the era, with the same surnames, so men's draws never change (`drawWomanName`). A draw that matches a real person on the naming blocklist is drawn again.
  - **Billed names:** an authored, original set (`billedWomanName`): the plain legal name, a quoted nickname ("Wildcat" Wanda Pike), a title (Lady Vera Crane) or a moniker (Wicked Marge Slade). The words are chosen by side. Each name is checked against the blocklist and for form, and keeps the territory's rule that no two billed names share a gimmick word. In a mixed world, an arrival's billed name is also reserved against archived unsigned prospects' names, which today's check misses.
  - **The recipe:** `generateDraftPool(identity, c, { recipe })`. Recipe 2 is the default; 3 is the mixed pool. On a rebuild, `SANDBOX.start` generates the recipe the save names before checking it. `createDraftWorld` accepts 2 and 3, and the draft button saves the pool's actual version.
  - **Version 3's fingerprint:** the whole starting recipe in canonical form (`canonical`):
    - every character (stable ids, division) and every candidate's state (billed names, grades, Star Power);
    - the tiers and charges, the staff, the allowance, the warm-up's gain and its reference roster;
    - the streams, the estimates and the next character number;
    - the division setup, with the warm-up's and the prospect stream's recipe versions.

    Keys are sorted, and numbers are rounded to millionths, so a last-digit difference between JavaScript engines can't move the hash. Seed 1's print is pinned in the engine tests and checked in Chromium by the browser suite. Version 1 and 2 hashes are as recorded.
- *The cohort:* 22 men are drawn as recipe 2 draws its veterans. The six women fill curated slots: one star anchor, three regulars and two prospects, three faces and three heels.
  - **Draws:** each woman comes from her own numbered stream (`seedIndexedStream(seed, 'draft_women', k)`), so who fills a slot depends on the territory alone.
  - **Bands:** a draw goes to the slot her card-rank score falls in, judged against the men's ranks so the pool keeps 6 stars, 12 regulars and 10 prospects:
    - star: above the 6th man;
    - regular: at or below the 6th man and above the 15th;
    - prospect: at or below the 15th.
  - **Sides:** her side is the announcer's read, unless that side's three are taken.
  - **Fallback:** after 400 draws, the closest misses fill any open slot. All 200 sampled pools filled their slots (1/3/2, three of each side).
  - **Tiers:** tier cuts and charges are the same for everyone. The men's alignments run through the announcer's allocator, as before.
- *The Booker's mixed picks:*
  - **Women (4):** 1 star, 2 regulars and 1 prospect, two of each side; the best-ranked set that balances.
  - **Men (10):** 2 stars, 3 regulars and 5 prospects, each pick taking the side the roster has fewer of.
  - **Cost:** $33,500 of the $35,000.
- *The draft screen (development only):*
  - a development notice;
  - the pool's men and women;
  - a Women badge;
  - the injury cover by division (`coverLine`), for example "10 men and 4 women can form 7 legal pairs. This show uses up to 6. With one woman unavailable, you can still book one women's bout.";
  - a warning below four women.

  It's shown and recommended, not enforced.
- *The warm-up for both divisions:*
  - **Reference roster:** 10 men and 4 women, balanced by side within each division, chosen from the pool before any pick.
  - **Booking:** each division's legal pairs are built as before and ranked together by the pair's mean card rank.
  - **Substitutes:** filtered by the absent wrestler's division.
  - **Star Power:** the opening figure keeps the common formula.
  - **Unchanged:** a world without divisions books exactly as before.
- *The women's prospect stream:*
  - **Rhythm:** one arrives in week 5 and every six weeks after (eight in year one), through ordinary free agency: the school prospect's models, the allowance's charges, hiring and expiry.
  - **Determinism:** who she is comes from her own stream (`'women_prospect'`, the absolute week), so a reload or a different office brings the same woman.
  - **Side:** the announcer's read on that stream, balancing the women on the roster.
  - **Regular arrivals:** in a mixed world they're marked as men.
- *The draft harness:* a mixed section, and draft-mixed.csv. It covers:
  - the pool's tiers and sides by division;
  - the Booker's picks, their cost and the allowance left;
  - legal pairs and the cover with one out;
  - the warm-up's bouts (none across divisions) and gain;
  - opening Star Power by division;
  - the stream's arrivals, weeks, tiers on arrival and signings;
  - the correctness checks: replay, identity and billed-name collisions, illegal warm-up bouts, arrivals that differ between two offices, the default draft's legality, and the women's slots.

  Over seeds 1001–1200 (docs/SANDBOX-DRAFT-REPORT.md), every correctness check passes in every pool.
  - **The draft:** the Booker's picks are 10 men and 4 women at $33,500 in all 200, leaving $1,500, with 7 legal pairs and one women's bout with a woman out.
  - **The warm-up:** a third of its bouts are women's, and none crosses divisions.
  - **Star Power:** the opening median is 334 for men and 320 for women; the top is 659 and 606.
  - **The stream:** eight arrivals a year in weeks 5 to 47. All arrive in the prospect tier, and the AI office signed none: the stream gives the player something to sign, not the AI.

  The recipe 2 section is unchanged apart from the engine version. Mixed-season cash, folds, emergency cards, title eligibility and delegated main events wait for cycles 2 and 3, as D143 says.
- *Not yet:* the live booker, emergency cards, promos and the title don't know divisions. That is cycle 2's pair rule, and why the mixed setup is gated. The page's copy is written for men (backlog 34).
- *Tests:*
  - **Engine, test/mixed-draft.test.ts:** the pool, its slots across 12 seeds, replay and the pinned print, what the print covers, canonical numbers, recipe 2 untouched, the names, the Booker's picks across 12 seeds, the cover numbers, the reference, legal warm-up bouts, the stream's weeks, the same women under another office, and billed names against the whole record.
  - **Page:** a mixed run rebuilds from recipe 3 (and a new run stays recipe 2); the cover line's wording.
  - **Browser, new check 62:** with the flag, the draft shows 22 men and 6 women, the notice, the cover line and Booker's 4 women, and saves recipe 3 with Node's pinned fingerprint (cross-runtime); an upgrade rebuilds it from recipe 3 with the same roster; without the flag the draft is recipe 2.
  - **Naming test:** "a single heritage can supply 2,000 unique names" gets a 20-second limit. It draws 10,000 names and was timing out at vitest's 5-second default on a slower machine.

**I168. Codex's review of build 2's first cycle (on `7fcfe52`), fixed (D144).** Codex's verdicts: I166 is ready for ordinary testers; cycle 1 is ready with two fixes before sign-off. It found no P1. Engine 0.20.1: removing a dead billed-name word changes how mixed pools and the women's prospects are billed. Recipe 2, Road to December and the stock run are unchanged: worlds and events hash as on `main` (6 Road to December seeds over a year, 2 stock worlds over 60 weeks, and 3 recipe 2 sandbox years with their pool fingerprints), so 0.20.0's saves load as they are (`COMPATIBLE_ENGINES`). Seed 1's mixed print, `5795dbcf3c43d8ba`, doesn't move (none of its women carries a heel nickname), so the cross-runtime fixture stands.
- *P2, a mixed save got past the development gate:* Codex continued a mixed run on the plain page and saw four cross-division bouts in week 1, and a woman win the men's title in week 4. Now one policy covers Continue, named slots, Import and rebuild (`isMixedSave`: drafted from recipe 3, or a world with divisions). Without the development setup, a mixed save:
  - isn't offered to Continue; the title says why, with Discard (which keeps a backup);
  - shows in Load Game as "A development save of the mixed divisions: it plays only in the development setup (open the page with ?mixed). You can still export it.", with Export and no Load;
  - is refused at Import with the same reason, and nothing is stored.

  With the development setup it plays as before (D144's first answer). The restart from the same draft comes with cycle 2.
- *P2, the mixed harness:*
  - **Signings:** a hire event names the owner first; the harness now counts the wrestler in its payload. The AI office signs the women's prospects after all: 116 signings in 200 territory-years, at least one in 85 of them. The report had said none.
  - **Tier on arrival:** read from the world on the week she arrives, not at the year's end. Every arrival is still prospect tier (0/0/8 in all 200).
  - **The warm-up:** watched inside the pool's own generation, on its reference roster (`DraftOptions.observeWarmup`, which changes nothing), not re-run from the Booker's picks. No bout crosses divisions. Women work 40 of 240 warm-up bouts (one a night), not the 80 the old measure showed. Opening Star Power stays at medians of 334 (men) and 320 (women).
  - **Arrivals between two offices:** compared by what the stream alone decides: week, legal name, birth week, traits and the drawn grade ranges. An arrival's ID, side and billed name can follow the week's decisions (the next character number, the women already on the roster), as Codex saw. So can her grades' values: by the time she's seen she's had a week's development on the roster's shared stream. None of these is compared. No pool differs.
  - **The closest-miss fallback:** counted (`DraftPool.womenFallbacks`, kept out of the print) and gated in the report. None of the 200 pools uses it. A forced cap (`DraftOptions.drawCap`, tests only) shows what Codex suspected: the fallback replays and drafts legally, and the pool keeps 6/12/10, but the women's split can leave 1/3/2 (for example 1/1/4), because the price follows the actual rank. That's kept as it is: the price stays honest to the rank, and the harness would flag any pool that needed it.
- *P3, the three-woman warning:* both lines now come from `draftCover`. "Only 3 women: with one out you can still book one women's bout, but there's no one to spare for a second absence. Four are recommended." Two women, one, and none have their own lines.
- *P3, old saves:*
  - **The mail fallback:** an older report without its before-set now tells start-of-week items apart by when they happened (`occurredWeek`). A memo the week dated to its own start is that week's; a paper on the morning's desk about the week before is the week before's. An item saved without the field keeps the older rule.
  - **A damaged unsaved edit:** its contents are checked by kind (`draftValueOk`): the office's draft, the cards, or a broken finish's plan. A damaged one (for example `value: null`) is dropped on its own, on a direct load or a rebuild. The rest of the save loads, with the notice "An unsaved edit in the save was damaged, so that decision starts again from the office's proposal." Before, a wrapper without a key turned the whole save away, and one with a bad value loaded and then failed to open.
- *Names:* `Rowdy` is gone from the women's heel nicknames: the blocklist always rejected it. Every authored word is now tested directly with 200 legal names (`decorate`, the one template for draws and tests), and checked against the famous-nickname list. Each side has a word of every style. Both fallbacks are tested: an unbilled name when every draw shares a gimmick word, and her legal name when every draw is billed.
- *Tests:*
  - **Engine, test/mixed-draft.test.ts:** the fallback count and the forced cap across 5 seeds; the warm-up watched inside generation (only the reference roster, legal pairs, the same print); the authored words and both fallbacks; arrivals compared by the stream's own draws.
  - **Page:** `ownsMail` without the before-set, both ways and for an item lacking `occurredWeek`; seven damaged edits dropped alone with the notice, and the three kinds kept whole.
  - **Browser, new check 63:** on the plain page a mixed save offers no Continue or Load, says why, and exports; Import refuses it; with the flag it continues.

**I169. Build 2's second cycle: legal mixed bills, built (D144).** Engine 0.21.0. Every path that books a bout keeps it within a division: the booker's cards, the owner's builder and lineup, delegation, the feud planner, the AI office, injury substitutions at the bell, and the title. Recipe 2, Road to December and the stock run are unchanged: worlds and events hash as before (`_golden`), and the 30-year calibration moves by its version line only.
- *The rule (`sameDivision`):* two wrestlers can meet only in the same division, and an absent division is the men's. The booker still draws a value for every pair, cross-division included, so an undivided world consumes its streams exactly as before. `legalPairCount` is the sum of each division's half; the AI office keeps four women (`DIVISION_DEPTH`).
- *Bell time:* a substitute comes from the injured wrestler's division, or the bout is dropped; a title bout is resolved after substitutions, and only between eligible wrestlers; a targeted promo and a story angle need a victim in the offender's division (`Incident.divided`).
- *The page:* the bout picker, matchups table, quick picks, headliner shortlist, swaps and feud planner grey out the other division with the reason; the Roster shows each wrestler's division.
- *Old mixed saves:* a mixed save from before 0.21.0 played under cycle 1's rules. It isn't continued or rebuilt: Load Game offers "Restart from the same draft" (`redraft`), which builds a new run from the save's recipe and picks, with the same roster, under today's rules.
- *Gendered copy (backlog 34):* `pronouns(division)` in the engine is the one source. The women's division reads she/her wherever a wrestler is described (advice, warnings, memos and stories, potential, plans, the page's per-wrestler lines); generic text is neutral; the booker, owner and announcer keep he/his. The men's text is byte-identical.
- *The mixed season (200 pools × 52 weeks, `docs/SANDBOX-DRAFT-REPORT.md`):* no cross-division bout, targeted promo or ineligible title entry, on the cards as locked or as run. 0 folds; median closing cash $137,708; 10th-percentile lowest cash $71,433; Prestige 101% of the paired stock run. Bouts dropped with no substitute from the division: 158 in 87 runs; shows cancelled: none. A women's Saturday main event or semi-main in 96% of runs; a women's blowoff in 100%.
- *D145's test, a first reading:* a woman headlined a Saturday in 81% of runs (first, median week 8), with a credible challenger (at least 60% of her star power) on the roster in 80% of those, but a next opponent booked within 8 weeks of her feud ending in only 17%. With four women the division can make a headliner and keep a challenger, but the AI office rarely has the next feud ready. That's a finding for cycle 3 (D142), not a gate: the division isn't ready for a belt yet.
- *Tests:* engine `test/mixed-bills.test.ts` (27); page `test/save.test.ts` (the redraft) and `test/gender.test.ts` (6); cli `test/draft-harness.test.ts` (the mixed season on seed 1001); browser check 62 (the redraft path) and new check 64 (every page path within a division, and the week runs).

**I170. The visual and interaction pass, built (D146).** The page only: no engine change, so the simulation, the booking flow and saves are as before (worlds and events hash the same; an old save opens where it was, a build in progress included).
- *Controls:* compact rectangular buttons with five distinct states. A secondary is raised off the page with an ink border, a quiet one is outlined, the primary is the one rust button. Hover lightens, pressed sinks a pixel, keyboard focus gets a 2 px ring, selected is rust and pressed in (`aria-pressed`), and disabled is flat grey with a dashed edge, never a faded rust. Rust is kept for the primary and for a real selection; the Matchups / Pick wrestlers switch became ink-underlined tabs.
- *One action bar:* every desk screen (the Office, the cards, the builder, the ready-to-run week) and the results end in the same sticky bar at the foot of the desk: what the last click committed (green, once) and what comes next on the left; the secondaries, then the one primary, on the right. On a phone the primary takes the full width under the secondaries. The Office's Reset and Confirm, the cards' Back to the booker's version, Approve and review, Book the main event, Run the booker's card and Approve and run, and the results' Books, Inbox and Continue all moved into it; the old in-flow button rows are gone. Reset and Run follow inline edits without a re-render.
- *What a click committed:* Confirm ("Office confirmed: tickets $2.50 (was $2.00) · December budget …"), a lock ("Locked the main event: A vs B, B wins, DQ, 20 min"), the booker finishing a card ("Loop card complete: your 1 locked bout and the booker's 5"), a reset, and Continue from the results ("Results filed. Oct, week 2 opens on the office"). Before Confirm the Office's bar says what Confirm will commit, live as the price and budget change.
- *The builder:* on desktop the running order, main event first, sits in a column beside the bout editor (above it on a phone), with the card's size and Use the booker's proposal under it. The slot being booked is marked "Booking now" (`aria-current`); a locked slot shows a lock, the pairing and its winner, finish and length, and lights once when it's locked. Winner, Finish and Time are three direct controls, always open and in any order; a choice stays pressed in place instead of folding to a line. The bar holds **Suggest this bout** (quiet), **Booker finishes card** (the primary while the next slot waits for a choice), and **Lock & next** (the primary while a bout is being booked; "Lock & finish card" on the last open slot).
- *The acceptance path* (scratchpad screenshots at 1440 × 900 and 390 × 844, and new browser check 65): adjust the ticket price, confirm, book the main event, take the booker's winner, finish and length, Lock & next, Booker finishes card, Approve and run, open a town on the results, Continue. At every step there is exactly one primary in the bar, in view, and the bar names what the previous click committed. No page errors at either width.
- *Tests:* browser checks updated for the new design (the always-open steps, the shared bar in place of the builder's own tray and the card actions, Booker finishes card) and new check 65 (the path above at both widths).

**I171. Standard sizes, built (D147).** The page only, styles and a little markup; no rule, booking or save change.
- *Bout options:* Winner, Finish and Time each lay their options out in equal columns, one per option (`--cols` on `.step-options`); Time's "Other" field takes a column of its own. Each option has a title line, the booker's tag at the title line's right end, and a detail area clipped to two lines (Time: one), so a tag never makes one box taller than its neighbours. A box too narrow for its title and the tag side by side (`@container`, under 210 px) gives the tag a reserved line of its own, the same in every box of that row. The full text is the option's tooltip; the numbers are tabular.
- *The face-off:* the two wrestlers sit in a fixed three-column row: one left, "vs" in the middle, one right, each name clipped to its half. On a phone each face stacks over its name, and a long name takes a second line.
- *The running order:* every row is one height. That's three lines, at every width: the slot's name with its status ("Booking now", Draft, the lock and Edit), what's booked, and the winner, finish and length. (A two-line phone row was tried first, but it clipped the winner, finish and length, and a phone has no tooltip to show them, so the designer asked for the third line on phones too.) "Booking now" moved onto the name line, an empty active slot reads "Pick a matchup", and each line is clipped with its full text as a tooltip.
- *On a phone:* Winner keeps two columns with four lines of detail, Finish takes a full-width row each (three columns were too narrow for their details), and Time takes two per row.


**I172. Standard sizes in the Matchups list and the Office (D147).** The designer asked for the same sizing rules in the Matchups list and the Office. As before, only the page changed: styles and a little markup, with no rule, booking or save change.
- *The Matchups table, on a desktop:* the columns have fixed widths (`table-layout: fixed`). The Book column no longer takes 170 px, and the Matchup column takes what's left. Every row is one height. A matchup's names get a two-line slot (clamped, with the full pairing as the tooltip), and the sides line sits under it at the same height in every row. The Feud cell is one line ("17 wk builds"), and the search box is as tall as the filter chips.
- *The Matchups list, on a phone:* each card is one height. It holds the faces and the two-line name slot over the sides, with Book at the right, then one line of stars, heat and feud. Only the feud cell is clipped.
- *The Office:* each row has three columns: the label, then the control, then the note. Every control fills the control column at one height (36 px), including Open Talent, which moved there from the note column; the talent summary took its place as the note. Committed shows its total in a read-only field of the same size, with its full text as a tooltip. Notes are clamped to three lines, and on a desktop every row is one height. On a phone the rows stack, with every control at full width.
- *Check 67* measures both screens at a desktop and a phone width.

**I173. Codex's review of the visual pass (D146).** Codex passed D146 on the intended desktop and phone paths, with no P1s. It raised two P2s and a P3 about the bar, and asked for the checks to cover them. The page changed only: no rule, booking or save change.
- *P2, one rule for the week's bar, both ways:* the bar used to remove the booker's Run button after an inline edit and never restore it, and it never revisited the booking button's style, so a Saturday edit left two rust buttons. Now one rule (`weekBarRule`) picks the bar's buttons from the draft, both at render and after every inline edit (`syncWeekBar`). With the booker's cards untouched, his run is offered: it's the primary on a loop week, and on a big night booking the main event is. Once the cards differ, Approve and run is the only primary. Restoring the cards restores the booker's bar.
- *P2, the bar no longer covers a focused field:* the scroll padding was fixed (150 px in the builder), but on a phone the bar can be over 200 px tall. The bar's real height is now kept in `--bar-h`, measured at render and by a ResizeObserver, and the padding is that height plus 16 px. Separately, a field marked invalid that takes focus brings its visible error into view too.
- *P3, the receipt after Edit:* Edit on a locked bout now says "Reopened the main event: it's unlocked until you lock it again." It no longer keeps "Locked …". Commit receipts are announced from one persistent live region (`#announcer`), which sits outside the re-rendered screen. The rebuilt bar's status is no longer a live region.
- *Rust marks the commit:* a quick pick's "Book this pairing" is now a raised secondary.
- *Check 68* covers these cases:
  - the quick-pick screen has no rust pick;
  - after Edit, the receipt and the announcement are right;
  - on a phone, Tab and Shift+Tab into an invalid length leave the field and its error clear of the bar. The field starts just behind the bar, the case that failed; it was confirmed to fail without the fix;
  - on a Saturday, a one-minute edit leaves Approve and run the only primary, and restoring the length brings back the booker's bar.
- *Codex's next steps* (phone running-order summary, a Lock & next shortcut) are left for the designer.

**I174. The phone's running order, folded (D148).** As before, only the page changed, with no rule, booking or save change.
- *The summary:* the running order's first child is a button. It reads "Nothing locked yet · 0 of 6" at first, then "Main event locked · 1 of 6", or "Main event and 2 more locked · 3 of 6", on the top locked slot. A Show card / Hide card label sits at its right end. The button carries `aria-expanded` and controls the running order, and it lights up briefly on a lock, as the locked slot's row does.
- *Folded:* at 640 px and under, the rest of the running order is hidden until the button is pressed. That's the card's heading, its slots and its settings. Pressing it opens them in place without a re-render, and pressing again folds them. The choice holds for the session and is not saved. Above 640 px the button is hidden and the running order is always open.
- *Checks:* check 69 covers the summary, its changes and the toggle on a phone, and confirms the desktop is unchanged. Checks 66 and 68 open the running order on a phone before they reach into it.

**I175. The Lock & next shortcut (D149).** Only the page changed, with no rule, booking or save change.
- *The key:* a document-level `keydown` listener presses `#lock-bout` on Ctrl+Enter or ⌘+Enter, without Alt or Shift and not on a key repeat. It works from anywhere, a choice or the minutes field included, but only while the button is shown and enabled and no dialog is open; otherwise the key does nothing. It cancels the key's default, so a focused choice isn't pressed as well.
- *Discoverable:* Lock & next (and Lock & finish card) carries `aria-keyshortcuts="Control+Enter Meta+Enter"` and a tooltip naming the key. It also shows a small key cap, "Ctrl+↵" (or "⌘↵" on a Mac), at the end of its label. The cap is hidden on a phone and on touch screens.
- *Check 70*, at a desktop and a phone width:
  - the key does nothing while Lock is disabled;
  - from a focused choice, it locks without pressing that choice;
  - from inside the minutes field, it locks the semi-main at the length just typed;
  - the cap is shown on a desktop and not on a phone.


**I176. Stipulations and time-limit draws: the engine (D150 step 1, engine 0.22.0).** The rules and their effects are in. Nothing books them yet: the AI booker (step 2) and the page (step 3) come next. Cards without a stipulation or a draw resolve exactly as before, and every existing test, golden and hash is unchanged. The numbers live in `sim/stipulation.ts`, not in the constants, so the constants hash is unchanged too (as with the title, D138). They are D150's starting numbers, to be set with the season harness in step 2.
- *Types:*
  - `FinishType` gains `'draw'`.
  - `MatchBooking` gains `stip?: 'falls' | 'nodq' | 'cage' | 'llt'`.
  - `WrestlerStatus` gains `'away'`, with `awayWeeksLeft?` and `returnedWeek?` on the wrestler.
  - The promotion gains `stipLastRun?`, the week each stipulation last ran.
  - All are optional, so 0.21 worlds load as they are.
- *Booking rules* (`stipulationProblems`, checked by the week's card validation after the card's shape):
  - A draw needs 20 minutes or more and can't be a blowoff.
  - A stipulation belongs on a big show or the tentpole, and must use one of the finishes it allows:
    - falls: any finish, 20 minutes or more;
    - no DQ and the cage: clean, dirty or a draw;
    - loser leaves town: clean or dirty, and only as the feud's blowoff (which already needs a running feud of `BLOWOFF_MIN_WEEKS`).
  - A champion in a loser-leaves-town match needs the title on the line. The card's shape rejects an unknown stipulation.
- *A draw:* the resolver gives no winner (`winnerId` null, finish `draw`), so no Star Power changes hands and there's no win bonus.
  - The outcome check allows a null winner for a draw as well as a no contest, but only when the draw was booked.
  - In a running feud, a draw builds ×1.25 (`DRAW_HEAT_BUILD`, above a DQ's ×1.10). Its loop spend factor is 0, as for a no contest.
  - It costs buzz as a dirty finish does. Its refusal stakes are 0, so no refusal check is rolled.
  - In a title match the champion keeps the belt (a defense), and a vacant title stays vacant. `crowningFinish` turns a draw into a dirty win, as it does a DQ.
- *The lifts:*
  - The match quality M is multiplied by the stipulation's stars (falls 1.04, no DQ 1.06, cage 1.08, loser leaves town 1).
  - The match's appeal is multiplied by 1 + its lift (+10%, +12%, +25%, +30%). The lift follows through to the draw and to the card's promise (O103), since both come from `cardAppeals`.
  - Both lifts scale with freshness: 0 the week after it ran, rising linearly to 1 over 8 weeks for falls, 12 for no DQ, 16 for loser leaves town and 20 for the cage.
  - Freshness is frozen with the week (`FrozenWeek.stipFresh`, present once any stipulation has run). It isn't faded for the injury chance (×1.5 for both wrestlers in a cage or no DQ, capped at 1) or the blowoff spend.
- *The blowoff spend* is multiplied by the stipulation's reset and capped at 1: no DQ ×1.15, the cage ×1.3, and loser leaves town spends all of it. A no contest still spends nothing.
- *Loser leaves town:*
  - The loser's refusal stakes are ×1.5.
  - At the end of the week a clean or dirty loser who is still active goes `away` for 12 weeks (`LLT_AWAY_WEEKS`). A no contest sends no one.
  - While away he's off every card and the booker's view. He draws no retainer, his weeks away neither count toward his unbooked streak nor count against his loyalty as unbooked weeks, and he takes no departure draw.
  - He comes back at the start of week (left + 13) as active, with `returnedWeek` set.
  - For 6 weeks (`RETURN_WEEKS`) a fading share of his return lifts his matches' appeal by up to +25% and his pairs' heat buildup by up to +50%. That share is frozen as `FrozenWrestler.returnFade`.
- *Dropping a stipulation:* a substitute drops it, as he drops the blowoff (D114). So does a refusal's "change the finish" when the stipulation can't end in a DQ (no DQ, the cage, loser leaves town, the last of which also loses its blowoff). Falls keep it.
- *Events:*
  - `match_result` (and its booked finish) names the stipulation when there is one.
  - Two new events, `left_town` (with the week he's due back) and `returned`, are public facts. The sports page will carry them once the media has headlines for them (step 3).
  - The stand-in resolver used by tests gives a booked draw no winner too.
- *Tests:* `stipulation.test.ts` (21) covers the rules, freshness, the lifts and resets, draws, refusals and title defenses. It also runs a 52-week sandbox season on hooks that put loser leaves town on every legal blowoff, a cage on every big main event and a draw on long loop main events. In that run the loser is away for 12 weeks, never booked meanwhile, and back on time, and the run is deterministic. The same big show with and without a cage on top gives exactly ×1.08 the match quality and a higher appeal. A run without stipulations carries none of the new fields.
- *Reports:* the 30-year calibration rerun on 0.22.0 is unchanged but for its version line, since the AI books none of them yet.

**I177. A material for each part of the week (D151).** Each place in the week now has its own surface, and the controls are the same across them.
- *Where it lives:* the materials block at the end of `page.html`'s styles. Each material is a set of tokens on `:root`, redone for the dark theme, and overridden locally on its container (`.masthead`, `.front-page`), so what sits inside picks it up without its own rules.
- *Office:* the header is the promotion's navy band, `#23344A`, in both themes, with its own ink, muted and line colours. December's budget is grouped by a 3px navy rule down its side and a navy heading. The rule sits in the gutter (a negative margin), so the budget's controls keep the same column as the ticket price and Talent (check 70's layout).
- *Builder:* a chosen winner, finish or length, and any pressed chip, is slate (`#283B51` with a `#7FA3C0` edge in the dark; a pale slate in the light) with a ✓ before its label. The booker's call is an outlined neutral tag. Copper is left for the one primary action, Lock & next. The running order sits on its own slate surface (`#212C3A`, 1.21:1 against the editor, up from 1.01:1). The active slot has a slate edge stripe and a "Booking now" tag, and locked bouts are neutral with a lock.
- *Courier:* the masthead, headline, lead and Around the Territory sit on a newsprint sheet (`#E7D9BE`, ink `#24211D`, 11.5:1) in both themes; the reports below it and the action bar stay on the page's own surfaces.
- *Lamplight Classic:* the poster is oxblood (`#582A33`) with cream type and aged-gold (`#C6A15B`) accents; the calendar day, its key, the strip and the feud timeline's Classic week use the same three. Gold is decorative or large; text on oxblood is cream (9.45:1) or gold at 4.82:1.
- *Scenario art:* Road to December's card is a warm marquee with burgundy, the sandbox's steel blue (`sc-marquee`, `sc-steel` on the SVG).
- *Contrast:* every new text pair is 4.5:1 or better in both themes.
- *Tests:* browser check 71 reads the colours in both themes on a real run: the navy band, a chosen finish's slate and ✓, Lock & next's copper, the running order's slate and the Courier's newsprint. The full browser suite passed apart from check 70's two layout checks, which the gutter rule then fixed (rerun alone).
- *Played:* an ordinary week (Office, the loop builder, the Courier) and the week-43 Saturday card (Office, the card, its builder) in both themes, and the Classic in the Feuds planner.

**I178. One complete Harbor City Saturday (D152, step 1).** The first slice of the art from three places: the home arena before and after a big show, the bill with both faces, and the *Courier*'s photograph. All in `art.ts`, drawn in code as inline SVG like the rest (D124).
- *The arena* (`harborVenueSvg`): pixel art on a 160×90 grid, drawn at whole pixels (`shape-rendering: crispEdges`). It has a narrow brick front with a cornice and two upper windows, a tall vertical ARENA sign, the marquee with two lines in a 3×5 pixel font (`pixelText`: "HCW WRESTLING" and the main event by surname, `marqueeName`, or MAIN EVENT TBA), a ticket booth set off to the left, a street lamp and the city behind. The people are 3×7 pixel figures, most in hats, placed by a seed from the week so the same night always looks the same. It keeps its own night colours in both themes.
- *Its states* (`venueState`, `venueCrowd`), judged against the hall's own capacity:
  - *before:* the lights on, the doors closed and lit, two people walking up;
  - *light* (under two thirds full, `STRONG_HOUSE`): 3 to 13 people in small groups with sidewalk between them;
  - *strong:* a queue from the booth and along the block, 14 to 26, with the doors open on a warm lobby;
  - *sellout* (only when attendance reached capacity): 44 in two rows and a SOLD OUT card on the booth.
- *Where it shows:*
  - Before a big show in the home town, on the Saturday card (the week's choice, the card list and the builder), beside the bill. On a phone the builder leaves the picture out to keep the editor close.
  - After it, at the top of the results, with the attendance over the capacity, the words (Sold out, A strong house, Seats to spare) and the gate beside it. A big show away from home has its bill but no arena yet: the second venue is the next step.
- *The bill:* the main event's two portraits in the promotion's ink on the bill's cream (`inkPortraitSvg`, a face-tight crop mapped through two inks). When the main event changes, the bill stamps once (`sb-fresh`).
- *The photograph* (`courierPhotoSvg`): the two wrestlers face to face under the ring lights, in the paper's dark ink with a halftone screen, beside the lead, with a dated caption. It's the main event, unless another bout on the big card beat it by half a star or more in the critic's eyes. Then the caption says that bout stole the show on the undercard.
- *Motion:* the marquee's bulbs light in four steps and the two walkers reach the doors in about half a second; the photograph settles onto the page. Each runs the first time its picture is drawn, not on a redraw. Reduced motion shows the last frame.
- *Report:* each match line now carries its two wrestlers' IDs (`ids`) for the portraits. Archived weeks drop them, and older reports find the IDs by name. The save check accepts the field when it's there.
- *Tests:*
  - `art.test.ts` (7): the states against capacity; more people as the night goes better; the same night drawn the same way; SOLD OUT only on a sellout; the open lobby only for a crowd; the pixel font; the marquee names; the two inks; the archive drops the IDs.
  - The report test checks the IDs.
  - Browser check 72 plays to the week-43 Saturday at the cheapest ticket. Before the show, the arena stands beside a bill with two faces. After it: a sold-out night with 4,000 / 4,000, a photograph dated week 43, the bulbs' reveal running, and a still under reduced motion.
- *Played:* the week-43 Saturday at the top ticket price (2,489 of 4,000, 62%: a light crowd, small groups, closed doors) and at the bottom one (4,000 of 4,000: the SOLD OUT card, a line down the block, the lobby open), desktop and phone. Which night went better is clear from the picture before the numbers.

**I179. New Game as one featured scenario (D154).** The New Game screen rebuilt around one scene per scenario.
- *Scenes* (`art.ts`):
  - `harborVenueSvg` takes a `width`, to run the sky, the city and the street on to the right for the title, and `snow`: snow on the ledges and the curb, and flakes falling. The flakes come from the generator after the people, so a night's crowd stands where it did.
  - `smallHallSvg` is new: a squat cinder-block hall with a striped awning, CIVIC HALL over the door, one window lit, a letter board saying OPENING NIGHT, a utility pole and firs, in steel and slate at dusk. Nobody's there yet. It's drawn in the same pixels as the arena, so it can be the second venue later.
  - Both scenes crop from the left (`xMinYMax slice`), so a phone shows the building.
  - `scenarioArtSvg`, the old shared marquee, and its colours are gone.
- *Scenarios* (`scenarios.ts`) gain a `pitch`, a `challenge` and a `startLabel`.
- *The screen* (`setupScreen`):
  - The header is the wordmark, "New game" and a quiet Back.
  - The scenarios are text rows.
  - The feature is the scene with the badge, the title and the challenge over its right side, then the description, the span and Victory conditions (or How it's scored).
  - The setup strip has the level as a segmented control with the chosen level's description under it, the guide's checkbox, the territory line with Advanced setup, and Start beside them.
  - Choosing a scenario or a level keeps focus on that choice.
- *Layout:*
  - Two columns from 980px wide; below that the scenario rows sit side by side over the feature.
  - The title goes over the scene when the feature is at least 600px wide (a container query). Narrower, it sits on the scene's night just under it.
  - On a phone, Start is full-width at the foot.
- *Motion:* the snow falls one frame in 16 seconds on a loop and the bulbs flicker. Both are off under reduced motion.
- *Tests:*
  - `art.test.ts` gains two tests: the wide and snowy arena keeps the night's crowd, and the small hall is the same every time, empty, with one window lit.
  - Browser check 73, at a desktop and a phone width, checks:
    - one picture per scenario, with none in the list;
    - the title over the scene on the desktop, and the challenge line;
    - "Start Road to December" and "Go to the draft";
    - the levels in one row, with Hard explained once chosen;
    - focus kept on the scenario after choosing it;
    - the small hall for the sandbox;
    - snow that stops under reduced motion.

**I180. Pixel scenes at whole-pixel scales (D152, D154).** The 3×5 marquee letters rendered unevenly at some widths, because the scenes were stretched to fit their frames: about 3.1× on New Game at 1440 px wide, 1.9× beside the Saturday bill and 2.6× on the results. Under `shape-rendering: crispEdges` some one-pixel strokes became three screen pixels and others four (or, below 2×, one or two). At full size the letters stayed legible but lumpy; in a reduced screenshot "LAMPLIGHT" read close to "LANPLIGKT".
- *The fix:* every pixel scene is now drawn at a whole number of screen pixels per scene pixel. Each scene is drawn wider than its frame and the frame crops it on the right; the buildings sit on the left, so nothing that matters is lost.
- *New Game:* the scene is 400 wide and the scale comes from a container query on the feature: 2× under 750 px, 3× under 1,000, 4× beyond. At the desktop width the frame shows about 261 scene pixels at 3×, 270 px tall. The title still starts past the arena's street lamp at every width.
- *The Saturday arena* (beside the bill and on the results) is drawn 200 wide (`VENUE_W`) and sized by a container query on `.venue-pic`: 2× (180 px tall), or 3× from 480 px wide.
  - The bill's picture column is 320 px, so it shows the 160-pixel scene whole at 2×.
  - The results' column is 480 px, so it shows the scene at 3×.
  - On a phone, both are 2×.
- *Still uneven:* at a fractional device pixel ratio (a display scaled to 125% or 150%), 3 CSS pixels aren't a whole number of device pixels.
- *Tests:* browser checks 72 and 73 now require a whole-number scale on all three scenes. Check 73 also requires the New Game scene's height to be exactly 90 scene pixels at that scale.

**I181. New Game after Codex's review (D155).**
- *Contrast:*
  - Over the art, the title, the challenge and the badge sit on a backing at 93% strength from the point the text starts. It feathers into the scene over the copy's left padding only.
  - The art and the copy now share one grid cell, so a long title makes the scene taller instead of spilling out of it. Before this, the sandbox's three-line title ran off the scene onto the light panel at about 980 px wide. The extra height is the scene's own sky, above the art.
  - The title's size follows the scene's width (`cqi`), not the window's.
  - Measured against every pixel behind the letters at 13 widths from 1440 to 390, the worst case is 6.7:1, on the sandbox's badge. Codex measured 3.8:1 and 1.9:1 before.
- *The sign:*
  - `harborVenueSvg` takes `sign`. When both lines can be drawn in the 5×7 sign lettering (`SIGN_GLYPHS`: the ten letters of LAMPLIGHT and CLASSIC, set two pixels apart), the marquee grows from 17 to 24 pixels tall, and the ARENA sign shortens above it.
  - Any other bill falls back to the 3×5 font, so the Saturday nights are drawn exactly as before.
- *Motion:*
  - The first time each scene is drawn in a session, it gets the D152 reveal (`pv-anim`). The bulbs come up in half a second, and the snow drops 36 scene pixels into place over five seconds, easing out, once.
  - The snow's second copy now sits a frame below, so the bottom of the frame is never empty while the flakes fall.
  - A redraw, such as changing the level, doesn't replay either.
- *The phone (640 px and narrower):*
  - Start sits in a fixed bar at the foot of the screen. The page keeps 76 px clear below it, and the scroll padding is 92 px, so a focused control scrolls clear of the bar.
  - The scenario rows are shorter, and their era line is gone (the badge carries it).
  - The feature is no longer a size container (the scene is), so the bar's fixed position isn't trapped inside it.
- *Accessibility:*
  - Each level's radio is described by its own hidden description (`difficulty-desc-*`).
  - Victory conditions and Advanced setup remember being opened (`setup.open`) through a redraw.
- *Tests:*
  - `art.test.ts` gains two tests. The sign lettering covers both words and fits the panel. The tall marquee appears only when asked for and when it can be drawn; otherwise the night is drawn as before.
  - Browser check 73 now:
    - measures the worst contrast of the title, the challenge and the badge against the pixels behind them (at least 4.5:1);
    - requires Start to be fully in the first screen at both widths, and on top;
    - checks each level's description;
    - checks motion that runs once, settles within five seconds and doesn't replay on a redraw;
    - checks that Victory conditions stays open through a redraw;
    - checks, on the phone, that the territory field and its error stay clear of the bar after an invalid number.

**I182. The Books' charts at their drawn size.** The trend charts (D125 E5) are drawn 300 wide and were stretched to the full width of the Books. On a wide window that made them about 6.5× their drawn size: the labels, which are about 10 px as drawn, came out over 60 px, and the columns were over 150 px wide (reported from a 2,000 px screen).
- *The fix:* the charts sit side by side in columns 300 to 380 px wide (`.trends`, `auto-fill`), so they're drawn at no more than about 1.27× (1.19× on a phone). A wide screen fits more charts across instead of making them bigger.
- *Test:* the Books check widens the window to 2,000 px and requires every chart to be drawn at no more than 1.3× its size.


**I183. Salary step 1: versioned deals and settlement (D156, D157; docs/SALARY-PLAN.md).** Engine 0.23.0. The new rules exist behind an option; the page still starts every new game under the legacy economy (`NEW_GAME_ECONOMY` is undefined in `main.ts`) until step 2 gives the owner the renewal decision.
- *The economy version:*
  - `World.economy?: { version: 1 }`. A world without it is the legacy economy, exactly as before.
  - It travels through every start path: `generateWorld` and `createDraftWorld` take `economy`, `startRoadToDecember` passes it on, and the page's `def.start` takes `{ economy }`.
  - A rebuild by replay reads the save's own `world.economy`. A missing field is legacy; a version this build doesn't know is refused ("it was made with pay rules this version doesn't know"). Replay this scenario and Restart from the same draft repeat the run's economy.
- *A deal* (`WrestlerState.deal`): a key (`<id>/<n>`, the signing number), a weekly guarantee in whole dollars, points, the week signed and the week it ends.
- *Worth* (`econ/payroll.ts`, registry entries `econ.payroll.worth` and `econ.payroll.market`): guarantee = max(FLOOR, BASE × (1 + S/S_REF)^ALPHA × market × temperament), points = (1 + S/S_REF)^BETA × temperament.
  - The market is the loop show's gate on the books against GATE_REF, with a Prestige premium capped at PRESTIGE_K, clamped to MARKET_MIN–MAX. With no loop shows on the books it is 1.
  - Temperament reads Ego and Business Sense up and Loyalty down, plus a personal draw, clamped.
  - The personal draw comes from the new `seedKeyedStream(seed, 'deal_personal', id)`, keyed by the seed and his ID. No global stream was added, so no legacy world's RNG snapshot moves.
  - Division is never an input (tested).
- *The numbers* (`PAYROLL[1]`, kept out of the pinned constants as `DRAFT` is, so the constants hash is unchanged):
  - TERM 52, FIRST_TERM_MIN 8;
  - BASE $15, FLOOR $15, S_REF 200, ALPHA 1.6, BETA 0.5;
  - GATE_REF $2,200, GATE_EXP 1, PRESTIGE_REF 2,000, PRESTIGE_K 0.25, market 0.7–2.0;
  - EGO_K 0.15, BIZ_K 0.1, LOYAL_K 0.1, personal sd 0.06 capped at ±0.12, temperament 0.7–1.4.
  - The first tuning (BASE 30, ALPHA 1, FLOOR 20) gave only a 3–5× spread at the same total cost. Steeper growth with a lower base gives 6–10×.
- *Settlement:*
  - Each working roster wrestler is paid his guarantee each week, posted to the new ledger account `guarantee`. There is no retainer in an economy-1 week. The pay rank and the week's pay totals count it.
  - The nightly pool is unchanged; its split weights card position × points instead of × (1 + ln(1 + Star Power)). The pool still reconciles to the cent.
- *First deals:* `withEconomy` gives the opening roster their deals at worth, ending from week 8 to week 52 in roster ID order, so renewals don't fall at once. A hire signs at worth when he's hired.
- *Renewal (placeholder):* a due deal renews at the start of its week, before booking, at his worth then, for another 52 weeks, recorded as a `deal` event (office audience). Step 2 replaces this with the owner's accept, counter or let go.
- *Proof:*
  - Legacy parity: 12 runs before and after the change are byte-identical in world, events and ledger: the stock world for 104 weeks, the draft for 60 weeks and Road to December for 12 weeks, on seeds 1, 2, 3 and 7, under the 0.22.0 identity.
  - The 30-year calibration harness (100 seeds) on 0.23.0 measures exactly what it did on 0.22.0. The report changed only its version line; the controlled reruns weren't repeated.
  - Because legacy worlds are unchanged, saves from 0.22.0 load as they are (`COMPATIBLE_ENGINES` gains '0.22.0').
  - Tests: `payroll.test.ts` (14) and a page test that both scenarios' starts carry the economy and rebuild the same world from the seed and draft.
- *The paired harness* (`sim pay`, docs/PAY-REPORT.md): 40 seeds × 5 years, the stock world and the sandbox's draft, each under legacy and economy 1. Every gate passes:
  - Opening cost against legacy: stock −1.8% (weeks 1–12) and −2.3% (year one); sandbox +0.1% and −1.3%.
  - The sandbox's D135 gates under economy 1: no folds, median closing cash $133,483, p10 lowest cash $80,179, Prestige 104% of stock.
  - Opening guarantees: stock $15–$144 (median $65, 9.6×); sandbox $26–$151 (median $88, 5.6×).
  - The year-one cohort's top earner over its median: 2.26× against legacy's 1.90× (stock).
  - Over five years the same wrestlers' median guarantee went $79 → $116 (stock) and $91 → $150 (sandbox). Where the loop gate grew at least 10%, it went $77 → $133.
- *For step 3's calibration:*
  - The top star opens near $150 a week, under the plan's $250–$350. Reaching it within the ±5% opening-cost gate would mean moving part of the payoff share into guarantees.
  - The sandbox under economy 1 closes five years with less cash than legacy (median $279k against $356k), and its last year's pay is 54.4% of revenue against 52.8%.
  - Refusal payoffs ran higher in year one (stock 180 against 142).
  - Renewals at worth never fall: the roster-wide median guarantee drops over five years ($73 → $30) only because prospects replace veterans.

**I184. New Game: no visible description of the levels.** The designer asked for the line under Easy · Normal · Hard ("Easy · open books · Every projection…") to go.
- New Game shows the three levels with no text under them. Each level's radio keeps its hidden description (`difficulty-desc-*`), so a screen reader still says what it means, and hovering shows its full name.
- Browser check 73 now requires no visible description, still requires each level to be described for screen readers, and checks the chosen level through a redraw by the checked radio.

**I185. Salary step 2: renewals decided by the owner (D156, D157).** The plan's step 2, one complete renewal path, behind the same option as step 1.
- *The engine (0.24.0):*
  - Under economy 1 a deal that ends this week comes to the owner right after the office's view is built and before booking, one decision per due deal in key order (`renewal:<deal key>`, `WeekAnswers.renewals`).
  - The wrestler asks his worth. The owner may accept, counter with a lower guarantee or fewer points, or let him go.
  - A counter is taken by a seeded draw (`deal_counter`, keyed by the deal) against a logistic chance (`econ.payroll.counter`): how far the offer falls below the ask, and his mood from Promoter Loyalty (content, steady or sour). An offer that isn't below the ask, isn't positive or isn't whole dollars is rejected as invalid.
  - Refused or let go, he works the advertised week on his old deal and leaves at the start of the next (`reason: 'not_renewed'`); a champion's belt is vacated then, as for any departure.
  - Deal events record each outcome, and the week record carries the guarantees paid.
  - Legacy worlds and events are byte-for-byte the same as 0.23.0's, so 0.23.0's saves load as they are (`COMPATIBLE_ENGINES` gains '0.23.0').
- *The AI owner* (`renewalPolicy`, also the delegated proposal):
  - accepts anyone it needs for the roster floor, legal pairs or division depth, and everyone before it has four weeks of books;
  - as an Old-Schooler, keeps its top three by Star Power unless it is losing money without runway;
  - when losing money below its buffer, lets go anyone under the roster's median value per cost;
  - otherwise accepts if the payroll stays within 60% of revenue, and counters (85% of the guarantee, 92% of the points) when it doesn't or, as Money Man, for anyone under the median.
- *Road to December* under economy 1 holds one authored renewal: the top active non-champion's deal ends in week 45, and other deals that would end before the finale move past it.
- *The page* (behind `?pay`, or `payoff-dev = 'pay'`; new games otherwise start under the legacy economy):
  - The renewal comes first in its week as a "Deals" step: his deal now, his ask for 52 weeks, the change to the weekly payroll, the booker's read and advice, and what happens if he goes.
  - A counter form with the office's read of the chance (Easy about N%, Normal a range, Hard the booker's word) and the problem if the offer is invalid.
  - A counter typed in survives a reload as a draft; the answer is logged and survives a reload, and a rebuild replays it.
  - The Office shows a payroll receipt: this week's guarantees, last week's pay split, and the deals ending within four weeks.
  - Browser check 74 plays Road under `?pay` to week 45, counters at 85% of the ask through two reloads, runs the week on it, and rebuilds to the same wrestlers, roster and cash with no fallbacks.
- *Tests:* `payroll.test.ts` (25), and `takeProposal` for tests that accept every proposal.
- *The paired harness* (`sim pay`, docs/PAY-REPORT.md), 40 seeds × 5 years with the AI owner renewing. Every gate passes:
  - Opening cost against legacy: stock −1.8% (weeks 1–12) and −3.7% (year one); sandbox +0.1% and −3.6%. Year one is cheaper than step 1's because counters land below worth.
  - The sandbox's D135 gates: no folds, median closing cash $132,205, p10 lowest cash $80,179, Prestige 106.9% of stock.
  - Renewals: stock 1,778 accepted, 159 countered and taken, 141 countered and refused, none let go; sandbox 1,805, 146, 147 and 2. About 7% of due deals end with the wrestler leaving.
  - Over five years the same wrestlers' median guarantee went $73 → $116 (stock) and $86 → $141 (sandbox).
- *For step 3:* stock Prestige in year one is lower under economy 1 (693 against legacy's 753), and refusal payoffs are higher (293 against 142); both are worth watching once underpay moves Promoter Loyalty.

**I186. Salary step 3: pay pressure, calibrated and shown (D156, D157).** The plan's step 3, behind the same option as steps 1 and 2.
- *The engine (0.25.0):*
  - A wrestler's shortfall is `u = ln(worth ÷ guarantee)` (0 when he's paid at or over his worth); he is short while `u` is over 0.15. His worth is the deal he'd sign for this week (`worthOf`, the same rule that makes deals).
  - After more than 8 straight weeks short, Promoter Loyalty is pulled down by `min(0.08, 0.2·u)` a week (`econ.payroll.underpay`). Under economy 1 this replaces the pay-rank term; the legacy term is unchanged.
  - The loss the pull caused is kept as `payPull`, fading 1% a week like Promoter Loyalty's own reversion. It is what a departure is measured against: what his chance would have been without it.
  - The bottom-quartile pay flag on the departure draw is off under economy 1: the shortfall now acts through loyalty alone. A departure the shortfall decided (the draw falls under the chance with it, and over the chance without it) is a jump for money (`reason: 'jumped'`). The new office is his tied contact if he has one, otherwise a keyed draw on the deal (`deal_jump`).
  - The booker's memos (office_memo channel): a heads-up 4 weeks before a deal ends (the terms, and whether he'll want more, the same or less), how each renewal went, and who jumped and where.
  - The owner's view carries each deal's worth and weeks short, and a prospect's ask.
  - Legacy worlds and events are byte-for-byte the same as 0.24.0's, so 0.24.0's saves load as they are (`COMPATIBLE_ENGINES` gains '0.24.0').
- *The strength* was the designer's choice of three (moderate: K 0.2, cap 0.08). At K 0.1 the pull moved loyalty by 1–3 points a year and almost nobody jumped. K 0.4 with a 0.12 cap doubled the jumps (0.21 per 1,000 wrestler-weeks) and changed little else.
- *The page* (behind `?pay`):
  - Roster: a Deal column (guarantee, points, the week it ends) with his worth in its title by level: Easy a figure, Normal a range to the nearest $5, Hard the booker's word. An Underpaid mark once he's short, which turns red past the grace period, and an Underpaid filter.
  - Free agents: an Asks column, what each would sign for.
  - Inbox: the booker's heads-up, renewal outcomes and jumps, as memos.
  - Books: a Payroll table (guarantees, payoffs, total, renewals, jumps) for the year so far against last year. The year review and year-so-far rows carry the same, and saves validate it.
  - Browser check 75 plays Road under `?pay`: the Roster's deals with worth ranges, the week-45 heads-up in the Inbox by week 43, and the Books' payroll; a legacy run shows none of it.
- *Tests:* `payroll.test.ts` gains the shortfall threshold, the grace and the cap, the jump attribution, a roster paid half its deals (more short weeks, a pull and lower loyalty than a fair one), and a forced jump test (named offices, none of the fields in a legacy world).
- *The paired harness* (`sim pay`, docs/PAY-REPORT.md), 40 seeds × 5 years. Every gate passes, the new growth gate included:
  - Exits per 1,000 wrestler-weeks, stock: legacy 4.63 (departed 3.53), economy 1 5.15 (departed 3.02, jumped 0.10, not renewed 1.11). Sandbox: 4.60 against 5.63.
  - Median tenure of leavers: stock 75 → 52 weeks, sandbox 72 → 55. Economy 1 churns more, mostly through renewals that end, not through jumps.
  - The top three by Star Power kept through the year: stock 81.4% → 81.3%, sandbox 84.5% → 80.8%.
  - About 30% of wrestler-weeks are short of worth under economy 1. Most of that is the opening roster's staggered deals and raises that lag a rising worth.
  - Growth gate: where the loop gate grew at least 10% over five years (32 runs), the same wrestlers' median guarantee rose 1.76× (target ≥ 1.5×); where it didn't (46 runs), 1.45×.
  - Year one under economy 1 against step 2: stock Prestige 681 (step 2 693, legacy 753); refusal payoffs unchanged at 293.
- *Left for step 4 and later:* the direct departure multiplier (Left for later in the plan) isn't needed yet; jumps are rare by design and the loyalty pull carries the pressure. The roster-wide median guarantee still falls over five years (67 → 32), as in step 2, because cheap prospects replace leavers.

**I187. Decision flow, pass 1 (D159).** The plan's first pass (`docs/FLOW-PLAN.md`), page only.
- *Refusals:* paying a refuser no longer promises the booked finish. Easy says he does the job about 90% of the time (`PAYOFF_RESOLVES`) and that otherwise it comes down to one night; Normal and Hard say it usually keeps the booked finish and he can still go off-script.
- *Finish options:* every option carries the same labelled lines in the same places: Heat (the level after and the change, or "ends the feud"), Star Power (the swing with the chosen winner, or its share before one), Crowd (on Clean too). Options within 0.05 of each other's heat say so, and when all three are, each says "about the same heat as the others". Hard shows Feud and Crowd in words.
- *The Courier:* the owner's decision lines are on the paper's first screen as Your calls, after the lead and before the money; they no longer repeat below it. A line about a bout carries its match ID and an Open bout link that opens the night and marks the row. The result names its sources: "Critic average 3★ · Booker expected 3–3.75★" (Easy the booker's likeliest figure, Hard no forecast; a substitute's bout gets none). Older reports show their lines without links.
- *Browser check 76:* Road on Normal: the loop main event in Your calls ahead of the nights, Open bout landing on its row, the payoff's wording, the week-43 refusal first in Your calls after changing the finish, and the finish options' rows at the same heights. Check 29's finish assertion reads the new rows.

**I188. Salary step 4: the review packet, and the Roster's deal cell.** The plan's step 4 is Codex's review of steps 1–3 with the harness report and screenshots.
- *Found while taking the screenshots:* in the Roster, a deal's "to week N next year" line and its Underpaid mark ran into the Pay/wk column. The cell's grid let it shrink below its text. The deal cell now sizes to its widest line, the mark has its own line, and check 75 fails if any Roster cell runs into the next.
- *Put to Codex as a question, not changed:* Road to December under economy 1 opens with 6 of its 12 wrestlers Underpaid, sore. The opening deals were made at week-0 worth and staggered to week 52, and the AI's 39 weeks raised the market under them, so the authored renewal asks 2.4× his deal ($95 → $231). The sandbox at week 27 shows 9 of 14 marked, in line with the harness's 30% of wrestler-weeks short.

**I189. Decision flow, pass 2 (D159).** The plan's second pass (`docs/FLOW-PLAN.md`), page only: no engine rule, save format or simulated result changes.
- *The Office's one line:* at the Office and the Cards, one line ahead of the desk names the most urgent thing, with a way into it. It replaces the December nudge. Deadline first:
  - *This week:* December's budget on its week ("Go to the budget"), and Saturday's main event on a big week ("The Weasel vs Calder is on the bill", with Book Saturday's main event at the Cards; at the Office, a line to settle the office first).
  - *Coming up, within four weeks:* a deal running out (with his worth at the reader's level, and Open Talent), and December's headliner when the best candidate's start is that close.
  - *Heads up, from last week:* towns under a third full at the price ("Lone Pine was under a third full at $2.25 last week"), and a feud going stale.
  - *Otherwise* December's headliner while the shortlist is open, as the nudge said it.
  - A refusal or a renewal still takes the whole desk, so it needs no line. Nothing shows during the first-week guide.
- *The December shortlist:* each candidate has three aligned lines, Rating outlook, Heat and Timing risk (Hard: Heat and Timing risk, in words). Open feud goes to a running feud's place in the Feuds list, or lays a new pairing out in the planner; Back to the shortlist returns to the same candidate.
- *The Books:* an occupancy cell, or its town in the table, opens that week's report at that town's night; the dialog's button reads Back to the Books and returns focus to that week's row.
- *The Roster:* Ring, Talk, Look and Star Power are words beside their icons on a desktop (icons alone under 640 px), and the sort buttons are named ("Sort by Ring").
- *Pacing:* an ordinary big Saturday's paper opens on a short strip, the street and the queue at the same 2× pixels with the house beside it, so the lead and first clipping fit on the first screen. The tall scene stays for the Classic, a title change and a new attendance record at home. The bar's buttons are Review before running and Run now.
- *Browser check 77:* Road on Normal, end to end: the Office's line (December's budget at week 40, the main event at week 43 and its button into Saturday's builder), the bar's names, the shortlist's rows and the way back, an occupancy cell to its night and back, the named headers, and the strip on week 43's paper. The earlier checks that reached the shortlist through the nudge open the Feuds tab instead, and check 40's Run label reads Run now.

**I190. Salary review, the P1s (D160).** Codex's two blocking faults in the personal deals, fixed in the order the designer chose.
- *A run keeps its economy:* Replay, Load Game's restart and redraft, and a sandbox's Draft this territory again start the economy the run had, none for a legacy run, instead of the page's launch flag. `?pay` now only chooses for a brand-new game.
- *Same-week renewals see next week's roster:* after each renewal the Office's view is rebuilt with who is leaving (`OwnerRosterEntry.leaving`), so the next renewal, the division-depth checks and value per cost count only next week's roster. Several deals ending in one week can no longer leave too few wrestlers for a legal card. Rebuilding makes no new draws (the estimates are memoized), and legacy runs are unchanged.
- *Tests:* four deals due in one week (the leaving lists, the Office's view, the accepted raise and the guarantees still paid); the policy's depth with wrestlers leaving; browser check 78 (a `?pay` run reopened and replayed without it stays on deals, a legacy run replayed on `?pay` stays legacy, and an old legacy save restarted on `?pay` starts legacy).

**I191. Layout pass: the Books in titled panels, the other tabs boxed (the designer, 2026-12-04).** The designer found the Books "all kind of blends together": one heading, one colour for every chart, hairline rules, and tables stretched edge to edge. The designer chose headed panels with the numbers first, the Books now and the same boxes on every tab.
- *The Books:* four figures across the top (cash with its change since the start, last week's net in green or red, the year's gate or Road's gate so far, last week's fullest house), two across on a phone. Then titled panels: Money (gate and net by week, the December budget, the weeks table at a readable width with losses in red, the payroll), Crowds (crowd by week and occupancy by town), the championship (the champion's line and the lineage, the rules folded under "How the title changes hands") and Past years once a year has closed.
- *Colour:* money and crowds have their own colours (copper and blue, `--chart-money` and `--chart-crowd`, checked for colour blindness and contrast in both themes); net is green above zero and red below. Occupancy is in the crowd colour, with a wider range between empty and full.
- *The other tabs:* the Feuds are three boxes (the planner, Running feuds, All feuds); the Roster's Talent screen and the week's Year so far get the same box and title face. Book a Feud (D160) will rebuild the Feuds' contents.
- *Browser check 79;* check 43 reads the charts from the panels.

**I192. Salary review, the P2s and the P3 (D160).** The rest of Codex's review of the personal deals, after the P1s (I190).
- *The Office's payroll:* the accepted raises were already in it once the P1 fix rebuilt the Office's view after each renewal (the P1 test asserts it). The receipt now also counts the wrestlers not renewed: paid this week as advertised, then off the payroll. They no longer count among the deals ending within four weeks.
- *The draft's running cost:* under personal deals it is the picks' own opening guarantees (`draftOpeningPay`, the deal each candidate's first week pays, the same whoever else is picked), not the $75 retainer estimate. Week 1's payroll shows the same figure. A legacy draft keeps the retainer estimate.
- *A counter is one tap:* typing in the counter's fields updates the office's read, the problem line and the offer button in place, with no re-render, so the first tap on the offer is no longer lost to the field's blur.
- *The harness's labels:* the opening-cost table names its per-seed bounds as the 10th and 90th percentiles and gives the full spread across seeds beside them.
- *The Underpaid mark (P3)* opens on a tap: a fold with its why (weeks short, whether it is telling on his loyalty, his worth by level) in place of hover text.
- *Tests:* a unit test that each candidate's opening pay is the drafted world's deal for two different rosters; browser check 74 types a counter and sends it with one click, with the cursor still in the field; browser check 80 (the draft's cost in both economies against week 1's payroll; the Underpaid fold on a phone). Check 79's computed-style reads now go through `window`, for lint.

**I193. Calibration round 2, and raises mid-term (D160, D163).**
- *The Money Man* signs an affordable renewal within a 25% raise (`AI_NEAR_RAISE`) instead of countering it: across 40 seeds over five years he now counters about a fifth of renewals, and the share refused or let go falls from about 7% to 2–3%.
- *Road to December* opens with its contracts squared at the sale: everyone materially short is re-signed at his worth, except the renewal star, whose deal is left conspicuously stale (at most two-thirds of his worth, short for the full grace period).
- *The harness* splits below market from sore, counts renewals by owner, and tracks Prestige before and after the first renewal wave, and weak against competent owners. That split showed 11% of wrestler-weeks below market and 17.7% sore, which led to D163.
- *Raises mid-term (D163).* `OwnerDecisions.raises` re-signs a wrestler at his worth now, for a new year, and clears his weeks short. The engine turns away:
  - a raise without personal deals;
  - the same wrestler twice;
  - anyone not active on a deal, or leaving;
  - a deal ending within four weeks (`RAISE_CLEAR_WEEKS`), which comes up for renewal instead;
  - an ask not above the current guarantee.

  The booker's memo reads "has a new deal … up from $X. That settles what he's owed."
- *The AI owner's raises* (`raisePolicy`) go to sore wrestlers, sorest first, while projected pay stays inside 60% of recurring revenue.
- *The player's office* proposes no raises: a raise is the player's lever, so a delegated or played run keeps its deals, including Road's week-45 renewal, until the player raises someone.
- *On the page:*
  - a Raise button sits beside each wrestler marked Underpaid whose deal isn't ending soon, so the button reveals no more than the mark does. Its title gives the new terms by level;
  - the raise goes in the Office's draft and in the bar's "Confirm commits" line;
  - the Underpaid fold says to raise him at the Office;
  - the Office's heads-up names the sorest such wrestler;
  - the year review counts raises beside renewals;
  - the Books' "Biggest raise" includes them.
- *What raises did* (40 seeds, five years, economy 1, stock world):
  - sore wrestler-weeks fall from 17.7% to 2.4%;
  - jumps for money fall from 0.11 to 0.02 per 1,000 wrestler-weeks, and not-renewed exits from 0.57 to 0.25;
  - leavers' median tenure rises from 66 to 79 weeks;
  - folds are unchanged.

  Owners close with somewhat less cash: weak stock owners about $150k against $192k, competent stock owners $342k against $397k. Competent sandbox owners close with more.
- *The growth gate now misses* (1.45× against 1.5×) because raises lift the year-1 baseline (median guarantee 86–89 against 69–72); the year-5 guarantees are as high as before. The designer re-based it: the gate now measures the same wrestlers' guarantee in the last year against the first deal each signed in the run (his worth at signing), and the year-one ratio stays in the report for comparison. Re-based, it passes at 1.84× (34 runs where the loop gate grew; 1.73× where it didn't, since Star Power grows too); from the end of year one it reads 1.45×.
- *Tests:*
  - three engine tests: a raise re-signs at worth, the raise rejections, and `raisePolicy`'s picks;
  - the underpay test plays an owner without raises;
  - the settlement test leaves raises out;
  - the Books' renewal count includes raises;
  - browser check 81: Road on deals, raise the stale star from the Roster, and after the week his deal is new, the mark is gone and the memo has come.

**I194. The speaker's promo (D164 step 2).**

- *The rule.* A promo's part of the week's chapter scales with the speaker's Talk (Storytelling): `0.3 × [segment] × framing_mult × speaker_mult`, with `speaker_mult = 1 + 0.5 × (Talk − 50)/100`. That gives 0.75 for the worst talker, 1 at Talk 50 or with no speaker named, and 1.25 for the best (`speakerMult`, `SPEAKER_SLOPE`). The week counts the best speaker's Talk on the pair as the week began. It is still one update per feud per week.
- *The booker.* The better talker by his read takes the microphone, even a face, when the gap is at least `SPEAKER_MARGIN` (10). When they are closer the heel keeps it, and between two of a side the better talker does.
- *The forecast.* `heatForecast` takes the speaker and uses the booker's estimate of his Talk, so the card's heat line promises what the night does. The feud planner's paths book no promos, so they are unchanged.
- *The page.* The loop card names each promo's speaker with his Talk grade by the booker's read: "On the microphone: X (Talk C+) on Y". The page has no promo picker (the booker places the promos), so this line stands in for the plan's "talk read in the picker".
- *Versions.* Engine 0.26.0. Every world's runs change, so the compatible list is empty and every older save rebuilds by replaying its decision log.
- *Measured.*
  - **The promo fixture** (24 seeds): a Talk 95 speaker builds 1.194× the heat a Talk 50 speaker does, against 0.969× before.
  - **Who speaks** (24 stock seeds × 5 years, 15,294 promos): the speaker's true Talk has a median of 47.6 (p10 25.8, p90 56.8), and the mean multiplier is 0.972. Rosters talk a little under 50, so the rule trims the promo's part of a typical chapter by about 3%.
  - **The calibration report** (100 seeds × 30 years) still has 22 measures meeting and the same one miss (year-1 occupancy, 80.3%). The pre-blowoff heat lift is unchanged at +28% quality and +51% draw.
  - **Elite tentpoles:** 5★ at an elite tentpole reads 10.1% (23 of 227), against 19.4% (42 of 217) before, still inside 10–25%. A control run kept the booker's new speaker choice with the slope at 0, which barely touches heat; it read 13.5% (30 of 222). Ordinary tentpoles swung 4.4% → 3.0% → 4.1% across the three runs. Most of the drop is the run-to-run swing of a small count. The measure sits at its floor, so step 3's specialist talkers should be read against it.
  - **The pay harness** (40 seeds × 5 years): every gate passes. Guarantee growth from worth at signing reads 2.03×.
- *Tests:*
  - `speakerMult`'s range and clamp;
  - the multiplier touches only the promo's part of the chapter;
  - a better talker builds more heat in `heatWeek`;
  - two registry boundary cases;
  - the booker gives the promo to a face who talks far better, and to the heel when they're close;
  - the save test expects older saves to rebuild;
  - browser check 82: the loop card names each promo's speaker and Talk grade.

**I195. Specialists (D164 step 3).**

- *The designer chose* (2026-12-04): Road's specialist is a great talker; he is lifted from Road's own roster; the sandbox's specialists are lifted from its pool's candidates.
- *A specialist* (`gen/specialist.ts`, `makeSpecialist`):
  - his dominant skill is set to A− (83) or A (89), with its floor at the grade and its ceiling at least 2 above;
  - his other two skills are held to C+ (58) at most, their own ceilings kept;
  - Face and Heel, his crowd reads, are his own.
- *Why the floor sits at the grade, not a few points under it.* The floor's push is soft: `K_FLOOR` is 0.2 a week per point under it. Much weaker opponents pull a grade down by up to about 0.4 a week on a full week of nights. So the grade settles about 2 points under its floor. With the floor at 80, the first trace dropped an 83 Talk to 78.9 by week 20, and the harness's Talk spells had a median of 2 weeks. With the floor at the grade, an A− specialist settles near 81, inside the A range. The development formula is unchanged.
- *Road to December, opening 2* (`authorRoadSpecialist`, `ROAD_OPENING`):
  - at the takeover, the roster's best talker becomes Talk A−. He is never the champion, and never the biggest draw (the star whose contract is the pay question under personal deals);
  - his Star Power is raised to the roster's second-best, so the star stays the top;
  - he is authored before the deals, so the office prices him as the proven name he is;
  - the scenario records `opening: 2` and his id. A save without an opening is opening 1, and a rebuild passes the save's own opening, so its decisions replay on the roster they were made on.
- *The sandbox, recipe 4* (`DRAFT_POOL_VERSION` 4):
  - recipe 2's pool with 0, 1 or 2 specialists (chances 25%, 50% and 25%), drawn from their own stream (`draft_specialists`), so the seed alone fixes them and every other candidate is recipe 2's;
  - each specialist's skill is Ring, Talk or Look with equal chances. He is one of the six best candidates at that skill, at A− or (30%) A;
  - he is placed before the tiers and the warm-up, so card rank sets his charge and his Star Power;
  - the fingerprint is version 2's with the specialists and their floors. Saved drafts keep their recipe, and a version-1 draft still rebuilds recipe 2's pool. The mixed recipe (3) is unchanged.
- *The stock world is unchanged.* Engine 0.27.0. No started run changes, so 0.26.0's saves load as they are.
- *Measured* (`sim talent`, 24 seeds, 5 years):
  - **Opening rosters:**
    - Road opens with one A-range grade in every run (Talk 83);
    - the sandbox's whole pool has 25 specialists (7 Ring, 10 Talk, 8 Look), and 19 of 24 pools have at least one;
    - the booker's draft takes 24 of them;
    - the stock world still opens with none.
  - **How long they stay elite** (sandbox, booker's draft):
    - Talk spells have a median of 180 weeks, and all 10 last a year or more;
    - Ring spells have a median of 52 weeks, as aging wears the Ring ceiling and the floor that follows it;
    - at the end of year 1, 23 A-range grades remain of the 24 drafted; 14 remain at years 3 and 5, after departures and retirements.
  - **The *Ready when* targets:** most starts open with zero to two A-range grades and some with none, and a specialist stays elite through a meaningful stretch of his prime.
  - **The pay harness** (40 seeds × 5 years, the sandbox on recipe 4): every gate passes. Growth from worth at signing reads 1.89× (34 runs).
  - **Road, played by the office's proposals** (24 seeds): it wins 13 of 24 on either opening, with the same goals met (the blowoff 13, the house 23, the cash 23) and a median best blowoff of 4★. The great talker is in the tentpole's last match in 7 of 24 runs. He gives the player a lever without making the scenario easier for an office that doesn't use him.
- *The booker's bout forecast on Road:* main events ran 0.120★ over their forecast mid, against 0.102★ on opening 1. Main events without the specialist moved to 0.123★, and his own bouts read 0.129★. The rise comes from the new opening playing out differently, not from a miss on the great talker. The test holds main events to 0.15★, and every other group still to 0.12★.
- *Tests:*
  - `makeSpecialist`'s grades;
  - recipe 4's count, grades, floors, print and its sameness to recipe 2 elsewhere;
  - Road's opening 2 against opening 1 on the same seed: one great talker, never the champion or the star, his Star Power under the star's, nobody else changed;
  - an unknown opening is refused;
  - the draft tests pin recipe 2 where they test it;
  - the sandbox registry test rebuilds recipe-2 and version-1 drafts;
  - the title-clipping test moves to seed 3, whose year still has a title change;
  - browser check 83: a new Road run opens with its great talker, and a save from before rebuilds on opening 1, without him.

**I196. Ring style, billing and the wrestler card (D164 step 4, D161 slice 1).**

- *The designer chose* (2026-12-04):
  - every card is built from a hand-written phrase catalog (billing towns, blurb sentences, details), picked by the wrestler's traits, style and alignment, from his own seeded source. Road's roster is generated per seed, so it has no fixed people to write cards for. Road's great talker gets his own hand-written lines, and specialists get lines for their skill;
  - the card comes first and Book a Feud next. This step covers ring style and billing, the profile catalog, pronouns in the profile, and the card in place of the old file wherever a name opens, with View profile beside the feud planner's picks. Book a Feud's roster picker, opponent comparison and first-match handoff are their own step.
- *The profile catalog* (`gen/profile.ts`, `wrestlerProfile`, catalog version 1):
  - **Its source.** It resolves from the world's seed and the character's id, on its own keyed source (`profile`, keyed by `v1/<id>`), never a game stream. Opening a card draws nothing. The same wrestler reads the same across reloads, signing, release and retirement. Nothing is stored, so worlds, saves and fingerprints are unchanged, and an older save gets its cards with no migration. No simulation rule reads it, and the engine stays 0.27.0.
  - **Ring style.** One of five: Technical, Brawler, Power, Aerial or All-rounder. It comes from physical traits (athleticism, constitution, creativity, work ethic) and the billed weight, with seeded noise. Across 24 stock worlds (336 wrestlers): Technical 23%, Brawler 26%, Power 17%, Aerial 10%, All-rounder 24%.
  - **Billing.**
    - Billed height and weight come from constitution and athleticism.
    - The men's size is the period's weight class: Giant (285 lb and up, about 2%), Heavyweight (200 lb and up), Light Heavyweight (about 31%). The women's division gets no weight class, since the period's programs gave none.
    - The billed hometown is a real city, 60% from the territory's region. A masked wrestler is billed from Parts Unknown.
  - **The blurb.** "From the program" is two sentences: his style's line, then a manner line that follows his side. Faces, heels and the unsigned each have their own lines, and a mask has its own. A role's line leads when he has one:
    - Talker, Ring general or Showstopper for a specialist;
    - Talker for Road's great talker, with his own Harbor City lines.
  - **What stays out.** Hidden traits that matter to the office (ego, loyalty, business sense) never reach the program. Grades aren't restated, and nothing in the lines invents a history the record could contradict.
  - **Pronouns** come from the profile (`pronounsOf`). Today it reads the division, as older saves need. The page's prose reads it.
- *On the page:*
  - **The wrestler card** replaces the file wherever a name opens. It shows the portrait, the ring name in the posters' type, style and size with the role's badge, and the billing line. Then comes "From the program", then the office's file as before (side, the booker's read at the reader's level, potential, the feud, recent results).
  - **The Roster and Free agents** gain a Style column, with the size shown only for a giant.
  - **The feud planner.** Each pick shows its style and a View profile link. Closing the card goes back to the link, with both picks kept.
  - **The roles the run opened with** come from the save's scenario (Road's great talker) or from the sandbox pool, regenerated from the run's seed (recipe 4 on). Nothing is added to the save.
- *Deferred to Book a Feud's step:* the booker's read worded by style, and View profile in the draft and the opponent comparison.
- *Tests:*
  - the catalog is the same every time and draws nothing from the world, and another world's wrestler with the same id reads differently;
  - the style and size shares fall in their bands;
  - a mask is billed from Parts Unknown;
  - a turn changes only the manner line;
  - role lines lead;
  - the women's division reads in its own words, with no weight class;
  - browser check 84: the Roster's Style column; the card for Road's great talker (Talker, Harbor City) and for a masked man (Parts Unknown), the same after a reload; the feud planner's style and View profile, and back to the same picks.
- *Also recorded here:*
  - browser checks 52 and 62 follow recipe 4 (fixed before step 3's merge). Check 62 expects the sandbox's new default. In check 52 the pinned wrestler now wins clean in week 2, and the rebuilt plans must match the saved ones, results included;
  - the calibration report's version line reads 0.27.0. Step 3 left the stock world unchanged, so its numbers stand.

**I197. Book a Feud, step 1: the roster, the opponent comparison, the booker's picks and the first match (D160, FEUD-PLAN build-order 1).**

- *The designer chose* (2026-12-04):
  - **Book a Feud replaces "Lay out a feud"** in the Feuds tab's planner panel. Book a feud opens the roster with Pick a wrestler and Ask the booker; a pick opens the opponent comparison, and a pair opens the preview with the handoff. Lay it out myself opens today's week-by-week form with the pair filled in, and "Lay one out week by week" stays beside Book a feud. Running feuds and laid-out plans stay below.
  - **At the Office the first match is held for the Cards.** The button reads "Book at this week's Cards". The pair is held on the page (not saved); when the Office is settled the Cards open with it in the loop's main event, on its winner step, with a note in the bar. A held pair from another week is dropped, and one whose wrestler can't work is named instead. At the Cards the same button books it straight into the loop card's builder (`bookPair`).
- *What it reads* (page only, no engine change; the engine stays 0.27.0):
  - **One forecast context for every row**, said above the table: one match on this week's loop, in a mid-card slot (slot 2 of 6), at the booker's length (`forecastBout`), with the heat after the week (`heatAfter`, a clean finish). It is memoized per week and decision.
  - **The opponent table**: Choose, the opponent (portrait, side, style), First match (stars; not on Hard), Heat after (now → after: numbers on Easy, grades on Normal; on Hard the running feud's grade or "new"), the booker's read, and View profile. Filters: Their feud, New pairs, Available; search by name.
  - **The booker's read** is in words: what makes the pairing (face against heel, how the two styles meet, the feud so far or a new pairing, the bigger name) and what limits it (the same side, a stale or peaking feud, the opponent's other feud, his laid-out script this week, a length problem except on Hard). The table shows its first two points and the first limit; the full read is in the preview. Style shapes the words, never the forecast.
  - **The booker's picks**, for a picked wrestler or across the available roster (Ask the booker): Best match on paper (not on Hard), Most crowd interest (the hottest running feud, else the best opening week, said apart), and Fits the next big show (by the heat going in on the booker's path to it; on Hard by heat, then star power). A pair that qualifies twice shows once with both reasons.
  - **Hard** orders the comparison by what the office can see: the running feud's heat grade, then the name. Its heat column sorts by grade only, so ties never reveal a hidden number.
  - **Blocked pairings** (the same wrestler, or different divisions) can't be chosen and say why; a wrestler out this week is marked, and the preview says to lay it out from a later week.
- *Not yet* (FEUD-PLAN build-order 2): Ask the Booker to Lay It Out, and the full-plan preview. An existing feud's preview shows its weeks and heat, with Book the next match and Plan the payoff (the planner form).
- *Also in this step:* the bar at the Cards names its notice (`#cards-notice`) and shows it while a bout is being built, so the held pair's note is seen.
- *Tests:* browser check 85: from a Road run, Book a feud opens the roster; Ask the booker gives three picks for different reasons; a picked wrestler's comparison has First match, Heat after and the booker's read for every opponent, with his picks first; the preview's forecast and read; Book at this week's Cards holds the pair; settling the Office opens the Cards with it in the loop's main event, on its winner step. On Hard: no First match column and no projected numbers, the list by visible heat then by name, and Lay it out myself opens the planner on the pair. A blocked pairing (different divisions) is covered only where a mixed sandbox roster exists; no browser check reaches it yet.

**I198. Book a Feud, step 2: Ask the booker to lay it out (D160, FEUD-PLAN build-order 2).**

- *The designer chose* (2026-12-04):
  - **The booker's payoff show is the one with the most heat going in**: among the big shows the pair can end at if booked every week from now (`endOptions`), the one where his heat path (`heatPath`, his first-match stars every loop night) puts the most heat going in, before the feud goes stale. Ties go to the sooner show. If it would be stale by every one, he picks the soonest.
  - **Preview, then Accept.** Ask the booker shows his plan in the pairing preview: the payoff show and why, the weeks to it (winner and finish each week, heat, stars), and a show picker that marks his pick and the shows it would be stale by. Nothing is saved until Accept. Accept writes the plan and its End plan (`addScript`, as Lay it out does) for the show chosen, closes Book a Feud and opens the plan in the planner below, on this week, where any week can still be changed.
- *How the booker lays it out:* booked every week from now, the bigger draw goes over dirty to keep it building, and the blowoff is clean, the face winning when there is one. These are the same beats as laying one out by hand (`defaultBeats`).
- *On the page:*
  - The preview's handoff reads: Book the first match (or Book at this week's Cards); Ask the booker to lay it out; Lay it out myself. For a running feud it reads Book the next match; Ask the booker to plan the payoff; Plan it myself.
  - The plan panel has Accept the booker's plan, Change it myself (the week-by-week form, on the show chosen) and Never mind.
  - Moving the payoff says so, with the booker's own show beside it, and warns when the feud would be stale by then.
  - Accepting replaces the pair's earlier plan, and the panel says so first. A wrestler laid out in another plan in those weeks blocks Accept and is named, as in the form.
  - On Hard the panel has no numbers: no heat values and no stars, only grades in the weeks. The booker still picks his show by his own projection, as his proposed cards do on every level.
- *Also in this step:* the planner's week buttons are stacked again. Since the controls pass (D146) the generic button rule had laid their lines out in a row. The booker's read-only weeks share their look.
- *Tests:* browser check 86: from a Road run, the hottest running feud's plan names the booker's show and why, with the weeks to it, and saves nothing. Moving the payoff says so. Accept writes the plan and its End plan for the show chosen and opens it in the planner, focus on this week. Check 85's Hard part: the booker's plan has no numbers.
- *Not yet:* the booker's read worded by style in the card builder, and View profile in the draft (PROFILES-PLAN).

**I199. The Special Attraction (D164 step 5, with D158's Attraction-led philosophy).**

- *The designer chose* (2026-12-04):
  - **The attraction now, the style wording later.** This step builds the Special Attraction. The booker's read worded by ring style waits.
  - **About +10% on the house** where he's advertised and there's room.
  - **A few dates in a window**, not a whole run.
  - **Road's attraction is a touring giant.**
- *The record* (`sim/attraction.ts`, `Attraction`):
  - an optional, authored record on a wrestler: the hook in one line, an optional market of towns, an appearance window (`from`–`to`) and an optional number of dates;
  - it is never inferred from height, nationality or a Look grade.
- *Outside the window, or with his dates spent, he is closed:*
  - he isn't on the booker's roster;
  - a card that names him is refused;
  - he can't come in as a substitute.
- *A week he works spends one date.* When the window ends or his dates are spent, he leaves at the week's end (`leaving: 'tour_ended'`). He takes no ordinary departure draw, though the float is still drawn so the stream doesn't move.
- *The effect is show-level* (`withAttraction`):
  - while he's in the window and the market, his best bout is always among the three advertised, and the show's advertised appeal rises by `ATTRACTION_APPEAL` (0.125);
  - demand goes as appeal^0.8, so that is about +10% on the house;
  - there is one effect per show, so stacking names isn't the answer to every gate;
  - the match itself resolves as always;
  - the booker's draw forecast reads the same lift.
- *Why show-level, not a lift on his match.* A lift on his match's appeal moved the house by only about 2.6%, even at double the appeal. Only part of a show's appeal comes from any one bout, and his bout often wasn't advertised.
- *The booker* (`heldAttractions`):
  - **Hold rule:** on a week without a big show, he holds the attraction unless there are no more weeks left in the window than dates. A held wrestler's pairing from last week doesn't run on.
  - **When he works:**
    - his pairs' value is lifted by the same factor;
    - he goes on the card first, against his best-valued opponent (across the alignments if he can);
    - his bout goes no lower than third from the top.
  - **He never starts a program:** he's in for only a few dates.
  - **His opponent is someone not in a feud,** a stale one included, so a touring date never breaks up a story. Anyone will do only if everyone is feuding. The first build took his best-valued opponent instead, and on territory 24 that split the Classic's headline feud on all three of his dates.
- *Road to December, opening 3* (`authorRoadAttraction`, `ROAD_ATTRACTION`, now `ROAD_OPENING`):
  - **Who he is:** a new man, made on his own keyed stream (`road_attraction`), so every seed has him and nobody else on the roster changes. He's a heel with Look A−, Ring 50 and Talk 30 at most. His Star Power is the roster's fourth best, below the protected three.
  - **His record:** "a touring giant on a limited tour of the territory", weeks 40–49, three dates.
  - **His deal:** under personal deals he has one, priced as the others are.
  - **The save:** the scenario records `opening: 3` and his id. Older saves keep their own opening.
  - **His billing:** the profile catalog bills him by his record, not his body: Giant, 6′10″ to 7′4″, at least 330 lb, the role "Special attraction" and his own program lines. The same draws are made either way.
- *Measured:*
  - **The talent harness's attraction fixture** (12 seeds × 1 year): every week he works is replayed on the same cards and draws without his record. Over his 36 weeks, attendance on his shows with room rose 9.9% where he was advertised (138 of 141 shows), and 9.7% across all of them. The median week was +9.9%.
  - **On the AI:** he works weeks 43 and 47 (the October and November big shows) and week 49 on every seed, then leaves.
  - **Road on the office's proposals** (24 seeds): opening 3 wins 14 of 24, against 13 on opening 2. Goals met: blowoff 14, house 24, cash 23 (opening 2: 13, 23, 23). The median best blowoff is 4★ on both.
- *On the page:*
  - his bout carries a **Special attraction** badge;
  - under the card's crowd forecast, a line puts him on the poster: who he is, about +10% on the house where there's room, and the date this week spends;
  - in his window but not on the card, the line says so, and that the booker saves his dates for big shows;
  - a player can still book him on any week while a date is left;
  - his card shows his hook, his window and his dates left, or that his tour is over;
  - closed, he's unavailable with the reason (in the territory from week 40, all his dates worked, his tour of the territory finished);
  - on Hard the line has no number.
- *Engine 0.28.0.* No stock world carries a record, so the stock run is unchanged.
- *Tests:*
  - `test/attraction.test.ts`: the window and the dates; the market; one lift per show on the poster; the booker's view; a sandbox tour (held, worked, departed, the house lifted); opening 3's new man changes nobody else; he works three dates on the AI; his opponent is never feuding;
  - the profile test bills a giant;
  - the assist and specialist tests pin opening 2;
  - browser check 83 expects opening 3;
  - browser check 87: on week 40 the booker holds him and the card says so; swapped in, his bout carries the badge and the line puts him on the poster; his card bills him as a Giant with his hook and dates; on Hard the line has no number.
- *The browser checks and the new opening.* He changes how every territory's autumn plays out: he adds per-wrestler draws to the week's streams, so feuds and results diverge even on weeks he's held. On territory 24, the Grim Spectre–Zeller feud, already past its run and kept going only by the fill, is now split for a week three weeks before the Classic. Territory 2's blowoff in check 1 rates 3.75★, a quarter short of the goal.
  - **The page's development opening:** `?opening=N` or `payoff-opening = N` starts a new Road run on an earlier opening, as `?pay` and `?mixed` do for their rules. A run keeps its own opening either way.
  - **Pinned to opening 2:** the checks built on territory 24's long feud (7, 17, 23, 31 and 38).
  - **Moved:** check 1 now plays territory 1, which wins its fixed playthrough on opening 3.
  - **Everything else:** every other check plays the current opening, as the engine tests do.
- *Not yet:*
  - the booker's read worded by style;
  - repeat-date novelty, which waits for a world where attractions come back.

**I200. The record book's facts (D162 part 1).**

- *What's kept.* The facts under the Records page are now written at the weekly commit, beside the report and the year's facts, in `packages/web/src/records.ts`. Previewing a card, stepping through a decision or reopening a save adds nothing.
  - **Occurrence keys:** a bout's key is its week, its night and its place on that night's card (`week.day.place`); with the run's ID in front it names the bout across runs. A loop card's match ID repeats night after night; no two keys do. The key reads the same from a full report, an archived one, a packed one and a reloaded save. A cancelled show has no bouts.
  - **IDs in the archive:** an archived week now keeps each bout's wrestler IDs and each night's town ID (it used to drop the IDs). Packed weeks carry them too; a week packed before this version still reads, without them.
  - **Star Power peaks:** one per wrestler per season (the calendar year of the checkpoint). The roster is sampled at the takeover or the end of the draft, then after each committed week. A peak moves only on a higher rounded score, so a tie keeps the earlier week and sampling the same checkpoint twice changes nothing. A wrestler's peak stays after he leaves; a folded promotion adds nothing. The book says the checkpoint it started from (`since`).
  - **The run record:** a versioned record in the save: a random run ID (not drawn from any game stream), scenario, seed, Road's opening or the draft's pool version and fingerprint, difficulty, engine version and pay rules, constants and ruleset with a custom flag, the record rules' version (1), the first and last committed weeks, and its origin. Renaming, moving or exporting a save keeps the ID; a new game on the same seed is a new run.
- *Older saves.* A save from before this version gets a record when it's opened: origin `older_save`, its weeks from its reports, and Star Power sampled from that checkpoint. A save rebuilt by replaying its log keeps its run ID, is marked with the version it came from, and takes its weeks and Star Power from the replay. A damaged record or book is dropped on load, not trusted.
- *No simulation change.* Page and save work only; the engine, the constants and every simulated result are unchanged.
- *Tests:*
  - `test/records.test.ts`: keys unique across repeat loop bouts and stable through archive, pack, compaction and save text; IDs and towns kept, old packed weeks still read; a cancelled show; Star Power sampling, ties, a leaver, a new season, a folded promotion, validation; the run record's fields, a new ID per new game, the save round trip;
  - `test/art.test.ts`: an archived week keeps the bout IDs and drops only the card's own fields;
  - browser check 88: a run keeps its record, weeks, Star Power and each bout's IDs and night's town through a reload; an older save starts its record where it's opened; a new game on the same territory is a new run.
- *Next:* part 2, the Records section in the Books, after Book a Feud and the cards (D161).

**I201. The talent file (D161's wrestler card, redesigned).**

- *What the designer asked* (2026-12-04): make the wrestler card a promotion talent file, an office folder with a printed wrestler card clipped inside. Keep the dark roster visible behind it, but give the open file its own paper, type and layout; the dossier before the other cards.
- *The file:*
  - **The folder:** a navy folder (#243248) with an oxblood tab (#742F35) reading the promotion's short name and "Talent File", and a visible Close. The sheet is warm paper (#E8DEC9) in near-black ink (#242323) in either theme, so it reads as a physical file over the desk.
  - **The billing first:** the portrait in a square photo mount with a paper clip, the ring name large in the display face, style and role, then Billed from, Height and Weight as labelled fields. The ring name is the poster's; the legal name belongs to the office.
  - **Office record:** legal name, age, alignment and record (and status when he's not active) in a compact ruled section.
  - **Scouting estimates:** a strip of Ring, Talk, Look, Star Power and Potential, each label over a large value. The best of ring, talk and look is marked "his best" when one stands alone. The difficulty's potential line (range on Standard, exact progress on Easy, words on Hard) sits under it with where the numbers come from.
  - **Current program:** his feud partner and completed weeks, with View feud, which opens the Feuds view on that feud.
  - **From the program:** the profile passage in the serif.
  - **Recent results:** a ledger, newest first. A week's loop nights against one opponent are one row (record, finishes, the critic's range in quarter stars) that opens to each night; a big night's bout keeps its own row, with Blowoff and Title marks. Each night's show type comes from that night, so a loop bout never reads as the week's big show. Four rows show; All results opens the rest.
  - **Pin a plan** is a plain button at the foot of the sheet, not the first thing outlined.
- *Leaving it:* the file opens with focus on its heading. Escape or Close goes back to the name that opened it, with the Roster's search and the page underneath as they were; from the feud planner or Book a Feud it goes back to View profile as before.
- *Phones:* the folder fills the screen; the portrait and billing stay side by side, the scouting strip wraps to rows of three.
- *Page only:* no engine, save or simulated result changes.
- *Tests:* browser check 89 (opens on its heading; billing, office record and scouting strip; loop nights folded into one row; Escape back to the same name with the search kept; View feud; the phone sheet); checks 84, 87 and the Roster file check read the new fields.
- *Next:* the same stationery for the promotion, circuit and venue cards (backlog 43).

**I202. The Show File and the civil calendar.**

- *What the designer asked* (2026-12-04): give every monthly Saturday a full-card bill, a wall poster and a handbill fed by the same booking, printed in navy on warm paper with red for the headlines; save what was advertised; give each night a real date; and keep the bill, the house and the paper's clipping in one Show File reachable from the card builder, the calendar and the Books. Answers: the bill first, the other paper after; advertised at the weekly commit; a civil calendar now, from 1952, everywhere; the halls authored as page data.
- *The civil calendar:* year 1 is 1952 in both scenarios. Each simulation year opens on the Monday on or before January 1, so every night keeps its weekday and every big Saturday (the fourth week of its month) falls in the month the game names; the 52 weeks end a few days short of the year and the next year starts on its own Monday. The masthead reads "Nov. 17–22, 1952", the week labels "Week 47 · Nov. 17–22, 1952 · big show", the reports' nights "Sat. Nov. 22", the Courier "Sunday, November 23, 1952", and the year names "1952 in review", "Continue to 1953". Display only (`civil.ts`): nothing simulated reads it.
- *The halls:* each of the five towns has one building with a street and a door and bell time (Harbor City Memorial Hall, Water Street at Pier Road, doors 7:30, first bout 8:30 P.M.; Millbrook Armory; Fairview Sports Arena; Cedar Falls Legion Hall; Lone Pine Grange Hall). Any other town gets a municipal auditorium on Main Street. Page data, not simulation.
- *The bill:* the public card only. The main event first, then the semi-main and the preliminaries down to the opener; each bout's title billing ("For the Harbor City Heavyweight Championship"), its stipulation ("STEEL CAGE") and a special attraction's mark; admission from the week's ticket price, doors and the bell, and CARD SUBJECT TO CHANGE. No winners, finishes, lengths, blowoffs or forecasts. With only the main event set it prints "Supporting bouts to be announced".
- *What was advertised:* before the week runs, the Show File shows a proof of the card as it stands, the builder's booked slots included, so a late change of headliner is on it at once. When the week commits, the approved Saturday card becomes the bill, kept with the save (`bills`) with the names as billed that week and the hall's details as they were. A substitute on the night leaves the bill as it was and shows beside it as a change of bill, compared by match and wrestler, never by name alone. A week played before bills were kept is set from its night's card, said as such, and bills names only.
- *The Show File:* the promotion's folder with a "Show File" tab. A Wall poster tab (two inks, the main event's faces beside the names) and a Handbill tab (one ink, the card in order); after the night, the change of bill if any, the box office (paid attendance against the seats, admission, gate, the last show in the same hall and the house's best before tonight, or a new house record) and the Courier's clipping (masthead and date, headline, photograph, lead). It opens on its heading; Escape or Close goes back to what opened it. Reached from View Show Bill under the desk's bill and the builder's, Show bill beside the masthead's next show on a big week, the paper's Show File link, and Show File beside each big week in the Books. On a phone it fills the screen.
- *Save:* `bills` is optional; an older save loads without it and gets bills from its weeks' nights. Engine untouched.
- *Tests:* `test/civil.test.ts` (1952 from Monday Dec. 31, 1951; weekdays for 30 years; every big Saturday in its month for 40 years; the year gap; printed dates); `test/bill.test.ts` (the card by size with its billing and no results; billed names and halls; admission; changes of bill by match and wrestler; an older week set from its night; validation); browser check 90 (the proof from the desk, poster and handbill, Escape back; a headliner changed late, with "Supporting bouts to be announced" while only the main event is set; the advertised bill kept at the commit; the paper's Show File with the box office and clipping; a substitute as a change of bill from the Books; the phone sheet); the checks that read week labels and dates read the civil ones.
- *Next:* backlog 44: the ticket, the folded program and a Change of Bill slip; the Classic's deluxe bill on the same data; a newspaper ad.

**I203. Book a Feud opens on every pairing.**

- *What the designer asked* (2026-12-04): Book a Feud should open on a table of complete pairings, like Matchups, with Pick wrestlers as the second tab; the booker's recommendations become shortcuts into the same table; one stated slot for every forecast, recalculated for the real slot when the match is booked. Answer: the slot is the loop's main event. Acceptance: a new sandbox with no feuds opens Book a Feud on a searchable list of new pairings, sortable by opening stars or heat, any pair openable without picking a wrestler or asking the booker.
- *The table:* one row per pairing the roster can legally make (same division, both on the roster). Columns:
  - **Pairing:** both portraits, the names, sides and styles, the booker's tags as badges ("Best match on paper", "Most crowd interest", "Fits the week 8 big show"), and a warning line when either is out this week, in another feud or laid out against someone else.
  - **Opening match:** the booker's star range for one match at his length, with the minutes. Hidden on Hard, which keeps its words.
  - **Opening heat:** the feud's heat now ("new" for a new pair) and after one week of that match on the loop, with a ▲ when the week builds heat (folds in the old "heat change on Normal" fix). On Hard, the grade a running feud has, and nothing projected.
  - **Payoff:** the soonest big show it could be blown off at if it is booked every week from this one, and that Saturday's date.
  - **Booker's read:** one reason, the strongest that applies: a running feud's state, one of the strongest openings or more heat upside than most, a chance to make one of them, a style meeting, or face against heel.
- *Using it:* Preview feud sits where Matchups has Book. Search finds either name across the whole list; New pairs is on by default and Running feuds is one click; Both available and Ready for the soonest show filter it. Every sortable column sorts; the default is opening stars (heat on Hard). 25 rows show, then Show 25 more. The three shortcuts sort or filter the same table and move focus to its count.
- *One stated slot:* every forecast in the table and the preview is for one match as the main event of this week's loop, and the page says so above the table. Book at this week's Cards puts the pair in the slot and the Cards recalculate for it.
- *The preview:* unchanged ways on (Book at this week's Cards, Ask the booker to lay it out, Lay it out myself); its back link reads "Back to the pairings" and returns focus to the row that opened it. Pick wrestlers keeps the roster, the opponents by forecast and "Choose another opponent".
- *Phones:* each pairing is one block: the pair and its button, then stars, heat and payoff, then the read. Nothing runs off the side at 390 px.
- *Page only:* no engine, save or simulated result changes; the list's sort, filters and search are kept per browser like Matchups.
- *Tests:* browser check 91 (the acceptance test: a new sandbox on Easy opens on the pairings tab with New pairs on, 25 rows, Show more, the five columns; sorted by heat and by stars; search by a name; any row opens its preview with the three ways on; Back returns to that row; Pick wrestlers is the second tab); checks 85 and 86 now read the booker's picks from the table's badges and use the crowd shortcut.

**I204. The booker's judgment and the length range, on by default (D165, engine 0.29.0).**
- *The judgment.* `ai/judgment.ts` gives each bout a job (settle, build, over) from the pair's last three meetings (`Relationship.meetings`, `BookerPair.recent`), the feud's stage and the show. It returns two ideas that differ in winner or kind of finish, each with a reason.
  - The greedy booker, the assistant's details and the page's two ideas call it.
  - A feud's turn is clean below the main event, dirty in the loop's main event (the designer's choice over a clean or a DQ turn there), and by DQ when the feud is held for the Classic.
- *The length range.* `LENGTH_RULE` 1 is the default; the ladder stays as 0.
  - `lengthRange` reads the pair's Story, Persona and weaker Physicality.
  - `fTime` doesn't penalise a bout within its range.
  - The booker books the range's ideal and lets the job pull it.
- *The page.*
  - The winner-and-finish step shows the two ideas with their jobs and reasons, and choosing one fills the bout.
  - The Office's card says each bout's job.
  - Browser check 92 covers both.
- *Measured.* `docs/BOOKER-REPORT.md`.
  - Every acceptance target on the plan's eight seeds is met.
  - In the calibration, double-crosses are 0.203 a year against a 0.20 ceiling, a marginal miss on the record. The launch occupancy miss is carried from 0.28.0.
  - The tired escape wasn't needed (a program's DQ after a DQ fell from 67% to 14%) and wasn't built.
- *Fixed on the way.*
  - The tick looks up a promo's speaker in the frozen roster when he left that week (a crash the range's harness found).
  - The forecast's overlong-coverage test allows 0.96 below 50 samples.
  - The mixed pool's fingerprint fixture moved (its warm-up's bouts are judged on the range).
  - The save tests compare the 0.17.1 fixture against the rules it was made under. The constants changed for the first time since that fixture, so such a save rebuilds by replaying its log even from a compatible engine.
- *Saves.* `COMPATIBLE_ENGINES` is empty: every older save rebuilds.

**I205. The matchup table at desktop widths, the range's short-main warning, and the browser checks after the booker (D166 polish 1, D165).**
- *The matchup table.*
  - The stars cell shows the range only. On Easy, the centre moves to the cell's tooltip ("Centre 2.38★"), so no cell clips at 1280 px.
  - The Feud and Fresh columns, and the Feuds, New and End filters, appear only when some pairing has a running feud. Without one, the table opens sorted by pairing.
  - On a short desktop window (760 px tall or less), the bar is slimmer. A chosen option comes into view above the bar only when it fits in 60% of the window; otherwise focus moves without a jump.
- *The short-main warning.* Under `LENGTH_RULE` 1, the main event is called short only below the pair's own range, and the warning names that range ("their work suits 14–22 minutes"). The ladder's wording is kept for `LENGTH_RULE` 0.
- *The browser checks after the booker.*
  - The booker's judgment no longer books Road's week 43 with Calder losing the loop main event, and nobody refuses that week. The checks of his refusal now book that main event by hand (The Weasel over Calder by DQ, `bookLoopMain`), and the refusal comes on the same draw as before.
  - Checks that protected Calder in week 40 now protect Otto Rourke, who loses that week's loop main event.
  - Check 93 covers the table at 1280 × 720.

**I206. The booker's hand-off as the routine week's default, and booked kept apart from approved (D166 polish 2).**
- *The week's two ways.* An ordinary week's desk says them in a line above the card: "Run the booker's card as he booked it, or Book the main event yourself and he fills the other five." Run the booker's card stays the bar's primary; Book the main event sits beside it.
- *After a lock.* The builder's next step and the bar say what stays the owner's and what the booker fills: "Your main event is locked. The booker fills five bouts." Booker finishes card hands it over; the next slot can still be booked by hand.
- *Whose a bout is.*
  - A bout the owner locked in a build is his, even when it matches the booker's proposal (he took the booker's suggestion and locked it).
  - A bout he chose himself and left unlocked is his pairing, with the booker's details where he left them open.
  - The booker's suggestion left unlocked, and every bout the booker filled, stay the booker's though they differ from his proposal. The page keeps their bookings (`Save.filled`) and the owner's locked ones (`filled.owned`) for the week, and an edit afterwards makes a bout the owner's.
  - The hand-off preview uses the same rule.
- *The review and the paper.* The Ready screen says of each main event "you booked it" or "the booker's, approved". The Courier's Your calls says "Your loop main event: …" for a main event the owner booked, and "You approved the booker's loop main event: …" when he approved the cards himself (Run the booker's card, Run now, Review before running). A delegated or played-ahead week has no approval line.
- *Saves.* `mine.approved` and `filled` are optional; older saves load without them.
- *Tests:* browser check 94 (the week's two ways; the locked main event's line in the builder and the bar; the review and the paper for a locked main event, an unlocked suggestion, and the booker's card as it stands).

**I207. Results that teach: each rating named, one basis for the comparison, and an explanation that leads to a choice (D166 polish 3).**
- *The critic's stars against the booker's forecast.* A main event's line on the paper used to read "Critic average 2.25★ · Booker expected about 2.75★", which a new player could take for a straight forecast miss. It now names each rating and sets them on one basis: "The critic gave it 2.25★, the average of four nights. The booker's pre-show range, allowing for how a critic's stars vary, was 2–3.5★ (his best guess 2.75★): within it."
  - The range is the one the week's review already used (`criticRange`): the booker's 80% range widened by the critic's error, averaged over the nights the bout ran.
  - The verdict is "within it", "under it" or "over it". Only Easy shows his best guess.
  - Hard still shows the critic's stars alone.
- *The review's bouts.* A key under "Bouts against the booker's forecast" says what each figure is. Each row reads "booker's range 2–3★: within" (or under, or over).
- *A weak crowd.* The takeaway for towns under a third full now says what the office's forecast lets the game stand behind:
  - If the office saw that crowd coming, "it isn't bad luck: at this price and with this card, that's what the town draws. The price is the lever, or a stronger card there."
  - If the crowd came in under the forecast, "a worse night than the price and the card called for. One visit isn't a trend". If the town also came in under the forecast on its last visit, the line says instead that the office may be reading the town high at this price.
  - If the towns were mixed, or on Hard, it says to compare the visits before moving the price.
  - If the price has changed since the town's last visit, the line gives that visit's price and how full it was.
  - The takeaway offers Ticket price (when the Office is next, as before) and Compare their visits.
  - A sold-out town keeps its own takeaway.
- *The Books open on those towns.*
  - These links open the Books with a Recent visits panel for the weak towns: Compare their visits, the Office priority for a thin week (relabelled Compare X's visits), the paper's Open the Books, and the results screen's Open the Books.
  - For each town, the panel shows a line comparing its last visit with the one before (and the fullest of the rest). Below it, a table of up to six visits, newest first, gives the night (which opens it), crowd, how full, the ticket price (gate over crowd), the office's forecast with its verdict, and the main event with its stars.
  - The panel's heading takes focus. Show every town dismisses it, and opening any file clears it.
- *Tests:* browser check 95 (at the top price: the takeaway's explanation and links; the stars key and a row's range and verdict; Compare their visits lands focused on the towns; a second week's line compares with the visit before; Show every town). Check 76 reads the new wording on the paper.


**I208. The Books as one open ledger: cash on hand first, the circuit's returns in one table, rules instead of boxes (I207 follow-up).**
- *Why:* the Books had become a stack of boxed panels (four figure tiles, Money, Crowds, the title, and I207's visits panel) that read as separate cards rather than one account. The paper they imitate is a single ledger sheet.
- *The sheet:* one cream sheet (#ede3cf) in the promotion's navy frame, the same paper in either theme, dark ink, red kept for a loss or a missed forecast. The promotion and "The Books" head it with the week, over a double rule. Sections are separated by a strong rule and a small heading, not by boxes.
- *Totals:* cash on hand first and largest, with how far ahead of or behind the takeover it stands and what the end needs; then the week's net (gate and paid under it) and the gate so far. On a phone the cash spans the sheet and the other two sit side by side under it. The fullest house moved out of the totals into Crowds, as its first line.
- *Circuit returns:* one table, a row a town at its last visit: night (opens it), paid / capacity, how full, the ticket, and the office's forecast with its verdict (none on Hard). A town with earlier visits opens them under its row (up to six, newest first). A line above says what the figures say together without claiming a cause ("Fairview drew below forecast; Cedar Falls and Lone Pine both drew as forecast at $3.25. Against the visit before: …"). A main event shared by every night shown is said once under the table; otherwise each row names its own with its stars.
  - It shows last week's whole circuit by default. Arriving from a thin-town link narrows it to those towns, with "Show all the circuit" to widen it again; its heading takes focus.
  - On a phone the "N earlier" count is visually hidden (the arrow says it; a screen reader still hears it) so the table fits.
- *Removed:* the intro sentence listing the columns, the figure tiles, and the boxed Money/Crowds panels (Feuds keeps its panels).
- *Tests:* browser check 79 reads the ledger (three totals in order, the sections, the fullest house under Crowds, the cream sheet, phone layout). Check 95 reads the observation line, opens a town's history, and checks that Show all the circuit widens the table to every loop town.


**I209. The house you drew: the Harbor City arena from inside on the night, a reveal recorded in the save, and one Motion setting (D167 slice 1).**
- *What:* the results screen of a big night at the home arena (Saturdays and the Classic) now shows the arena from inside instead of the street. One fixed shot from the back corner: the ring lit in the middle under a truss, ringside rows in front of it and beside it, a raked side stand on the left, and the far stand across the back under the rail. The exterior stays the pre-show picture (the booking screen's bill, the Show File).
- *The house:* attendance over the hall's capacity decides how many of the ~500 drawn seats fill, in a stable order: ringside, the side stand front to back, then the far stand from the floor up, its top rows last. Each seat's place in that order is jittered by the night's seed, and about one seat in sixteen is a late no-show, so a good house still shows gaps and the same night always draws the same picture. An empty seat is a red block that reads as empty at a glance. A light house leaves the far stand red; a sellout fills every seat, stands a row along the back rail, raises some arms and pops a few flashbulbs. Illustrative: nothing claims who sat where.
- *The reveal (about 1.5 s):* the house lights are down, the ring lights come up, the sections fill (ringside, side stand, the far stand's front rows, its back rows, the standing row), a few cheer, and it settles. A click on the scene, or Escape, skips to the still. Nothing waits on it, and the attendance, the gate and the verdict sit beside it from the start.
- *Plays once:* the reveal is recorded in the save by its night (`revealed: ["inside:47", …]`, the latest 24), and the save is written as it plays, so a reload or a reopened report shows the still. A rebuilt save keeps the list.
- *Motion:* one setting, on the title screen ("Motion: on / off"), kept in this browser and defaulting to the system's reduced-motion preference (and following it when it changes, until the player chooses). With it off every scene, the New Game snow, the marquee bulbs, the bill's stamp and the photo's settle included, is drawn as its still.
- *Sizes:* the tall night (the Classic, a title change, a record house) draws it at 2× (3× from a 600-wide frame); the short strip of an ordinary big week keeps 2× and shows the top two thirds (the back rail, the stands and the ring). On a phone the strip stacks the numbers under the picture.
- *Preview:* `?arena` opens a page with the same shot at three houses (38%, 78%, sold out), the numbers hidden, with Play again and the Motion setting: the plan's test that the difference is obvious at once.
- *Tests:* browser check 72 now reads the sold-out interior (every seat filled, the standing row, the ring lights' reveal, a still under reduced motion and after a reload). New check 96: the preview's three houses (no numbers, the light house's back rows empty, the sellout's standing row, the same picture twice, whole pixels), Escape skipping, and Motion off holding every scene still through a reload.


**I210. The week turn: the road to the week's first stop, or a page from the program (D167 slice 2).**
- *What:* Continue on a week's results opens the Office as before, with a short scene at its top that stays until the office's decisions are confirmed. It never blocks: the Office's controls are live from the start, and a click on the scene or Escape skips to its still. Play ahead shows the road too, for the week it stopped at.
- *The road:* a night highway in pixels (viewBox 200×48, drawn at 2×): hills, a far town lit on the horizon, the promotion's car driving in from the left with its lights on (under a second), and a green route sign with the day and town of the week's first stop. Snow in December. Beside it, in text: the week and its dates, the first night and its hall ("Tues. Oct. 21: Millbrook Armory"), then the rest of the circuit and Saturday's town in a big-show week.
- *From the program:* a cream page with the wrestler's portrait, name, one line of fact and their record on this run's cards, with Open the file. The subject comes from the save only, in this order: a new champion; the winner of a blowoff ("Won the blowoff against Lefty Logan in Harbor City, Sat. Oct. 25, ending their feud."); a first appearance on the cards (a first home-arena appearance says so); the week's best match at 3½★ or better from the critic. Only active wrestlers, and nobody the program covered in the last six weeks. No bout is promised: the line never says who they meet next.
- *Rotation:* a page when there's a subject and no page in the two weeks before; otherwise the road. What was shown is logged in the save (`turns`, the latest twelve, kept through a rebuild), so the rotation survives a reload. The turn itself is shown only after Continue in the session, not again on a reload.
- *Motion:* the drive-in and the page's slide obey the Motion setting (I209).
- *Not in this slice:* the office, paper and Saturday-night scenes, and the program's "this Saturday" line for a confirmed bout. Still to come in D167's order: the marquee substitution and the title-change photo.
- *Tests:* browser check 97 plays four weeks: each turn is the road or a program page, pages are spaced, every road caption names a day and a hall, every page a fact and a record, the file opens from a page, Escape skips the drive-in, the turn goes once the office is confirmed, and the save's log matches what was shown.


**I211. The marquee substitution and the Show File's Change of Bill slip (D167 slice 3, backlog 44).**
- *What:* when a home Saturday's main event had a substitute, its results open with the Harbor City marquee in close-up (viewBox 150×60, drawn at 3×). The billed name comes down, an arm with a blank letter moves along the panel as the new name goes up letter by letter, then drops away; the billed letters end up in a crate at the foot of a ladder. About a second and a half, once. The still has the new name up and the old letters in the crate. Beside it: "Change of bill · Saturday in Harbor City", the change in a line ("The Weasel replaced Billed Man in the main event, against "Steady" Sam Calder.") and Show File: the change of bill.
- *What counts:* only the main event is on the marquee, so only a substitute there is drawn on it, and only at the home arena. Each side of VS is set from the middle outward, so a change on one side never moves the other. The change is the Show File's own (I202), by match and wrestler ID against the bill as advertised. A bout that didn't run, a change lower on the card or one in another town is on the slip alone. Nothing is said about why: the report doesn't keep it.
- *The Show File:* the change of bill is now a printed slip, red-ruled, "The management announces these changes to the card as advertised.", each change in a line, with the marquee's still when the main event changed. The wall poster and the handbill carry a red CHANGE OF BILL snipe across a corner; the poster still bills who was advertised. The status line says "As advertised, with a change of bill on the night." The paper's link reads "Show File: the change of bill, the house and the clipping".
- *Played once:* recorded in the save with the arena's interior (`revealed`, `marquee:<week>`), so a reload, a reopened report or the Show File shows the still. A click on it or Escape skips to the still, and the Motion setting (I209) holds it still from the start.
- *Not in this slice:* the ticket and the folded program (backlog 44), and the title-change photo, which is next.
- *Tests:* browser check 98 plays to week 47, gives the advertised bill a different first corner in its main event, and reopens the results: the marquee plays once beside the change and above the house, Escape skips it, the Show File's slip has the line and the still, the snipe is on the poster that still bills the advertised name, Escape returns to the link, and after a reload the marquee is a still and the save records it. A week without a change has no marquee. Check 90 reads the slip's heading and line as before.

**I212. The title-change photo on the office wall (D167 slice 3).**
- *What it shows:* when the championship changes hands, the week's results show the office wall after the house and before the paper. The new champion's photograph goes up beside the last three champions' photographs. It is a sepia studio portrait with the belt over the shoulder, matted in a walnut frame with a brass plate, hung on a wire from a nail. The frame swings on its nail and settles in under a second, and the photographer's flash goes off once. Beside it: "On the office wall · Heavyweight Championship", "The Phantom Terror, champion", and how the title was won ("Won it Sat. Jan. 26 in Harbor City, when it was vacant, clean, 3.25★ official."). The caption names the champions alongside or says "The first photograph on the wall.". A link, "The lineage in the Books", lands on the lineage.
- *One picture per reign:* the photograph is drawn from the champion's ID with a fixed pose; only a mask changes it. A turn or a later week doesn't retake it. The same photograph hangs beside each reign in the Books' lineage and on that night's Show File, captioned "On the office wall", with the same line.
- *Played once:* recorded in the save with the other reveals (`revealed`, `champ:<week>`). A reload, a reopened report or the Show File shows the still. A click or Escape skips to the still, and the Motion setting (I209) holds it still from the start.
- *Not in this slice:* the belt in the Courier's photograph instead of the wall, and the First Champion's own night (D168), which is next.
- *Tests:* browser check 99 starts the sandbox year and has the first title main event won clean. The photograph goes up once with the right name, line and label. Escape skips it, and after a reload it is a still that the save records. The Show File carries the same photograph without the motion, and the link lands on the lineage, where that reign has the same photograph. The wall with earlier champions isn't covered yet, since it needs a second title change.

**I213. The First Champion, built (D168, D169; engine 0.30.0).**
- *The engine:* a Championship may carry `crowning`, the big show its first champion is crowned at; it can't be put on the line before then (`titleOpen`, `titleProblems` with the week), and the booker crowns it there. The owner's decisions take `commission` (a name of 1–48 characters and a later big show), checked by `commissionProblems`, made once and announced as `title_commissioned` (public). `FIRST_CHAMPION` starts in Road to December's territory, played by the AI to week 13 with no belt; under personal deals no contract ends inside the run (`squareDeals`). `judgeFirstChampion` judges three goals: crowned, the first defense at 3★ (D169), and more cash than at the takeover. The AI never commissions, and no belt made before 0.30.0 has a crowning night, so every existing run is byte-for-byte the same: the 100-seed calibration is unchanged apart from its timings, and 0.29.0 saves load (`COMPATIBLE_ENGINES`).
- *The page:* New Game offers The First Champion (weeks 14–25). The Office's "The championship" section names the belt (three names) and its crowning night (the big shows to week 25, which warns there'd be no defense after it). The office proposes it at the April Saturday, so Delegate and Play ahead announce it too, and Play ahead stops for the announcement and for crowning night. In the Feuds tab, December's headliner gives way to the championship: before the announcement, a bare place on the office wall; then the belt hanging from the nail by its strap, and complete pairings to crown its first champion ("Best match on paper", "Hottest rivalry", "Biggest draw", with the booker's stars as a big show's main event, the heat and what each sets up), each with Book this pairing into Saturday's main event on crowning night; once it's held, the champion's challengers for the first defense. A crowning that ends in a DQ, a draw or a no contest leaves it vacant, and the panel says it can still be won at the next big show. The Office's priority line follows the three Saturdays, and the masthead counts down to the next one. The intro and goals name the three Saturdays. The finale shows the first champion's photograph from the wall, the crowning's and the defense's houses, the cash and the three goals, then the last week night by night.
- *The art and paper:* the wall's bare place and the hanging belt (`wallPlaceSvg`, the photograph's size); the belt on a draped table at ringside in the arena interior on crowning night; the bill prints "Heavyweight Championship: First Champion to Be Crowned" over the main event; the lineage's dates open that night's Show File.
- *The harness:* `pnpm sim champion --seeds 1-100` (D169).
- *Not in this build:* the qualifiers route, and Found a Championship in the sandbox (CHAMPION-PLAN step 5).
- *Tests:* engine tests for the start, the squared deals, the commission's checks, a belt off the cards before its crowning, and a full play judged. Browser check 100 starts the scenario, finds the bare wall and the unticked form, plays ahead to the April Saturday's stop and announces the proposed belt, finds the hanging belt and the candidates, plays ahead to crowning night's stop, books a pairing into the main event with a clean finish (the finished card bills it "For the vacant Heavyweight Championship"), sees the champion go up on the wall, the belt at ringside, the bill's crowning line and the lineage's link, then delegates the last week and reads the finale.

**I214. The Classic's deluxe bill (Show File slice 3, backlog 44, D167 build 7).**
- *What:* the Classic's Show File opens on a Deluxe bill tab in place of the wall poster. It's the same bill (the card as advertised at the commit, or the week's proof before it) set in the Classic's livery (D151): cream type and aged gold on oxblood newsprint with a halftone, the promotion on a gold band, the town, then the event's name in two lines (the first word in gold), the civil date and the hall with its street, the main event with its billing and "— vs —", the semi-main, the rest of the card under "Also on the card", admission, doors and bell at the foot, over Harbor City's skyline and harbour (`classicSkylineSvg`). No faces: the Classic's paper is set in type. The Handbill tab is unchanged, and a change of bill puts its snipe across the deluxe bill as across the poster. On a phone it reflows like the poster.
- *The same bill everywhere:* the desk's wide Classic poster and the finale's tall one now print the bill's civil date and hall ("Saturday, December 20 · Harbor City Memorial Hall") instead of the month and week number. Their names and the result are as before.
- *Tests:* browser check 36 opens the Show File from the Classic week's View Show Bill: the Deluxe bill tab, the event in two lines, "Saturday night · December 20", the Memorial Hall, the main event, admission, the skyline, the oxblood paper and no faces; the Handbill beside it; Escape closes it; and the desk's poster prints the civil date and hall.
- *Next in backlog 44:* the ticket and the folded program; then a newspaper ad.

**I215. The ticket and the folded program (Show File slice 2, D170, backlog 44).**
- *What:* the Show File's printed pieces are now Wall poster (Deluxe bill for the Classic), Handbill, Ticket and Program.
- *The ticket:* general admission at the bill's price, with the promotion, the night (or the Classic's name), the date and bell, the hall and "Good this date only", and a stub with the promotion's initials, the number, the date and the price. Before the night it's unsold and its stub reads "No. ______"; after it, it's torn at the perforation on a ragged edge, the stub coming away, and numbered with the paid house. A line under it says what the number is ("The last ticket sold that night was No. 4,000: 4,000 paid of 4,000 seats."). A ticket carries no change-of-bill snipe; the other pieces do.
- *The program:* a cover; a spread with "Tonight's card" in running order (First bout, Second bout and so on, then Semi-main event, then the main event "See opposite"), each bout with its billing and each man's tale of the tape from his profile; the main event's page with both ink portraits, Billed from, Height, Weight and Style, and each man's record on the promotion's cards before the night ("15 wins in 35 bouts on our cards", or "First appearance on our cards"); the back with the champion's photograph from the office wall as the program went to press (the reign won before the night's week and not ended before it) and "Champion since" its night, the next big show's day, date and town within the run, and "thanks its patrons". On a phone the spread stacks, the main event's corners stack, and the main event's line says "See below".
- *The Classic:* the ticket and a 25¢ souvenir program in its livery, the skyline at the cover's foot.
- *Also:* the handbill now sits on the folder without the poster's wider sheet behind it.
- *Tests:* browser check 90 reads the proof's ticket (unsold, unnumbered, general admission, the civil date) and program (its cover and 10¢, the bouts from the first to the main event, a tale of the tape for each man, both corners with their fields, faces and records, the next big show and the thanks), then after the night the torn ticket numbered with the box office's house and the program unchanged. Check 36 reads the Classic's ticket and souvenir program in its livery.
- *Next in backlog 44:* a newspaper ad.

**I216. The Courier ad (D171, backlog 44).**
- *What:* the Show File's fifth tab, Courier ad: the paper's name and "Thursday, November 20, 1952" over a ruled display ad in black ink, one column wide: WRESTLING, "Saturday night · 8:30 P.M.", the date, the hall and its street; the main event with its title or stipulation billing and the names around an italic "vs"; the semi-main; "and four other bouts" (or "Supporting bouts to be announced" while only the main event is set); admission and "Tickets at the box office" with the street; the promotion's name at the foot. Before the week runs it's a proof like the rest of the file.
- *The Classic:* two columns wide: the promotion presents, the event's name reverse-printed on a black band, then the night, the hall and admission on the left and the card on the right, Harbor City's skyline in black halftone at the foot. On a phone the columns stack.
- *No snipe:* the ad ran before the night, so a change of bill doesn't stamp it, as with the ticket.
- *Tests:* browser check 90 reads the Saturday ad (the Thursday's date, WRESTLING, the night, the hall, the main event, the semi-main, the other bouts counted, admission and the box office, no snipe); check 36 reads the Classic's (two columns, the band, the skyline, "Thursday, December 18, 1952").
- *Backlog 44:* the printed pieces are done. Later: the office paperwork around a show (the booking wire, the deal memo, the itinerary and the scrapbook).

**I217. Channel 6 in the engine, and its harness (D166 steps 1–2, docs/TV-PLAN.md).**
- *The deal:* a world may carry `tv` (absent in every world before it, so every existing run is unchanged; engine 0.31.0, and 0.30.0 saves load as they are). It holds the station (its name, call letters and reach by town), the dates (offer, first broadcast, halfway review, the pilot's last week, the renewal's last), the money per broadcast week (the office's production, the station's smaller pilot fee and its larger fee once renewed, as the designer chose), the status (pilot, renewed, passed), every episode and review, and local recognition by wrestler and town. The rules are reusable; the dates belong to the scenario.
- *The broadcast:* each broadcast week features one bout and one interview from the loop card, taped at its first night (Harbor City on Monday; the Tuesday stop in a big-show week), chosen by the owner through an optional hook or, when he leaves it, by the booker (the semi-main, and the best talker in the hottest pairing on the card). A pick that isn't on the loop card is refused. Nothing is paid, worn or booked twice.
- *Recognition:* after each broadcast week everyone's recognition fades 5%, then the episode's faces gain a share of what's left to 1 where the signal reaches: a featured bout by its stars (the winner more, the loser less), an interview by the talk (Talk with some charisma). It never touches Star Power. A match draws more in a town that knows its wrestlers (×(1 + 0.2 × their recognition there)).
- *The free show against the paid one:* for two weeks after an episode, the pairing's paid dates in covered towns draw less if it ended clean on the air (−50% of that match's appeal at full reach, the week after), less if dirty (−25%), and more after a DQ, a draw or a no contest (+12%); an interview sells the speaker's next paid matches (up to +10%). Scaled by the town's reach, and by 1 then 0.6 over the two weeks.
- *The station:* its own audience figure per episode (a base, 3 a star, 2 for a decisive result, up to 6 for the interview's talk, up to 5 for familiar faces, less for last week's pairing or speaker again); the gates don't enter it. The halfway letter and the renewal judge the last six episodes of the pilot against a bar of 20.5.
- *The scenario's start:* `startChannelSix` opens a fresh territory at week 1 under economy 1 with the deal on Wrestling on Channel 6's dates: the offer at week 12, the pilot weeks 14–26 with the letter at week 20, renewed to the September big show (week 38). Channel 6 reaches Harbor City fully, Millbrook at 0.55, Fairview at 0.3, and not Cedar Falls or Lone Pine. Production $600 a week, the pilot fee $400, renewed $900.
- *The harness (`pnpm sim tv`, docs/TV-REPORT.md):* 100 seeds under five uses of the slot, paired against no TV on the same seed. No TV: no folds, +$21k over the run. The booker's picks: +$0.8k median, renewed 68%. Building to the paid show (the hot pairing kept off the air): +$2.7k, renewed 65%. The marquee teased on the air (the loop main event ending in a DQ): +$6.7k, renewed 81%. The marquee given away (clean on the air): −$1.9k, renewed every time (the station likes it), and the September show's demand down from 1.43 to 1.25 times the building. Harbor City sells out on nine nights in ten with or without TV, so the difference shows in Millbrook and Fairview and in how many are turned away. The "ready when" holds: a well-booked pilot pays off, a poorly used slot costs, no TV is viable.
- *Tests:* the engine's `tv.test.ts` (the footprint and dates, the free-vs-paid multiplier by finish and week, recognition's growth, fade and reach, the station's score, a deal that hasn't aired leaving a week unchanged, a run's episodes, money and reviews, the owner's pick and its refusals, determinism, the scenario's start); the CLI's `tv-harness.test.ts`.

**I218. Wrestling on Channel 6, the scenario and its page (D166 steps 3–4, D172).**
- *The scenario:* New Game lists Wrestling on Channel 6 third, between the First Champion and the sandbox: January to September of year one, a fresh territory under economy 1 (`startChannelSix`), the Harbor City arena with ON THE AIR and CHANNEL 6 on its marquee. Victory: Channel 6 renews at week 26 (its last six pilot episodes average 20.5 or better), September's big show grosses $7,000 or more, and more cash than at the start (`judgeChannelSix`). Engine 0.31.0 is unchanged in its numbers: the session gains the broadcast decision and the scenario its judge.
- *The desk:* a broadcast week asks, after the cards, for the episode: a `broadcast` decision carrying the loop card, the deal, the booker's pick and how each wrestler on the card talks. The step lists the loop card's bouts with each one's planned finish and what airing it does in the towns the signal reaches, a No bout row, and the interview as a list of the card's wrestlers by how they talk. "Air the booker's pick" or "Air your pick". The week's steps read Office › Cards › Channel 6 › Run; the receipt lists the broadcast with Change the broadcast. A kept pick airs as the booker's (the episode records who chose it). Saves keep the answer and an unsaved edit; a rebuilt run replays it.
- *The run:* the masthead counts to the station's offer, the first episode, its decision, then the big show. The intro and the goals name the dates; the goals show the pilot's running average against the bar. The Office's priority names the first episode, the station's decision in its last three weeks and the September show. Play ahead stops after each letter and before the first episode, and marks the first episode and the decision week in its list. The Feuds tab has the station's panel (its status, the running audience, and who television has made known where) and lays feuds out to the run's last week, as the First Champion's does now.
- *The paper:* the week report carries the station's letters (in the Inbox as Channel 6 · WHCT) and the episode, its review or renewal (`tvOf`). Results show the rundown under the week's championship lines; the Books add the Channel 6 section; the finale shows the station's decision, September's gross and the cash, the goals and the episodes aired.
- *Tests:* the engine's `tv.test.ts` adds the desk's decision (after the cards, the booker's pick, each voice's talk, never off the air, kept vs changed picks) and the verdict over a full run; the page's `scenarios.test.ts` registers the scenario; `report.test.ts` files the three letters on their weeks and a rundown for each of the 13 pilot episodes. Browser check 101 plays it: the intro, goals and masthead; the offer's stop and letter; the first episode's stop, the desk step with the owner's pick, the receipt, the rundown and the Books; the stops for each letter; the finale. The New Game check now expects four pitches.
- *Next (D166 step 5, later):* the sandbox's offer.

**I219. The review's trust and legibility fixes (D173).**
- *Saves:* `SaveIdentity.rebuildProblem` lets `saveInfo` turn a would-be rebuild into an `old` save with its reason; the page's check is pay rules it doesn't know, then the scenario's own (`ScenarioDef.rebuildProblem`; the sandbox's is `savedDraftProblem`, which `SANDBOX.start` also throws from, with the saved recipe's pool cached per territory). The Load Game row reads "Made by an older version (…), and this version drafts from a different pool of wrestlers, so it can't be continued here. Export the original to keep it, or start a fresh draft of the same territory.", with Start a fresh draft and Export original; older rows are no longer faded. The title shows the same under "Your last game" (`#autosave-old`) with Export original and Start a fresh draft.
- *Show File:* the `.sf-tabs` rules now outrank the shell's `.tabs .tab[aria-pressed]`, which had painted the selected label in the shell's ink.
- *Book a Feud:* `FbPair` gains `ended`, `met` and `left` from the pair's last meeting when it has no program; `pastWords` labels the row, `fbReason`, `pairRead`, the preview and the shortlist's "Most crowd interest" say it, and the heat cell shows the heat left. The Payoff column's header names a common show (`#fb-payoff-common`) and its rows say Same, Sooner or Later.
- *Books:* `circuitLead` writes the Circuit returns' lead; `#ledger-week` is headed Last closed week.
- *Tests:* browser check 102 plays Road to week 44 (the Books' date and lead, a feud blown off the week before labelled and previewed as a restart, the common payoff, the Show File's selected tab in both themes); the sandbox rebuild check covers a missing draft and a changed pool on the title and in Load Game; the thin-crowd and Book a Feud checks read the new lead and header.

**I220. The sandbox's station (D174).**
- *Engine (0.32.0):* `World.tvMarket` (a `TvMarket`: the station, its money and the earliest week it can next write) is set by `withTvMarket` for new sandbox runs only; absent, nothing changes and hashes hold. At the end of each week `offerDue` checks `homeShare` (the best-reached town's attendance over capacity across the last eight weeks' history, the week just played included) against `OFFER` and the cash; `offerFor` writes a `rolling` deal with status `offered` for the next week and emits `tv_offer` with `offered`. `OwnerDecisions.television` answers it (`accept`/`decline`, validated to the letter's week) or takes a show off (`off`, validated to a week on the air); the settlement emits `tv_answer` (no answer declines) and `tv_cancelled`, and at a rolling renewed deal's `until` judges `seasonEpisodes` and extends `until` by `SEASON_WEEKS` or passes. `onAir` now requires a pilot or renewed status. A decline, a pass or a cancellation sets the market's next week to a year on. 0.31.0's saves load unchanged.
- *Page:* `SANDBOX.start` takes `tvOffers`: New Game passes true, a rebuild passes whether its save's world had a station. The Office shows the offer (`#tv-offer`, Accept or Decline, unselected: no answer is a no, and the commit line says decline) and, while a show is on the air, "Take the show off the air after this week's episode" (`#tv-off`). The Office's priority line names the offer (tier 1), the first episode and the coming verdict, linking to the Books for the sandbox. Play ahead stops for the letter (and won't start from an unanswered offer unless the Office's edits are kept), before the first episode and after each letter. The Inbox has the offer, the welcome or the withdrawal, and the off-air letter; the Books' station section says where things stand and when the station may write again (`#tv-status`); `stationLine` judges a renewed season on its own episodes.
- *Tests:* engine `tv-offer.test.ts` (the terms, the letter after week 11, no answer declining, the pilot accepted, taking it off, refusals, rolling seasons, determinism, a world without a station); web unit (a new run's station, a rebuild keeping its save's); browser check 103 (the stop, the Office's answer, the first episode, taking the show off, the letters and the Books).

**I221. The Records (D162 part 2, docs/RECORDS-PLAN.md).**
- *Boards:* `bestMatches`, `biggestCrowds` and `peakStars` in `records.ts` read the reports and the Star Power book for a season (`{ season }`, the calendar year) or `'all'`. Each takes the top five in board order and ranks them, a tie sharing its rank (shown T1) with the earliest first. Best Matches are bouts with an official rating; Biggest Crowds are nights with a paid house, capacity beside it; Peak Star Power is one entry per wrestler, kept after leaving. The year review's best match and biggest crowd are the same measures, and a test holds them equal.
- *The Books:* a Records section after the station and before the title's lineage. Rows open what's behind them: a show opens that night in its week's report (closing comes back to the row), a name the talent file, a crowd's building its booking sheet (I222). The season switch (this season's year, All Time) appears once a run spans two seasons. Notes say when a save was rebuilt on a newer version and from which week Star Power was tracked.
- *The paper:* `newRecords` names an all-time first place this week took outright (a tie keeps the earlier record), for Best Matches and Biggest Crowds. It stays quiet until the run has four earlier weeks (`RECORD_AFTER`), so the first weeks don't each set a record. The front page's line, "New promotion record", links to the Records on All Time.
- *Tests:* web unit `records.test.ts` (ranking and shared ties, the same pairing twice, seasons against All Time, agreement with the year review, compaction, packing and a reload, a cancelled show, a bout without IDs, Star Power by season, the record line); browser check 104 (Road at week 46: three boards ranked, a show's night and the way back, a name's talent file, a building's capacity against the report), and check 48 now switches the sandbox's two seasons.

**I222. The world cards (D161 second slice, docs/PROFILES-PLAN.md; backlog 41 and 43).**
- *Words:* `places.ts` holds the five buildings' cards keyed to the stable town IDs (a detail to remember, a short passage, the stop's line on the route), a plain card for any other town, and `companyOf`: Harbor City Wrestling's 1946 history wherever a scenario inherits it, and in a from-scratch sandbox a company opened that year with no past and no reputation yet. Nothing in the lines says a crowd rewards anything the simulation doesn't model.
- *Pictures:* `buildingSvg` draws the other four buildings in the pixel world at dusk: the Millbrook Armory's crenellated towers and arch, the Fairview Sports Arena's Quonset roof and its Sunday skating board, the Cedar Falls Legion Hall's long low siding and flag, the Lone Pine Grange Hall's gable and stove smoke. Harbor City keeps its arena scene, its marquee reading the promotion's initials.
- *Cards:* three new kinds of file in the talent file's folder: the promotion's **Letterhead** (from the masthead's crest, now a button: founded, home base, colours, the history, Known for, the Lamplight Classic, the office today, the Records), the circuit's **Itinerary** (the five stops Monday to Friday, each with its building, seats and last house) and a building's **Booking Sheet** (its picture, street, capacity, nights, doors and bell, the room, the next show there, and its houses from the record). A card opened from inside another file keeps that file's way back, so closing returns to what opened the first.
- *Links:* each night in a week's report names its building; the Records' crowds open theirs; the itinerary opens each.
- *Tests:* web unit `places.test.ts` (five buildings by the halls' IDs, the plain card, the fronts the same every time, HCW against a sandbox's company); browser check 104 (the letterhead, the itinerary against the world's towns, each building's sheet, a report's night opening its building, focus back on the crest, and a sandbox's letterhead).

**I223. Channel 6 review fixes (Codex on `channel-6-sandbox` at 1590777).**
- *Saves (P1):* a packed archive week now keeps its broadcast (`PackedWeek.tv`, checked by `tvOk` on load), so a long run's Books keep every episode after a save. A save an older version already stripped is mended on load: `recoverTv` rebuilds each missing episode and review from the world's own record (`tv.episodes`, `tv.reviews`), the money exactly (production, and the pilot fee or the season fee by week) and the names as billed today, and the Books say how many episodes were rebuilt. An earlier deal whose broadcasts were lost and can't be rebuilt is said, not guessed at.
- *Rebuild (P2):* the replay probe tracks the week's broadcast pick, so a rebuild on a new version replays the owner's own pick instead of the booker's, and a pick the replay can't reach is named.
- *Known from television (P2):* recognition is read by wrestler, then town, as the engine stores it; the station card and the Books list the five best-known faces.
- *Books (P2):* the current deal comes first (*This deal so far*, or *The last deal*), with a Net column, the six judged episodes as a table with their average and what the rest must average, and the advice. Every broadcast across every deal sits below in *All Channel 6 broadcasts*.
- *Forecast (P2, answered: the page only):* the loop card's forecast has a line for a pairing the station aired in the last two weeks: on Easy and Normal the draw against the office's range, town by town (a clean or dirty finish spends it, an unsettled one builds it, by the town's reach and the episode's age); on Hard a booker's note. The AI's pricing is unchanged.
- *Scores (P3):* the station's scores show two decimals everywhere (the letters, the station card, the Books, the goal and the verdict), so 20.48 no longer reads as 20.5; the mid-pilot letter says *After episode N of the pilot*.
- *Play ahead (answered: in the stop):* at the offer's stop, *Accept the pilot and play on*, *Decline and play on* or *Open the Office*. An answer is the owner's at that week's Office, and play carries on toward the same target. No standing policy.
- *Legibility (answered: all four):* the offer lists the first taping's date, the whole pilot's episodes and net cost, and the decision's week; the exit says what this week's episode still costs or earns; dated futures read *week N of YEAR*; the deal against every broadcast as above.
- *Tests:* web unit `report.test.ts` (an eleven-episode save round trip through compaction and packing; an old save's archived episodes recovered exactly and marked, a second pass finding none; damaged broadcast data refused); browser check 101 (at week 27, a reload and a forced rebuild keep the Books exactly with the first episode still the owner's pick, the next loop card's rematch line, two-decimal letters, judged table, goal and verdict), check 103 (the stop's three answers, the dated offer, the exit's cost and retry date) and new check 105 (Accept in the stop plays on to the first episode, logged as the owner's answer).

**I224. Personal deals by default (D175).**
- *The page:* `NEW_GAME_ECONOMY` is economy 1 unless the page is opened with `?legacy` (or `payoff-dev = legacy`), which replaces the old `?pay` flag. Road to December, the sandbox, the First Champion and Channel 6 all start on personal deals; a run keeps its own economy through a reload, Replay, a restart or a redraft.
- *The check first (Codex's channel-6 review):* `sim dealstv` plays the sandbox's Booker's draft four ways (the old pay or deals, each with no station or with the sandbox's station accepted at every offer) for three years on 100 seeds; `docs/DEALS-TV-REPORT.md`. The opening runway is unchanged, every run still qualifies for the offer at week 12, the station pays about the same, and a few more top earners leave over three years; no fold without the station under either pay.
- *Tests:* browser checks moved to the default page; check 2 (the fold of territory 172) runs on `?legacy`, since under deals it no longer folds before the handover; checks 75, 78 and 80 compare the two pays through `?legacy`; checks 30, 103 and 105 take a contract renewal at the ask when Play ahead lands on one (Road's week 45, the sandbox's week 14) before going to the Office, and the suite's wait for the Office does the same wherever a week opens on one (check 53's week-52 renewal); check 49 reads the draft's running cost in guarantees.
- *Found on the way:* the booker can build a card over the show's 100 minutes (Road on territories 975 and 1406, the sandbox's seed 6), under either pay: backlog 50.

**I225. The Show File after a big show** (the designer, 2026-12-04).
- *When:* every big show the player runs: each month's Saturday big show and December's Classic, the nights that have a Show File. The week's run opens on its Show File, over the results it leads to. Play ahead doesn't stop for it: across a big show it plays on, and the file is a click away in the recap, the results and the Books as before.
- *Dismissing:* *On to the results* (or Close, or Escape) closes it onto the week's results, focus on the results' own link back to it. While it's up nothing behind it reveals itself, so the arena's crowd, the marquee's change and a new champion's photograph still play once, after it's closed.
- *Off:* a *Don't open the Show File after big shows* box in every Show File of a night that has run turns it off on this browser (a convenience, like reduced motion), and unticked from any Show File turns it back on.
- *Tests:* the suite's page helper closes the file onto the results whenever a check goes on past it, as a player would, so every check runs with it on; check 106 (Play ahead across week 43's big show opens nothing; week 47 run by hand opens its Show File over the results, the arena waiting, and On to the results closes it onto them with the reveal; opened by hand it has no way on and its box turns the auto-open off; the Classic then goes straight to its results).

**I226. The booking desk, first pass (the owner's design review of the bout editor at Channel 6, week 6, fifth bout).**
The review put the repeated box layout ahead of the palette as the reason the desk reads as a template, and asked for a narrow first pass: one matchup header, pitches that say what they decide, the finishes as a comparison, and the forecast fitting above the bar. The palette follows in a later pass, around this hierarchy.
- *One header:* the bout opens on a face-off: both portraits at 60 px, the billed names in the display face, and under them one line, *Feud F · week 1 · Building* (or *A new pairing*), with *Change matchup* at its end. The strip above it that repeated the pair, and the Matchups / Pick wrestlers tabs, fold away once a matchup is chosen from the table; *Change matchup* brings both back. The separate *A running feud …* note under Pick wrestlers is now that same line.
- *Pitches by decision:* the booker's two ideas are headed by what they book, from the idea's reason and finish (`pitchTitle` in `ideas.ts`): *Let Ed Easton steal one back* and *Give Rocky Oakes a second clean win* rather than *Build the feud* twice. They sit on one muted warm surface, marked *Booker's pick* and *Alternative*. The job's name stays where it was useful (the Office's booked card, the Hard reason).
- *Finishes as a table:* one head (*Finish · Heat · Star Power · Crowd*; on Hard *Feud · Crowd*), a row per finish, numbers right-aligned in columns, the chosen row pressed with its check. Each cell keeps its label for a screen reader. When the finishes leave about the same heat (within 0.05) the table says so once: *Similar heat across finishes: choose on star power and the crowd*, or names the pair that match.
- *Two lengths, two facts:* the forecast no longer says *He'd book 12 minutes* under a pitch of 11. It says *This pair's ideal length is about 12 minutes; they tire after about 20*, and when the booked length is one of his pitches and differs, why: *His pick runs 11: he plays this story shorter* (or *cut to fit the time left on the card*, or *a big night gives its bouts more time*). The Time row marks the ideal tile and adds a tile for his call when it isn't one of the steps; tile details take two lines instead of an ellipsis.
- *Fit:* the forecast was left under the bar because picking a matchup only scrolled as far as the winner's options. A pick now brings the whole bout into view, from its title down to the forecast, wherever it fits above the bar (focus still goes to the next decision); where it doesn't (a phone, a short window) the old scrolling stands. At 1440×900, after the pick, the forecast's bottom is at 808 px against the bar's top at 837 (before: 991). On a phone the finish rows share one height and the booker's tag takes its own line.
- *Tests:* browser checks 17, 29, 66 and 76 read the new copy and table (66 checks the table's columns line up and its rows share one size at both widths); check 92 gains a check of the first pass (one header, the tabs folded, two different decision titles, the table head, the ideal-length line).

**I227. The results recap sets the critic against the booker's estimate only when it misses (the owner's review of the paper).**
The weekly paper's *Your calls* explained uncertainty every week: *The booker's pre-show range, allowing for how a critic's stars vary, was 2.5–4.5★: within it.* That reads like documentation on the screen the owner opens most. A range already says a rating is uncertain; an ordinary in-range result can pass without comment.
- *Your calls:* the result, then the critic's stars, labelled by basis: *Condor beat Radford clean. Critic 3.25★*, or for the loop *…on all four nights. Critic 3.25★ average*. Only a result outside the estimate says so: *Critic 2★ · Below the booker's 2.5–4.5★ estimate*, and a loop bout names the basis, *for the four-night average*. The estimate is the same one as before (I207): the booker's range widened for the critic's error over that many nights.
- *Under Open bout:* the row it lands on carries one compact line, *Critic 3★ · booker's estimate 1.75–3.25★ for one night*, with *best guess 3.5★* on Easy. Only bouts the owner's calls point to get it; Hard shows none, as before.
- *Explained once:* the note under the night tables (*The critic's stars can be off by up to half a star*) goes too. Where the player first books with a forecast, under *The booker's forecast*, a note says why it's a range and why the paper widens it a little. *Got it* puts it away for good (a browser flag, like the guide's).
- *Tests:* check 76 reads the new recap (no *allowing for*, the averaged basis, the out-of-range form) and the one-night line under the bout Open bout lands on; check 92 shows the range note once and puts it away. The browser tests start with the note seen, like the guide.

**I228. Channel 6's broadcast desk, release 1 (the owner's 38-week playthrough review, Territory 2, Normal).**
The review found the desk asked the right question with too little to answer it: no sense of which weeks the station judges, no figure for what tonight needs, nothing about September once renewed, and every bout on the card as an equal radio row. Release 1 of two (answered: two releases; release 2 is the interview as a choice, the rundown and rematch loop, and *Consider for TV*).
- *Phases:* the desk heads with where the pilot stands. Weeks 14–20 read *Early pilot · Pilot auditions*, with *Renewal is decided by weeks 21–26: the station judges those six episodes' average audience* and what the earlier ones are for. From week 21, *Renewal window · Episode N of 6*. A rolling season (the sandbox) reads the same way before its own decision; a renewed Channel 6 run reads *Renewed · on the air to week 38*.
- *Tonight's target, above the choices:* in the window, *The judged episodes so far average 21.30. Tonight and the two after it need to average 19.70 for the six to reach 20.50*, with *out of reach* or *it would take a collapse to miss* where true; the first of the six says they need to average the bar. It is the Books' figure (`judgedNeed`, now shared). Beside it the station's line shrinks to last week's audience, so two different averages don't sit together.
- *September, after renewal:* in weeks 36–38 a block names September's big show (date and town) and how much tonight's episode reaches its gate: a gate counts the two weeks of television before it (`AFTERGLOW`), so week 36 reaches it at 60%, week 37 in full, week 38 not at all. It names the likely headliners (the two hottest running feuds by the booker's heat) and how to sell them on the air. A shortlist option that would settle one of them with a result says so, in the warning colour. (The booker's own pick doesn't yet avoid them: a candidate for release 2.)
- *The shortlist:* the booker's pick (marked, preselected), one alternative for the other reason (a result where his builds, a tease where his settles, *Air the main event instead* when both settle), and *Interview only*. Each shows what airs (bout, slot, winner, finish, speaker), the audience it could draw and what it helps: the winner made known and the pairing settled for two weeks, or the pairing built toward the next big show the station reaches (*if they meet there*), and the speaker's bouts sold. Every bout and speaker stay under *Choose another bout or speaker*, open when the pick is off the shortlist and kept open while the owner picks in it.
- *The outlook (answered: Easy and Normal ranges, Hard words):* the station's own sum (D166's `AUDIENCE`): base, three points a star across the booker's forecast range for the bout, two for a booked result, the speaker's talk, faces known in the home town, less last week's repeats. Week 14 of the review's run reads 19.7–22.2 for the booker's pick, 20.1–23.1 for the main event's DQ and 10.7 for an interview only (the replay's 21.24, 20.06 and 10.71). Hard says *Likely a strong audience*, *about what the station wants*, *under* it, or *a small audience*.
- *Interview only* reads *Keeps every finish off TV · $200 net pilot cost* (production less the pilot fee; renewed, just the first half), not *it spends nothing*.
- *Tests:* check 101 reads the phase, the shortlist (three options, the booker's first and chosen, distinct titles, an audience on each, the interview-only wording), the fold closed, and picks in the fold.

**I229. Channel 6 desk, release 2: the interview choice, the loop closing, Consider for TV.**
The second half of the Channel 6 playthrough review (I228 was the first). Three pieces, each answering a line of the review.
- *Who talks:* the desk has its own fieldset under the bouts, one radio per speaker on the loop card and *No interview*. Each says how he does on the microphone and what he brings: *+X.X audience* (hidden on Hard), *sells the <slot> with <opponent>*, how well the station's home town knows him (*not yet known on television* when it doesn't), and *spoke last week (−1 for the repeat)*. Picking a bout keeps the speaker; picking a speaker keeps the bout. The booker's speaker carries his badge.
- *The rundown leads with what aired and why it drew what it did:* "<station> aired <bout>, and <speaker> talking. Audience N.N, over/under the 20.50 the station wants: <one reason>." One reason only: when over, the stars or the talk, whichever gave more; when under, the first of no bout, a low-rated bout, no interview, a stiff talker, a repeat. The money, the town and whose pick it was move to a note below.
- *Closing the loop:* the loop card's rematch line names each broadcast that touches a bout (*settled it clean last week*, *with a dirty finish two weeks ago*) and what it does to the draw town by town. The builder's shortlist rows and the matchups table mark a pair the station aired in the last two weeks: *Settled on Channel 6 last week*, *Built on Channel 6 two weeks ago*.
- *Consider for TV (answered: preselect it on the desk):* a loop bout in the builder has a *Consider for Channel 6* toggle. Pressed, it says what airing the bout's finish does (the owner's finish, else the booker's, named as his) and that it will start the desk. The flag is saved (`tvFlag: {week, pair}`) and only counts for its week. On the desk the flagged bout comes first as *Your pick*, preselected, with the booker's pick beside it; when the two are the same bout the desk is the booker's as before. The desk counts as unchanged (no hand-off note) while it stands as it opened. Play ahead, *Delegate* and *Use the booker's for the rest* keep the booker's pick: the flag is a note to the desk, not an answer.
- *Not done:* the booker's pick still ignores September. In week 36 of the seed-2 replay he settled a likely headliner on the air; the desk warns (I228), but his pick itself should avoid the two likely headliners from week 34. Left for a later pass.
- *Tests:* check 101 books the main event from the shortlist, reads its TV tag, presses *Consider*, reads the effect, approves the cards and finds the desk opening on *Your pick* (pressed) beside *Booker's pick* with at least two speakers; it also reads the rundown's lead.

**I230. Feedback from the game, and the beta's service (D176 B2).**
- *The service:* the `payoff` Worker gains a script for `/api/*` only (`packages/web/worker`, `run_worker_first`); everything else is the static site as before. Each request carries Cloudflare Access's token, which the script checks itself (RS256 against the team's published keys, audience, issuer, expiry) and keys everything to the token's `sub`. D1 holds testers, reports and assignment progress; the tables are created on first use. The owner's routes (every report, its save, a reply, a tester's cohort and name) answer only the address in the `OWNER_EMAIL` secret. Until the database binding and the audience tag are in `wrangler.jsonc` the API answers 503, and the page behaves as it did.
- *The page:* the hosted site's document says which site it is (`<meta name="payoff-site" content="beta">`; the claude.ai page and local copies say nothing and never call out). On the beta the page asks `/api/me` at start; when a tester is signed in, the title offers **Give feedback** instead of the email link, and its privacy line says what a report sends. The masthead has **Feedback** on every game screen.
- *The form:* a modal that keeps what's typed across redraws. It shows what it will send with: build, scenario, difficulty, territory, week, the screen (`week/broadcast`, `books`, a dialog's kind), and the playtest. In a playtest it opens on the test's question, and a copy of the game is attached by default (a checkbox; off elsewhere). Sent, it says so and focus returns to where it was opened. If the service fails, it says why, keeps the text, and offers the same report as an email. Off the beta the form writes an email with the same context; a game can be sent by exporting it.
- *Progress:* opening a playtest posts *started*; an answer sent from it posts its report with the test's ID, and the service marks the test *finished*.
- *Content policy:* `connect-src 'self'`, for the API only.
- *Tests:* `test/worker.test.ts` runs the Worker against SQLite behind D1's interface (reports, replies, owner-only routes, cohorts, progress, refused reports, real signed tokens accepted and forged ones refused); check 108 drives the form against a stand-in API in the test server.

**I231. Assignments by cohort, the tester's home, the owner's page (D176 B3).**
- *The file:* `beta/assignments.json` lists each playtest: an ID, a prepared position (by its ID in `positions.ts`) or a fresh campaign (scenario, difficulty, territory), an optional title and question, the cohorts it's for (letters, or `*` for every tester) and whether it's open. The Worker bundles the file and `/api/me` hands each tester the open ones for their cohort; the owner gets every one, closed ones marked. A test checks the file: each assignment opens something this build has, and the parser refuses the usual hand-edit mistakes. Testers' emails never appear in the repository; the cohort letter is set on the owner page.
- *A fresh campaign* opens at the scenario's start, introduction and all, under its own save, with the assignment's question in the banner; sandbox drafts can't be assigned.
- *The tester's home:* on the beta, the title's **Playtest assignments** (open while any is unanswered) marks each *Answered* or *Started*; replies to the tester's reports follow, new ones marked until **Mark as read**. The footer says who's signed in and their cohort. Off the beta the title is as before: every prepared position under **Playtests**.
- *The owner's page* (**Reports and testers**, from the owner's title): reports newest first with the tester, cohort, date and context, filtered by playtest or build; the attached game downloads as a file to import; a reply is written under each report and reaches the tester's title. The testers table sets a name and a cohort letter, and shows each tester's reports, playtests (✓ answered) and last visit.
- *Tests:* `test/assignments.test.ts`; the Worker test checks the cohort filter; check 109 drives the home and the owner page against the stand-in API.

**I232. The public demo (D176 B4).**
- *A second Worker:* `payoff-demo`, from `wrangler.demo.jsonc`, builds the same commit with `PAYOFF_SITE_MODE=demo`: the site's document says `demo`, its link preview points at the demo's address, and it has no script, so nothing answers `/api` and the page never asks.
- *The title:* *Official program · Demo*, and **Play Demo** first (Road to December on Easy, the standard territory, the first-week guide for a newcomer) until there's a game to continue, when **Continue** takes its place. **New Game** and **Load Game** stay; **Playtests** don't appear. Feedback is the email link, subject *Payoff demo feedback*, and the form writes the same email with the game's context.
- *Kept:* `noindex` and the same content policy. The demo collects nothing.
- *Tests:* check 110 serves the build as the demo and plays it from **Play Demo**.

**I233. The booker's cards fit their show (D116, D165; engine 0.32.1).**
- *The fault:* Road to December couldn't be set up on seeds 975 and 1406, under the legacy economy and personal deals alike: in an AI week before the takeover (week 10 and week 23) the tick rejected the booker's own loop card, `card C10-L runs 101 minutes (matches and promos); the show has 100`, and the page said "Territory 975 couldn't be set up". It wasn't rounding, and the promos weren't added late: the greedy booker never fitted a card to its show at all. Under the slot's ladder its loop card always had room (83 match minutes and three promos), and the I116 invariant held on the seeds it checked; since the length range (D165, I204) each bout's length comes from its own pair, and six long-working pairs (92 minutes) with three promos (9) ran a minute over. The booking assistant already fitted its lengths to the time left (`suggestBout`); the greedy booker didn't. Seeds 1–3000 found only these two.
- *The fix:* `fitToShow` in `booker.ts`, the last step of each card the booker books: while its bouts and promos run past the show, a minute comes off the longest bout below the main event (the lower one on a tie), then off the main event once every other bout is at its shortest; a bout keeps `MATCH_MINUTES_MIN`, a draw `DRAW_MIN_MINUTES`. Promos are never dropped (they build the feuds); trimming the undercard costs the least, since its bouts are the ones furthest past what their slot needs. Seed 975's card becomes 13, 15, 15, 16, 15, 17 and seed 1406's 14, 14, 15, 15, 16, 17. The booker's registry entry has the rule.
- *Compatibility:* only a card that ran past its show changes, and the tick (for the AI) or the player's `check` on the booker's proposal (I116) refused every such card, so no saved run could have played one. Every run that played under 0.32.0 is byte-for-byte the same: `COMPATIBLE_ENGINES` adds 0.32.0. The calibration report is unchanged apart from the version.
- *Tests:* the engine's `show-time.test.ts` adds `fitToShow`'s cases (both seeds' cards, several minutes over spread from the longest down, a card that fits returned as it is, the main event reached last, a draw's twenty minutes kept) and Road to December set up on seeds 975 and 1406 under both economies.

**I234. The booker keeps a renewed station's likely headliners off a result on the air (engine 0.32.2; I229's "Not done").**
In week 36 of the seed-2 replay the booker's broadcast pick settled one of September's likely headliners on Channel 6, and the desk could only warn. Answered: once renewed, before every big show the broadcast reaches.
- *The rule (`protectedOnAir`, `likelyHeadliners`):* once the station has renewed, in a week whose episode still reaches a big show's gate (the two weeks of `AFTERGLOW` before it, with the big show's town in the station's reach), the booker protects the show's likely headliners: the two hottest running feuds by his estimate of their heat. His pick stays the semi-main unless it would settle a protected pair with a clean or dirty result; then the next bout down the card, and no bout (an interview only) when every bout below the main event would. A DQ or a draw doesn't settle, so it can still air. The interview is unchanged. During the pilot nothing is protected: the station's audience comes first, so renewal rates are untouched.
- *One rule for the desk and the booker:* September's lead-up on the desk now names the engine's likely headliners (it read the page's forecast heat before), and says the booker won't air a result between them.
- *Harness (`docs/TV-REPORT.md`, seeds 1–100):* only the `booker` policy moves. Renewed 68% as before; the September show's demand over capacity, median 1.48 → 1.57; Δ cash against no TV, median $809 → $1,031.
- *Saves:* only renewed Channel 6 runs change; a saved run carries on under the rule from its next week, so 0.32.1's saves load as they are.
- *Tests:* nobody is protected in the pilot or outside the two weeks before a big show; across four Channel 6 seeds the booker never airs a decisive result between a protected pair (the old pick fails this).

**I235. Holding a playtest on its build (BETA-PLAN, pinning).**
The last unbuilt piece of the beta plan: a test that runs for weeks keeps the build it started on while later pushes deploy.
- *Archive:* `pnpm beta:pin` copies the beta page just built (`dist/site/index.html`) to `beta/builds/<build>.html`, named by the seven-character commit every report's stamp carries. It refuses the demo's page, a build without a commit, a build that isn't the checkout's HEAD, and a checkout with changes under `packages/`, so an archive is exactly its commit. The site now names its build in the document (`<meta name="payoff-build">`).
- *Serve:* every beta build copies each archived page to `dist/site/b/<build>/index.html`, so the Worker's static assets serve it at `/b/<build>/` behind the same Access, with the same `/api`. The demo carries none.
- *The assignment:* an optional `"build"` (seven hex characters, checked) holds a test on it. On any other build the tester's home shows the test with a note (*held on build abc1234, so everyone plays the same game while it runs*) and *Open on its build*, a link to that page; on its own build it starts as usual. A pinned page is a complete earlier build, so it shows its own tester home, assignments and feedback.
- *Limits:* pin before testers open the test (a game saved by a newer engine may not load on an older one); only builds from this one on know the `build` field, so older commits can't be pinned usefully.
- *Tests:* the parser takes and refuses builds; every build named in `beta/assignments.json` is archived; browser check 111 reads the link to another build's page and a normal Start on its own.

**I236. The booking philosophy in the engine (D158, the style plan's step 1; engine 0.33.0).**
A world may carry the style rules (`world.style`, version 1) and the promotion a feature style (`featureStyle`: Ring-first, Feud-first, Attraction-led, Balanced). The booker's view carries the style; Balanced and every world without the rules carry none.
- *Close calls only (`ai/style.ts`):* a style decides among candidates within `STYLE_BAND` (15%) of the best on the booker's own score, after the card's legality, divisions, locks, protected stars, titles, stamina and running time. Ring-first: the featured bouts (the main event; the top two on a big card) go to the pair with the best estimated base quality. Feud-first: a running feud takes the main event over a standalone match; the better talker in a feud cuts its promo when he's `FEUD_SPEAKER_MARGIN` (5) ahead in estimated Talk, against the usual 10, even as the face; and a proven feud (estimated heat at least `FEUD_PROVEN_HEAT`, 2.5) due its blowoff at a big show runs on to the next one while it stays within `MAX_RUN`, never at the tentpole. Attraction-led: the big card's main event goes to the biggest name (Star Power and estimated Look) against an opponent who can carry the match (estimated Physicality and Storytelling averaging `ATTRACTION_CARRY`, 45); the loop is unchanged.
- *The draws never move:* the booker's noise is drawn before any of this, in the same order whatever the style.
- *One philosophy everywhere:* the booking assistant's suggestion for a featured slot ("Suggest" and "Let the booker finish") takes the same close call among the bouts it could make.
- *The booker's line:* `greedyBooker` returns `notes` with its cards, one line per card the style changed, from `styleNote` over the view and what the style decided (the featured bouts it chose over his usual pick, the feuds run on, the promos handed over). Nothing is stored: tick books the cards, not the notes. The page doesn't show it yet (step 2's work, by level).
- *Harness (`sim style`, `docs/STYLE-REPORT.md`, seeds 1–40 × 2 years, stock and sandbox):* each styled week is also booked as Balanced on the same view and replayed draws. Balanced under the rules plays event for event as the legacy rules on every seed. Share of weeks changed: Ring-first 19%, Feud-first 30–35% (mostly the promo), Attraction-led 16–19% of big-show weeks; every change carries the line. No style is a trap: no folds, year-one median cash $145k–$159k, Prestige 100–103% of Balanced. Diagnostics: Feud-first runs a feud on in 66–74 weeks; Attraction-led's big main is a lower-quality pair than Balanced's in 40–51 weeks.
- *Tuning:* at a 12% band Attraction-led changed 13.5% of big weeks; at a 3-point speaker margin Feud-first changed 45%. The band went to 15% (the top of the plan's range) and the margin to 5.
- *Saves:* no start writes the rules yet, so every existing run and save is unchanged; 0.32.2's saves load as they are.
- *Tests (`engine/test/style.test.ts`):* the rules read only under the version; Balanced's parity over 30 weeks; the same number of draws for every style; each style's close call and its band; featured slots by style and card; the promo margin; when a feud runs on; each line; across a year of each style every changed card carries the line and an unchanged one doesn't; the assistant's main-event suggestion is the close call, and the undercard is as before.

**I237. The roster philosophy (D158, the style plan's step 2; engine 0.34.0).**
Under the style rules the promotion may build its roster Veteran-led, Mixed (today's) or by developing prospects (`Promotion.rosterStyle`). It is independent of the feature style; the harness plays each with the feature style at Balanced.
- *Experience (`experienceBand`):* newcomer under `NEWCOMER_MATCHES` (250) career matches, veteran from `VETERAN_MATCHES` (1,500), journeyman between. An opening roster sits at 1,300–4,500 and a prospect starts at 0 and works about 150 a year, so a newcomer is roughly his first year and a half. The booker's view carries career matches as a public record, like Star Power.
- *Booking (`rosterLift`):* Develop prospects picks one credible newcomer (the best on the booker's estimates, not a Special Attraction) and lifts his bouts by `ROSTER_LIFT` (20%; half that against someone who isn't a veteran) in the undercard's close calls: which bout he gets, and its place on the card below the main event and any featured bouts. Veteran-led lowers a bout by 20% for each newcomer in it, and takes the featured close calls for veterans when the feature style has no say of its own. The values (and their draws) are untouched; the weight orders the booker's choices only. The assistant's undercard suggestions take the same weight.
- *Hiring:* among prospects within `STYLE_BAND` of the best on the owner's estimates, Develop prospects hires the youngest and Veteran-led the oldest. Every prospect arrives with no career matches and the Potential read is the page's (D137), so age is the evidence the office has (the designer's call over porting Potential to the engine).
- *Veteran-led without the gate condition:* the plan had a newcomer's slot go to a proven hand "when the gate is slipping"; the booker's view has no gate, and the designer chose the simpler rule: veterans win the undercard's close calls always.
- *The booker's line:* "Rookie gets his regular spot, with Veteran across the ring: a veteran to bring him along."; "Proven hands first: X and Y get the spot ahead of a newcomer."; "Proven hands on top: X and Y have been here before." Every changed card carries one.
- *Harness (`docs/STYLE-REPORT.md`, seeds 1–40 × 2 years):* Mixed (with Balanced) plays event for event as the legacy rules. A newcomer's bout or slot changes in 21–25% of the weeks with a newcomer on the roster; Veteran-led changes the featured bout in 195–238 weeks; 11–14% of hires differ from Mixed's. No philosophy is a trap: no folds, year-one median cash $145k–$157k, Prestige 100–103% of Balanced. Develop's arrivals end the run with more Star Power (median 34 vs 29 stock, 42 vs 36 sandbox); Veteran-led's with less (24 stock). Pay in the second year is within 2% across philosophies.
- *Tuning:* at a 15% lift on the fill alone, a newcomer's assignment changed in 4–12% of weeks (cards book nearly everyone, so the fill rarely changes who he faces); ordering the undercard's close calls too, and a 20% lift, clears the gate on every world.
- *Saves:* no start writes the rules yet; 0.33.0's saves load as they are.
- *Tests (`engine/test/style.test.ts`):* the rules read only under the version; Mixed's parity over 30 weeks; the bands; each philosophy's lift and featured call; the same draws; each line; across a year of each philosophy every changed card carries the line; the AI owner's hire by age within the close call, and Mixed's as before. The booker-view test now allows career matches as a public record.

**I238. The booking philosophy on the page (D158, the style plan's step 3; engine 0.35.0).**
- *Behind `?style` until the acceptance test (the designer's call):* a new game starts under the style rules only when the page is opened with `?style` (or the browser holds `payoff-dev = style`), as `?pay` worked before D175. Without it, New Game, the desk and every save are as before. A run keeps its rules either way: Replay, a redraft, Restart from the same draft and a rebuild from the log all inherit the run's style with its pay rules, and a save carrying style rules this version doesn't know says so instead of rebuilding.
- *The scenarios (the designer's call):* all three Harbor City scenarios (Road to December, The First Champion, Wrestling on Channel 6) are Feud-first with a mixed roster, matching HCW's "long-running grudges and big Saturday rematches". Road's rules start at the takeover, after the AI's weeks, so the territory handed over is the same under either rules. The sandbox's New Game offers the two choices (What you feature; How you build the roster), each with one line on what it does, defaulting to Balanced and Mixed.
- *The engine:* the starts take a style choice (`withStyle`, `styleChoiceOf`, `HARBOR_STYLE`). Under a style, the cards decision carries the booker's line for each card his style changed (`notes`, taken out of the cards so no save stores it) and the cards he would have booked without the style on the same draws (`usual`: the draws are recorded as they pass and replayed to the legacy booker). The harness now uses the engine's recorder.
- *The booker's call, by level (the designer's call):* on the week's desk under the week's choice, "Booker's call · Feud-first", then his line for each changed card. Easy adds the office's read of the draw against his usual card ("12% more draw", or "about the same draw"), Normal a word ("a little more", "a little less", "about the same", within 3%), Hard his line alone. It is the crowd-only draw factor the page already uses for "this card against the booker's" (D127 G2: no money). A card the owner's feud scripts changed drops its line.
- *Where it shows:* the masthead (beside the territory and level), the takeover ("Booking philosophy: Feud-first, with a mixed roster", what it does, and that the booker will say where his style changed a card), and the promotion's paper: Saturday's wall poster, the Classic's deluxe bill and the handbill carry a slogan under the promotion's name ("Every grudge settled in the ring"; Ring-first "Scientific wrestling at its finest"; Attraction-led "See the stars in person"; Veteran-led "Proven hands in every bout"; Develop prospects "The stars of tomorrow, tonight"; Balanced with a mixed roster has none). The slogan is kept on the bill as it was put out.
- *Territories differ:* Feud-first changes the booker's cards in most weeks in some territories and not until later in others (Road's territory 2 from week 43; 13 from the takeover). The browser check plays territory 13.
- *Saves:* nothing starts under the rules without `?style`, and every existing run is byte-for-byte as before, so 0.34.0's saves load as they are.
- *Tests:* engine (`style.test.ts`): Road under Harbor City's style hands over the same territory as the legacy start; an unknown style is refused; the cards decision keeps the line out of the cards, and its usual cards are exactly the legacy booker's on the same world. Browser check 112: New Game's choices and Harbor City's line, the takeover, the masthead, the booker's call on Easy, no line in the save's log, Saturday's slogan, and none of it without `?style`.

**I239. The Smart grade: a crowd's taste (D158, D110's first piece; the style plan's step 4; engine 0.36.0).**
- *The rule:* a town may carry a Smart grade (0–100; absent is an ordinary crowd, 50). Under the style rules what a show's finishes cost its buzz is scaled by clamp(1 + SMART_FINISH_K × (smart − 50)/50, 0, 2), SMART_FINISH_K = 1. Stars, the draw model and every other buzz term are untouched; the grade reaches the gate only through buzz, as finish costs always have. Without the style rules a grade does nothing.
- *The towns (the designer's call):* the style rules bring the Harbor circuit's crowds: Millbrook smart (75), the second-biggest hall, tired of finishes that settle nothing, so a screwy finish there costs real money; Harbor City mark-leaning (35), whose Saturday crowd forgives one on the way to the rematch, which suits Feud-first. Fairview, Cedar Falls and Lone Pine are ordinary. The grades belong to the circuit, so the sandbox's runs under the rules carry them too.
- *The strength (the designer's call, moderate):* Smart 75 pays 1.5× for the same finishes, Smart 35 pays 0.7×. A loop show averages about two dirty finishes and a DQ every two or three weeks, whose steady cost is about 6% of a town's draw. In `sim style` (40 seeds × 2 years, the Harbor arm against Feud-first in ordinary towns, paired by seed), year one's mean buzz is 0.028 lower in Millbrook (about 3% of its draw) and 0.013 higher in Harbor City, Fairview unchanged, in the stock world and the sandbox alike.
- *Learnable:* within Millbrook's first four shows its finishes cost 1.5× an ordinary town's for the same cards in every seed (the gate asks 1.25× in 80%). The Harbor arm passes D135's no-trap gates (no year-one folds; Prestige 100.7% of Balanced's in the stock world).
- *Where it shows (the designer's call), by level:* on the week's desk, under the booker's call, a line for each town with a taste that gets a screwy finish from the cards as they stand ("The crowds"): Easy gives the grade and what the finishes take off its next house against an ordinary town ("Millbrook's crowd is smart (Smart 75): two dirty finishes and a DQ on the loop card take about 1.8% off its next house, against 1.2% in an ordinary town"); Normal a letter band once the promotion has run there four times ("reads Smart B+ … will cost more there"), nothing before; Hard the booker's words ("Millbrook won't stand for another DQ."). The venue card gets a Crowd field by the same rules (Easy "Smart 75: a screwy finish costs 1.5× here"; Normal the band once read, or "Not read yet (2 of 4 nights)"; Hard "Knows its wrestling and wants results."). The takeover names the two crowds. The AI booker doesn't weigh the grade: it's the owner's lever.
- *Saves:* a 0.35.0 run under `?style` has no grades on its towns and plays on as it was; nothing else changes, so 0.35.0's saves load as they are. A rebuild from the log starts the run again through `withStyle`, so it carries the grades.
- *Tests:* engine (`style.test.ts`): the scale and its bounds; the grades come with the rules; a grade does nothing without them; the same week's cards cost Millbrook more buzz and Harbor City less, the ordinary towns the same. Web (`styles.test.ts`): the desk's line and the venue card's field at each level. Browser check 113: the takeover, the saved grades, Easy's desk line and venue fields, Hard's words, and no grade without `?style`. `sim style` adds the Harbor arm and three gates per world (Millbrook's buzz gap, Harbor City's, and the four-show learnability gate).

**I240 (2026-12-05). The style plan's acceptance test, and the style rules for every new game (D158, the style plan's step 5a; engine 0.37.0).**
- *The test (browser check 114):* the proposal's three questions, asked on one sandbox territory (seed 4, Easy) with the same draft and cash in each pair of runs:
  - Ring-first against Feud-first, first week: a different main event (Ted Fenton and "Slippery" Harv Nolan against Lefty Drummond and "Smilin'" Jack Abbott's feud), and the booker's line names the better-working pair he put on top, with the draw against his usual card.
  - Develop prospects against Mixed: a deeper draft (a Star traded for five $1,000 hands, so the loop can't take everyone), the first newcomer from the prospect stream signed at week 9, once the allowance is spent; the next week Develop's office keeps him and the booker gives him an undercard bout against a veteran ("Smilin'" Jack Abbott, 4,790 matches), and the card runs. Mixed's office lets him go.
  - The same finishes in two towns: the desk prices the week's dirty finish and DQ at about 1.3% off Millbrook's next house and 0.6% off Harbor City's, against 0.9% in an ordinary town, and the venue cards say why (Smart 75, 1.5×; Smart 35, 0.7×).
- *What the test found:* Develop prospects didn't do what the plan says. Its newcomer's bouts were only lifted in close calls (× 1.2), and a fresh rookie's bout is far below every other pairing, so he never worked: on the test's roster Develop and Mixed booked the same card. And the office's release rule (below its cash buffer and losing money, the least value per dollar) picked the rookie the owner had just signed, so confirming the office let him go.
- *The fix:*
  - Develop's credible newcomer keeps one undercard bout on each card he's free for (`newcomerBout`), against a veteran where one fits (across the alignments first), booked after the feuds and a touring attraction and before the rest of the undercard. The booking assistant's first undercard bout left to the booker is his too, so "Let the booker finish" keeps the same promise. The rest of the undercard's close calls are weighed as before.
  - Under Develop the office never releases a newcomer: the owner's view carries career matches (a public record) under a roster philosophy, and the release rule skips anyone under NEWCOMER_MATCHES.
  - The booker's line names the newcomer's spot when the usual card wouldn't have had it; when the stock booker would have booked the same bout, there's nothing to explain and no line.
- *Harness (`sim style`, 40 seeds × 2 years, docs/STYLE-REPORT.md):* every gate passes. Develop now changes a newcomer's assignment in 56% of the weeks with a newcomer in the stock world (was 21%) and 53% in the sandbox (21%); the newcomers on the roster at the end hold a median Star Power of 51 and 60 (34 and 42 before). Year one's median closing cash is $141,412 and $155,572 (both above D135's $100,000), Prestige 102% and 99% of Balanced's. In 16 and 6 of about 2,300 weeks the veteran given to the newcomer was in the bout the booker would have featured, so the main event moves too; each is explained.
- *The default (the designer's call: once the acceptance test passes):* every new game starts under the style rules: Harbor City's scenarios Feud-first and Mixed with the circuit's crowds, the sandbox's two choices at New Game. `?legacy` (or `payoff-dev = legacy`) starts a game under the old rules, pay and style alike, for development; `?style` is the default and changes nothing. A saved game keeps its own rules: a legacy run stays legacy, and 0.36.0's saves load as they are (only Develop runs with a newcomer book differently, and they carry on under the rule from their next week).
- *Tests:* engine (`style.test.ts`): a weak rookie gets his bout against a veteran under Develop and not under Mixed, the booker's line names him, the assistant's whole-card fill keeps him; under Develop the office releases someone else. Browser: check 114; checks 112 and 113 read the old rules under `?legacy`.

**I241 (2026-12-05). The browser suite under the new default (I240 follow-up).**
- *What changed:* with every new game under the style rules, six browser checks that assumed the old booker failed, and one found a real layout fault.
- *The layout fault:* on a phone, the takeover's booking-philosophy note (about 200px) pushed the Office's bar 14px below the screen at the first week, so Confirm wasn't in view. The note is now a disclosure: its first line ("Booking philosophy: Feud-first, with a mixed roster.") always shows, and the explanation folds on screens 640px wide or less (open on wider ones, and it stays as the player leaves it). Checked at 390×844: the bar sits at the foot of the screen again.
- *Checks moved to where the booker still does what they test:*
  - Keeping a planned blowoff going (two checks): Feud-first extends hot programs, so territory 2's booker plans no Saturday blowoff until November's (week 47, three of them); both checks now play to week 47 (play ahead, instead of delegating week by week).
  - The headliner caught below the main event: Feud-first already tops the Classic with the Weasel and Calder, so the check makes the shortlist's other pairing the headliner (the Phantom Terror and Radford), which the booker still bills lower.
  - Wrestling on Channel 6 (check 101) plays under `?legacy`: the check needs the show still on the air at week 27 after the owner's own no-bout first episode, and under Feud-first the booker's pilot clears the renewal bar by 0.04 (20.54 against 20.50; 21.00 under the old booker), so the owner's pick tips it. Under the new default the station still renews the booker's own run of the pilot.
  - Book a Feud's restart of a just-ended feud (check 102): no feud ends on territory 2's October Saturday under Feud-first, so the check reads the Books and the common payoff date at week 44 as before, then plays to week 48 (after November's blowoffs) for the restart.

**I242 (2026-12-05). The Vacant Belt (D177, the style plan's step 5b; engine 0.38.0).**
- *The start (`startVacantBelt`):* the stock Harbor City territory with a vacant belt added from week 1, so the AI's booker crowns it at January's Saturday as it would a sandbox's. The world ticks to week 12; the champion (the holder, or the man with the best Star Power who held it) is marked to leave for another office (`pendingDeparture`, `leaving: 'jumped'`, the contact he's tied to or one picked by the seed), and the week-13 tick takes him off the roster and vacates the belt (`title_vacated`, the reign ended `departed`). Nothing new in the tick: a departure for money already vacated a title. The start throws if the belt isn't vacant at week 13.
- *The slip is the AI's own:* the hall sells out every Saturday, so the office cut the price to keep it full: $1.50, $1.25 and $1.00 on weeks 4, 8 and 12 of seed 2, grossing $6,000, $5,000 and $4,000. A test replays the three Saturdays and checks each grosses less than the one before.
- *The veteran:* the best Star Power among active veterans (VETERAN_MATCHES or more) other than the departed champion; his reliability is raised to the high band if it's below, so "reliable" is true on every seed.
- *The prospect (`authorBeltProspect`):* drawn from his own keyed stream (`belt_prospect`) so nothing else's draws move: a generated prospect made a specialist (persona A−, physicality ceiling 80 or more), a face, 120 career matches (under NEWCOMER_MATCHES, so Develop prospects treats him as its newcomer), and Star Power equal to the roster's fourth best, so he starts below the veteran with somewhere to climb. He gets a deal to the run's end and the relationships every roster wrestler has.
- *Contracts:* squared past week 21 (`squareDeals`), so no renewal interrupts the eight weeks. Then `withStyle` with the player's choice; no choice leaves the legacy rules, as the other scenarios do.
- *Judging (`judgeVacantBelt`):* after week 21, three goals: a champion (`crowned`), May's Saturday's gate from its `night_settled` (`gate`, $7,000 or more) and the champion's Star Power (`star`, 500 or more). A fold is a loss.
- *Harness (`sim belt`, 40 seeds, docs/BELT-REPORT.md):* four policies (the office, crown the veteran, build the prospect, build him and crown him in May) at four Saturday prices. At the shipped bars the office never wins at its own price (it keeps slipping to $6,000 or less); at $1.75 to $2.00 the veteran wins 48% (always over 500, but the house is the risk: demand 1.03 of capacity at $1.75), the prospect 38%, and the prospect crowned in May 45% (he fills the hall with room to spare but has to climb from about 428 to 500). The office with a raised price wins 40% with whoever its booker crowns.
- *The page:* New Game lists it after Channel 6 with the arena's marquee reading TITLE VACANT · WHO WILL WEAR IT, and the two style choices preselected on Harbor City's own (Feud-first, Mixed); choosing another scenario puts its own back (the sandbox's Balanced). The takeover letter names who left and for which office (the start records it, and each of the AI's Saturdays' price and gate, on the scenario), the three prices and gates, and the two men with their Star Power. The masthead counts to April's Saturday, then May's; the goals say where each stands. The Feuds tab's championship panel (the First Champion's, with this run's lead) shows the vacant belt, when it can be won, the veteran and the prospect side by side, and the candidates, with their pairing first ("The veteran and the prospect"), bookable as Saturday's main event on a big week. The Office's line says when the belt can be won and what May's Saturday has to do. The finale: a heading for each way it went, the new champion's photograph (which of the two he is), May's house and gate against March's, his Star Power against 500, the cash and the goals.
- *Five scenarios on a phone:* the fifth row pushed Road to December's challenge line under the Start bar at 390 px (browser check 73's contrast reading found it: it measured the bar behind the line). On screens up to 640 px only the chosen scenario keeps its pitch on screen; the others show their titles, with their pitches kept in their labels for screen readers. The scene and its challenge are back above the bar, and check 73 counts five pitches.
- *The prospect at the takeover:* the booker's estimates of a wrestler are drawn during the week's tick, so at the first Office the booker hasn't scouted the authored prospect yet: the panel names him from the roster, and his pairings join the candidates from the first cards on.
- *Tests (`vacant-belt.test.ts`):* the handover (week 13, the belt vacant, its last reign ended by the departure, the departed man off the roster); the three slipping Saturdays; the veteran and prospect as described; deals past the run; a deterministic start under the chosen style and none without one; the three goals judged from May's Saturday at $2.00; a fold is a loss; the recorded slip and office. Browser check 115: New Game on Harbor City's philosophy (and the sandbox back to Balanced), the takeover's slip and two men, the belt in the Feuds tab, the owner books the veteran against the prospect for April's belt from the Feuds tab and the prospect wins it, then May's finale.

**I243 (2026-12-05). Feud premises, the engine (D178, the leverage plan's slice 1a; engine 0.39.0).**
- *The rules:* a world carries the premise rules (`world.premises`, version 1) or it doesn't. `withPremises` adds them; the scenario starts and the sandbox draft take `premises: true`, and the page passes it on New Game wherever the style rules start (not `?legacy`); a run started from another run keeps its rules. A world without them plays byte-for-byte as engine 0.38.0 (`sim premise`'s parity gate: 40 of 40 runs in both worlds; every older test unchanged), so 0.38.0's saves load as they are.
- *Three premises:* Cut Him Down to Size (the smaller man favoured), Last Word (the talker), The Old Guard (the younger man). Each pair gets a fit, Strong, Fair or Weak, from the office's view: its estimates of Talk and Ring, Star Power, career matches and billed weight. Billed weight is the profile's number (`billedWeight`, the profile's own seeded stream: no game draw moves).
- *Where it's chosen:* on the week's cards (`WeekCards.premises`: pair and kind). The tick checks each one: only under the rules, a known kind, a pair booked against each other that week, not their blowoff week, one per pair, and none on a program already sold on one. It reads who's favoured and the fit, and stores the premise on the program (`program.premise`: kind, favoured, fit, a streak, route and stall weeks).
- *The weekly effect:* each program week is on the route (the chapter × 1.2), a stall (× 0.75) or neither, by the week's last non-blowoff match or promo (see LEVERAGE-PLAN.md). The opening week is also × 1.1 / 1 / 0.85 by fit. A stall only slows the feud. At the blowoff, the payoff the crowd wants (the favoured's clean win; for Last Word any clean finish) gives the winner 15% more Star Power from it.
- *The AI office:* for each program he starts, the booker sells the first premise that fits strongly, else fairly (in the order above). On a premise feud's bout, of his two ideas he books the one that keeps it on its route (at a blowoff, the one that pays it off). Both ideas are already within his rules, so he never books what he wouldn't. His notes say so ("I'd sell X and Y as The Old Guard"); notes aren't stored.
- *Events:* no new event types. `program_start` gains the premise, whom it favours and its fit; `heat` gains the premise, the week's verdict, whether it opened, and at a blowoff whether it paid off.
- *Tuning (`sim premise`, 40 seeds, a year, the AI office):* the plan's route × 1.15 gained 8.6% over no premise, short of the 10% gate, so the route is × 1.2 (+10.9%). On strong fits alone the AI picked too few premises, so it takes fair ones too: 84 premises in the stock world (stalls 1.7% of their weeks) and 86 in the sandbox (7.0%). Premise feuds peaked at E 6.19 against 5.67 for the AI's other feuds in the stock world (6.03 against 5.64 in the sandbox); the same picks booked against their route peaked at 4.57 (4.35). Cash 99.7% and Prestige 100–102% of the world without premises, no folds. The other departures from the plan (a premise on a running program, none on the blowoff week, The Old Guard by experience alone, the payoff on Star Power rather than the reset) are listed in LEVERAGE-PLAN.md.
- *The page (1a):* only a line in the Feuds tab under the pair: the premise's title, its weeks on route and its stalls. The booker's proposal keeps his premises, and a premise follows its pair: when the owner's cards no longer book that pair against each other (or book their blowoff), the session drops it rather than refusing the cards (`keptPremises`; browser check 64 found a rebuilt mixed card refused over the booker's Cut Him Down to Size). The tick still refuses such a premise from any other caller. The booking assistant and Let the booker finish don't follow premises yet (1b).
- *Calibration:* the standard calibration runs without the premise rules, which play exactly as 0.38.0, so docs/CALIBRATION-REPORT.md changes only its engine line.
- *Tests (`premise.test.ts`):* each fit test, the verdicts, the factors and the opening fit, the payoff and the booker's route idea, billed weight against the profile's, the tick's checks, the AI picking premises with more route than stall weeks, parity without the rules and with a quiet booker under them, a refused premise without the rules, a saved world reloading with a premise running, and the scenario start taking the rules only when asked.

**I244 (2026-12-05). Feud premises, the page (D178, the leverage plan's slice 1b; engine 0.40.0).**
- *Book a Feud:* a pairing's preview has a Premise step before the handoff: the three premises side by side, each with its fit (Strong, Fair or Weak), why it fits or doesn't in the booker's words, how to book it, what stalls it and the payoff the crowd wants. A weak fit can be chosen and says it opens weaker (on Easy, 15% less first-week heat; a strong fit, 10% more). No premise and Leave it to the booker are beside them. A pair already sold on one shows its premise, its weeks on route and its stalls instead. The Premise step works at the Office and at the Cards; once the week's cards have run it only reads.
- *Pairs for a premise:* Book a Feud's third way in. Pick a premise and the booker lists the roster's twelve best-fitting pairs for it, strong fits first (weak fits aren't listed), with why; Preview opens the pairing with that premise chosen, and Back returns to the list.
- *The owner's premise desk:* the owner's choices for the week (a kind, or none to clear the booker's pick), by pair, saved with the game (`premiseDesk`, kept only for its week). They're merged into the cards decision's proposal where the page reads the engine's next step, so every way the week is booked carries them (the booker's handoff, Let the booker finish, approval, play-ahead) and the decision log replays as it ran; an open cards edit is patched in place. A choice for a pair the cards don't book stays chosen, and the session drops it when the week runs unless they're booked against each other (I243). At the Cards, Premises this week lists each pairing sold on one, the booker's pick or the owner's, with its fit, whether it's booked, and controls to change it, clear it or hand it back.
- *The booking assistant (engine 0.40.0):* `AssistCard.premises` carries the premises opening on the week's cards, and on a premise feud's bout (opening or running) the assistant books the booker's idea that keeps it on its route, as the AI booker does (`premiseIdea`). Suggest, Let the booker finish and the handoff follow premises. Only bouts of premise feuds book differently; the AI office never uses the assistant, so worlds and the calibration play as 0.39.0 (CALIBRATION-REPORT.md changes only its engine line). 0.39.0 saves load as they are.
- *The bout steps:* on a premise feud's bout, a line names the premise and its route (at a blowoff, its payoff), and each winner and finish is marked on its route, stalls it or doesn't move it (at a blowoff: the payoff or not). Easy gives the heat effect (× 1.2, × 0.75, +15% Star Power); Normal says it in words; Hard gives only the booker's line, in his reason for the winner. A winner is marked at the finish chosen, or a clean one until there is one.
- *The Feuds tab:* under a premise feud's heat, its premise and fit, the route as its plan and the payoff, and its weeks so far, each marked on its route, stalled (on the week it happened) or neither, from the week reports.
- *The paper and posters:* the bill keeps a premise feud's tagline (`BillBout.premise`: "Can anyone cut the Giant down to size?", "A and B: who gets the last word?", "Can A get past the old guard?"), shown under the names on the wall poster, the Classic's bill and the handbill. The Courier files a clipping after a premise feud's blowoff (the payoff, or not the ending the crowd came for) and after a stalled week, built by the page from the week's heat events like the TV letters, so the engine's inbox is unchanged.
- *The record book:* a week report keeps its premise lines (`premises`: the pair, the premise, the verdict, whether it opened, and at a blowoff whether it paid off), and an ended feud keeps its premise and whether it paid off (`feudsEnded[].premise`, `paidOff`, archived with the year). The Records gain Premise Feuds: the ones that ended, newest first, each with its premise and whether it paid off as the crowd wanted. Saves check the new fields.
- *Seen in play (browser check 116, sandbox territory 3):* the owner's rebuild of week 1's loop card left the booker's two premise picks unbooked, so they dropped, as I243 meant. The owner's weak-fit Cut Him Down to Size ran on its route for six weeks, was billed on week 4's poster, and then ended in week 7 when the booker's proposals stopped booking it: a feud ends in any week it isn't booked, premise or not. Keeping an owner's premise feud on the booker's cards is left to the owner's plans (Keep it going).
- *Tests:* `premise.test.ts` (web): the booker's words with names and no pronouns, the opening words by level, the tagline and headlines, the marks and their words by level, the desk's merge and its check, a 30-week run's premise lines, ended feuds, clippings and Premise Feuds board, the premise a program opened on, a save carrying the desk and a premise week (and refusing a damaged one), and the bill's tagline. Engine: the assistant books an opening premise feud's other idea when his first would stall it, and nothing else changes. Browser check 116: Premises this week at the Cards; Pairs for a premise; three premises with fits in Book a Feud; a weak fit chosen opens weaker; the bout steps mark route and stall; the week's report; the Feuds tab's weeks; the poster's line.

**I245 (2026-12-05). The 0.38.0 review's fixes (engine 0.41.0).**
- *The held attraction (P1):* Road to December, territory 9, taking every proposal, stopped at week 44: the booker held the touring giant for a big show, leaving seven wrestlers and three bouts where the rules need four, and the tick refused his own cards (`card C44-L is below the minimum at booking (3 < 4)`). The tick counts an attraction in his window as available, so the booker now holds one only while the rest can still make the minimum card (or as many bouts as the whole roster could, on a roster already short); otherwise he spends the date, the attraction with the most dates to spare first. On the card, the attraction line says why on a week that isn't a big show. Every run that played before plays the same: only weeks that used to fail change. Test: territory 9 plays to week 52 under personal deals and the Harbor style, the giant on week 44's loop card.
- *A failed proposal keeps the booking controls:* a proposal that is well formed but breaks a rule is still offered as the week's cards decision with its fault (`fault`), so the owner can build or change the cards; taken as it stands it is refused like any illegal answer. A malformed one (no loop card, a big card on the loop) is still a simulation fault.
- *The Vacant Belt's letter (P2):* it said every big show sold out and the gate slipped each month; across 240 starts the gate fell every month in 235 and all three sold out in 177 (territory 39's January drew 3,319 of 4,000). The letter now gives each Saturday's price, house and gate from the books (each Saturday records its capacity) and a verdict they bear out: territory 39's is that the cuts filled the hall by February, but by March the office was taking less money for it. The New Game blurb no longer promises a slide.
- *The signature matchup at week 14 (P2):* the planning view leaves out a wrestler the booker has no records for, and the authored prospect was first scouted at the first card, so the Championship shortlist had no veteran-and-prospect pairing at the takeover. The start now draws the booker's records for him (`scoutArrival`: his grades, then his pairings, on the belief stream), so new Vacant Belt runs differ from 0.40.0's; the pair panel gives the prospect's gap to 500.
- *Figures at the line (P3):* a goal's figure is rounded unless rounding would show a miss as the number it needed (`belowLine`): 499.6 reads "499.6, 0.4 short of 500", and a gate a few cents short shows its cents. The crowned goal credits a belt that changed hands in the run ("B won it in week 21, after A (week 17)"), and a May gate above March's that still misses reads "The gate recovered to $6,800, $200 short" instead of "the slide went on".
- *A 0.35.0 styled run's crowds on a rebuild (P2):* a styled world whose towns carry no crowd taste started before the Smart grade; `styleChoiceOf` now returns `crowds: 'ordinary'` for it, and `withStyle` then leaves the towns ordinary, so a forced rebuild keeps the rules the run had. Today's runs keep the circuit's crowds.
- *Style advice where the owner acts (P2, in part):* the booker's line is labelled "Why the booker proposed this"; the crowds' line stays in view while the owner builds a card; Easy's crowd line says what the finishes take off the town's demand "before other changes", not its next house; Normal says "Millbrook wants a decisive finish" in place of a letter band; the draw comparison says "this week". A reason beside the assistant's style-driven suggestions is BACKLOG 52, with the reviewer's other suggestions (Develop's second newcomer, Feud-first's measures, the harness on the shipping game, a second circuit, the magazine).


**I246 (2026-12-05). TV Presence and the covered towns' shift (D178, the leverage plan's slice 2a; engine 0.42.0).**
- *The rules:* `world.presence` (version 1), set where the style rules start a Channel 6 or sandbox run (`startChannelSix`, `createDraftWorld`: `presence: true`), and with them the deal's `tv.presence` (each town's exposure, and the recognition and exposure the deal opened with). The page starts new Channel 6 and sandbox runs under them with the style rules, and Replay, Restart from the same draft and rebuilds keep a run's own. A world without them plays byte-for-byte as 0.41.0's; 0.41.0's saves load as they are.
- *TV Presence (sim/presence.ts):* derived, never stored: `0.4 × Look + 0.1 × Talk + 0.5 × camera`, 0–100, the camera term drawn from the wrestler's own keyed stream (`presence`, `v1/<id>`; normal, mean 50, spread 20), +15 under a mask, or an authored `camera` on the wrestler. The week's frozen record carries the roster's Presence (`FrozenWeek.presence`).
- *What it does (sim/tv.ts):* `presenceMult = 0.5 + Presence/100` scales an appearance's recognition (the featured bout's two and the interview's), the interview's sell (the speaker's), and a featured pairing's spent or built effect (the pair's mean). Each episode keeps the Presence it aired with (`bout.presence`, `interview.presence`), so its effects replay from the episode alone. The episode's audience gains `2 × (the faces' mean presenceMult − 1)`.
- *Exposure and the shift:* each covered town's exposure grows on an episode's week by 5% of what's left × its reach and fades 2% a week otherwise (dropped under 0.005, rounded to four places). A pairing's appeal there counts `SHIFT × exposure × (rec_i + rec_j − 2 × the roster's mean recognition there)` on top of its recognition, `SHIFT = 3`, floored as recognition's multiplier was: a redistribution toward the wrestlers the town knows from the set, which leaves an average pair alone. The roster's mean is computed as the week freezes.
- *For the page (2b):* `recognitionSeries` replays a deal's recognition and exposure week by week from its opening record and its episodes (it ends on the deal's own); `presenceRead` is the office's read, a range by appearances (±20, ±12, ±6, exact from the third), centred off the truth by up to half its width on the stream's second draw, with its reason (mask, look, camera, flat, plain); `bookingAppeal` is a wrestler's best main event in a town against his division's active wrestlers, from heat, Star Power, sides and television.
- *Channel 6's crossover:* under the rules the start authors the proven draw (the active roster's top Star Power, camera at most 30) and the overlooked performer (the best Look in the bottom third by Star Power, not the champion, of the draw's division, camera 90), and the scenario names both (`draw`, `breakout`).
- *The booker* keeps his broadcast pick; whether he reads Presence is 2b's call.
- *The page:* the Talent File's scouting estimates gain Presence under the rules, as the office reads it: a letter range, its reason and how far the read has to go.
- *The harness (`sim presence`, docs/PRESENCE-REPORT.md):* 100 Channel 6 runs, three arms (legacy; the rules with the booker's pick; the rules with the overlooked performer interviewed whenever he's on the loop card). Every gate passes: Presence correlates 0.27 with Talk; the booker arm is within 4 points of legacy on renewal, cash and the September house; under the camera arm the overlooked performer is at least as good a booking at home by week 26 in 53% of the runs where both men are still active (24% under the booker); the proven draw stays the better booking in a dark town as often as without the rules (79%). The tuning, and what it changed from the detail pass, is in docs/LEVERAGE-PLAN.md under "What 2a built".
- *Calibration:* the standard calibration has no television, so docs/CALIBRATION-REPORT.md changes only its engine line.
- *Tests (`presence.test.ts`):* Presence's formula, determinism and weights; presenceMult; the read narrowing to exact and holding the truth, and none without the rules; the crossover's authored pair; parity without the rules (no Presence on episodes or the deal); episodes keep their Presence and the series replays to the deal's recognition and exposure; exposure in covered and dark towns, its growth and fade; the sandbox's next deal carrying it; the shift with and without exposure, the average pair unchanged; the roster's mean at the freeze; `bookingAppeal`; `withPresence` on a world with a deal.

**I247 (2026-12-05). TV Presence on the page (D178, the leverage plan's slice 2b; engine unchanged, 0.42.0).**
- *Channel 6's letter (`#intro-presence`):* under the Presence rules it names the proven draw (Star Power, the roster's best) and the overlooked performer (the one nobody books on top), and points to the Talent File, the desk and the Books.
- *The broadcast desk:* the office's read on each speaker's row; the wrestler on the loop card with the best read is always among the speakers ("the best read on the card"); both men's reads on the fold's bout rows; the audience outlook adds `AUDIENCE.presence × (the faces' mean presenceMult − 1)` from the read's middle, not the truth; on Easy, a paragraph on what Presence is.
- *Who a town knows (Books, under the station):* `townSeries` (web/src/presence.ts) from the engine's `recognitionSeries`: up to three wrestlers in a fixed order (Channel 6's draw and overlooked performer while on the roster, then by what the town knows now), a 2px line each, an 8px dot on each week on the air, direct labels at the lines' ends pushed apart, a legend, a hover band per week, the town's exposure in words (`exposureWords`; Easy adds the figure), the weeks as a table. The town is picked from the station's towns (the home town first). Hard reads values in words. The three hues (#245f9e, #c2581f, #1f8a72 on the ledger's #f3ead7) pass the palette validator on all pairs; four did not, so the chart follows three.
- *Who draws where (Books, under the rules):* `townDraws` ranks each town's best main events this week by `bookingAppeal`, one line per pairing; the table gives the top two with the signal and exposure; in Channel 6, `compareDraws` puts the overlooked performer against the proven draw town by town (Normal and Hard in words, Easy the share). The Talent File's scouting gains "the best main event on the roster in …" where he is.
- *The booker doesn't read Presence:* the harness (I246) showed the rules leave his runs where they were and the crossover to the owner's choice; reading it would hand the scenario to the AI. Revisit if playtests show owners never find the overlooked performer.
- *Tests:* `presence.test.ts` (web): the chart's order and length, its last week equal to the deal's recognition and exposure, the weeks on the air, nothing without the rules; the draws ranked from the engine's appeal, one per pairing; the towns where a wrestler is best; the comparison; the words; the reads. Browser check 118: the letter names both men; the Talent File's read; two episodes at the desk with reads on the speakers and the best read listed; the Books' chart (lines, dots, legend, exposure, town picker) and the draws table with one row per town and the crossover.


**I248 (2026-12-05). The payoff check and the pay envelope (D179, the paper plan's slice 1; engine unchanged, 0.42.0).**
- *What:* each wrestler's weekly check and pay envelope, read from the week's ledger as it commits (`web/src/paper.ts`): the guarantee (or the retainer) and a payoff for each night worked, with its day, town and card, summing to what the week paid him to the cent. Numbered from No. 1001 through the run; the save keeps eight weeks and each wrestler's keepsakes (his first main event on a big night, each Classic's payoff, his largest check).
- *Where:* the Roster's Pay/wk opens last week's check and envelope in the folder (`Pay Envelope`), and closing returns to the figure; the Talent File's Pay section holds the latest check and the kept ones; each week's file in the Books lists its pay envelopes.
- *The paper:* a long check on green safety paper (a local trust company, the number, the Saturday's date, his legal name, the amount in words and figures, a memo, a signature over the promotion's name) and a manila envelope in his billed name with the slip. The same paper in either theme; nothing runs off a phone's screen.
- *Tests:* `paper.test.ts` (web): twelve weeks of a run, every check equal to the week's pay for him, the guarantee and one payoff line per night from the ledger, a main event every night, numbers consecutive and never repeated, eight weeks kept, one largest keepsake each, a saved book loading back and junk refused, the keepsake rules, the retainer, the amount in words. Browser check 119: Road to December after a week, the top Pay/wk opens the check (No. 1001 on, figures and words, the slip summing to the total, GUARANTEE and PAYOFF lines, the circuit's week), it fits a phone, closing returns to the figure, the Talent File opens the latest check and keeps the largest, and the week's file lists its envelopes.

**I249 (2026-12-05). This Week as one sheet: the shared rules and the first release (D180, the sheet plan's shared rules and slice 1; engine unchanged, 0.42.0).**
- *The shared rules:* the desk is a section on a rule, not a card: no shadow or rounding, the bar on the page's own ground. One selection treatment: an outline and a left mark on the surface with its check, the planner's pale blue fill gone. Rust is the primary action only: tabs, the current step, badges and the title's glyph are ink; amber marks what needs attention (the guide, the Office's priority line, a pinned plan); ordinary statuses are ink. Working text 14.5px, secondary 12.5–13px, tabular figures in tables. Links underlined in their own colour; the focus ring is the same everywhere. The tabs and the Office → Cards → Run steps are text, with no icons.
- *The results line:* last week above the desk reads as the week's headline (a title or a lost Saturday first, then a sold-out house, then the paper's), "9,135 paid · +$2,357 net" on one line under it, and a row for each loop town under a third full ("Lone Pine · 156 paid · 26% full") with View gate, which opens the results on that night. A broken finish keeps its line.
- *The Office as one sheet:* ticket price, talent and the December budget on one ruled form. The budget is a compact grid, Item / Committed / Change / Effect, with dollar fields in place of the wide zero-filled inputs, and no rail around it.
- *Editable until Run:* the Office's primary is **Review cards**, which commits nothing. On every step after it the Office folds to one line ("$2.00 · no signings · December budget $918") with **Change**, which reopens it as it was set, not as the office suggested. Changing it from the Cards holds the owner's work: the bouts he booked or locked come back where their wrestlers can still work, the booker's are cleared for him to book again for the new office, and the Cards say which. An edited card keeps the owner's changed bouts and takes the booker's new ones for the rest, or is proposed again when the new office changed who can work. The held work is the page's, not the save's: a reload while the Office is reopened brings the Cards back as the booker proposes them.
- *The guide at its controls:* the price lesson heads the Office's sheet; the winner lesson sits above the winner choice and the finish lesson beside the finish comparison; the booking and hand-off steps stay at the head of the desk; the last step is one line under the week's review with Got it and Skip. The outline on the control it's about is amber.
- *The footer:* one primary on the right with **Delegate…** just before it, holding the existing hand-off and play-ahead choices in a panel over the bar (pinned above the bar on a phone). The left side shows only the changes from the office's suggestions ("Your changes: tickets $2.00 (office $1.75)."), plus the answers that commit something whether or not they were changed (the station's offer, a championship announced), and Reset appears only when there's something to reset. Delegate… closes when the step on screen changes (playing ahead moves through weeks without a decision), on Escape (focus back on Delegate…) and on a click outside it, so it never covers the next screen's choices.
- *Tests:* browser check 120: Road to December, territory 1: the Office's grid, empty bar, no icons, no rail, Delegate… closed beside Review cards; a price change brings Reset and the changes line; Review cards folds the Office to its line; a locked main event survives Change (the Office reopened at the owner's price, the week not run) and the Cards say it was kept; Delegate… opens at desktop and phone width with nothing off the screen; the week runs and Escape closes Delegate… and leaves focus on it; the desk opens on the results line. The suite opens Delegate… before using a choice in it, as a player would; check 108 reads the results line's new order; the visual checks (65, the Office's sizes, light and dark) read the new commit note, the budget grid and the one selection treatment; the pay paper's check waits for focus to come back.

**I250 (2026-12-05). Close the small gaps, release 1: links that land, one feud vocabulary, buttons that say what they commit (D181, the finishing plan's release 1; engine unchanged).**
- *Open bout opens the bout record:* a dialog over the results (Bout record). It shows the pairing with their faces, the week and the nights, then your call as the recap put it, its lead in bold ("Your loop main event: Baron Ernst von Kranzler beat The Crimson Defender with a dirty finish on all five nights. Critic 3.5★ average."), the booker's one-night estimate against the critic, and a table of the nights it ran (Night, Paid, Result, Finish, Min, Official at the finale, Critic) with an All nights total. A bout you made no call on gets a Result line instead ("X won dirty on all five nights."). **Back to the results** closes it with focus on the Open bout that opened it. The old scroll-and-flash (`showBout`) is gone. The same record opens from a feud's last result on the Feuds board (Open bout beside "{winner} won, …").
- *A link carries what was meant:* the headliner shortlist's **Lay it out** opens the planner with the pairing, Ends at set to the Lamplight Classic (week 51) when the feud can end there, and the shortlist's best start when that is later than this week ("Starts week N, the shortlist's best start: started sooner, it runs stale by the Classic."); changing a wrestler or the end drops the start. A link from a contract opens that wrestler's file: the Office's deal reminder and its pay-sore line read **Open {name}'s file**, and the Inbox's deal memo carries the same button; each closes back to the link.
- *One feud-timing vocabulary, computed once:* `feudTiming` reads each feud's projected path to the Classic (the same `feudPath` the detail draws) for its next payoff date and its December facts, and every view reads that. **Eligible for a payoff** (old enough: four completed weeks); **Next payoff date · Oct. 25** (the next big show where it can actually end, "this Saturday" when it is); **Eligible by December** / **Not eligible by December**; **Fresh in December** / **Stale by December**. The board's status cell carries the chip and the next payoff date, with a December column; the detail, the Classic strip, Matchups, the bout header and the headliner shortlist use the same words. "Can end", "Ready by December", "Too late for December" and "Stale by then" are gone.
- *The line beside the button:* the Office's bar line is the changes as before → after, then the December money ("Tickets $1.50 → $2.00 · $918 committed to December"; off the budget week, "$X more committed to December" / "$X less for December"), with the station's and the championship's answers after them. Booker finishes card has its line beside it in the bar from the start: "Tex Marsh books all 6." before anything is locked, "Keeps your 1 locked bout. Tex Marsh fills the other 5." after.
- *Not in this release:* opening the bout record from the Books' week report (it still opens the night). Release 2 picks it up with the Books' remembered place.
- *Tests:* browser check 121 plays the acceptance path on Road to December, territory 1. It covers both commit lines, a week run, a reload with Continue landing on the same results stage and week, Open bout's record (the call, the nights, no repeated Result line, Back to the results with focus returned), the board and the detail giving the same next payoff date with none of the old words, and the shortlist's Lay it out landing on the Classic. Check 75 opens a wrestler's file from the Inbox's deal memo and closes back to it. The results check (Open bout) reads the record and its estimate line. The feud checks, check 94 and check 120 read the new words.

**I251 (2026-12-05). The booker lays out a feud: routes, his pick, the premise tiebreak, the spare place, the paper's leads (D182 release 1; engine 0.43.0).**
- *Routes (`ai/route.ts`, read-only, draws nothing):* the planner now walks forward week by week. At each week it takes the booker's two legal ideas for that week (`boutIdeas` on a simulated view: the calendar week, the program so far, the meetings already planned), adds the route's own legal beats and books the best fit. Legal means what the booker would book: a protected star loses clean only at the blowoff, and a Do Business holdout below 40 only loses by DQ. There are three routes:
  - **The heel keeps escaping:** dirty and DQ wins for the heel, never the same way three weeks running, then the face wins clean.
  - **They trade results:** the winner changes every week, and so does the kind of finish, then a clean decider.
  - **The favourite holds on:** clean early and narrowly late, then the challenger wins clean.
  - A route never books a premise's stall (Cut Him Down to Size never lets the underdog win clean before the payoff).
- *The booker's pick (`pickRoute`):*
  - A premise picks its own route: Cut Him Down to Size → escape, The Old Guard → hold, Last Word → trade.
  - A heel and a face: the heel escapes. A heel who is much the bigger draw (Star Power ratio ≤ 0.62) holds the face off instead.
  - Two on the same side: a much bigger favourite holds on; close ones (≥ 0.78) trade.
  - Close calls (the band between, or a heel and a face within 8%) are broken by a keyed stream on the pair in either order plus the decision (`routeDraw`). Reopening, swapping the names or reloading keeps the pick.
- *The planner:*
  - A route row above the weeks: three buttons (the current one pressed, the booker's marked "· booker's pick") and his reason, for example "The booker's pick. The Weasel's the heel and the bigger draw: he keeps escaping until "Steady" Sam Calder wins clean on Oct. 25."
  - Switching re-lays the weeks from now on, keeps the weeks already run, and says "You chose this route. The booker's pick: …".
  - Every beat stays editable, and an edited plan adds "You've changed some weeks from it."
  - The script stores its route (`FeudScript.route`, validated).
  - Ask the booker to lay it out (Book a Feud) uses the same route and adds "Booked every week from now." and his reason.
  - A plan's finale is forecast at its projected heat going in (`scriptedHeatPath`, then the blowoff's stars at that heat), the same input as the shortlist, except on Hard.
- *The premise tiebreak:* among equally good fits (strong, then fair), the booker prefers the premise the promotion is running least: the programs running, plus those he opened earlier that week. Without anything running, the pick is as before. Only worlds under the premise rules are touched, so the calibration report is unchanged apart from its version line. Saves from 0.42.0 load as they are.
- *The shortlist's spare place:* after Best shot at 4★, Hottest going in and Biggest draw (one pairing can take two), a leftover place goes to a credible pairing (not stale, within 0.75★ of the best on Normal) with a reason the others don't have, in this order:
  - **Already hot**: a running feud not picked;
  - **Needs less runway**: a shorter build than every one picked;
  - **Keeps your other feuds intact**: a new pairing that breaks none.
  - Failing all three, it fills by stars as before.
- *The paper's leads (`paperLead` in packages/media):* a big show's main event leads by what happened:
  - **settled**: a blowoff;
  - **caught**: a clean blowoff over someone who had escaped twice or more;
  - **escape**: a dirty or DQ win after the same winner's two escapes, for example "Al Dolan escapes Sid Sabre a third time";
  - **upset**: the smaller name (Star Power before the week ≤ 0.8 × the loser's) beating him for the first time;
  - routine results stay "X beats Y".
  - Three variants each, chosen by the bout's key, so a clipping reads the same after a reload. Each match line carries `upset`, packed in archived weeks as a second bit of the broken flag (older packs read 0 or 1).
- *Measured (`pnpm sim routes --seeds 1-25`, docs/ROUTES-REPORT.md):* 25 matched seeds, three arms: the booker alone, the old planner's layout, and the routes. Results on Road to December:
  - The longest run of the same winner and finish falls from 4.61 (old) to 1.36. Programs with three or more the same fall from 99 to 1 of 121.
  - Different beats per week rise from 0.40 to 0.59.
  - Payoff timing (8.3 weeks), viable headliners (3.1), wins (10/25) and the 4★ blowoff (11/25) are unchanged.
  - 4★ bouts: 222, against 217 for the old layout and 224 for the booker. Sellouts: 258, against 259 and 266.
  - In a stock year, 3+ repeats fall from 778 to 5, 4★ bouts rise from 712 (old) to 744 (the booker alone: 805), and sellouts are 1460 against 1409.
  - Routes laid out: escape 593, hold 427, trade 79.
  - The tiebreak changed no pick in these runs: two premises tied with one already running is rare.
- *Tests:*
  - Engine: route.test.ts has 16 tests: the picks, close calls stable in either order, each route's shape, the protected-star and premise rules, the same layout in either name order, and the tiebreak.
  - Media: five tests for the leads.
  - Web: an upset in a match line, kept through packing; a script's route validated.
  - Browser: check 46 reads the route row, switches it and edits a week. The planner checks and check 86 accept any route's beats, and check 86 reads the booker's route reason.

**I252 (2026-12-05). A town remembers a feud: the repeat cost, shown before it costs (D182 release 2; engine 0.44.0).**
- *The town rules (`rel/towns.ts`, `World.townMemory`):* they start where the style rules start: every New Game, carried from a save like the premise rules. A world without them plays byte-for-byte as 0.43.0's, and 0.43.0's saves load as they are.
  - Each pair keeps, for every town it has worked in the last 8 weeks, the beat that town saw last (`Relationship.townBeats`) and how many of the town's visits in a row it has seen it.
  - A beat is a winner and a kind of finish: clean, or an escape (a dirty win and a DQ are one, so swapping them doesn't dodge it). A draw or no contest is no beat, and clears the town.
  - A visit is the town's last night with the pair that week, in a main event or semi-main. The undercard isn't remembered: the first harness run counted every bout, and nearly all the repeats (and the cost) were the booker's own clean openers, not feuds.
  - **The cost:** a town that sees the same beat again takes REPEAT_BEAT 0.03 off the pair's heat exponent for each earlier time in a row (the second time 1×, the third 2×), with the exponent kept at 0 or above. The heat event carries `townRepeats` and `townCost`. Registry entry `rel.heat.town_repeat`.
  - **Resets:** an interview between them in that town (it clears the town first, so a bout on the same card counts as new), or a different result. A blowoff costs nothing and every town forgets the pair.
- *The booker's routes under the rules:* a beat's score drops TOWN_REPEAT_PENALTY 0.35 for each week past the second that the pair has already shown it, so he varies a third escape in a row. A penalty from the second week cost the routes 12% of their 4★ bouts in a stock year for a cost that small, and was cut back.
- *On the page:*
  - The planner's strip marks a week whose towns would see the beat again ("Seen before in Millbrook", or "every town"), walked forward from what the towns remember now. The opened week says it in full: "Millbrook has seen this escape twice: Millbrook's had enough of this finish, and seeing it a third time costs the feud 0.06 heat. A different winner or finish resets it, and so does an interview between them on the same card." The Ask the booker preview's strip carries the same mark.
  - The bout editor says the same under the booker's forecast, for a main event or semi-main with its winner and finish set, unless an interview between them is on the card.
  - Hard drops the heat figure.
- *Tuned (`pnpm sim towns --seeds 1-25`, docs/TOWNS-REPORT.md):* 25 matched seeds, the three layouts of `sim routes`, each without the rules and with them.
  - **The booker's own play barely moves:** 4★ bouts 224 → 221 on Road to December and 805 → 799 in a stock year, sellouts 266 → 266 and 1451 → 1447.
  - **The old layout pays the most:** 281 repeated visits in a stock year (8.43 of heat exponent across the 25 runs), against 192 for the routes (5.76) and 97 for the booker (2.91). On Road: 52, 41 and 21.
  - Doubling REPEAT_BEAT to 0.06 hurt the routes (4★ 733 → 721) more than the old layout (704 → 701), so it stays at 0.03.
  - Payoff timing, wins (10/25), the house and cash goals and median cash don't move.
- *Tests:*
  - Engine: towns.test.ts has 11 tests: a beat, the counts, a different result and a draw, each town's own visit, the promo reset and the blowoff, featured bouts only and forgetting, `wouldSee`, the escape route under the rules, and the tick's record with and without the rules.
  - Web: towns.test.ts has 12 tests: the bout's repeats and their words, the planner's weeks walked forward, and every scenario starting under the rules when asked.
  - Browser: check 46 sets a planned week to the week before's beat and reads its strip mark and the opened week's line.

**I253 (2026-12-05). Ring styles that fit: a phase, with cooperation and time, named in the forecast (D182 release 3; engine 0.45.0).**
- *The style rules for the ring (`match/fit.ts`, `World.styleFit`):* they start where the style rules start: every New Game, carried from a save like the town rules. A world without them plays byte-for-byte as 0.44.0's, and 0.44.0's saves load as they are.
  - A wrestler's ring style is his program's (`ringStyleOf`: the same keyed stream as his profile, so the card the owner reads and the match agree). The week's frozen record carries each roster wrestler's style.
  - **Three pairs fit, each in one phase:** Brawler and Technical, the heat (the brawler gives the technician something to sell); Technical and Aerial, the comeback (the technician makes the flyer's comeback land); Power and Aerial, the finish (power against speed). No pair fits in two phases, and no style fits everyone, so there is no best pairing to memorise.
  - **The size:** the fitting phase's quality takes 1 + STYLE_FIT_SHARE / w_k, with STYLE_FIT_SHARE 0.05: 5% of the match's quality whichever phase it is (the heat's and comeback's weight is 0.25, the finish's 0.40). Only if both wrestlers cooperate in that phase, and scaled by the bout's length: nothing at 6 minutes or less, all of it from 14. No draws are added. A match records the fit's phase and factor (`MatchOutcome.fit`, and the match_result event). Registry entry `match.style_fit`.
  - **The booker:** his view carries each wrestler's style, and his forecast expects the fit at 0.9 of it (FIT_COOPERATE: the chance both work it together). His pairings don't chase it: on Road to December the same bouts are fitted with the rules and without them.
- *On the page:*
  - The bout editor's forecast names it under the booker's line, with what the length gives it: "Their styles fit: The Phantom Terror's power against "Flash" Earl Radford's speed should make the finish a moment; there's time for it." At 6 minutes or less it says the length gives it no room; below 14, that it needs 14 minutes to land fully.
  - The finish step carries it "whichever finish you choose, if they both work it together": the fit is the phase's, not the finish type's.
  - Book a Feud's pairing read counts it among what makes the pairing. The words carry no numbers, so Hard shows them too.
- *Measured (`pnpm sim stylefit --seeds 1-25`, docs/STYLEFIT-REPORT.md):* 25 matched seeds, the booker's own play, without the rules and with them.
  - **A fraction of a star:** a full-length fitted bout gains 0.09–0.10★ on Road to December (0.04–0.09★ in a stock year, by phase), a part-length one 0.04–0.15★ on Road (in a stock year −0.04 to +0.06★: the comeback's part-length bouts aren't the same bouts in both arms there), a short one nothing. The fit lands in 88–89% of fitted bouts (the finish always: both always work it).
  - **The whole:** mean stars 2.355 → 2.369 on Road, 4★ bouts 224 → 250, sellouts 266 → 268, wins 10/25 → 11/25, median cash unchanged; in a stock year 4★ bouts 805 → 822, sellouts 1451 → 1428, median cash $146,760 → $148,508.
- *Tests:*
  - Engine: fit.test.ts has 8 tests: the table in either order, the factor and the length, `ringStyleOf` against the profile, a first week's matches with and without the rules (only fitted bouts move), the forecast at 18 and 6 minutes, and nothing reading a style without the rules.
  - Web: fit.test.ts has 11 tests: the words for each phase and either order, no fit, the length's words, and every scenario starting under the rules when asked.
  - Browser: check 122 reads the forecast's line at 6 and 18 minutes and the finish step's note on a fresh Road run, and neither on a pair that doesn't fit.
  - Check 116 (feud premises) now asks only that the premise's first week, the one booked there, is on its route: with the fits, the booker's third week in that sandbox neither keeps nor stalls it, which he's free to do.

**I254 (2026-12-05). The interaction map: declared beside the registry, measured against the booker (D182; no engine change).**
- *The map (`registry/interactions.ts`, generated as docs/INTERACTIONS.md by `pnpm gen:docs`):* 102 variables, each held by a wrestler, a pair, a town, the promotion, the staff, a booking or a night, and marked public, estimated, hidden, chosen or a result.
  - **The links:** every registry entry that relates variables (71; the other 15 are machinery: scales, noise, generation, definitions), and 21 mechanisms outside the registry, each named by an engine export (the booker's judgment and length, the philosophies' close calls, premises, the attraction, town memory, ring styles, stipulations, Presence and television, the smart crowd, retirement).
  - **For each variable:** what it changes directly, everything it reaches through other systems by the shortest chain, and how it reaches a booking: the booker reads it, or the chain to the nearest thing he reads, or never.
  - **Kept true by a test:** every registry entry is declared exactly once; each read names an input the entry takes (from its boundary cases); each mechanism names a real export; no variable is left unconnected. `check:docs` keeps the page current.
- *What the map shows:* the booker books from 20 things (his estimates of the grades, Star Power, Do Business, career matches, the side and a turn's share, availability, weight, an attraction, the heat Base and exponent, the program's weeks, the last meetings, the roster, the two philosophies, two of his own grades, and the slot and the card). 30 public things reach him only through other records, a week or more later: among them a wrestler's ring style, what a town saw last, buzz, a smart crowd, recognition and Presence. Nothing reaches no booking at all.
- *Measured (`pnpm sim map --seeds 1-25`, docs/MAP-REPORT.md):* each week the booker books again on a copy of his view with one thing changed, from the same random draws; a size is a share of that week's spread across the roster.
  - **The heat decides his main event:** one spread of a pair's heat exponent or Base gives the headline card a different main event in at least half the weeks (82% at twice the spread, lowering the main event's pair), on Road to December and in a stock year.
  - **A turn** of a main eventer changes it in about a third of the weeks (31% and 36%).
  - **His grade estimates barely move the main event** once programs run (at most 15–37% at twice the spread), but Storytelling decides its details: lowered by twice the spread, the main event keeps its pairing with a different winner, finish or length in 60–69% of weeks; Physicality in 26% (the length).
  - **Star Power, Do Business and career matches never change it** (0% at twice the spread): he ranks bouts by estimated quality, sides and heat; Star Power sells tickets (`econ.appeal`) and protects a star's result, but doesn't headline anyone. Career matches only count under a roster philosophy, and Mixed is the default.
- *No engine change:* the map is declarations and a harness, with its own entry point (`@payoff/engine/interactions`) so the page's bundle doesn't carry it; `RETIREMENT_THRESHOLD` is exported so the map can name it. Every run is as 0.45.0's.
- *Tests:* engine interactions.test.ts has 9 tests: the declarations (no unknown variables, every registry entry declared once, reads by real inputs, real exports, nothing unconnected), the map on a small set of links (direct effects, shortest chains, the three ways to a booking), the real declarations' paths, and the page.

**I255 (2026-12-05). This Week's editing pass: facts in the interface, judgment in voices, mechanics on demand (D183; page only).**
- *The crowds:* `crowdLine` split in two (packages/web/src/styles.ts): `crowdSay`, the booker's phrase for a town, and `crowdLine`, the figures for the Crowd forecast details (Easy the grade and the demand change against an ordinary town; Normal a word once read; Hard none). `crowdHeard` keeps Normal's rule that a town is read before he speaks for it. One note joins the week's towns.
- *The card's head:* the minutes and promos on one line with the loop's expected crowd (`cardCrowd`'s short form); Forecast details holds the minutes in the ring and to spare, the star forecast, the crowd line with its basis and the promos. A details box stays as the player left it across renders (`detailsBox`, not saved).
- *The rows:* the star range alone (`starRangeShort`); Easy's precise forecast in the bout's Edit panel, kept current as minutes change. `reasonAdds` (packages/web/src/ideas.ts) decides whether a reason says more than the booking.
- *Cut:* the week's two-ways line, the empty planned-ends line, the running-order instruction; the bar's card status shows only problems. The office's commit line on the cards names only changes (`runsWith`), the price as before → after.
- *Tests:* web styles.test.ts (the note, the figures, the levels) and a new ideas.test.ts (`reasonAdds`); browser checks updated where they read the old lines (the time line, the crowd lines, the office's commit line, the bout reasons, the hand-off line).

**I256 (2026-12-05). Channel 6's numbers: one renewal count, Saturday's ceiling (D184 items 1–2).**
- *The count:* `renewalCount(tv, now)` (engine sim/tv.ts): the judged weeks (the last JUDGED_EPISODES to the pilot's decision or a season's end), the episodes among them aired so far and their average, the earlier ones as auditions, and the average the rest need. No simulation change: the station's verdict still averages the last six episodes it judges, which are the same six at the decision.
- *The page:* `renewalLine` gives the one line ("5 of 6 counted · 20.86 average · 18.70 needed tonight", with "out of reach" or "only a collapse misses it"); the Office's goal, the station's line, the Books and the desk's need all use it. The Books' judged table holds only the counted weeks, with Auditions (not counted) beside it.
- *The ceiling:* `gateGoalLine` in the big show's week (Channel 6's September show, the Vacant Belt's May Saturday): the hall's capacity times the chosen price against the target, and the paid house it needs; red when a sellout falls short.
- *A prepared position:* c6-w38, September's big show at the Office, for playtests of the price.
- *Tests:* engine tv.test.ts (the count: auditions apart, all six to come before judging, nothing once decided); browser check 107b (one count on the desk, the Office and the Books at c6-w26; the ceiling at both ends of the price list at c6-w38); check 101 samples the count at its stops.

**I257 (2026-12-05). The station's letters speak the renewal count (D184, after I256).**
- *The verdict:* `stationVerdict(tv, week, kind)` (engine sim/tv.ts) judges on `renewalCount`'s weeks. A renewal averages the judged weeks (21–26 for Channel 6's pilot; a season's last six in the sandbox); the halfway review averages the judged weeks aired so far, or, when none has (as at Channel 6's week 20), the auditions. The review records `first`, `by` and `counted`. The renewal's score is unchanged whenever every judged week airs; the review's is now the auditions' average, not the last six aired.
- *The letters:* the offer names the first judged week and calls the episodes before it auditions; the halfway review says the auditions don't count and names weeks 21–26 with their dates; the renewal names the weeks it judged. The finale's goal reads "over weeks 21–26". Older saves' reviews, without the weeks, keep the old wording.
- *Tests:* web report.test.ts (the review's average is the auditions', the renewal's is weeks 21–26's); browser check 101 (the review letter's wording, the finale's weeks).

**I258 (2026-12-05). Two office numbers (D185 item 5).**
- *The pilot's money:* `pilotMoney` (web main.ts) puts the sign in words: "Pilot costs us $200 a week · $2,600 over 13 weeks" (or "pays us", or "breaks even"), on the offer's note and the Office's terms ("The whole pilot 13 episodes. Pilot costs us … ($600 production less the $400 pilot fee)").
- *The ask's points:* `offerablePoints` (engine econ/payroll.ts) is the hundredth the page shows and the field takes. `counterProblem` calls a counter above the ask only when its points are above his exact points and above them at the hundredth; `counterPoints` signs a counter at his exact points when it offers them as shown. The page's points use it (`pointsText`, the field's top). No simulation change: the AI owner counters under the ask.
- *Tests:* engine payroll.test.ts (1.716 shown as 1.72, a counter at 1.72 valid and signed at 1.716, 1.73 above; an ask that rounds down); browser check 74 (the shown points in the field read as an offer), 103 and 105 (the pilot's line).

**I259 (2026-12-05). Saturday's price beside its target, the road at its last visit (D186 item 2).**
- *The ladder:* `gateGoalLine` (web main.ts) adds the first three prices that make the big show's target, with the paid house each needs, under the ceiling at the chosen price (`#price-ladder`).
- *The road:* `roadLastVisits` puts this week's loop towns at their last visit beside the price, every week: crowd of capacity, the price paid and the week (`#price-road`), from the reports the results already read (`lastVisit`, `visitPrice`).
- *Tests:* browser check 107b (at c6-w38: the ladder exactly, and the road's last visits).

**I260 (2026-12-06). The settled rules, step 1: the booker remembers what a payoff settled (D187), off in every game.**
`rel/settled.ts`: `World.settledMemory` (`withSettledMemory`, version 1, with `cost` and `weeks` overrides for `sim settled`'s arms only); `Relationship.settled` (week, winner, champion that night), written by the tick at a clean blowoff, cleared by a disputed one and when it runs its course; `BookerPair.settledCost` in both booker views; `greedyBooker` multiplies the pair's value by (1 − cost) after the forecast draws. `createDraftWorld` takes `settledMemory`; nothing turns it on, so no world, hash or page changes. `sim settled` measures blowoffs, returns, featured rematches and the title's spread across arms (docs/SETTLED-PLAN.md has the table). Tests: `test/settled.test.ts`.

**I261 (2026-12-06). The crowd remembers what a payoff settled (D188), on in new sandbox runs; engine 0.46.0.**
- *Engine:* `FrozenRelationship.settled` carries the week's share (`settledShare` in the tick, the same `settledCost` the booker's view reads, from the champion after any vacancy that week); `cardAppeals` multiplies a pair's appeal by (1 − share); `boutAppeal` (the booker's forecast) by the same; `greedyBooker` through `settledValue`. `SettledRules.booker: false` (for `sim settled`'s crowd-alone arms only) leaves the booker's choices alone. Scenario starts and `createDraftWorld` take `settledMemory`. A world without the rules plays byte-for-byte as 0.45.0's, so the stock world's calibration report is unchanged (its header moved to 0.46.0).
- *Page:* New Game's sandbox starts under the settled rules (`STYLE_ON`, inherited by a replay); the authored scenarios don't pass them yet. A save carrying rules this version doesn't know is refused as for the others (`settledKnown`). 0.45.0's saves load as they are (`COMPATIBLE_ENGINES`). The bout editor's `#bout-settled` line and Book a Feud's limit (`settledWords`).
- *Measured:* `sim settled` compares today, the crowd alone and the crowd with the booker at several shares, and plays each authored scenario without and with the rules (docs/SETTLED-PLAN.md).
- *Registry:* `p.settled` and three links under the `settled` rules (`settlementOf`, `settledCost`, `settledValue`), docs/INTERACTIONS.md regenerated.
- *Tests:* `test/settled.test.ts` (the forecast's share, the booker giving up the main event to the next pairing); browser check 123 (a new sandbox run played to its first clean blowoff: the settled pair's bout says what was settled and what reopens it).

**I262 (2026-12-06). New Game: the level and Start, Customize, Random territory (D189).**
- *Page:* `setupScreen` keeps the Difficulty row in view, then a territory row (`#random-territory`, and `#territory-choice` shown only when a territory other than the challenge's is chosen), then `details#customize` (summary "Customize", kept open through redraws by `setup.open`) holding `styleSetting`, `#guide-on` and the `#seed` field. `setup.rolled` remembers the territory the dice picked so the line can say so. Start keeps its place beside the strip (the low bar on phones). A `shuffle` icon.
- *Tests:* browser check 124 (before Customize opens only the level, Random territory and Start are visible; a random territory is named, focus stays on the button, Customize shows the rest, and the run starts on that territory). The checks that set a territory or a philosophy open Customize instead of Advanced setup.

**I263 (2026-12-06). This Week's cards as a running order (D191).**
- *Page:* on the Cards decision `desk()` draws a `.show-head` (circuit, `weekSpan`) and `showLine()` (the Office line, `#change-office`, and the priority's `short` words, `#priority-go`) in place of the office fold and priority panel. The card editor bills the main row (`.bout.main`, display face, `#book-main` with `data-row` on loop weeks), shows each bout's story and promo (`#<card>-promo-<segment>`, loose promos after the rows), and keeps the booker's crowd note (`#booker-crowds`) on its bout. Forecast details hold the style call, the ring, the forecast, the crowd figures (`#crowd-call`), and the per-bout list (`#<card>-bout-forecasts`). The bar's `moreMenu` (`details#cards-more`) holds Review changes and Restore the booker's card; `@media (max-height: 520px)` hides the receipt. The build receipt says "Six bouts set" (with whose, when the player booked some).
- *Tests:* browser check 125 (1280×720, The Vacant Belt on Easy: the head, the line, the billed main event, five or more bouts above the bar, the forecast inside details, one primary, More… holding the two actions). The suite opens More… before Review changes or Restore wherever a check uses them.

**I264 (2026-12-06). The roster draft survives a refresh; saves say where they resume; exports carry the save's name; Change (D193).**
- *Page:* `keepDraft` writes the draft (territory, pool recipe, picks, sort, rules, and the setup it was opened with) to `payoff-roster-draft` on every pick, sort, Booker's picks and Clear; `resumeDraft` rebuilds the pool from the territory and recipe and restores the picks; the run starting, or Back, removes it. The title screen's `#resume-draft` is the primary action when there is no game to continue. Playtest builds don't keep it.
- *Saves:* `saveInfo`'s stage past the Office reads the saved build: the card, how many bouts are locked, and the bout being edited or picked; "Office done" remains when nothing is being built.
- *Export:* `fileName` and Save As's Export put the save's name first.
- *Change:* the running order's Edit buttons and their labels say Change; "clear or change it first"; "Your change has a problem".
- *Tests:* `test/save.test.ts` (the resume stage on the loop and on Saturday); browser check 126 (a draft of 13 with $5,000 left survives a refresh and resumes as it was; starting the run clears it); check 48's export is named for its save.

**I265 (2026-12-06). Picture cards, first pass (D194).**
- *Record:* `cards.ts` holds the pure card (`PictureCard`: number, series, the Saturday's week, date, hall and town, the name, the line under it, billed hometown, height, weight, a two-sentence pitch and the portrait's options, all as of that week) and the printer's rules: `openingSeries` (the first Saturday's six: the card's names from the main event down, topped up by Star Power, no one twice; nothing once a card exists) and `championCard` (once a reign, numbered on). `validCard` checks each card a save brings; a damaged one is left out. The save keeps `cards`.
- *Issue:* as a Saturday's week commits, beside its bill (`issueCards`): the opening series at the first Saturday, then a champion's card at the first Saturday of a reign that began once the series was running. Nothing reprints: a later turn, name or birthday changes only the cards issued after it.
- *Paper:* the front (`cardFrontSvg`, 128×176) is the portrait in the series' ink on cream under a coarse screen, a number in the corner, the ring name fitted to the width and the line under it; a champion's card adds the belt across the shoulders, CHAMPION and the title. The back, in the promotion's voice: the masthead and number, the name and line, the billing, the pitch, the issue and series, and the run's sponsor ("Compliments of …").
- *Page:* the Show File gains a Picture cards tab for a Saturday that issued cards (each front turns over to its back); the wrestler's file lists his printings; the Books' Records end with the printer's checklist, by number, each linking to the Saturday's cards.
- *Tests:* `test/cards.test.ts` (the opening six in billing order, one champion's card a reign, the earlier printing unchanged, damaged cards dropped, the front's escaped name); browser check 127 (Road's first Saturday issues six cards, the main event's pair first; the checklist, the Show File's tab and back, and the wrestler's printing).

**I266 (2026-12-06). Three Saturdays, step 1: the engine (D192); engine 0.47.0.**
- *Added Saturdays:* `world.saturdays` (a week and a town index). On a week without a big show one is a big card in that town, taking its loop night; on a monthly big-show week it is that month's show moved to its town (the designer: "Replace that month's show is fine"); the tentpole never moves. The calendar, the booker's view, his forecasts and the broadcast protection all read the same calendar (`calendarOf`).
- *The visiting star:* an attraction may carry his own lift (`appeal`) and terms (`deal`: a guarantee plus a share of the Saturday's gate above a line), paid once a week he works, from the Saturday on a Saturday week, as `attraction_fee` in place of a payoff, guarantee or retainer.
- *His manager:* a finish that isn't his win, a DQ or a draw needs a loss agreed for that week (`lossAgreed`), checked when the cards lock (`managerProblems`); on a Saturday week he works the Saturday only (he is in for his dates, not the loop: an engine call the plan left open, so his fee and his record follow the Saturdays); he never wrestles for the belt (answer 5); there is no refusal roll for him. The booker keeps all of it: his ideas swap a loss to a win (`why.manager`, worded on the page), and his loop opponent meets the best man left off the card.
- *The owner's word* (`OwnerDecisions.visitor`, so saves and replays carry it): move a later date to another town; take the manager's one counteroffer before the first date; ask once for a loss to a local at this week's date, answered by `managerAnswer` from the local's first match with him (its house and stars, kept on his record as `met`): only the last date, only a local who drew well and had a good match, for a fee paid with his terms; otherwise a refusal with its reason. A `visitor` event records each for the office.
- *The scenario:* `startThreeSaturdays` plays Harbor City (with a belt from week 1) on the AI to the takeover before week 23, keeps the champion, squares the contracts, authors the face prospect (The Vacant Belt's recipe) and the visiting star (`authorVisitor`, his own keyed stream: Star Power 1.35× the roster's best, heel or face by the seed, Look A−, Ring and Talk the roster's third best), and schedules his dates (weeks 25–27; June's show is the first) and the Saturday after (28), all in Harbor City until moved. `judgeThreeSaturdays` names the endings met, met first (money: his dates' net after his cut from the books, `visitorDates`; a local star: the final headliner's Star Power and house; a town: a date in Millbrook and the final Saturday there); won with one or more.
- *Provisional:* the terms, his lift, the manager's bars and the endings' bars wait on `sim saturdays` (step 2). Played on the AI over five seeds, Harbor City sells out every Saturday at its price with or without him, the accountant's warning.
- *Unchanged:* no existing run carries any of it; every earlier run plays byte-for-byte as 0.46.0's (`sim run` on seeds 1–4 for six years matches main's row for row, so the calibration report changes only its identity line), and 0.46.0's saves load as they are.
- *Tests:* `test/saturdays.test.ts` (the calendar, the fee once a date from the Saturday's gate, the manager's answers and card rules, the booker's protection with the roster's best and worst as the visitor, the owner's three choices through the tick); `test/attraction.test.ts` (his own lift); `test/three-saturdays.test.ts` (the takeover, the same territory for a seed, his dates and the judge, Millbrook's ending).

**I267 (2026-12-06). Three Saturdays, step 2: the harness, his terms and the bars (D192); engine 0.48.0.**
- *The harness:* `pnpm sim saturdays --seeds 1-25` (packages/cli/src/saturdays-harness.ts) plays each seed's start under fixed choices: the baseline without his dates, the office, cashing in at four prices with and without the counteroffer, the prospect against him with and without the loss asked for, and the final Saturday in Millbrook with none or one of his dates there. The findings and the grids are in `docs/SATURDAYS-REPORT.md`.
- *His terms and lift:* Harbor City sells out at the takeover's price without him, and the office keeps 39 cents of each extra gate dollar after the payoffs and the rent, so the provisional terms lost money at every price. Shipped: $1,000 plus 15% of each gate over $7,000 (a full house at the old price), the counter $250 plus 30%, his lift 1.5. Without a raised price he costs the office money on every seed.
- *A visiting star's date leaves its town talking* (engine): buzz of `VISIT_BUZZ` (0.3) × the house's occupancy in the town he works, added like the event budget's build-week buzz and fading with it. A town's own buzz barely moves on a sold-out night with a poor match, so without it his Millbrook date built nothing for the return visit. Only a visitor with terms carries it.
- *The endings:* money is his dates' net against a line the scenario records at the takeover (three full Harbor City Saturdays at the takeover's price, after the payoffs and the rent), $2,000 over it; the star ending is a local in the final main event who faced him on one of his dates, +10 Star Power on the takeover (the scenario records the roster's), before 3,000, because the office's champion met an absolute bar without trying; the town ending is Millbrook's house, 2,100. The manager's bar on the first meeting is 1.6★ for a $500 fee. The harness starts the scenario under the rules New Game starts it with (Harbor City's style, the premise, town, ring-style and settled rules).
- *Each approach wins on some seeds* (25 seeds): money 52% at $3.50 (48% at $4.00) and never without a raise; a local star 48% asking for the loss, 16% without, 4% for the office; a town 44% with the last date in Millbrook, 24% with the first, none without one. The decision after the first Saturday (the loss, the date's town) changes the outcome.
- *Unchanged:* no run without a visiting star with terms carries any of it; `sim run` on seeds 1–4 for six years matches main's row for row (the calibration report changes only its identity line), and 0.47.0's saves load as they are.
- *Tests:* `test/three-saturdays.test.ts` (the line and the takeover's Star Power, the money ending against the line, the star ending's headliner faced him, Millbrook's buzz after his date there); `packages/cli/test/saturdays-harness.test.ts` (the same run twice, the baseline without his dates, his cut, the loss asked for, the final Saturday moved).

**I268 (2026-12-06). Three Saturdays, step 3: the page (D192); no engine change.**
- *New Game* lists Three Saturdays after the Vacant Belt: June and July, year one, Harbor City's philosophy to start, the four victory lines. No first-week guide: it opens at week 23 on a running territory.
- *The takeover* is the manager's wire (set like a telegram), his terms in a sentence, the three endings with their bars, and three voices: the accountant on the line his dates have to beat (three full houses at today's price after the payoffs and the rent), the booker naming the prospect, the champion on the belt. The goals panel keeps each ending's standing (his dates' net against the line so far, the faced man with the largest gain, a date and the final Saturday in Millbrook); the masthead counts to his next date, then to the Saturday after.
- *The Office* has a section for him while he's on the roster: his terms and what a full Harbor City house at the chosen price pays him; the counteroffer as a checkbox until his first date; a town for each later Saturday, his dates and the one after; and on his last date, the locals who faced him with their first match's house and stars beside the manager's terms, to ask one. The answer is the engine's (`managerAnswer`), worked out from the same record, and the Cards say it before the booking: agreed, with the fee, or no, with the reason. The commit line, the folded office and the receipt name each move; Change reopens the Office as it was set. Play ahead stops at his dates and the Saturday after.
- *The cards* bill him "In person", with his own lift (not the touring giant's), his cut and his manager's rule; a card the manager won't allow is refused with the reason in a sentence, without the bout's id. The Feuds tab shows him in person: his dates and towns (this week's moves included), then each local who faced him with that first match's house, stars and Star Power since the takeover.
- *The results* say each move, the counter taken and the manager's answer, then his date: the house, the gate, his cut and what the office netted. *The finale* heads with what he left behind, his dates by the books (town, house, gate, cut, net), the Saturday after and the three goals.
- *Tests:* `test/saturdays.test.ts` (the ask only from what changes, Change, the counter and the loss windows, the manager's answer and refusal, the results' lines); the registry test; the browser suite's check 128 plays a run on the booker's cards to the finale (the moves, the counter, the loss asked and answered, his card line and results, the finale's books).

**I269 (2026-12-06). Three Saturdays, step 4: the paper and cards (D192, D194); no engine change.**
- *The accountant's settlement:* the Show File of each of his dates has a slip beside the box office: the gate and the concessions in; the boys' payoff, the rent, his guarantee, his share (15% of the gate over $7,000, or "the gate didn't pass $7,000") and the manager's fee for the finish out; what the office kept, the same sum the engine nets. The finale's table of his dates is headed as the accountant's settlement, with a total row for his run.
- *The Courier:* the clipping on his dates adds a line under the headline ("Jack Vane drew 4,000 to Harbor City, the second of his three Saturdays here."), and on the first Saturday after he left, the house without him against his average; the finale prints that line.
- *The picture cards:* a guest card for him at his first Saturday (a GUEST ribbon across the portrait's corner, "Guest Star" under the name), never a place in the opening series; and the local who faced him and headlines the first Saturday after he left gets his next card, its pitch opening "Stood in with Jack Vane twice this summer." Each is issued once; earlier printings stay as they were. When a champion's card and his guest card come out the same night, the note at the door names both.
- *Tests:* `test/saturdays.test.ts` (the settlement's rows and sum, the gate under the line, the fee for the finish, the Courier's two lines); `test/cards.test.ts` (one guest card, the next card's pitch and number, the earlier card unchanged, a saved guest card read back); the browser suite's check 128 opens his first date's Show File (the settlement's rows, the Courier's line, one guest card named at the door) and reads the finale's settlement total and Courier line.

**I270 (2026-12-06). Three Saturdays, step 5: the acceptance run (D192); no engine change.**
- *Each approach to its ending in the browser:* on territory 2, where `sim saturdays` wins all three, the browser suite's check 129 plays each approach through the page and reaches its own ending and no other. Money: $3.50 on his three dates and back to the takeover's $1.75 after; his dates net +$2,526 over the line. A local star: Calder against him on each date (he wins dirty, Calder by DQ, then clean with the loss asked and agreed), and Calder over the champion on the Saturday after; +12 Star Power before 4,000. A town: his last date and the Saturday after in Millbrook; 2,500 there. Each matches the harness's result for the same choices.
- *Found by the run, fixed:* the Office's price menu offered four steps either way of the current price, so from the takeover's $1.75 the harness's cash-in prices ($3.00–$4.00) took two visits, and after his dates a $3.50 price couldn't come back to $1.75 in one. In Three Saturdays the menu now offers every price from the floor to $4.00; other scenarios keep the four steps.
- *Not read in the browser:* the local's next card (the local who faced him headlining the Saturday after) is covered by unit tests only.

**I271 (2026-12-06). Signature moves, step 1: the engine (D196; engine 0.49.0).**
- *The rules:* a world carries the move rules (`world.moves`, `withMoves`) or doesn't. Without them nothing is read, no draw is made, and every run plays byte-for-byte as 0.48.0's; no scenario starts under them yet (the page step decides where they start).
- *The move:* fourteen from the period's reports, each a hold, a throw, a strike or a high-flying move (`MOVES`). Stan's two suggestions suit the wrestler's ring style (a technician's hold, a strong man's throw, a brawler's strike, a flier's dropkick; an all-rounder any of the first three), drawn from a stream keyed by his ID, so they never move another draw. The first week the rules see a man he takes up the first suggestion. Its reliability runs from 0.3 for a green man to 0.85 for one of 1,000 career matches; a veteran's move is known in every town of the territory at 0.6 times his experience. The owner may switch him to the other suggestion (`OwnerDecisions.moves`): it starts over with half his experience, and no town knows it.
- *A bout:* the owner's call on each man's move (`MatchBooking.moves`: try or save), else the booker's routine: try a move the town doesn't know as a finish, and save a known finish (reliability 0.7, the town's recognition 0.5) unless its man is booked to win clean, so the town never sees it hit without finishing. A hit is drawn from a stream keyed by the week, night, bout and man, at reliability × the setup (the opponent's Talk and the bout's length). A hit lifts the match and his own performance by 6% × the town's recognition × how much the opponent matters (half to all, by their Star Power); a miss costs 1.5%; a saved move nothing.
- *What a bout teaches:* every try makes it surer (4% of the gap to 1 at a full setup). A hit teaches the town (12% of the gap, half that on the undercard). A known finish that hits without the deciding fall loses 8% of the town's belief. A deciding fall is a clean win by the man who hit his move. A blowoff won that way lifts the winner's Star Power transfer by 15% × the town's recognition.
- *The record:* each match's result lists the moves tried (the move, the hit, the deciding fall), which the crowd saw; a town catching on (0.25) or coming to know a move (0.5) is a `move_town` event the road reports to the office; a switch is a `move_change`. The registry has the hit chance, the lift and the growth; the interaction map has them and the three mechanisms around them (Stan's suggestions, the routine, the payoff).
- *Measured first:* in the stock world a veteran's career runs to thousands of matches, so the veteran mark is 1,000 (a first draft of 300 made everyone a veteran with a finish, and the routine then kept nearly every move out of sight).
- *Numbers to tune:* every rate is a named constant in `sim/moves.ts`; `sim moves` (step 2) sets them.
- *Tests:* `test/moves.test.ts` (the suggestions by style, the veteran's and the green man's move, the switch, the setup and hit chance, the lift, the routine, growth and spoil, the road's crossings; the week without the rules unchanged, the week with them: every man a move, the tries recorded, the stars lifted only where a move was tried, deterministic; the owner's switch and calls, and what's refused).

**I272 (2026-12-06). Signature moves, step 2: `sim moves` sets the lift (D196; engine 0.49.0).**
- *The harness:* `pnpm sim moves --seeds 1-25` (packages/cli/src/moves-harness.ts; docs/MOVES-REPORT.md). Each seed plays Road to December and a stock year twice from the same start, the booker booking every card, without the move rules and with them. A bout is matched when the same two men meet on the same night in both arms; its stars are compared by what the move did in it with the rules. The first draft compared bouts with a hit against bouts without a try, which mostly measured who gets to try (the undercard), not what the move did.
- *The lift, 0.06 → 0.08 (`MOVE_POP`):* a move the town knows, hit against a man who matters, lifts the bout ×1.08, a cage's lift (no DQ is ×1.06). A matched bout with a hit gains 0.056★ on Road and 0.055★ in a stock year; a miss costs 0.02–0.03★; a bout with no try is unchanged. Ring styles that fit gain 0.04–0.10★ on a fitted bout (I253), so a developed move is worth about what a good booking choice is, as the plan asked.
- *Growth stays as built:* a prospect with some matches (1–249) who works goes from 0.40 reliability to about 0.80 in 8 weeks; his first town comes to know the move a median 12–15 weeks in (a spring), and in a stock year he's known in all five towns by 26 weeks. A man with no matches yet works less and learns slower (0.30 to 0.38–0.50 in 8 weeks). Veterans keep their move known everywhere and reach 0.90–0.97.
- *No single move dominates:* every move has the same numbers, so a move's share of the deciding falls follows the men who carry it. The top move takes 30–33% of a season's deciding falls and the top man 21–25% (median run): the champion's finish, not a better move.
- *Season totals:* mean stars 2.352 → 2.374 on Road and 2.288 → 2.321 in a stock year; sellouts and cash about even (4★ bouts 224 → 240 on Road, 805 → 769 in a stock year, within the arms' drift). The booker won Road to December 15 times in 25 with the rules against 10 without; no scenario starts under the rules yet, so the page step re-judges whichever scenario first does.
- *Next:* step 3, the page.

**I273 (2026-12-06). Signature moves, step 3: the page (D196; engine 0.49.0).**
- *Where the rules are on:* a new sandbox run starts under the move rules (`createDraftWorld({ moves: true })`), and a run carries its rules forward like the settled rules (I265). The authored scenarios keep their goals as measured without moves, so none starts under them; Road's win rate rose from 10 to 15 in 25 with them (I272), so turning them on there is a separate call. Saves from 0.48.0 load as they are.
- *The talent file:* a roster man's file has a "Signature move" section: the move and its kind, how sure he is of it and each town's read as grades (D195; a letter on Easy and Normal, a range such as "B- to B+" on Hard), where it's a finish or catching on, his record in numbers ("Tried in 14 bouts since week 3: hit it 10 times, won with it 3 times"), and the switch to Stan's other suggestion. Before the week seeds his move (a new run's first Office, a man just signed) the file shows the one he'd take up, Stan's first suggestion, as the engine will seed it.
- *The Office:* a switch goes in the owner's decisions (`moves`) and the office line says it ("switch The Iron Stranger to the abdominal stretch"); switching back before the week runs takes it out.
- *The feature-bout call:* a featured bout (a loop card's main or semi, any bout off the loop) gets an optional fourth step, "Signature moves", with each man's Stan's call, Try it (Win with it when he's booked to win clean) and Save it, and a sentence on what the call means for this bout. Leaving it on Stan's call books the routine, so a player who never opens the step plays as before. The call reaches the card as `BoutPlan.moves`.
- *The road line:* the week's results, the front page and the week in review print the `move_town` and `move_change` events in one line each ("Millbrook started hollering when Calder went for the airplane spin. Try it again there.").
- *Tests:* packages/web/test/moves.test.ts (the words, grades and reads; a sandbox start under the rules); browser check 130 (the file, the switch and its office line, the fourth step's call reaching the logged card, the results' switch line).
- *Next:* step 4, the paper: the Courier's how-he-won line, the card's billing, the program's mention.

**I274 (2026-12-06). Signature moves, step 4: the paper (D196; engine 0.49.0).**
- *How he won:* a bout's report line keeps the move that took the deciding fall (`MatchLine.fall`, from the result's move rows). The front page's night lines say it in place of the finish ("Calder beat Rourke with his airplane spin"), and the Show File's clipping adds the Courier's line under the photograph, the main event's first and then the photographed bout's when it stole the show: "Calder took the deciding fall with his airplane spin in 14 minutes." Minutes, not seconds: the engine books whole minutes, and the paper prints what it was told.
- *The program:* the bill keeps, for each man, the move the town knew going in (`BillBout.moves`, frozen as the bill is), and the program's main event names it under his record: "Famed here for his airplane spin." A man the town doesn't know for it yet gets no line.
- *The picture card:* a man who ends a feud with his move on the owner's call (the feature bout's Win with it, the blowoff's deciding fall) gets the next printing: that Saturday's, or the next Saturday's when he already has a card that night (a new champion's), billed "Master of the Airplane Spin", its pitch "Took the deciding fall from Otto Rourke with the airplane spin to end their feud." The Show File's cards say it ("The Iron Stranger as the Master of the Abdominal Stretch"). Once a move for a man, and only once the series is running; his earlier cards stay as issued, so the opening six show the men before their moves.
- *Why the owner's call:* a first draft printed a card for every blowoff won with the move. A delegated sandbox spring then printed four "Master of" cards by week 12, two of them for one feud's pair: the sandbox's men are veterans whose finishes are known from the start, and the booker's routine wins their blowoffs with them. The card marks a payoff the owner set up; the booker's finishes still get the Courier's line.
- *Tests:* packages/web/test/moves.test.ts (the words, the bill's moves, the master's card), report.test.ts (the deciding fall). The browser path is step 5's acceptance check.
- *Next:* step 5, the acceptance check.

**I275 (2026-12-06). Signature moves, step 5: the acceptance check; the plan is built (D196; engine 0.49.0).**
- *Browser check 131:* on territory 2's sandbox, the owner switches The Iron Stranger from the knee drop to Stan's other idea, the abdominal stretch, at the first Office, and delegates the spring. The booker's routine tries a move no town knows in featured bouts, so by week 15 he hits it surely (0.95) and Harbor City knows it (0.64, then 0.70 by June). At week 25's Saturday in Harbor City the owner books him over his feud rival, The Phantom Terror, clean in the main event, ends the feud and calls Win with it. He hits it: the front page says he beat him "with his abdominal stretch, ending their feud", the clipping says he "took the deciding fall with his abdominal stretch in 10 minutes", and the program named it going in ("Famed here for his abdominal stretch"). He took the belt too, so that night's card is a champion's; week 30's Saturday hands out No. 11, "Master of the Abdominal Stretch", and his opening card (No. 4, week 4) still bills him an All-rounder.
- *Against the plan's ready-when:* the man is a veteran with a new move rather than a prospect, since the sandbox's draft has no prospects by June; switching is how a sandbox player teaches a move, and a prospect learns the same way, slower.
- *Where the rules are on:* still new sandbox runs only (I273). Turning them on in an authored scenario re-judges its goals first.


**I276 (2026-12-06). The move rules in every authored scenario, each goal retuned to its old win rate (D196; engine 0.50.0).**
- *The owner's answers:* every scenario (Road to December, Wrestling on Channel 6, The First Champion, Three Saturdays, The Vacant Belt) starts a new game under the move rules; a goal the rules make easier is raised until a booker wins about as often as before; a run already saved keeps its rules and its bars; the master card stays the owner's call (I274); the sandbox's draft is unchanged.
- *How it was measured:* each scenario's harness takes `--moves on|off` and starts as a new game does (the style, premise, town and ring-style rules, Channel 6's Presence, Three Saturdays' settled rules), with and without the move rules, on the same seeds. Road has a new harness, `sim road`: the office books every week to the Classic, judged as the page judges it, with a win grid over the blowoff's stars and the house.
- *Road to December* (seeds 1–100): 29% won without the rules, 37% with them at the old bars (a 4★ blowoff, 90% of the house). Stars come in quarters, and 4.25★ drops it to 18%; asking the Classic to sell out instead keeps the 4★ blowoff and wins 35%. New bar: **the Classic sells out**.
- *The First Champion* (seeds 1–40, 3★ defense): the main-event booker 50% → 60% with the rules, the office 35% → 38%. At 3.25★ they win 45% and 33%. New bar: **a 3.25★ defense**.
- *Wrestling on Channel 6* (seeds 1–40, all three goals at a $7,000 gate): booker 40% → 33%, builds 35% → 30%, tease 48% → 48%. The gate moves in $2,000 price steps and the rules don't raise it; bars unchanged.
- *The Vacant Belt* (seeds 1–40): won within a seed or two either way (office 38% → 40%, prospect 35–38% → 38%, veteran unchanged); bars unchanged.
- *Three Saturdays* (seeds 1–25): every ending's rate identical. Six weeks is too short for a move to become a finish; bars unchanged.
- *Old saves:* the bars are per run (`barsOf`: a scenario's `withMoves` bars apply only when the world has the move rules), so a saved Road or First Champion run, which has none, is still judged on 90% and 3★, and 0.49.0's saves load as they are.
- *Tests:* packages/engine/test/scenario-moves.test.ts (each start takes the rules only when asked; the bars per run; Road's house goal). Reports: `pnpm sim road|champion|belt|tv|saturdays --moves on|off`.


**I277 (2026-12-06). The Television Bids, step 1: the engine (D197; engine 0.51.0).**
- *Network deals* (`sim/tv.ts`): a deal can carry `network` terms: its stations, its slot and the weeks it guarantees. The deal's `station` is the network as a whole, its reach in a town the best of its stations there, so the recognition, free-vs-paid and Presence rules read it as before. A slot (`Slot`) sets the listings' words, the episode's minutes, how many bouts it holds (1 or 2) and `teach`, which scales what an appearance does for recognition (a local station's evening is 1). A network deal has no pilot: it opens renewed, at its fee from the first week, and ends after its guaranteed weeks.
- *The hour's second bout:* `BroadcastPick.second` and `Episode.second`, only in a two-bout slot. The booker's second pick is the next bout down the card that doesn't settle a protected pair. The second bout teaches like the first, spends or builds its own pairing for two weeks, and adds its stars to the audience at `SECOND_BOUT` (0.5) of the first's weight.
- *The offers* (`sim/bids.ts`): the challenger (the Keystone Television Network) is Saturday 7:00–8:00 p.m. on three stations inside the circuit (Harbor City, Millbrook, Fairview), teaching 1, 26 weeks, $1,100 a week against $750 production; its counter menu is a fourth station (Cedar Falls) or $1,350 a week. The network (the Meridian Broadcasting Company) is Saturday 11:00–11:30 p.m. on twelve stations: a Harbor City flagship that reaches the whole circuit thinly, an affiliate in the new market, and ten far away. It teaches 0.6, 13 weeks, $1,600 a week against $600; its counter menu is 10:00–10:30 p.m. (teaching 0.8) or 26 weeks.
- *The answer:* the letters come in week 40 and the deadline is week 41. One counter, on one term of one offer, goes out before the deadline week. It is answered at that week's end by Channel 6's average audience since the letters, against `COUNTER_BAR` (21). A refusal leaves the original terms; no answer by the deadline stays local. A network taken in week w replaces Channel 6 after that week's episode and is on the air from w+1. What the signal taught carries over (and, under the Presence rules, the towns' exposure). Channel 6's last state is kept in `bids.left`.
- *The new market:* `World.market`, a town outside the circuit (Port Adair: 120,000 people, a 3,000-seat hall), on no loop night. Once a deal that reaches it is taken, the owner can add one Saturday there, on a later week before the Classic without a big show; it is an added Saturday at `MARKET_INDEX` (5), so the calendar needs no change. Its house is what its viewers know and nothing else: 15% of the seats, plus half the seats for each unit of recognition there of the main event's two wrestlers and half the semi-main's (`marketHouse`). It keeps no buzz, popularity or reputation; the circuit's five towns are updated as before.
- *Guaranteed weeks:* `guaranteedAfter` counts a renewed deal's weeks after the run at fee less production.
- *The scenario* (`startTelevisionBids`, `TV_BIDS`): Road to December's territory, played on the AI from week 1 with Channel 6 on Wrestling on Channel 6's dates and the booker picking each broadcast. The station renews at its decision whatever its audience (the scenario's premise: as if the player had won Channel 6); its season runs to week 52, past the Classic, and rolls on. Contracts are squared to the Classic, the market is placed, and the letters are on the desk.
- *The judge* (`judgeTelevisionBids`): three endings, the met ones first. Money: the run's net plus the guaranteed weeks after it is at least $6,000. A face: one wrestler with recognition of at least 0.3 in three circuit towns besides Harbor City. A new market: the new market's Saturday draws 1,800 or more. Last comes the floor every ending needs: the Classic at 85% of the house. The run is won when the floor holds and at least one ending is met; a fold is a loss. These bars are the first pass; `sim bids` (step 2) sets them.
- *A first look* (seed 3, the booker picking, the AI booking): staying local nets $13,860 and wins on money. The challenger's hour makes a wrestler known in all four towns away from home, but the Classic draws 85.0% of the house, just under the floor. The network nets $24,454 with its two guaranteed weeks, but its new-market Saturday draws only 861. A counter for the earlier slot was refused (19.1 against 21) and cost a week on the air. Step 2 sets the money bar above staying local's typical net, and the market's demand and the slots' teaching so that each choice wins on some seeds.
- *Unchanged:* every world without bids plays byte for byte as before. A one-bout episode has no `second` key, a local deal's teaching is exactly 1, and the golden hashes hold. 0.50.0's saves load as they are.
- *Tests:* packages/engine/test/bids.test.ts (15): the offers and their reach; a counter applied only when agreed; the owner's word refused out of turn; a network deal's dates and carried recognition; guaranteed weeks; the market's house; and in play, the counter's answer, the deadline staying local, the hour's two bouts, the new market's Saturday, and the judge's floor.
- *Next:* step 2, the harness (`sim bids`).

**I278 (2026-12-06). The Television Bids, step 2: the harness, and the Classic remembers (D197; engine 0.52.0).**
- *The harness* (`pnpm sim bids --seeds 1-40`, packages/cli/src/bids-harness.ts): each seed starts the scenario once as New Game will, then plays weeks 40–51 under nine fixed policies: staying local; the hour with the booker's picks, building a prospect, giving away the rematch, or countering for a fourth station; the half-hour with no new market, with the booker's picks there, with the main event and the biggest star on the air, or countering for the earlier slot. Every policy prices the Classic's week at what the hall will bear (the best Classic gate on a price ladder). It reports each policy's net with the guaranteed weeks, the Classic's price, gate and demand, how often the air showed the Classic's main event, the best-known wrestler away from home, the new market's house, the counter's answers, and the wins over grids of bars. docs/BIDS-REPORT.md has the run.
- *Shipped terms and bars:* money at $28,000 (was $6,000, met by every choice); a face at 0.45 in three away towns (was 0.3, met by the booker's own hour on 95% of seeds); the network's fee $1,400 a week (was $1,600, which out-earned the hour by about $4,000); `COUNTER_BAR` 22.5 (was 21, agreed on 75%; now 53%). The slots' teaching, the challenger's terms, the network's weeks and counter, the new market's demand and its bar (1,800) are kept.
- *Giving away the rematch cost nothing* at first: the hour showing the loop card's main event and semi-main won 90%. The Classic sold out at half again its seats; a settled pairing draws less for only two weeks after its episode; and the recognition the giveaway builds in Harbor City paid the loss back. The designer chose two changes:
  - *The home floor in gate dollars:* the Classic's gate against a line recorded at the start (`ScenarioState.classicLine`), a full Classic at the ticket price when the letters came, times `classicFloor` (1). A sell-out at a cut price no longer passes.
  - *The Classic remembers* (`givenSince`, `FrozenTv.given`, this scenario only): each time a pairing was settled on the air since the letters, its Classic draws `GIVEN_CLEAN` (0.15) less for a clean result and `GIVEN_DIRTY` (0.075) for a dirty one, up to `GIVEN_CAP` (0.6), at the deal's reach in the Classic's town. The giveaway settles the Classic's main event 5.6 times in the eleven weeks (the booker's hour 2.1). A first try at 0.06 a clean result left the giveaway the best hour line.
- *Result* (40 seeds): staying local wins 25%; the hour 38% (the booker's picks), 65% (a prospect), 58% (the rematch given away: its Classic grosses 1.10 times the line, the lowest, and holds the floor on 58% against 83–88% for every other policy), 68% (a prospect and a fourth station); the half-hour 40% (no new market, or the booker's picks there), 55% (the stars on the air), 68% (the earlier slot). What is shown on the air decides as much as the offer: the hour's face goes from 13% to 53–63% with a prospect, the new market from 3% to 38–53% with the stars.
- *Unchanged:* only the scenario's worlds have a `classicLine` or the letters that start the memory; every other world plays byte for byte as before. 0.51.0's saves load as they are.
- *Tests:* packages/engine/test/bids.test.ts (16): the judge's floor against the recorded line; the memory counts clean and dirty results since the letters, not this week's, to the cap, applies at the tentpole only and at the deal's reach, and is absent without the letters. packages/cli/test/bids-harness.test.ts (4): a policy plays the same twice; staying local has no counter, market or face, and a counter is answered; the half-hour books the new market; the judge agrees with the endings; the report lists every policy.
- *Next:* step 3, the page. It must show the Classic's line, what the air has given away of the Classic's pairings since the letters, and the price the hall will bear.

**I279 (2026-12-06). The public demo on the game's own domain.**
- *The domain:* the designer registered `payoffwrestling.com` with Cloudflare's registrar on the account that runs the Workers ($11.17 a year, at cost).
- *Attached:* `payoffwrestling.com` and `www.payoffwrestling.com` to the `payoff-demo` Worker, as custom domains in `wrangler.demo.jsonc`, so Workers Builds keeps them on every deploy and Cloudflare manages their DNS records and certificates. The demo's link preview now names `https://payoffwrestling.com`. The workers.dev addresses stay.
- *The beta:* `beta.payoffwrestling.com`, attached to the `payoff` Worker only after the designer added it as a public hostname of the `payoff` Access application, so the tester build was never open. Same policy, same audience tag; the feedback service checks only that a write comes from its own address, so it works there unchanged. docs/HOSTING.md, step 6.

**I280 (2026-12-06). The Television Bids, step 3: the page (D197).**
- *New Game* lists "The Television Bids" ("Two networks want your telecast. Sign one, or stay local."), with its span, its challenge and the three endings. It starts at week 40 under the Harbor style and every current rule (moves, presence, premises, town memory, style fit). The New Game scene's marquee reads ON THE NETWORK? · TWO OFFERS.
- *The takeover's letter* (`#intro-bids`): the renewed telecast; both offers (slot, bouts, stations, guaranteed weeks, fee, and which one reaches Port Adair); the deadline; the three endings; the Classic's line in dollars (a full home house at today's price) with what each clean or dirty result on the air takes off a pairing's Classic; and the booker's one line.
- *The Office's letters* (`#bids`), from week 40 until answered. Three letters side by side: the two offers and Channel 6 as it stands. Each shows its slot, its reach town by town in words (strong, fair, weak), its guaranteed weeks with how many fall after the Classic and what they would net toward the money ending, and its money (fee against production). The answer: take either offer, stay with Channel 6, counter one term (before the deadline week, once), or answer next week. A counter shows its terms and the bar it is answered by (`COUNTER_BAR`, Channel 6's audience since the letters) and goes out alone. Its answer comes back on that letter. In the deadline week, no answer stays local, and the Office warns. Once a deal that reaches the new market is taken, or is being taken, the Office offers a Saturday in Port Adair on any week before the Classic without a big Saturday at home. It shows the hall, the bar, and who is known there now.
- *Priorities and the masthead:* the letters are the Office's first priority until answered ("To the answer" in the masthead). Port Adair is a second priority once it can be booked, and the first in its week. The Classic's week names the gross it needs. Playing ahead stops at the letters, the network's first broadcast and the market Saturday.
- *The goals panel* (`#bids-goals`) shows each ending with where it stands: the run's net plus the guaranteed weeks after it, the best-known wrestler's away towns, the market Saturday, and the Classic's gross.
- *The broadcast desk on the hour:* the lead says the slot and "two bouts", and a second fieldset picks the hour's second bout (or none), with the booker's pick marked. The engine fix comes with it: the player's broadcast decision now proposes the booker's second bout on a two-bout deal, and a kept pick still airs as his (`session.ts`; a one-bout deal is unchanged, so no version change).
- *The Feuds tab's panel* (`#bids-panel`): the deal on the air, the Classic's line, every pairing the air has given away since the letters with how much less it draws at the Classic (the Classic headliner's pairing marked), the best known away from home, and who is known in Port Adair.
- *The Classic's price:* its week's gate line uses the floor in gate dollars, so the price ladder shows the price the hall will bear against the line.
- *The week's results* carry the bids' events: the counter, its answer with the audience against the bar, the choice and the first broadcast, and the market booking. The Books' telecast panel names the network deal, how long it is guaranteed, its weeks after the Classic, and its stations.
- *The finale* (`bidsEnd`): a heading by the endings met; the Classic's gate against the line; the money with the guaranteed weeks; the deal and its counter; and the goals.
- *The sixth town:* the new market sits outside `world.towns`, so the page finds a town by index or id through `townAtIndex` and `townById`, which include it. The week's report does the same.
- *Fixed on the way:*
  - The counter's radio and its term picker shared an id; the picker is now `#bids-counter-term`.
  - The masthead's "To the answer" leaves once the Office has answered.
  - A network deal airs under the network's own name ("The Keystone Television Network aired …", the desk's lead, the giveaway notes), and its rundown drops Channel 6's audience bar, which no network judges.
  - The counter's line no longer doubles the period after "p.m.".
  - The face ending's detail reads "The Weasel, known in Millbrook, Fairview" (a text change in the judge; nothing it decides changes).
- *Tests:* packages/web/test/bids.test.ts (7): the start at the letters with the Classic's line recorded; when the letters and the counter are open; the draft becomes an ask only where the bids allow (a counter alone, the market only on a deal that reaches it), and Change reopens it; the market weeks; each letter's reach and money and its weeks after the Classic; what the air gave away, as the engine counts it; the week's lines. packages/engine/test/bids.test.ts gains the hour's second bout in the broadcast decision (17). Browser check 132 plays two runs. In the first, a counter on the network goes out and its answer comes back; the network is taken at the deadline with Port Adair's Saturday, which the Office then lists. In the second, the challenger's hour is taken at the letters. The next week's desk offers the second bout, and the run continues through the Feuds panel and the Books' deal line to the finale.
- *Next:* step 4, the paper (the listings clipping, the networks' letters, the accountant's report).

**I281 (2026-12-06). The Television Bids, step 4: the paper (D197).**
- *The letters* (`packages/web/src/bidspaper.ts`, pure): the office files the bids' letters in the Inbox, newest first, the way it files the station letters (I257).
  - Each network's offer comes in the week of the letters. It gives the slot, the bouts, the stations by call sign and town (the network's ten stations beyond the territory as "ten more stations in cities where you have never run"), the first broadcast, the guaranteed weeks, the fee and production, the one point it will discuss, and the deadline's date.
  - The answer to a counter comes the week after it, and only once it is answered. It agrees, or it declines with Channel 6's audience against the bar, both to two decimals.
  - The week after the choice brings three letters: the chosen network's welcome (first broadcast, stations, guaranteed through a date, fee), the other's regrets ("We did not hear from you by …" when the deadline lapsed), and Channel 6's word, either taking its leave or glad to keep you.
  - The Office's letter cards link to their letters ("Read the letter").
- *The listings clipping* (`listingsClip`): the Courier's Saturday television column for the station that reaches home. It lists the evening's programmes (fictional, of the period, 6:00 to sign-off), with the show in its slot pushing out what it overlaps. Its line names the town, the two bouts or one, and the interview. It appears on the Feuds panel ("Saturday's listings in the Courier", folded) and at the finale with the Classic's date.
- *The accountant's report* (`accountantReport`, at the finale beside the listings):
  - Television's money from the letters through the Classic, deal by deal: Channel 6's fees and production until the switch, then the network's.
  - The guaranteed weeks still to come after the Classic, and the total.
  - Four notes: the Classic's gate against the line; what the air gave away; who became known away from home; and Port Adair's Saturday.
- *Fixed on the way:* the listings' line reads "for the Keystone Television Network" (lower-case "the" mid-sentence); the giveaway note reads "vs."; the Office's counter line prints the bar to two decimals beside the score.
- *Tests:* packages/web/test/bidspaper.test.ts (6) covers the offer letters, the counter letter only once answered, the choice letters' order and words, filing by week, the listings for the hour and the local half-hour, and the accountant's rows for a network and a local deal. Browser check 132 now also checks the following:
  - Run A: reads the challenger's letter from the Office and finds the welcome, the regrets, Channel 6's leave and the counter's answer in week 42's Inbox.
  - Run B: checks the listings line on the Feuds panel and its station.
  - The finale: checks the report's rows, its total and its notes, and the listings at the finale.
- *Next:* step 5, acceptance: one browser run per ending (money, a face, Port Adair).

**I282 (2026-12-06). The Television Bids, step 5: acceptance (D197).**
- *The territory:* `pnpm sim bids --seeds 1-40` (engine 0.52.0) was rerun to find a territory where each ending has its own route. No territory gives all three routes exactly one ending each. Territory 21 comes closest:
  - The network with the booker's picks nets $29,013 and meets only the money ending.
  - The hour with the prospect makes a face at 0.697 (the bar is 0.45) and meets only the face ending.
  - The network with its Port Adair Saturday and the stars on the air draws 2,129 there (the bar is 1,800). That route also meets the money ending.
- *Browser check 133* plays each route through the page from New Game (Customize, territory 21) to the finale. It answers each week as a player would: the cards go to the booker, renewals are accepted, and a refusal gets the booker's advice (the harness's owner policy).
  - *Money:* the Meridian network's offer at the letters, with no Port Adair Saturday and the booker's picks on the air. It nets $27,242 over the run and $1,600 from the two guaranteed weeks after it, $28,842 in all. Only the money ending is met.
  - *A face:* the Keystone hour at the letters. Every network week the office's prospect (the camera's favourite among the bottom third by Star Power, as the harness picks him) does the interview, and his bout is the hour's second whenever the booker hasn't aired it. Professor Rocco Harlan ends known in four away towns, so the face ending is met. Harlan is not the prospect. The net is $24,579, so the money ending is missed, and no Port Adair Saturday was booked.
  - *Port Adair:* the Meridian network with its Saturday in week 50, and the loop card's main event and its biggest star on the air each network week. Port Adair draws 2,129 of 3,000, and the money ending is met as well, at $31,134. No face emerges.
  - *Every run:* the Classic sells out (4,000 at $1.75, $7,000 against the $6,000 line). The check fails if a route misses its own ending or the Classic's line, if the money route meets either other ending, if the face route meets Port Adair's, if the Port Adair route makes a face, or on any page error.
- *Next:* the full browser suite, then merge and publish.

**I283 (2026-12-06). The opening note: say what the first week needs once, where it's used.**
- *The rule (the designer's):* put an explanation where it can change what the player does, and put the flavor where it makes the consequence memorable.
- *The takeover in a year from scratch* is now a short note from the booker: "Stan Colter drafted 14 wrestlers. Your first big show is Saturday, January 26, in Harbor City.", then his quote: "I've set an opening ticket price and put together a card. We'll see what each town draws this week." It names the first big show (the next big-show week on the calendar), not the run's later milestones. The cold-start paragraph, the feud sentence and the booking-philosophy block are gone from every takeover; the philosophy stays in the masthead.
- *The price:* the cold start is said once, beside the field: "Opening price. We'll have attendance to go on next week." The Office's "No shows yet" gate line is gone, and "Current $1.50 → proposed $1.50" shows only once there's attendance or the price has been changed.
- *The guide's first step* is one line that matches the button: "Set your opening ticket price, then select Review cards." On Easy its why says what the price trades and when the office starts setting it from crowds.
- *Moved:* how a feud starts is on the empty Feuds page ("…the booker starts them, or lay one out yourself with Book a feud. A blowoff needs one that has run four weeks."). What a town makes of a finish is in the town's own voice at booking ("Millbrook's tired of finishes that settle nothing. It wants a decision.").

**I284 (2026-12-06). Hall rent, steps 1 and 2: the engine and `sim rent` (D198); no New Game uses it yet.**
- *The engine:* the hall rules (`World.halls: { version: 1, perSeat, gateShare }`), absent in every older world so its books and hashes hold. Under them a show's rent is `perSeat × seats` plus `gateShare` of the gate; the night's settlement, the free make-it-right show, the price forecast (through the owner's view) and Three Saturdays' full-house line all use the hall's own terms. Every scenario start and the draft take a `halls` option, as they take the move rules. Defaults: $0.27 a seat, no share of the gate.
- *`sim rent`* (docs/RENT-REPORT.md): the booker drafts, and the AI office plays a year from scratch under a New Game's rules, over seeds 1–100, on today's rent and at each rate. Findings:
  - Today's rent ($250 a show plus 10% of the gate) leaves the booker's year a median +$13,120 (P10 −$33,673, P90 +$80,956). The lowest cash all year has a median of $93,886: the opening $100,000 is never in danger.
  - Harbor City sells 97–98% of its 4,000 seats every night at any rent tried. The thin houses are in the small halls: Lone Pine 40–42% full, Cedar Falls about 51%.
  - A fee by seats with no share of the gate is even at about $0.27 a seat (median +$3,048; Harbor City $1,080 a night, Lone Pine $162). At $0.30 it's −$14,039; at $0.40, −$62,314 with 7 folds in 50.
  - Today's flat $250 makes Lone Pine lose 89% of its nights. Rent by seats makes the small hall cheap, so at the even rate only 6% of Lone Pine's nights and 1% of Cedar Falls' lose money. *(Corrected by I288: those shares counted the gate less payoffs and rent only. After travel and production, as the books settle a night, Lone Pine loses money on every night under every rent tried, the flat one included, and Cedar Falls on 67% at $0.27 a seat, 71% on the flat rent.)*
- *What that means for D198:* "about even" and "a thin house loses money on the night" pull against each other at this territory's numbers, and neither makes money feel tight: at the even rate the year's lowest cash still has a median of $85,066. The squeeze the designer asked for comes from the size of the cushion against a week's swing, not from the year's total. Put to the designer before the page is built.
- *Starting cash (the designer's option b):* the same years opened with less cash (docs/RENT-REPORT.md, Starting cash). A week's net swings only about $900 (one standard deviation), so a smaller cushion doesn't make the ordinary week tense; what it does is let a losing year's drift reach zero before December repays it. At $0.27 a seat: from $100,000 no year folds (lowest cash median $85,066); from $50,000 the year is still about even (+$3,413), 40 of 52 weeks close under the start, the P10 lowest cash is $768 (−$25 counting the fold week, I288) and 11 years in 100 fold, all in weeks 29–49; from $35,000, 21 fold; from $25,000, 33 fold, most by week 19. At $0.25 a seat from $50,000: +$13,233, P10 lowest $9,336, 3 fold.

**I285 (2026-12-06). Hall rent: $50,000 to open a year from scratch, the hall rules on every New Game, and the written scenarios' goals retuned (D198; engine 0.53.0).**
- *The designer's answer to I284:* $50,000 at $0.27 a seat (of the options: that, $50,000 at $0.25, or leave $100,000). A year from scratch under the hall rules opens with `HALL_OPENING_CASH` ($50,000) in place of `STARTING_CASH`; the written scenarios keep their own takeover cash.
- *Every New Game:* the page starts every scenario and a year from scratch under the hall rules (`World.halls`, version 1, at $0.27 a seat and no share of the gate), and a save carries its own rate: a rebuild replays on it, and a save without them (0.52.0 and before) keeps the flat rent and its old bars.
- *How the goals were measured:* each scenario's harness takes `--halls on|off` (`packages/cli/src/rules.ts`), on top of a new game's rules with the move rules, on the seeds I276 used. A scenario's `withHalls` bars apply only on a run with both the move and the hall rules (`barsOf`).
  - *Road to December* (seeds 1–100): 35% → 33% at its bars (a 4★ blowoff, the Classic sells out, cash up); unchanged.
  - *The First Champion* (seeds 1–40): the rent costs the office the cash it needed to finish ahead (cash up 80% → 63%), so at 3.25★ the main-event booker wins 40% (was 45%) and the office 28% (was 33%). At 3★: 48% and 33%. New bar under the hall rules: **a 3★ defense**.
  - *Wrestling on Channel 6* (seeds 1–40, all three goals at a $7,000 gate): booker 33% → 43%, builds 30% → 45%, tease 48% → 58%. With no share of the gate to the hall the office prices September's show higher, and the gate moves in $2,000 steps: a gate over $8,000 drops the booker to 10%. 43% is where it stood before the move rules (40%, I276), which made it harder without the bar following; bars unchanged.
  - *The Vacant Belt* (seeds 1–40): within a seed either way (office at $1.75 40% → 43%, veteran 50% → 48%, prospect 38% → 40%); unchanged.
  - *Three Saturdays* (seeds 1–25): the money ending got much easier: a raised price no longer gives the hall 10% of his bigger gates, while the line (three full houses at the takeover's price) barely moves. At the old $2,000: cash at $3.50 52% → 92%, at $4.00 48% → 84%. At **$4,500** (the harness's money grid now runs to $5,000): 48%, 44%, and the counter at $3.50 28% (was 24%). The town ending at 2,100: 24/28/44% → 32/36/60%; at **2,200**: 24/28/52%. The local star unchanged (local-loss at +10: 48% → 56%, two seeds).
  - *The Television Bids* (seeds 1–40): every policy within a seed or two (late-slot 68% → 65%, hour 38% → 45%); unchanged.
- *Tests:* packages/engine/test/halls.test.ts (the opening cash; the bars per run; each start takes the rules only when asked, its cash untouched); the rent harness's `--cash`.

**I286 (2026-12-06). Hall rent on the page: the break-even house beside the price, the rent on the night, the territory (D198 step 3, acceptance).**
- *Beside the price:* under the hall rules the Office shows, under the ticket price, each loop town's house to cover its hall at that price ("To cover the hall at $1.50: Harbor City 720 of 4,000 ($1,080) · …"), recomputed when the price changes. Without the rules (a save from 0.52.0 or before) the line isn't shown.
- *On the night:* the week's report puts each night's hall rent beside its gate (" · hall $1,080"), marked where the house didn't cover it; the rent is the one the books settled, read from the week's history. A show's box office adds "Hall rent" and "After the hall".
- *The territory:* the letterhead's promotion file lists each town, its seats and its rent a show, and says how halls rent ("$0.27 a seat a show, full or not", or the flat rent's "$250 a show and 10% of the gate" in an old save).
- *Play ahead's cash pause:* Play ahead pauses when cash newly falls under `FLOOR_RUNWAY_WEEKS` (8) weeks of costs; a warning already true at the press isn't repeated. At $50,000 against about $9,000 a week, a year from scratch is under 8 weeks from its opening, but pressed in week 1 there were no costs yet to tell, so it paused after the first week every time (browser checks 48 and 49 caught it). Pressed before any week has run, the first week's costs now stand in, against the cash at the press.
- *Checks the rules moved:* Three Saturdays' money approach on territory 2 (check 129) clears the new $4,500 bar (+$4,626) and is checked against it. The signature-move blowoff (check 131) follows the sandbox's default year, which the rent changes: The Iron Stranger's feud ripe for a blowoff is now the one begun in week 26, so the owner's call is on week 30's Saturday. He isn't champion that night, so the "Master of" card prints the same night (it waited a week only when that night's card was a champion's), and the next big show doesn't print it again.
- *Acceptance:* browser check 134: a year from scratch opens with $50,000 under the rules; Harbor City's break-even house is ceil(rent ÷ price) at two prices and falls as the price rises; the territory matches the towns; each night's rent matches the books and is marked exactly when the gate fell short; the big Saturday's box office shows the rent and what the gate left; a 0.52.0 save shows no line, the flat words, and settles its next week at $250 and a tenth of the gate. *(Corrected by I288: a 0.52.0 save does show the box office's new rows, with the flat rent it paid; only the break-even line and the hall rules' words are absent.)*

**I287. The price's note shows in full; the calibration report for 0.53.0.** Screenshots for the 0.53.0 review packet showed the Office's break-even line cut short. I172 clamps each Office note to three lines so that every row is one height. The price's note now carries the numbers the price is set by: the opening or last week's attendance, the current price, a written scenario's target and its price ladder, the road's last visits, and (I286) each loop town's break-even house. The opening week's note ran past three lines, so the line stopped at "Cedar Falls 216 of 1,200…" on a desktop and at "Fairview 32…" on a phone. Lone Pine's house was never shown, and a later week's longer note could hide the whole line. Only the page changed.
- *The price's note isn't clamped:* it shows in full, and on a desktop the price's row grows to fit. Every other Office row keeps I172's one height and three-line note.
- *Checks:* browser check 134 asserts the break-even line lies inside the note's box with nothing clipped. Check 67 keeps every other Office row at one height on a desktop, with the price's row never shorter than the rest.
- *Generated docs:* `docs/CALIBRATION-REPORT.md` and `docs/INTERACTIONS.md` were still stamped 0.52.0, so `pnpm check` failed on main after I285. The calibration has been rerun on 0.53.0 (`sim harness --seeds 1-100 --rerun LENGTH_RULE=0 --rerun-seeds 1-100`), and every measure is unchanged: the standard world doesn't use the hall rules. The interaction map was regenerated, and only its stamp changed.

**I288 (2026-12-06). The 0.53.0 review: each night's result, the fold week, one check on a save's rules, Play ahead's emergency.** Codex's review of 0.41.0 → 0.53.0 kept hall rent and asked first that the game report its risk truly; Saturday's own price (with Port Adair's demand and the office's repricing) is the next engine release. Engine unchanged (0.53.0): the page, the harnesses and the docs.
- *The night's result (P2):* the week's report marked a night only when its gate fell short of the rent, which Lone Pine did once in 5,075 nights while losing money after the show's direct costs in 5,070. Each night in the report now carries the money its settlement recorded (gate, concessions, payoffs, rent, travel, production and a star's fee, as `night_settled` has them) and shows "+$412 on the night" or "−$236 on the night", marked when it lost; its books open under it ("payoffs −$… · hall −$… · travel −$… · production −$… · net …"). The big show's box office adds "On the night". The money travels in the save and the packed year; a report from before this keeps the rent line it had. The week's guarantees, staff and overhead stay in the weekly books.
- *The rent harness's fold week (P2):* `sim rent` stopped before reading a fold week's cash, so a fold never set the year's lowest. Territory 44 at $0.27 a seat from $50,000 folds in week 29 at −$909; the report had its lowest at +$384. The fold week now counts, and each town's night is the settled one above. Rerun (docs/RENT-REPORT.md): the P10 lowest from $50,000 at $0.27 is −$25 (was $768); after travel and production Lone Pine loses money on every night under every rent tried, the flat one included, and Cedar Falls on 67% at $0.27. Folds and closing cash are unchanged. I284's figures are corrected where they stand.
- *A save's rules, one check (P2):* Continue and Import took a save with hall rules version 99, and a rebuild took any numeric terms. `rulesProblem` (packages/web/src/save.ts) now answers for every path: the pay rules, each later rule set at version 1 or absent, and the hall rules absent (the flat rent) or version 1 with a finite rate a seat ≥ 0 and a share of the gate in [0, 1). A save that fails is listed as damaged with the reason, and stays exportable.
- *Play ahead's emergency:* I286's stand-in (the first week's costs, for a press before any week) could excuse a disastrous first week. The runway warning now reads recurring costs (a week's outflow less its one-time items, O104), and a separate emergency stops any run: a week that took a quarter or more of the cash it opened with (one-time items aside), or cash newly under two weeks of recurring costs. Neither is excused by the press (packages/web/src/ahead.ts).
- *P3s:* `sim saturdays` printed the bars before the move and hall rules in its heading; it prints the bars its runs were judged on (`barsOf`). Halls without the move rules have no calibrated bars: `barsOf` keeps the old ones (now tested), the CLI says so, and the Saturdays heading labels it. I286's acceptance said a 0.52.0 save shows none of the new rent display; its Show File does show the box office's rent rows, with the flat rent it paid. Corrected there.
- *The interaction map:* a hall's seats and the hall rules' terms set its rent (`module:hallFee`, rules *halls*), a night's cost against its take, so the cash the owner hires against and folds at.
- *Tests:* the rent harness's fold year (territory 44); each night's money against `night_settled`, summing to its net, surviving pack and unpack, damaged money refused; `rulesProblem` and `hallsKnown` (version 99, NaN, negative, a share of 1, absent); the Saturdays heading under `--halls on`; `barsOf` with halls and no moves; Play ahead's stops on an ordinary and a disastrous first week. Browser check 134 now requires a losing night shown while its gate covered the rent, and checks each night's result and books against the save.
- *Backlog 67:* the review's other suggestions.

**I289 (2026-12-06). Saturday's own price: the admission rules (D199, engine 0.54.0).** The second half of the 0.53.0 review. A New Game starts under the admission rules; a save without them keeps one price and plays as before (its hash is unchanged).
- *The rules and the price:* `World.admission: { version: 1 }` (D199's "Saturday rules") and `Promotion.saturdayPrice`, absent until the owner sets one, so Saturday follows the road's price. The owner's decisions take `saturdayPrice` (a price on the $0.25 steps, or null to follow the road again); without the rules it's refused. `nightPrice` charges a big-show night (the monthly show, the Classic, an added Saturday, Port Adair's) Saturday's price and the loop the road's. `price_change` names which price moved.
- *Port Adair:* its viewers' interest sets its house at the reference price ($1.50), price moves it by every town's curve, and the hall caps it. At $1.50 it draws what it drew in 0.53.0.
- *The AI owner (under the rules only):* the road's price climbs on each town against itself across the two runs of weeks (`nextRoadPrice`), so a run that skipped Harbor City no longer reads as a price that lost money. Saturday's price moves in a big show's week on the last two Saturdays in the town this Saturday plays (`nextSaturdayPrice`): a step up after two sellouts, down under 85% full, otherwise held; a town without two Saturdays on the books goes at the road's price. Read across towns, the first version carried Harbor City's raises to Millbrook and Three Saturdays' town ending fell from 52% to 0%.
- *The hall defaults:* `HALL_RATES[1]` ($0.27 a seat, no share, $50,000 opening cash) in the engine, named by the save's hall rules; `constants.json` is untouched, so no save's rules hash moves.
- *The bars (each scenario's harness with `--admission on|off`, the hall rules' runs as the reference; `barsOf`'s `withAdmission` layer):* Channel 6's September gross $9,000 (was $7,000): the office prices September's Saturday apart from the road and the booker's verdict at $7,000 rose from 42% to 60%; at $9,000 it is 42% again (builds 47% from 45%, tease 62% from 57%; gives 27% from 47%, since a giveaway now costs a dearer house). Three Saturdays' Millbrook house 2,000 (was 2,200): the town ending fell to 24% at 2,200 and is 48% at 2,000 (was 52%); money and the star ending hold. The Television Bids' new market 1,300 (was 1,800): Port Adair's Saturday at $2.50 draws fewer, the late slot's market ending fell from 50% to 7% and is 47% at 1,300 (late-stars 42% from 37%). First Champion (booker 53% from 48% at 3★, office 35% from 33%), the Vacant Belt (within a seed) and Road to December (33% won, unchanged) hold.
- *The page:* the Office's Saturday price beside the road's ("Same as the road ($X)" until set), labelled Road price and Saturday price; Saturday's line (this Saturday's town, seats and gate at the price, and the last Saturday there); the ceiling and the target's prices beside Saturday's price; the commit line and the bill. The goal text reads `barsOf` on the run's world. `rulesProblem` takes the admission rules at version 1; a save's Saturday price must be absent, or a positive multiple of 25 under the rules.
- *Harnesses:* `--admission on|off` on every scenario harness and `sim rent`. `sim rent` (docs/RENT-REPORT.md): from $50,000 at $0.27 a seat the year ends +$5,942 (was +$3,413), the P10 lowest cash is $5,587 (was −$25) and 7 years in 100 fold (was 11). `pnpm check` runs 25 of those years on `HALL_RATES[1]` against the report's band (cli test `rent-bands`).
- *The interaction map:* the Saturday price (`o.saturdayPrice`) and four links under the admission rules: `nightPrice`, `marketHouse`, `nextSaturdayPrice`, `nextRoadPrice`.
- *Tests:* engine `admission` (each night's price, refusal without the rules and of an illegal step, the hash of a world without them, the price kept and cleared, Port Adair at three prices, the town-by-town climb against the pooled one, Saturday's rule by town, a year under the rules, the scenarios' admission bars); web `save` (the price needs the rules and a step). Browser check 135: a New Game sets Saturday's price in a big show's week, Saturday charges it and the loop the road's, it holds and "Same as the road" sets it back, a rebuild charges the same, a 0.53.0 save has one price. Checks 107 (the September ceiling beside Saturday's price, $9,000) and 133 (Port Adair's 1,300) follow the new bars. Check 129's money approach raises Saturday's price on his dates, not the road's (his dates are Saturdays). Check 131's sandbox feud begins a week later under the rules (week 27), so its blowoff falls on the first Saturday it can end on (week 34 on territory 2), not week 30's.

**I290 (2026-12-07). After the 0.53.0 review: the settled tuning on a rebuild, the new market on the letters, three regression fixtures, the forecast's offer (backlog 67).** Engine 0.54.0 plays as before; its starts take the settled rules' tuning.
- *The settled rules' tuning:* a rebuild, Replay and Restart replayed a save on its own hall rate but started the settled rules (D187) at the shipped tuning. Every start (`scenario.ts`, `draft.ts`) now takes `settledMemory: true` or the tuning itself (`SettledTune`: `cost`, `weeks`, `booker: false`), and the page carries the save's (`settledTuneOf`, packages/web/src/save.ts). `settledKnown` checks the tuning as `hallsKnown` checks a hall rate: a cost from 0 to 1, a whole number of weeks from 1, the booker left alone or not; anything else is a rule this version can't run, listed as damaged.
- *The new market apart from the circuit:* the Office's letters listed Port Adair in the Reach line with the circuit's towns, so a reach there read like any other town's. Each letter's Reach line now names the circuit only, and a line of its own says what the deal means for the new market: "Port Adair, fair: its Saturday can be booked once you sign", or "Port Adair not reached: no Saturday there on this deal" (`marketReachText`). The challenger's hour and Channel 6 don't reach it; the network's half-hour does.
- *Regression fixtures* (packages/engine/test/regressions.test.ts, packages/web/test/fixtures/tv-bids-0.52.0.json):
  - *A cancelled tentpole:* territory 3 commits $7,200 in week 40; in week 51 the Classic's wrestlers are all hurt on Tuesday with no substitute. The Classic is cancelled and its event carries the $7,200 prepaid; the budget was charged once, in week 40, never refunded or charged again; the night takes no gate and pays no show costs; the week's cash moves by its ledger.
  - *A relocated show:* a visiting star's week-3 date moved from Town B to Town C under today's rules. Each town is charged one rent that week: Town C its own hall's on the Saturday, Town B its loop night's on Tuesday, each the night's settlement.
  - *A genuine 0.52.0 save:* recorded from the 0.52.0 page (Television Bids, territory 2, its first week played). Its rules are all known here and its constants unchanged, so it continues as it is, not rebuilt: the next week plays on today's engine with the flat rent and one price. Browser check 136 continues it on the page (one ticket price, no hall rules, the letters) and plays on.
- *`sim bids` chooses from the forecast:* a `forecast` policy takes, in the letters' week, the offer with the most deal money by the Office's own figures (a week's net through the Classic plus the guaranteed weeks after it, Channel 6 against both), books the new market's Saturday when the deal reaches it, and leaves the broadcasts to the booker. The offers' terms are the same on every seed, so it takes the network's half-hour on all 40 and plays as `late-market`: 40% won, against 68% for either counter (docs/BIDS-REPORT.md). The money line forecasts the deal's money truly, but the endings turn on what the air shows and the counter; that is for Easy's second benchmark, still open.
- *Tests:* engine `settled` (a start with `true`, a tuning, none) and `regressions` (5); web `save` (`settledTuneOf`, `settledKnown`), `bids` (the market's line on each letter), `scenarios` (the 0.52.0 save); cli `bids-harness` (the forecast's money and answer). Browser check 132 reads each letter's new-market line; check 136 is new.

**I291 (2026-12-07). Three small things the 0.54.0 packet's screens showed: Port Adair's first week, Saturday's price note, the box office's cents.** Engine unchanged (0.54.0): the page only.
- *Port Adair before the first broadcast:* the new market's Saturday could be booked for the week after signing, before the deal had aired once; in the screens' run it drew 394 of 3,000 at $1.75 and lost $620 on the night, with nothing on the page to say so. Each week offered now names the broadcasts before it ("before the first broadcast", "after 3 broadcasts"; each airs after that Saturday's show, `broadcastsBefore`), and a week before the first, with nobody known there, says what it draws: the market's floor at Saturday's price against the hall's rent, marked when the gate falls short ("about 394 of 3,000 at $1.75 … a gate of about $690 against the hall's $810: a loss before anyone is paid", `marketFloorLine`). The week stays bookable; the empty first house is the player's call.
- *Saturday's price note:* read "Current the road's price → yours $2.25"; it now gives an amount either side, the road's marked: "Current $1.50 (the road's) → yours $2.25".
- *Cents that add up:* the box office rounded each figure to the dollar, so a $689.50 gate less $810 rent showed as $690 − $810 = −$121. The box office (gate, rent, after the hall, on the night) and a night's books in the week's report now show whole dollars when every figure is whole, and all to the cent when any has cents (`sumDollars`).
- *Tests:* web `bids` (the broadcasts before a week, the floor's line at two prices and against a hall it covers). Browser check 132 reads each week's broadcasts and the first week's warning; 134 reads the box office and each night's books by the same rule; 135 reads Saturday's price note. The Show File check allows a gate to the cent.

**I292 (2026-12-07). The 0.54.0 review: Saturday's price from each town's own record, the owner's price left alone, the Bids harness on the page's rules, the price made legible, and fixtures across the calendar.** Engine 0.55.0. Codex's review of 0.54.0 found four P2s and asked for fixtures that play Saturday's price across the calendar; the fixtures found a fifth problem, which this entry also fixes.
- *P2-1, each town's own record:* the AI owner's Saturday repricer read the books' last eight weeks, so a town's Saturday a month or more back was forgotten and Harbor City's price fell back to the road's. The promotion now keeps, under the admission rules only, each town's last two Saturdays and the price each charged (`saturdayHouses`, `nextSaturdayHouses`). The price starts from what that town last paid; it rises only on two sellouts at that price, falls when the last was under 85% full, and otherwise holds. A town with no Saturday on record keeps the setting as it stands (thin evidence doesn't erase a price). An older world's record is seeded from its books (`seedSaturdayHouses`).
- *Who set Saturday's price (found by the fixtures):* the page fills the Office from the office's proposal, so in a big show's week the repricer's figure replaced a price the owner had set (a 0.54.0 save with $2.50 committed for the Classic showed $2.00 "(was $2.50)"), and after "Same as the road" week 8's Saturday charged the office's $1.50, not the road's $1.75. The promotion now records who last set it (`saturdayBy`: 'office' or 'owner'). The office reprices Saturday only while it is its own to price: never set, or last set by the office (`officeSaturday`). A price the owner chose, or the road's when the owner chose it, stands until the owner changes it; an older world's price counts as the owner's. The AI owner marks every price it sets as the office's; the page marks the office's proposal taken as it stood, and anything the owner picks as the owner's. In a big show's week with the owner's price, the Office says what the office would charge ("The office would charge $2.00 on its record there; yours stands until you change it."). A `saturdayBy` without the admission rules, or naming anyone else, is refused at load and at the tick. Worlds without the admission rules are unchanged.
- *P2-2, the Bids harness on the page's rules:* under the admission rules the Classic charges Saturday's own price, but the harness's Classic sweep moved the road's, which moved every loop night's gate too. The sweep now moves Saturday's own price and leaves the road's as set (a test checks the loop nights' prices), and `sim bids` starts with the move, hall and admission rules, as New Game does, printing its rules profile first. The sweep sees each result before it chooses, so its Classic figures are an upper bound on a player's. BIDS-REPORT has the run: the order of the choices holds (local 38%, the hour 50%, the prospect 70%, the giveaway 60% with the floor held least often, the station 70%; the late half-hour 48%, with the market 48%, the stars 73%, the earlier slot 75%; choosing from the forecast 48%); no bar is retuned.
- *P2-3, the price made legible:* Saturday's row at the Office puts both prices in one phrase, the expected house from that town's own Saturdays (Easy an estimate, Normal a range, Hard none), the paid house that covers the hall, and the target's ladder for the next Saturday's week. The folded Office and the Ready receipt show both prices. Port Adair's warning suggests a later date; its empty first house gets a priority line; Easy gives the expected draw and Hard Stan's line.
- *P2-4 and Play ahead:* a saved Saturday price is checked by the engine's own price rule, floor included, so a $0.25 save is refused at load rather than at the next week's run. The selector offers the road's range and four steps either side of Saturday's own, never every step between. Play ahead counts a one-time refund in when it judges a severe drop, and stops again when cash climbs back over two weeks of costs and then falls under again.
- *Fixtures:* a genuine 0.53.0 Television Bids save with Port Adair booked (packages/web/test/fixtures/tv-bids-0.53.0.json, recorded on the 0.53.0 page) and a 0.54.0 save with Saturday's own price committed before the Classic (tv-bids-0.54.0-classic.json). Web `scenarios`: the 0.53.0 save loads and plays to week 50 with one price a week, each night's rent the hall's, and Port Adair playing in week 50; the 0.54.0 save keeps its prices (week 44's Port Adair at $1.75 with the loop at $2.00, week 47 at $2.00, Saturday at $2.50). Engine `admission`: the owner's price holds through week 4's big show; the office's call and the owner's are marked; a mark without a price, or naming anyone but the office, is refused; the AI owner marks its own; `officeSaturday`'s four cases.
- *Browser checks:* 137 plays the 0.53.0 save from week 42 to 50 at the Office (no Saturday row, one price a week, Port Adair at the loop's price and its hall's rent). 138 opens the 0.54.0 save at the Classic's week: Saturday $2.50 and the road $2.25 on the Office, the office's own figure beside them, and the Classic at $2.50 with the loops at $2.25: Port Adair and the Classic each at their own price in one run. 139 plays a New Game across the calendar: a price set in week 1 holds through the loop weeks; "Same as the road" chosen in week 4 charges the road's that Saturday and clears the setting; the road goes up in week 5 and week 8's Saturday follows it; a price set in week 9 charges at week 12's Saturday and, across the five weeks to week 17's (weeks 13–16 have no Saturday), is still set and charged, while the loops follow the road. Check 135's 0.53.0 save drops the new mark with the price.
- *The harnesses on 0.55.0 (the page's New Game rules, the seeds each scenario is calibrated on), against I289's on 0.54.0:* Road to December wins 36% (33%), cash up 90%. The First Champion (main event 53%, office 35%) and the Vacant Belt (office 43%, veteran 48%, prospect 38% at $1.75) are unchanged. Channel 6, all three goals at its $9,000 gross: booker 63%, builds 58%, tease 68%, gives 30% (0.54.0 on the same seeds: 43%, 48%, 63%, 28%). Three Saturdays: the money route at $3.50 48% (12/25, unchanged), the local-loss star route 56% (60%), the Millbrook routes at 2,000 60%, 80% and 48% (0.54.0: 36%, 40%, 48%). `sim rent` from $50,000 at $0.27 a seat: the year ends +$9,021 (was +$5,942), the P10 lowest cash $7,966 (was $5,587), 4 folds in 100 (was 7) (RENT-REPORT; the band check holds). The calibration report is rerun on 0.55.0. The ownership rule moves none of these: the AI office's prices are all its own, so every harness reads the same before and after it. Two scenarios get easier with the per-town record, both for the same reason: Harbor City's Saturday no longer falls back to the road's price a month after its last big show, so September's show on Channel 6 grosses more and Millbrook's added Saturday in Three Saturdays draws a fuller house at the office's price. No bar is retuned here: Channel 6's booker is 20 points over where I289 set it and the best Millbrook route 32, so both are listed in the backlog for a retune.

**I293 (2026-12-07). Channel 6 and Three Saturdays retuned on 0.55.0.** Engine 0.55.0 (bars only, the admission rules' `withAdmission` layer). I292 found the per-town Saturday record made both easier; the user asked for their old win rates back. Each bar is swept on the scenario's own seeds, policies and New Game rules (`sim tv` and `sim saturdays` with `--moves on --halls on --admission on`), against the same run on 0.54.0.
- *Channel 6: September's gross $9,500 (was $9,000).* All three goals, by policy (booker, builds, tease, gives): 0.54.0 at $9,000 43%, 48%, 63%, 28%; 0.55.0 at $9,000 63%, 58%, 68%, 30%; at $9,500 30%, 40%, 53%, 15%. The gross comes in sellouts (Harbor City's 4,000 at $2.25 is $9,000, at $2.50 $10,000), so every bar from $9,001 to $10,000 gives the office's runs the same rates and none lands on the old ones: $9,000 leaves the booker 20 points over, anything higher about 12 under. $9,500 is the nearer for the booker, the verdict's reference, and of the bars that give it, the one that leaves a player at $2.50 room: 3,800 paid rather than a sellout. The Office's ladder now reads "To make $9,500: $2.50 needs 3,800 paid · $2.75 needs 3,455 paid · $3.00 needs 3,167 paid"; $2.25 can't make it.
- *Three Saturdays: Millbrook's final house 2,350 (was 2,000).* The town routes (one, two and three of his dates there): 0.54.0 at 2,000 36%, 40%, 48%; 0.55.0 at 2,000 60%, 80%, 48%; at 2,350 24%, 48%, 16%. The best route is back to 48% (12 of 25). The money (48% at $3.50) and star (local-loss 56%) endings don't read the bar and are unchanged.
- *Tests:* engine `admission` reads both bars; web `scenarios` reads Channel 6's goal text. Browser check 107 reads the $9,500 target and its ladder; check 129's town approach meets the higher bar.

**I294 (2026-12-07). The ring shot: the belt raise, the match finishes and the house's reaction (D200).** Engine unchanged (0.55.0): the page only.
- *The data:* the week's report keeps each title change it settled (`titleChanges`: match ID, night, new and old holder by wrestler ID, finish, title). `moment.ts` maps a report to its shot from those and the main event's line (`finish`, `winner`, `ids`, `broken`, `blowoff`, `fall`, `minutes`), the night's attendance and capacity. A bout without IDs, or whose winner the billed names can't tell apart, gets no shot.
- *The art:* `ringshot.ts`, an 80×48 pixel shot in three or four poses (0.55 to 0.9 s, at most 1.2), the faces, hair, masks and skin from the portraits' parts, the crowd sprite shared with the arena interior (which draws byte for byte as before, pinned by hash). The knee drop and the slam move the mat a pixel at the impact; the belt gets a glint.
- *Tests:* `moment.test.ts` (the mapping, a sandbox year's title changes and defenses, every shot's poses and timing, houses and reactions); browser checks 140 (the crowning: Show File hand-off, poses by time, skip, reload, reduced motion), 141 (a DQ called off at 390px) and 100 (the First Champion crowned in the ring).

**I295 (2026-12-07). Easy's Television Bids advice (D201).** Engine 0.56.0; saves from 0.55.0 load as they are.
- *The engine:* `ai/bids-advice.ts`. `bidsFiguresOf` reads the page's figures; `bidsAdvice` gives the plans (deal, counter, broadcast, Saturday, checkpoint, decision) and the recommendation: the face when the hour, with the counter pending, reaches the face's three towns at 0.75 or more, else the market; after the answer, an agreed station keeps the face and a refused one turns to the market. `bidsBroadcast` is each plan's weekly pick. In the counter's week (`recordWeek`) every plan airs the record: the biggest stars' bout that settles no likely headliner, the main event included, with the card's best talker, since the counter is answered on that week's audience alone. The new market's recovery fix is in the same version.
- *The harness:* `sim bids` adds `advice` (the recommendation, switching when told) and `advice-money`, `advice-face`, `advice-market`, and an advice section with the pass bar against the best fixed policy aimed elsewhere and aimed at the same ending. Judged once on seeds 101–160: `advice` 76.7% against `late-stars` 80.0%; bar 2, 18 of 29; the plans at their endings, money 68.3%, the face 71.7%, the market 45.0%. All three bars met as written. Short: the market plan trails `late-stars` (50.0%) and `late-slot` (48.3%) at its own ending, its estimate at the last call being cautious; and the record broadcast's gain on the counter is not uniform (30 agreed against the booker's 21 on 101–160; 25 against 28 on the retired 41–100).
- *The page:* the plans sit with the letters (`#bids-plans`; on Easy `#bids-recommend`, a Recommended badge and "Answer as this plan does"), the new market's row has "Book it as the plan says" on Easy, the broadcast has the plan's pick with its reason ("Use the plan's pick"), and the priority line carries the checkpoint, tier 1 when behind or switching. The followed plan and its face are kept in the save (`bidsAdvice`), so the page follows the harness's `advice` policy; the one difference left is the Classic's price, which the harness sweeps.
- *Tests:* engine `bids-advice` (17: plans by level of figures, the recommendation, switches, checkpoints, the record week's broadcast for every plan and with a guard pair). Browser check 142: Normal lists the plans with no pick, Hard shows none; on Easy, territory 21 played by the advice recommends the face, sends the counter for the fourth station, turns to the new market when refused, takes the network, books Port Adair's Saturday at the last call and wins (the plan's pick aired every week but 41, when the network is signed and not yet on the air).

**I296 (2026-12-07). Easy's Three Saturdays advice (D202).** Engine 0.57.0; saves from 0.56.0 load as they are.
- *The engine:* `ai/saturdays-advice.ts`. `saturdaysFiguresOf` reads the page's figures (his terms and dates, the prospect while he's on the roster, the manager's terms, each local's first match with him, the booker's forecast for the first meeting from his first week, the office's Saturday house at $3.50 with his lift, his dates' net against the line, Saturday's price at the takeover); `saturdaysAdvice` gives each plan's price, word to the manager, main event and checkpoint, and the recommendation. A new run records Saturday's price at the takeover (`takeoverPrice`); the office's Saturday forecast is in the engine (`saturdayForecast`). With it, a fix: on a Saturday week the loop card's shortage is counted without the visiting star, who works the Saturday only, in the engine and the card builder (a loop only he could have filled stopped the run).
- *The harness:* `sim saturdays` adds `advice` (the recommendation, switching when told) and `advice-money`, `advice-star`, `advice-town`, the advice columns in the CSV, and the advice section with the pass bar. `local` and `local-loss` leave a prospect who has left alone. The page's rules need `--admission on`. Judged on 401–500 under them: `advice` 70.0% against `town2` 64.0%; bar 2, 15 of 36; the plans at their endings, money 47.0% (`cash` 47.0%), the star 49.0% (`local-loss` 47.0%), Millbrook 64.0% (`town2` 64.0%). All three bars met. Short: the recommendation never ends on money, and the money and Millbrook plans only tie the fixed policies that play the same route.
- *The page:* the plans sit with his terms in the Office (`#sat-plans`; on Easy `#sat-recommend`, a Recommended badge and "Set this week as this plan does"), the Cards carry the plan's main event on Easy ("Book it as the plan does": the pair on top of the booker's card, the rest as he booked it, as the harness does), and the priority line carries the checkpoint, tier 1 when it switches or slips. The followed plan is kept in the save (`satAdvice`).
- *Tests:* engine `saturdays-advice` (17: the provisional pick, the checkpoint's switches, each plan's price, word and main event, the hedge, the figures from a world), `assist` (the loop's sizes on a Saturday week with a visiting star) and `three-saturdays` (seed 421's week 27 runs a three-bout loop). Browser check 143: Normal lists the plans with no pick, Hard shows none; on Easy, territory 16 played by the advice recommends the star plan, sends his second date to Millbrook, turns to Millbrook when the manager won't put the prospect over, and wins there.

**I297 (2026-12-07). The 0.57.0 review's fixes: the plan the owner chose, the real dates, one Port Adair estimate, the office's Saturday price, the ring shot's data.** Engine 0.58.0; saves from 0.57.0 load as they are. The designer chose fixes only, with the office's price as Saturday's first option; the advice decides as it did, and both judged runs were repeated to show it.
- *The plan the owner chose:* the Office remembered its recommendation as the plan followed. A plan is now chosen only by the owner's own act on Easy (a plan's "Answer/Set this week as this plan does", "Book it as the plan says", "Use the plan's pick" on the air), kept with the week as `planPick` and saved as `bidsAdvice`/`satAdvice` when the week is played. The advisers name the reason: `kept` only for the plan chosen while it is open; `lost` when it can't make its ending and nothing takes over (never `kept`); `deal` when no plan is chosen after the answer, or the one chosen was for another deal than the one taken by hand; `none` when no ending is open on the deal taken; Three Saturdays' `pick` before the owner has chosen. The priority line reads "Following the Office's plan: …" for a plan chosen, "The Office recommends: …" otherwise, and the reason itself when the plan switches, is lost or a deal was taken by hand. The harnesses always follow a plan, so none of the new reasons changes what they do.
- *The plans box says so:* once the owner chooses a plan other than the recommendation, the plans box at the Office leads with "Following the Office's plan: X. You chose it. The Office recommends Y: …", marks the chosen plan Chosen (its button pressed), and keeps Recommended on the other; in the letters' week the priority line is the letters', so the box is where the choice shows. Both scenarios' boxes. In the Bids, before a deal is taken, a plan is chosen for that week's answer only: the next week's advice recommends by the hour's reach, as the engine and the harness do (a counter refused in week 40 turns it to the new market in week 41, whatever was chosen in week 40); once a deal is taken, the plan chosen stands.
- *Three Saturdays on the real dates:* the manager's answer, once given, stands for the star plan whatever the first match rated; with no first meeting and only his last date left, the star plan is lost. The Millbrook checkpoint counts a date he worked there (`worked`, new in the figures) or one still to come there, and is lost once the Saturday after can no longer move there. After the first match the star plan's checkpoint names both of the ending's own needs: Star Power +10 on the takeover (`prospectGain`, new in the figures) and the Saturday after headlined before 3,000.
- *One Port Adair checkpoint:* on Easy the plan's line carries the new market's checkpoint and its one action (at the last call, its booking, tier 1, with a link to the Office); the generic "Book Port Adair" line is for Normal. The plan's estimate and the booking row's are one figure: `marketToday` at the Saturday price the Office's draft holds, the two best known there on top and the next two below, against the 1,300 the ending needs; at the last call the row says how many short it is (information only: booking below target, and the money plan's projection, are backlog 69).
- *Saturday's row:* "The office's price ($X)" is its first option, the price the office would set from that town's record; chosen, Saturday is the office's again (`saturdayBy: office`, the price recomputed on the road's final price when the decision is made), and a plan whose price is the office's sets it. Saturday's figures and the new market's lines are no longer cut at three lines. Easy leads with the central estimate and the gate, the range in a detail; Normal keeps the range.
- *The ring shot:* new reports keep the winner's ID (`winnerId`), so a main event between two billed the same gets its shot; older reports read it from the billed names. The pictures revealed once are remembered per run, not per page. A disqualification, a draw or a broken finish is "a full house behind the ropes", not "on its feet".
- *The judged runs repeated on 0.58.0:* `sim bids --seeds 101-160`: `advice` 76.7% against `late-stars` 80.0%, bar 2 18 of 29, every advice row as I295 recorded. `sim saturdays --seeds 401-500 --moves on --halls on --admission on`: `advice` 70.0% against `town2` 64.0%, bar 2 15 of 36, every advice row as I296 recorded.
- *Tests:* engine `bids-advice` (20: the new reasons, a deal taken by hand, staying local) and `saturdays-advice` (22: `lost` not `kept`, a Millbrook date worked, the Saturday after out of reach, the manager's answer standing, no meeting with the last date left, `pick`); web `moment` (the recorded winner, two billed the same) and `report` (`winnerId` kept). Browser checks: 142 raises Saturday's price at Port Adair's last call (the row says how short, the plan stops booking it, put back it books again, and the plan's estimate is the row's); 143 reads the new priority wording; 144 (new) picks the plan the Office didn't recommend, takes the hour by hand, and reads Saturday's and the new market's lines at 390px; Saturday's own price over the calendar now hands the price back to the office.

**I298 (2026-12-08). The 0.58.0 review's P1: 0.57.0's saves load as they are.** Engine unchanged (0.58.0): the page only.
- *The finding:* I297 said 0.57.0's saves load as they are, but `COMPATIBLE_ENGINES` stopped at 0.56.0, so the 0.58.0 page offered only a rebuild, and nothing at all for a save without its decision log. A 0.57.0 save also kept the Office's recommendation as `satAdvice` (0.56.0's and 0.57.0's as `bidsAdvice`) without the owner choosing it, which 0.58.0 reads as his choice.
- *The fix:* 0.57.0 joins the compatible engines. A save from 0.56.0 or 0.57.0 (`LEGACY_ADVICE`) loads without its `bidsAdvice`/`satAdvice`: the world, the deal, the booked dates and the decisions stay, and the advice recommends from them until the owner chooses. A save made on 0.58.0 keeps its choice.
- *Tests:* a genuine 0.57.0 save recorded from the 0.57.0 page (`packages/web/test/fixtures/three-saturdays-0.57.0.json`: Three Saturdays, territory 16, Easy, week 23 played, no plan chosen, `satAdvice: star`); the `scenarios` unit test loads it without its advice, keeps a 0.58.0 save's choice, and drops a 0.56.0 save's `bidsAdvice`; browser check 145 loads it as it is, with and without its log, finds the Office recommending rather than following, and plays the next week.

**I299 (2026-12-08). The 0.58.0 review's P2s and P3s: plans the owner changes, Saturdays on the real calendar, one Saturday price.** Engine 0.59.0: the advice only; the world's rules are unchanged, and 0.58.0's saves load as they are.
- *Changing plans:* a plan's button sets its moves into the Office's draft and records the plan as chosen (`plan-draft.ts`). Choosing another plan, or none, withdraws the moves the last plan supplied that the owner left alone, and keeps his own edits. A move he changes after the plan set it marks the plan Edited and names the change. The Cards desk's "Book it as the plan does" records the choice as the Office and the Broadcast do. A plan picked this week is kept as played only when the week's answers made its moves or booked its bout, so Play ahead can't settle a week under a plan it didn't follow. The week log records the pick, and a rebuild restores both the plans played and a pick not yet played. A deal signed by hand that rules out the chosen Bids plan clears it. When the owner's plan differs from the recommendation, the Office shows "Your plan · X" and "Office recommendation · Y" on separate lines. The pre-deal Bids button reads "Use this plan's answer this week".
- *Three Saturdays on the real calendar:* the checkpoint, the moves and the manager's count read one list of dates: worked, still to come, and still movable. A past date booked in Millbrook that he never worked no longer stops a visiting date from moving there. The manager counts the dates actually left, not a fixed one. The advice switches only to a plan still open; with none open it says so ('closed'), not Millbrook. Under the manager's refusal, the checkpoint still states what the ending judges: Star Power +10 and a 3,000 house. If the prospect never faced him, it says so rather than "0★ before 0".
- *One Saturday price:* the Port Adair forecast, the plan's estimate and the submitted decision all use the price the Office will submit: the office's own while it sets Saturday, as the selector shows. At the last call itself, a market below the bar is behind, not lost: "N short at this price. Last chance to book." Lost is reserved for the call having passed. Once played, the row and the goal show the house it drew. The estimate keeps its assumption in view (the two best known on top, the next two below, at the price).
- *P3s:* after "Book it as the plan says", "Week 50 selected · confirm at the Office." replaces the same imperative. The plan's checkpoint sits beside the market control, so a big show's priority can't take it away. The market row's lines span the control's columns. There is no blank line under the opened Saturday range. The reveal memory moved to `reveal.ts` with tests, including a second run in the same tab. The ring shot's reveal key carries the outcome, so a rebuild that settles the bout another way plays its own shot.
- *Tests:* engine unit tests for a missed Millbrook date (a switch to money, 'closed'), the manager counting an unspent date, a visiting date moving past an unworked booking, and the market behind at the last call and lost after it. Web unit tests for the plan draft (`plan-draft.test.ts`), the reveal memory, a packed report keeping the winner between two billed the same, and the outcome in the reveal key. Browser checks:
  - 142 now expects the last-call wording and the selected-week status.
  - 146 covers switching from Millbrook's plan to A local star's: Millbrook's week-28 move is withdrawn and the week-26 hedge kept. The owner's plan is named apart from the recommendation. An edit is marked and then cleared. The plan played, and the one picked after it, survive a rebuild.
  - 147 checks the Office's Saturday price after a road edit.
  - The missed visiting date and an edited main event are covered by the engine and plan-draft tests, not by a browser run.
- *Harnesses:* `sim saturdays --seeds 401-500` (moves, halls and admission on) is identical to 0.58.0's row for row. `sim bids --seeds 101-160` changes only the advice policies' rows (21 of them), because the market plan now holds through the last call and switches a week later. The wins are unchanged: advice 46/60, advice-market 47/60, advice-money 43/60, advice-face 46/60, against late-stars 48/60.
- *Generated docs:* the calibration was rerun on 0.59.0 (`sim harness --seeds 1-100 --rerun LENGTH_RULE=0 --rerun-seeds 1-100`), and every measure is unchanged. The interaction map was regenerated, and only its stamp changed.

**I300 (2026-12-08). The text pilot (docs/TEXT-PLAN.md, backlog 57): three screens say each thing once, in the place it's used.** Page only. The engine and saves are unchanged. Reports saved before the pilot read as they did: a decision line with no kind is a call.
- *Three Saturdays opening:* the manager's wire comes first. His terms follow, with the counter's deadline as a civil date ("open until Sat. June 21") and "See his terms" in the same panel. The three endings come from the one function the goals use. The booker's line is tied to the plan the Office shows. The promotion's history moved to its card behind the crest.
- *Three Saturdays Office:* the booking slip is the one surfaced object. It shows his face, his name and date, one action ("Review terms", "Review his dates") and the deadline. His block is the only home for his terms, and they're priced at the draft's Saturday price. The towns' explanation folds behind a "?" on the Town column.
- *Price rows, every scenario:* control → consequence. The road row has − and + steps around the select and the paid crowd beside it. Last week and the forecast's assumptions, and the paid seats needed to cover rent, sit in two folds. A town that won't cover its rent is warned on Easy with the shortfall and on Normal without a number. Hard gets nothing. The Saturday row gives the effective price, the consequence on its line, and one date · town · cover line. The roster is one Talent button with one status line.
- *Broadcast desk, every TV scenario:* one status line (phase, episode, judged weeks at the bar, last week). In a counter week the target is its own line ("This week's audience answers your counter: 22.5 or better."), and every choice's audience is set against it. Choices are named by what they do ("Settles a pairing", "Keeps the rematch open", "Interview only"), with Booker's pick and Plan's pick as badges. "How TV affects the gate" is open until the first airing and folded after.
- *An ordinary week's results:* Your calls holds only what the owner set: a price, his main event, a refusal answered, a signing or release, his broadcast pick, his answer in the scenario. A week left to the booker has none: what is his is worked out when the week is recorded, as what the answer that played changed from the office's proposal for that week (`ownerCalls`), so the office's own signing in a delegated week isn't his, and nothing is kept outside the week's answers. The approval of the booker's card is kept on the bout's record. Cash goes beside the money, a broken finish under the nights, and every feud ending in one line. The thin-town hint is one line with its lever ("Lone Pine: 153 of 600, under the forecast. One visit isn't a trend."), and what it means is folded under it. The foot reads "Open a night for its card."
- *Controls, everywhere (decision 7):* three degrees of depth: one copper primary that moves the week on, raised secondaries, and flat links. Every control has the accent focus ring and nothing moves under reduced motion. Decision 9: the plans' "Set this week as this plan does" is a secondary button.
- *Measured* (`measure.cjs`, the same four screens, words / prose words of 8+ word sentences / height in px; phone and desktop):

  | Screen | Before | After | Target |
  |---|---|---|---|
  | Three Saturdays opening, Normal | 330 / 246 / 1,363 · 819 | 170 / 91 / 918 · 551 | ~90 words besides the goals (129, of which 91 prose); half the height (67%) |
  | Three Saturdays opening, Easy | 330 / 246 / 1,363 · 819 | 181 / 109 / 939 · 551 | as above |
  | Three Saturdays Office, Normal | 613 / 311 / 2,162 · 1,588 | 494 / 213 / 1,964 · 1,442 | prose down a third (−32%) |
  | Three Saturdays Office, Easy | 646 / 346 / 2,273 · 1,625 | 566 / 271 / 2,158 · 1,539 | prose down a third (−22%: the plans' lines stay) |
  | Broadcast desk, Bids Easy | 703 / 566 / 2,582 · 1,736 | 566 / 426 / 2,254 · 1,576 | under 60 words before the first choice: missed (~130 with Easy's plan block; ~80 without) |
  | Ordinary results, Road | 311 / 116 / 1,419 · 885 | 237 / 64 / 1,233 · 776 | no sentence said twice: met |

  The opening's word count is met and its height isn't: the telegram and the endings list keep their room. The desk's miss is the plan block and the booker's line on Easy. Folding them is the rollout's call, not the pilot's.
- *Spec corrections (found mapping the code):* the road row had no id and now has `#price-row`. The Port Adair price fix was already in (check 147). No check read "Monday to Friday". Only check 128 reads Three Saturdays' `intro-*` ids. Only check 142 reads `#broadcast-plan-use`. There was no 44px rule, so new controls get 44px at phone width and old ones are unchanged. Checks 112 and 114 wait for `#front-page`, since a booker's week has no Your calls.
- *Checks:* new 148 (one copper button per screen, raised secondaries, accent focus ring, the step pill, still under reduced motion), 149 (the road row at each level, from the keyboard, the towns adding up) and 150 (the three screens' questions in one walk, including the champion's word on the Cards that 128 left untested). Updated to the new wording, not loosened: 14, 22, 23, 27, 28, 42, 58, 60, 74, 94, 95, 101, 112, 114, 128, 134, 135, 138, 139, 142 and 144. Check 67 measures the road price's stepper as one control (its phone buttons are 44px touch targets) and holds only notes beside a control to the notes column, since the Talent row's line spans the row. Check 94 reads the booker's approval from the saved report, as the bout's record does. Unit tests cover the copy helpers (`results-copy`, `broadcast-copy`, `saturdays`, the price row's `stepPrice` and `rentWarning`).
- *Played:* routine weeks read screen by screen for anything said twice (Three Saturdays on Easy and Normal, weeks 23–28; the Television Bids on Easy, seed 21, weeks 40–42; no page errors; the calls were the ones made). The results screen's night-by-night card repeated the front page's title, visitor, bids and move lines; it no longer does (check 128). Three repeats stay for the rollout, all in the Office's plan system the pilot didn't touch: the Office's top line quotes the suggested plan's check (Stan's forecast, Port Adair's draw and the plan's target); each Bids plan card repeats the same last-episodes figure; and "Take the … offer this week" is both a plan's note and an answer's label. They are the first facts for the "one home per fact" system.
- *The whole-branch review:* three fixes before the merge. Your calls had been kept as a separate save field set at the Office's Review cards: the office's own signing showed as the owner's in a delegated week, the field didn't survive a reload, and reopening the Office then using its proposals left it stale. Now it is worked out at the week's record (above), and the field is gone (`ownerCalls` unit test; check 150 reloads between Review cards and the run). On Normal, what the Saturday estimate assumes was only a tooltip, out of reach on a phone; it is a detail beside the estimate, as Easy's range is (check 135).
- *Next, the rollout (backlog 57):* the same pass, screen by screen: the other scenarios' openings, the Cards desk, Feuds, Roster, the Books and the Inbox. The game-wide icon vocabulary and the 8-bit art (decision 6). The desk's plan block on Easy.

**I301 (2026-12-09). The Office's plans, said once (the rollout's first slice, backlog 57; docs/superpowers/specs/2026-12-08-office-plans-design.md).** Page only. The engine and saves are unchanged.
- *The Office's top line on Easy* is the followed plan's status: "Money · on track", "A face · behind", "The new market · out of reach" (`planStatus`: ahead and on are both "on track"). On a deal taken by hand it says so: "On the deal you took: A face · on track". A switch or a lost plan is still said as news. The checkpoint's figures and its fix live beside the plan's control: its card in Three Saturdays and at the letters, and the new market's row after. They reach the top line only in the weeks with no such control (after the letters, with no market open), figures before the fix. A big show's priority can take the top line, which is why the control keeps them.
- *The repeats, fixed where they sit:* the last episodes' average is said once on the Bids Office (`#bids-average`, beside the recommendation or the plans' lead; the counter's help no longer says it too); a plan row's note no longer repeats the Deal line; the record checkpoint's sentence keeps the bar, not the average.
- *The broadcast desk's plan block is one line:* "{Plan}: {why}" and its button. On Easy the pick is badged where it's listed: the option it airs, the second bout in an hour, and its speaker in Who talks (added to that short list when he isn't in it; "No interview" when the plan wants none). When no choice above the fold airs the plan's bout, the block names the bout once instead. Opening the fold to show it was tried and measured: about 330 words more. A followed plan is Easy's only, so the block is too.
- *Two Office minors:* "Opening price…" only before the first week (after it, the forecast, or on Hard "no loop nights ran last week"); the Saturday slip's button lands on the live ask: the counter, else the loss question, else his towns.
- *Measured* (`measure.cjs`, words / prose words / height in px, phone · desktop):

  | Screen | Before | After |
  |---|---|---|
  | Three Saturdays Office, Easy | 566 / 271 / 2,158 · 568 / 276 / 1,539 | 548 / 265 / 2,097 · 550 / 270 / 1,519 |
  | Three Saturdays Office, Normal | 497 / 213 / 1,982 · 499 / 218 / 1,442 | unchanged |
  | Bids Office, Easy | 930 / 611 / 3,918 · 932 / 616 / 2,203 | 882 / 574 / 3,723 · 884 / 579 / 2,203 |
  | Broadcast desk, Bids Easy (week 40) | 566 / 426 / 2,254 · 566 / 426 / 1,576 | 591 / 451 / 2,360 · 591 / 451 / 1,641 |

  The desk's words before the first choice, the 60-word target: missed. Week 40, where the plan's bout isn't among the choices, went from 140 to 135. Later weeks went from about 117 to 93–97. What remains is the status line, the booker's advice and the plan's why. The measured desk grew by the plan speaker's own row in Who talks: the plan wanted a talker outside the top three.
- *Checks:* 128 (the slip's button focuses the loss question in his last-date week), 142 (the top line's status, the status alone where the market control has the figures, no doubled full stop, at most one plans box, the average once, also with a counter drafted, the desk's one line and badges), 143 (the Saturdays top line is a status or a why, with no figures), 144 (the deal taken by hand says its plan's status). Unit: `plan-status.test.ts` (`planStatus`, `sentences`), `price-row.test.ts`.
- *The whole-branch review:* five fixes before the merge. A behind plan's line read "behind. {fix}.. {figures}"; it is now joined by `sentences`, with the figures before the fix. The fix was said on the top line and beside the market control; now only beside the control while it shows. With Easy's market estimate shown, the money and face plans' figures were dropped from the control, so the Office lost them at the last call; only the market plan's (the same house) give way now. The counter's help repeated the average. The deal sentence capitalised the plan's name mid-sentence ("On the deal you took, The new market…"), and its weeks never said the plan's state.

**I302 (2026-12-10). Signature moves parked (D203).** Engine 0.60.0; 0.59.0's saves load as they are.
- *Engine:* `signatureMoveId(world, id)` names a man's move without the move rules; `barsOf` gains a `withoutMoves` layer for worlds with halls and admission but no moves. The harnesses default to a new game's rules (moves off, halls and admission on); `--moves on` asks for them.
- *The page:* New Game, the Office, the cards, the bill, the Courier, the program and the report lose the move rules' pieces (d25f806); the talent file's Signature move section names the move. Checks: 130 rewritten (a new sandbox run has no move rules and names the move; a 0.52.0 save keeps its moves), 131 retired.
- *The retune* (moves on vs off, halls and admission on; the anchor is each scenario's shipped policy):

  | Scenario | Seeds | With moves | Without | Change |
  |---|---|---:|---:|---|
  | Road to December | 1–100 | 36 | 28 at a sellout; 33 at 85% of the house | the Classic draws 85% (was a sellout); 3.75★ would have won 42–48 |
  | First Champion | 1–40 | 53% at 3★ | 45% at 3★ (2.75★: 63%) | unchanged: 3★ is the nearest |
  | Channel 6 | 1–40 | 30% | 30% | unchanged ($9,500) |
  | Vacant Belt | 1–40 | 43% | 40% | unchanged (no rule layers) |
  | Three Saturdays | 1–25 | same endings | same | unchanged ($4,500, 2,350) |
  | Television Bids | 1–40 | advice 95% | 93%, every policy within 2 | unchanged (1,300) |

- *Easy's Three Saturdays advice:* without the move rules a town's talk fades week to week, so the later Millbrook date is the better one (town1/2/3 56/60/64% on 401–500, against 50/64/35% with moves). The Millbrook plan now moves his last date that can still move. Judged on 401–500 and on fresh seeds 501–600: `advice` 67.0% against `town3` 64.0%, and 69.0% against `town3` 69.0%. Bar 1 (5 points over the best fixed policy) is missed on both; bars 2 (17 of 36; 14 of 31) and 3 are met on both. One more change was tried, dropping the star plan at the checkpoint when the prospect hadn't gained (at ≤0 and ≤3): worse on both (60%/67%, 59%/64%), so reverted. The designer chose to ship with the miss recorded; a further advice redesign is in the Parking lot (72).
- *A crash fixed (it was on main too):* on seed 582 the prospect left at the top of his last date's week and the advice, and `local-loss`, still asked the manager for the loss. The advice's figures and the harness now treat a man who goes at the top of the week as gone.
- *Outside the spec's tolerance ("within a seed or two" of the old win rate):* Road to December wins 33 of 100 against 36 before (every share at or below 85% wins 33; 3.75★ would overshoot to 42–48), and First Champion 18 of 40 against 21 (2.75★, the next step, wins 25). Both are the nearest steps the goals have; they are a few seeds harder than before.
- *The whole-branch review:* three fixes before the merge. A run saved before 0.60.0 still plays under the move rules, where Millbrook's earlier date is the better one; the advice now knows (`SaturdaysFigures.moves`) and picks the date it picked before for those runs (unit test). The result lines no longer name a move ("beat X with his Y") on the ring scene's caption or the night's lines, for old runs too; check 130 guards it on the 0.52.0 save, though that save's main events won no fall in the weeks played, so the guard has not been seen to fail. Check 146 follows the new Millbrook pick (weeks 27 and 28).

**I303 (2026-12-10). The hiring allowance's refunds (D204; docs/superpowers/specs/2026-12-10-hiring-allowance-design.md).** Engine 0.61.0; 0.60.0's saves load, and their allowance records charges from its next signing.
- *Engine:* `Allowance.charged` holds each drafted or signed man's charge; the weekly tick returns it on a retirement or an unchosen departure while the allowance is open and emits `allowance_refund` (an office memo, "Re: his charge"). A man let go who also retires returns nothing.
- *The page:* `packages/web/src/allowance-copy.ts` writes the results line, the caption, the rule and the room to hire (`roomToHire`: the last four weeks' gate less payroll, a week). The room shows in any game without an open allowance, written scenarios too. A Sign button the allowance can't cover carries a visible "more than is left".
- *Checks:* engine tests for each departure kind, the top-of-week-9 case and an old save; media tests for the memo; browser check 50 reads the new caption and check 151 forces a retirement in week 1 (by editing the save) and reads the line, the memo, the caption after the refund and, at week 10, the room to hire.

**I304 (2026-12-11). The Inbox on 1952 paper (D205; docs/superpowers/specs/2026-12-10-inbox-paper-design.md, docs/superpowers/plans/2026-12-11-inbox-paper.md).** Engine 0.62.0; 0.61.0's saves load as they are and keep their stations' letters and their past memos.
- *Media:* `renderItem` returns a `Paper` (`packages/media/src/paper.ts`: letter, memo, slip, wire, clipping); `stationery.ts` makes up, from stable ids, the names, addresses, exchanges, clock times, routing codes and a rival office's home town no item stores (never a game town, never a world name). The station and network letters (`report.ts`, `bidspaper.ts`) and the clippings are papers too; a saved report's old text is drawn through `legacyPaper`.
- *The page:* the Inbox is the pile (`#inbox-rows`, `#inbox-desk`); each kind is drawn in its own face (Google Fonts, OFL, bundled: typewriter, Courier, letterpress, condensed sans, two hands), light on the desk in both themes; the broken-finish dialog's evidence and the results' papers draw the same components.
- *Engine:* `ChannelId` gains `telegram` (outside office, office audience, `jumped` only, exact, immediate); a `jumped` fact with a named office goes by wire from that office's promoter (its contact id), else by the booker's memo. `age` on the retirement, jump, vacated belt and refund facts; `signedWeek` on deals. New call letters in `sim/tv.ts` and `sim/bids.ts`.
- *Harness:* the paired runs (seeds 1–8, 6 years) on 0.61.0 and 0.62.0 are identical apart from the version.
- *Checks:* engine tests for the wire's routing, the added facts and the call letters against every real sign found; media tests for each paper; browser checks 152 (the pile), 153 (an empty Inbox, a 0.61.0 save's memo, a slip) and 154 (a jump to a named office arrives as the promoter's telegram).

**I305 (2026-12-11). The page's television speaks 1952 (D206).** Engine 0.62.1: the Channel 6 finale's goal line says "the last 6 broadcasts"; nothing else the engine does changes, and 0.62.0's saves load as they are.
- *The page:* every on-screen "episode" is a broadcast, nothing is taped (the broadcast goes out live), the trial weeks are trial broadcasts and the station pays its fee, across This Week's stops and priorities, the broadcast desk, the Office dates and the offer, the rundown, the Books' TV panel and archive, the year's end, the Bids screens and the scenario blurbs.
- *Checks:* `packages/web/test/era-words.test.ts` reads every string literal in `packages/web/src` and the engine's scenario text with the TypeScript parser and fails on "audition", "tape(d/s)", "taping", "pilot fee" or "episode(s)"; browser check 101 also reads the whole page at the desk and in the Books; checks 101, 103, 105 and 132 expect the new words.

**I306 (2026-12-11). Falls, draws and stipulations (D207; docs/superpowers/plans/2026-12-11-falls-and-draws.md).** Engine 0.63.0; 0.62.x saves load without the finishes rules and play as they did.
- *The engine:* `world.finishes` (the rule flag, in the rules version); `MatchBooking.falls` (`'2-1' | '2-0' | '1-1'`) validated with its stipulation and finish, carried into the outcome, the `match_result` event, the pair's meeting and the week's record; `SWEEP_STARS`, `SWEEP_TRANSFER` and `PACED_STAMINA` in `sim/stipulation.ts`; falls legal on the loop under the rules; `fitToShow` leaves a draw whole; a broken finish, a refusal's DQ, a substitute and a crowning each say what happens to the score; the first fall from a hash of the bout and the week; loser leaves town's `away` status, `awayWeeksLeft` (12 weeks), `returnedWeek` and the `left_town` and `returned` events.
- *The booker:* `ai/finishes.ts`, a pass after each bout's idea (`finishBout`): draws between even men (P_DRAW 0.65, a title draw 0.3 on a big show), falls on about half of main events of 20 minutes or more, the score mix, the other three stipulations on a big show's blowoff only, with the reason line; `fitFinishes` drops draws a card can't hold; the builder's Suggest shares it. Two warnings: a stale stipulation, and loser leaves town on the planned December headliner.
- *The page:* the builder's Stipulation step (folded, the booker's pick, closed options with their reason), Time-limit draw in the finish table, the fall score under a falls finish, draws in the editor's and the feud script's lists, and `slotOk` keeping the new fields (`web/src/finishes.ts`); the result words (`web/src/finish-words.ts`) in the results, the headline and lead, the clipping and front page, the ring scene, the feud rows, the records, the report and the end screen; the bout's line, the running order and the receipt say "a 30-minute draw" or "wins in straight falls"; an away wrestler stays on the Roster as "away, back week N" and comes back with a line in the week's results.
- *Measured* (`pnpm sim finishes --seeds 1-100 --setup 1-3000`, docs/FINISHES-REPORT.md): draws 8.8% of bouts, falls on 47.9% of main events, 2–1 71.0%, 2–0 24.2%, 1–1 4.8%, big-show title draws 8.6%; every first week of 3,000 seeds legal; gates, stars and heat within a hair of the rules off; folds 6 of 100 either way on 1–100 (higher on the calibration's seeds, recorded). The storylines' goals were rerun on and off and three moved (D207).
- *Checks:* engine `finishes.test.ts`, `stipulation.test.ts`, the booker's mix test (16 seeds × 52 weeks) and the old-world hashes; web `finishes.test.ts` and `finish-words.test.ts`; `book-top.test.ts`; browser checks 155 (the loop's Stipulation step, a phone's width, a 30-minute draw), 156 (a big show's four stipulations, the cage closing the DQ, a 2–0 through to the receipt, the results and the Courier), 157 (loser leaves town away and back) and 158 (a 0.61.0 save with no Stipulation step or draw).
- *Final review:* the booker's call is made afresh each week (the match id carries the week) and a vacant belt's main event is never a draw; a paced bout (falls or a draw) runs long only past twice the pair's stamina, in the forecast and the results' "Ran long" (`report.ts`); the running order takes a card the engine accepts (a swapped-out or moved blowoff drops a blowoff-only stipulation, a minute floor on every length); and when the owner's lengths leave no room, the booker gives up a falls or a draw he chose himself, lowest bout first, so his bout can be cut to 5 minutes (`completeCard`); a stipulation or finish the owner chose is kept. A broken finish that opens a week is answered with the booker's advice in the browser checks' Office wait, as the harness's owner does.

**I307 (2026-12-11). The help layer and the Free agents page (D208; page only).** Engine 0.62.1, unchanged; saves load as they are.
- *The page:* `helpCard(id, label, sections)` in `main.ts` draws the help layer: a native `popover` card (top layer, light dismiss, Escape) opened by a `.help-btn`; the view's Escape handler stands aside while a help card is open. `help-copy.ts` holds the Talent card's words (`talentHelp`), `allowance-copy.ts` the allowance line (`allowanceLine`, replacing the visually hidden caption) and the room to hire as figures (`roomLine`). Tokens `--help`, `--help-bg`, `--help-ink` in light and dark.
- *The playtest fixes (D208):* `office-draft.ts` holds the Office's talent rule (`clearEchoedPicks`, `officeTalentAdvice`); `ownerInit` starts with no hire or release and marks the draft `own`, `ownerDraftOf` keeps a made decision's, and every reader goes through `weekOfficeDraft`. `tvOfferWaiting()` gates the hand-off and `#confirm-owner`; the owner's `pendingEdit` counts a television answer. `renewal-copy.ts` holds the renewal's advice, payroll line and help card. The roster and free-agent tables pin their first column and their `pin-act` column above 640px. The loop week's `#book-main` moved from the main event's row to the bar.
- *Checks:* `office-draft.test.ts` and `renewal-copy.test.ts` are new; check 114 takes the office's release by hand at each Office it confirms (the Mixed office's week-10 pick is the newcomer only if week 9's pick was taken) and finds "No roster changes" before it; 103 finds Review cards disabled and the hand-off closed until the offer is answered; 74 reads the payroll figure and the renewal help button; 125 finds Book a different main event in the bar; 151 finds the free agents' name and Sign columns pinned. `help-copy.test.ts` and `allowance-copy.test.ts` pin the words; browser checks 1, 13, 27 and 50 read the new lines, and 151 opens the help card, reads the departures rule in it, closes it with Escape and stays on the Roster, and finds no red in the Free agents table.

**I308 (2026-12-11). Settling an underpaid wrestler where the mark is (docs/superpowers/specs/2026-12-11-underpay-raise-design.md; page only).** The owner: "How you resolve underpaid wrestlers is very unclear." The mark said "Raise him at the Office", but the Office had no Raise; the button sat in the Roster row's pinned action column, only at the Office step.
- *The mark's fold carries the fix* (`underpay-copy.ts`, pure and tested): at the Office step, **Raise to {terms}** (Easy a figure, Normal the range, Hard his ask) and what it adds to the payroll for a year; pressed, **Raising ✓** with **Undo**. Outside it, when he can be settled: at the Office next week, at the renewal when his deal ends within `RAISE_CLEAR_WEEKS`, or, once the Office went in with his raise, "Raising him this week: the new deal starts when the week runs." Nothing for a wrestler away or leaving, or whose worth is back at his pay; at the Office, nothing when the Office can't raise him. Outside the Office the clear weeks count from next week's Office, the first that could raise him (final review).
- *The fold fits its column:* the Raise block wraps at the mark's 28ch, so it never runs over Pay/wk (check 75's overlap).
- *The Office lists them:* an **Underpaid** list under the talent line, each with the same Raise (or the renewal line); absent when nobody is short. Every control calls `talentRaise`, so the row chip, the fold and the list agree.
- *Help:* a Raises section in the Talent help card under personal deals.
- *Checks:* 81 (raised from the fold; the row chip and the Office list agree), 159 (raised from the Office list, undone from the fold, raised again; the cards step's marks).

**I309 (2026-12-11). Feuds: declared or grown, one table (D209; docs/superpowers/plans/2026-12-11-feuds-table.md).** Engine 0.64.0; 0.63.x saves load without the feud rules and play as they did.
- *Engine:* `World.feuds` (version 1); a program's `how` (declared or grown) and `by` (owner or booker); the owner's declare and drop on the week's cards; lapse, fade, cooling and one feud per wrestler; the booker declares his starts; premises open with a declared or grown feud. `pnpm sim feuds` sweeps the line (docs/FEUDS-REPORT.md): at 1.2 a year starts 25.9 feuds (6.9 declared, 19.0 grown), 2.9 running a week against 4.8 programs before, 19.2 blowoffs against 24.0, each hotter (6.04 going in against 5.49). Two booker bugs the sweep found are fixed (a partner out of the view; a drop freeing its wrestlers the same week).
- *The page:* `feud-table.ts` (labels, the start list, the fold's lines, ended pairs, the off-script week) and `book-feud.ts` (placing, asking, replacing, the card's slots), pure and tested; the Feuds tab is the table with Start a feud, the fold, Book this feud and its ask, the flag and Re-plan from here (`replanScript`, `PlanConflict.alt`). The goal panels and the Classic strip are on This week.
- *Checks:* the planner, Book a feud and Running feuds checks retired or rewritten against the table; a new check, "Feuds: declared or grown, one table".
- *Found by the checks, fixed:* a booker's feud call is kept only when the cards still book that pair (`bookedDeclarations`), so an owner who splits the pair is no longer refused at Run; the headliner note and the premise desk point at the Feuds tab; the shortlist and the Classic advice use the Classic's own blowoff mark (3.25★ under the feud rules on Road); Start a feud shows no projected stars on Hard; a started feud's premise shows on the desk; the Television Bids money goal, intro and finale read the retuned $26,000 bar.

**I310 (2026-12-12). The 0.64.0 playtest fixes (two playtest reviews and an art-direction review).** Engine 0.64.0 (the booker's fill changes in `ai/assist.ts`; saves load as they are).
- *A storyline that can't start:* under the one-feud rule a storyline whose man is still feuding was dropped without a word. `feudBlockers`, `blockedStarts` and `blockedWords` (`feud-table.ts`) name the other feud; the Feuds row reads "Can't start yet", the headliner panel says why, and one click ends the other feud (its script and unresolved plans too). Play ahead stops the week a start comes due blocked. `withDesk` drops only the blocked declaration, not the rest. Check 161.
- *The special attraction's dates:* the booker's fill (`completeCard`, `suggestBout`) spent a held attraction's date on an ordinary week; `pickHolding` keeps him for a big show unless nobody else fits, and the attraction line warns when the owner books him early. Engine test (seed 2, Kruger) and check 87.
- *The guide:* Step 3 moves to "Run the week" once the card is set, and the result step ends after the next week however it is played. Checks 38 and 40.
- *Stan's own calls:* the same-side warning on his running-feud pairing and his crowd note on his own screwy finish end with why he keeps it. Check 162.
- *Lengths under falls:* the length row never offers or marks ideal a length under the stipulation's floor (two out of three falls: 20), the owner's or his. Check 156.
- *New Game's mark:* the Road challenge and victory condition read the 3.25★ blowoff mark from the scenario's bars, not 4★. Unit test and check 73.
- *The season headline:* the Road finale's heading leads with what went right (a record night, a full or strong house, the score settled, money in the bank), then the worst miss: "A record night, an unfinished score" (`season-head.ts`, unit-tested); the won/lost line stays beneath. Check 1.

**I311 (2026-12-12). UI polish, first pass (spec `docs/superpowers/specs/2026-12-12-ui-polish-design.md`; plan `docs/superpowers/plans/2026-12-12-ui-polish.md`).** Page only; engine 0.64.0, no rules or balance change; saves load as they are.
- *Five control kinds:* commit, secondary, quiet, disclosure and record link, each with default, hover, pressed, selected/open, focus and disabled states from tokens; one focus ring on every kind; `user-select: none` on controls, the card board, slots, tabs and the stepper. The Office's Review cards is secondary (it commits nothing, D180), so the Office has no commit button; `#confirm-owner` carries `data-main` so Delegate… keeps its place. Checks 65 and 148.
- *Type:* outputs (forecasts, comparisons) in bold Public Sans with tabular numerals, each figure kept with its label; Big Shoulders for the price in the stepper and one headline figure per surface.
- *Price steppers:* the road's and Saturday's prices are steppers (minus, the price, plus; arrow keys on the price as a spinbutton; 44px targets); the dropdowns are gone. The road's list is a window four steps either way of the draft price, so it has a floor and no ceiling (no Home/End, no aria-valuemin/max). Saturday's two toggles ("The office's price" `#sat-by-office`, "Same as the road" `#sat-by-road`) replace the mode select; stepping a followed price makes it Saturday's own. Checks 163, 164; suite helpers `priceOf`, `priceListOf`, `pickPrice`.
- *The house-fill strip:* each town's house as paid of capacity, with the forecast as a bracket on Easy and Normal (open past capacity) and, on Hard, the last house with its week instead (Hard sees no forecast). It sits in the Office's Forecast details, in the Books (the Paid and House columns are one House column now) and on the night's result. Check 165.
- *The minutes plot and the Star Power bar:* a range per length from the same forecasts as the length buttons, the lengths over the card's room shaded, Easy's centre as a dot, none on Hard; clicking a column presses its length. Beside each finish a bar of the Star Power it moves (the winner's swing once a winner is picked; before that clean 1, dirty ½, DQ ⅕, draw 0); none on Hard. Check 166.
- *Six marks:* Booked (roster, while the cards are being made), Locked · winner (running order), Winner (icon only beside the winner, so "X over Y" reads as before), W<n> (a deal running out inside four weeks: roster, Office deal line, wrestler file), Two faces / Two heels (card review), Due with a count (This week tab: a renewal, a refusal or a station's offer; no Inbox letter needs a reply yet). Locked, contract and due are focusable with their detail as the description. Lock already moved focus to the next bout; check 167 pins it with the marks.
- *Ids that moved:* `#sat-eff` removed (its reads use the stepper's `aria-valuetext`); `#price-halls` is a div inside the one Forecast details `#price-assumptions`, no longer its own disclosure; `#sat-range` and `#sat-why` sit in the new `details#sat-details`; new `#price-strips`, `.fill-strip`, `.min-plot`, `.sp-bar`, `.mark`.
- *Suite:* `fresh(browser, init, { touch })` opens a 390px touch phone; `finishWeek(page)` plays the rest of a week begun in the builder (playOfficeWeek's tail). Check 129's star approach was already failing on main (the prospect's first bout with Vane rates under the manager's bar) and is repaired here.

**I312 (2026-12-12). Painted portraits (D210; plan `docs/superpowers/plans/2026-12-12-portraits.md`).** Page only; engine 0.64.0, no rule change; saves load as they are.
- *Build:* `art/derive.ts` (sharp, pinned dev dependency) writes the heads, busts and `index.json`; `art/pack.ts` packs them and enforces the budgets; `build.ts` adds `#portrait-data`. The page is about 4.3 MB.
- *The matching:* `src/portraits.ts` (`readPortraitData`, `assignPortraits`, `portraitFor`, `paintedRef`), pure and tested on every written scenario, 50 sandbox worlds at the start (use counts within a set differ by at most one) and 10 played a year (no image repeats while one in its set is unused).
- *Repeats (final review):* when a set wraps, the oldest-used face was often an opening-roster veteran still on the books. Now a veteran's wear counts as four uses, since most prospects leave and veterans stay, and a set may take the next age band before repeating. Over ten sandbox seeds played three years, faces shared among wrestlers still in the territory fell from 28 to 14 (`portraits.test.ts` holds it at 16 or fewer). The rest wait on an arrival week in the engine: without one, no rule can tell who is still around without faces shifting.
- *The drawing:* `setPaintedSource` in `art.ts`; `portraitSvg` and `inkPortraitSvg` draw the painted image when the source gives one (`data-portrait` names it).
- *Checks:* `portrait-art.test.ts`, `portraits.test.ts`, the painted tests in `art.test.ts`; browser check 169 (a new Road game and the 0.63.0 save: every roster face painted, the Weasel's file, Stan's note in Three Saturdays, images decode, 390 px) and check 90's wall-poster faces.

**I313 (2026-12-12). The booker's call on each bout step follows the owner's choices before it (BACKLOG 77).** Page only; engine 0.64.0, no rule change; saves load as they are.
- *Found:* in Three Saturdays (territory 2, the local-star approach) the first date came out 1.43★, under the manager's 1.6★ ask. The builder marked the booker's call on the Stipulation and Time steps from the bare pairing (falls, 20 minutes), but the booker makes no finishes call over the owner's finish (D207), so once the owner chose the finish the bout locked as a straight 20 minutes the pair can't carry. Worked as the falls he called, the same bout rates about 2.0★, so the designer's fix (weigh stamina and the star ask, book straight when falls falls short) answered a problem that wasn't there and wasn't built.
- *Rule:* `askFor` in `src/finishes.ts`: the Winner and Finish steps compare against the bare pairing; the Stipulation step against the owner's winner, finish and blowoff; the Time step against those and the owner's stipulation. The Time step's floor, lengths, marks and forecasts follow that call, and a falls call is forecast paced.
- *Checks:* `builder-finishes.test.ts` (what each step asks the booker); browser check 129 drops its straight-match workaround, keeps the booker's call on each date, checks the first date's call is no stipulation at a straight length, and its minutes pick clicks the booker's own length.

**I314 (2026-12-12). The promo editor (D211; plan `docs/superpowers/plans/2026-12-12-promo-editor.md`).** Engine 0.65.0: new games take the promo rules; 0.64.0's saves load as they are and keep the booker's promos.
- *Engine:* `rel/promos.ts` (constants, `promoProblems`, `promoExposureMult`, `promoTerm`, `toneDrivers`); the tick settles each promo where segments settled, the after-promos once their bout has resolved, and emits `promo_effect` (with the anchor bout's id); `promoForecast` and `bookerPromoCall` for the page; `AssistCard.promoRows`, so "Booker finishes card" fits the bouts to the owner's promo rows.
- *Harness:* `sim promos` (docs/PROMOS-REPORT.md); every storyline's goal moved by two seeds or fewer under the rules, so none was retuned.
- *Page:* `src/promos.ts` (rows, places, time, words, drafts to segments, remapping after a rebuild); the drafts ride on the week's build (`SavedBuild.promos`) and the card carries the ready ones as segments; `report.ts` joins each night's promos to the card (`NightLine.promos`), and the save validates them. At desktop widths a "+ Promo here" point sits in the slot column on the line between
  two rows and takes no line of its own, so the card's first screen still holds the main event and the rows after it.
- *Found by the browser check:* the editor first ran the rows opposite to the card (a promo below the main event read "after the main event"), and "Booker finishes card" left no room for the owner's promos (a rebuilt card came out 106 of 100 minutes). Both fixed.
- *Found by the final review:* a self push at the rival with no bout between the pair built the feud's heat although no chapter happened (D211, cost a): it now gives the feud nothing that week, and only the show-up cooling applies; the bout row's heat forecast ignored the promo's focus (it now reads the pair's promo through `promoHeatPart`, the same as the booker's forecast); a Star Power change under one point read "+0" (it now shows tenths).
- *Checks:* `promos.test.ts` (engine and page), `assist.test.ts` (the promo rows), `report.test.ts`, `save.test.ts`; browser check 170 (Normal and Hard: a promo-only speaker before the main event, a self push after the opener, a flipped place, a promo that needs a place after a rebuild, the time bar, the results and the Talent file; a 0.63.0 save keeps "On the microphone"); check 82 reads the promo rows.

**I315 (2026-12-12). The painted scenes (D212; plan `docs/superpowers/plans/2026-12-12-scenes.md`).** Page and build only; engine unchanged, saves load as they are.
- *Build:* `art/derive-scenes.ts` (`SCENE_IDS`, `SCENE_SCALE`, `deriveScenes`), `art/pack.ts` (`packScenes`, `SCENE_BUDGET`); packed scenes 744 KB, the page 5.2 MB.
- *Page:* `src/scenes.ts` (`readSceneData`, `sceneText`, `letterTiles`, `tileCentres`); `art.ts` takes a scene source (`setSceneSource`, as `setPaintedSource`) and each drawing function draws the painting when its scene is in the file: `titleArtSvg`, `harborVenueSvg` (up to 400 units wide), `marqueeSwapSvg`, `arenaInsideSvg` (`sectionShares` splits the house by stand), `roadSceneSvg`, `smallHallSvg`, `buildingSvg` (towns B–E) and `courierPhotoSvg`'s backdrop.
- *Found by the browser check:* the scene block first sat after the script, so the first render (the title screen) ran before it was read and the empty read was kept: every scene drew in pixels. The block now goes ahead of the script.
- *Checks:* `scene-art.test.ts` (copies, boxes, bounds, pack, budget), `scenes.test.ts` (reading, words that fit, escaping), `art.test.ts` and `places.test.ts` (each painted branch, and today's drawing without a source); browser check 171 (the painted title and New Game venue with the Classic on the marquee, every image decodes, the words inside the frame at 390 px, Fairview's building on its world card). Checks 72 and 96 read each stand's share (`data-share`) in place of pixel seats, and 96 compares the replay with the mask IDs set aside; check 97 reads the week turn's text beside the picture, not the road sign's words.

**I316 (2026-12-13). Protect the card (the mobile playtest of 0.65.0 · a3945f4, BACKLOG 78).** Page only; no engine change.
- *A stray second tap ran the week (High 01):* on a phone Review cards and Run the booker's card sit in the same place in the bar, so the second half of a quick double tap (or a mouse double-click) pressed Run. The bar now ignores a second press in the same place (24 px) within 600 ms that lands on a different button, and the second click of a double-click (`src/tapguard.ts`, heard while capturing, ahead of the button's own handler); a press on the same button, elsewhere on the bar, or later goes through, and mouse clicks in quick succession are left alone, so the browser checks' clicks are unaffected.
- *The guided edit changed the match format (High 02):* the guide's main event started from the booker's pairing and length only, so his stipulation was asked of him again for the bare pairing; his two out of three falls became a plain match, and 15 minutes was marked his while 20 was set. The slot now starts from his whole proposal (`guideSlot`: the stipulation, the fall score and the length; the winner and finish left to the player), and his stipulation call for a pairing he booked is the one on his card while the owner's winner and finish are his. The bar's line already says the format ("Lefty Logan wins two falls to one (DQ) · 20 min").
- *Continue lost the unfinished bout:* a saved build doesn't keep the folded matchups list, so Continue reopened the whole list above the bout, and focus went to the bout's title (at 360 px the finish just chosen moved from 136 px to about 4,000). A bout with its pairing comes back folded, and Continue focuses its last choice, the finish, else the winner.
- *Review:* the guard times presses by the event's own time stamp (when the finger came down), not when the handler ran, so a slow redraw after the first tap can't stretch the gap past 600 ms; a keyboard or assistive press (no click count) always goes through; a drawn proposal's 1-1 fall score isn't carried as a format; and the booker's stipulation call is shown as his only while the slot holds the stipulation he booked. The time-stamp change has no browser check (a slow redraw can't be staged reliably); the rest are unit-tested.
- *Checks:* `tapguard.test.ts`; `builder-finishes.test.ts` (`guideSlot`); browser checks 172 (a quick second tap and a double-click at 390 px stay on the cards; a deliberate Run runs the week once), 173 (the guided main event keeps two out of three falls and 20 minutes, marked his, through Lock, his fill and the run) and 174 (Continue at 360 px opens on the finish, in view, the matchups folded). Each failed on 0.65.0's page first.

**I317 (2026-12-13). Wall and paper: scenes batch 4 in the game, and a new link card (D212, BACKLOG 76).** Page and build only; engine unchanged, saves load as they are.
- *The wall:* the office wall (the title changes hands, the First Champion's bare place and its belt on the nail, the finales) is papered with the painted wallpaper, tiled at the frame's scale (`.tw-wall.papered`); the bare place and the belt are the paintings (`wallPlaceSvg`).
- *The frame:* the champion's photograph is the painted walnut frame, the sepia portrait cropped into its window, the belt layer across the print and the champion's name on the brass plate (`championPhotoSvg`, with the name as `plate`). The painting is cut to the frame (the drawn frame's box, 4, 12, 92 × 118, which it keeps) and to the nail's head, with the wire drawn between: its own wallpaper never shows, so the old champions' smaller frames and the new one hang on the one papered wall without seams, and the frame swings from the nail on the first look as before.
- *The paper:* the Courier clipping sets its two heads over the ring apron, in greyscale (`clippingPhotoSvg`); the Classic's poster prints on the oxblood sheet, tiled, with the painted skyline at its foot, at both sizes (`classicPosterSvg`), and the deluxe bill's skyline is the painting (`classicSkylineSvg`); picture card fronts print on the cream stock (`cardFrontSvg`, given the stock by the page; `cards.ts` stays free of imports). The calendar tile is unchanged.
- *The link card:* the preview a link shows (`og.png`) was the old flat ring marked Beta on both sites. It is now composed from the painted title with the wordmark and the line "Every feud. Every card. Every crowd.", one per site: "Official program · Beta" on the beta site, "· Demo" on the demo (`scripts/og-image.cjs`, `build.ts` picks by `SITE_MODE`).
- *Review:* browser check 175 still expected the first version of the frame (an image straight under the picture, no swing) and would have failed on the right page; it now reads the clipped frame and requires the swing. On a phone the wall spans the column, so tiled paper showed beside the painted bare place with its pattern out of line; the papered wall now keeps the picture's width there. The link card's alt text describes the new card.
- *Size:* 18 scenes, packed 989 KB of the 1,280 KB budget; the page 5.3 MB.
- *Checks:* `scene-art.test.ts` (the eighteen scenes, the frame's window, plate and belt bounds, the square tiles), `wall-paper.test.ts` (each painted piece, the frame's clip and swing, each drawn as before without the paintings); browser check 175 (the bare place painted on papered wall, no wider than its picture at 390 px, the crowned champion in the painted frame with the name on the plate, the card on the stock, every image on those screens decodes), which failed on the previous page first.

**I318 (2026-12-13). Call the main event: every ordinary week opens on the player's call (D214, BACKLOG 78).** Page and build only; engine unchanged, saves load as they are (a save made on the Office or the cards resumes there; the save label reads "Calling the main event" / "Calling Saturday's main event" on the call).
- *The opening:* a week with no Office business owed takes the Office as it stands (one line on the call, "Change the office" reopens it) and opens on the call of its main event: who wins and how, nothing pre-ticked, the booker's choice marked, Lock writes the call onto the booker's card and fills the rest; big weeks call Saturday's main event (`opening.ts`, `callSlot`, `applyCall`, `keepCall`). Plans the player pinned and the keep-it-going choice ride on the call; "Book the whole card" opens the full builder as before. On a phone the week turn and last week fold to one line each; the guide's step 2 is the call. The Courier's lead follows the call (`call-lead.ts`).
- *Fixed on the way (Task 7):* the save label; "Change the cards" from the receipt deletes the call build; Continue on a resumed call lands on the finish or winner already picked, else the call's heading; "Results filed" names the call as the next step; Priority go on the call focuses it rather than clicking the old default; a saved call is restored only on the main event it was made on (the card can change under it, and Lock would have written its winner onto another bout: an illegal card); leaving a builder opened from the call ("Use the booker's proposal instead", Discard) returns to the call instead of a card with nothing called; a playtest position that stops at the Office holds the Office open, undoing the take Play ahead's last step made; ending the feud that blocked a storyline starts it in the cards the call locks from, as it did in the booker's proposal; the call carries Stan's warnings on the main event and his crowd note, which the old opening screen showed.
- *Fixed in the final review:* on a big week the loop card's tab no longer runs the week past Saturday's open call (an open call holds approval like a build; the bar says to call it first, with Back to the call); a call stands only on the cards it was locked into, so the office's proposals in place of the player's edits, an Office change that brings back the booker's main event, or a save whose edit was dropped all drop it (the call opens again where the cards are the booker's); Keep it going on a loser-leaves-town blowoff takes the stipulation off the card that runs, not just the call; a call the restore guard drops opens again on load; and the player's loop edits survive a change of the Office while Saturday's call is open (a call being made isn't a build). Check 181.
- *Checks:* `opening.test.ts`, `builder-finishes.test.ts` (the call's slot, writing it, keeping it), `call-lead.test.ts`, `save.test.ts` (the call's label); browser checks 176 (Office taken as it stands), 177 (the loop week's call), 178 (big weeks, plans, keep it going), 179 (phone folds and the guide), 180 (the Courier's lead), each failing on the previous page first. The suite's shims learn the call (`takeCall`, `openOffice`, `finishWeek` reopens the Office, the roster shim) and about thirty checks that reached the old opening screen were rewritten to reach it through the call or the Office; the 0.53.0 save surgery in check 135 also drops the Office's Saturday price, which a 0.53.0 save cannot carry.

**I319 (2026-12-13). Call the main event: the final review's minors (BACKLOG 79).** Page only; engine unchanged, saves load as they are.
- *A called draw on a full card:* a draw needs its time limit, and Lock raised the main event's length without touching the rest, so a card within a few minutes of its show went over and Run waited. Lock now fits the booker's undercard to the show as he fits his own (`applyCall` with the constants, the engine's `fitToShow`: a minute off the longest bout below the main event, then the next).
- *A call like his read as an edit:* `applyCall` rebuilt the main event with its stipulation, fall score and blowoff last, so a call identical to the booker's on such a bout was a different card to the page (Restore enabled, "Keep my edits" offered). It now keeps his keys in his order.
- *The Office's "Book Saturday's main event" from the loop card's tab* fell back to the full builder, which isn't there while the call is open, so it did nothing; it now opens Saturday's call on its tab, focused.
- *The Office line on the call* named only the loop ticket; it now also names a Saturday price the office changed and the rest of what the office took (a signing, a release, a turn, a budget), in the Office's own words (`officeLine`).
- *Rebuilt saves:* a save rebuilt by replaying its log kept the week's draft but dropped the call locked on it, the Office taken as it stood and the called main event's record, so the call opened again and a locked call lost its Courier lead. The rebuild keeps all three where what they rest on came through.
- *Checks:* `builder-finishes.test.ts` (the undercard fitted around a called draw, untouched when it fits; his key order), `opening.test.ts` (the Saturday price and the rest of the Office in the line); browser check 182 (Book Saturday's main event from the loop tab lands on Saturday's call; a rebuilt save keeps the locked call, the Office's line and the Courier's lead), which failed on the previous page first.

**I322 (2026-12-13). The running order's locked rows (the owner's screenshot).** Page only; engine unchanged, saves load as they are.
- *Overlapping text:* a locked row's label read "Locked · <winner>" (UI polish spec §7), set never to wrap, so with the editor beside the running order a long name ran under the row's Change button, whose background is clear, and the two printed over each other. The label now reads "Locked"; the winner stays on the line beneath it and in the mark's detail ("Locked in: <winner> wins"). The UI polish spec's two lines are amended to match.
- *A locked draw named a winner:* a bout locked as a draw still carried a planned winner, so its mark said "Locked · <name>" and "<name> wins". A draw's mark now names no one ("Locked in").
- *Checks:* `marks.test.ts` (the short word, the winner in the detail); browser check 187 (at 1000 px, four locked rows read "Locked", clear of Change, the winner beneath, a draw without one), which failed on the previous page for all four rows; check 167 updated to the short word.

**I323 (2026-12-14). The painted finishes in the game (D213, BACKLOG 76; spec `docs/superpowers/specs/2026-12-13-painted-finishes-design.md`).** Page and build only; engine unchanged, saves load as they are.
- *What shows:* a big night's results show the painted finish where the pixel ring shot was, at 5:3. It is built from these two wrestlers, not a stock picture: each one's build, painted head and skin, set on the layered bodies and composited in the page (`finish-plan.ts` plans, `finish-draw.ts` draws). A substitute's own figure is shown, never the billed name's. The moment plays (the front rows rise at the impact), then cuts to the result. A second visit and reduced motion show the result only.
- *The files:* the page carries only the small index, in a `#finish-data` block. The 229 WebP files (6.5 MB, content-hashed) are copied to `dist/site/finishes/` and `dist/finishes/` with `Cache-Control: public, max-age=31536000, immutable`. The folder is `/finishes/` on any `payoffwrestling.com` host and `finishes/` beside the page elsewhere (the published page, a pinned build). The CSP now reads `img-src data: 'self' blob:`.
- *Loading:* each file loads once per visit through an image element. A real host answers a missing hashed file with the HTML page and a 200, which an image can't decode, so it errors and counts as missing; the response status is never trusted. The files for a big card's main event heads are fetched ahead when the booker's call is locked and when the card is approved.
- *The wait and the fallbacks:* the picture waits up to 4 s (`WAIT_MS`) for its files once it can be seen. The clock does not start while a modal dialog or the Show File covers it. A file that fails, a wait that runs out, a wrestler without a painted portrait, a missing index or a painting that can't be drawn each give the pixel ring shot, for the rest of the visit: an in-memory set, so a reload tries the painting again. One console note a shot says why. Nothing swaps once something has played in view.
- *Cost:* three canvases a shot (the moment, the moment with the rows up, the result), crossfaded by CSS, each painted once, so `drawPainting` runs at most 3 times a visit (the result alone, once, on a second visit or with reduced motion).
- *Look:* skin from the wrestler's own portrait (a named head's `portraitParts` skin, a pool head's painted category, `colours.json` overriding), a masked man's trunks from his painted mask, others' trunks from `lookOf`. Thin base for a light house, full base for a strong or sold-out one, the cage layer only in a cage bout.
- *Owner approval (2026-12-14):* the owner reviewed the game's own composites at both phone sizes (the 480 px and 200 px review sheets, with the side-by-side references) and said: "The finishes look good, approved".
- *Checks:* `finish-art`, `finish-plan`, `finish-draw` and `finish-load` unit tests; browser check 188 (check 140's crowning night: the painted moment then result, the bout's own wrestlers, the result alone on a reload, the pixel shot with the files missing or slower than 4 s, no wait while the Show File covers the picture, a painting that can't be drawn falls back, reduced motion), which failed on the previous page first; checks 100, 140 and 141 pin the pixel shot where they test the belt, not the art.

**I324 (2026-12-13). The poster's feud lines never repeat on one bill (the owner's screenshot: "The same feud verbiage gets repeated").** Page only; engine unchanged, saves load as they are.
- *Cause:* each premise had one tagline, and the bill asked for each bout's line on its own, so a Saturday with three feuds sold on Cut Him Down to Size printed "Can anyone cut X down to size?" three times; the Last Word line also restated both names right under the names.
- *Fix:* each premise has four lines, best first (`premiseTaglines`); the bill, main event down, gives each bout the first line no bout above it has used, and a fifth bout on the same premise gets none. The Last Word lines name no one. Bills already printed keep the line they were printed with.
- *Checks:* `premise.test.ts` (the four lines per premise, the first being the tagline; a bill of three bouts with two lines gives the main event the first, the semi-main the second, the opener none).

**I325 (2026-12-14). The game hub, step 1: Home, the frame, calls in panels, the week button (D215).** Page and build only; engine, constants and calibration unchanged, saves load as they are (any save continues onto Home in its state: an owed step as an owed call, unread results on the results screen, a build in progress as "Card in progress").
- *Files:* the frame is Preact 11.2.0, pinned exactly (`packages/web` dependency, its MIT licence in `third-party/preact/` and in the page's licence block; esbuild `jsx: 'automatic'`, `jsxImportSource: 'preact'`). Pure view models in `src/hub/` (`facts.ts` the plain facts, `calls.ts` `callsFor`, `next.ts` `nextAction`, `model.ts` `frameModel`, `hubModel`, `prestigeText`, `heatShown`); components in `src/ui/` (`mount.tsx` the one persistent `#frame-root`, `legacy.tsx` the bridge that hosts today's DOM, `Frame.tsx` the top bar, tabs, bottom bar, More and the week button, `Home.tsx` the big panel, the calls and the tiles, `Panel.tsx` the native dialog, `frame.css` inlined by `build.ts` at the page's UI marker). The poster tokens (light and night) are in `page.html`'s `:root`, and the old tokens are remapped onto them. `main.ts` gathers the facts (`weekFacts`, `frameFacts`, `hubFacts`), holds the panel's state and renders the tree through `mountApp`.
- *The view rename:* This week is Home (`view` `home`, `#tab-home`); every route that led to This week leads Home (`goHome`, which focuses `#home-title` and carries the commit line). Element ids for surviving actions are kept; `#run-week`, `#approve-run`, `#results-continue` and `#review-continue` moved onto the week button, which also reads `#week-answer`, `#week-call` and `#week-card`. The bottom action bar left the frame: a page's own buttons are an in-page row.
- *Prestige on the top bar:* the promotion's (`world.promotion.prestige`), "Prestige 1,240", rounded with en-US grouping, a dash for a fold; no change figure.
- *The design review's amendments* (D215) shipped as amended: the 760 px phone rule; desk panels page-wide and the builder only on the Card tab; `reopenOffice`; the two-line week button, never disabled; no Inbox count; no change figures on the tiles; heat through `heatShown`.
- *The phone and the keyboard (Task 8):* on a phone the top bar keeps only the crest (44 px), the week, cash and Prestige (spec §1); the face-off is tighter, its captions over the portraits' foot as on the mock, and the chips run on one line, so at 360 × 800 the night line, both portraits and the first call's title clear the week button. On a desktop the week button sits before the menu, the first Tab stop after the brand (spec §9); the two wrap together, and the next show's label sits over its date so the bar holds one row at 1280 px. The first-week guide's end puts the focus on Home's heading (it pointed at the desk's title, which Home lacks).
- *Not as the spec words it:* the call's own panel opens on the call's heading (`#call-title`, from step 1's Task 6, as Call the finish did on the old desk); every other panel opens on `#panel-title` (spec §9).
- *The suite's migration:* no check was dropped. The results shim (`shimResults`) learned the hub: a selector for a step's control opens that step's panel by the week button, as a player would (`HOSTED`); a builder or cards control goes to the Card tab (`CARDED`); the headliner, goals and belt panels open from the big date's tile (`IN_GOALS`); reads about Home itself go through `page.raw`. New helpers: `weekButton`, `callCards`, `homeBadge`, `dupIds`, `panelFit`, `pressWeek`, `runHeld`, `toWeek`. Checks that used the bottom bar or This week were moved onto the panels and the week button with the same assertions. `pressWeek` takes an open panel's own edge, not the dock under it, as its lower bound (as check 177 does), once the sheet's header stopped scrolling away (Task 8).
- *Checks:* `hub-calls.test.ts`, `hub-next.test.ts`, `hub-model.test.ts` (one case per call kind and per week-button row; the big panel's states; tiles; Prestige; heat on Hard), `tokens.test.ts` (WCAG AA over the token pairs in both versions). Browser checks: 189 (the Preact root carries today's screens through cards, Feedback, the stale tab and a reload), 190 (the top bar at 1100 and 800 px, the phone layout at 700), 191 (the phone at 390 px: the bar's four, the bottom bar and More), 192 (the week button walks a week; a double-click on Run runs it once), 193 (an owed call in a panel: focus, Escape, a card stacked above, a phone's double tap), 194 (the kinds of call and Home's count), 195 (panels keep the work through a re-render; Office off its step; desk panels fit), 196 (the big panel's states), 197 (tiles match their pages, on Normal and Hard), 198 (through the night and home), 199 (the newcomer's first week on the hub, ending on Home's heading), 200 (old saves land on Home), 201 (360 × 800: the night, the face-off and the first call above the week button; 44 × 44 targets; the bottom sheet at 92%), 202 (Tab order crest, week button, tabs, big panel, calls, tiles; a panel holds the focus and gives it back; the slide 0.18s, none with Motion off or reduced motion; ▲/▼ on heat changes, stamps in words), 207 (the week button at the week's edges), 208 (changing the Office keeps the call and the card); numbered 203 and 204 on the branch, renumbered at the merge with main, whose title page took 203.
- *One shortlist on every level (D216, Task 9):* `headlinerCandidates()` and `titleCandidates()` use the Normal logic on every difficulty (no `level()` in their memo keys); Hard's rows still show grades and no figures. The first-week guide's "Run the week from the bar below" now names the week button ("Press Run the week."), true on desktop and phone.
- *Size:* the page 5,553,500 bytes of the 6,291,456 budget (`PAGE_BUDGET`).
- *The final review's two fixes:* the Office priorities that named a section now on a panel (December's "Choose a headliner", `#plan-december`; See the station; the belt's and the champion's candidates and challengers) open the panel that hosts it (`toSection`: `#headliner` in the headliner's panel, `#champion` and `#station` in the goals'), the focus on the section, where they opened Home and found nothing; and the call locked, or a card finished, on the Card tab returns to Home with the commit line, the focus on the week button (`homeFromCard`, spec §5), as the call's panel does. Browser check 209 (the link from the call's panel and from the Card tab; the Card tab's lock; a card finished there), which failed on the previous page first; check 19's completion now lands on Home's week button, not the card's heading.

**I326 (2026-12-14). The title page: PAYOFF on the painting (D217).** Page only; engine, constants and saves unchanged.
- *What moved:* `titleArtSvg` draws the whole painting sliced from the left (`xMinYMid slice`), so the box's shape picks the crop (680:180 wide, 400:180 on a phone); `titleScreen` wraps the art and the cover in `.title-hero` (`.painted` when the painting is there), which lays them in one grid cell above 640px. The strip after the footer at 75% is gone; the screen sits at the top of the window.
- *Checks:* `art.test.ts` (the whole painting, sliced); browser check 203 (dark and light at 1000×560, 700×560, 1440×820, 390×664 and 360×640: the kicker, PAYOFF and the tagline inside the painting's right 42% in light ink at full strength; the painting, Load Game and New Game above 560 at 1000×560, and the painting and first button with a game to continue; PAYOFF under the ring on phones; one h1; no sideways scroll).

**I327 (2026-12-14). Star power in numbers, for each wrestler (D221).** Page only; engine unchanged, saves load as they are.
- *Where:* `sp-numbers.ts` holds the words (pure, unit-tested); the Finish step and Winner cards in `main.ts` call them; two CSS rules in `page.html`.
- *Checks:* `sp-numbers.test.ts`; browser check 186 (Normal, Easy and Hard: the header and signed sides on every row, the draw's exact "0", the cards' now and after, the other winner's pick and the change back, a cage's turned-away DQ row, the 2-0 sweep at 1.25 times the 2-1, 360 px with no spill, no errors); `win-transfer.test.ts` (engine) and `sp-numbers.test.ts` pin the figure to the engine's. Check 92 now reads the header as "Star Power, if <Name> wins".
- *Phone fit (the owner, 2026-12-14: "Keep only the new line"):* the Winner card shows only the now-and-after line (plus a refusal risk); the "takes about ..." sentence moved to the tooltip. At 360×800 the cards were 143 px tall and the Finish step ended at 841 (check 177 failed); now 81 px and 779.

**I328 (2026-12-14). The painted finishes' minors outside `main.ts` (BACKLOG 90).** Page tooling and tests only; engine unchanged, saves load as they are.
- *Fixed:* `finishBase` takes the location's path as well and answers the site root for a pinned `/b/<build>/` page on any host (a preview or `*.workers.dev` no longer falls back to the pixel shot); `hex()` in the compositor reads `#abc` shorthand and never gives NaN; the mask colour moved into `maskColour()` in `derive-finishes.ts`, and an empty mask band gives mid grey, not NaN; the head-count test reads the manifest in place of the literal 95; the zero-width-image case has its own unit test; the two test servers (`smoke.cjs`, `finish-sheet.cjs`) share `scripts/site-server.cjs` (a `_headers` parser that skips comments and CRLF, and a decode that answers 404 for a malformed escape in place of crashing); `finish-sheet.cjs` writes to the system temp folder by default; FINISH-BRIEF item 6 has its "Delivered" line.
- *Waits:* the planner's try/catch, the timers and observers, skipping during the wait, the tab-leave case and the two untested cases are all in `main.ts`; BACKLOG 90 keeps them, waiting on the game-hub merge.
- *Checks:* `finish-load.test.ts`, `finish-draw.test.ts`, `finish-art.test.ts`, `site-server.test.ts`; browser check 188 (the finish's loading paths) still passes through the shared server code.

**I329 (2026-12-14). The promo ends (D218, BACKLOG 81; plan `docs/superpowers/plans/2026-12-14-promo-ends.md`).** Engine 0.66.0: new games take the promo ends; 0.65.0's saves load as they are, and a saved run's opening and closing promos keep only a promo's own effects.
- *Engine:* `World.promoEnds` (`{ version: 1 }`; the harness alone sets `opener` and `closer` to sweep the sizes), read only with `World.promos`; `rel/promos.ts` (`PROMO_OPENER_LIFT`, `PROMO_CLOSER_LIFT`, `withPromoEnds`, `promoLifts`, `promoSpot`, `openerStars`). The tick lifts the night's first bout through `MatchContext.openerLift` (a factor on the rating beside heat and the before-promo's lift) and spends a town's waiting lift through `AttendanceContext.crowdLift` (a factor on demand before the house is capped); the waiting lift rides on `Town.closerLift` from week to week. `promo_effect` gains `opened` (the stars the lift added to the first bout, a mean over the nights) and `closed` (the lift and its towns); the `show` event carries the `closerLift` it spent. The booker's view carries the lifts, and `openingWorth` is the booker's reading of the opening spot.
- *Harness:* `sim promos --policy booker,ends` with `--opener` and `--closer` to sweep the sizes, and its report's "The promo ends (D218)" section, which also reads typical openers (every night's first bout, read without any lift: the stars the lift would add there and how many clear +0.05★); every storyline harness takes `--promo-ends on|off`. Under the ends Television Bids' Easy `advice` won 34 of 40 against 33, so its money bar under the ends is $26,500 (`withPromoEnds`), which puts it back at 33; The First Champion's `main` won 22 against 21 (39 against 37 on seeds 1–100, exactly 2 points), and its next star bar (3.25★, 16 of 40) is further from the old rate, so it keeps 3★; the other four didn't move (docs/PROMOS-REPORT.md). Calibration and interaction map stamped 0.66.0.
- *The opener resized (fix pass, the owner's ruling "Make it noticeable"):* `PROMO_OPENER_LIFT` 1.03 → 1.08. `pnpm sim promos --seeds 1-40 --policy ends --closer 0.02` over ×1.05–1.10: typical openers gain +0.042★ / +0.050★ / +0.059★ / +0.067★ / +0.084★, and 30% / 49% / 62% / 72% / 84% of them clear +0.05★. Seeds 1–100 at ×1.08 against `booker`: typical openers +0.070★ (77% clear), the booker's 358 lifted first bouts +0.060★ (56% clear) against a step of +0.026★ on them. The booker opens the show 0.8 times a year (0.7 at ×1.03), and the season money is +$4,064 ±$984 (+$4,056). Every storyline was rerun `--promo-ends on` at ×1.08 with the same win counts (Road 36, First Champion 22 of 40 and 39 of 100, Channel 6 10, Vacant Belt 21, Three Saturdays 14, Television Bids' `advice` 33), so no bar is retuned. The calibration was rerun (`pnpm sim harness --seeds 1-100 --workers 3`): every measure is byte-identical to the committed report, which is kept with its `LENGTH_RULE` controlled rerun. Its benchmark line is carried over from 0.65.0: this run's, under a load average near 7 from other work, read 8.19 s a world.
- *Full houses (fix pass):* the closer lifts demand before the house cap, so a night already at capacity gained nothing it could seat. Its line now gives the house and says the hall held no more (`closerNightLine` takes the night's attendance and capacity). `openerStars` reads no negative lift below 0.82★.
- *Page:* `src/promos.ts` (`spotLine`, `closerNightLine`; `promoResultLine` names the lift and its towns); `report.ts` keeps the closer's towns by name (`PromoNight.closedTowns`) and the night's spent lift (`NightLine.closerLift`); the save validates both. The promo editor's line at an end of the card reads the first bout's lift at the booker's forecast for it.
- *Found by the browser check:* the editor first named the spot for any promo at an end, while the engine lifts only where D211's place counts (the speaker in that bout, or before the first bout his target): the editor now says what the spot needs until it counts.
- *Checks:* `promo-ends.test.ts` (the v1 hash, the opener every night, the closer carried, spent and replaced, no lift without the ends), `promos.test.ts`, `promos-booker.test.ts`, `scenario-bars.test.ts` (engine); `promos-harness.test.ts`, `rules-promo-ends.test.ts` (cli); `promos.test.ts`, `report.test.ts`, `save.test.ts`, `moves.test.ts` (page); browser check 205 (Normal on a 390 px phone and Hard: a promo below the opener and one above the main event, the editor's line before and after the speaker counts, never "+0.00★" or "+0.01★", the results' lifts and the next week's crowd line, or the full-house line with that night's house when the hall was full); check 170 still passes.

**I332 (2026-12-14). The title on one screen (D222).** Page only; engine, constants and saves unchanged.
- *What moved:* `titleScreen` puts the cover and the menu in one `.cover-col`; where `.title-hero` is 880px wide or more (a container query) the column sits on the painting's plain right 42%, with Continue, Load Game and New Game in one row (sized with the painting; a longer label wraps the row) and Settings & info under it, in light ink on the painting; narrower it lays out as D217 left it (the cover on the painting, the menu under it), and on a phone painting, cover and menu stack, Load Game and New Game side by side. The screen is centred in the window. `titleMenuDialog` draws Continue's card (`#continue-menu`: your game from `infoParts`, `#resume`, `#other-saves`) and Settings & info (`#title-info-dialog`, its body `#title-foot`) as `.file-dialog`s, opened by `titleMenu` after each render as Feedback and Replace are; Escape or Close returns focus to `#continue` or `#title-info`. The rare states go in `.title-rare` under the painting, in the menu's column; the beta's playtests and replies in `.title-beta` below. The owner page's Back returns focus to `#title-info`.
- *Fit:* no scroll at 1280×800, 1440×900 and 1280×720; at 1280 and 1440 wide the title fits down to a 413px window on the beta build (the painting is 291px tall at its 1100px).
- *Checks:* browser check 210 (1280×800 and 1440×900 with a game to continue: no scroll, the buttons and the link inside the painting's right 42%, nothing printed under a button, nothing but the beta's panels after the painting; the card labelled and described, focus on Resume, Escape back to Continue; the panel's contents in order, Motion toggling in place, Escape back to the link; Other saves to Load Game; the phone with the buttons under the painting and the card inside 390px; Resume into the game and no dialog left open), which failed on the previous page first. Checks 16, 44, 45, 60, 72, 96, 107, 108, 109, 110, 126, 188 and 202 now open the card (`continueRun` presses Resume, `continueDetail` reads the card) or Settings & info (`titleInfo`) first; 203 passes unchanged. Screenshots for the owner at 1440×900, 1280×800 and 390×844 (title, card, panel).

**I335 (2026-12-14). Trust fixes from the 0.66.0 playtest (BACKLOG 91).** Engine 0.66.1 (the booker's two fixes); 0.66.0 saves load as they are (`COMPATIBLE_ENGINES`). Constants unchanged.
- *Home on a Saturday:* the chips show the Saturday's own paid house against its seats and its gate, as the Office's Saturday price row has them (`HubFacts.house`, `take`), with the road's crowd apart, labelled a night; Hard and the Classic show none.
- *Calls:* the underpaid are one call ("Three wrestlers want more money", `key: 'underpaid'`, opened by `call-open-underpaid`), except the champion's and a lone wrestler's own; the visitor's call ends with his last date; Home's headline is the goal still in play.
- *The card:* a loss the visitor's manager hasn't agreed is caught at the bout (`cardsRules.managerBlock`), not at Run; a time-limit draw locks with no winner (the Winner step says "None: a draw goes to the time limit"); the hand-off says why in plain words (`rejection.ts`: no "tick:", no bout id).
- *The booker (engine 0.66.1):* builds the local wrestler, never a visiting star on terms; a pair who have met is a rematch ("A rematch, no feud: they last met in week N"), not a new pairing.
- *Words:* a short run times its feuds to its last show, not December (Feuds, the Classic strip, the feud's cost); the Books say "you need more than $X at the end" only in the runs with a cash goal (Road to December, Channel 6, First Champion); the visitor's money says "before production and travel", as the goal measures it; a Star Power gain is said in whole points (`gainWords`).
- *Checks:* browser checks 218 (a draw by hand: no winner, the waiting step, Lock enabled, the slot reads a draw) and 219 (Three Saturdays seed 2 through weeks 23–28: the Saturday chips, one underpaid call, unique open ids, the visitor's call only while a date is ahead, no "December" on Feuds, no cash goal in the Books), each failing on the previous page first; unit tests for the calls, the facts, the booker, `gainWords` and `rejection.ts`.
- *Left open:* heat's two decimals (a question for the owner); `over_again` wording on week 27.

**I336 (2026-12-14). The trust pass (proposal A) from the 0.66.0 playtest review (approved by the owner 2026-12-14; spec `docs/superpowers/specs/2026-12-14-playtest-review-design.md`, plan `docs/superpowers/plans/2026-12-14-trust-pass.md`).** Web only; engine, constants and saves unchanged.
- *The call follows the card:* a call whose main-event pair changed is dropped and reopened on the new pair, Lock refuses a mismatched call, and `applyCall` never writes a winner outside the main event (browser check 220).
- *Crowd figures carry their scope:* the road's chip is the week total with its nights, the Saturday shows its own house and gate, the Classic shows its seats and what a sellout takes, and the call editor follows the same rule (`crowd-scope.ts`; check 221).
- *Home tells the truth about this week:* the poster shows the locked main event, a Play ahead stop on a plan is an owed row, and "Headliner chosen" shows only while the plan can still run (check 222).
- *Notices belong to their career:* the commit line, the call note, the plan acknowledgement and the start notice clear on New Game and Load (check 223).
- *Small false screens:* "Lay it out" with a pair chosen no longer says no pair is free, the Circuit card has its paper colours and a readable tagline, and the next show's date lands on the Feuds heading (check 223).
- *The big night:* after a big show the results open at the top with the finish in view, a Show File the player opens returns to its link, and the finish is described as the frame is painted, with no "his" or "her" (check 224).
- *The week's money adds up:* one line at the head of the results beside the week's net, "Nights +$X · the week's guarantees, staff and office −$Y · week +$Z", or "Nights +$X · week +$X" when they match; when the difference is a gain it reads "the week's other money +$Y" (`week-money.ts`, in cents; check 225). Each night's working ends at its own net. The report does not itemize the week's other money, so it keeps one phrase; a week saved before nights carried their money shows no line.
- *Decided while building:*
  - Heat keeps two decimals on Easy and Normal (the owner's answer).
  - The game has no calendar view, so the Circuit page's "The calendar" link was removed and the next-show date lands on the Feuds heading. A calendar belongs to progress release 3 or proposal B.
  - A headliner who is out temporarily stays "chosen"; only a departure says "find a new headliner".
  - The finish's words follow the painted frame's pose.

**I338 (2026-12-14). New Game opens on the sandbox, storylines behind one menu (D225).** Page only; engine, constants and saves unchanged.
- *What moved:* `setup.scenarioId` defaults to the sandbox; `storyMenu` (new, `main.ts`) is a `details#story-menu` in the head row holding the seven radios; `setupScreen` drops the scenario list and the grid column; the scene's `h3#scenario-title` takes focus (tabindex -1) after a choice. Escape is handled with the Delegate… menu's; the outside press is its own handler. `page.html`: `.story-menu` styles (a phone gets the button on its own row and the panel at the head's width), the old list's phone rules go, and a short-window rule crops the scene's foot.
- *Checks:* browser check 226 (a fresh New Game on A year from scratch with Start "Go to the draft", the button reading "Storylines", seven rows when open and none visible when closed, Three Saturdays closing the menu with focus on the title and "Storyline: Three Saturdays", Escape returning focus to the button, the keyboard (Enter, Tab, the arrows, Enter or Space on a row, Tab out) and real clicks (Random territory, a level, Back then New Game, empty page) with the menu closed each time and focus where D225 says, the booking style back to the sandbox's on a new New Game while a storyline's own default still applies when chosen, no vertical scroll and Start in view for all seven scenarios at 1280×800 and 1440×900, no sideways overflow at 390 wide, no page errors). `newRun` and the 33 checks that pressed Start on the old default now choose Road to December from the menu; the shim opens the menu for any `#scenario-<id>`; check 73 reads the menu's rows and expects focus on the title.
- *Review fixes:* `chooseScenario` is the one place that sets the scenario and its style (the menu rows and `goSetup` both call it); the menu is never kept open across a redraw (the `setup.open` entry for it is gone), closes on a capturing `pointerdown` outside it and on `focusout`, and the radios handle the arrow keys and Enter themselves. The caret is an `aria-hidden` span and the group's name is "Storylines".
- *Every New Game press:* `goSetup` calls `chooseScenario` with the sandbox, so the scenario and the booking style reset each time (D225).

**I339 (2026-12-15). The title as an arena (D226).** Page only; engine, constants and saves unchanged.
- *What moved:* page.html only. From 880px wide, `body:has(.title-hero.painted)` takes #142337, the page's `.wrap` drops its width cap and side padding on the title, `.title-screen` fills the window (100svh), and the painting's svg fills the width with a top and bottom fade (`mask-image`, 9%). The cover column is lifted above the masked painting (a mask gives the painting its own layer, which otherwise paints over the menu); the rare notes and the beta's panels get the page's card.
- *Checks:* browser check 227 (light and dark, at 1180×820, 1366×1024, 1440×900 and 880×700: the page is #142337, the painting reaches both edges, the fade is on, New Game answers a click at its centre, nothing scrolls; at 879×700 and 390×844 the page is paper; New Game's screen is paper). Checks 1–5, 73, 203 and 210 unchanged and passing.

**I340 (2026-12-15). Held Cards keep their promos legal after an Office change (the owner's iPad, week 5 of 1952).** Engine 0.66.1 unchanged in its rules (`fitPromos` is a new pure helper and the promo messages are reworded); constants unchanged; saves load as they are and a stuck one is repaired on load.
- *The bug:* changing the Office after the Cards were held kept the owner's bouts but attached the booker's *new* promos, placed beside the booker's new bouts (for example a closing promo after the main event by one of the booker's main-eventers). On the owner's bouts those speakers weren't in the bout beside them, and the week refused to run with "Illegal card C5-L: … promo C5-L-S1 after C5-L-4 must be by one of its two".
- *The fix:* the merge (`held-cards.ts`, `mergeHeld`) keeps the owner's own promos when the owner changed them, else the booker's new ones; a promo whose speaker came off the card goes; each promo kept is moved beside its speaker's own bout when the place it had no longer holds, or left unplaced (`fitPromos` in the engine). A promo by a speaker who isn't wrestling (a manager, an announcer) keeps its place where it still holds. Browser check 228; unit tests in `promos.test.ts`, `held-cards.test.ts` and `save.test.ts`.
- *A save already stuck:* its answers and its unsaved Cards edit are fitted the same way when it loads (`checkSave`) and when it is rebuilt, so the week runs without the player doing anything.
- *The words:* a refused card names people and bouts, never ids: "Captain Mike Abbott's promo is placed after The Masked Defender vs Tiger Doyle, a bout Captain Mike Abbott isn't in" (`cardFaultWords` in `rejection.ts`).

**I341 (2026-12-15). Three Saturdays and the booker's notes say no fixed "his" or "him" (the trust pass's deferred minor).** Text only; engine rules, constants and saves unchanged.
- *What changed:* the visitor's terms, the manager's refusals, the Courier lines, the three endings, the booker's opening line, the booking slip ("Review the dates", "The manager hears a loss ask this week", "The star works Sat. …"), the Play ahead labels ("To the first date") and its stop ("the last date"), the takeover's "The dates" and "After the tour", the Office and the finale say "the star" or "the manager", or take the visitor's own pronouns (`pro(id)` on the page, `pronounsOf` in the scenario's goals), so a woman on tour reads right. The booker's Develop note says "a veteran to bring the newcomer along". The engine's refusals ("isn't one of the star's dates", "the counteroffer closed with the first date") follow.
- *Checks:* the unit tests and browser check 128 quote the new words; checks 129 and 143 read the visitor's own pronouns and pass unchanged. `docs/TEXT-PLAN.md` still quotes the old copy as it was planned.
