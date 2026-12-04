# The booker: a reason for each match, then a length range (report, D165)

**Engine 0.29.0.** The booker's judgment (step 2) and the length range (step 3, `LENGTH_RULE` 1) are on by default.
The slot's ladder stays available as `LENGTH_RULE` 0 for comparison. Plan: `docs/BOOKER-PLAN.md`.

## What changed

- **A job for each bout** (`ai/judgment.ts`, `boutIdeas`). The booker infers what a bout is for from the pair's last
  three meetings (now kept on the relationship and in the booker's view), the feud's stage and the show:
  - **Settle the score:** a planned blowoff. Clean, to the side that was escaped from, or else the better prospect.
  - **Build the feud:** a running program before its blowoff.
    - After two protected escapes in a row for one side, the other side wins.
    - That turn is clean below the main event. In the loop's main event it has a dirty finish. By DQ when the feud is
      held for the Classic.
    - After a clean win, the loser steals one back dirty.
    - Otherwise a protected finish, but not the same escape as last week.
  - **Put someone over:** a bout outside a program.
    - The better prospect wins clean.
    - A close rematch goes to last week's loser.
    - A wide gap is a short squash.
- **Two ideas.** Every bout gets the recommendation and the strongest alternative. The alternative has a different winner
  or a different kind of finish, never only another length. Each comes with a one-line reason.
- **One judgment.** The greedy booker, the assistant's details ("Suggest", "Booker finishes card") and the page's two
  ideas call the same function.
- **A length range.**
  - A pair's own length is `6 + 18 × Story − 6 × max(0, Persona − Story)`, on the pair's grades, scaled 0–1.
  - The ideal is 70% the pair's own length and 30% the slot's ladder, give or take 4 minutes.
  - The top of the range is capped by the weaker partner's pace: `10 + 25 × min(Phys)/100`.
  - Inside the range a bout loses nothing for its length. Below it, it loses as the square root. Above it, it decays
    over 12 minutes, and the stamina penalty still applies.
  - The booker books the ideal, plus 2 on a big card and 3 for a blowoff main. The job then pulls the length within
    the range: a squash goes short, a turn a little short.
  - The range reads the grades the game already has. It doesn't read the program's ring style, which no simulation
    rule reads.
- **The page.**
  - The winner-and-finish step shows the booker's two ideas with their job and reason. Choosing one fills the bout.
  - The Office's booked card says each bout's job in the booker's words.
  - Hard keeps the reasons in words.

## The booker's patterns (40 stock territories, the year)

`pnpm sim booker --seeds 1-40 --variants ladder,current`. Here, *ladder* is the booker's judgment on the slot ladder,
and *range* is the shipped default.

| What | 0.28.0 | Jobs, ladder | Jobs, range (default) |
|---|---:|---:|---:|
| Loop main events booked to end by DQ | 98% | 39% | 38% |
| Returning loop pairings given last week's winner | 97% | 42% | 42% |
| Loop cards with every bout at least as long as the bout below | 98% | 96% | 16% |
| Saturday cards with descending lengths | 50% | 53% | 26% |
| Main events shorter than another bout on their card | 8% | 6% | 30% |
| A program's DQ that follows a DQ | 67% | 15% | 14% |
| Saturday blowoffs booked clean | 100% | 99% | 100% |
| Loop stars, mean | 2.30 | 2.26 | 2.30 |
| Saturday main events, mean stars | 3.38 | 3.35 | 3.35 |
| Cards turned away / nights short | 0 / 0 | 0 / 0 | 0 / 0 |
| Classic main event, mean stars | 3.68 | 3.61 | 3.57 |
| Classic blowoffs, mean | 2.65 | 2.62 | 2.50 |
| Classic house, mean share | 99% | 98% | 98% |
| Cash at the year's end, mean | $147,556 | $148,824 | $150,717 |

On the range, the booked minutes for main / semi / other are 15.9 / 15.0 / 12.7. On the ladder they are 19.5 / 17.9 /
12.1.

### Acceptance (the plan's eight seeds, the year)

| Measure | Baseline | Target | Range (default) | |
|---|---:|---|---:|---|
| Loop main events booked to end by DQ | 98% | under half | 38% | met |
| Returning loop pairings given last week's winner | 97% | under three-quarters | 39% | met |
| Loop cards in descending lengths | 100% | under three-quarters | 19% | met |
| Saturday blowoffs booked clean | 100% | most | 100% | met |
| Loop stars, mean | 2.31 | within 0.10 | 2.32 | met |
| Saturday main events, mean stars | 3.49 | within 0.15 | 3.48 | met |
| Cards turned away / nights short | 0 / 0 | 0 / 0 | 0 / 0 | met |
| The Classic: main event, blowoffs, house | 3.93★, 2.6, full | within 0.2★, ≥ 2, ≥ 95% | 3.85★, 2.75, 98% | met |
| Cash at the year's end | $187,755 | within 10% | $192,369 | met |

### The tired escape: not built

The plan said to test a fading DQ only if DQ stayed the automatic way to build heat. Here is what happened once the
booker varied his finishes:

- a program's DQ followed by another DQ fell from 67% to 14%;
- loop main events booked by DQ fell from 98% to 38%.

So the condition wasn't met, and the variant wasn't built.

## The calibration (100 seeds × 30 years)

`pnpm sim harness --seeds 1-100 --rerun LENGTH_RULE=0`. The figures are in `docs/CALIBRATION-REPORT.md`.

| Measure | Target | Ladder (`LENGTH_RULE` 0) | Range (default) | |
|---|---|---:|---:|---|
| Ordinary loop matches, median | 1.5–2.5★ | 2.00★ | 2.00★ | met |
| Ordinary loop matches reaching 4★ | 2–5% | 1.83% | 2.21% | met (the ladder misses) |
| A 5★ match at an elite tentpole | 10–25% | — | 20.0% | met |
| Backstage refusals a territory-year | a few | 1.38 | 1.39 | met |
| Trustworthy wrestlers' refusals a decade | under 1 | — | 0.986 | met |
| In-ring double-crosses a territory-year | 0.10–0.20 | 0.190 | 0.203 | marginal miss |
| Occupancy at launch | 40–80% | 79.7% | 80.2% | miss (0.28.0: 80.3%) |
| Occupancy once Prestige matures | 40–80% | 68.3% | 68.1% | met |

21 measures meet their targets and 2 miss. Both misses are within a hair of their bounds. The launch occupancy miss
predates this change. The ladder column's ≥ 4★ figure comes from the same code's base run before the default changed.

### How the main event's turn was chosen

Making the turn clean in the loop's main event cost too much. The loop's main event is the only loop bout checked
for a refusal (§4.12): its stakes are 0.3 × the finish's weight (clean 1.0, dirty 0.6, DQ 0.3). A clean finish also
builds less heat than a protected one (`FINISH_BUILD_CLEAN` 0.9 against 1.1 for a DQ). The three ways measured, with
the range on:

| The turn in the loop's main event | Loop main DQ (booker, 40 seeds) | ≥ 4★ share | Double-crosses a year | Trustworthy refusals a year |
|---|---:|---:|---:|---:|
| Clean | 32% | 1.83% | 0.236 | 1.013 |
| By DQ | 53% | 2.22% | 0.196 | 0.994 |
| **Dirty (shipped)** | **38%** | **2.21%** | **0.203** | **1.000** |
| 0.28.0, for reference | 98% | 2.19% | 0.171 | 0.778 |

The designer chose the dirty turn. It is the only one that both brings the main event's DQs under half and keeps the
4★ share on target. Its double-crosses miss their ceiling (0.20 a year) by a hair, 0.203. That is a marginal miss, kept
on the record here.

## Fixtures (`packages/engine/test/length-range.test.ts`)

- An 11-minute giant attraction (Persona 85, Story 35) is a full-value main event on the range. On the ladder it rates
  under 0.75 of its value at that length. On the range, a 20-minute version runs past the pair's top and rates lower
  than the 11-minute one.
- The same 11 minutes against a novice rates under 85% of the version against a capable hand: the short attraction
  still suffers when the matchup gives the crowd too little.
- A 19-minute technical semi-main (Story 75, Phys 65 each) is within the pair's range. With a partner of Phys 30, the
  top falls below 19 minutes and the bout loses value; the ladder never notices.
- On one card, the range books the attraction main 11–15 minutes and the technical semi 18 minutes or more. The ladder
  books the opposite.

## Known

- **Launch occupancy.** Launch occupancy misses its target, as it did in 0.28.0 (80.3%). It is not caused by this change.
- **The ring style isn't read.** The range comes from Story, Persona and Physicality, which already describe a
  technician or an attraction. Reading the program's ring style would be a second source for the same thing.
- **Saves.** Every older save rebuilds by replaying its decision log, because the engine and the constants both changed.
