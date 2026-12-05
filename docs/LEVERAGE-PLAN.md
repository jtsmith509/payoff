# Television changes who has leverage (plan, D178)

**Status (2026-12-05): slice 1 built: 1a, the engine (0.39.0, I243), and 1b, the page (0.40.0, I244).** Slice 1 (feud premises) is detailed below, with the designer's answers to its three questions and what 1a and 1b changed from the plan; slice 2 is next. Slices 2–5 are outlined, and each gets its own detail pass before it starts. Nothing here changes an existing save: every new rule belongs to a world that records it, and a world without it plays exactly as today.

**The idea.** Television should change who has leverage in the promotion, not just add a revenue line.
- Before television, the champion carries Harbor City: the town knows him, trusts him, and pays to see him against the right challenger.
- After it, an undercard wrestler with a distinctive look and a knack for the camera starts drawing in towns where he was barely known.
- A rival office notices, the champion wants a better deal, and the booker wants to know which of them goes on Saturday's bill.

That gives the gate split, outside offers, feud premises and backstage stories a reason to exist together.

**The first end-to-end story.**
1. Pick a feud that fits.
2. Put the overlooked wrestler on television.
3. Watch him start drawing in a new town.
4. Decide what he's worth when another office calls.

Each step should be traceable to a choice the player made.

## The designer's choices (D178)

- *The order:* five slices, each with its own playtest question (below). Planned after the style plan's step 6; slice 1 is built first.
- *Slice 1's premises:* **Cut Him Down to Size**, **Last Word** and **The Old Guard**.
  - Each reads data the game already keeps: size and Star Power, Talk, and the experience bands.
  - **One Fall to Settle It** overlaps Ring-first's featured-match call (D158), and **Bad Blood** needs a remembered incident in the save. Both come later.
- *The house split:* set by the owner for a term, with an override for a single show (a featured guest, a big date). It's shown at a weak, an expected and a sold-out house.
  - Today's payoff dial is the starting point: 46%, 51% or 56% of the gate, set by the owner's archetype.
  - The archetype stays the default. There's no weekly slider.
- *TV Presence is separate from TV recognition.* Presence is how well a wrestler comes across on this kind of broadcast. Recognition is how many people have seen him.
- *Losing a wrestler can be a good decision.* An outside offer is something to react to, not a penalty to avoid.
- *Legit is tested in The First Champion* before it becomes a grade on every card.
- *The association and an earlier era are authored scenarios with their own rules* before anything reaches the sandbox.

## What's in the game today

| Area | Today | Where |
|---|---|---|
| Feuds | A pair's heat is `base^exponent`.<br>The base comes from both wrestlers' Talk and Look.<br>The exponent builds each week they work or have a segment. The week's "chapter" (stars, a framed segment, the speaker's Talk) times the finish's build (clean 0.90, dirty 1.05, DQ 1.10, draw 1.25).<br>Planned blowoffs and loop matches spend it; long programs go stale. | `rel/relationships.ts` (`heatWeek`, `chapterValue`, `finishBuild`, `blowoffReset`) |
| A pair's program | `{ startWeek, weeks }` on the relationship, and a double-cross story angle's weeks. No premise or intent. | `model/types.ts` `Relationship` |
| Book a Feud | Roster picker, opponent comparison, Ask the Booker's three reasons, Book the First Match, the booker's laid-out run and the week editor. | `web/src/main.ts`, `docs/FEUD-PLAN.md` |
| Talent | Ring is `physicality`, Talk is `storytelling`, Look is `persona`.<br>Height, weight and a size label (Giant ≥ 285 lb, Heavyweight ≥ 200) are in the profile.<br>The experience bands come from career matches: newcomer under 250, veteran 1,500 or more. | `gen/profile.ts`, `ai/style.ts` |
| Television | A station deal, a weekly featured bout and interview, recognition by town, and free-vs-paid appeal through the advertised pairing. The interview's Talk counts. | `sim/tv.ts`, `docs/TV-PLAN.md` |
| The gate split | `PAYOFF_PCT_LOW/NORMAL/HIGH` (0.46/0.51/0.56), chosen by the owner's archetype (`payoffDialForArchetype`). Personal deals split the pool by position × points. | `econ/settlement.ts`, `sim/tick.ts`, `docs/SALARY-PLAN.md` |
| Departures | Pay pressure on Promoter Loyalty, and departures that read "jumped for money" when the pay pull decided them. The champion's jump in the Vacant Belt uses `pendingDeparture` with an office. | `docs/SALARY-PLAN.md`, `sim/tick.ts` |
| Backstage | Incidents with the owner's response: fire, suspend, a story angle, make it right. | `ai/backstage.ts` |

