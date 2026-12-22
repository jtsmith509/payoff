# Engine audit

**A good pair matters. The bill often matters more.** Put two wrestlers together who can tell a story at the length you give them. For a return, what they have already done together, and how much the last finish settled, matter more than the names of their styles.

1. **Slot and length can each cost more than a star.** Trade a 20-minute road main with the opener and it loses 1.35★ on average. Keep the main but give it 25 minutes instead of 16 and it loses 1.34★. The lower grade counts 60% in each skill. Low Physicality also limits how long the pair can go.
2. **Only one bout in 17 showed the difference a style made.** Of 33,254 bouts, 1,948 changed their printed rating when fit was taken away. Even a successful fit added only 0.075★ on average. Fit has no direct ticket premium.
3. **A feud starts with a hidden draw and can cool because the match was good.** Talk and Look together accounted for just 3.5% of the spread in the starting base. Every pair starts at heat 1. Later, an ordinary four-star clean win spends a quarter of the heat exponent. A three-star one spends none. Better work can leave less for the return.
4. **The same act comes back with little penalty.** Last week's opponents met again in 71% of road bookings. Town memory charged 1.7% of worked pair-weeks. A targeted promo can wipe out the charge. Restaging a settled feud a week after a clean blowoff cost about 245 people a night.
5. **Who wins still matters more to standing than how the match goes.** Reversing the road result cost the first worker 8.31 Star Power that week. Cutting the match from 25 minutes to 16 recovered 1.34★ and no Star Power. **Star Power — to rerun after 273.**

