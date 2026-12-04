# The booker: a reason for each match, then a length range (plan, D165)

**Status (2026-12-04): built (engine 0.29.0). The jobs and the length range are on by default; the tired escape wasn't needed. Results in `docs/BOOKER-REPORT.md`.**

**The idea.** The booker recommends the same kind of choice in the same slot, and the match formula reinforces it by
giving each slot an ideal length. Hiding more of the forecast would hide the pattern, not remove it. So before adding
fog of war or randomness, the booker gets a reason for each match: what the bout is for, inferred from the matchup,
recent results, the feud's stage and the next show. What happened last week can then change the advice this week. After
that, a bout's length comes from the pair and the kind of match they're working, not from its slot alone, measured
against the current ladder before it becomes the default.

**Ready when:**
- the booker's advice for a bout changes, for a reason a player can read, when last week's result changes or the
  opponent changes;
- he offers two materially different ideas for a bout, each with its reason;
- the automatic booker and "Booker finishes card" use the same judgment, so delegation does what the player has learnt
  to expect;
- on the same seeded territories, repeated winners and automatic DQs come down while show quality, legal cards and
  December stay in range (*Acceptance*, below);
- a short attraction main event and a long technical semi-main can each be the right booking.

## The designer's choices (D165)

- **Order:** the Show File first, then Book a Feud's pairings table, then the booker.
- **Measure, then turn it on.** The length range is built as a prototype beside the current ladder and compared on the
  same seeded territories. It becomes the default only if the harness stays in range, with a report.
- **Condition later.** Short-lived condition (form from recent workload) waits in the backlog until the booker change
  is in, and is built only if cards still feel predictable.

## What the booker does today

From `ai/booker.ts` (`greedyBooker`) and `match/quality.ts` (`fTime`):

| Rule | Effect |
|---|---|
| Lengths start from an 8-to-20-minute ladder by slot (`T_OPT`), plus 5 on a big card, capped at the pair's estimated stamina. | Every card runs longest at the top. |
| The match formula rewards reaching the slot's ideal length (`f_time = min(1, t/t_opt)^0.5`). | A short main event starts behind, even when it suits the pair and the story. |
| A program's bout ends by DQ in the main event and dirty below; a blowoff is clean. | Every running feud is protected the same way every week. |
| The winner is the better prospect (estimated Look + Talk); a top-three Star Power never loses clean outside a blowoff. | A returning pairing gets last week's winner again. |

### The baseline (`pnpm sim booker --seeds 1-8`, engine 0.28.0)

Eight stock territories played by the office for a year; one loop card a week (the same card travels all week).

| What | Weeks 1–20 | The year |
|---|---:|---:|
| Loop cards with every bout at least as long as the bout below | 160 of 160 | 414 of 416 |
| Loop main events booked to end by DQ | 158 of 160 | 409 of 416 |
| Saturday cards with descending lengths | 23 of 32 | 62 of 96 |
| Returning loop pairings given last week's planned winner | 636 of 655 | 1,853 of 1,916 |
| Saturday blowoffs booked clean | 54 of 54 | 187 of 187 |
| A program's DQ that follows a DQ | 114 of 165 | 286 of 431 |
| Loop stars, mean | 2.24 | 2.31 |
| Saturday main events, mean stars | 3.51 | 3.49 |
| Cards turned away / nights short of the minimum | 0 / 0 | 0 / 0 |
| Booked minutes, main / semi / other | 20.2 / 18.6 / 12.4 | 20.2 / 18.7 / 12.5 |

December (eight Classics): main event 3.93★, 2.6 blowoffs (best 4.07★ on average), a full house, $187,755 cash at the
year's end on average. The first five rows match the designer's measurements on the archived build exactly.

## Step 1: the harness (built)

