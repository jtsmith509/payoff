# The rotate loop: a repeat costs the match (sameness step 4)

**Status:** built on `build/rotate-loop` for Version 277 (I410), engine 0.72.0. The final numbers are a cost of 4% a week, a cap of 12% and a lift of 10%. See the [figures](../../SAMENESS-REPORT.md#step-4-the-rotate-loop).

Backlog 123, step 4. The owner decided each choice below in conversation on 2026-12-22. Version 277, I410 and browser checks from 760 are free for it.

## Why

The owner's playtest found that play feels like pulling the same levers. The weeknight (loop) card is the clearest case. On 40 sandbox seeds over 2 years under the Version 273 rules, 70% of loop bouts were the same pairing as the week before. By slot that was 95% of main events, 90% of semis, 76% of thirds, 55% of fourths, 48% of fifths and 41% of openers. A feud climbs the card for about six weeks and then holds the main event until its blowoff.

Nothing makes repeating cost anything. A match's rating has no freshness term, so last week's card is usually this week's best card, for the booker and the player alike (SAMENESS-REPORT §3).

## Goals

- A feud's two wrestlers meet on the loop card now and then, not every week. On the weeks they don't meet, each wrestles someone else and **a promo between them keeps the feud going** (owner: "Meet now and then", "Promo only").
- **A repeat costs the match** (owner: "Repeat cost in rating"). A pairing that was on last week's loop card rates lower this week, and lower again each further week in a row. The same rule applies to the player and to the booker, and the booker rotates because its own estimates include the cost.
- **Targets (proposal):** repeats of last week's loop pairings fall from 70% to about 40% of the card, and from 95% to about 50% of main events. Every Version 273 band holds:
  - breakouts 0.7–1.4 a year;
  - fades 0.5–1.4 a year;
  - the opening leader still first 30–45% of years;
  - Spearman ρ, week 1 to 52, 0.6–0.8;
  - average Star Power, attendance and gate within 5%;
  - median closing cash within 10%;
  - folds no more than 20 in 100 seeds.

## Non-goals

- Run-ins or interference (the owner chose promo only).
- Tag matches, new match types or stipulations; step 5 covers match times and stipulations.
- Big-show and tentpole cards. The rule counts and charges loop-card meetings only.
- Changing saved games. The rule is for new games only.

## Anti-goals

These would make the step a failure even if the numbers came out right:

- **A hidden cost.** The player must see the cost before booking, in the same words the result later uses (backlog 91, honest explanations).
- **A fixed rhythm**, such as "the feud meets every third week". That only swaps one predictable pattern for another.
- **Feuds dying because they rotate.** An off week must not end a feud or drain it as a week apart.
- **The booker running worse cards to dodge the cost.** If the card's rating falls more than the repeat cost should explain, the rule is wrong.

## Approaches considered

1. **A repeat cost in the match rating (chosen).** A single multiplier on the rating, which the booker's estimates and the forecasts also apply. It covers feud and filler bouts alike, it's honest, and it's the smallest engine change. Risk: the booker may settle into alternating two cards, which is still rotation.
2. **A meeting schedule for the booker.** Rejected. It changes only the booker's proposal, so the player could still repeat for free, and it adds a fixed rhythm.
3. **A repeat cost in feud heat.** Rejected. Bouts outside a feud have no heat, so the undercard, which repeats 40–55% of the time, wouldn't change.

## The rule

- **Streak.** A pair's streak is how many weeks in a row, ending last week, the pair met on the loop card. A big-show meeting neither counts toward a streak nor breaks one. *Builder's note:* `meetings` keeps one record per week, from the last night, so a big-show week overwrites that week's loop meeting. The record needs a field saying whether the pair also met on the loop that week. Without it, big-show weeks would hide repeats.
- **Cost.** A loop bout between a pair with streak n ≥ 1 has its rating multiplied by `1 − REPEAT_COST × min(n, REPEAT_CAP)`. Starting values: `REPEAT_COST` 0.10 and `REPEAT_CAP` 3, so the deepest cost is −30%. Both are tuned in the harness (see below), but **the deepest cost never goes past −30%** (owner: "Cap it at 30%"). If the main event still repeats more than the target allows at that cap, the target is missed and the report says so.
- **Fresh lift** (amendment, owner: "Balance cost and lift", 2026-12-22). A loop bout between a pair that did *not* meet on last week's loop card has its rating multiplied by `1 + FRESH_LIFT`. That covers first meetings and a feud back after a promo week. `FRESH_LIFT` starts at 0.10 and never goes past 0.10 (my call). It is tuned so the average loop bout rates within 2% of Version 273's. Why: on 100 seeds over 5 years the cost alone (0.10) cut the card's repeats to 42% but cut median cash by 30%, because most bouts still repeated and every repeat lowered the gate. Balancing the cost with a lift keeps the average card where it was and widens the gap between a repeat and a fresh bout.
- **Exemptions.** A planned blowoff is never charged. A planned blowoff whose pair didn't meet last week gets the lift.
- **Where it applies.** The multiplier sits in the rating chain beside the slot and heat factors (`match/quality.ts`). Every estimate of a loop bout uses the same function: the booker's estimated match value, `boutForecast` and the card-level crowd projection. Forecast and result therefore agree.
- **What it doesn't touch.** The crowd's draw (attendance) is unchanged except through the rating, as today. Heat and its loop spend are unchanged.
- **Heat on a promo-only week** (my call, after the builder check). Today a promo-only week counts as worked but builds less than a match week: its chapter has 0 stars, about 0.7 against about 0.94 for a 2★ match plus promo. A promo week doesn't spend heat either. Measure first. If heat at the blowoff falls below Version 273's, an off-week promo's chapter uses the pair's last loop meeting's rating in place of 0 stars. Either way an off week is never treated as a week apart: no ×0.95 decay, and the program doesn't end.
- **New games only.** The rule is gated on a world rules flag (for example `world.repeatRules: 'rotate-v1'`), set by `openingRules` wherever `starPowerRules` is set and carried through `RunRules`, `rulesOf`, saves and rebuilds as `starPowerRules` is. Worlds without the flag rate exactly as today, and their state hash is unchanged.

## The booker

- **It rotates on its own estimates.** With the cost in its estimated match value, the greedy booker prefers a fresher pairing for the filler spots whenever the repeat costs more than the gap between the two pairings.
- **Splitting a feud is a value comparison, not a schedule** (my call, after the builder check). Today running programs go on the card before any value comparison, so a cost in the estimate alone would never split a feud. Each week, for each running feud not due its blowoff, the booker compares two options on its own estimates, repeat cost included:
  - **meet:** the feud's bout, plus the bout it displaces;
  - **split:** the feud's promo, plus each side's best bout against a fresh opponent.

  It takes the larger. The feud's heat and premise count as they already do in the feud bout's value, and the existing ×1.5 program weighting in the order stays. There is no "always split after n weeks" rule. The comparison covers every feud the booker runs. A feud the owner scripted in the feud planner follows the script; where the script leaves a week open, the comparison decides.
- **A feud's off week.** When a running feud's pair isn't booked against each other on the loop card:
  - the feud keeps its promo (the booker already gives each building program one segment);
  - each side wrestles someone else, and the booker prefers an opponent of the opposite alignment whom they didn't face last week;
  - the feud must not be dropped, nor counted as "unbooked" toward ending it, because of an off week that has its promo. The builder checks the `program.unbooked` counter and the keep/drop step against this.
- **Blowoffs** are booked as now. The exemption means a blowoff is never pushed away by the cost.
- **Promo weeks are feud weeks** (my call). A promo-only week still advances `program.weeks`, as it does today, so blowoff timing and staleness past `MAX_RUN` keep their meaning. So that a blowoff never comes after almost no matches, a feud needs at least `BLOWOFF_MIN_MEETINGS` (starting value 2) loop meetings before its blowoff. Premise weeks (D178) keep their current reading of a no-match week.

## What the player sees

- **The lift** (amendment, my call). A fresh bout shows its lift only in its forecast line, for example "Fresh match · +8%". The matchups table doesn't tag fresh pairings, because most bouts would carry one.
- **Before booking.** A loop bout whose pair met last week carries a short note wherever the pairing is chosen or reviewed: the matchups table, the bout editor's warnings (as advice, never blocking) and the running order. The note says how many weeks in a row and the cost, for example "Met last week · −10%" and "Met three weeks running · −30%". The forecast already includes the cost.
- **After the show.** When the cost applied to a featured bout, the result's explanation says so in one line in the same words, for example "The crowd saw them last week too."
- **The booker's reasons.** When the booker gives a feud an off week, its reason for the bout says why, for example "Reyes and Cole met last week; the feud gets a promo tonight."
- **Easy** shows the cost as a figure. **Hard** shows the note without the figure, following the existing difficulty rules for numbers.

## Measuring it

The sameness harness (`packages/cli/src/sameness-harness.ts`) gains a `rotate` mode, set on top of the Version 273 world. It reports:

- the repeat share of last week's loop pairings, overall and by slot;
- how many consecutive weeks the main event pairing holds;
- feud weeks in which the pair met, and feud weeks with only a promo;
- every Version 273 band listed under Goals;
- for feuds, the heat at the blowoff, which should not fall.

- the average loop bout rating, which should stay within 2% of Version 273's (amendment).

Run it on 100 seeds over 5 years, then check again on seeds 101–200. Tune `REPEAT_COST` and `REPEAT_CAP` inside the bands, with `REPEAT_COST × REPEAT_CAP` ≤ 0.30. If the targets and the bands conflict, the bands win and the report says so plainly (as in step 3). The results go in a new SAMENESS-REPORT section.

## Left to the builder

- The exact rating hook, and the plumbing that lets the estimate functions read the streak.
- Exact wording of the notes and the result line, within the house style.
- Where the rules flag lives and how saves carry it, following `starPowerRules`.
- Browser checks from 760:
  - the note on the matchups table and in the editor;
  - the forecast including the cost;
  - an off-week promo in the booker's proposal;
  - an old save rating as before.
- The engine minor version bump and its note.