[Backlog 128](BACKLOG.md#128-an-engine-audit-do-the-variables-interact-the-way-they-should-raised-2026-12-22), read alongside [123](BACKLOG.md#123-a-simulation-not-a-set-of-levers-raised-2026-12-22). This is a study of main at `ef2d7046`. No change to play, constants or saves. No version or decision taken. All Star Power findings are **to rerun after 273**.

## The variables

### How to read the figures

Use Node 22.23.5, pnpm 10.28.0 and the locked dependencies. From the root run

```sh
pnpm exec tsx packages/cli/src/engine-audit.ts
```

The final run took 5 minutes 29 seconds here, with the test suite also running. It writes ten CSVs under `design/engine-audit/`.

[Harness](../packages/cli/src/engine-audit.ts) · [tests](../packages/cli/test/engine-audit.test.ts) · [weeks](../design/engine-audit/seasons.csv) · [changes](../design/engine-audit/sweeps.csv) · [spread by variable](../design/engine-audit/spread.csv) · [outcome scales](../design/engine-audit/outcomes.csv) · [styles and slots](../design/engine-audit/cuts.csv) · [entry grades](../design/engine-audit/entry.csv) · [risks](../design/engine-audit/risks.csv)

[Starting base](../design/engine-audit/opening.csv) · [build and spend](../design/engine-audit/build.csv) · [weight boundaries](../design/engine-audit/size.csv)

[Variable table](#who-reads-what) · [one-change tests](#move-one-thing) · [four groups](#the-four-groups) · [interactions](#interactions) · [ranked suggestions](#what-to-try-first)

**What ran.** Engine 0.69.3, pinned constants. I used the [sameness report](SAMENESS-REPORT.md)'s sandbox. The file `packages/cli/src/sameness-harness.ts` is absent at this revision. I followed the report's setup and hook descriptions. Draft recipe 4, booker's picks, vacant belt, economy 1, Balanced and Mixed, TV market, Presence, premises, town and settled memory, fit, halls, admission, finishes, feuds, promos and promo ends. Moves parked. This is the sandbox comparison. Fresh Promotion Mode uses direct points and a different opening. The pending branch wasn't used.

**An ordinary week.** The automatic owner and booker play seeds 1–12 for up to 104 weeks each. The observer calls their actual hooks. It also scores each landed fit again with the same draws and the style input removed. The test compares the observed world with a plain tick by hash. Seed 11 folded after week 102. That leaves 23 full years and 50 weeks. The season figures below use ordinary play throughout.

**One change.** Take the same save before weeks 6, 19, 36, 51, 63 and 84 and first-year Saturday main-event blowoffs. Use only weeks with an existing pair and room for the test. The weeks file lists the 155 used (59 road, 96 big, including 12 Classics). There were 21,974 comparisons across 161 tests, summarized in 374 rows. The big dates in this sample favour payoffs. Keep the cards and office decisions, hold raises out of both arms so an altered worth can't make a planned raise illegal, clear that card's promos and standardize its main to 20 minutes, first-listed worker winning dirty on the road or clean on Saturday, no title, stipulation or blowoff. Re-run the tick, keeping execution, booth and cooperation draws with each bout on fixed cards. Actual refusals, injury rolls, substitutions and rounding still apply. A swap moves both bouts and the default shares. The 1–60 minute test gives the other bouts eight minutes apiece and clean finishes in both arms so every card fits. The 14-minute grade tests show how much the 20-minute reference asks of a worker. The observed median across all bouts was 14 minutes.

- Each row in **changes** is the mean of paired differences, level minus reference. `n` counts weeks. Stars are raw. `changed` is the fraction of that card's nights that change the displayed quarter-star mark. `absoluteStars` takes the absolute difference of each week's averages before averaging. Crowd and gate are people and gross dollars per night on that card. Cash is the whole week's net change in dollars. Buzz averages all five towns.
- Heat is the pair's **end-of-week multiplier** H, with E its exponent. A change to initial E will carry through. The separate display column uses the engine's 50–100 scale. SP is the first worker's weekly change including decay and other nights. The other personal columns are that worker's weekly changes. A positive wear difference means more Longevity left. The `w.turnShare`, `w.return` and `p.settled` test levels count weeks since the event. The corresponding spread rows use actual share, fade and settlement cost. **All SP figures and conclusions are to rerun after 273.**
- Exceptions are named in the rows. The Face and Heel tests select the worker on that side. `lower` and `upper` take ten points off the initially lower or higher of that one grade. The ranks can cross. The alternate opponent comes from the opener. The opening promo measures the first bout and its pair. For estimates, Crowd Reading, booker Evaluation, recent meeting and the two philosophies the booker chooses again with the same random streams. Stars then follow the main event, heat and SP still follow the original subjects. Winner, tone, segment, placement and speaker each have a separate control.
- The style grid, forced phase choices, injected prior broadcast at full reach, extra visit and hypothetical histories are diagnostic inputs. They isolate a rule even where the office can't arrange it. The forced broken finish is a stress test on every night of that loop. December amounts are already committed, so cash excludes the cheque. The sweep samples the allowed range, including boundaries. Unbounded quantities use stated examples. A 0–100 test can go well outside a particular recruit's starting range. Compare the observed percentiles before pricing an effect into the game.
- **Entry** varies one component before derivation on a real recruit's trait record, at age 25, median draws and a 50 Talk / 50 Look opponent. A separate `initial` test transmits just one grade through a newly calculated base to the real week. Existing relationships keep their base. **Risks** gives probabilities per roll. Refusal holds a clean big show at neutral noise, Do Business 70, Ego and Promoter Loyalty 50, no size-of-star or precedent premium. Exit assumes a current deal. A rare event can have a real chance and no hits in a paired test.

### Who reads what

The letters give the judgment for that job. **N** means no live outcome read, **W** too weak to notice in its ordinary use, **R** about right, **D** dominant. A dominant limit can be quite appropriate. Where a rule is parked or a record has a second job I say so. All paths start in [the saved records](../packages/engine/src/model/types.ts) or [the world](../packages/engine/src/model/world.ts). The [tick](../packages/engine/src/sim/tick.ts) is the order of operations. I count a number once even if the office copies it into three records. Prices, money and percentages below are in player units.

#### The worker

| Variable | Read and consequence | Call |
|---|---|---|
| Source, boom draw, birth week, age | [Generation](../packages/engine/src/gen/character.ts) sets age and trait distributions. Recruits from the Other pool can boom and get an outside contact. Age reaches the hiring tie, starting reserve, weekly wear and Physicality ceiling. That ceiling loses 1 point a year from 32, 1½ from 38. The saved boom flag has done its work. | R / N after entry for boom |
| Athleticism, Constitution | [Entry](../packages/engine/src/gen/derive.ts) takes 80% and 20% for Physicality, separately for start and potential. Both feed body and style. Constitution also seeds reserve and reduces injury risk by two thirds across the scale. | R |
| Charisma, Creativity | Look starts at 60% of a 70/30 blend. Talk starts at 40% of the reverse. Full ceiling blends set potential. Charisma also sets both side ceilings with their leans, initial liking, side practice and promo growth. Creativity helps set style. | R |
| Business Sense, Work Ethic | The former raises contract asks. The latter helps pick a style and multiplies learning from opponents and early experience. 0→100 added 0.112 Persona in one replay week. | R |
| Loyalty, Ego | Loyalty lowers asks and affects counters and sanctions. It seeds Promoter Loyalty and pulls it back by 1% of the gap each week. Ego raises asks, lowers initial affinity and cooperation, complicates refusals, threats and discipline. Extreme Ego cost 0.22★. | R |
| Eight trait floors, starts and ceilings, Face and Heel lean | The generator writes all three values per trait. Starts drive wrestler traits. Each side ceiling uses the Charisma ceiling × (0.55 + 0.45 × the side’s 0–1 lean). Side skill starts at half that potential. Each grade start and ceiling gets an independent draw with standard deviation 5. Staff use ceilings. No weekly training uses a **trait** floor. | N floors, R inputs at entry |
| Physicality, Storytelling (Talk), Persona (Look) | [Quality](../packages/engine/src/match/quality.ts) uses all three. Physicality sets pace, stamina and wear. Talk sets the range, narrows execution noise and sells a feud. Look can shorten the range and sells the speaker. Talk and Look set base, Presence and estimated booking value. | R, D past the pace limit |
| Face skill, Heel skill, side, turn date and share | [Turn](../packages/engine/src/rel/turn.ts) and [resolution](../packages/engine/src/match/resolve.ts) use only the two active skills on opposite sides for stars, personal performance and draw. Same side gets ×0.85. A turn starts at 70%, takes four weeks to reach full and locks another turn for 13. | R |
| Each grade's floor and ceiling | [Dynamic update](../packages/engine/src/core/dynamic-update.ts) corrects 20% of any overshoot per update plus drivers and noise. Neither bound caps tonight's work. The inactive side can sit still until a promo or turn. A new grade starts with a floor 15 points below the start, limited by zero and the ceiling. | R |
| Career matches, lifetime appearances, recent nights | Career controls the first 1,500 matches' learning, experience bands, premises and old move starts. Lifetime appearances increments alongside it without a second sporting use. Recent four weeks set injury odds. The 10th and 90th percentiles were both 20 nights. | R / N / W |
| Longevity now and at entry, injury drop, pending retirement | [Wear](../packages/engine/src/dev/ratings.ts) uses age, minutes, Physicality, opponent competition, rest, noise and pull above start +5. A drop costs 4–16 right away. At 8+ the worker misses the rest of this week. Below 6⅔ reserve retirement follows next week. | R |
| Do Business, personal precedent, Promoter Loyalty | Do Business seeds the other worker's private trust. Cooperation, especially at the finish, and the crowd move it. It screens significant losses and feeds [refusal](../packages/engine/src/sim/refusal.ts). Personal and office precedents add to refusal log odds and halve yearly. Current loyalty also affects cooperation, reliability, counters and exits. | R for conduct and retention, W for loyalty in the ring |
| Guarantee, points, contract key, signing and expiry, worth, personal draw, weeks short, pay pull | [Payroll](../packages/engine/src/econ/payroll.ts) reads standing, temperament and market. The personal term spans ±0.12. Points split a pool here. Under direct contracts one point pays 1% of gate on a night worked and the office must have room under the points cap. Dates and keys identify terms and renewals. After eight short weeks and a log shortfall over 0.15, loyalty loses up to 0.08 a week. Accumulated pull identifies a jump for money and affects redress. | R |
| Weeks unbooked, status, suspension and away clocks, return week, pending exit, leaving reason and destination | [Talent](../packages/engine/src/sim/talent.ts), substitutions, payroll and title vacancy. Three idle weeks double exit risk. Suspended or away weeks pause some clocks. A loser leaves for 12 weeks and comes back with up to +25% bout appeal and +50% build, fading over six weeks. Destination names the office in the wire. | R, N for destination as a future rival |
| Star Power, own self-promo streak | Draft rank and the simulated weekly gain set opening standing. Log standing buys appeal. Rank and gap steer protection, winner, premise, transfer and terms. Promoting oneself repeatedly multiplies the exposure by 0.6 each step. A featured week or a break clears it. | D for results, W for another point at the top |
| Name, ring name, mask, division, body, weight, size class, ring style | [Profile](../packages/engine/src/gen/profile.ts) uses seeded height, traits, division and giant billing for weight, then standardized weight for style. Ordinary billed weights span 170–400 lb, women 115–190, giants up to 460. Class and pounds reach Size. Division gates pair, target and belt. A mask lifts camera. Hometown, portrait, role copy and billing alone give no bonus. | R eligibility, W style and size, N colour |
| Camera, Presence, appearances on air, recognition by town | [Presence](../packages/engine/src/sim/presence.ts) is 40% Look, 10% Talk and 50% camera. A generated camera gets +15 under a mask. The estimate is exact after three appearances. Broadcast reach, result, quality, voice and Presence change local recognition and the next paid draw. | R where on air |
| Special Attraction, giant, markets, hooks, dates worked and left, lift | [Attraction](../packages/engine/src/sim/attraction.ts) gates availability and booking, lifts one advertised total by 12.5% by default. Visitor terms include guarantee, gate threshold, share, counter, manager's bars, first opponent, house and stars, prior request, agreed loss, fee and week. These govern dates, protection, buzz, cash and the right to book a loss. | R |
| Move ID, alternatives, switch date, reliability, town recognition, owner call, try, hit and deciding fall | [Moves](../packages/engine/src/sim/moves.ts) can read experience, opponent Talk and standing, minutes, slot, planned finish and actual success to grow or spoil a finish, change stars, individual performance and blowoff transfer. Name only in this start. | N in these games, parked |
| Estimates of each grade and heat, observer, error, observations, reliability read | [Belief](../packages/engine/src/core/belief.ts) and [view](../packages/engine/src/ai/view.ts) feed ranking, forecasts, advice, hiring and debut. Thirty sightings halve grade uncertainty. Heat-base error never shrinks with meetings. A reliability finding and an outside account guide recovery. | R estimates, D for a persistent bad heat read |

#### The pair and the card

| Variable | Read and consequence | Call |
|---|---|---|
| Pair, creation week, heat base B, exponent E, heat H | [Relationships](../packages/engine/src/rel/relationships.ts) creates a fixed B and starts E at zero. H = B raised to E feeds quality, appeal, personal gain, feud thresholds and TV. The booker sees estimated B and actual E. Creation date is provenance. | D carried heat, N creation date |
| Directional affinity and cooperation memory | [Dilemma](../packages/engine/src/match/dilemma.ts) rolls each phase separately. Initial liking is shared, later changes can differ. Private trust retains 90% and learns 10% from the other's phases each night. Liking reverts 1% weekly. | W liking, R memory |
| Recent meetings, last worked, program start, weeks, declaration, growth, by whom, drop, missed weeks, end week and reason | [Feuds](../packages/engine/src/rel/feuds.ts) and [judgment](../packages/engine/src/ai/judgment.ts). Last three recorded meetings include winner, finish, minutes, big date, blowoff and falls. Result history changes ideas. Crossing H 1.20 can grow a feud. Grown ones fade below 1.02. Declared ones lapse after three counted absences. Blowoff or drop cools for eight weeks. Idle E loses 5%, worked week 11 onward costs 0.4 E unless blown off. | R, W for variety, N for last-worked stamp |
| Premise kind, favoured worker, fit, streak, routes and stalls | [Premise](../packages/engine/src/rel/premise.ts) checks size, class, Talk, Physicality, standing, experience, alignment and competing premises. Opening ×0.85/1/1.10. Route ×1.20, stall ×0.75. Streak matters. Totals tell the history. The requested clean payoff lifts transfer 15%. | R |
| Each town's last featured week, winner, beat and count, settled week, winner and champion | [Towns](../packages/engine/src/rel/towns.ts) trims shared E. [Settlement](../packages/engine/src/rel/settled.ts) trims demand and the booker's value for up to 26 weeks. | W beats, R settlement |
| Winner, finish, blowoff, story angle weeks | Clean, dirty, DQ and draw build ×0.90/1.05/1.10/1.25 before spend, with different crowd costs and transfers. A blowoff needs four built weeks and a big card. An angle is a recovery decision after a broken finish. It also adds 0.8 to personal precedent and 0.2 to roster precedent. For eight weeks it adds 0.05 to hype before caps and multiplies buildup by 1.30. | D winner for SP, R finish and blowoff, W angle frequency |
| Slot, count, minutes, allocation of focus, production and hype | [Cards](../packages/engine/src/sim/card.ts) and [allocation](../packages/engine/src/match/allocation.ts) govern legality, time, slot weight, booth, length pull, work, poster, pay, loyalty and personal gain. Normally 4–6 bouts, 100 road minutes or 130 Saturday, three per promo. Explicit shares must each total one. | D default slot and overstaying, R allocation |
| Card kind, calendar, town order, additional Saturdays, stipulation, last use, fall score | [Calendar](../packages/engine/src/sim/calendar.ts) chooses venue, dates, deadlines, price and available rules. [Stipulations](../packages/engine/src/sim/stipulation.ts) gate finishes, pace, reward, risk, return and spend. The draw recovers over 8/12/20/16 weeks for falls/no-DQ/cage/loser leaves. Fresh appeal lifts are 10/12/25/30%. Falls need 20 minutes. Their quality lift stays fresh and their appeal lift is for big shows only. No-DQ and cage raise injury risk by half. A sweep gets ×0.97 stars and ×1.25 transfer. A 1–1 draw has no winner. | R |
| Promo, speaker, target, self or match, tone, anchor and order | [Promos](../packages/engine/src/rel/promos.ts) can create a booking without a match. The speaker gets exposure and practice. With a target, the best Talk and largest weekly term sell a feud. A self push can cool a rival and take standing. Placed before, ×1.05 for the bout. Opening the card also gives ×1.08, closing it +2% next demand (D218). | R mechanics, W distinction between voices |
| Title flag, ID, holder, division, crowning date, prestige, reigns and defenses | [Title](../packages/engine/src/sim/title.ts) gates who can challenge, changes refusal stakes, protection and succession. A crowning date gates the first challenge. Clean and dirty wins can move the belt. Reign records include date, town, opponent, result, rating and end. Prestige moves 20% toward 20 × stars, with a vacancy cost. No belt premium in ticket demand. | R stakes, N for a separate prestige draw |
| Broadcast bout, optional second, interview, protected pair and timing | [TV](../packages/engine/src/sim/tv.ts) selects from a running card. Exposure, recognition and recent free finishes affect paid dates. Ratings and repetition feed station reviews. | R conditional |

#### The office, towns and nights

| Variable | Read and consequence | Call |
|---|---|---|
| Promotion name, initials, founding year, home, tagline, history, identity, brand and circuit and Classic names | [Identity](../packages/engine/src/gen/identity.ts) supplies the paper and the takeover. Home in the profile gives no demand bonus. | N in play |
| Staff trait ceilings, years in business | [Derivation](../packages/engine/src/gen/derive.ts) uses experience capped at ten years for owner Evaluation, Match Making, Crowd Reading and Selling. Match Making and Crowd Reading start equal, as do Framing and Star Making. No weekly staff development. | R specialization, W separation |
| Owner archetype, Talent Evaluation, Negotiation, Promotion, Financial Management, Locker Room Leadership | [Owner](../packages/engine/src/ai/owner.ts) sets runway, roster and spending, prices, raises, renewal and incident policy. Evaluation judges recruits. Negotiation affects pool and legacy retainer. Promotion scales advertising. Finance scales travel and overhead. Leadership affects threats and loyalty (+0.04/week between extremes). | R |
| Booker Match Making, Long-Term Planning, Talent Evaluation, Crowd Reading, Locker Room Management | [Booker](../packages/engine/src/ai/booker.ts) uses an uncertain base and grade reads and adds noise when ranking candidates. Match Making also shapes execution. Planning scales chapters 0.8–1.2. Locker Room Management affects cooperation and finding accuracy. | R in decisions, W direct Match Making and room effect |
| Announcer Framing, Selling the Story, Credibility, Damage Control, Star Making, Promoter Loyalty | [Booth](../packages/engine/src/match/booth.ts) averages the first two for a call. Framing also drives reads, promo heat and exposure. Credibility sells the show. Damage Control softens competition and no-contest costs. Star Making adds up to 10% to focused Persona learning alone. Higher loyalty favours selling over calling. | R Framing, Selling and Loyalty, W Credibility, Damage Control and Star Making |
| Outside honesty, stake and tie, incident record and age, victim, crew, prior finding, verification, suspension length and making good | [Contacts](../packages/engine/src/info/contacts.ts) and [backstage](../packages/engine/src/ai/backstage.ts) distinguish disposition at the incident from subsequent belief. A friend can vouch, a grudge can slant. Response can defer, change the result, pay, threaten or call. Recovery can cost a night's expenses, alter popularity by +5 or −8, suspend 2–8 weeks, fire, or start a story. | R on occurrence |
| Cash, recent books, net and outflow, roster, pool, arrival and expiry, allowance left, end date, cuts and charges | [Owner](../packages/engine/src/ai/owner.ts) and [allowance](../packages/engine/src/econ/allowance.ts) gate hiring, release, payroll, drafts, refunds, TV and December commitments. The allowance uses two rank thresholds and three tier charges. Recorded charges can be refunded on involuntary losses. Eight weeks of books include gate, concessions, pay, expenses and exceptional flows. A fold stops play. | R |
| Market, roster and booking philosophy, payoff dial, roster precedent | Gate per loop show and Prestige set a 0.7–2 market. Veteran/Mixed/Develop affects hiring and undercards. Balanced/Ring/Feud/Attraction [break close calls](../packages/engine/src/ai/style.ts). Archetype gives a nominal 46/51/56% pool before negotiation in economy 1. Office precedent joins personal precedent for every refusal check. | R financial terms, W philosophy in routine play |
| Promotion Prestige | [Ratings](../packages/engine/src/dev/ratings.ts) adds attendance scaled by average stars and buzz to 99.7% of old standing. Log Prestige buys appeal and improves the jobs market. Separate from belt prestige. | R |
| Road and Saturday prices, who chose Saturday, last two Saturday houses by town | [Admission](../packages/engine/src/sim/admission.ts) and owner policy. $0.50 floor, $0.25 steps. The office prices roads on contribution and occupancy. Two full Saturdays at a common price prompt a rise, under 85% a cut. A player choice stands. | D price at a thin gate, R separation |
| Production and promotion dials, event budget year and amounts, last Classic year, attendance and capacity | [Event](../packages/engine/src/econ/event.ts). Production changes stars and costs. Promotion buys attention and raises the promise. Last sellout informs the next budget. December production lifts quality up to 30%. Half the ad budget is held for the night. | R |
| Town population, capacity, venue and rent terms | [Draw](../packages/engine/src/econ/draw.ts) sets the fan pool, then demand meets a hard seat limit. [Rent](../packages/engine/src/econ/settlement.ts) here costs $0.27 per seat, no gate share. Legacy flat fee and gate share differ. A full house also changes price advice. | D |
| Popularity, buzz, reputation, Smart, closer waiting, visits this week | [Town](../packages/engine/src/econ/town.ts) keeps 85% of buzz, adds average stars against 2★ scaled by occupancy, finish costs, plugs and special lifts. Smart scales finish costs 0–2. Popularity follows buzz, events, reversion and noise. Reputation follows promises, scales trust and changes demand ±5%. Extra shows reduce appeal 20% each. | R feedback, W local taste and trust in ordinary weeks |
| Station reach per town, exposure, roster mean recognition, slot, dates, free results, audience, fees, reviews, offers, counters and new market | [Television](../packages/engine/src/sim/tv.ts) remembers two weeks at full then 60% strength. Recognition fades 5% a week. Exposure redistributes appeal around the roster mean. [Bids](../packages/engine/src/sim/bids.ts) adds slot teaching, guaranteed weeks, second bout, Classic give-away and a separate hall whose demand uses main plus half semi recognition. | R conditional |
| Phase choices, booth choices, phase quality, raw and displayed stars | [Resolution](../packages/engine/src/match/resolve.ts) weights opening/control/comeback/finish 10/25/25/40. Cooperation, call and fit work by phase. The common multipliers and execution draw precede the star curve. A broken finish caps at 2★. Raw stars feed chapters, buzz, promises, Prestige, TV and the championship. Display rounds to quarters. | R |
| Advertised appeal, demand, attendance, gate, costs and payoffs | [Attendance](../packages/engine/src/econ/attendance-model.ts) uses the three best appeals before bell time. Crowd drives personal gain, pay, Do Business, occupancy, Prestige, TV eligibility and next prices. Gate is headcount × price. Concessions add $0.25 a head separately. Rent, crew travel, production, ads, guarantees, payoffs, visitor fees, TV, staff and overhead settle to cash. | R, D seat cap |
| Refusal, double-cross, injury and substitution | [Hooks](../packages/engine/src/sim/hooks.ts) check the loop main and every Saturday loser. A refusal can change the advertised match. A broken finish can prompt next week's case. A substitute can lose the promised payoff and stipulation. Injury is charged after each bout. | R consequences, W frequency of stories |

**Scope of the list.** Calendar week, year, scenario, unlocked features, difficulty and rule versions select dates, permissible actions, disclosure and goals. Pool recipes, seeds, keyed draws, saved stream positions, event and ledger counters, IDs and names identify records and reproduce them. Rosters and pair keys determine eligibility. Archives, papers, scene labels, score history, year-to-date cash, roster weeks and performance totals feed history, [scoring](../packages/engine/src/score/method-b.ts) and endings. I haven't treated each ID, archived copy, display string, authored victory bar or RNG state as a graded input. The [formula registry](REGISTRY.md) lists the constants behind those reads.

### Move one thing

A sample from [all the sweeps](../design/engine-audit/sweeps.csv). Positive means more than the comparison week. Zero includes rounding. A difference between two tested levels uses the same weeks in both rows. These are road mains unless marked otherwise. A change from 25 to 75 spans much more than a usual booking choice. For example, the middle 80% of observed Physicality ran from 33 to 58.

| Change | Weeks | ★ | End H | End E | People | Gate $ | SP |
|---|---:|---:|---:|---:|---:|---:|---:|
| Physicality 25 → 75, 14 minutes | 59 | +0.422 | −0.041 | −0.174 | 0 | 0 | +2.15 |
| Physicality 25 → 75, 20 minutes | 59 | +1.075 | −0.058 | −0.228 | 0 | 0 | +2.15 |
| Talk 25 → 75, 14 minutes | 59 | +0.538 | −0.056 | −0.236 | 0 | 0 | +2.72 |
| Talk 25 → 75, 20 minutes | 59 | +0.869 | −0.069 | −0.281 | 0 | 0 | +2.72 |
| Look 25 → 75, 20 minutes | 59 | +0.287 | −0.024 | −0.100 | 0 | 0 | +1.82 |
| Face 25 → 75 | 59 | +0.367 | −0.036 | −0.152 | +61 | +108 | +1.28 |
| Heel 25 → 75 | 56 | +0.371 | −0.034 | −0.146 | +61 | +110 | +1.28 |
| Same side → opposite sides | 59 | +0.378 | −0.033 | −0.138 | +65 | +117 | +1.29 |
| Fresh turn → week four | 59 | +0.116 | −0.011 | −0.047 | +19 | +34 | +0.41 |
| All-Rounder → Technical | 59 | +0.045 | −0.005 | −0.020 | 0 | 0 | 0 |
| All-Rounder → Power against Aerial, 14 minutes | 59 | +0.129 | −0.014 | −0.058 | 0 | 0 | 0 |
| Liking 0 → 100 | 59 | +0.055 | −0.004 | −0.021 | 0 | 0 | −0.13 |
| Trust 0 → 1 | 59 | +0.137 | −0.012 | −0.051 | 0 | 0 | −0.32 |
| Ego 0 → 100 | 59 | −0.223 | +0.019 | +0.077 | 0 | 0 | +0.53 |
| Cooperate → compete, first three phases | 59 | −0.712 | +0.043 | +0.169 | 0 | 0 | −0.98 |
| Sell → call every phase | 59 | +0.302 | −0.024 | −0.101 | 0 | 0 | +0.81 |
| SP 0 → 100 | 59 | 0 | 0 | 0 | +115 | +206 | −1.18 |
| SP 100 → 600 | 59 | 0 | 0 | 0 | +38 | +68 | −4.88 |
| Opening Talk 0 → 100 through B alone | 59 | +0.148 | +0.259 | −0.064 | +40 | +71 | +0.80 |
| Opening draw −2 → +2 standard deviations | 59 | +0.691 | +1.211 | −0.285 | +187 | +334 | +3.87 |
| B 1.02 → 1.25 | 59 | +0.974 | +1.864 | −0.443 | +262 | +466 | +6.28 |
| E 0 → 8 | 59 | +0.823 | +1.082 | +6.200 | +219 | +391 | +4.42 |
| Trade opponents with opener | 56 | −1.169 | −0.653 | −3.848 | −213 | −381 | −5.78 |

The next tests keep the two wrestlers. Swapping slots changes the rest of the bill too. Allocating the full share to one bout leaves nothing for the others in that column.

| Change | Weeks | ★ | End H | End E | People | Gate $ | SP |
|---|---:|---:|---:|---:|---:|---:|---:|
| Main → semi | 27 | −0.512 | +0.057 | +0.203 | −24 | −43 | −3.09 |
| Main → opener | 27 | −1.351 | +0.077 | +0.273 | −238 | −423 | −6.41 |
| Focus 0 → all | 59 | +0.464 | −0.039 | −0.164 | 0 | 0 | +1.26 |
| Production 0 → all | 59 | +0.716 | −0.061 | −0.263 | 0 | 0 | 0 |
| Hype 0 → all | 59 | +0.633 | −0.058 | −0.256 | +85 | +153 | +0.38 |
| 16 → 14 minutes | 59 | −0.002 | 0 | +0.002 | 0 | 0 | 0 |
| 16 → 20 | 59 | −0.179 | +0.008 | +0.024 | 0 | 0 | 0 |
| 16 → 25 | 59 | −1.336 | +0.043 | +0.152 | 0 | 0 | 0 |
| 16 → 30 | 59 | −2.007 | +0.032 | +0.102 | 0 | 0 | 0 |
| Reverse the winner | 59 | 0 | −0.002 | −0.015 | 0 | 0 | −8.31 |
| Clean → dirty | 59 | 0 | +0.043 | +0.205 | 0 | 0 | −3.87 |
| Clean → DQ | 59 | 0 | +0.075 | +0.341 | 0 | 0 | −6.19 |
| Clean → draw | 59 | +0.181 | +0.133 | +0.602 | 0 | 0 | −8.83 |
| Add two out of three falls, 2–1 | 59 | +0.281 | −0.019 | −0.070 | 0 | 0 | 0 |
| Add two out of three falls, 2–0 | 59 | +0.104 | 0 | +0.008 | 0 | 0 | +0.97 |
| One previous escape in each town | 59 | 0 | −0.029 | −0.150 | 0 | 0 | 0 |
| Same test with a match promo | 59 | 0 | 0 | 0 | 0 | 0 | 0 |
| 26 weeks since settlement → one | 59 | 0 | 0 | 0 | −245 | −435 | −1.08 |
| Add match promo | 59 | 0 | +0.054 | +0.277 | 0 | 0 | +0.49 |
| Add self promo at rival | 59 | 0 | −0.026 | −0.133 | 0 | 0 | +6.10 |
| Winner speaks → loser speaks | 59 | 0 | +0.001 | +0.001 | 0 | 0 | −0.49 |
| Loose → right before | 59 | +0.117 | −0.012 | −0.049 | 0 | 0 | 0 |
| Over → Heat after a loss | 59 | 0 | +0.020 | +0.103 | 0 | 0 | 0 |
| Add a story angle | 59 | +0.110 | +0.018 | +0.105 | +18 | +32 | +0.08 |
| Saturday, add a title | 34 | −0.040 | +0.003 | +0.012 | 0 | 0 | −0.32 |
| Saturday, add a cage | 96 | +0.122 | −0.004 | −0.015 | +29 | +63 | +0.03 |
| Saturday, declare the blowoff | 96 | 0 | −0.610 | −2.930 | 0 | 0 | +0.50 |
| Saturday blowoff, add loser leaves | 96 | −0.003 | −0.391 | −2.804 | +35 | +78 | −0.18 |

A town change applies to each stop. The extra visit tests the attendance penalty alone. The injected clean TV finish reaches every stop. The price rows use dollars. The raw price levels are cents.

| Change | Weeks | ★ | End H | End E | People | Gate $ | SP |
|---|---:|---:|---:|---:|---:|---:|---:|
| Road $1.75 → $2.00 | 59 | 0 | 0 | 0 | −116 | +138 | −0.50 |
| Road $2.00 → $2.25 | 59 | 0 | 0 | 0 | −133 | +42 | −0.58 |
| Saturday $2.25 → $2.50 | 96 | 0 | 0 | 0 | −263 | +288 | −0.24 |
| Production low → high | 59 | +0.238 | −0.021 | −0.091 | 0 | 0 | 0 |
| Promotion low → high | 59 | 0 | 0 | 0 | +100 | +180 | +0.43 |
| Classic production $0 → $5,000 | 12 | +0.276 | −0.008 | −0.031 | 0 | 0 | 0 |
| Classic advertising $0 → $5,000 | 12 | 0 | 0 | 0 | +91 | +214 | +0.09 |
| Promotion Prestige 100 → 500 | 59 | 0 | 0 | 0 | +76 | +136 | +0.33 |
| Long-Term Planning 0 → 100 | 59 | 0 | +0.037 | +0.196 | 0 | 0 | 0 |
| Framing 0 → 100 | 59 | +0.221 | −0.019 | −0.081 | 0 | 0 | +0.62 |
| Office Promotion 0 → 100 | 59 | 0 | 0 | 0 | +66 | +119 | +0.29 |
| Population 20,000 → 400,000 | 59 | 0 | 0 | 0 | +1,759 | +3,057 | +7.65 |
| Seats 600 → 4,000 | 59 | 0 | 0 | 0 | +967 | +1,610 | +4.33 |
| Popularity 0 → 100 | 59 | 0 | 0 | 0 | +756 | +1,333 | +3.29 |
| Reputation 0 → 100 | 59 | 0 | 0 | 0 | +230 | +412 | +0.99 |
| Smart 0 → 100 | 59 | 0 | 0 | 0 | 0 | 0 | 0 |
| Add a visit | 59 | 0 | 0 | 0 | −165 | −294 | −0.72 |
| Add an attraction | 59 | 0 | 0 | 0 | +81 | +144 | +0.35 |
| Local recognition 0 → 1 | 59 | 0 | 0 | 0 | +72 | +129 | +0.31 |
| Show a clean result free last week | 59 | 0 | 0 | 0 | −243 | −432 | −1.07 |

### How much of a season's spread goes with each number?

I grouped the ordinary results by one input at a time. Each entry is a **percentage of variance**. Take each group's difference from the overall mean, square it, multiply by the group's count, add those products and divide by the total squared deviations. Use the actual categories, or up to ten equal-count bands for numbers with more than ten values, keeping ties together. The [full table](../design/engine-audit/spread.csv) includes the observed range, tenth percentile, median and ninetieth percentile across bouts. A dash means no comparison. A printed zero can be small.

- **Stars** use all 33,254 bouts (mean 2.17, standard deviation 0.70). **H** uses final level (1.413 ± 0.351), **ΔE** the week's movement (+0.405 ± 1.250). Count each of 6,664 pair-weeks once, with the last outing supplying the bout fields. **SP** uses 6,659 weeks for first-listed workers (+0.20 ± 5.53), taking the last such booking. This skips workers who only appear second and idle workers. A Saturday can close a road program.
- **People** (1,445 ± 1,300) and **gate** ($2,579 ± $2,485) count each of 6,230 houses once, using the main as the match on the poster. The actual draw uses the top three. **Local** repeats that calculation after subtracting the mean of each town from that outcome. All five populations identify a unique town.
- Each cell answers what can be distinguished by that input **alone**. Percentages overlap. The booker gives good pairs time, high bills and returns. A field such as last town beat tags a featured bout even when no charge applies. These figures describe this schedule, with repeated workers, towns and cards. They cannot give independent causal shares. Read the one-change tests for that direction of evidence.

| Group by | ★ | H | ΔE | People | Gate | SP | Local people | Local gate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Slot | 67.00 | 37.44 | 4.69 | — | — | 9.94 | — | — |
| Minutes | 49.04 | 15.01 | 10.58 | 2.96 | 3.75 | 4.60 | 0.54 | 1.54 |
| Pair grade blend | 47.76 | 6.18 | 0.22 | 0.05 | 0.08 | 2.86 | 0.95 | 0.87 |
| Lower solo blend | 43.27 | 5.97 | 0.22 | 0.11 | 0.07 | 3.18 | 1.90 | 0.74 |
| Higher solo blend | 33.61 | 3.74 | 0.12 | 0.06 | 0.12 | 1.61 | 1.10 | 1.39 |
| Physicality | 1.71 | 0.49 | 0.05 | 0.09 | 0.10 | 0.46 | 1.44 | 1.14 |
| Talk | 15.15 | 1.80 | 0.07 | 0.07 | 0.02 | 0.38 | 1.28 | 0.24 |
| Look | 17.77 | 2.52 | 0.15 | 0.09 | 0.18 | 0.41 | 1.59 | 2.04 |
| Active sides multiplier | 29.30 | 1.93 | 0.11 | 0.07 | 0.16 | 1.69 | 1.23 | 1.76 |
| Styles together | 2.20 | 1.22 | 0.07 | 0.15 | 0.07 | 0.39 | 2.71 | 0.84 |
| Fit phase or none | 0.51 | 0.32 | 0.01 | 0.08 | 0.01 | 0.09 | 1.43 | 0.13 |
| Pounds apart | 2.23 | 0.63 | 0.03 | 0.04 | 0.05 | 0.23 | 0.78 | 0.51 |
| Base | 15.82 | 34.83 | 0.23 | 0.29 | 0.17 | 1.80 | 5.10 | 1.86 |
| Starting E | 33.00 | 41.22 | 33.47 | 0.26 | 0.39 | 3.73 | 4.65 | 4.49 |
| Heat at bell | 43.94 | 69.13 | 22.18 | 0.56 | 0.58 | 6.17 | 9.96 | 6.51 |
| Premise | 12.50 | 18.32 | 2.52 | 0.12 | 0.02 | 3.02 | 2.13 | 0.25 |
| Prior featured count | 36.57 | 25.83 | 8.63 | 1.88 | 1.65 | 5.12 | 1.34 | 1.99 |
| New, repeat or return | 13.39 | 21.58 | 5.25 | 0.20 | 0.22 | 1.12 | 3.63 | 2.49 |
| Planned result | 0.91 | 1.36 | 1.77 | 0.02 | 0.00 | 39.18 | 0.36 | 0.02 |
| Finish | 32.86 | 35.26 | 8.95 | 8.32 | 13.67 | 2.59 | 0.21 | 8.34 |
| Blowoff | 1.16 | 1.04 | 85.86 | 11.61 | 18.02 | 0.26 | 0.34 | 10.90 |
| Stipulation | 22.72 | 11.99 | 59.20 | 5.60 | 8.52 | 3.79 | 0.29 | 5.42 |
| Pair promo | 20.00 | 36.63 | 5.77 | 0.67 | 1.80 | 2.25 | 0.76 | 6.02 |
| Standing | 25.33 | 3.54 | 0.12 | 0.10 | 0.11 | 0.80 | 1.73 | 1.24 |
| Office Prestige | 0.53 | 0.24 | 1.12 | 0.95 | 1.05 | 0.84 | 16.93 | 11.73 |
| Price charged | 0.34 | 0.38 | 4.94 | 0.93 | 4.13 | 0.72 | 37.61 | 18.64 |
| Town by population or seats | 0.00 | 0.95 | 24.40 | 94.39 | 91.08 | 0.04 | 0.00 | 0.00 |
| Smart | 0.00 | 0.93 | 24.39 | 90.61 | 88.09 | 0.03 | 0.00 | 0.00 |
| Popularity | 0.83 | 0.76 | 16.35 | 38.76 | 52.30 | 0.33 | 4.98 | 10.61 |
| Reputation | 1.98 | 0.27 | 0.71 | 1.42 | 0.77 | 0.53 | 6.99 | 4.41 |
| Advertised appeal | 3.14 | 4.30 | 14.87 | 4.30 | 7.11 | 0.46 | 9.91 | 19.10 |

**Reading the files.** The 232 rows include all 112 names in D182. `w` is the first-listed worker, `opponent` the other, `p` the pair, `b` the booking, `s` staff, `o` the office and `t` a town. `n` includes intermediate and final results. Using attendance to account for gate, or stars to account for stars, is an accounting check. `pair` means the grade after blending. `lower` and `upper` refer to that grade, the two solo columns to whole workers. `p.fit` is the eligible phase, `p.fitLanded` the actual lift. `b.segment` looks for a promo between these two. `n.boothCall` counts phases spent selling. `n.costs` adds rent, travel and production. The season pairing column uses recent meetings. The sweep trades opponents instead.

**Limits.** A zero-value count in the spread file means no observation. Five are parked move fields. The sixth is the booker's incident finding, which has no ordinary match value. A single value means there was no variation. In particular these cards supply no comparison for turns in progress, women, visiting attractions, live angles or local broadcast recognition. A market offer is possible without an airing. The TV rows in the sweeps test the paid house after a broadcast. They don't estimate the value of signing a station.

The approval of a deal, appointment of staff, number of matches, calendar of extra Saturdays, rent agreement, division mix, eligibility and generated body are not independent sliders in the replays. They enter as rules, observed differences or separate boundary tests. I haven't assigned a star or dollar to changing an ID, firing the subject of the test, altering a birth record and redrafting a life, or running the same office under every scenario. Availability, negotiations, rare incidents, career exits, alternate economies and scoring have rules or odds below where a comparable pair of nights is missing. The generator chooses body and leans alongside other traits. The Size test holds style fixed. It gives no independent causal share for height. This measures one week's response and several seasons' associations. It doesn't measure how a player would adapt for years to a rule change.

## The four groups

I used a quarter star as the smallest printed step and one point on the heat scale as a useful reference. For the house I looked at the same town twice and asked what the extra gate would buy. A $25 change on the road can be $125 over five nights. A tiny weekly change can matter for a career. The letters are calls about play, not statistical cutoffs.

### N · Read nowhere in play

Change any of the eight hidden **trait floors** and all the [entry results](../design/engine-audit/entry.csv) stay put. The five **grade floors** do work. The saved boom flag, pair creation date and last-worked stamp, lifetime appearance count alongside career matches, and leaving destination have no separate effect on the contests ahead. Those facts can tell the story without awarding another advantage. Keep those records. I found no live work grade that could be crossed off.

The company profile, home label and founding year are descriptive. The move rules are deliberately parked (D203). The name is still good copy. Likewise a station without a broadcast, a crown without a challenge and a ceiling the worker hasn't reached tell us little about the size of their effects.

### W · Read, but usually too weak to notice

Style fit, the identity of the speaker, ordinary town repeats, small reputation changes and most running differences in liking are here. Across the entire 0–100 scale, liking bought 0.055★. The middle 80% of observed liking was only 45–79. Reputation was usually between 47 and 52. Moving Smart from one end to the other on these dirty finishes changed average buzz by −0.017 and the current house by zero.

At the office, the direct match effects of Match Making (+0.023★ across the scale), Locker Room Management (+0.036★) and Damage Control (+0.017★) are small. Their unusual calls can still matter. Star Making bought 0.0024 Persona in a week. It took a change from Balanced to Ring to find even +0.054★ in these rebooked mains. Attraction left the measured means unchanged. Roster policy has longer to work through hiring.

### R · About right for the job

A ten-point difference in Talk can move the rating a quarter star. Booking opposite sides, letting a turn settle, putting a promo just ahead of the bout, calling a finish, bringing someone back, and deciding whether to go to a blowoff have different consequences. A booker can use them at different times. The difference between yesterday's pay and a worker's worth belongs mainly in the office. Changing the guarantee from $25 to $300 added $275 to the week's pay, cost the office $275 and changed no stars.

The financial grades have large effects outside these five columns. The full Negotiation range left $4,786 more cash in the week, Financial Management $2,039. Raising a current deal from one point to four moved $1,598 to the worker without changing the size of the pool. These are economy 1 figures.

Some of the best distinctions operate slowly. Rewriting Athleticism after entry changed the grade on file by nothing and the match by just +0.018★ through the recalculated profile. At entry the same range contributes 80 Physicality points before clipping. Changing the order of those two tests would give the wrong verdict on the trait. Moving Work Ethic from 0 to 100 added 0.091 Physicality, 0.106 Talk and 0.112 Look to a week's growth. Moving from no experience to 1,500 matches took about a tenth off each. At age 60 the reserve fell 0.133 more in the week than at 18. Age needn't also dock the bout.

[Odds per check](../design/engine-audit/risks.csv) explain why the same worker can look steady for months and then matter a great deal. In 1,246 weeks there were 37 injuries, 49 refusals, eight broken finishes and no bouts under a resulting story angle. Don't infer zero from a run without an angle.

| Change from 0 to 100 | At 0 | At 50 | At 100 |
|---|---:|---:|---:|
| Constitution, injury after 20 recent nights | 0.075% | 0.050% | 0.025% |
| Do Business, refusal | 43.78% | 6.01% | 0.52% |
| Ego, refusal | 0.52% | 2.30% | 9.53% |
| Promoter Loyalty, refusal | 6.01% | 2.30% | 0.86% |
| Promoter Loyalty, weekly departure | 2.803% | 0.100% | 0.0036% |

Rest halves the busy injury odds. Three unbooked weeks double the last row. There is no separate morale meter. Personal liking, public conduct, trust, pay pressure and loyalty do different jobs.

### D · Swamps other choices

The slot bundles several advantages. The time penalties can compound. The pair's opening draw can outlast the grades it came from. Old heat earns a better bill, which earns more resources. Three of those four can favour the same familiar pair every week. Conversely a full building has no more tickets to sell. **Keep the limit.** A player should be able to tell the difference between a full house and a card that failed to stir interest.

On this version the result was a strong clue to a change of standing. The planned result grouped 39.2% of the weekly spread, the two styles just 0.39%. **Star Power — to rerun after 273.**

## Interactions

### Who carries whom?

There is no single weaker worker in the calculation. Take the lower **of each grade** at 60% and the higher at 40%. One wrestler can supply the Talk and the other the Physicality. Before cooperation, booth and fit the four phases together give 32½% to Physicality, 40% to Talk and 27½% to Look. The comeback asks most for Physicality, control most for Talk.

| Take ten points off one grade at 20 minutes | Lower | Higher | Lower, gap at least ten | Higher, same pairs |
|---|---:|---:|---:|---:|
| Physicality | −0.304★ | −0.138★ | −0.401★ | −0.119★ (22 weeks) |
| Talk | −0.241★ | −0.189★ | −0.242★ | −0.165★ (21) |
| Look | −0.068★ | −0.050★ | −0.062★ | −0.041★ (29) |

**Time is the second vote.** Talk sustains the work. Look ahead of Talk shortens it. The slot supplies 30% of the ideal time. The normal range runs four minutes either side, with the top limited to 10 minutes plus a quarter of the lower Physicality. A 32 opposite a 64 caps that pair at 18 minutes even if the story could run longer. Overrunning the top cuts quality exponentially, by a factor of 1/e every 12 minutes. Past 10 plus a quarter of the **mean** Physicality there's a second cut, 1/e every ten minutes. In this example a 25-minute match can pay both charges. Falls and draws remove the first and double the stamina time (D165, D207). A fresh cage also beat last week's cage by 0.192★.

**Slot adds a third.** The opener averaged 1.45★, the main 3.15★. Better workers get better slots, but the swap still cost 1.35★ with the workers, length, opponent and bout draws held. The opener pulls that long match toward eight minutes. The slot also sets resources and has its own multiplier, 0.95 in the opener and 1.10 in the main. The independent focus, production and hype rows show why the difference survives good work. Don't add those rows to the swap.

### Do the styles suit each other?

Of 15 unordered combinations just three get a phase. Both have to cooperate in it. The extra weight reaches five points of a whole match's phase weights, applied to the quality of **that phase**. Six minutes earns nothing, ten earns half, fourteen earns all of it. That corrects the 14-minute cutoff in the backlog.

| Pair | Phase | Actual bouts | Got the lift | Changed print | Gain at 10 min | At 14 | At 20 |
|---|---|---:|---:|---:|---:|---:|---:|
| Brawler and Technical | Control | 4,894 | 4,243 | 1,316 | +0.056★ | +0.116★ | +0.109★ |
| Technical and Aerial | Comeback | 1,810 | 1,435 | 437 | +0.052★ | +0.108★ | +0.102★ |
| Power and Aerial | Finish | 806 | 770 | 195 | +0.062★ | +0.129★ | +0.121★ |

Counts are from [actual bills](../design/engine-audit/cuts.csv). Gains replace an All-Rounder in the replay weeks. Across **all** bills fit added 0.014★. It changed 724 of 6,230 mains but just 77 of 6,230 openers. The [control phase](../packages/engine/src/match/fit.ts) is called “heat” in the code. Winning that phase earns no separate credit toward a feud.

**Size already leans on style.** In [the profile](../packages/engine/src/gen/profile.ts) another 32 lb at fixed traits in the men's division raises the Power selection score by 0.9 and lowers Aerial by 0.8. The corresponding step for women is 15 lb. Those are scores before the choice, not probabilities. Once styles are known, a much bigger opponent doesn't change the lift. Nor is a repeated style a penalty. The missing distinction is in how a particular pair works a particular phase.

**Size can reach a feud.** [Try the Size opening](../design/engine-audit/size.csv) with a stronger draw on the heel side, a three-star dirty heel win, B of 1.10 and average staff. A 199 lb face against a 200 lb heel gets the strong pitch and H of 1.163. At 200 against 200 the weak pitch gets 1.123. A one-pound change crossed the class line. Within a class, 39 lb fails and 40 lb works. The women's division uses just the gap. These comparisons force the pitch. The automatic booker normally passes over weak fits. Estimated Physicality of 60 can also answer a lead Talk of 70 in Last Word. Neither weight nor Physicality enters B directly.

### What carries to the next town?

Every new pair has E of zero, so even a high base buys nothing at first. Let S be the average of the four Talk and Look grades divided by 100. Then B is 1.02 plus 0.23 times the result of clamping 0.35 + 0.60 × (S − 0.5) + 0.18 × the draw to 0–1. One standard deviation of the draw can shift B by 0.0414. Raising **one grade through the full hundred points** can move it only 0.0345 before clipping.

Across [1,092 opening pairs](../design/engine-audit/opening.csv), the spread in B was 0.0400 standard deviation. Grades alone before clipping supplied 0.0088. Grouping by their mean accounted for 3.49% of observed variance (linear fit 3.10%). Later learning can't revise that base. At E of six, B of 1.05 gives H of 1.34 and B of 1.15 gives 2.31. That difference matters twice. Quality uses H to the power 0.41 and advertised appeal uses H to the power 0.69. The booker's own error in B also persists. Its middle 80% ran from −0.041 to +0.046 on these bills.

**Work builds and spends at the same time.** A week's chapter starts at 0.4 and adds 0.12 per average star. Add 0.3 times the promo term times the Framing and speaker multipliers, then cap the chapter at 1.5. A self push alone is an exception. The ordinary increment is 1.5 times that chapter, scaled by planning, remaining room (1 − E/8), finish, premise, return and angle. After adding it, spend half the fraction of the way from three to five stars times the finish factor. Clean spends the full amount, dirty 60% of it, DQ 30%, draw none. A planned blowoff uses its own schedule.

| Same pair, starting H 1.464 (B 1.10, E 4) | End H at 3★ | End H at 4★ | Direction |
|---|---:|---:|---|
| Clean | 1.537 | 1.389 | Goes below the starting heat |
| Dirty | 1.550 | 1.463 | Gives up almost the whole week's build |
| DQ | 1.554 | 1.517 | Builds less |
| Draw | 1.567 | 1.584 | Builds more |

[One ordinary bout, no promo, average staff](../design/engine-audit/build.csv). This explains the minus signs after a better match. Style and Physicality feed the week's stars, and so can help below three or cost heat above it. The stronger story can sell another ticket later through buzz as well. Ending a feud decisively is a good reason to spend. A sharper comeback in an inconclusive match is a weaker one.

**Two kinds of memory.** Of 6,656 road bookings, 4,748 used last week's pair, counting opening weeks in the denominator. Featured results remember the last main or semi in each town for eight weeks. Same winner and same beat count again. Dirty and DQ are both escapes. Draw and no contest clear the beat. A blowoff clears the lot. Each prior repetition costs 0.03 E across the circuit. One in all five towns cost only 0.58 displayed heat points. On these replays the penalty was gone with a match promo, even at three prior escapes. A targeted promo, even a self push, clears that town before comparison. Actual charges came to 12.51 E in 115 of 6,664 heat updates. Meeting again **within** one week in one town has a separate 0.25 E charge.

By contrast a clean blowoff settles the pair (D187–188). The next week the bout can lose half its appeal, fading out over 26 weeks. Turning either worker or putting a newly held belt on one can reopen it. An ordinary escape leaves it settled. A disputed blowoff clears the earlier settlement. This is why changing the story can pay more than swapping two finishes.

### Does it matter who says it?

The active Face and Heel grades work together. On opposite sides their multiplier runs from 0.70 to 1.30, using the geometric mean of their effective skills. A poor new face opposite a poor heel can actually do worse than the same-side 0.85. On the road a settled turn bought 0.116★ and 19 people over a fresh one. The automatic owner never turns.

A speaker's Talk scales the promo contribution from 0.75 to 1.25. The best Talk and the largest term for the week can come from different speeches. Swapping these speakers changed mean H by just 0.0006. Changing Over to Heat on either side left every headline measure unchanged on a loose promo. After a loss it added 0.020 H. Tone trains the named side at 0.30 times Charisma as a fraction and costs the active side 0.12 times that fraction when crossed. In the face test the change of tone cost 0.79 Face and added 0.34 Heel over the loop. The player can rehearse a turn even if tonight's audience makes no distinction.

What the speaker asks for matters more. A match promo added 1.12 displayed heat points. A self push at the rival cost 0.45. An opening speech placed before the first bout bought 0.104★ there. A closer helps the next house. A story angle from recovery added 0.110★ and 18 people per night in the test. None came up in the ordinary sample.

### Who bought a ticket, and who came out ahead?

The house pays before it sees the match. On a fixed bill the active side grades can move today's draw. Heat, standing, hype, the town and the advertised attractions are already on the poster. Stars, the finish penalty and a broken promise have their say in buzz, popularity and reputation afterwards. Each of the five towns has its own seat count. They share just three Smart readings. Smart alone seems to account for 91% of attendance across towns. Within towns it accounts for none. In the direct test it changes the penalty a bad ending leaves behind.

There were 910 full houses. On the tested road prices $2.25 took the most at the gate, but $2.00 left about $61 more weekly cash. $2.50 took the most at the selected Saturdays. These are means on those bills. Don't recommend a common price from them. The paid-house TV test also matters. At full reach a clean result given away last week cost 243 seats, while moving one worker from unknown to full recognition bought 72. Giving away a dirty win cost 109, while a DQ or a draw brought 45 more. Even better Presence can hurt when it makes a free clean finish more convincing. The paired Presence test at full reach cost 196 seats across its range. It holds recognition fixed.

**Star Power — to rerun after 273.** Personal gain uses the worker's own grades, cooperation, booth, alignment and execution, times attendance in thousands, position weight and 1 + 0.5 × (H − 1). That position weight runs from 0.15 to 1. A worker who cooperates against a selfish opponent gets a personal factor of 0.60 for the phase while the selfish worker gets 1.25. The pair gets 0.70 before Damage Control. Better show production, longer work and style fit can change the rating with no direct personal credit.

A victory transfers standing from loser to winner, using the gap, 0.003 on the loop or 0.015 on a big show, and the finish. Clean takes the lot of that calculated transfer, dirty half, DQ a fifth. Add the win bonus and exposure, deduct any rival's self-promotion charge, apply decay and any firing cost. On these weeks a self push gained 6.10 against 0.49 for selling the match. Giving the speaker three consecutive self pushes beforehand took 4.78 off the gain. Standing also sells tickets with diminishing returns. The first 100 points bought 115 people, the next 500 just 38.

### Where D182's map and the tick part company

I checked the 107 [declarations](../packages/engine/src/registry/interactions.ts) against their functions **and their callers**. The [generated map](INTERACTIONS.md) checks names and shape. I grouped related entries below and dropped the `module:` prefix. A link with several reads and writes creates every possible arrow between the two sets. A shortest path can therefore cross an inactive rule, take a forecast for a fact or connect the wrong input and output. Treat the following as corrections to that reading. An omitted input here means the map omits it, unless the row explicitly says the tick does.

| Links in the map | What to pencil in |
|---|---|
| `core.belief`, `ai.announcer.debut_alignment` | Sightings belong to observer × target × attribute. The saved error stays put. A wrestler's appearances increase observations, not the career counter itself. The owner and booker use separate Evaluation grades. The announcer uses Framing and a separate set of estimates, plus the existing roster's split at debut. The heat estimate uses Match Making and a fixed pair error. |
| `char.derive.wrestler`, `dev.physicality_aging`, `rel.create` | Split starts from ceilings and add both leans, Loyalty, source and entry draws. Age enters Longevity, later the Physicality ceiling. Age doesn't set all five entry grades. Talk and Look feed base only, Charisma and Ego affinity only, the other worker's Do Business memory only. |
| `rel.heat.weekly_buildup`, `finish_build`, `spend`, `staleness`, `town_repeat`, `speakerMult`, `premiseFactor` | Framing, focus, tone, place, loss, return and premise fit also enter. `weeks` in the registry repeats the example calculation. The tick builds once. Count program weeks for staleness, same-town bouts within this week separately from featured beats across visits. Distinguish regular-match spend, stipulation reset and the entire declare, grow, lapse, fade, drop and cooldown path (D209). |
| `townWeek`, `TOWN_REPEAT_PENALTY`, `bookerPremise` | The planner scores alternatives (including premise, route and repeats). The automatic weekly booker doesn't run the route planner. A targeted promo clears the town before comparison. Premise choice also reads use on other running and newly booked programs and division context. The booker can take a premise into account without waiting for it to change heat. |
| `settlementOf`, `settledCost`, `settledValue` | Record the actual champion after the show, even if this bout wasn't for the belt. Compare the turn date and current holder. Merely matching a side or flagging a title bout can't reopen it. The crowd half came in D188 after the booker half in D187. |
| `match.base`, `match.dilemma`, `match.booth`, `match.booth.decision`, `match.multipliers`, `match.allocation`, `match.result` | Read both workers for each grade and decision. Booth choice sees estimated base, focus, match count and skill. Calling, selling and cooperation change solo performance too. Slot supplies default shares. Explicit focus, hype and production can replace them. Add the three work grades to length, paced finishes, story hype, promo lifts, Match Making and Talk to execution noise, and the broken-finish cap. Selling feeds buzz and owner affinity too. |
| `match.align.turn_share`, `econ.appeal`, `econ.attendance` | Turn date and week set the share. Active skills × shares, hype, story, return, title-independent settlement, owner Promotion skill, reputation, extra dates and the waiting closer are missing along the draw path. Reputation changes both trust in the ads and demand. Population is people, not fans. |
| `match.refusal.stakes`, `match.refusal`, `refusal_response`, `double_cross`, `recovery`, `ai.owner.refusal`, `ai.owner.recovery` | Add the title and loser-leaves stakes, both precedents, relative standing, recent pay and expected gate, the response, called-bluff night and frozen incident record. Changing the finish also shifts the winner's loyalty and affinity. Recovery can cost cash, change Do Business, standing and roster precedent, apply a suspension or fire. Recovery and stakes aren't the same event as a refusal. |
| `info.contact_account`, `info.booker_finding`, `ai.owner.unjust_firing`, `ai.locker_room.read` | All three disposition numbers determine truth, including Ego. Add honesty and stake to the call. A locker-room raw-deal reaction is a report. The loyalty charge uses truth, not a vote or the office's estimate. |
| `econ.buzz`, `SMART_FINISH_K`, `econ.town_popularity`, `econ.reputation`, `dev.org_prestige` | Add capacity through occupancy, booth sales and visitor buzz. Recovery choices move popularity. Reputation compares the advertised top three with credited delivery, including substitutions, cancellations and spend. Prestige uses this week's newly updated buzz. |
| `econ.revenue`, `econ.costs.*`, `hallFee`, `econ.payroll.*`, `talent.departure` | Add concessions, crew size, hall share, visitor terms, TV and the deal version. Legacy pay splits by standing, economy 1 by points × slot, economy 2 by direct gate points. Negotiation and the pool dial don't set direct points. Worth also needs Business Sense, Loyalty and personal draw. Market moves the guarantee, not raw points. Add deal dates, advance warnings, counters, raises, room under the limit and arrears. Bottom-quartile departure pressure is legacy only. |
| `nightPrice`, `nextSaturdayPrice`, `nextRoadPrice`, `ai.owner.price`, `marketHouse` | The active price depends on the night and sets both attendance and gate. The office reads town-specific Saturday histories and who set the price. The tick records the houses. Road comparison uses common towns, contribution and occupancy. The separate market reads recognition by slot. The legacy owner rule isn't also applied. |
| `ai.owner.budget`, `ai.owner.event_budget`, `econ.event_production`, `econ.event_promotion`, `econ.event.adjust` | Budget's `pool` here counts candidates. Actual releases weigh draw against cost, hires also read estimates, roster style, age and eligibility. Add history, runway, last Classic's capacity and attendance, week and existing spend. Production lifts the Classic. Promotion splits between build and night. Retiming the budget has a cash cost. |
| `dev.wrestler`, `dev.payoffs`, `dev.do_business`, `dev.promoter_loyalty` | Opponent grade and Work Ethic drive three grades only. Charisma, side, appearances and promos drive Face and Heel. Add focused Star Making and promo work to Persona. Finish conduct weighs extra in Do Business. Add bluff and discipline events. Under current deals the underpay pull replaces pay rank. |
| `dev.longevity`, `dev.injury_chance`, `sim.injury.unavailable`, `RETIREMENT_THRESHOLD` | Recent load feeds risk, current nights feed wear. Add opponent competition, rest, starting reserve and immediate injury loss. Availability can change tonight, retirement waits until the following week. |
| `dev.star_power`, `PREMISE_PAYOFF` | The input called `perf` is the wrestler's own performance. The map substitutes `n.stars` in that slot. The tick never makes that substitution. Add exposure, streak, target loss, fall score, move, premise, bonus, decay and firing. A paid-off premise increases the loser's debit as well. **To rerun after 273.** |
| `ai.booker`, `boutIdeas`, `recommendedMinutes`, `closeCall`, `ATTRACTION_APPEAL`, `STIPULATION_RULES` | Add protected stars, reliability, availability, division, late-year holds, title, time left, match type, visitor window and market, promo history, fall and stipulation decisions. Estimates and estimated heat reach the ranking. True heat doesn't. The same philosophy also reaches hiring. The visitor boost is limited to one advertised lift. D207 supersedes the big-show-only reading of D150 for falls. |
| `presenceOf`, `nextRecognition`, `tvAppealMult`, `nextExposure`, `SHIFT`, `bookerBroadcast` | Add camera, mask, airtime, prior levels, winner, interview Talk, teaching rate, second bout, reach, roster mean, time since airing and the Bids memory. The automatic pick precedes results. It reads order, protected pairs, planned finishes and slot count, then frozen heat and Talk for the voice. The map's current stars cannot decide that pick. |
| `ringStyleOf`, `moveChoicesOf`, `routineCall`, `match.move.*`, `dev.move`, `MOVE_PAYOFF` | Style also supplies the profile without fit. Height works through weight. The move suggestions use style and a keyed draw. Experience seeds reliability and recognition separately. Owner calls override routine. Add switch, opponent standing, spoil and personal performance. D203 parks D196 for new starts. The named move can remain on the profile. |

The two choices and their order still matter for directional liking and trust. The remaining arrows in `rel.heat`, `rel.affinity.match`, `rel.affinity.weekly`, `rel.coop_history`, `match.style_fit`, `match.cooperation` and `RECOGNITION_APPEAL` agree at the level claimed. The map deliberately sets aside 15 entries covering such matters as generation, random streams, scales, legality, calendar and score. It predates several live choices. In particular it has no full title, touring, TV negotiation, contract-limit or promo-placement model. Nothing in D182 promises a direct style-to-feud bonus or a weight-class bonus.

## What to try first

Ranked by what I think the player would notice. These are separate trials. Keep the [owner's order in 123](BACKLOG.md#123-a-simulation-not-a-set-of-levers-raised-2026-12-22), starting with the playtest already in hand. The figures above are a baseline, not a proposed balance sheet.

For every rule trial below, use a fresh-game switch and keep the old calculation for existing worlds. Reusing a saved field avoids a data migration, but changing a formula still changes replays. Changing the pinned constants changes their hash. Compare the same seeds, folds, full houses, weekly cash, stars by slot and length, time to a blowoff and title turnover before taking a change. Harness names below follow `pnpm sim`. Repeat this audit as well.

| Rank | What the player would notice | Smallest trial | Cost and check |
|---:|---|---|---|
| 1 | A great night can make a name. | **Star Power — to rerun after 273.** Play the pending work first. Repeat the winner, solo work, self push, slot and attendance comparisons before changing any of them again. | No save work for the measurement. Recheck the [sameness measures](SAMENESS-REPORT.md), `pay`, `talent`, `champion` and `belt`. A change of standing reaches the wage bill. |
| 2 | A hot return can reward better work. | On ordinary **unresolved** finishes only, charge the existing quality spend against the week's new build first, capped at that build. Leave a clean win, settlement and declared payoff alone. Start with dirty finishes. | No new pair history. Watch for pairs stuck at the top, easy DQ strings, quicker growth and rising houses. Compare `feuds`, `finishes`, `settled` and `premise` at E of 0, 2, 4 and 6. |
| 3 | Next Thursday's crowd has seen this finish. | Stop a self push erasing the previous beat. Then, separately, give the weekly booker the route planner's existing repeat comparison on close calls. Show the town and last finish behind that call. | Reuse beats and meetings. The advice alone needs no save change. Compare repeat charges, unique opponents, local demand and stalls in `towns`, `routes`, `booker` and `road`. Protect a deliberate run toward a payoff. |
| 4 | A good early bout can steal the show. | Hold the card budget fixed. Move a small part of the default production share from main to opener before touching the slot multiplier. Then test just the second time penalty where pace and stamina both charge. Keep 60/40. | No new records. Test forecast against result by slot, short workers' range, long draws, falls and broken promises in `booker`, `finishes` and `saturdays`. Easier long matches can devalue a stipulation. |
| 5 | Two pairs with the same bills have different prospects. | Keep the surprise in the opening draw. On new pairs only, trade a small part of its weight for the existing Talk and Look mean, holding the average B steady. Let the booker's error narrow after actual meetings in a separate trial. | Keep every existing B. Stored meeting history suffices for a short learning period. Lifetime precision would need a count. Track first-year spread, runaway feuds and late discoveries with `map`, `feuds` and `booker`. |
| 6 | A particular opponent gives the bout a reason to come back. | First show the phase that actually came off. Test one small credit to the next chapter for a landed fit on an unfinished program, once a week. For Size, try the existing underdog surviving a Power finish as a route. Check the 199/200 boundary before adding any more class rules. | Copy can use the returned fit. The trial needs a flag during the week, no permanent pair statistic. Check `stylefit`, `premise` and `routes` by division and short bouts. Guard against paying twice for stars or making one combination automatic. |
| 7 | The right voice after a loss matters. | Tie the strongest weekly promo term to its actual speaker. Let a speaker's active side scale just the existing after-loss bonus. Keep the cost of practising a turn. | Reuse the promo order and turn share. Compare `promos` and `feuds` for both alignments, alternating speakers and self-push streaks. Watch the value of an already strong talker. |
| 8 | Towns and the office give different reasons for a good or bad house. | Show demand beyond capacity at a sellout, the last local finish cost and the gate forgone by a price change alongside costs. Keep the seat cap. If towns still feel alike, test Smart on a repeated escape alone. | Start with a forecast and existing history. Exact past excess demand would need a saved observation if unavailable. Compare `rent`, `road`, `saturdays`, `tv` and `bids`. Don't tune town population from the pooled percentages. |
| 9 | Slow progress and a grudge are visible before a crisis. | Let the review cite one already earned change in pay, trust, work or a side, and the call or contest behind it. Use the existing incident and angle when one occurs. Keep the low injury odds and the quiet trait floors. | Current-week evidence needs no new state. A year-on-year comparison needs snapshots if absent. Check `incident`, `talent`, `pay` and `dealstv`. Test whether a staff specialty changes an actual choice before raising a coefficient. |
| 10 | The explanation agrees with the result. | Split solo performance from bout stars in the map first. Separate estimates, timing and rule versions, then add the missing reads above. Mark historical fields and parked rules explicitly. | Documentation and registry tests only if the tick stays untouched. No save or calibration cost. Regenerate the map and compare `map` with one-change tests. |

If only one new comparison follows the pending playtest, put the **same pair, same town and same unfinished feud** in front of the player twice. Let the second match be better. Check what the crowd remembers, what the booker advises and what the return draws. That tests the complaint about sameness at the point where the next booking is made.
