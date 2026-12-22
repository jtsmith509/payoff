# Star Power as a random walk: uneven wins and crowd reactions

**Status:** Approach chosen by the owner on 2026-12-22 ("Build uneven wins and crowd reactions"). Backlog 123, step 1 of six. The measurements are in [`docs/SAMENESS-REPORT.md`](../../SAMENESS-REPORT.md).

## Why

The owner's playtest found that play feels mechanical, symmetrical and predictable: "pulling a series of established levers rather than managing a dynamic simulation". On Star Power they said: "I'm not sure why a loss affects one wrestler an equal amount as a win helps the other", and they want "a bit more of a random walk". They named the missing stories: no breakout star, and no one-sided feud carried by a wily veteran.

The measurements cover 100 sandbox seeds over 5 years, with the AI booker:
- **The order hardly changes.** The Star Power rank correlation from week 1 to week 52 is **0.93**.
- **Breakouts are rare.** A wrestler goes from the bottom half to the top 3 about **0.12** times a year (once every 8 years), and fades from the top 3 to the bottom half **0.01** times. The week-1 #1 is still #1 at week 52 in **61%** of years.
- **Only beating someone reorders the ladder.** Who rises or falls is **71%** explained by the zero-sum win/loss transfer and **29%** by decay. Performance gain explains **about 0%**, because it scales the same way for everyone.
- **Veterans can only lift a kid by losing their own Star Power.** In feuds between a veteran and a weaker opponent, the veteran ends lower **86%** of the time. He makes the kid while holding his ground in **2%** of feuds.

## The target ("Lively", chosen by the owner)

In a typical promotion's year:
- about **one breakout**: bottom half to the top 3 within the year;
- about **one veteran fading**: a wrestler in the top 3 at the start of the year who ends it outside the top third of the roster *(my call: the report's strict top-3-to-bottom-half measure is kept as a second column, but the target is on this one; a veteran sliding from #2 to #8 reads as a fade to a player)*;
- **#1 holds on about a third of the time**.

The ladder still means something. My proposed band for the rank correlation is **0.6–0.8**: enough movement for a story each year, but no reshuffle every month.

**The owner's rule on reasons:** "Some can be luck, but usually show a reason." Most big swings say what caused them; a minority are written as luck ("nobody can say why, but…").

## Goals

1. Hit the Lively target, measured with the same harness as the report.
2. What happens in the ring decides who rises. The crowd's reaction to a wrestler's work becomes a real share of Star Power movement, not about 0%.
3. Wins and losses stop being mirror images:
   - a wrestler who loses well loses little;
   - a squash costs the loser more and earns the winner little;
   - an upset earns the winner a lot.
4. A wily veteran who loses well to a kid can make him without falling down the ladder.
5. Every big swing the player sees comes with a reason. A minority are written as luck.

## Non-goals

These are later steps of backlog 123 and stay out of this release:
- nights with a long tail of star ratings (step 2);
- feud design and one-sided feuds as a booking choice (step 3);
- the build-and-rotate loop (step 4);
- match times and stipulations (step 5);
- the history views (step 6).

Also out of scope: no change to pay, the economy, titles or the AI booker's strategy, beyond reading the new rules' expected values.

## Anti-goals (a failure even if it works)

- **Swings that ignore booking.** The player's choices must still be what mostly moves Star Power. Luck tilts the odds; it doesn't decide.
- **A meaningless ladder.** If #1 changes every few weeks, the top of the card stops meaning anything.
- **Big unexplained moves** shown with no reason, or with a made-up one. Every reason must name something that actually happened that week, or be openly written as luck.
- **Star Power inflation or deflation** that throws off attendance, pay asks, closing cash or folds. The roster's average Star Power should stay where it is today.
- **Changes to existing saves or written storylines,** or a rebuilt save that doesn't match.

## Approaches considered

- **A. Uneven wins and losses, plus each wrestler's crowd reaction (chosen).** Separate the winner's gain from the loser's loss. Every match also draws a crowd reaction for each wrestler; a big one adds lasting Star Power, writes its own reason and briefly raises the odds of another. Reasons come from real nights. It changes the heart of the weekly simulation.
- **B. A hidden hot-or-cold streak** that drifts weekly and multiplies gains and losses. It's the easiest to tune, but the state is invisible and reasons can feel pasted on.
- **C. Career events** such as a newspaper profile or a hometown night. Always explained, but it feels like drawing cards, matches matter no more, and the transfer stays zero-sum.

## The design

### 1. Uneven wins and losses

Today `winTransfer` (`packages/engine/src/sim/transfer.ts`) moves one amount T from the loser to the winner. Replace it with two amounts computed from the same inputs, plus how the match went.

- **The winner's gain** starts from today's T and is scaled up by the surprise:
  - a win over someone with more Star Power earns more;
  - a win over someone far below earns less (a squash);
  - the match's quality relative to its forecast (its actual stars against the booker's forecast) adds a little.
