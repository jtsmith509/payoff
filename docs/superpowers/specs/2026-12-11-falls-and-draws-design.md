# Falls, draws and stipulations on the card — design

**Status:** draft for the owner's approval (2026-12-11), after a builder check. The owner chose paced matches (below); the calls marked *(my call)* are the designer's. Finishes D150's steps 2–3 (Parking lot 14), revised by the owner's research.

## Why

In the 1950s a match could end in a time-limit draw, and a two-out-of-three-falls match often didn't go to a third fall. That is what made the second fall, and the clock, worth watching. The owner counted the surviving results of 72 cards in one NWA territory, Iowa, from 1950 to 1958:
- **Time-limit draws:** 22 of 240 results (9.2%), and 3 of 25 world title matches (12%). Prelims had 20- or 30-minute limits; title matches had 60.
- **Two out of three falls:** half the recorded results (120 of 240). Of those, 63% were won 2–1, 25% in straight falls (2–0) and 6% were draws; the rest were other finishes.

It's one territory's surviving records, not a national sample. These figures are how often bookers *chose* each outcome, not chance. In the game they set the booker's habits.

The engine has had the rules since engine 0.22.0 (D150, I176): a `draw` finish and four stipulations (two out of three falls, no disqualification, the steel cage, loser leaves town). But nothing books them. The AI booker never does, and the card builder doesn't offer them. So today draws and stipulations never happen.

## Goals

1. **The card builder offers every stipulation and the draw.**
   - Falls is allowed on any card.
   - No disqualification, the cage and loser leaves town stay on big shows and the Classic.
   - Draw is a finish on any card.
2. **Two out of three falls is an ordinary main-event format on any card,** loop nights included, not a big-show special.
3. **The fall score is part of a falls match's booked finish:** 2–1, 2–0, or 1–1 on time. It has small effects: a sweep moves more Star Power and rates a little lower, and a 2–1 gets the full falls lift.
4. **The booker books draws, falls and stipulations with historical habits,** each with a reason. The other three stipulations stay sparing and go on blowoffs, as D150 planned.
5. **Every result surface words what happened.** The fall score, the draw and its time limit, and the stipulation appear in the results, the receipt, the Courier, the ring scene, the records, the TV lines and the feud rows.
6. **Old saves keep playing as they did.**

## Non-goals

- The crowd's memory of predictable finishes (it's in universe project 4, freshness).
- Tag teams; mask and hair matches.
- An announced time limit separate from the booked minutes. A draw's minutes are its time limit.
- The owner choosing who wins the first fall.
- 0–0 or 1–0 draws on time in a falls match.

## Anti-goals (failure even if it works)

- **Every main event becomes a falls match,** and the format stops meaning anything.
- **A draw reads as a penalty** the player avoids, rather than a tool: protecting two men, making a challenger an equal, selling a rematch.
- **The routine week gets longer to book.** The new choices must default to the booker's and stay folded until opened.
- **A sweep or a draw is advice-only flavor** that changes nothing in the numbers.

## Approaches

1. **The fall score is part of the booked finish (chosen).** It's decided like the winner and the finish: the booker fills it in, the owner can change it, and the engine reads it.
2. **The fall score decorates the result only.** There's no override and no effect. This was rejected: it goes against the owner's override and against the research's point that the score is what makes the second fall matter.
3. **Everything left to the booker.** There's no builder step. This was rejected because it removes the override.

The owner chose approach 1, with all four stipulations in the builder (2026-12-11).

## What gets built

### The rules (engine)

- **A new rule flag, the finishes rules, versioned like the other rule sets.**
  - Present on every new game; absent on every older save.
  - Absent means today's behavior exactly: the booker books no draw and no stipulation, and falls is big-show only. Every older world keeps its hashes, and a rebuild replays as before.
  - The flag is what the booker and the loop-night falls rule read.
