# Sandbox: a year from scratch (plan, D135; revised after Codex's review)

**Status (2026-12-01): built.** H (I152), S1 (I153), S2 (I154), S3 (I155), S4 (I156) and S5 (I157) are on `main`. What follows is the plan as written; the DECISIONS entries record what was built and where it differs.

A second scenario beside Road to December: an open-world year.
- The player drafts a roster in January for a fresh territory and runs all 52 weeks.
- Feuds start organically, as the engine starts them whenever a pair works together. The player can also lay any feud out in the planner (D134).
- At year end there's a review with a scorecard, and the player can continue into the next year. There is no win or loss; folding ends the run.

**The designer's choices** (2026-12-01):
- a January draft;
- an opening budget;
- a year-end review, then continue;
- a scorecard, not a win condition.

After Codex's review: the budget is an **opening allowance** that also covers early signings, and the review compares each year **with the promotion's previous year**. Personal bests across saves come later.

**Codex's verdict** (on `3b3a999`): build with changes. It asked for three things before the full draft screen:
1. define what the allowance actually buys;
2. make scripted feuds recover when a beat slips;
3. make the year end a saved checkpoint that replay can cross.

All three are in this plan.

## What already exists

- **The engine:**
  - 52-week years in 4-4-5 months, a big show on Saturday of each month's fourth week, and the tentpole every December. The first Classic is week 51, the year closes after week 52's loop, and the next Classic is absolute week 103.
  - Annual accounting: the year's profit and Prestige.
  - Arrivals, departures, injuries, retirements, the talent pool, the December event budget, the inbox and outside contacts, for any year.
- **Building a world:** `createWorld(identity, territory)` builds a world from parts. `generateWorld` adds generation and the Star Power warm-up.
- **The game page:**
  - the week's decisions, Play ahead, delegation, plans and the feud planner, which the booker follows;
  - saves, backups, export, import and rebuild-by-replay;
  - difficulty levels and the tabs.
- **Speed:** playing 11 weeks takes 0.2 s.
- **Codex's baseline:** 50 stock starts at week 0, the office playing a year, gave 0 folds. Ending cash had a median of $136,141 and a 10th percentile of $74,976. Median Prestige was 736.

## What's missing, and what Codex found

1. **The page assumes Road to December** in about 65 places: the start, the end, the Classic, the goals, the finale, the save identity and the replay.
2. **No draft.** There's also no rule for what a budget buys: pay is a $75 retainer plus a share of the gate (51% at the normal dial). That share is split among whoever works, so it isn't a commitment the draft can price.
3. **A live bug in D134** (also in Road to December): a script that slips can make the booker's own card illegal.
   - `scriptedProposal` marks the script's last week as the blowoff by date, even after the pair missed a week and their feud restarted short of 4 weeks. The engine rejects that card, and Delegate and Play ahead consume it.
   - Unpinning a script's plan leaves the script booking future weeks.
   - A headliner script doesn't reserve the main-event slot.
4. **A cold start:** at week 0, before the Office is confirmed, the booker's view has no wrestlers and no pairs (it fills to 14 wrestlers and 91 pairs after). The planner also puts the hall's capacity in the Crowd column when there's no estimate.
5. **The year end:** the replay stops at a verdict and sets the live finale screen. Extending the run's end on Continue would tie the replay, the next Classic and the screen to one field.
6. **Save growth.** Codex's probe, with 8 full weeks kept and older weeks as main-event summaries:

   | After | One save |
   |---|---|
   | Year 1 | 324–343 KB |
   | Year 2 | 530–533 KB |
   | Year 5 | 1.12–1.16 MB |
   | Year 10 | 2.07–2.17 MB |

   Four copies near 4.7 MB by year 5. The world, the decision log and the plans grow too. Past prospects' names also guide future name generation, so they can't simply be pruned.
7. **The Books' occupancy chart** fits about 26 weeks.
8. **Pacing.** Fifty-two weeks of similar decisions would dilute what works in Road to December. A naive January run of the December shortlist search evaluates about 200,000 pair-weeks for an 18-wrestler roster.

## Decisions (D135)

