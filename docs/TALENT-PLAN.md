# Talent: specialists, the speaker's promo, ring styles and special attractions (plan, D164)

**Status (2026-12-04): planned.** The plan comes from an audit of engine 0.25.0 and two proposals that followed it (ring style and a physical profile; a Special Attraction designation). Its findings were checked against `calib-2` at `b86a0dd` (see *What's in the game today*). The designer's choices are D164.

**The idea.** Payoff's opening rosters are compressed around C, so the specialists a booker would build around rarely exist. When they do, the match engine already rewards them. The plan:
- adds a small, selective supply of elite specialists;
- makes the speaker's skill count in a promo;
- gives wrestlers a ring style and a billing a booker can read;
- lets a few authored wrestlers be a Special Attraction, with a bounded effect on the draw.

It keeps the letter thresholds, the match weights and the star curve.

**Ready when:**
- most starts open with zero to two A-range current grades, and some with none;
- a specialist stays A-range through a meaningful stretch of his prime under ordinary booking;
- a great talker's promo builds measurably more heat than an average one's;
- an attraction's advertised appearance lifts a house that has room to grow, by a bounded amount;
- the calibration targets still hold.

## The designer's choices (D164)

- **Split it in.** The engine work comes first, right after calibration round 2 merges:
  - the talent harness;
  - the speaker's promo;
  - specialist recipes.

  Ring style and billing are built with the wrestler card (Book a Feud's step 1, D160 and D161). The Special Attraction is built with D158's Attraction-led philosophy, which already decides who is advertised.
- **Every world.** The promo rule and the attraction's draw effect apply to every world, with an engine version bump. Older saves rebuild by replaying their decision log, and their results change.
  - Opening rosters are a different matter. A new specialist changes who is in the world, so specialists come in new recipe versions: a new Road to December opening and a new sandbox pool recipe.
  - An older save keeps the opening it was made with, so its logged decisions still name the same wrestlers.
- **An authored floor.** A specialist recipe sets his current grade directly and gives the dominant skill a floor near it, so ordinary booking can't wear it down quickly. The development formula stays as it is for everyone else.
- **Road and the sandbox first.**
  - Road to December gets one authored specialist and one Special Attraction on a limited tour.
  - The sandbox draft pool gets zero to two seeded specialists.
  - The stock run is unchanged.

## What's in the game today

| Finding | Where |
|---|---|
| Entry grades start Talk (Storytelling) at 40% and Look (Persona) at 60% of their starting blends, before noise. | `gen/derive.ts`, `deriveWrestler` |
| Veterans fast-forward against opponents graded 50. Development's opponent term pulls a grade down when it is more than 5 above the opponent's. That is why opening grades cluster around C while ceilings reach A. | `gen/veteran.ts`, `dev/development.ts` (`devDrivers`) |
| A promo is a yes/no flag in the week's chapter: `0.3 × [segment] × framing_mult`. The speaker's grades don't enter it. | `rel/relationships.ts`, `chapterValue` |
| The AI booker gives the microphone to the heel, and to the higher Look estimate only when both are on the same side. | `ai/booker.ts`, segments |
| A match's advertised appeal reads heat, both Star Powers, alignment and hype. Look doesn't enter it. | `econ/draw.ts`, `matchAppeal` |
| The match engine already rewards a specialist: in the audit's controlled bouts an A+ wrestler lifted a hot, evenly allocated bout by about 0.5★, and an A+ worker kept a 30-minute match far above a balanced wrestler on stamina. | `match/quality.ts`, `match/resolve.ts` |
| The wrestler card plan already puts billed-from, height and weight on the card, from a profile catalog that never draws from a game stream. | `docs/PROFILES-PLAN.md` (D161) |
| The promotion style plan's Attraction-led booker already weights Star Power and Look for the advertised big-card bout. | `docs/STYLE-PLAN.md` (D158) |

## Step 1: the talent harness

`pnpm sim talent` measures, by start (stock, Road, each sandbox recipe) and by skill:
- **A-range prevalence:** current grades and the owner's estimates at the takeover and at years 1, 3 and 5; the best grade; ceilings beside current grades;
- **how long a specialist stays elite:** weeks his dominant grade stays A-range under the AI's booking, and where it ends (age, injury, departure);
- **the promo's heat lift:** the same pair and week with the promo given by an average talker and by an A+ talker, on the same draws;
- **an attraction's draw:** the same show with and without the advertised attraction, in a building with room to grow, so sellouts don't hide the effect; also an established attraction (elite Look and high Star Power) against a newcomer with the same Look and low Star Power;
- **the calibration targets:** ordinary loop matches at a 2.00★ median, about 2.2% reaching 4★, and about 19% of elite tentpoles producing a 5★ match; plus folds, cash and attendance.

The first run reproduces the audit's baseline before anything changes.

## Step 2: the speaker's promo (every world)

*Built in engine 0.26.0 (I194).*

- **The rule.** The chapter's promo term is scaled by the speaker's Storytelling: `0.3 × [segment] × framing_mult × speaker_mult`.
  - `speaker_mult` is 1 for an average speaker (grade 50, so today's bonus is unchanged there).
  - It is bounded: about 0.8 for a poor talker to about 1.25 for an A+, to be tuned in the harness.
  - It is still one update per feud per week.
- **The booker.** The booker gives the microphone to the better talker by his estimate, even a face. The heel stays the default when the two are close.
- **The forecast.** The heat forecast and the feud paths use the same rule, so what the booker promises is what the night does.
- **The page.** The promo picker shows the booker's talk read for both wrestlers at the reader's level.
- **A separate mic skill.** Talk is one grade today, used in the ring and on the microphone. A separate mic skill waits until a scenario needs an elite talker who can't work (backlog).
- **Versions.** Engine version bump. Older versions leave the compatible list, so their saves rebuild. Rerun the calibration report and the pay harness.

## Step 3: specialist recipes (new recipe versions)

*Built in engine 0.27.0 (I195): Road's opening 2 has a great talker lifted from its roster; the sandbox's recipe 4 lifts zero to two pool candidates. The floor sits at the grade, since the floor's push is soft.*

- **A recipe** names one dominant skill (Ring, Talk or Look).
  - It sets that skill's current grade directly: usually A− or A, and A+ only for a marquee authored wrestler.
  - It gives the other skills credible weaknesses, usually C or D.
  - It gives the dominant skill a floor a few points under its grade, so development's opponent pull can't erode it. Aging still wears Ring down, so a Ring specialist's prime ends naturally.
  - A proven name also carries Star Power that reflects that history.
- **The sandbox's new pool recipe** places zero to two seeded specialists. They come from their own seeded source keyed to the pool's fingerprint, never a game stream. Older recipes keep their pools.
- **Road to December's new opening** has one authored specialist. Older Road saves keep their opening.
- **The stock run is unchanged.**
- **Measure** A-range prevalence and how long specialists stay elite (step 1) against the *Ready when* targets.

## Step 4: ring style and billing (with the wrestler card, D161)

*Built on engine 0.27.0 with no simulation change (I196): the profile catalog (`gen/profile.ts`), the wrestler card, the Roster's Style column and View profile in the feud planner. The booker's read worded by style comes with Book a Feud.*

- **Five ring styles**, the same in every division:

  | Style | How he works |
  |---|---|
  | Technical | holds, counters, a struggle for control that builds with time |
  | Brawler | a heated, physical fight |
  | Power | big throws, a strong comeback, a decisive finish |
  | Aerial | speed, movement and a few big risks |
  | All-rounder | adapts to the opponent and the assignment |

  Style says *how* he works, not how good he is: a technical wrestler can be an A worker or a C worker.
- **Billing.** Billed height and weight come from D161's profile catalog. Hand-written entries come first (Road's roster and the curated veterans); everyone else gets generated entries, drawn from traits with the catalog's own seeded source.
  - A size label comes from the billed weight in the period's words: Giant, Heavyweight, Light Heavyweight. Later scenarios may say Cruiserweight.
  - Division stays the booking eligibility. A weight limit, if a belt ever has one, belongs to the belt.
- **Roles** (Attraction, Talker) are descriptions on the card, not styles.
- **Pronouns** become their own field, defaulting from the division for older saves, so narration doesn't depend on booking eligibility.
- **On the page:**
  - the wrestler card shows style and billing under the name;
  - the Roster and the feud builder carry a compact style label, and size where it matters;
  - the booker's read on a pairing uses style for its wording. Its length advice still comes from the forecast and stamina the game already computes.
- **No mechanics.** There is no style-against-style bonus table. A style-specific rule comes only for a booking choice the engine misses, measured on its own.

## Step 5: the Special Attraction (with D158's Attraction-led philosophy)

*Built in engine 0.28.0 (I199): Road's opening 3 has a touring giant with three dates in weeks 40–49, worth about +10% on the house where he's advertised (+9.9% measured). The lift is show-level, and the booker holds his dates for big shows.*

- **The record.** An optional record on an authored wrestler:
  - the hook, in one line (a true giant, an Olympic champion's debut, a famous visitor's rare tour);
  - where it matters (towns or the circuit);
  - when it applies (an appearance window, such as a debut or a limited tour).

  It shows as a **Special Attraction** flag on the card and in the booking rows. It is never inferred from height, nationality or a Look grade.
- **First, test established standing.** An authored proven attraction (elite Look and high Star Power) against a striking newcomer (same Look, low Star Power), in buildings with room to grow (step 1). If Star Power already carries the proven name, the attraction's lift represents only what's special about this appearance.
- **The effect.**
  - A bounded lift to the advertised appeal of the featured match, while in the window and the market.
  - One attraction effect per show, so stacking names isn't the answer to every gate.
  - It appears in the booker's draw forecast, with a line saying why ("Special attraction · first appearance in Harbor City").
  - The match itself resolves as always.
- **Road's attraction** is a touring wrestler for a limited window. The owner chooses when to spend him: a hard building now, or a bigger show later.
- **Measure** attendance and cash with and without him (step 1). Repeat-date novelty waits for a world where attractions come back.

## Not in this plan

- A table of style-against-style bonuses.
- A separate microphone skill (backlog).
- A general Look bonus to the draw for everyone.
- Novelty decay for repeat attraction dates.
- Weight-limited championships.
- Specialists in the stock run.
- Changes to the letter thresholds.