## Slice 1: feud premises

**The question for a playtest:** does the player choose a different pairing or a different finish because of the story they want to sell?

### What the player does

- In Book a Feud, after the pair is picked, a **Premise** step comes before the handoff. The three premises are shown side by side for this pair, each with:
  - **its fit** (Strong, Fair or Weak);
  - **why** it fits or doesn't, in the booker's words. For example: *"Strong fit. Boyle has the size and the reputation. Hale has enough support in Harbor City for the crowd to buy an upset."*;
  - **how to book it:** the route that builds it;
  - **what stalls it.**
- A weak fit can still be chosen. It opens weaker and says so.
- **Start from a premise:** Ask the Booker gets a fourth way in, *Pairs for a premise*. Pick a premise and the booker lists the best-fitting pairs on the roster.
- **No premise** stays available. The feud then plays exactly as feuds do today.
- The premise is fixed for the program. Ending the feud ends it; a new program can choose again.

### The three premises

| Premise | Fits when | The route that builds it | What stalls it | The payoff the crowd wants |
|---|---|---|---|---|
| **Cut Him Down to Size** | A size class apart, or 40 lb or more. The bigger man has the reputation (higher Star Power). The smaller one is a face. | The underdog survives: escapes and narrow results (a dirty finish, a DQ or a draw his way), or the big man winning by anything but a clean, dominant finish. | Two clean wins in a row for the big man: the crowd stops believing in the upset. Or the underdog winning clean before the payoff: the question is answered too early. | The underdog's clean win at the blowoff. |
| **Last Word** | Both have Talk 60 or more. Or one has Talk 70 or more, opposite someone with Ring 60 or more whom the crowd wants to see answer in the ring. | A promo segment for the pair most weeks, with the voices rotating; dirty finishes keep the argument open. | Two weeks running with no segment between them. | A decisive finish at the blowoff, either way: the argument settled. |
| **The Old Guard** | One veteran (1,500 or more career matches) and one newcomer or mid-band wrestler, the younger one rising (Star Power up over the last eight weeks, or a newcomer). | The veteran makes the prospect earn it: veteran wins and narrow results until the payoff. | The prospect beating the veteran clean before the payoff, or the veteran losing clean on the loop. | The prospect's clean win at the blowoff (the veteran puts him over). |

The fit tests read the booker's view (`BookerView` estimates), so on Normal and Hard the fit is the office's read, not the hidden truth. The thresholds are starting points for the harness.

### What it does in the simulation

