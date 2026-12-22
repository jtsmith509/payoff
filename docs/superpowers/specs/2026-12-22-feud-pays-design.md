# A feud that draws pays both sides: the star puts the challenger over

> **Parked** (the owner, 2026-12-22). Tasks 1–4 are built on `build/feud-pays`; inside the bands the pay was too small to change play. See SAMENESS-REPORT, "Step 3, parked". Version 277 and I410 are free again.

**Status:** Approved by the owner on 2026-12-22 ("Approve the design"). Builder check done. Backlog 123, sameness step 3 of six ("one-sided feuds"). The owner chose on 2026-12-22: "Star puts the challenger over", then "Feud pays each week it draws". Planned as Version 277, I410, browser checks from 760.

## Why

The sameness study ([`docs/SAMENESS-REPORT.md`](../../SAMENESS-REPORT.md) §4 and "As built") and the engine audit ([`docs/ENGINE-AUDIT.md`](../../ENGINE-AUDIT.md)) found that a feud mostly moves Star Power from one side to the other:

- Two thirds of feuds end with one side up and one down. A third leave both better off.
- When a veteran works a younger opponent, 70% of what the younger one gains is the veteran's own Star Power. After Version 273 the veteran still ends lower 85% of the time.
- A bottom-half wrestler who beats the same opening top-three rival in three or more weeks finishes the year in the top three 14.3% of the time (201 of 1,404). The study's target is 40%.
- A win moves Star Power about six times as much as a better match does, and a better match spends the feud's heat.

The owner wants a feud that draws to make the challenger without breaking the star: the star puts the challenger over and keeps most of their standing. While Star Power only changes hands between the two, those two goals pull against each other. So a feud that draws has to create new Star Power.

## What the player sees

- On the **Feuds** tab, each running feud shows both wrestlers' Star Power since the feud began, and a line for the week: "The feud drew about 1,900 people this week. Cole took 140 Star Power from it, Reyes 60."
- When a challenger has won the feud's meetings in two weeks against a top-three star, the booker bills the feud in the main event and plans the blowoff for the challenger. His reason says so: "Cole has had Reyes's number for two weeks. Cole goes over at the blowoff."
- At the blowoff the Courier says what the feud did for both: "The feud made Cole. Reyes ends it about where he began." The line is chosen from the actual change in both wrestlers' Star Power over the feud.
- Nothing changes in a career started before this version.

## Goals

1. A feud that draws adds Star Power every week it runs, on top of today's win-and-loss transfer.
2. Most of that goes to the side winning the feud's meetings. Some goes to whoever worked well, so a star who loses well to a challenger in a hot feud loses little.
3. The blowoff pays the winner a final share sized by how much the whole feud drew.
4. The booker puts a challenger who keeps beating a top-three star into the main event and gives them the blowoff.
5. The Feuds tab and the Courier show both sides of it.

## Measured targets

Measure with the sameness harness on 100 seeds over 5 years, the same world and counting rules as Version 273 (`pnpm exec tsx packages/cli/src/sameness-harness.ts after 1-100 5`). Report each figure beside the Version 273 run.

| Measure | Version 273 | Target |
|---|---:|---|
| Top-three finish after ≥3 winning weeks against one opening top-three rival | 14.3% | ≥40% |
| Feuds ending with both sides up | 32.7% (before 273; rerun for 273) | about 50% |
| Veteran ends lower, all veteran feuds | 85.0% | ≤60% |
| Breakouts per year | 1.33 | 0.7–1.4 |
| Fades outside the top third per year | 0.61 | 0.5–1.4 |
| Opening leader still first at year end | 30.7% | 30–45% |
| Mean Spearman ρ, week 1 to 52 | 0.675 | 0.6–0.8 |
| Average Star Power per roster week | 302.90 | within 5% of 273 |
| Attendance and gate per show | 1,354.0 / $2,666.94 | within 5% of 273 |
| Median closing cash | $208,755 | within 10% of 273 |
| Folds in 100 seeds | 20 | ≤20 |

