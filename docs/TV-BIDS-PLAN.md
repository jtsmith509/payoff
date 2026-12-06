# The Television Bids: two offers for a proven local telecast (plan, D197)

**Status (2026-12-06): step 1 (the engine) built, I277, engine 0.51.0; step 2 (the harness) built, I278, engine 0.52.0 (docs/BIDS-REPORT.md), with the Classic's floor in gate dollars and its memory of what the air gave away; step 3 (the page) built, I280, browser check 132; step 4 (the paper) built, I281, check 132 extended; step 5 (acceptance) built, I282, browser check 133. All five steps are built.** The designer answered all six choices with the recommendations (below). The designer put the scenario on the roadmap after Wrestling on Channel 6 (D166); this plan checks it against the game as it stands (`cd0c071`, engine 0.50.0) and sets the order of work.

**The idea.** Channel 6 renewed. The office has shown it can put on a weekly telecast that people watch, and now two networks want it. One offers a dependable early Saturday evening hour on a few stations, with more dates guaranteed. The other offers a late half-hour on many stations, with fewer dates. The player takes one, counters one term, or stays with Channel 6. Either network can make the territory bigger; either can cost the home gate if the broadcast gives away what the hall was selling.

**Ready when:**
- each choice (the hour, the half-hour, staying local) wins on some seeds and loses on others when played sensibly;
- what the player shows on the air decides as much as which offer they took;
- the hour's natural win (a wrestler known across the neighbouring towns) and the half-hour's (a paid show in a new market) both happen in play, and staying local is still a sound business;
- the ending says, in money, recognition and a new town's house, what the deal did.

## The scenario as proposed

- **The opening:** two offer letters on the desk, and Channel 6's renewal letter under them.
  - *The challenger* (a fictional DuMont-style network): Saturday 7:00–8:00, three stations, 26 weeks guaranteed, a modest fee. Room to introduce a prospect and build a feud across several broadcasts.
  - *The network* (a fictional NBC-style network): Saturday 11:00–11:30 p.m., a dozen stations, 13 weeks, a larger fee. One strong bout and a short interview to make an impression.
  - *Channel 6:* the renewed local deal as it stands.