- **Falls on any card.** Under the finishes rules, `stipulationProblems` stops rejecting `falls` on a loop card. The other three stay big-show only.
- **The fall score:** a new optional `falls` field on `MatchBooking`: `'2-1' | '2-0' | '1-1'`.
  - Allowed only with `stip: 'falls'`.
  - `'1-1'` if and only if the finish is `draw`; `'2-1'` or `'2-0'` with clean, dirty or DQ. The finish then says how the deciding fall ended.
  - Absent on a falls booking means 2–1, or 1–1 for a draw.
  - It carries into `MatchOutcome`, the `match_result` event (actual and booked), the pair's `Meeting` and the week's per-pair record.
- **Effects** (starting points, set by the harness; numbers live in `sim/stipulation.ts` so the constants hash holds):
  - **2–1:** the falls rule as today: stars ×1.04 and +10% appeal, both faded by freshness.
  - **2–0:** the Star Power transfer ×1.25 and the stars ×0.97, on top of the falls rule.
  - **1–1:** a draw, as today: no winner, heat builds ×1.25, the champion keeps the belt.
- **Falls under the finishes rules doesn't fade** *(my call)*. Run on most main events, its freshness would sit near zero, its lift would vanish and the stale warning would fire every week. Instead:
  - a 2–1 always gets the stars lift;
  - the +10% lift to the house applies on big shows and the Classic only, and fades only with falls on recent *big* shows (freshness counted from big-show uses alone);
  - without the finishes rules, falls keeps today's rule.
