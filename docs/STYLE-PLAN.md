# Promotion and circuit style: a booking philosophy, a touring rhythm, a crowd's taste (plan, D158)

**Status (2026-12-05): steps 1 to 5 built (I236, engine 0.33.0; I237, engine 0.34.0; I238, engine 0.35.0; I239, engine 0.36.0; I240, engine 0.37.0; I242, engine 0.38.0, the Vacant Belt, D177); step 6 (Codex's review) next.** The four feature styles and the three roster philosophies decide the booker's (and the AI owner's) close calls, Develop prospects keeps its newcomer a regular undercard bout, the explanation line comes with each change, and `sim style` passes its gates (`docs/STYLE-REPORT.md`). Since the acceptance test passed (browser check 114), every new game starts under the style rules: Harbor City's scenarios Feud-first, the sandbox's two choices at New Game, the booker's call by level, the philosophy on the masthead, the takeover and the paper, and the circuit's crowds (Millbrook smart, Harbor City mark-leaning), whose Smart grade scales what a finish costs their buzz, shown on the desk and the venue card by level. `?legacy` starts a game under the old rules; a saved game keeps its own.
- The proposal was reviewed against `main` at `a423bc9`, and its findings hold there (see *What's in the game today*).
- The designer's choices are D158.
- Nothing here changes an existing save or an existing start. The new rules belong to a style version that only new starts write. A world without it books, draws and settles exactly as today (see *Saves and versions*).

**The idea.** Payoff has promotion identity and a working circuit, but almost no promotion or circuit *style*. A promotion that says it builds around talkers and rookies books and hires like one that prizes veteran workers, and every seed plays the same five towns the same way. Three choices should give the owner three different questions:
- **The promotion's booking philosophy:** who do I want to build around?
- **The circuit's touring rhythm:** where and when can I run?
- **Each town's crowd taste:** what will the people in this town pay to see again?

## The designer's choices (D158)

- *Plan now, build after pay.* This document first, then the salary plan's step 3, then these steps.
- *All four feature styles,* each with its own job on the card:
  - **Ring-first** decides the featured match;
  - **Feud-first** decides which rivalry gets a promo and another week;
  - **Attraction-led** decides who is advertised;
  - **Balanced** is today's booker, exactly.
- *The first crowd difference is the first piece of D110:* a per-town **Smart** grade that scales what a finish costs that town's buzz. It grows into D110's Mark and Smart grades rather than being replaced by them.
- *Harbor City is Feud-first under the new rules,* matching its written identity ("Long-running grudges and big Saturday rematches"). Old saves and worlds under the legacy rules stay Balanced.

## What's in the game today

The proposal reviewed `8abddc9` and the changes through `f11192e`. Rechecked at `a423bc9`, nothing since (salary steps 1 and 2) changes any of this.

| Area | Today | Where |
|---|---|---|
| Promotion identity | `PromotionProfile`: initials, founding year, home town, tagline, history, booking identity, colors, circuit and tentpole names. It is shown in the takeover, masthead, posters and marquee. `bookingIdentity` is text only: nothing in the simulation reads it. In the proposal's controlled check, changing it and the circuit name left 360 shows identical. | `engine/src/gen/identity.ts` |
| Owner personality | Archetypes are mechanical: roster target, cash buffer, gate-share policy, December spending and, since step 2, renewals. Hiring takes the best prospect by estimated Physicality + Storytelling + Persona once affordability and division cover are met. | `engine/src/ai/owner.ts` (`rosterMoves`) |
| The booker | One game-wide approach (`greedyBooker`). It starts programs from opposite-alignment pairs by estimated value; fills the card by value; orders it by value × heat × 1.5 for a program; protects the top three by Star Power; uses dirty finishes or a DQ to keep programs going and a clean finish for a blowoff. Promos go only to programs: the heel talks, or else the one with the higher estimated Persona. The winner of a bout is the one with more estimated Persona + Storytelling. The booking assistant shares the program logic. | `engine/src/ai/booker.ts`, `engine/src/ai/assist.ts` |
| Rookies and veterans | The wrestler record has age, origin and `careerMatches`. The booker's view has none of these: alignment, Star Power, Do Business, estimates, turn share and division only. The draft's Prospect tier is by card rank, so it can hold an experienced wrestler. Potential answers a different question: how far someone might develop. | `engine/src/model/types.ts`, `engine/src/ai/view.ts`, `engine/src/gen/draft.ts` |
| Circuit and towns | Five fixed towns (Harbor City, Millbrook, Fairview, Cedar Falls, Lone Pine), the loop Monday to Friday. A big-show week moves Harbor City's Monday to Saturday; the Classic is week 51. One loop card runs in every town. Towns differ in population, capacity, buzz, popularity and reputation, and all use the same crowd rules. A finish costs the town's buzz at one rate everywhere (dirty, DQ, no contest). | `engine/src/gen/towns.ts`, `engine/src/sim/calendar.ts`, `engine/src/econ/town.ts` |
| Designs already recorded | D110 (BACKLOG 16): Mark and Smart grades per town. BACKLOG 37 (D153): Create a Promotion, then a hand-built scenario (a vacant title, a slipping gate), then a small editor. | `docs/BACKLOG.md` |

## The design

### A booking philosophy: two independent choices

**What you feature** (Ring-first, Feud-first, Attraction-led, Balanced) and **how you build the roster** (Veteran-led, Mixed, Develop prospects). The two are independent: a ring-first company can be veteran-led, and a talker's promotion can take chances on newcomers.

**Each feature style has a different job.** Adding one weight per grade would give three slightly different rankings of the same people. Ring, Talk and Look are Physicality, Storytelling and Persona internally; Storytelling already feeds match quality and Persona feeds promo exposure. So each style changes one decision:

| Style | The decision it changes | How |
|---|---|---|
| Ring-first | The featured slot (main event; on a big card, the top two) | Among pairs close in value, order by estimated match quality (`qbasePair`) more than by heat. A strong worker with modest Star Power can headline when the matchup supports it. |
| Feud-first | Programs and promos | A running program worth continuing wins a close call against a better standalone match. It gets the promo, and a good talker in it may cut it even as the face. A proven rivalry may run another week where the booker would otherwise blow it off, within the existing stale limit (MAX_RUN). |
| Attraction-led | The advertised bout on a big card | Weight Star Power and estimated Persona (Look) for the featured big-card bout, with an opponent whose estimated Physicality + Storytelling can carry the match. The weekly loop is unchanged. |
| Balanced | Nothing | Today's booker, draw for draw. |

**Nudges, not rules.** A style only decides *close calls*: candidates within a band of the best on today's score (a constant, tuned in the harness, around 10–15%), with a bounded multiplier. Everything that comes first still comes first:
- a legal card and division cover;
- the player's locked bouts;
- protected stars and Do Business;
- title eligibility;
- stamina limits and show length.

**Drawing.** The booker's noise draws happen in today's order whatever the style, so a style changes choices, never the random stream. That keeps paired comparisons clean, and Balanced byte-identical.

**One philosophy everywhere.** The same scoring serves the booker's whole-card proposal, the assistant's one-bout suggestion (`suggestBout`) and "Let the booker finish" (`completeCard`). A player who locks the main event and delegates the undercard sees the same philosophy as one who delegates from the Office.

**Roster philosophy: experience by career matches.**
- Experience bands: newcomer, journeyman, veteran, by `careerMatches`, with thresholds set from the roster distributions the harness measures.
- An older rookie is still a newcomer; a young wrestler with years of matches is not. Age and Potential stay visible as separate evidence.
- The booker's view gains career matches as a public record (a count of matches worked, like Star Power).
- How each philosophy plays out:

| Philosophy | Booking | Hiring (the AI owner) |
|---|---|---|
| Develop prospects | One credible newcomer gets a regular undercard slot, paired with a veteran where one fits. In close calls, he wins non-featured bouts. | Prefers newcomers with good Potential among affordable prospects. |
| Mixed | Today's behaviour. | Today's ranking. |
| Veteran-led | Featured slots go to veterans in close calls. When the gate is slipping, the newcomer's slot goes to a proven hand. | Prefers proven hands. |

- Every philosophy still recognises a newcomer who has earned the main event: the nudges never override a pair that clears the band by itself.
- *With the salary plan:* worth follows Star Power, so a develop-prospects roster is cheaper on guarantees and a veteran roster dearer. The harness reports pay by philosophy, and step 3's pay pressure is tuned first.

**The booker explains the choice where it matters.** One line, built from the factor that actually decided it, and computed by a pure function over the same view (nothing new is stored). For example:
- "A steadier pair for opening night. I'd give the newcomer a veteran to work with."
- "I'd keep the feud on Saturday. The loop crowd has seen this finish twice."

How much the line says depends on the level: on Easy, with the forecast change where there is an estimate; on Normal, a range; on Hard, the booker's word only.

### A touring rhythm

- *First version:* the circuit gets a named home venue, and its rhythm is described in the Office and the calendar (Monday to Friday loop, Saturday big shows in Harbor City, the Classic in week 51). The schedule doesn't change.
- *A second circuit (later, after the first tests work):* one operational difference with a consequence. The proposal's lean circuit has smaller regular halls and a bigger room on a scarce Saturday date, so the owner must judge whether a feud is ready for the room or should keep working the small halls.
- Changing the number or order of weekly shows is a bigger step: pay, exposure, fatigue, forecasts and year-on-year comparisons all depend on the schedule. It stays out of this plan.

### A crowd's taste: the Smart grade (first piece of D110)

- **What it does:** each town carries a Smart grade (0–100; absent means 50). Under the style rules, what a finish costs a town's buzz scales with it, bounded both ways:

  `cost × (1 + SMART_FINISH_K × (smart − 50) / 50)`

  A DQ costs a smart hall more and a mark-leaning hall less. Official stars and the draw model are untouched; this works through town buzz, which already carries finish costs (`finishCrowdCost`).
- **First version:** two towns differ: Harbor City, whose Saturday crowd sees the big cards, and one loop town. Which town, and how far apart, is set in the harness. The difference has to be persistent enough to learn over several visits, while last week's buzz still says how the last show went.
- **Where play comes from:** the promotion and the circuit disagree a little. A Feud-first booker wants one more dirty finish before the big Saturday, and a smart loop town is tired of it. The owner can keep the program, give those fans a result sooner, or change what's featured. In the first version this runs through next week's booking and the separate Saturday card. One loop card still runs in every town; per-town bookings come later, if the mismatch proves fun.
- **Shown by level:**
  - Easy shows the grade and the cost of the week's finishes town by town.
  - Normal shows a letter band once the promotion has run there a few times.
  - Hard gives the booker's read in words ("Fairview won't stand for another DQ").
- **Later:** D110's Mark grade (heat, alignment and angles in the draw), and drift with the era and with what the promotion feeds the crowd.

## Saves and versions

- A new versioned record carries the rules: `world.style?: { version: 1 }`. The choices sit on the promotion (feature style, roster philosophy) and the towns (Smart).
- Absent means the legacy rules. Worlds and events are byte-for-byte today's, so saves load as they are, and replay rebuilds them the same.
- Only new starts write the record, through the same start paths as the economy version (Road, the sandbox draft, and later Create a Promotion), and it is kept in the save's record of how the game began.
- While the steps were built, new starts stayed on the legacy rules behind `?style`. Since the acceptance test (I240) every new start is under the style rules, and `?legacy` keeps the old ones, pay and style alike, for development.
- Road to December under the new rules is Feud-first, Mixed, with its Smart towns. Under the legacy rules it is unchanged.

## The harness (`sim style`)

Paired runs, as `sim pay` does: the same seeds, the same incoming roster and the same starting cash, one world per philosophy, the AI office playing, 40 seeds × 2 years for the stock world and the sandbox draft.

**Gates:**
- *Parity:* under the new rules, Balanced + Mixed with every town at Smart 50 is byte-identical to the legacy rules.
- *Style is felt:*
  - each feature style changes the featured bout or the promo in at least a set share of weeks against Balanced (starting at 15%), and each roster philosophy changes a newcomer's assignment in at least a set share;
  - every change is one the explanation line names.
- *No style is a trap* (D135's gates, for each philosophy): year-one folds ≤ 2%, median closing cash ≥ $100,000, p10 lowest cash ≥ $25,000, Prestige ≥ 90% of Balanced.
- *Crowd taste is learnable:* in the Smart town, the same finish costs measurably more buzz over a season, and the difference shows within a few visits.

**Diagnostics:**
- newcomers' career progress by philosophy;
- pay by philosophy (with the salary plan);
- how often the Feud-first booker extends a program;
- how often the Attraction-led big card features a lower-quality pair.

## The build, in steps (after the salary plan's step 3)

1. **The booking philosophy in the engine.**
   - The style version, the four feature styles as close-call nudges, shared by the booker, the assistant and "Let the booker finish".
   - The explanation function.
   - `sim style` with the parity and style-is-felt gates.
   - AI and harness only; the page unchanged.
2. **The roster philosophy.**
   - Experience bands from career matches in the booker's and owner's views.
   - Booking assignments and hiring by philosophy.
   - Pay by philosophy in the report.
3. **The page.** *Built (I238), behind `?style`; all three Harbor City scenarios are Feud-first.*
   - The two choices where a game starts. Until BACKLOG 37's Create a Promotion exists, they go in New Game's settings for the sandbox. Road is authored Feud-first and Mixed.
   - The booker's one line at the point of decision, by level.
   - The masthead, takeover and posters say the philosophy the player chose.
4. **The Smart grade.** *Built (I239), behind `?style`: Millbrook 75, Harbor City 35, SMART_FINISH_K 1; shown on the desk and the venue card.*
   - Two Harbor towns differ, the finish cost scales, and it is shown by level.
   - The harness's learnability gate.
5. **The acceptance test, then the scenario.** *5a built (I240): browser check 114 passes, and the style rules are every new game's (`?legacy` keeps the old ones). The test found Develop prospects never booked a weak rookie and its office released him; the newcomer now keeps one undercard bout against a veteran, and the office keeps him.*
   - The proposal's test, run in the browser suite on the same roster and cash:
     - switch Ring-first to Feud-first and get a different, defensible featured bout or promo;
     - switch to Develop prospects and see one newcomer given a useful slot without breaking the card;
     - run the same finish in two towns and see why they respond differently.
   - Then BACKLOG 37's hand-built scenario (a slipping gate, a vacant title, a reliable veteran, a prospect worth building, a Saturday crowd with a known taste), played through two strategies to see whether each gives the owner a different reason to take a risk. *Built (D177, I242): The Vacant Belt; `sim belt` (docs/BELT-REPORT.md) finds the veteran's risk is the price and the prospect's is his Star Power.*
6. **Codex's review** with the harness report and screenshots.

## Left for later

- A second circuit with one consequential venue or date difference and its own landmarks.
- D110's Mark grade, and crowd grades drifting with what the promotion feeds them.
- Per-town bookings on the loop, if the town-taste mismatch proves fun.
- The proven settings exposed in BACKLOG 37's scenario editor.
- Changing the number or order of weekly shows.
