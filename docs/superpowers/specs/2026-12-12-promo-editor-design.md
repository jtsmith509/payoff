# The promo editor: who talks, about what, and where on the card (design)

BACKLOG 75, release 1. Release 2 adds managers and valets as speakers; ringside interference (the cane, item 20) comes
later.

## Intent

Today the booker decides every promo. He books one per building feud on the loop card, gives the microphone to the
better talker (D164), and runs every promo before the first match. The owner sees them and can't touch them. Only the
Channel 6 interview (D166) is the owner's call.

The owner wants the promo as a booking decision of its own, made on the card beside the matches:

- **How many,** traded against match time. Not every wrestler gets a promo.
- **Where,** in the running order: before a given match or after it.
- **Who** speaks: in this release a wrestler; in release 2 also a manager or a valet.
- **What it pushes:** the speaker himself (Star Power, now) or the match (the feud's heat, later). The owner called it a
  prisoner's dilemma: pushing the feud is good for the feud, and so for the wrestler, but pushing yourself pays more
  directly and sooner.
- **Which way:** trying to get over (cheers) or trying to get heat (boos).
- **The effect, shown clearly:** what the promo did to the feud and to each wrestler.

It is also a way to **develop wrestlers without matches**. A wrestler who isn't ready for a feud, or who needs work, can
build his Face or Heel grade on the microphone, and a promo can set up a turn.

The owner wanted the dilemma to be **his trade-off, not the wrestlers'**: every outcome follows from his choices. There
is no hidden roll for a wrestler going into business for himself.

## Goals

1. The owner sets the number of matches (within today's 4–6) and the number of promos on any card, and places each
   promo in the running order. Promos and matches share the show's minutes.
2. Each promo has one speaker, an optional target, a **focus** (himself or the match) and a **tone** (get over or get
   heat). The booker's call is marked on each, as on a bout.
3. The three payoffs are real and visible:
   - **Selling the match** builds the feud's heat and gives the speaker a small direct gain. It never hurts him.
   - **Selling himself** gives the speaker a direct, immediate gain, much larger than the match push gives him.
   - **Selling himself costs:**
     - (a) the feud gets nothing from it that week;
     - (b) aimed at his rival, it shows the rival up, so the feud cools a little and the rival loses a little standing;
     - (c) each self-promo in a row pays less, until he does something in the ring.
4. **Tone builds grades.** On-side tone builds his side's grade. Off-side tone builds the other grade and costs a
   little of his current side's ("mixed signals"). This makes setting up a turn a real decision.
5. A wrestler can appear **for a promo only**, with no match that night.
6. **Placement matters:**
   - before a match, the promo sells that match tonight;
   - after a match, it reacts to the result.
7. The booking screen forecasts each promo's effects by difficulty. The results say what each promo did.

## Non-goals

- Managers and valets (release 2). Ringside interference and distraction finishes (later).
- Two speakers in one promo. Interviews as television segments: the Channel 6 interview stays as it is.
- A wrestler deviating from the owner's script.
- Tweeners as a paying style. A wrestler can be built strong on both sides, but the 1950s crowd pays only on the side
  he's on. A later era (BACKLOG 74) can change what the crowd rewards.

## Anti-goals

- **Self-push always wins.** If one choice is right every week, the dilemma is fake. The harness has to show both
  choices winning in their own situations.
- **Hidden costs.** Every cost of a choice shows before the owner commits (by difficulty) and in the results after.
- **A screen of sliders.** A promo is booked in a few clicks, like a bout. The booker's call is ready, and the routine
  week can still be handed to him.

## Approaches

Picked by the owner: **promos as rows in the running order.** The card gets promo rows between the bouts. A row's
position is its placement, and editing one opens the same step-by-step editor bouts use, with the show-time bar
counting both. Considered:

- **A separate promo panel** with a "before or after which match" picker. It leaves the match builder alone, but
  chooses placement indirectly and splits the time trade-off across two places.
- **Managers and valets in the same release.** The owner chose to split them out, so release 1 stays the size of the
  feuds release.

The owner's other picks:

- **The trade-off is his** (not the wrestlers' choice).
- **All three costs of self-push.**
- **Off-side tone costs a little of the current side** (not free, not forbidden).

## The promo rule (engine)

A world **rules flag**, like the feud and finishes rules: `World.promos?: PromoRules` (version 1).

- Absent keeps today's promos and every older world's hashes. **New games take it**; existing saves keep the old
  promos (the falls pattern, D207/T6).
- Engine minor version bump.

### A promo on the card

`SegmentBooking` gains, under the rules:

- `focus: 'self' | 'match'`
- `tone: 'over' | 'heat'`
- `at: { before: string } | { after: string }`: a match id on the same card. Today every segment runs before the
  matches; with no `at`, a segment still does.
- The speaker need **not** be in a match that night: a **promo-only appearance**. A target must still be on the card,
  wrestling or speaking.

Validation:

- the pair rule (same division) for a target;
- `at` names a match on this card;
- the card's minutes fit: `PROMO_MINUTES` per promo.

The minimum match count (`MIN_CARD_MATCHES`) is unchanged, so promos can't replace the card. At 100 minutes a
loop night already fits about three promos beside six matches. More promos cost match minutes or a match.

### Effects

All are weekly, settled in the week's tick where segments settle today. Each scales with the speaker's Talk as now
(`speakerMult`, D164).

| | Focus: the match | Focus: himself |
|---|---|---|
| **Feud heat** (aimed at a feud rival) | The heat chapter as today (`0.3 × segment × framing × speaker`) | Nothing from this promo, and the feud cools a little (cost b). The week still counts as worked. |
| **Speaker's Star Power** | A small exposure gain, well under self-push | A large exposure gain, smaller each self-promo in a row (cost c) |
| **The target** | none | A feud rival loses a little Star Power (cost b). Any other target: none. |
| **Speaker's grades, by tone** | On-side tone: his side's grade grows. Off-side tone: the other grade grows and his current side's dips a little. | same |

Notes on the table:

- **Star Power** is today's exposure (`segmentExposure`). Self-push multiplies it. The match push scales it down.
- **A self-promo with no target** is the development promo: Star Power and grade work, nothing for any feud. A
  match-focus promo with no target sells tonight's bout only (placement below).
- **Repetition (cost c)** counts consecutive weeks with a self-promo by the same speaker. The count resets when he
  works a match in that week's main event or second slot, or when he goes a week without a self-promo.
- **Grades:**
  - Face and Heel grades today grow only on the wrestler's side, from his matches (`alignmentDriver`). Under the
    rules, a promo adds a tone driver to the grade it builds.
  - An off-side promo also gives a small negative driver to his current side's grade.
  - The existing Persona drift from segments (§4.11) stays.
- **A turn** (the Talent screen, H4) starts his new side from the grade the promos built. The discount itself
  (`turnShare`) is unchanged, but it multiplies a higher grade, so a wrestler prepared on the microphone draws more on
  his new side from the first week.

### Placement

- **A promo is anchored to a match** (`at`), not to a row position. When bouts are reordered, it moves with its match.
  When its match is dropped, the editor asks for a new anchor. When its match is pulled on the night (an injury or a
  substitution), the promo still runs if its speaker is there, without the placement effect.
- **Before a match** the promo sells that bout tonight. The speaker must be in it, or it must target one of its two
  wrestlers. It adds a small heat lift to that bout's rating tonight, on top of the feud's heat.
- **After a match** it reacts to the result, and its speaker must have worked that match:
  - the winner's self-push pays more Star Power;
  - the loser's match push with heat tone turns the loss into extra feud heat ("he wants him again").
- Anywhere else, the promo has no placement effect.
- **The old rule** (no flag) is the before-the-first-match default.

### The booker's promos

The booker proposes the promos on every card under the rules, and the owner edits from them, as with bouts:

- **on the loop card only, as today:** big shows and tentpoles get no promos from him, which keeps the big nights'
  calibration. The owner can add promos to any card.
- one per building feud, **match focus**, tone on the speaker's side, the better talker by his read (D164's rule);
- placed after that feud's match when they wrestle that night, otherwise before the main event;
- a self-push for a wrestler he's building whose Star Power is behind his billing;
- no promo when the minutes are short.

The harness tunes his use of self-push, which is also what "the booker's call" marks in the editor.

## The card editor (page)

### The running order

- Promo rows sit between bout rows. A promo row reads: speaker → target, focus and tone, and the minutes.
  For example: "Promo · The Weasel on Sunny Sam Hale · sells the match · heat · 3 min".
- Add a promo between any two rows ("+ Promo here"). Move it up or down, or drop it, the way bouts move.
- A promo between two bouts could be after the one above or before the one below. Its row has a one-click
  switch between the two, defaulting to whichever its speaker qualifies for (after, when both do). At the top of the
  card it is before the first bout. The row says which ("before the main event", "after Graves–Radford").
- The show-time bar counts both, and it says when another promo would cost a match.
- The number of matches is chosen as today (add or drop a bout, 4–6).

### The promo editor

The same step-by-step editor bouts use (D129), its steps folding to lines once answered:

1. **Speaker:** any rostered, fit wrestler. A wrestler with no match that night is marked "promo only".
2. **Target:** none, or a wrestler on the card in his division. His feud rival is first.
3. **Focus:** himself or the match. Each choice shows its effects by difficulty: the speaker's Star Power, the feud's
   heat, the target's standing, and the repetition count ("his third self-promo in a row: pays less").
4. **Tone:** get over or get heat. Each choice shows the grade it builds and, off-side, the grade it costs.

The booker's call is marked on each step. His reasons are in words on Hard, as on the bout steps.

### Forecasts and results

- **Forecasts by difficulty** (H3):
  - Easy: ranges;
  - Normal: numbers;
  - Hard: the booker's words only.
- **The results** give each promo a line: what it did to the speaker, the target and the feud. For example: "The
  Weasel's promo: his Star Power +2; the feud cooled (−1 heat); Sunny Sam Hale −1 Star Power." The week in review
  carries the biggest one.
- **The Talent file** shows a wrestler's recent promos and his Face and Heel grades' movement, so development without
  matches can be followed.

## Constraints

- Game decisions go through the decision log; a save rebuilt by replay reaches the same world.
- House style D208: the screen is the game; help looks like help; a table holds values, not sentences.
- Keyboard focus and 390 px width for every new control. The running order's phone fold (D-phone summary) counts
  promos.
- The page's difficulty rules: Hard shows no projections.

## Calibration (harness)

A promo harness, like the finishes and feuds harnesses, in which owner policies play seasons:

- **always match** and **always self** (two simple policies);
- **the booker's mix**;
- **develop then turn:** a wrestler built off-side for N weeks, then turned.

Targets:

- Neither always-match nor always-self beats the booker's mix on season money.
- Always-self wins the speaker's Star Power and loses feud money.
- An off-side build of about 6–8 weeks turns a wrestler with clearly less discount than a cold turn.
- Today's calibration measures still meet, with the booker's default promos close to today's: the 22 measures meeting
  and the elite tentpole 5★ rate inside 10–25%.

Every written scenario keeps its win rate (goals retuned if needed, the T6 pattern).

## My calls (from the builder check)

- **Turns:** promo prep raises the new side's grade; the turn discount's ramp (`turnShare`, `TURN_RAMP_WEEKS`) is
  unchanged. The harness measures the gain as draw on the new side, against a cold turn.
- **A self-promo week is still a worked week.** It keeps the feud's program weeks, its count toward
  `BLOWOFF_MIN_WEEKS` and its lapse rules (D209) as any promo does. Only the 0.3 promo term is withheld, and cost b
  cools the heat a little. A match the pair worked that week keeps its chapter. Counting the week as unworked would
  quietly break a build toward its blowoff, a hidden cost the owner didn't choose.
- **Cost b applies to a feud rival only.** A self-promo aimed at anyone else costs the target nothing, so it can't be
  used to drain the roster's Star Power.
- **Placement** is anchored to a match id, with the before/after switch on the row (above).
- **The booker's default promos stay on the loop card**, so his defaults stay close to today's numbers. The owner can
  add promos to big shows and tentpoles, and each costs match minutes there.
- **A promo-only speaker is weighted as the opener** for the numbers that need a card position: Star Power exposure
  (`segmentExposure`'s position weight) and the non-points payoff split. Under personal deals he takes his points'
  share.

## Left to the builder

- Names, the exact `PromoRules` shape, and the constants (the self-push multiplier, the match push's share, cost b's
  sizes, the repetition fade, the tone drivers, the placement lifts). The harness sets their values.
- Which existing browser checks change with the promo rows.