- **The opening allowance.**
  - **Tier charges:** every candidate has a tier, *star*, *regular* or *prospect*, by card rank across the whole pool. Each tier has a fixed charge against the allowance. Charges are shown on every level, Hard included, because they decide whether a pick is legal.
  - **Running costs:** shown separately, as an estimate: the retainer per wrestler plus the gate share as the whole roster's split.
  - **Early signings:** for the first 8 weeks, a signing draws on what's left of the allowance. After that the normal one-a-week rule applies. This closes the "draft cheap, sign a star in week 1" bypass.
  - **Calibration:** "Booker's picks" always finds a legal, balanced roster of 12–14. A star-heavy roster and a depth-first roster are both possible.
- **Roster size:** 14 recommended, 12 a lean start, 10 a deliberate risk. With 10 there's no bench: three unavailable leaves fewer than the 8 a four-bout card needs. The draft warns about thin cover and a heavily one-sided roster. The maximum is 18.
- **Feuds "from scratch":** the year starts with no feuds running. Feuds start as the engine starts them (a pair working together), and the planner lets the player author any of them. A script isn't required for a feud.
- **The year end** is a saved checkpoint, not an extended end week (details in S1 and S4).
- **Year-over-year scorecard** first; personal bests across saves later.
- **Deferred:** rival promotions, staff changes, naming the promotion, and cross-save personal bests. "Fresh territory" means fresh talent and staff: the towns and the promotion's profile stay as generated.

## The plan, in order

The order follows Codex's advice: test the expensive assumptions while the screens are still cheap to change.

### H. Fix script slips now (D134; also Road to December)

- **States:** scripts get explicit states, *active*, *paused*, *missed* and *completed*.
- **Before proposing a blowoff,** `scriptedProposal` checks current eligibility: a running feud built `BLOWOFF_MIN_WEEKS`. When it isn't eligible, it doesn't propose the blowoff. The planner and the plans strip offer **Reschedule**, which moves the end to the next show it can reach, or **Run it without the blowoff**.
- **A missed week** (the pair not booked, or the feud ended apart) marks the script *missed* and stops it booking future weeks until the player reschedules or removes it.
- **One thing:** a script and its End plan are one. Unpinning the plan removes the script, and removing the script removes the plan.
- **A headliner script** reserves the main-event slot.
- **Tests:**
  - a unit test of a slipped script;
  - a browser check where a missed week leads to *missed*, then Reschedule, and Delegate never submits an illegal card.

### S1. Scenarios, the save identity and the year-end checkpoint (no behaviour change for Road to December)

- **A scenario registry,** `scenarios.ts`: the id, title and art; how a run starts; the first played week; its goals (a verdict, or a year scorecard); the intro; and the guide.
- **Event dates from the calendar,** never from `scenario.endWeek`:
  - "the next Classic" is the next tentpole week from now;
  - "the year's end" is week 52 of the current year.
  
  This covers the countdown, the headliner panel, the planner's ends and the December budget copy.
- **The save identity** carries the scenario id.
  - **Compatibility:** `checkSave` and `saveInfo` accept any registered scenario. The validator accepts saves from an engine version on a declared compatibility list. A new API that changes no behaviour (0.18.0) doesn't send Road to December saves down the rebuild path.
  - **A fixture:** a real 0.17.1 Road to December save, with a card half built, loads unchanged.
- **The year-end checkpoint:**
  - **What it saves:** `review: { year, …facts }` with `lastReviewedYear`. Annual facts are recorded as they happen, so they never have to be reconstructed: the best match (any slot), the biggest crowd, the Classic's house and main event, feuds blown off, plans kept and missed, the cash and the Prestige. The engine's annual profit and Prestige are reused.
  - **Plans:** plan outcomes are saved when each week commits, because a pin the player later replaced or removed can't be rebuilt from the log.
  - **Replay:** rebuild-by-replay crosses year ends and restores the saved review screen, without setting the live screen mid-replay.
- **The archive shape:** a distinct summary type for weeks older than the last 8 (S3). It's defined now so S1's saves are forward-compatible.
- **Labels:** save rows and file names read "Year N · Week N".
- **Test:** the whole browser suite passes unchanged.

### S2. The draft in the engine, and the balance harness