**The harness counts more than feuds.** A repeat winner counts after wins over an opening top-three wrestler in any bouts, feud or not. This design only reaches wrestlers in a feud with that star, so the 40% row may be out of reach for this step alone. The report must also give the rate for repeat winners who feuded with that rival, beside the full figure.

**The two top rows can conflict with the breakout band.** The 273 run had 1,404 qualifying repeat winners in 440 years. Forty percent of them is 562 top-three finishes, and the whole run had 585 breakouts. Reaching 40% while staying at or below 1.4 breakouts a year means nearly every breakout has to come from a feud rather than a lucky streak. The owner chose to keep the band; see "The owner's answer" below.

## Non-goals

- No change to how heat builds or spends. A better match still spends heat (engine audit finding 3; its suggestion 2 stays open).
- No change to rematches or the rotate loop (step 4).
- No change to match times or stipulations (step 5).
- No new owner decision or control. The owner still books, ends and plans feuds as today.
- No change to the walk's big and cold nights from Version 273 (the owner's answer below).

## Anti-goals

These would make it a failure even if the numbers pass:

- Every feud lifting everyone, so Star Power inflates and the order stops meaning anything.
- A feud paying in a week its pair didn't work, or a pair with no feud getting paid.
- The page claiming a feud "made" someone whose Star Power didn't move.
- A challenger promoted by the booker over the owner's own plan for the feud.
- Older saves changing when they load.

## Constraints

- **New careers only.** A world rules flag, set for new games the same way Version 273 set `starPowerRules: 'walk-v1'`. A world without it plays exactly as today, and the seed-3 compatibility test from 273 still pins the old rules.
- **The constants hash holds** for every older world. Follow the pattern of the feud rules (`packages/engine/src/rel/feuds.ts`) or 273's `WALK_` constants, whichever keeps older hashes unchanged.
- **Deterministic.** No new random draws. The pay comes from values the tick already has.
- **Settles with the week.** Pay is added in the week's Star Power step in `packages/engine/src/sim/tick.ts`, from the week's opening values, as the transfer is today.
- **Saves and replay.** Anything new the world keeps survives save, load and the decision-log rebuild.
- **The page budget** of 3 MiB holds.

## Approaches

The owner picked from these on 2026-12-22.

1. **Soften the star's loss** (dropped before the choice). Cutting what a star loses would keep their standing, but the challenger's gain is mostly that loss today, so the challenger would climb even less.
2. **The feud pays each week it draws.** Chosen. The challenger rises during the feud, which reads as a story week by week and gives the booker a reason to bill them higher before the blowoff. More parts to tune.
3. **One payout at the blowoff.** Simpler to tune, but the climb all happens in one week, it looks like today for six weeks, and a feud that ends without a blowoff pays nothing.

## How it works

### When a feud draws

"Draws" means **the fans the feud's heat brought in**, not a house above some forecast.

*My call, for the owner to check:* the earlier description said "draws above its forecast". In this engine a night's house is its demand plus a random draw, and a town keeps no record of its usual house, so "above forecast" would mostly pay for luck. The fans the feud brought are deterministic and already in the draw formula: a bout's appeal rises with the pair's heat (`matchAppeal` in `packages/engine/src/econ/draw.ts`, heat to the power 0.69).

For each night of the week the feud's bout is one of the card's three advertised bouts:

- **Lift:** the bout's appeal at the pair's heat, less its appeal at a heat of 1 (a pairing with no story).
- **Fans brought:** that night's attendance × lift ÷ the card's advertised appeal (the sum of its three advertised bouts).

The week's draw is the sum over the nights. A feud bout below the three advertised bouts brought nobody, and a week the pair didn't work pays nothing. A Saturday or a tentpole counts like any other night; its bigger house already makes it count for more.

### What it pays

The week's **pool** is a rate times the week's draw. The harness sets the rate.