One new, small mechanic. A premise multiplies the week's heat buildup by how the week was booked against it, and changes nothing else.
- **On the route:** the chapter × `PREMISE_ROUTE` (start 1.15).
- **Neither:** × 1.
- **A stall:** × `PREMISE_STALL` (start 0.75).
- **The opening week** is scaled by fit: Strong × 1.10, Fair × 1, Weak × 0.85 (the weaker opening pitch).
- **The payoff the crowd wants,** delivered at a planned blowoff, adds `PREMISE_PAYOFF` (start +0.15) to the blowoff's reset factor (capped at 1, as stipulations are). The crowd got what it paid for, so the feud is cashed in cleanly. That shows in the next morning's paper and in the Star Power the winner takes.
- The premise lives on the program, as `program.premise: { kind, favoured }`. `favoured` is the underdog, the talker or the prospect, whom the route reads. The weekly update in `heatWeek` reads it.
- It's chosen by an owner decision, recorded in the decision log and checked like the other feud decisions. A rebuilt save replays it.
- **A stall only slows the feud (answered).** It never ends the program or drops the premise; the feud can get back on its route the next week.
- **The premise rules.** A world carries them (`world.premises`, version 1) or it doesn't. They start where the style rules start (`withStyle`: every New Game, at Road to December's takeover), so the territory handed over, and every scenario's authored start, are the same as today. A world without them has no premises anywhere and plays byte-for-byte as engine 0.38.0: old saves, `?legacy`, the calibration report.
- **The AI office picks premises too (answered: in slice 1).** Under the premise rules:
  - **Where it's chosen.** A premise rides on the week's cards decision, for a pair whose program starts that week: the owner's (from Book a Feud) or the booker's. So it's logged and replayed with the card, whoever booked it.
  - **The booker's pick.** For each new program on his cards, he names the best-fitting premise if its fit is Strong, and none otherwise. No draws, so it doesn't move the dice.
  - **Who uses it.** AI-owned worlds (the stock circuit, the sandbox's AI weeks, the AI's run in a harness) take his pick. The owner sees it in the booker's proposal ("I'd sell it as Cut Him Down to Size") and keeps, changes or clears it before the cards are run. Handing the week to the booker takes it.
  - **Booking to the route.** When he books a premise feud (his own or the owner's), a finish that would stall it gives way to the route's finish where that's within his rules (D165's judgment, the close-call band of D158). His line names it.

### Where the premise shows

- **Feuds tab:** the premise beside the heat, the route as the timeline's plan line, and a stall marked on the week it happened.
- **The bout steps:** on the feud's bout, each winner and finish option is marked *on the premise's route* or *stalls it*, by level. Easy gives the heat effect, Normal says it in words, Hard gives the booker's line only.
- **The paper and posters:** the premise's tagline on the handbill and poster ("Can anyone cut the Giant down to size?"), and the Courier's headline after a payoff or a stall.
- **The record book:** the feud's entry names its premise, and whether it paid off as the crowd wanted.

### The harness (`sim premise`)

On 40 seeds × 1 year, the stock world and the sandbox draft. The owner's policy picks the best-fitting pair for each premise and books it three ways: to its route, ignoring the route, and with no premise. Gates:
- **Parity:** a world without the premise rules is byte-identical to engine 0.38.0, on every seed and scenario start.
- **The AI uses them:** under the rules the AI office picks a premise for some programs (report how often, by premise) and books them to their route; it stalls one only when its rules leave no other finish (report how often).
- **The route pays:** booked to its route, a Strong-fit premise builds more heat by its blowoff than no premise (starting gate: +10% median).
- **A stall costs:** the route ignored builds less than no premise.
- **A weak fit opens weaker,** and can still be built.
- **Not a trap:** D135's money gates hold for an owner booking premise feuds, and for the AI office under the premise rules.

### Tests

- Engine unit tests:
  - each fit test;
  - the route and stall classification of a week;
  - the multiplier and the payoff reset's cap;
  - no premise is today's `heatWeek` exactly;
  - the decision's validation;
  - save and replay.
- A browser check: Book a Feud shows three premises with their fits, a weak fit chosen opens weaker, the bout steps mark route and stall, and the paper names the premise.

### Saves and versions

A new engine minor version. `program.premise` is optional, so older worlds have none and replay identically. `COMPATIBLE_ENGINES` gains the previous version.

### The designer's answers (2026-12-05)

1. *The strength:* start at route × 1.15, stall × 0.75 and the payoff + 0.15, and let the harness tune them.
2. *A stall:* only slows the feud.
3. *The AI office:* picks premises in slice 1, under the premise rules (above), so AI-run worlds show them too.

### Releases