- **Paced matches** (the owner's choice, 2026-12-11). The rating's time factor (`fTime` in `match/quality.ts`) falls fast once a bout runs past the pair's stamina (10 + 25 × physicality/100 minutes, 22.5 for an average pair). Under the finishes rules, a falls match and a time-limit draw are paced:
  - both lose rating for length past stamina much more slowly. As a starting point, the minutes past stamina count at a third, set by the harness;
  - conditioning still matters: a well-conditioned pair goes 60 minutes and earns a "broadway" rating, and a poorly conditioned pair still sags;
  - the booker books its long draws (45–60) on pairs whose stamina carries them, and its 20–30-minute undercard draws on pairs who can go 20.
- **A draw's minutes are its time limit,** so the show-time trimmer (`fitToShow`) never shortens a draw. It trims other bouts, or the booker drops the draw if the card can't hold it *(my call)*.
- **What can change a booked score:**
  - A broken finish turns it into `no_contest` and drops the score.
  - A refusal's `changeFinish` to a DQ keeps a 2–1 or 2–0, and turns a 1–1 into 2–1 for the booked winner.
  - A substitute drops the stipulation and the score, as now.
  - `crowningFinish` (draw → dirty) turns 1–1 into 2–1.
- **Who took the first fall** is text only. It's derived from a hash of the bout id and the week, not the RNG, so a run's random stream is unchanged. In a 2–1, the first fall goes to either man; in a 2–0, the winner took it; in a 1–1, either man.

### The booker (AI)

Under the finishes rules, the booker's existing choice of winner, finish and length (`boutIdeas`, `greedyBooker`) gains a pass after the idea is picked:
- **Draws.** Targets across all bouts, kept within the season band:
  - about 9% of bouts are booked as draws;
  - mostly undercard bouts of 20–30 minutes between two wrestlers the booker wants to keep even (a build bout of a program, or two protected names);
  - a title draw at 45–60 minutes on a big show, about one title match in eight;
  - never a blowoff; never when the card can't spare the minutes.

  The reason line names the purpose ("keeps them even", "makes the challenger his equal").
- **Two out of three falls on the main event,** when the main event runs 20 minutes or more, on about half of cards. The fall score mix aims at about 67% 2–1, 27% 2–0 and 6% 1–1 *(my call: the owner's "other" 6% are broken finishes and one-fall results, which the engine's own broken finishes stand for; there is no fourth score)*.
  - A sweep goes to a bout whose idea is "put him over".
  - A 1–1 draw goes to an evenly matched build.
- **The other three stipulations,** as D150 planned: only on a running feud's blowoff at a big show or the Classic, preferring the freshest. No disqualification and the cage go on heated feuds; loser leaves town goes on a feud the booker wants settled for good. It never takes the owner's planned December headliner.
- **Suggestions follow along.** The builder's suggestions (`ai/assist.ts`) share `boutIdeas`, so they suggest the same.

### The two warnings (D150)

- **A stale stipulation:** the same one ran recently, so its lift has faded. Under the finishes rules, falls counts only big-show uses.
- **Loser leaves town would take the planned December headliner away.**

### The page

- **Old saves see today's builder** *(my call)*: without the finishes rules, there's no Stipulation step and no draw in the builder, so they play exactly as they did. Everything below is under the finishes rules.
- **The builder.** Each bout's steps gain a **Stipulation** step after the winner, folded, defaulting to the booker's pick (usually None):
  - The options: None; Two out of three falls; No disqualification; Steel cage; Loser leaves town.
  - A disabled option says why ("big shows only", "needs a running feud's blowoff", "needs 20 minutes").
  - Each option says what it costs and pays, in the builder's usual words.
- **The finish step.**
  - It adds **Time-limit draw** to the finish table (heat, Star Power, crowd), with its own row.
  - A falls match shows the score as part of the finish: "2–1", "2–0 (straight falls)", "1–1 on time".
  - Finishes the stipulation doesn't allow are disabled with the reason (no DQ in a cage).
  - Choosing a draw sets the minutes to a time limit: 20 or 30, or 45 or 60 on a big show.
- **The other finish lists** (the editor's, the feud script's) gain the draw.
- **The saved builder draft** accepts the draw, the stipulation and the fall score (`slotOk`).
- **Billing:** the running order, the poster, the program and the Courier bill the stipulation ("2 OUT OF 3 FALLS"), as `billingOf` already does.
- **Result wording, everywhere a result is described.** For example:
  - "won two falls to one, the third by disqualification";
  - "won in straight falls";
  - "fought to a 60-minute draw, a fall apiece";
  - "went the 20-minute limit";
  - "took the first fall in 12 minutes".

  The surfaces are `boutOutcome`, `ringScene`, `feudRows`, the records, the TV lines, the receipt, the week's headline and lead, the clipping and front page, the report and the end screen, plus `moment.ts`, `broadcast-copy.ts` and `records.ts`. `FINISH_WORDS` gains the draw.
- **Loser leaves town:** an away wrestler shows when he's back (Roster, Talent File), and the return is noted when it happens.

### Measurement (harness)

- **`sim finishes`:** the booker's mix over seeds under the finishes rules, against the targets:
  - draws 7–11% of bouts;
  - falls on 40–60% of main events;
  - within falls, 2–1 60–74%, 2–0 20–32%, 1–1 4–8%;
  - the rating of long draws and falls matches by the pair's stamina: a well-conditioned pair's 60-minute draw rates at least as well as its single-fall 20-minute bout, and a poorly conditioned pair's doesn't;
  - the other stipulations on blowoffs only.
- **The effects, on paired seeds with the finishes rules on and off:** gates, stars, Star Power spread, feud heat, fold rate and the 5★ rate. The calibration report is rerun.
- **Every storyline's goals are measured with the new booker,** and moved whichever way the measurement says, as the moves retune did (within a seed or two of the last retune's win rate on the same strategy).

### Checks

- **Engine tests:** the fall score's validation and effects; the paced time factor, with and without the rules; falls not fading on loop nights under the rules; the trimmer leaving a draw whole; loop-night falls under the rules but not without them; the score through a broken finish, a refusal, a substitute and a crowning; the first-fall hash leaving the RNG untouched; old worlds hashing as before.
- **Web tests:** the draft accepting the new fields; result wording for each score and finish.
- **Browser checks:**
  - the builder's Stipulation step: options, disabled reasons, the cage disabling DQ;
  - a draw with its time limit;
  - a falls match's score through to the result, receipt and Courier;
  - loser leaves town's away and return;
  - an old save loading with no draws.

## Constraints

- Deterministic: the same seed and decisions give the same run, and the first fall uses no RNG.
- Engine version 0.63.0, with the usual save compatibility. Older saves load as they are, without the finishes rules.
- The routine week's booking is no longer than today's unless the owner opens a step.
- Hard shows the facts and no projections, as elsewhere.

## Left to the builder

The exact multipliers and booker targets within the bands above, set by the harness; the layout of the Stipulation step and the finish table; the wording of each reason line, in the house style; the order of the work.