- **The loser's loss** is T times a share that depends on how he lost:
  - **lost well** (his performance in the match was high, or the match beat its forecast): a small share;
  - **squashed** (a big gap in performance, a short match or a weak night): today's full share, or a little more;
  - a dirty finish, DQ or no contest keeps today's reduced transfer factors on both sides.
- The existing modifiers (blowoff payoff, signature move, falls sweep, `WIN_BONUS`) keep working on the winner's side.

Because gains and losses no longer cancel, the total Star Power in the promotion can drift. Retune decay so the roster's average Star Power over a year stays within ±5% of today's (see Calibration).

### 2. Crowd reactions

**The draw.** After each match resolves, each wrestler gets a crowd reaction r. It comes from a new keyed stream, `crowd_reaction`, seeded by the match's stable id and the wrestler's id, so reloads and rebuilds give the same draw.
- r multiplies that wrestler's performance gain (`starPowerGain`). Most draws sit near 1.
- The tail is long on the upside: roughly the top 3% of draws are a **big reaction**.
- A thinner tail on the downside: the crowd went flat or turned on him (a **cold reaction**).

**What a big reaction is worth** *(my call, after the builder check)*. Multiplying the night's gain is not enough on its own: that gain is small for an undercard wrestler (about 2 points a week against a median Star Power of 267), so no multiple of it can lift him into the top 3. A big reaction therefore also adds a lump that **closes a share of the gap between his Star Power and the roster's #1**, whatever his slot. One big night is a real step; two or three in a hot run make a breakout. The lump can never take him past the #1, and it does nothing for the #1 himself, who has nowhere to climb. A cold reaction takes a matching share of his own Star Power, not of a gap. The builder sets both shares within the targets.

**What moves the odds.** All of these shift the reaction's centre a little, without fixing its outcome:
- his Persona and Storytelling;
- the card slot;
- his home town or a town that remembers him;
- an underdog or upset win;
- a signature-move finish;
- the match beating its forecast;
- being fresh or overexposed.

**A hot run.** A big reaction leaves a short-lived "the crowd is with him" mark. It raises his odds of another big reaction for about 4–6 weeks, then fades. Two or three in a run is how a breakout happens. A flat or hostile reaction leaves a matching cold mark.

**Fades.** Veterans fade through cold marks, age and decay. A veteran who keeps losing badly, or whose act is stale, draws cold reactions more often. A veteran who loses well keeps his standing (section 1), which is what lets him carry a kid.

**The AI and forecasts.** The booker, the office and every forecast use the expected reaction (1, plus the shifts above). They never see the draw before the match.

### 3. Reasons the player sees

When a reaction is big, or a wrestler's Star Power moves sharply over a few weeks, the game writes one line naming the cause. Causes are picked from what actually happened, in priority order:
1. a classic match (beat its forecast by a lot);
2. an upset win over a bigger star;
3. a hometown night;
4. a signature-move finish;
5. a comeback after an injury or time away;
6. a run of wins;
7. overexposure, a stale act or a losing run (for cold swings).

If none applies, the line is written as luck: "Nobody can say why, but Cedar Falls took to him."

On average, about one big swing in five should read as luck. That share is tunable, but it must never be zero or the majority.