- **1a, the engine (0.39.0):** the premise rules, the fit tests, the weekly effect, the cards decision's premises, the booker's pick and his route, and `sim premise`. The page shows a premise only as a line in the Feuds tab.
- **1b, the page:** the Premise step in Book a Feud, Pairs for a premise, the bout-step marks, the paper, posters and record book, and the browser check. Also: the booking assistant and Let the booker finish keep a premise feud on its route, and the owner sees, keeps or clears the week's premises (in 1a a premise rides along unseen, and drops when its pairing is rebooked).

### What 1a built, and where it differs from the above (I243)

`sim premise` (docs/PREMISE-REPORT.md) tuned the plan's starting values and showed where the design was too narrow:

- **The route is × 1.2, not × 1.15.** At 1.15 a strong fit kept on its route for six weeks gained 8.6% heat exponent over no premise, under the 10% gate.
- **The booker takes a fair fit when there's no strong one.** On strong fits alone the AI sold a premise in too few runs for the circuit to show them.
- **The payoff goes to the winner's Star Power from the blowoff (+15%), not the reset.** A bigger reset only spends more of the feud's heat: a cost, not a reward.
- **A premise can open on a running program that has none.** Every pair that works starts a program, so a premise only on new programs would have shut the owner out of most feuds already running.
- **No premise on the pair's blowoff week.** A premise is sold before the payoff.
- **The Old Guard reads experience bands only.** The "rising Star Power" condition was dropped: a veteran against a newcomer is strong, against a mid-career man fair.

### What 1b built (I244)

The page as planned above, with these choices the plan left open:

- **The owner's premises are a desk for the week**, merged into the booker's proposal, so every way of booking the week carries them and the decision log replays unchanged. At the Cards, Premises this week lists them with change, clear and back-to-the-booker controls.
- **The booking assistant follows premises (engine 0.40.0):** Suggest, Let the booker finish and the handoff book a premise feud's bout to its route, as the AI booker does. Only premise feuds book differently.
- **Pairs for a premise lists strong and fair fits only,** twelve at most, strong first.
- **The Courier's clippings are the page's**, built from the week's heat events (after a payoff, a blowoff that wasn't one, or a stalled week), so the engine's inbox is unchanged.
- **The record book is a Premise Feuds board** in the Records, beside the ended feud's premise and payoff kept in the week report.
- **Seen in play:** the booker's proposals don't keep an owner's premise feud on the card; it ends in the first week it isn't booked, like any feud. The owner's plans (Keep it going) are how to hold it.

## Slice 2: TV Presence and one visible shift in town preferences

**The question:** does the player discover a new draw on television and change where or how they feature the old one?

- **First, fix the broadcast's feedback** so a shift can be seen. Show recognition by town over time in the Books, with the weeks a wrestler appeared, so a rise has a cause.
- **TV Presence:** a letter grade for how well this wrestler comes across on this kind of broadcast.
  - It has a short office reason ("the mask and the walk read on a small screen").
  - It's estimated at first and sharpens after a few broadcasts.
  - It's not Talk: a near-silent masked heel can have high Presence, and a long-winded live talker can have low.
  - It scales what an appearance does to recognition and to the free-versus-paid appeal in `sim/tv.ts`. It's kept apart from recognition: a wrestler can be terrific on camera and still unknown because the booker hasn't put him on.
- **The slow shift:**
  - In a town that regularly sees the broadcast, a recognisable, easily understood rivalry starts outselling a pairing built on long local following.
  - Towns outside the signal keep preferring the old headliner.
  - This gives a reason to book the same roster differently across the circuit.
- **One deliberate crossover in the TV scenario:**
  - The roster has a proven live draw and an overlooked performer with camera upside.
  - By the midpoint, the newcomer is the better booking in one covered town, while the veteran is still the safer draw elsewhere.
  - The owner can repackage the veteran, pair the two, or back the breakout.
- *To settle at its detail pass:* whether Presence is a new hidden grade or derived from Look and Talk with a camera term; the shift's size and speed (harness first); and how a TV-led promotion's top acts change over a year.

