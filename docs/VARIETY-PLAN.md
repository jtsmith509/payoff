# Feuds that develop, and what the engine can see (plan, D182)

**Status (2026-12-05): release 1 built (I251, engine 0.43.0); release 2 built (I252, engine 0.44.0); release 3 built (I253, engine 0.45.0); the interaction map built (I254).** Three releases, then an interaction map and title history. The designer's answers are recorded at the end.

**The finding (two reviews of 0.41.0 and `main`).**
- **Variety.** Payoff needs more variety in what the booker proposes, how a feud develops and what the paper reports. Match and gate randomness already vary; leave them alone. The clearest repetition is the planner sending every pair through the same story: ten dirty wins for the bigger draw, then one clean finale.
- **Interactions.** The engine's strongest links join the gate, the locker room and future cards. Its weakest are between what a fan can see (a Technician against a Brawler, a town that's seen this finish before) and what the simulation reads.

## What the game does today (checked in the source)

| Area | Today | Where |
|---|---|---|
| **The planner's default** | `defaultBeats`: the bigger Star Power (ties to the first name) wins dirty every build week; the finale is clean, won by the face if exactly one is a face, else the bigger draw. Alignment only changes the finale. Premise, recent meetings and weeks built are never read. The booker's own plan panel and the weeks a script leaves blank use the same function. | web `main.ts` `defaultBeats`, `addScript`, `plannedWeeks` |
| **The booker the planner skips** | The weekly booker reads the pair's last three meetings, protects his top three stars, refuses to book a Do Business < 40 wrestler's loss, and offers two booking ideas (`boutIdeas`), then the premise's (`premiseIdea`). A scripted bout goes on the card locked, past all of it. | engine `ai/judgment.ts`, `ai/booker.ts`; web `scriptedProposal` |
| **Premises** | Three (Size, Last Word, Old Guard). `bookerPremise` takes the first strong fit in that order, then the first fair one. A payoff is a clean win, by the smaller man or the prospect for Size and Old Guard, by anyone for Last Word; it adds 15% to the Star Power the winner takes. | engine `rel/premise.ts` |
| **Repeats** | A pair working the same town twice in one week costs 0.25 heat per repeat. It keys on the pair only (not the winner or the finish), counts no promos and carries nothing to the next week. Past 10 weeks a feud loses 0.4 heat a week; a week without a match or a promo ends it. | engine `rel/relationships.ts` |
| **The Classic shortlist** | Best shot at 4★ (forecast stars), Hottest going in (running feuds, heat into the Classic), Biggest draw; one pairing can take two badges, and the spare place goes to the next best by stars. Its stars use the projected heat going in; the plan's finale forecast uses today's heat, so the same pairing can read 4★ on one and 2.25–3★ on the other. | web `headlinerCandidates`, `plannedWeeks` |
| **The paper** | A routine result: "{WINNER} WINS" and one sentence pattern; a no contest is the only variant. Nothing is chosen by event id (only the paper's name is hashed from the town). | `packages/media` |
| **Ring style** | Never enters match quality ("style shapes the wording, never the forecast"). A bout's quality is four phases (0.1 / 0.25 / 0.25 / 0.4) of Physicality, Storytelling and Persona, each pair grade 60% the weaker wrestler, 40% the stronger. | engine `match/quality.ts`, `sim/phases.ts` |
| **Titles, price, workload** | Belt prestige, reigns and defenses are recorded but no draw reads them (only refusal stakes, +0.5 with the title on the line). One price elasticity (0.8 around $1.50) for every town and card. Workload adds injury risk and wear, not same-week performance. | engine `sim/title.ts`, `econ/draw.ts`, `dev/ratings.ts` |

## Release 1: the booker lays out a feud

1. **The planner uses the booker's judgment.** Walking forward week by week, each beat comes from the booker's legal ideas for that week (his read of the last meetings, his protected stars, Do Business), so a script he lays out is one he'd book.
2. **Three routes, the booker's pick, yours to switch.**
   - **The heel keeps escaping:** dirty and DQ wins for the heel, then the face wins clean.
   - **The rivals trade results:** wins that mean something both ways, then a clean decider.
   - **The favourite holds on:** the favourite wins while the challenger closes the gap, until the challenger wins clean.
   - The booker picks the route that fits the pair (alignment, Star Power, premise, their history) and says why: "Radford's the heel and the bigger draw: he keeps escaping until Oct. 25."
   - Three route buttons above the weeks swap the whole build at once; any beat stays editable.
   - Close calls are broken by the seeded streams with a stable key for the feud (the pair in either order) and the decision, so reopening the planner, swapping the names or reloading keeps the suggestion.
3. **Premise tiebreak.** Among equally good fits, the booker prefers a premise the promotion hasn't run recently; the planner books the premise's route. What counts as a payoff is unchanged.
4. **Forecasts that show the plan's consequences.** The plan's finale is forecast at its projected heat going in, the same input as the shortlist, so the two agree; changing a beat or the route moves the forecast.
5. **The shortlist's spare place.** Best shot at 4★ and Biggest draw stay as they are. A place left over goes to a credible pairing with a reason the others don't have: **Already hot**, **Needs less runway** or **Keeps your other feuds intact**.
6. **The paper leads with what happened.** Hand-written leads by development: a first upset leads with the upset, a third escape with the pattern, a blowoff with what got settled; routine results stay short. The variant is chosen by event id, so a clipping reads the same after a reload, and uses only what that paper would know.

**Measured before shipping:** the old and new planners on the same 20–30 seeds: repeated winner-and-finish streaks, the premise mix, payoff timing, which headliners are viable under different booking choices, and alongside them 4★ matches, sellouts and scenario completion, so variety doesn't make December easier or harder.

**Measured (release 1, docs/ROUTES-REPORT.md).** On 25 matched seeds of Road to December, the longest run of the same winner and finish per program fell from 4.61 under the old layout to 1.36 under the routes, and programs with three or more the same from 99 to 1 of 121. Payoff timing, viable headliners (3.1), wins (10/25) and the 4★ blowoff (11/25) didn't move. 4★ bouts and sellouts stayed within a few of the booker's own. In a stock year, 4★ bouts rose from 712 to 744 against the old layout; the booker alone books 805.

## Release 2: a town remembers a feud

- **The repeat cost.** A small heat cost when a town sees the same beat on consecutive visits: the same pair, the same winner and the same kind of finish (dirty and DQ count as one "escape", so swapping them doesn't dodge it). A promo or a different result resets it. Read from the cards the world already keeps (the last eight weeks, with their towns).
- **Shown before it costs:** "Millbrook has seen this escape twice", in the planner, the bout editor and the booker's advice.
- **The planner reads it:** "Millbrook's had enough of this finish. Run the interview there and save the return bout for Saturday."
- **Tuned on matched seeds** before anything else is added. The familiarity-then-fatigue curve and per-town readiness stay in the backlog.

**Measured (release 2, docs/TOWNS-REPORT.md).** Only a main event or semi-main is remembered: counting the undercard put nearly all the cost on the booker's own clean openers. At 0.03 of heat a repeat, the booker's own play barely moves (4★ bouts 805 → 799 in a stock year, 224 → 221 on Road to December). The old layout pays the most (281 repeated visits a year, against 192 for the routes and 97 for the booker). Doubling the cost hurt the routes more than the old layout, so it stays at 0.03. The routes vary a third same beat in a row rather than a second.

## Release 3: ring styles that fit

- **A small, phase-specific interaction for complementary strengths,** only with cooperation and enough time: a Brawler gives a Technician something to sell in the heat; a Technician makes an Aerial wrestler's comeback land. A fraction of a star at most; no universal best pairing to memorise. A pair with a great opening can still have a weak finish.
- **Shown:** the booker's forecast names it ("Their styles fit: the comeback should land"), and the finish comparison carries it.
- **Tested** with matched seeds: style and match length together.

**Measured (release 3, docs/STYLEFIT-REPORT.md).** Three pairs fit, each in one phase: Brawler and Technical the heat, Technical and Aerial the comeback, Power and Aerial the finish. The phase takes 5% of the match's quality, only if both cooperate in it, and none of it at 6 minutes or less, all from 14. A full-length fitted bout gains about 0.09★, a short one nothing. On 25 matched seeds of Road to December, 4★ bouts rose from 224 to 250 and wins from 10 to 11; sellouts and cash barely moved. The booker's pairings don't chase it.

## Then: the interaction map, and title history

- **The interaction map.** For each variable: what it changes directly, what it reaches through other systems, and when the effect is large enough to change a booking. Generated where the formula registry already is, so it stays true.
**Built (I254): docs/INTERACTIONS.md and docs/MAP-REPORT.md.** The map is declared beside the registry and checked against it by a test; `pnpm sim map` measures what decides the booker's card. The heat decides his main event (one spread of a pair's heat changes it in at least half the weeks), a turn does a third of the time, his grade estimates decide its details (Storytelling the winner, finish and length), and Star Power, Do Business and career matches never change it: he doesn't headline anyone for his name. Title history in demand, next, is where a challenger the town believes in would first matter to his main event.

- **Release 4: title history in demand.** A prestigious belt, a challenger the town believes can win, and a defense it hasn't seen lately sell together; a recycled defense doesn't.
- **Backlog, each with its four-run matched-seed test:** price sensitivity by town and card (low and high price in low- and high-trust towns, followed through the gate, payday and the next visit); short-term fatigue (workload and Constitution against Saturday's work).

## Questions for the designer (answered)

1. **Order:** the planner first; then a town's memory of a feud; then ring style. Declined: town memory first; both together.
2. **Who picks the route:** the booker picks with a reason, and you can switch the route or any beat. Declined: beats only; you pick first.
3. **Premises:** the tiebreak now; a second route per premise later, with the harness run it needs. Declined: both now; premises untouched.
4. **The shortlist:** the spare place goes to a different reason. Declined: one badge each; leave it.
5. **The paper's leads:** with the planner, release 1. Declined: with town memory; its own release.
6. **A town's memory:** the repeat cost first. Declined: familiarity then fatigue; per-town readiness.
7. **Ring style:** small, phase-specific and shown. Declined: hidden; not yet.
8. **After release 3:** the interaction map, then title history. Declined: all three in order; backlog only.
