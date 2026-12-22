# Engine audit

**A better match can now lift both names.** Findings 1–4 still hold. Slot and length outweigh style, a hidden draw sets much of a pair's starting potential, and towns seldom charge for a repeat. Finding 5 changes. Reversing the winner of a road main matters even more, but now both workers can earn Star Power by beating the booker's forecast.

| What the player sees | Before 273 | After 273 |
|---|---:|---:|
| 1. Swap the 20-minute main with the opener | −1.35★ | −1.33★ |
| Give the main 25 minutes instead of 16 | −1.34★ | −1.34★ |
| 2. Bouts where style fit changed the printed rating | 5.86% | 5.92% |
| 3. Spread in the opening heat base grouped by Talk and Look | 3.49% | 3.49% |
| 4. Road bookings repeating last week's pair | 71.3% | 70.8% |
| Worked pair-weeks charged for a repeated town result | 1.73% | 1.72% |
| 5. Reverse a dirty road win, first worker's weekly Star Power | −8.31 | −27.32 |
| Cut 25 minutes to 16, same worker's Star Power | 0 | +1.07 |

The lower grade still counts 60% in each skill. Physicality also limits time. A four-star clean win still spends a quarter of the heat exponent where a three-star win spends none. A targeted promo can clear the town's repeat charge. A clean blowoff leaves a stronger memory. Restaging it the next week cost about 243 people a night.

