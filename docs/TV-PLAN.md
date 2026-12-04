# Wrestling on Channel 6: local television as a scenario (plan, D166)

**Status (2026-12-04):** steps 1 (the engine) and 2 (the harness, `docs/TV-REPORT.md`) are done (I217), and steps
3–4 (the scenario and the page) with the goals and the page as D172 settled them (I218); step 5, the sandbox's offer,
is done as D174 settled it (I220), and Codex's review of it is fixed (I223). Build order was after the commercial polish passes and the Show File's slices 2–3. This plan
reopens D88, which kept television in the 1950s as background exposure.

**The idea.** You spend a quarter learning how the territory works on live gates. Then a station puts your wrestlers in
front of people who've never bought a ticket, and you have to decide what to show them for free and what to save for
the hall. The moment to design toward is the booker saying: *"Put the challenger on Channel 6. Let people see what he
can do. Make them buy a ticket to see him get his hands on the champion."*

**The history is a question, not an answer.** The Chicago Film Archives holds 1950s wrestling shot for television on
16mm. A July 1950 *Billboard* report was already asking whether broadcasts helped live gates. Payoff simulates that
question; it doesn't assume a universal answer for how much TV lifts or hurts a house.

**Ready when:**
- a well-booked pilot can pay off;
- a poorly used slot can cost you;
- a promotion with no TV is still viable;
- Easy explains the stakes before you book, and Hard leaves more of it to the station letter, the booker and the gate
  receipts.

## The scenario

The scenario runs three quarters on Harbor City's circuit. The promotion has a dependable home gate and a weaker
outlying town. The station's signal reaches the towns unevenly:
- strong in Harbor City;
- usable in one or two other stops;
- absent from at least one town.

| Period | What happens | What the player learns |
|---|---|---|
| **Weeks 1–13 · Before television** | The circuit and its monthly Saturdays run on live gates. Late in the quarter, the station offers a pilot. The opening booker is good enough to delegate routine weeks. | Who draws now? Which town has room to grow? Who could carry an unfamiliar audience? |
| **Weeks 14–26 · The pilot** | One existing show night carries a weekly local broadcast. You choose the bout and the interview the station features, or the booker does. The station gives a halfway review. | How much of the live card goes on the air? Can somebody become recognizable in a town where he's barely worked? |
| **Weeks 27–39 · The renewal** | The station renews or passes, based on the pilot. The live territory runs either way, and the scenario ends with a major paid show. | Did television help build a promotion that can draw on its own terms? |

- **The opening quarter mustn't drag.** **Play to the next big show** and **Play to the station meeting** are prominent
  during it. A player can work every week or get to the premise after two shows.
- **Taking the pilot is part of the setup** in this scenario. What the player decides is how to use it. In the sandbox,
  the same offer can be declined or walked away from.

## What television does

1. **Local recognition.** A good featured bout or interview makes that wrestler more familiar to viewers inside the
   station's footprint.
   - When he's advertised for a later paid date there, recognition helps the gate.
   - It has diminishing returns and fades while he's off the air.
   - It is kept by town; it doesn't feed global Star Power. A wrestler can be a familiar face in the signal area and
     still be unknown two towns over.
2. **A reason to put someone different on TV.** The weekly question is *who needs the exposure, and what will make
   viewers want to see him live?*
   - The ace may be the surest good broadcast. The prospect who can talk may be the reason to take the deal.
   - This is where the speaker's promo (D164) earns its place. If the same stars automatically make the best live main
     event, TV feature and interview, television is just another screen for the same choice.
3. **The free show and the paid show compete.** The first pass tests one specific tradeoff, tied to the advertised
   pairing and the timing, never a blanket penalty on every gate in the footprint:
   - A feature can create demand for a future paid match.
   - Airing substantially the same attraction just before its paid date spends some of that interest in covered towns.
   - An interview and a strong supporting match sell the return. Showing the decisive match on air pleases the station
     and leaves the paid show with less to promise.
4. **The deal is in the Books.**
   - The pilot has a fixed weekly production expense and the station's contribution, if the offer includes one.
   - The Books show what TV cost, what the station paid, and how the gates in covered towns moved.
   - The station judges the pilot on a short run of episodes and says why it renewed or passed: a simple audience
     trend and a plain-language report. One bad episode doesn't end the deal, and one strong one doesn't guarantee
     renewal.

**The broadcast is chosen from a card already running:** one bout and one interview. No second card builder. Payroll,
fatigue and appearances are never charged twice for the same match. A station letter, a black-and-white title card and
a short broadcast rundown carry the change of era.

## The verdict

The scenario has a final verdict on three goals. Their thresholds are calibrated after playtesting.
- earning an extension;
- keeping the promotion financially sound;
- drawing a strong paid house.

A raw gate gain from Q1 to Q3 is a story for the player, not evidence that TV caused it: feuds, pricing and the season
move over the same stretch.

The verdict needs facts kept across the whole pilot (its costs, episodes, reviews and renewal), so it can explain the
judgment months later. Those facts are kept as the year's facts are (D135 S1).

The station and deal rules are reusable from the start. The scripted offer and review dates belong to this scenario's
definition (`packages/web/src/scenarios.ts`).

## The harness

The same opening territory and seeds are run under three policies:
- **No TV:** what the promotion does on its live gates.
- **TV builds to the paid show:** the right people featured, interviews selling the rivalry, the decisive result
  reserved.
- **TV gives away the marquee:** the big match delivered on air, and what happens to the next paid date.

Each run reports recognition and gates by town, renewal rates and net cash after production. Buildings already selling
out are watched separately, because attendance alone can hide a difference there.

## Steps

1. **The engine:**
   - the station (footprint by town, offer, review);
   - local recognition by town;
   - the featured bout and interview chosen from a running card;
   - the free-vs-paid tradeoff;
   - the deal's money.

   All of it behind the scenario. Every existing world is unchanged.
2. **The harness:** the three policies on the same seeds, and a report. Tune until the "ready when" holds.
3. **The scenario:** Wrestling on Channel 6's setup, horizon, verdict, and its play-to buttons.
4. **The page:**
   - the station letter, the pilot's weekly pick (bout and interview) beside the card, and the broadcast rundown;
   - the Books' TV panel and the station's reviews;
   - Easy's explanation of the stakes.
5. **The sandbox:** the same offer, when a promotion and a station are a plausible fit, which the player can decline or
   walk away from. Only once the scenario plays well.

## Kept

- D88's footprint for outside wrestlers stays.
- Insider newsletters remain a later-era channel.
- No footage. No second card builder.