`pnpm sim booker --seeds 1-8 [--out out/booker]` (`packages/cli/src/booker-harness.ts`) plays each stock territory for a
year with the office's hooks and reads the cards as booked and the nights as they ran. It reports the five patterns
above for weeks 1–20 and the year; a program's DQs in a row; how far a slot's lengths spread and how often the main
event isn't the longest bout; loop and Saturday stars; cards the week's rules turn away and nights short of the minimum;
and December (the Classic's main event, its blowoffs, its house, cash). A variant (other hooks or a prototype rule) runs
on the same seeds, so every comparison is like for like.

## Step 2: a job for each bout (the booker's judgment)

The booker infers each bout's job; nobody fills in a purpose field.

- **Settle the score:** a feud's planned blowoff. Clean stays the usual recommendation: a decisive payoff is a
  convention worth keeping.
- **Build the feud:** a running program's bout before its blowoff. The finish follows what already happened:
  - after two protected finishes in a row for the same side, the other side gets a clean win, so the return match is
    credible ("The Weasel has escaped the last two weeks; a clean win makes Slade a credible challenger");
  - after the challenger's win, the other side has a reason to steal one back (dirty);
  - otherwise a protected finish, but not the same escape as last week when another will do.
- **Put someone over:** a bout outside a program. The rising wrestler gets a decisive win; a short win can make a
  powerhouse look formidable, a longer one over a capable veteran can establish a prospect. A returning pairing doesn't
  get last week's winner by default: the loser has a reason to want it back.

What the booker needs to see: each pair's recent meetings (week, winner, finish, length). These are public results, so
the booker's view carries the last three meetings of every pair on the roster (`BookerPair.recent`); nothing is drawn.

**Two ideas.** For any bout the booker can give two materially different ideas, each with its job, winner, finish,
length and one-line reason. The first is his recommendation. The second is the strongest alternative with a different
winner or a different kind of finish (never the same booking at another length). The card builder shows both where the
winner and finish are chosen; choosing one fills the bout.

**One judgment.** The greedy booker, the booking assistant's bout details ("Suggest", "Booker finishes card") and the
two ideas all call the same function, so the delegated card is the one the player was advised to book.

**A tired escape.** If, once the booker varies his finishes, a DQ is still the automatic way to build heat, test a
diminishing benefit for the same escape repeated in the same program: the DQ's buildup (`FINISH_BUILD_DQ`) fades with
each DQ in a row between the pair, back to full after a different finish. Measured as a variant first. The loop travels,
so a town that has seen the escape is the natural place for the fade; the first test is per program, the simpler rule.

## Step 3: a length range (the prototype)

A bout's useful length comes from the pair and the kind of match they're working; the slot keeps its weight with the
crowd and the show (`F_POS`) and loosens its hold on the running time.

- **The prototype rule:** `t_ideal` from the pair: their estimated stamina, their styles (a technical pair sustains a
  long match; a powerhouse or an attraction is best short), and the match type (a stipulation, a blowoff). The slot adds
  a small pull toward the old ladder. `f_time` rewards being within the pair's range instead of reaching the slot's
  ideal; past the range, the existing stamina penalty still applies.
- **The two fixtures:** an 11-minute giant attraction in the main event and a 19-minute technical semi-main, each booked
  on the current ladder and on the range. The short attraction must still suffer if the matchup gives the crowd too
  little; the long technical bout must still suffer if one of them can't keep the pace.
- **The booker** books lengths from the range, with the job deciding where in it (a squash short, a blowoff long).
- **Behind a constant:** `LENGTH_RULE` (0: the ladder, 1: the range) so the harness runs both on the same seeds.

## Step 4: compare, then decide

`docs/BOOKER-REPORT.md` sets the baseline beside each variant: the jobs alone; the jobs with the tired escape; the jobs
with the length range; all three. The length range becomes the default only if the harness stays in range.

### Acceptance (on the eight seeds, the year)

| Measure | Baseline | Target |
|---|---:|---|
| Loop main events booked to end by DQ | 98% | under half |
| Returning loop pairings given last week's winner | 97% | under three-quarters |
| Loop cards with every bout at least as long as the bout below | 100% | under three-quarters (with the length range) |
| Saturday blowoffs booked clean | 100% | most (the convention stays) |
| Loop stars, mean | 2.31 | within 0.10 |
| Saturday main events, mean stars | 3.49 | within 0.15 |
| Cards turned away / nights short | 0 / 0 | 0 / 0 |
| The Classic: main event, blowoffs, house | 3.93★, 2.6, full | main event within 0.2★, at least two blowoffs, 95% of the house |
| Cash at the year's end | $187,755 | within 10% |

The calibration targets still hold: ordinary loop matches at a 2.00★ median, about 2.2% reaching 4★, about 19% of elite
tentpoles producing a 5★ match.

## Step 5: the page

- The card builder's winner and finish step shows the booker's two ideas with their reasons, and his recommendation's
  job ("Build the feud", "Put Slade over", "Settle the score").
- The Office's booked card says each bout's job in the booker's words where it explains a choice.
- Hard keeps the reasons in words and drops any numbers in them; Easy can name the evidence ("escaped the last two
  weeks").

## Tests

- The booker's judgment: one feud booked over four weeks. Change the previous result, or swap the opponent, and the
  advice changes with a reason that says why. A blowoff stays clean. A returning pairing outside a program doesn't get
  last week's winner by default.
- The two ideas differ in winner or kind of finish, never only in length.
- The greedy booker and the assistant's details give the same booking for the same bout.
- The length fixtures (step 3).
- The harness's figures in the report.

## Later

- **Condition (backlog).** Short-lived form from recent workload, a small bounded variation that returns to normal; shown
  on Easy, in the range and the advice on Normal, read from the wrestler and the booker on Hard. Built only if cards still
  feel predictable after this plan.