- **To the winner of the week:** a share of the pool (start at 60%) goes to the side that won more of the feud's meetings that week. A drawn or even week splits it evenly.
- **For the work:** the rest is split between the two by their performance in those meetings.
- **At the blowoff:** the winner also takes a share (start at 50%) of everything the feud paid out over its run.

A feud that ends without a blowoff (dropped, lapsed, faded or someone left) pays its weekly pools and no final share.

### Keeping the order meaningful

The pool is new Star Power, so it inflates the roster unless something takes it back out. The harness tunes the rate, the shares and, if needed, the weekly decay (1.12% today) so that the average Star Power stays within 5% of the 273 run. Breakouts, fades, the leader's hold and ρ keep their bands.

### The booker

A **challenger** is the side of a feud that opened the feud below the halfway line, against a rival who opened it in the top three.

A challenger **has the star's number** once they have won the feud's meetings in at least two weeks and in more weeks than the star. A week's winner is whoever won more of the pair's meetings that week; dirty and disqualification wins count, because outside a blowoff a top-three star never loses clean (`packages/engine/src/ai/judgment.ts`), so every win before the blowoff is one of those. If the star draws level on weeks, the challenger loses it until they are ahead again. *(My call: "any two weeks" would fire in nearly every challenger feud, because the booker's build alternates winners; "two in a row" would almost never fire.)*

- **Billing.** While the challenger has the star's number, the booker ranks the feud first when ordering the card, so it is the main event. A tentpole's own rules for its main event still win.
- **The blowoff.** The booker plans the blowoff for the challenger, clean. This is a new reason beside "the side that was escaped from finally gets him" and "the better prospect goes over" (`packages/engine/src/ai/judgment.ts`).
- **The blowoff's timing doesn't change.** It still comes at a big show after the usual weeks of build. *(My call: bringing it forward is new booker behaviour. If the harness shows the final share rarely fires for challengers, report that rather than change the timing.)*
- **The owner's plan wins.** The new rule only changes what the booker picks himself. A feud the owner declared, a week script the owner laid out, a pinned plan (keep, end, protect, clean win), a locked bout or the owner's own pick for a winner all stand, as the booker's step calls already follow the owner's choices (Backlog 77). On those feuds the booker's billing and blowoff pick show as his advice only. Pinned plans live in the page (`packages/web/src/plans.ts`), so the page tells the booker about them or treats his pick as advice, whichever the existing path does. *(My call.)*
- The rule that a top-three star never loses clean outside a blowoff stays.

### The page

- **Feuds tab:** each running feud gets the two wrestlers' Star Power since it began and the week's line (draw, and each side's take). A feud that brought nobody that week says so.
- **The booker's reason** for the billing and the blowoff winner, in his voice, where his reasons already show.
- **The Courier at the blowoff:** one line about both sides, picked from their change in Star Power over the feud. It must not say a feud "made" someone who didn't gain.
- New careers only. In an older career the tab shows what it shows today.

### Docs

- I410 in `docs/DECISIONS.md`, above I409.
- Backlog 123: step 3's status and the measured figures.
- `docs/SAMENESS-REPORT.md`: a "Version 277, step 3" section with the table above, filled in.
- An INTEGRATION-PLAN row for Version 277.

## The owner's answer on the 40% target

The owner answered on 2026-12-22: "Keep one breakout a year". If feuds alone can't reach 40%, or can't reach it without breaking the breakout band:

- Breakouts stay at or below 1.4 a year.
- The big and cold nights from Version 273 stay as they are.
- The report gives the repeat-winner rate reached, both as the study counts it and for repeat winners who feuded with that rival. Missing 40% this way is an accepted result, reported plainly.

## Left to the builder

- The rate and the two shares, set with the harness against the targets.
- Whether the decay changes, and by how much.
- Where the feud's running pay total lives in the world, and its name.
- The rules flag's name and how new games turn it on.
- The exact wording of the Feuds-tab line, the booker's reasons and the Courier lines, in the house style.
- Unit tests for the lift, the pool and its split, the blowoff share, and the booker's billing and winner; the browser checks from 760.
- The engine version: the next minor when it merges.