**Where the line appears:**
- **The week's results:** under the match it came from, at most two such lines a week, biggest first.
- **The Talent File:** a short "Lately" line for the current run ("Caught fire: three big nights since Week 14, starting with the upset of Slade"). This also starts on step 6's history.
- **The Roster:** a small up or down mark beside Star Power while a hot or cold mark is active.

Follow the house copy rules: facts in the interface, judgment in voices. Stan may say it where he already comments on wrestlers.

### 4. Versioning, saves and scope

- **Opt in per world.** A new rules flag on the world, beside the existing finishes and promos flags, e.g. `starPowerRules: 'walk-v1'`. When it's missing, the world runs today's rules exactly.
- **New sandbox and Promotion Mode games** get the flag. *Release owner's call:* the written storylines keep today's rules in this release, so their goals and win rates don't move. Retuning them is a separate later release.
- **Existing saves** load unchanged. A forced rebuild of a new-rules career must match the original world, events and ledgers exactly.
- **Engine version bump.** Constants for the new rules go in the constants schema with descriptions, as calibrated values.

### 5. Calibration

Bring the report's measures into the repo as a harness, `packages/cli/src/sameness-harness.ts`, with the same seeds (1–100), 5 years, the same world setup, and the same definitions of breakout, fade, rank correlation and the source split.

**Targets on the new rules:**
- breakouts about 1 per seed-year (a band of 0.7–1.4);
- fades about 1 per seed-year (0.5–1.4);
- #1 at week 52 is the week-1 #1 in 25–45% of seed-years;
- rank correlation week 1 to 52 between 0.6 and 0.8;
- the crowd reaction and performance together explain at least as much of the rank change as the transfer;
- in veteran feuds where the veteran loses well, he ends within 10% of where he began in at least a quarter of them.

**Booking still decides** *(my call: this turns the first anti-goal into a measure)*:
- the random part of the reaction (the draw minus its expected value) explains no more than **35%** of rank change; the transfer, the performance gain and the expected reaction explain the rest;
- wrestlers the booker puts in the top two slots for at least half their bouts break out at least **twice as often** per wrestler as the rest.

**If the targets and the guard rails can't all be met** *(my call)*: the Lively targets come first, because they are what the owner asked for. The guard rails may loosen to ±10% on average Star Power, attendance and gate and ±15% on closing cash, but folds may never rise. If the targets still can't be met inside that, stop at the harness and report the best result and what blocked it; don't widen the scope (no pay changes).

**Guard rails, held near today's values:**
- the roster's average Star Power (±5%);
- average attendance and gate (±5%);
- median closing cash (±10%);
- folds: no more than today;
- title changes, departures and the share of underpay pulls: no large shifts, reported.

Report the before and after side by side in `docs/SAMENESS-REPORT.md`.

### 6. Checks and tests

- **Unit tests:**
  - the split transfer: a good loss loses less than a squash; an upset gains more than a squash win; dirty, DQ and no-contest factors are kept;
  - the reaction draw is stable for a fixed match and wrestler id across a JSON round trip;
  - the hot and cold marks rise and fade on schedule;
  - reason selection picks the highest-priority true cause, or luck;
  - with the flag missing, Star Power matches today bit for bit on a fixed seed.
- **Rebuild test:** a career on the new rules rebuilds identically.
- **Browser checks** (numbers reserved by the release owner):
  - a reason line under a match after a big reaction;
  - at most two lines a week;
  - the Talent File's "Lately" line;
  - the Roster mark;
  - an old save shows none of them;
  - a storyline start is unchanged.

## Left to the builder

- The exact distribution for r and its tails, and the constants, within the targets above.
- The exact surprise and lost-well formulas, within section 1's shape.
- How the hot and cold marks are stored, as long as they are saved state that rebuilds exactly.
- The wording of reason lines, within the copy rules and the luck share.
- Whether segments (promos) also draw a smaller reaction. Leave them unchanged unless the targets need it.

## Release

- A Codex build on its own branch, stopping after the harness meets the targets for the release owner's review, then again when done.
- The decision entry, Version and browser check numbers are reserved by the release owner on main.
- The owner plays a new sandbox career on the preview before it ships.