## Slice 3: personal deals, the house split and one real outside offer

**The question:** does the player have a reason to share more of the gate, guarantee money, or risk losing a talent?

- **Calibrate personal deals first** (D175 made them the default), before adding pressure.
- **The house split (D178):**
  - The owner sets the share for a term (a month's block), and can set special terms for one show (a featured guest or a big date).
  - Raising it from 32% to 38% costs $360 on a $6,000 gate. The terms show each deal at a weak, an expected and a sold-out house.
  - It's revisited when a star's deal comes up or a big date needs a stronger card.
  - A larger share of a risky gate can land a drawing card on a low guarantee. An established star can ask for guaranteed money instead. Those are different bets.
- **One real outside offer:**
  - A credible approach from another office, said plainly ("Millbrook's rival office wants your new TV breakout: a guaranteed Saturday and the top of the bill").
  - It says why they want him and why he might go (money, billing, dates near home), and carries a deadline.
  - It comes as word from the booker or the wrestler.
  - The owner can counter, agree a guest arrangement, move the feud's payoff forward, or let him go and start building a replacement.
  - It builds on the salary plan's jump-for-money departures, before any rival booking simulation.
- **Later, if money is still easy:** the same cash funds competing opportunities, such as a star's guarantee, a bigger hall's deposit or a better TV show. Test weaker starts and poor gates before cutting anyone's margins; Easy still promises that a careful player can build an outstanding promotion.

## Slice 4: backstage consequences and early title credibility

**The question:** does the owner see an earlier booking or money decision affect a relationship or a championship choice weeks later?

- **Three recurring situations,** each with a cause the game already tracks:
  - **A breakout wants his deal revisited:** his recognition rose fast and he now has a credible outside option.
  - **A veteran thinks he's being phased out:** a younger wrestler keeps getting his interview time and his billing. The booker suggests a program between them or a new role.
  - **A disputed payoff or a broken promise:** a lower slot cut his take, or a promised featured date went to someone else. The owner can show the settlement, make it right, or stand by the call.
- **Memory:** the talent file and the Inbox keep the history. A wrestler remembers a promised shot that was kept; the booker remembers who held a weak card together. Start with a few kinds that develop over weeks of play, not a stream of unrelated arguments.
- **Legit, in The First Champion first:** shoot credentials or a known background, plus the office's assessment, at the crowning decision and in the talent file.
  - It's what a wrestler can do, as against what the public believes. For example: "The other promoters will recognize his claim, and the sportswriters know his record. He still needs someone opposite him who can sell the hall."
  - The alternative champion gets a real upside: a bigger gate now, or better TV prospects.
  - It becomes a grade on every card only once it earns its place in title credibility, attraction bookings and an earlier era.

## Slice 5: the association and a barnstorming scenario

**The question:** does the business change with the era, in two authored starts, before any of it reaches the sandbox?

- **The association:**
  - Membership is the smart move early (reciprocal talent, access to towns, dates with a recognised travelling champion) and a constraint later (territorial boundaries, fees for title dates, terms on how the belt is booked).
  - As local television makes members self-sufficient, it strains. The owner can defend it, reform it or leave.
  - Prototype: three promotions, shared talent dates, one membership agreement, one travelling champion.
  - The test: a player can reasonably renew one year and walk away the next because the business changed.
- **Barnstorming:**
  - A short scenario: a small troupe through half a dozen towns, terms with local halls and fairs, and turning one good night into a return date.
  - The decisions are route, guarantee, partner and reputation; sporting credibility matters when billing a champion or answering a local challenge.
  - Bills, handbills and local newspaper notices carry it visually. The 1911 Gotch–Hackenschmidt photograph is a reference for its sporting presentation.

## Left for later

- One Fall to Settle It and Bad Blood (slice 1's other two premises), once records can name a remembered incident.
- A rival office's full booking simulation.
- Legit as a global grade.
- An open historical sandbox.