- **Engine functions:**
  - `generateDraftPool(identity, c, 28)` generates staff and 28 candidates, as `generateWorld` does, from the same streams.
    - **Frozen before any pick:** each candidate's ID, name, grades and Star Power.
    - **Star Power:** ranked across the whole pool. The warm-up's reference is a fixed 14: compare the top 14 with a balanced 14, so a strong reference doesn't inflate the whole class.
  - `createDraftWorld(identity, pool, picks, c)` validates and canonicalises the picks, puts the rest in the talent pool, and builds relationships, contacts and estimates.
    - **The cold start:** it initialises the booker's estimates and neutral pair relationships, so the booker's view is full before the first tick.
    - **The undrafted class:** it doesn't all expire together at `UNSIGNED_WEEKS`. Their leaving is staggered over the first months, to be checked against the pool's rules.
  - **`generateWorld`'s default path is unchanged,** so every Road to December world stays byte-for-byte the same.
- **The save** keeps the picks, plus the pool generator's version and fingerprint (or a validated snapshot of the starting world). A seed and pick IDs alone could name different people after a generator change.
- **Unit tests:**
  - the pool is deterministic;
  - the picks only partition it;
  - Star Power is independent of the picks;
  - a draft world is valid and its booker's view is full at week 0;
  - the undrafted class leaves on schedule.
- **The harness,** with the office drafting (Booker's picks, a star-heavy draft, a depth-first draft and a weak one) and running 52 weeks.
  - **Seeds:** 50 for fast checks; 200 or more held-out seeds across the owner archetypes for release calibration.
  - **Provisional gates for Booker's picks:**

    | Measure | Gate |
    |---|---|
    | Folds | at most 2% |
    | Median closing cash | at least $100,000 |
    | 10th percentile of the lowest in-season cash | at least $25,000 |
    | Median Prestige | at least 90% of the paired stock run |

  - **Also tracked:** emergency cards, and January losses.
  - **The target:** a forgiving recommended start, and a recoverable bad one.
  - **Starting cash** stays $100,000 for the prototype.

### S3. A thin slice: week 1 to week 53 on a fixed legal draft

Built before any polished draft screen, to prove the expensive parts.
- **The setup:** "Sandbox · a year from scratch" on New Game, with Booker's picks as the only draft for now.
- **January:**
  - **The guide:** a short sandbox version, "the office has no crowds to go on yet".
  - **The planner:** "No estimate yet" in place of a crowd it can't forecast; centred on the first big shows.
  - **The first showcase** is week 4.
  - **The earliest payoff** for a feud started in week 1 is week 8. The calendar's big show is the fourth week of the month, so it can come before a five-week month ends.
- **The December shortlist search** is deferred until the player opens the December plan, or the season reaches October.
- **Rhythm:**
  - **Play to the next big show,** pausing for any choice that threatens a plan, the roster or the cash runway.
  - **The week's head** shows the last show's consequence and the next thing that needs a decision.
- **Compact reports:**
  - **Kept in full:** the last 8 weeks.
  - **Older weeks** keep every bout's result line, not only main events, so the year's best match can be a January undercard. They also keep the nights' gate, crowd and net, the decisions, and the plans.
  - **Small indexes** keep the histories the page promises: a wrestler's last appearances and a pair's last meeting.
  - **Links:** bookmarks and evidence links open the archived summary when the full detail has aged out.
  - **Books:** a recent-weeks chart and an annual view.
- **The year end:**
  - **The review screen** compares the year with the previous one.
  - **Continue** acknowledges the review and opens week 53's Office.
  - **Play through year end** is its own action. Playing *to* a week stops before its shows.
- **Tests:**
  - week 1 to the first blowoff, then the review, then week 53;
  - 103, 104, the review, 105;
  - reload, export, import and replay across the boundary;
  - a fold in a partial year;
  - the whole save set measured at years 1, 2, 5 and 10, with cold-load and replay times.
  - **Size budgets:** 400 KB for one save at year 1. The whole set's budget is set from the measurements.

### S4. The draft screen and phone layouts

- **The pool** as a sortable table, with tier charges.
- **Meters:** the allowance meter, the running-cost estimate and the roster count.
- **Warnings:** thin cover and a one-sided roster.
- **Buttons:** Booker's picks, Clear, and Start the year.
- **Phone layouts** for the draft and the year-end review.

### S5. Polish

Copy for a fresh territory, the Inbox and Books over a long run, and the browser checks for everything above. Road to December's whole suite passes unchanged throughout.