**The new test.** Raise the rating of each road main by half a star without changing the forecast or either solo performance. The first worker's weekly Star Power changed by +4.79 and the second worker's by +3.30, on average. The [breakdown](#who-gets-the-credit) separates that test from a change of minutes.

**22 December 2026.** A study of main at `39ea418c`, engine 0.70.0, after Version 273 ([I406](DECISIONS.md)). [Backlog 128](BACKLOG.md#128-an-engine-audit-do-the-variables-interact-the-way-they-should-raised-2026-12-22), read alongside [123](BACKLOG.md#123-a-simulation-not-a-set-of-levers-raised-2026-12-22). The audit changes no play, constants or saves.

## The variables

### How to read the figures

Use Node 22.23.5, pnpm 10.28.0 and the locked dependencies. From the root run

```sh
pnpm exec tsx packages/cli/src/engine-audit.ts
```

The run took 5 minutes 51 seconds here, with the test suite also running. It writes eleven CSVs under `design/engine-audit/`.

[Harness](../packages/cli/src/engine-audit.ts) · [tests](../packages/cli/test/engine-audit.test.ts) · [weeks](../design/engine-audit/seasons.csv) · [changes](../design/engine-audit/sweeps.csv) · [spread by variable](../design/engine-audit/spread.csv) · [outcome scales](../design/engine-audit/outcomes.csv) · [styles and slots](../design/engine-audit/cuts.csv) · [entry grades](../design/engine-audit/entry.csv) · [risks](../design/engine-audit/risks.csv)

[Star Power and ranks](../design/engine-audit/walk.csv) · [Starting base](../design/engine-audit/opening.csv) · [build and spend](../design/engine-audit/build.csv) · [weight boundaries](../design/engine-audit/size.csv)

[Variable table](#who-reads-what) · [one-change tests](#move-one-thing) · [four groups](#the-four-groups) · [interactions](#interactions) · [ranked suggestions](#what-to-try-first)

**What ran.** Engine 0.70.0 with pinned constants. The audit calls the [sameness harness](../packages/cli/src/sameness-harness.ts) for its sandbox, booker's picks with draft contracts and `starPowerRules: 'walk-v1'`. Draft recipe 4, vacant belt, economy 1, Balanced and Mixed, TV market, Presence, premises, town and settled memory, fit, halls, admission, finishes, feuds, promos and promo ends. Moves parked. New Promotion Mode games also use the walk. The numbers here are for the sandbox. Promotion Mode has a different opening and direct points. Older saves without the rule still use the old calculation.

**Before and after.** The [earlier audit](https://github.com/jtsmith509/payoff/blob/eb4b9722/docs/ENGINE-AUDIT.md) and [its data](https://github.com/jtsmith509/payoff/tree/eb4b9722/design/engine-audit) are the 0.69.3 baseline at `ef2d7046`. The earlier audit followed the published draft description. This one passes draft contracts to the booker through the shipped harness. The same twelve seeds and selection rule give 59 road weeks before and 57 now. They needn't produce the same later opponents, bills or folds. Each change compares two replays of the same week **within** a build. Differences between the columns also reflect where each game went. All single-build figures below use the shipped walk.

**An ordinary week.** The automatic owner and booker play seeds 1–12 for up to 104 weeks each. The observer wraps the same default hooks, re-scoring each landed fit with the same draws and the style input removed. A test checks the observed world against an ordinary tick by hash. Each seed also runs through the sameness harness's `measureSeed` with unwrapped hooks. The audit checks weeks, bouts, shows and closing cash against it and uses its `report` for the annual results. Only seed 11 folded, in week 78 compared with week 102 before. That gives 1,222 weeks and 23 complete years.

**One change.** Take the same save before weeks 6, 19, 36, 51, 63 and 84 and first-year Saturday main-event blowoffs. Use only weeks with an existing pair and room for the test. The weeks file lists the 159 used (57 road, 102 big, including 12 Classics). There were 21,801 comparisons across 165 tests, summarized in 382 rows. The big dates in this sample favour payoffs. Keep the cards and office decisions, hold raises out of both arms so an altered worth can't make a planned raise illegal, clear that card's promos and standardize its main to 20 minutes, first-listed worker winning dirty on the road or clean on Saturday, no title, stipulation or blowoff. Re-run the tick, keeping execution, booth and cooperation draws with each bout on fixed cards. Actual refusals, injury rolls, substitutions and rounding still apply. A swap moves both bouts and the default shares. The 1–60 minute test gives the other bouts eight minutes apiece and clean finishes in both arms so every card fits. The 14-minute grade tests show how much the 20-minute reference asks of a worker. The observed median across all bouts was 14 minutes.

- Each row in **changes** is the mean of paired differences, level minus reference. `n` counts weeks. Stars are raw. `changed` is the fraction of that card's nights that change the displayed quarter-star mark. `absoluteStars` takes the absolute difference of each week's averages before averaging. Crowd and gate are people and gross dollars per night on that card. Cash is the whole week's net change in dollars. Buzz averages all five towns.
- Heat is the pair's **end-of-week multiplier** H, with E its exponent. A change to initial E will carry through. The separate display column uses the engine's 50–100 scale. SP is the first worker's weekly change including decay and other nights. The other personal columns are that worker's weekly changes. A positive wear difference means more Longevity left. The `w.turnShare`, `w.return` and `p.settled` test levels count weeks since the event. The corresponding spread rows use actual share, fade and settlement cost.
- `otherSP` follows the original second worker. `spChanged` and `otherChanged` count the fraction of weeks where those changes differed by more than a billionth of a point. The mark test sets last week's hot or cold mark on the first worker. The run and bad-loss tests set the **second** worker's history. Reaction draws follow show, match ID and worker through paired replays.
- `n.stars` in the sweeps is a diagnostic. Add a quarter or half star to each completed road main after resolution, capped at five and skipping no contests. Return the revised raw and printed rating to the tick. Keep the same two solo performances, result, attendance, forecast and draws. This separates the value of exceeding the forecast from the value of changing the advertised bout.
- Exceptions are named in the rows. The Face and Heel tests select the worker on that side. `lower` and `upper` take ten points off the initially lower or higher of that one grade. The ranks can cross. The alternate opponent comes from the opener. The opening promo measures the first bout and its pair. For estimates, Crowd Reading, booker Evaluation, recent meeting and the two philosophies the booker chooses again with the same random streams. Stars then follow the main event, heat and SP still follow the original subjects. Winner, tone, segment, placement and speaker each have a separate control.
- The style grid, forced phase choices, injected prior broadcast at full reach, extra visit and hypothetical histories are diagnostic inputs. They isolate a rule even where the office can't arrange it. The forced broken finish is a stress test on every night of that loop. December amounts are already committed, so cash excludes the cheque. The sweep samples the allowed range, including boundaries. Unbounded quantities use stated examples. A 0–100 test can go well outside a particular recruit's starting range. Compare the observed percentiles before pricing an effect into the game.
- **Entry** varies one component before derivation on a real recruit's trait record, at age 25, median draws and a 50 Talk / 50 Look opponent. A separate `initial` test transmits just one grade through a newly calculated base to the real week. Existing relationships keep their base. **Risks** gives probabilities per roll. Refusal holds a clean big show at neutral noise, Do Business 70, Ego and Promoter Loyalty 50, no size-of-star or precedent premium. Exit assumes a current deal. A rare event can have a real chance and no hits in a paired test.

### Who reads what

The letters give the judgment for that job. **N** means no live outcome read, **W** too weak to notice in its ordinary use, **R** about right, **D** dominant. A dominant limit can be quite appropriate. Where a rule is parked or a record has a second job I say so. All paths start in [the saved records](../packages/engine/src/model/types.ts) or [the world](../packages/engine/src/model/world.ts). The [tick](../packages/engine/src/sim/tick.ts) is the order of operations. I count a number once even if the office copies it into three records. Prices, money and percentages below are in player units.

#### The worker

| Variable | Read and consequence | Call |
|---|---|---|
| Source, boom draw, birth week, age | [Generation](../packages/engine/src/gen/character.ts) sets age and trait distributions. Recruits from the Other pool can boom and get an outside contact. Age reaches the hiring tie, starting reserve, weekly wear, cold reactions after 30 and Physicality ceiling. That ceiling loses 1 point a year from 32, 1½ from 38. The saved boom flag has done its work. | R / N after entry for boom |
| Athleticism, Constitution | [Entry](../packages/engine/src/gen/derive.ts) takes 80% and 20% for Physicality, separately for start and potential. Both feed body and style. Constitution also seeds reserve and reduces injury risk by two thirds across the scale. | R |
| Charisma, Creativity | Look starts at 60% of a 70/30 blend. Talk starts at 40% of the reverse. Full ceiling blends set potential. Charisma also sets both side ceilings with their leans, initial liking, side practice and promo growth. Creativity helps set style. | R |
| Business Sense, Work Ethic | The former raises contract asks. The latter helps pick a style and multiplies learning from opponents and early experience. 0→100 added 0.039 Persona in one replay week. | R |
| Loyalty, Ego | Loyalty lowers asks and affects counters and sanctions. It seeds Promoter Loyalty and pulls it back by 1% of the gap each week. Ego raises asks, lowers initial affinity and cooperation, complicates refusals, threats and discipline. Extreme Ego moved the rating by −0.22★. | R |
| Eight trait floors, starts and ceilings, Face and Heel lean | The generator writes all three values per trait. Starts drive wrestler traits. Each side ceiling uses the Charisma ceiling × (0.55 + 0.45 × the side’s 0–1 lean). Side skill starts at half that potential. Each grade start and ceiling gets an independent draw with standard deviation 5. Staff use ceilings. No weekly training uses a **trait** floor. | N floors, R inputs at entry |
| Physicality, Storytelling (Talk), Persona (Look) | [Quality](../packages/engine/src/match/quality.ts) uses all three. Physicality sets pace, stamina and wear. Talk sets the range, narrows execution noise and sells a feud. Look can shorten the range and sells the speaker. Talk and Look enter heat base, Presence, expected crowd reaction and estimated booking value. | R, D past the pace limit |
| Face skill, Heel skill, side, turn date and share | [Turn](../packages/engine/src/rel/turn.ts) and [resolution](../packages/engine/src/match/resolve.ts) use only the two active skills on opposite sides for stars, personal performance and draw. Same side gets ×0.85. A turn starts at 70%, takes four weeks to reach full and locks another turn for 13. | R |
| Each grade's floor and ceiling | [Dynamic update](../packages/engine/src/core/dynamic-update.ts) corrects 20% of any overshoot per update plus drivers and noise. Neither bound caps tonight's work. The inactive side can sit still until a promo or turn. A new grade starts with a floor 15 points below the start, limited by zero and the ceiling. | R |
| Career matches, lifetime appearances, recent nights | Career controls the first 1,500 matches' learning, experience bands, premises and old move starts. Lifetime appearances increments alongside it without a second sporting use. The last four weeks set injury odds and freshness. Fewer than 12 nights helps a reaction. At 20, featured workers risk going stale. At the tenth, fiftieth and ninetieth percentiles the worker had 20 recent nights. | R / N / R |
| Longevity now and at entry, injury drop, pending retirement | [Wear](../packages/engine/src/dev/ratings.ts) uses age, minutes, Physicality, opponent competition, rest, noise and pull above start +5. A drop costs 4–16 right away. At 8+ the worker misses the rest of this week. Below 6⅔ reserve retirement follows next week. | R |
| Do Business, personal precedent, Promoter Loyalty | Do Business seeds the other worker's private trust. Cooperation, especially at the finish, and the crowd move it. It screens significant losses and feeds [refusal](../packages/engine/src/sim/refusal.ts). Personal and office precedents add to refusal log odds and halve yearly. Current loyalty also affects cooperation, reliability, counters and exits. | R for conduct and retention, W for loyalty in the ring |
| Guarantee, points, contract key, signing and expiry, worth, personal draw, weeks short, pay pull | [Payroll](../packages/engine/src/econ/payroll.ts) reads standing, temperament and market. The personal term spans ±0.12. Points split a pool here. Under direct contracts one point pays 1% of gate on a night worked and the office must have room under the points cap. Dates and keys identify terms and renewals. After eight short weeks and a log shortfall over 0.15, loyalty loses up to 0.08 a week. Accumulated pull identifies a jump for money and affects redress. | R |
| Weeks unbooked, status, suspension and away clocks, return week, pending exit, leaving reason and destination | [Talent](../packages/engine/src/sim/talent.ts), substitutions, payroll and title vacancy. Three idle weeks double exit risk. Suspended or away weeks pause some clocks. A loser leaves for 12 weeks and comes back with up to +25% bout appeal and +50% build, fading over six weeks. Destination names the office in the wire. | R, N for destination as a future rival |
| Star Power, own self-promo streak | Draft rank and the simulated weekly gain set opening standing. Log standing buys appeal. Rank and gap steer protection, winner, premise, transfer and terms. Promoting oneself repeatedly multiplies the exposure by 0.6 each step. A featured week or a break clears it. | D for results, W for another point at the top |
| Name, ring name, mask, division, body, weight, size class, ring style | [Profile](../packages/engine/src/gen/profile.ts) uses seeded height, traits, division and giant billing for weight, then standardized weight for style. Ordinary billed weights span 170–400 lb, women 115–190, giants up to 460. Class and pounds reach Size. Division gates pair, target and belt. A mask lifts camera. A billed hometown matching the stop helps the personal reaction. Portrait and role copy alone give no bonus. | R eligibility, W style and size, N colour |
| Leader, gap, solo work, forecast error, loss quality and upset | [Transfer](../packages/engine/src/sim/transfer.ts) prices winning and losing separately. A short or weak loss comes first in the test. Beating the forecast can protect the loser as well as reward the winner. | R, D for an upset over the leader |
| Crowd mark, run, bad losses and last week worked | [Reactions](../packages/engine/src/sim/crowd.ts) read mark direction and age, the result, workload, age and consecutive squashes. Hot and cold marks fade over five weeks. A losing run can deepen a slide. The last week worked helps explain a return. | R |
| Home, remembered winner, signature, big or cold night, recent totals | [After the bell](../packages/engine/src/sim/crowd-week.ts), home takes precedence over local recognition or a win in the town's saved beats. A winning signature can help where moves run. A large reaction changes standing immediately. Recent totals, mark count, start, opponent and reason tell the story of a run. | R, N for descriptive fields |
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
| Premise kind, favoured worker, fit, streak, routes and stalls | [Premise](../packages/engine/src/rel/premise.ts) checks size, class, Talk, Physicality, standing, experience, alignment and competing premises. Opening ×0.85/1/1.10. Route ×1.20, stall ×0.75. Streak matters. Totals tell the history. The requested clean payoff lifts the winner's award 15% without raising the debit. | R |
| Each town's last featured week, winner, beat and count, settled week, winner and champion | [Towns](../packages/engine/src/rel/towns.ts) trims shared E. A remembered win in any pair can also help that worker’s next crowd reaction in that town. [Settlement](../packages/engine/src/rel/settled.ts) trims demand and the booker's value for up to 26 weeks. | W beats, R settlement |
| Winner, finish, blowoff, story angle weeks | Clean, dirty, DQ and draw build ×0.90/1.05/1.10/1.25 before spend, with different crowd costs and transfers. A blowoff needs four built weeks and a big card. An angle is a recovery decision after a broken finish. It also adds 0.8 to personal precedent and 0.2 to roster precedent. For eight weeks it adds 0.05 to hype before caps and multiplies buildup by 1.30. | D winner for SP, R finish and blowoff, W angle frequency |
| Slot, count, minutes, allocation of focus, production and hype | [Cards](../packages/engine/src/sim/card.ts) and [allocation](../packages/engine/src/match/allocation.ts) govern legality, time, slot weight, booth, length pull, work, poster, pay, loyalty and personal gain. Normally 4–6 bouts, 100 road minutes or 130 Saturday, three per promo. Explicit shares must each total one. | D default slot and overstaying, R allocation |
| Card kind, calendar, town order, additional Saturdays, stipulation, last use, fall score | [Calendar](../packages/engine/src/sim/calendar.ts) chooses venue, dates, deadlines, price and available rules. [Stipulations](../packages/engine/src/sim/stipulation.ts) gate finishes, pace, reward, risk, return and spend. The draw recovers over 8/12/20/16 weeks for falls/no-DQ/cage/loser leaves. Fresh appeal lifts are 10/12/25/30%. Falls need 20 minutes. Their quality lift stays fresh and their appeal lift is for big shows only. No-DQ and cage raise injury risk by half. A sweep gets ×0.97 stars and ×1.25 on the winner's transfer. A 1–1 draw has no winner. | R |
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
| Phase choices, booth choices, phase quality, raw and displayed stars | [Resolution](../packages/engine/src/match/resolve.ts) weights opening/control/comeback/finish 10/25/25/40. Cooperation, call and fit work by phase. The common multipliers and execution draw precede the star curve. A broken finish caps at 2★. Raw stars feed chapters, buzz, promises, Prestige, TV, the championship and the surprise against forecast. Display rounds to quarters. | R |
| Advertised appeal, demand, attendance, gate, costs and payoffs | [Attendance](../packages/engine/src/econ/attendance-model.ts) uses the three best appeals before bell time. Crowd drives personal gain, pay, Do Business, occupancy, Prestige, TV eligibility and next prices. Gate is headcount × price. Concessions add $0.25 a head separately. Rent, crew travel, production, ads, guarantees, payoffs, visitor fees, TV, staff and overhead settle to cash. | R, D seat cap |
| Refusal, double-cross, injury and substitution | [Hooks](../packages/engine/src/sim/hooks.ts) check the loop main and every Saturday loser. A refusal can change the advertised match. A broken finish can prompt next week's case. A substitute can lose the promised payoff and stipulation. Injury is charged after each bout. | R consequences, W frequency of stories |

**Scope of the list.** Calendar week, year, scenario, unlocked features, difficulty and rule versions select dates, permissible actions, disclosure and goals. Pool recipes, seeds, keyed draws, saved stream positions, event and ledger counters, IDs and names identify records and reproduce them. Rosters and pair keys determine eligibility. Archives, papers, scene labels, score history, year-to-date cash, roster weeks and performance totals feed history, [scoring](../packages/engine/src/score/method-b.ts) and endings. I haven't treated each ID, archived copy, display string, authored victory bar or RNG state as a graded input. The [formula registry](REGISTRY.md) lists the constants behind those reads.

### Move one thing

A sample from [all the sweeps](../design/engine-audit/sweeps.csv). Positive means more than the comparison week. Zero includes rounding. A difference between two tested levels uses the same weeks in both rows. These are road mains unless marked otherwise. A change from 25 to 75 spans much more than a usual booking choice. For example, the middle 80% of observed Physicality ran from 34 to 57.

| Change | Weeks | ★ | End H | End E | People | Gate $ | SP |
|---|---:|---:|---:|---:|---:|---:|---:|
| Physicality 25 → 75, 14 minutes | 57 | +0.424 | −0.054 | −0.226 | 0 | 0 | +3.73 |
| Physicality 25 → 75, 20 minutes | 57 | +1.097 | −0.069 | −0.298 | 0 | 0 | +3.34 |
| Talk 25 → 75, 14 minutes | 57 | +0.537 | −0.067 | −0.283 | 0 | 0 | +11.25 |
| Talk 25 → 75, 20 minutes | 57 | +0.883 | −0.084 | −0.356 | 0 | 0 | +11.25 |
| Look 25 → 75, 20 minutes | 57 | +0.310 | −0.033 | −0.147 | 0 | 0 | +11.59 |
| Face 25 → 75 | 55 | +0.373 | −0.041 | −0.196 | +55 | +96 | +1.83 |
| Heel 25 → 75 | 53 | +0.373 | −0.038 | −0.182 | +56 | +98 | +1.42 |
| Same side → opposite sides | 57 | +0.369 | −0.036 | −0.172 | +56 | +96 | +1.17 |
| Fresh turn → week four | 57 | +0.114 | −0.012 | −0.058 | +17 | +30 | +0.55 |
| All-Rounder → Technical | 57 | +0.051 | −0.007 | −0.033 | 0 | 0 | +0.57 |
| All-Rounder → Power against Aerial, 14 minutes | 57 | +0.130 | −0.017 | −0.076 | 0 | 0 | +0.49 |
| Liking 0 → 100 | 57 | +0.058 | −0.006 | −0.027 | 0 | 0 | +0.55 |
| Trust 0 → 1 | 57 | +0.135 | −0.015 | −0.065 | 0 | 0 | +2.55 |
| Ego 0 → 100 | 57 | −0.221 | +0.024 | +0.103 | 0 | 0 | −4.18 |
| Cooperate → compete, first three phases | 57 | −0.743 | +0.053 | +0.229 | 0 | 0 | −11.77 |
| Sell → call every phase | 57 | +0.314 | −0.030 | −0.135 | 0 | 0 | +5.32 |
| SP 0 → 100 | 57 | 0 | 0 | 0 | +112 | +202 | −20.89 |
| SP 100 → 600 | 57 | 0 | 0 | 0 | +35 | +63 | −79.77 |
| Opening Talk 0 → 100 through B alone | 57 | +0.154 | +0.257 | −0.084 | +40 | +72 | +1.13 |
| Opening draw −2 → +2 standard deviations | 57 | +0.722 | +1.204 | −0.369 | +187 | +339 | +6.26 |
| B 1.02 → 1.25 | 57 | +1.004 | +1.816 | −0.555 | +266 | +479 | +9.73 |
| E 0 → 8 | 57 | +0.859 | +1.143 | +6.094 | +226 | +404 | +5.66 |
| Trade opponents with opener | 56 | −1.139 | −0.661 | −3.918 | −212 | −384 | −13.53 |

The next tests keep the two wrestlers. Swapping slots changes the rest of the bill too. Allocating the full share to one bout leaves nothing for the others in that column.

| Change | Weeks | ★ | End H | End E | People | Gate $ | SP |
|---|---:|---:|---:|---:|---:|---:|---:|
| Main → semi | 28 | −0.507 | +0.052 | +0.217 | −21 | −31 | −6.71 |
| Main → opener | 28 | −1.329 | +0.069 | +0.274 | −234 | −397 | −20.15 |
| Focus 0 → all | 57 | +0.482 | −0.049 | −0.221 | 0 | 0 | +7.91 |
| Production 0 → all | 57 | +0.733 | −0.078 | −0.350 | 0 | 0 | +0.55 |
| Hype 0 → all | 57 | +0.644 | −0.073 | −0.332 | +80 | +143 | +1.06 |
| 16 → 14 minutes | 57 | −0.003 | +0.001 | +0.003 | 0 | 0 | 0 |
| 16 → 20 | 57 | −0.153 | +0.012 | +0.036 | 0 | 0 | −0.61 |
| 16 → 25 | 57 | −1.339 | +0.055 | +0.217 | 0 | 0 | −1.07 |
| 16 → 30 | 57 | −2.067 | +0.043 | +0.163 | 0 | 0 | −2.90 |
| Reverse the winner | 57 | 0 | −0.004 | −0.011 | 0 | 0 | −27.32 |
| Add ¼★ after the bell | 57 | +0.250 | −0.028 | −0.126 | 0 | 0 | +2.82 |
| Add ½★ after the bell | 57 | +0.499 | −0.058 | −0.270 | 0 | 0 | +4.79 |
| No mark → hot last week | 57 | 0 | 0 | 0 | 0 | 0 | +3.38 |
| No mark → cold last week | 57 | 0 | 0 | 0 | 0 | 0 | −4.99 |
| Clean → dirty | 57 | 0 | +0.052 | +0.252 | 0 | 0 | −7.25 |
| Clean → DQ | 57 | 0 | +0.088 | +0.412 | 0 | 0 | −11.60 |
| Clean → draw | 57 | +0.153 | +0.150 | +0.689 | 0 | 0 | −28.28 |
| Add two out of three falls, 2–1 | 57 | +0.254 | −0.025 | −0.095 | 0 | 0 | +0.98 |
| Add two out of three falls, 2–0 | 57 | +0.076 | −0.001 | +0.009 | 0 | 0 | +0.81 |
| One previous escape in each town | 57 | 0 | −0.031 | −0.150 | 0 | 0 | +1.21 |
| Same test with a match promo | 57 | 0 | 0 | 0 | 0 | 0 | +1.21 |
| 26 weeks since settlement → one | 57 | 0 | 0 | 0 | −243 | −435 | −1.56 |
| Add match promo | 57 | 0 | +0.054 | +0.269 | 0 | 0 | +0.52 |
| Add self promo at rival | 57 | 0 | −0.028 | −0.134 | 0 | 0 | +6.49 |
| Winner speaks → loser speaks | 57 | 0 | 0 | +0.001 | 0 | 0 | −0.52 |
| Loose → right before | 57 | +0.120 | −0.015 | −0.067 | 0 | 0 | +1.78 |
| Over → Heat after a loss | 57 | 0 | +0.021 | +0.101 | 0 | 0 | 0 |
| Add a story angle | 57 | +0.113 | +0.016 | +0.085 | +17 | +30 | +1.22 |
| Saturday, add a title | 34 | 0 | 0 | 0 | 0 | 0 | 0 |
| Saturday, add a cage | 102 | +0.114 | −0.004 | −0.016 | +47 | +107 | +0.61 |
| Saturday, declare the blowoff | 102 | 0 | −0.608 | −2.989 | 0 | 0 | +0.67 |
| Saturday blowoff, add loser leaves | 102 | −0.023 | −0.413 | −2.964 | +62 | +140 | −0.24 |

A town change applies to each stop. The extra visit tests the attendance penalty alone. The injected clean TV finish reaches every stop. The price rows use dollars. The raw price levels are cents.

| Change | Weeks | ★ | End H | End E | People | Gate $ | SP |
|---|---:|---:|---:|---:|---:|---:|---:|
| Road $1.75 → $2.00 | 57 | 0 | 0 | 0 | −114 | +143 | −0.71 |
| Road $2.00 → $2.25 | 57 | 0 | 0 | 0 | −131 | +49 | −0.80 |
| Saturday $2.25 → $2.50 | 102 | 0 | 0 | 0 | −288 | +227 | −0.36 |
| Production low → high | 57 | +0.243 | −0.027 | −0.123 | 0 | 0 | +0.55 |
| Promotion low → high | 57 | 0 | 0 | 0 | +94 | +169 | +0.60 |
| Classic production $0 → $5,000 | 12 | +0.282 | −0.012 | −0.044 | 0 | 0 | 0 |
| Classic advertising $0 → $5,000 | 12 | 0 | 0 | 0 | +121 | +303 | +0.18 |
| Promotion Prestige 100 → 500 | 57 | 0 | 0 | 0 | +71 | +130 | +0.45 |
| Long-Term Planning 0 → 100 | 57 | 0 | +0.039 | +0.192 | 0 | 0 | 0 |
| Framing 0 → 100 | 57 | +0.224 | −0.024 | −0.107 | 0 | 0 | +3.04 |
| Office Promotion 0 → 100 | 57 | 0 | 0 | 0 | +62 | +112 | +0.40 |
| Population 20,000 → 400,000 | 57 | 0 | 0 | 0 | +1,765 | +3,092 | +10.92 |
| Seats 600 → 4,000 | 57 | 0 | 0 | 0 | +970 | +1,639 | +5.95 |
| Popularity 0 → 100 | 57 | 0 | 0 | 0 | +758 | +1,345 | +4.73 |
| Reputation 0 → 100 | 57 | 0 | 0 | 0 | +220 | +396 | +1.39 |
| Smart 0 → 100 | 57 | 0 | 0 | 0 | 0 | 0 | 0 |
| Add a visit | 57 | 0 | 0 | 0 | −161 | −291 | −1.02 |
| Add an attraction | 57 | 0 | 0 | 0 | +77 | +138 | +0.48 |
| Local recognition 0 → 1 | 57 | 0 | 0 | 0 | +69 | +123 | +0.44 |
| Show a clean result free last week | 57 | 0 | 0 | 0 | −243 | −434 | −1.56 |

### How much of a season's spread goes with each number?

I grouped the ordinary results by one input at a time. Each entry is a **percentage of variance**. Take each group's difference from the overall mean, square it, multiply by the group's count, add those products and divide by the total squared deviations. Use the actual categories, or up to ten equal-count bands for numbers with more than ten values, keeping ties together. The [full table](../design/engine-audit/spread.csv) includes the observed range, tenth percentile, median and ninetieth percentile across bouts. A dash means no comparison. A printed zero can be small.

- **Stars** use all 32,733 bouts (2.18 ± 0.70, mean ± standard deviation). **H** uses final level (1.435 ± 0.361), **ΔE** the week's movement (+0.411 ± 1.229). Count each of 6,560 pair-weeks once, with the last outing supplying the bout fields. **SP** uses 6,555 weeks for first-listed workers (−0.28 ± 17.66), taking the last such booking. This skips workers who only appear second and idle workers. A Saturday can close a road program.
- **People** (1,416 ± 1,299) and **gate** ($2,659 ± $2,598) count each of 6,110 houses once, using the main as the match on the poster. The actual draw uses the top three. **Local** repeats that calculation after subtracting the mean of each town from that outcome. All five populations identify a unique town.
- Each cell answers what can be distinguished by that input **alone**. Percentages overlap. The booker gives good pairs time, high bills and returns. A field such as last town beat tags a featured bout even when no charge applies. These figures describe this schedule, with repeated workers, towns and cards. They cannot give independent causal shares. Read the one-change tests for that direction of evidence.

| Group by | ★ | H | ΔE | People | Gate | SP | Local people | Local gate |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Slot | 67.05 | 36.29 | 5.54 | — | — | 3.14 | — | — |
| Minutes | 48.25 | 12.42 | 7.29 | 3.21 | 3.74 | 1.75 | 1.02 | 1.36 |
| Pair grade blend | 44.30 | 5.74 | 0.21 | 0.19 | 0.11 | 1.11 | 3.41 | 1.15 |
| Lower solo blend | 40.93 | 5.37 | 0.22 | 0.19 | 0.09 | 1.11 | 3.47 | 1.00 |
| Higher solo blend | 27.91 | 3.84 | 0.15 | 0.03 | 0.14 | 0.73 | 0.52 | 1.69 |
| Physicality | 1.45 | 0.66 | 0.05 | 0.01 | 0.13 | 0.09 | 0.23 | 1.42 |
| Talk | 15.33 | 2.67 | 0.05 | 0.12 | 0.05 | 0.38 | 2.36 | 0.56 |
| Look | 15.60 | 3.05 | 0.16 | 0.08 | 0.08 | 0.42 | 1.56 | 0.87 |
| Active sides multiplier | 30.61 | 1.98 | 0.19 | 0.17 | 0.11 | 0.36 | 3.30 | 1.22 |
| Styles together | 3.32 | 1.74 | 0.05 | 0.11 | 0.19 | 0.30 | 2.08 | 2.14 |
| Fit phase or none | 1.44 | 0.94 | 0.01 | 0.04 | 0.03 | 0.15 | 0.77 | 0.30 |
| Pounds apart | 1.08 | 2.31 | 0.06 | 0.09 | 0.07 | 0.16 | 1.80 | 0.77 |
| Base | 11.99 | 32.70 | 0.28 | 0.17 | 0.14 | 0.80 | 3.25 | 1.62 |
| Starting E | 36.82 | 45.84 | 34.09 | 0.15 | 0.53 | 1.34 | 2.80 | 6.00 |
| Heat at bell | 43.02 | 70.61 | 22.51 | 0.40 | 0.64 | 1.93 | 7.64 | 7.24 |
| Premise | 14.76 | 13.83 | 2.56 | 0.11 | 0.04 | 1.01 | 2.17 | 0.48 |
| Prior featured count | 35.13 | 23.90 | 9.46 | 1.75 | 1.61 | 2.22 | 1.55 | 1.43 |
| New, repeat or return | 15.46 | 24.02 | 5.37 | 0.17 | 0.29 | 0.86 | 3.07 | 3.21 |
| Planned result | 1.67 | 1.56 | 2.30 | 0.03 | 0.01 | 10.57 | 0.06 | 0.02 |
| Finish | 33.32 | 33.66 | 9.53 | 8.63 | 12.76 | 1.93 | 0.17 | 6.14 |
| Blowoff | 1.05 | 1.13 | 86.42 | 12.23 | 17.29 | 0.96 | 0.43 | 7.97 |
| Stipulation | 22.40 | 10.18 | 55.28 | 6.17 | 8.38 | 2.04 | 0.39 | 3.83 |
| Pair promo | 20.90 | 35.46 | 5.67 | 0.69 | 1.47 | 0.96 | 1.10 | 4.47 |
| Standing | 20.17 | 2.75 | 0.10 | 0.17 | 0.14 | 1.27 | 3.35 | 1.61 |
| Prior crowd mark | 6.57 | 1.87 | 2.29 | 0.02 | 0.09 | 0.96 | 0.30 | 1.03 |
| Winning or losing run | 2.49 | 2.19 | 1.12 | 0.03 | 0.05 | 2.93 | 0.55 | 0.55 |
| Straight squashes lost | 1.20 | 0.53 | 0.00 | 0.00 | 0.02 | 0.25 | 0.08 | 0.25 |
| Home town | — | — | — | — | — | — | — | — |
| Big, cold or ordinary reaction | 3.50 | 1.17 | 0.29 | 0.05 | 0.02 | 15.29 | 0.03 | 0.10 |
| Good loss | 4.19 | 1.99 | 0.50 | 0.00 | 0.00 | 4.40 | 0.01 | 0.01 |
| Office Prestige | 0.67 | 0.61 | 1.03 | 1.03 | 1.27 | 0.66 | 19.87 | 14.51 |
| Price charged | 0.25 | 0.74 | 3.51 | 0.77 | 3.24 | 0.37 | 36.82 | 19.79 |
| Town by population or seats | 0.00 | 0.86 | 24.42 | 94.81 | 91.25 | 0.15 | 0.00 | 0.00 |
| Smart | 0.00 | 0.86 | 24.42 | 91.31 | 88.42 | 0.15 | 0.00 | 0.00 |
| Popularity | 0.91 | 0.89 | 16.28 | 37.20 | 50.79 | 0.23 | 4.84 | 15.08 |
| Reputation | 3.28 | 0.69 | 0.53 | 1.22 | 1.15 | 0.26 | 8.68 | 7.05 |
| Advertised appeal | 3.32 | 4.03 | 14.88 | 4.52 | 8.38 | 0.19 | 7.53 | 22.52 |

**Reading the files.** The 241 rows include all 112 names in D182. `w` is the first-listed worker, `opponent` the other, `p` the pair, `b` the booking, `s` staff, `o` the office and `t` a town. `n` includes intermediate and final results. Using attendance to account for gate, or stars to account for stars, is an accounting check. `pair` means the grade after blending. `lower` and `upper` refer to that grade, the two solo columns to whole workers. `p.fit` is the eligible phase, `p.fitLanded` the actual lift. `b.segment` looks for a promo between these two. `n.boothCall` counts phases spent selling. `n.costs` adds rent, travel and production. The season pairing column uses recent meetings. The sweep trades opponents instead. `w.mark`, `w.run` and `w.badLosses` are measured going into the week. `n.baseGain` is before reaction, `n.expected` and `n.reaction` include the expected or actual lump, and `n.tail` distinguishes big, cold and ordinary reactions. These are outcomes on one night. The SP column still measures the whole week.

**Limits.** A zero-value count in the spread file means no observation. Five are parked move fields. The sixth is the booker's incident finding, which has no ordinary match value. A single value means there was no variation. In particular these cards supply no comparison for turns in progress, women, visiting attractions, live angles, a billed hometown matching the stop or local broadcast recognition. A market offer is possible without an airing. The TV rows in the sweeps test the paid house after a broadcast. They don't estimate the value of signing a station.

The approval of a deal, appointment of staff, number of matches, calendar of extra Saturdays, rent agreement, division mix, eligibility and generated body are not independent sliders in the replays. They enter as rules, observed differences or separate boundary tests. I haven't assigned a star or dollar to changing an ID, firing the subject of the test, altering a birth record and redrafting a life, or running the same office under every scenario. Availability, negotiations, rare incidents, career exits, alternate economies and scoring have rules or odds below where a comparable pair of nights is missing. The generator chooses body and leans alongside other traits. The Size test holds style fixed. It gives no independent causal share for height. This measures one week's response and several seasons' associations. It doesn't measure how a player would adapt for years to a rule change.

## The four groups

I used a quarter star as the smallest printed step and one point on the heat scale as a useful reference. For the house I looked at the same town twice and asked what the extra gate would buy. A $25 change on the road can be $125 over five nights. A tiny weekly change can matter for a career. The letters are calls about play, not statistical cutoffs.

### N · Read nowhere in play

Change any of the eight hidden **trait floors** and all the [entry results](../design/engine-audit/entry.csv) stay put. The five **grade floors** do work. The saved boom flag, pair creation date and last-worked stamp, lifetime appearance count alongside career matches, and leaving destination have no separate effect on the contests ahead. Those facts can tell the story without awarding another advantage. Keep those records. I found no live work grade that could be crossed off.

The company profile, home label and founding year are descriptive. The move rules are deliberately parked (D203). The name is still good copy. Likewise a station without a broadcast, a crown without a challenge and a ceiling the worker hasn't reached tell us little about the size of their effects.

### W · Read, but usually too weak to notice

Style fit, the identity of the speaker, ordinary town repeats, small reputation changes and most running differences in liking are here. Across the entire 0–100 scale, liking bought 0.058★. The middle 80% of observed liking was 45–78. Reputation was usually in the 48–52 range. Moving Smart from one end to the other on these dirty finishes changed average buzz by −0.017 and the current house by zero.

At the office, the direct match effects of Match Making (+0.022★ across the scale), Locker Room Management (+0.049★) and Damage Control (+0.017★) are small. Their unusual calls can still matter. Star Making bought 0.0002 Persona in a week. Rebooking these mains with Ring instead of Balanced moved the rating by +0.042★. Attraction moved it by 0★. Roster policy has longer to work through hiring.

### R · About right for the job

A ten-point difference in Talk can move the rating a quarter star. Booking opposite sides, letting a turn settle, putting a promo just ahead of the bout, calling a finish, bringing someone back, and deciding whether to go to a blowoff have different consequences. A booker can use them at different times. The difference between yesterday's pay and a worker's worth belongs mainly in the office. Changing the guarantee from $25 to $300 added $275 to the week's pay, cost the office $275 and changed no stars.

The financial grades have large effects outside these five columns. The full Negotiation range left $4,855 more cash in the week, Financial Management $2,037. Raising a current deal from one point to four moved $1,605 to the worker without changing the size of the pool. These are economy 1 figures.

Some of the best distinctions operate slowly. Changing Athleticism after entry left Physicality on file alone and moved the match by +0.026★ through the recalculated profile. At entry the same range contributes 80 Physicality points before clipping. Moving Work Ethic from 0 to 100 added 0.118 Physicality, 0.093 Talk and 0.039 Look to a week's growth. Moving from no experience to 1,500 matches took 0.105 off Look. At age 60 the reserve fell 0.133 more in the week than at 18. Age also raises the chance of a cold night. In the walk, setting age to 45 instead of 18 cost the first worker 5.83 Star Power and setting it to 60 cost 25.75. The oldest worker on these bills was 41.9. Those tests show the rule beyond the observed range.

[Odds per check](../design/engine-audit/risks.csv) explain why the same worker can look steady for months and then matter a great deal. In 1,222 weeks there were 40 injuries, 33 refusals, 6 broken finishes and 0 bouts under a resulting story angle. A run without a particular outcome can't establish that its chance is zero.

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

Grouping by planned result accounts for 10.6% of the variation in weekly Star Power gains, down from 39.2%. The two styles grouped 0.30%. Switching the winner still has a large direct effect on a road main. Across the whole schedule, grouping by the first worker's last reaction alone accounts for 15.3%. A hot or cold crowd can outweigh the result on an individual night. The [standing comparison](#who-gets-the-credit) separates these questions.

## Interactions

### Who carries whom?

There is no single weaker worker in the calculation. Take the lower **of each grade** at 60% and the higher at 40%. One wrestler can supply the Talk and the other the Physicality. Before cooperation, booth and fit the four phases together give 32½% to Physicality, 40% to Talk and 27½% to Look. The comeback asks most for Physicality, control most for Talk.

| Take ten points off one grade at 20 minutes | Lower | Higher | Lower, gap at least ten | Higher, same pairs |
|---|---:|---:|---:|---:|
| Physicality | −0.266★ | −0.109★ | −0.399★ | −0.096★ (19 weeks) |
| Talk | −0.235★ | −0.187★ | −0.255★ | −0.171★ (17 weeks) |
| Look | −0.070★ | −0.053★ | −0.067★ | −0.044★ (23 weeks) |

**Time is the second vote.** Talk sustains the work. Look ahead of Talk shortens it. The slot supplies 30% of the ideal time. The normal range runs four minutes either side, with the top limited to 10 minutes plus a quarter of the lower Physicality. A 32 opposite a 64 caps that pair at 18 minutes even if the story could run longer. Overrunning the top cuts quality exponentially, by a factor of 1/e every 12 minutes. Past 10 plus a quarter of the **mean** Physicality there's a second cut, 1/e every ten minutes. In this example a 25-minute match can pay both charges. Falls and draws remove the first and double the stamina time (D165, D207). A fresh cage also beat last week's cage by 0.191★.

**Slot adds a third.** The opener averaged 1.48★, the main 3.18★. Better workers get better slots, but the swap still cost 1.33★ with the workers, length, opponent and bout draws held. The opener pulls that long match toward eight minutes. The slot also sets resources and has its own multiplier, 0.95 in the opener and 1.10 in the main. The independent focus, production and hype rows show why the difference survives good work. Don't add those rows to the swap.

### Do the styles suit each other?

Of 15 unordered combinations just three get a phase. Both have to cooperate in it. The extra weight reaches five points of a whole match's phase weights, applied to the quality of **that phase**. Six minutes earns nothing, ten earns half, fourteen earns all of it. That corrects the 14-minute cutoff in the backlog.

| Pair | Phase | Actual bouts | Got the lift | Changed print | Gain at 10 min | At 14 | At 20 |
|---|---|---:|---:|---:|---:|---:|---:|
| Brawler and Technical | Control | 4,675 | 4,009 | 1,398 | +0.055★ | +0.114★ | +0.109★ |
| Technical and Aerial | Comeback | 1,622 | 1,333 | 371 | +0.053★ | +0.110★ | +0.104★ |
| Power and Aerial | Finish | 845 | 808 | 168 | +0.063★ | +0.130★ | +0.123★ |

Counts are from [actual bills](../design/engine-audit/cuts.csv). Gains replace an All-Rounder in the replay weeks. Fit added 0.076★ on the 6,150 occasions it came off, 0.014★ across **all** bills. It changed the printed rating of 1,937 bouts in 32,733. It changed 690 of 6,110 mains but just 98 of 6,110 openers. The [control phase](../packages/engine/src/match/fit.ts) is called “heat” in the code. Winning that phase earns no separate credit toward a feud. A lift that beats the forecast can now earn standing. Giving the Power and Aerial pair its fit at 14 minutes changed the first worker's weekly Star Power by +0.487.

**Size already leans on style.** In [the profile](../packages/engine/src/gen/profile.ts) another 32 lb at fixed traits in the men's division raises the Power selection score by 0.9 and lowers Aerial by 0.8. The corresponding step for women is 15 lb. Those are scores before the choice, not probabilities. Once styles are known, a much bigger opponent doesn't change the lift. Nor is a repeated style a penalty. The missing distinction is in how a particular pair works a particular phase.

**Size can reach a feud.** [Try the Size opening](../design/engine-audit/size.csv) with a stronger draw on the heel side, a three-star dirty heel win, B of 1.10 and average staff. A 199 lb face against a 200 lb heel gets the strong pitch and H of 1.163. At 200 against 200 the weak pitch gets 1.123. A one-pound change crossed the class line. Within a class, 39 lb fails and 40 lb works. The women's division uses just the gap. These comparisons force the pitch. The automatic booker normally passes over weak fits. Estimated Physicality of 60 can also answer a lead Talk of 70 in Last Word. Neither weight nor Physicality enters B directly.

### What carries to the next town?

Every new pair has E of zero, so even a high base buys nothing at first. Let S be the average of the four Talk and Look grades divided by 100. Then B is 1.02 plus 0.23 times the result of clamping 0.35 + 0.60 × (S − 0.5) + 0.18 × the draw to 0–1. One standard deviation of the draw can shift B by 0.0414. Raising **one grade through the full hundred points** can move it only 0.0345 before clipping.

Across [1,092 opening pairs](../design/engine-audit/opening.csv), the spread in B was 0.0400 standard deviation. Grades alone before clipping supplied 0.0088. Grouping by their mean accounted for 3.49% of observed variance (linear fit 3.10%). Later learning can't revise that base. At E of six, B of 1.05 gives H of 1.34 and B of 1.15 gives 2.31. That difference matters twice. Quality uses H to the power 0.41 and advertised appeal uses H to the power 0.69. The booker's own error in B also persists. Its middle 80% ran from −0.041 to +0.045 on these bills.

**Work builds and spends at the same time.** A week's chapter starts at 0.4 and adds 0.12 per average star. Add 0.3 times the promo term times the Framing and speaker multipliers, then cap the chapter at 1.5. A self push alone is an exception. The ordinary increment is 1.5 times that chapter, scaled by planning, remaining room (1 − E/8), finish, premise, return and angle. After adding it, spend half the fraction of the way from three to five stars times the finish factor. Clean spends the full amount, dirty 60% of it, DQ 30%, draw none. A planned blowoff uses its own schedule.

| Same pair, starting H 1.464 (B 1.10, E 4) | End H at 3★ | End H at 4★ | Direction |
|---|---:|---:|---|
| Clean | 1.537 | 1.389 | Goes below the starting heat |
| Dirty | 1.550 | 1.463 | Gives up almost the whole week's build |
| DQ | 1.554 | 1.517 | Builds less |
| Draw | 1.567 | 1.584 | Builds more |

[One ordinary bout, no promo, average staff](../design/engine-audit/build.csv). This explains the minus signs after a better match. Style and Physicality feed the week's stars, and so can help below three or cost heat above it. The stronger story can sell another ticket later through buzz as well. Ending a feud decisively is a good reason to spend. A sharper comeback in an inconclusive match is a weaker one.

**Two kinds of memory.** Of 6,552 road bookings, 4,642 used last week's pair, counting opening weeks in the denominator. Featured results remember the last main or semi in each town for eight weeks. Same winner and same beat count again. Dirty and DQ are both escapes. Draw and no contest clear the beat. A blowoff clears the lot. Each prior repetition costs 0.03 E across the circuit. One in all five towns cost only 0.57 displayed heat points. On these replays the penalty was gone with a match promo, even at three prior escapes. A targeted promo, even a self push, clears that town before comparison. Actual charges came to 15.18 E in 113 of 6,560 heat updates. Meeting again **within** one week in one town has a separate 0.25 E charge.

A clean blowoff settles the pair (D187–188). The next week the bout can lose half its appeal, fading out over 26 weeks. Turning either worker or putting a newly held belt on one can reopen it. An ordinary escape leaves it settled. A disputed blowoff clears the earlier settlement. This is why changing the story can pay more than swapping two finishes.

### Does it matter who says it?

The active Face and Heel grades work together. On opposite sides their multiplier runs from 0.70 to 1.30, using the geometric mean of their effective skills. A poor new face opposite a poor heel can actually do worse than the same-side 0.85. On the road a settled turn bought 0.114★ and 17 people over a fresh one. The automatic owner never turns.

A speaker's Talk scales the promo contribution from 0.75 to 1.25. The best Talk and the largest term for the week can come from different speeches. Swapping these speakers changed mean H by +0.0004. Changing Over to Heat on either side left every headline measure unchanged on a loose promo. After a loss it added 0.021 H. Tone trains the named side at 0.30 times Charisma as a fraction and costs the active side 0.12 times that fraction when crossed. In the face test the change of tone cost 0.71 Face and added 0.29 Heel over the loop. The player can rehearse a turn even if tonight's audience makes no distinction.

What the speaker asks for matters more. A match promo added 1.09 displayed heat points. A self push at the rival cost 0.43. An opening speech placed before the first bout bought 0.114★ there. A closer helps the next house. A story angle from recovery added 0.113★ and 17 people per night in the test.

### Who bought a ticket, and who came out ahead?

The house pays before it sees the match. On a fixed bill the active side grades can move today's draw. Heat, standing, hype, the town and the advertised attractions are already on the poster. Stars, the finish penalty and a broken promise have their say in buzz, popularity and reputation afterwards. Each of the five towns has its own seat count. They share just three Smart readings. Smart alone seems to account for 91.3% of attendance across towns. Within towns it accounts for none. In the direct test it changes the penalty a bad ending leaves behind.

There were 833 full houses. On the tested road prices $2.25 took the most at the gate. $2.00 left about $34 more weekly cash. $2.50 took the most at the selected Saturdays. These are means on those bills. Don't recommend a common price from them. At full reach a clean result given away last week cost 243 seats, while moving one worker from unknown to full recognition bought 69. Giving away a dirty win cost 105, while a DQ or a draw brought 43 more. Even better Presence can hurt when it makes a free clean finish more convincing. The paired Presence test at full reach cost 201 seats across its range. It holds recognition fixed.

### Who gets the credit?

**Yes, a better match now moves Star Power.** In the old game the solo performance earned points. The [old calculation](https://github.com/jtsmith509/payoff/blob/ef2d7046/packages/engine/src/sim/tick.ts#L1606-L1625) gave no credit for raising the bout rating alone. In the walk, the engine subtracts the [booker's forecast midpoint](../packages/engine/src/ai/forecast.ts) from the raw rating. That difference changes the [winner's award and the kind of loss](../packages/engine/src/sim/transfer.ts) and enters [both crowd reactions](../packages/engine/src/sim/crowd-week.ts).

| Road test, weekly change in points | First before 273 | First after 273 | Second after 273 |
|---|---:|---:|---:|
| Reverse the result | −8.31 | −27.32 | +23.21 |
| Add ½★ against the same forecast | 0 by rule | +4.79 | +3.30 |
| Shorten 25 minutes to 16 | 0 | +1.07 | +0.16 |
| Main to opener | −6.41 | −20.15 | −7.38 |
| Power against Aerial, add fit at 14 minutes | 0 | +0.49 | +1.35 |
| Move all production to the main from zero | 0 | +0.55 | +0.01 |
| Add a match promo | +0.49 | +0.52 | 0 |
| Add a self push at the rival | +6.10 | +6.49 | −3.12 |
| Give the first worker 20 recent nights instead of none | 0 | −16.52 | 0 |

First and second follow the original order. The half-star test is new. Its old zero comes from the rule. The other comparisons pair the earlier audit's measurements with this run. The first is booked to win dirty in the reference week. The reversal puts the other worker over. The slot comparison uses 28 six-bout weeks now, 27 before. For the fit test the booker still sees the original profile. The test isolates the lift in the ring. In ordinary play the booker already allows for some of the fit.

| Raise the rating alone on each road main | Actual mean lift | First worker | Second worker | Weeks where first / second moved |
|---|---:|---:|---:|---:|
| +¼★ | +0.250★ | +2.82 | +2.63 | 100% / 100% |
| +½★ | +0.499★ | +4.79 | +3.30 | 100% / 100% |

The rating test left attendance and gate unchanged. The extra half star against the **same forecast** raised both workers' average gains while taking 0.91 points off the pair's displayed heat. These are averages. Both workers' awards changed in all 57 weeks. The 16-minute booking earned 1.34★ more than 25 minutes, but the booker also expected a different match. That change of minutes added 1.07 points to the first worker's week. The crowd is responding to the surprise as well as the performance.

**The two accounts.** Personal work still starts with solo grades, cooperation, booth, alignment and execution, times attendance in thousands, position weight and 1 + 0.5 × (H − 1). The base transfer uses the gap and the loser's standing at 0.003 on the road or 0.015 on a big date. Dirty halves it, DQ pays a fifth. Then the walk separates the awards.

- The winner gets more for an upset, especially over the leader. A half star above forecast adds 0.09 to the transfer multiplier before its floor. The extra upset award depends on the gap and how close the beaten worker was to first. Only the winner gets the premise, sweep or move lift and the win bonus.
- The loser pays 15% of the base transfer for a good loss, 57.5% for an ordinary one and 100% for a squash. Six minutes or less, a performance gap of at least 0.19 in the winner's favour or a losing performance below 0.25 makes it a squash first. Otherwise at least 0.43 or beating the forecast earns the good loss.
- Each wrestler gets a separate reaction. A big night closes 7.4% of the remaining gap to the opening leader. A cold night costs 12.5% of current power. An earlier night can leave a mark and change the next night's odds. Giving the first worker last week's hot mark versus none moved weekly standing by +3.38, a cold one by −4.99. Weekly decay is now 1.12% instead of 0.5%.
- A headliner coming off 20 nights in four weeks lost 16.52 points against the same worker coming in fresh. Giving the scheduled loser five prior losses cost that worker 0.35 points on average. Five prior wins made no difference here. A previous run of squashes matters only if the new loss is another squash. Three previous self pushes cut the first worker's self-promo gain by 5.09.
- A town's recorded winner can get personal recognition even against a different opponent. The walk reads the opening record before a promo can clear the pair's repeat charge. Give the first worker a previous escape in all five towns and add the same match promo to both replays. The change in shared heat is zero. The remembered winner still earns an extra 1.21 Star Power for the week. A name already known from TV also qualifies. Home takes precedence. This is separate from the shared heat penalty and the house at the door.

**Across the seasons.** The [sameness run on these seeds](../design/engine-audit/walk.csv) saw big reactions on 2.87% and cold ones on 1.17% of wrestler appearances in bouts. In 23 complete years, performance and expected reaction accounted for 21.4% of rank movement, unexpected reaction 38.6%, transfer 39.3% and the rest 0.7%. These are the sameness harness's contributions to annual rank changes among workers present at both ends, averaging over all orders of applying the four sources. The `points_` columns use covariance with annual point changes divided by their variance. Neither is the weekly grouping in the spread table.

The combined 60.0% for performance and reaction is close to the [published 58.9%](SAMENESS-REPORT.md#as-built). The split is less stable. Unexpected reaction alone exceeds the 35% target ceiling in these 23 years. It accounts for 27.0% over the published 440 complete years. Use the longer run for tuning.

Standing still sells tickets with diminishing returns. The first 100 points bought 112 people, the next 500 just 35. The negative SP entries in those rows compare **weekly gains**. A higher starting position changes the upset, the room to gain and the points at risk.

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
| `dev.star_power`, `PREMISE_PAYOFF` | D182 maps `n.stars` to `perf`. Solo performance still fills that field. I406 adds a real second path from bout stars through surprise against the forecast. Add both solo performances, loser quality, minutes, leader and gap, crowd history, local memory, workload, age, exposure, promo streak and target loss, fall score, move, premise, bonus, decay and firing. The payoff now raises only the winner's award. |
| `ai.booker`, `boutIdeas`, `recommendedMinutes`, `closeCall`, `ATTRACTION_APPEAL`, `STIPULATION_RULES` | Add protected stars, reliability, availability, division, late-year holds, title, time left, match type, visitor window and market, promo history, fall and stipulation decisions. Estimates and estimated heat reach the ranking. True heat doesn't. The same philosophy also reaches hiring. The visitor boost is limited to one advertised lift. D207 supersedes the big-show-only reading of D150 for falls. |
| `presenceOf`, `nextRecognition`, `tvAppealMult`, `nextExposure`, `SHIFT`, `bookerBroadcast` | Add camera, mask, airtime, prior levels, winner, interview Talk, teaching rate, second bout, reach, roster mean, time since airing and the Bids memory. The automatic pick precedes results. It reads order, protected pairs, planned finishes and slot count, then frozen heat and Talk for the voice. The map's current stars cannot decide that pick. |
| `ringStyleOf`, `moveChoicesOf`, `routineCall`, `match.move.*`, `dev.move`, `MOVE_PAYOFF` | Style also supplies the profile without fit. Height works through weight. The move suggestions use style and a keyed draw. Experience seeds reliability and recognition separately. Owner calls override routine. Add switch, opponent standing, spoil and personal performance. D203 parks D196 for new starts. The named move can remain on the profile. |

The two choices and their order still matter for directional liking and trust. The remaining arrows in `rel.heat`, `rel.affinity.match`, `rel.affinity.weekly`, `rel.coop_history`, `match.style_fit`, `match.cooperation` and `RECOGNITION_APPEAL` agree at the level claimed. The map deliberately sets aside 15 entries covering such matters as generation, random streams, scales, legality, calendar and score. It predates several live choices. In particular it has no full title, touring, TV negotiation, contract-limit or promo-placement model. Nothing in D182 promises a direct style-to-feud bonus or a weight-class bonus.

## What to try first

The ranking stands. The first suggestion changes from trying the walk to checking what happens after repeated wins. The walk now rewards a standout night, while repeated success against a top rival still seldom puts a worker in the top three. Keep the [owner's order in 123](BACKLOG.md#123-a-simulation-not-a-set-of-levers-raised-2026-12-22) and check the progress of repeat winners with the work on one-sided feuds. The career figures below use the [published 100-seed, five-year comparison](SAMENESS-REPORT.md#as-built) and the road figure comes from this audit.

| 1. Can a great night make a name? | Before 273 | After 273 |
|---|---:|---:|
| Reverse a dirty road win, weekly points | −8.31 | −27.32 |
| Share of rank movement from performance and reaction | 31.9% | 58.9% |
| Share from transfers | 61.7% | 37.9% |
| Breakouts per complete year | 0.12 | 1.33 |
| Opening leader still first at year-end | 61.3% | 30.7% |
| Top-three finish after at least three winning weeks against one leading rival | 2.2% | 14.3% |

For every rule trial below, use a fresh-game switch and keep the old calculation for existing worlds. Reusing a saved field avoids a data migration, but changing a formula still changes replays. Changing the pinned constants changes their hash. Compare the same seeds, folds, full houses, weekly cash, stars by slot and length, time to a blowoff and title turnover before taking a change. Harness names below follow `pnpm sim`. Repeat this audit as well.

| Rank | What the player would notice | Smallest trial | Cost and check |
|---:|---|---|---|
| 1 | A great night can make a name. | Keep the shipped walk. In the one-sided feud trial, follow a bottom-half worker who beats the same opening top-three rival in at least three winning weeks. Check the next booking and who gets the payoff. The 14.3% top-three finish rate still falls short of 40%. | No save or tuning cost to measure. Use the sameness harness's separate-card count, including departures. Recheck `pay`, `talent`, `champion` and `belt` if booking changes. |
| 2 | A hot return can reward better work. | On ordinary **unresolved** finishes only, charge the existing quality spend against the week's new build first, capped at that build. Leave a clean win, settlement and declared payoff alone. Start with dirty finishes. | No new pair history. Watch for pairs stuck at the top, easy DQ strings, quicker growth and rising houses. Compare `feuds`, `finishes`, `settled` and `premise` at E of 0, 2, 4 and 6. |
| 3 | Next Thursday's crowd has seen this finish. | Stop a self push erasing the previous beat. Then, separately, give the weekly booker the route planner's existing repeat comparison on close calls. Show the town and last finish behind that call. | Reuse beats and meetings. The advice alone needs no save change. Compare repeat charges, unique opponents, local demand and stalls in `towns`, `routes`, `booker` and `road`. Protect a deliberate run toward a payoff. |
| 4 | A good early bout can steal the show. | Hold the card budget fixed. Move a small part of the default production share from main to opener before touching the slot multiplier. Then test just the second time penalty where pace and stamina both charge. Keep 60/40. | No new records. Test forecast against result by slot, short workers' range, long draws, falls and broken promises in `booker`, `finishes` and `saturdays`. Easier long matches can devalue a stipulation. |
| 5 | Two pairs with the same bills have different prospects. | Keep the surprise in the opening draw. On new pairs only, trade a small part of its weight for the existing Talk and Look mean, holding the average B steady. Let the booker's error narrow after actual meetings in a separate trial. | Keep every existing B. Stored meeting history suffices for a short learning period. Lifetime precision would need a count. Track first-year spread, runaway feuds and late discoveries with `map`, `feuds` and `booker`. |
| 6 | A particular opponent gives the bout a reason to come back. | First show the phase that actually came off. Test one small credit to the next chapter for a landed fit on an unfinished program, once a week. For Size, try the existing underdog surviving a Power finish as a route. Check the 199/200 boundary before adding any more class rules. | Copy can use the returned fit. The trial needs a flag during the week, no permanent pair statistic. Check `stylefit`, `premise` and `routes` by division and short bouts. Guard against paying twice for stars or making one combination automatic. |
| 7 | The right voice after a loss matters. | Tie the strongest weekly promo term to its actual speaker. Let a speaker's active side scale just the existing after-loss bonus. Keep the cost of practising a turn. | Reuse the promo order and turn share. Compare `promos` and `feuds` for both alignments, alternating speakers and self-push streaks. Watch the value of an already strong talker. |
| 8 | Towns and the office give different reasons for a good or bad house. | Show demand beyond capacity at a sellout, the last local finish cost and the gate forgone by a price change alongside costs. Keep the seat cap. If towns still feel alike, test Smart on a repeated escape alone. | Start with a forecast and existing history. Exact past excess demand would need a saved observation if unavailable. Compare `rent`, `road`, `saturdays`, `tv` and `bids`. Don't tune town population from the pooled percentages. |
| 9 | Slow progress and a grudge are visible before a crisis. | Let the review cite one already earned change in pay, trust, work or a side, and the call or contest behind it. Use the existing incident and angle when one occurs. Keep the low injury odds and the quiet trait floors. | Current-week evidence needs no new state. A year-on-year comparison needs snapshots if absent. Check `incident`, `talent`, `pay` and `dealstv`. Test whether a staff specialty changes an actual choice before raising a coefficient. |
| 10 | The explanation agrees with the result. | Show solo performance and the gap from forecast separately in the map first. Separate estimates, timing and rule versions, then add the missing reads above. Mark historical fields and parked rules explicitly. | Documentation and registry tests only if the tick stays untouched. No save or calibration cost. Regenerate the map and compare `map` with one-change tests. |

For the next comparison, put the **same pair, same town and same unfinished feud** in front of the player twice. Let the second match be better. Check what the crowd remembers, what the booker advises and what the return draws. That tests the complaint about sameness at the point where the next booking is made.