- **The choice:** accept one, counter one term on one of them, or stay local. A counter is answered by the record (the office's audience on Channel 6); a refusal leaves the original offer on the table.
- **What follows:** the broadcast each week, chosen from the running card as on Channel 6, now with the deal's own slot, stations and dates. The towns the signal reaches learn the faces; a pairing settled on the air spends its paid rematch in every town that saw it.
- **The end:** the December Classic in Harbor City, and the accountant's report on what the deal did for the territory, with a TV listings clipping.

## What's in the game today

Checked against `cd0c071`:
- **Television** (`sim/tv.ts`, D166): one `Station` with a reach by town (0–1); one broadcast a week (one bout and one interview from the loop card's first night, `BroadcastPick`); recognition by wrestler and town, gained on the air with diminishing returns and fading off it; the free-vs-paid rule pair by pair for two weeks after an episode (`SPEND` 0.5 clean, `SPEND_DIRTY` 0.25, `BUILD` 0.12 for an unsettled finish, `SELL` 0.1 for an interview); the deal's money (production against the station's fee); the station's audience per episode and its review and renewal; under the Presence rules, each town's exposure and the shift toward faces people know from the set (D178 slice 2). **One station per deal, one slot, one bout.**
- **Channel 6** reaches Harbor City at 1, Millbrook 0.55, Fairview 0.3, and not Cedar Falls or Lone Pine. Its terms: production $600 a week, a pilot fee of $400, $900 renewed. The sandbox's deal rolls on in 13-week seasons (D174).
- **The circuit** (`gen/towns.ts`, `model/world.ts`): exactly five towns, one a night Monday to Friday; `createWorld` rejects any other number. Harbor City 4,000 seats, Millbrook 2,500, Fairview 1,800, Cedar Falls 1,200, Lone Pine 600. **There is no town outside the circuit.**
- **Added Saturdays** (D192, Three Saturdays): a scenario can add a big Saturday in a named circuit town on a week without a big show, replacing that town's loop night.
- **The paper:** station letters (I257), the telegram and the accountant's settlement (D192), the Courier, the Show File. No listings clipping yet.
- **The scenarios** (`play/scenario.ts`): Channel 6 runs weeks 1–38 and is judged on the renewal, cash and the September gate. Road to December runs weeks 40–51 to the Classic.

## What's new

1. **Stations and slots.** A deal carries several stations (each a reach by town) and a slot. The slot sets the episode's length and how much an appearance teaches a viewer: the early hour more than the late half-hour. The reach of a deal in a town is the best of its stations there.
2. **The hour's longer broadcast.** An hour carries two bouts and an interview from the running card; a half-hour one bout and a short interview. The second bout is where a prospect gets his introduction.
3. **The new market** (choice 2): a town outside the circuit, reached only by the network's stations, that can host one paid Saturday. Its house depends on what its viewers know: recognition there, and nothing else, because the office has never run a show there.
4. **The offers and the counter.** Two authored offers; one counter on one term each (choice 4), answered by the office's Channel 6 audience against a bar; a refusal keeps the original. Taking either network ends Channel 6.
5. **Guaranteed dates past the run.** A deal's dates after the scenario ends count in the accountant's report at their contracted fee, so the challenger's 26 weeks are worth something even when the run ends at the Classic.
6. **The judge and its endings** (choice 5), at the Classic.
7. **The paper:** the two offer letters, the listings clipping (the week's slot among the period's programmes), the network's answer to a counter, and the accountant's report on the deal.

## The order of work

1. **Engine:** stations and slots on a deal; the two-bout episode; the new market and its paid Saturday; the offers, the counter and the network's answer; the scenario start and the judge. An engine version bump; every world without a network deal plays as before.
2. **Harness (`sim bids`):** the AI plays each choice with fixed policies (the hour building a prospect; the hour giving away the rematch; the half-hour with and without the new-market Saturday; staying local), 40 seeds. It sets the slots' teaching weights, the fees, the counter's bar, the new market's demand and the endings' bars so that each choice wins on some seeds.
3. **Page:** New Game's entry, the letters and the choice, the counter and the answer, the broadcast picker with the hour's second bout, the new market's Saturday on the Office, the Books' TV panel by station, the ending.
4. **Paper:** the listings clipping, the network's letters, the accountant's report.
5. **Acceptance:** a browser check that plays each choice to its ending.

## Choices for the designer (answered 2026-12-06)

1. **Where it starts.** *Answered: autumn, Channel 6 renewed.* an authored start in the autumn of year one: Harbor City's territory with Channel 6 renewed (as if the player had just won Wrestling on Channel 6), the letters on the desk in week 40, judged at the December Classic (week 51). *Alternatives:* continue the player's own finished Channel 6 run; or the spring of year two, judged at a later big show.
2. **The new market.** *Answered: a sixth town.* one town outside the circuit (a city of about 120,000, a 3,000-seat hall), reached only by the network's stations, which can host one added Saturday. The largest engine change: worlds have exactly five towns today. *Alternative:* no new town; the network's farther reach covers Cedar Falls and Lone Pine, which Channel 6 doesn't, and the "new market" is a Saturday moved to Cedar Falls.
3. **The hour's broadcast.** *Answered: two bouts and an interview.* two bouts and an interview from the running card (the second bout for the prospect). *Alternative:* one bout and a longer interview, with the hour's advantage only in how much it teaches.
4. **The counter.** *Answered: one term on one offer.* one term on one offer, from a short menu (the challenger: a fourth station or a higher fee; the network: an earlier slot or 26 weeks), answered by the office's Channel 6 audience against a bar; a refusal leaves the original offer. *Alternatives:* no counter; or a counter on each.
5. **The endings.** *Answered: separate endings with a home floor.* as Three Saturdays, each met separately and named best first: *money* (the office's net over the run, with the guaranteed dates still to come, above staying local's by a bar); *a face across the towns* (one wrestler known in three towns besides Harbor City); *a new market* (the new town's Saturday at or above a house). Every ending also needs the Classic's house at or above a floor: the home gate the deal mustn't cost. A fold, or none met, is a loss.
6. **The sandbox.** *Answered: later, after the scenario.* later, as Channel 6's offer followed its scenario (D174): a sandbox run whose station has renewed twice gets the bids.

## Kept

- The offers are fictional, after the period's patterns (D197's reference: the period's network wrestling contracts and listings).
- No footage and no second card builder: the broadcast is still chosen from the card the house saw.
- Recognition stays by town and never feeds Star Power.
