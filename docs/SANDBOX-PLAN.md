# Sandbox: a year from scratch (plan, D135 draft)

A second scenario beside Road to December: an open-world year. The player drafts a roster in January for a fresh territory and runs all 52 weeks. Every feud is built from scratch in the feud planner (D134). At year end there is a review with a scorecard, and the player can continue into the next year. There is no win or loss; folding ends the run.

The designer's choices (2026-12-01):
- **Start:** draft a roster in January for a fresh territory.
- **Roster:** chosen within a payroll budget.
- **Ending:** a year-end review, then continue.
- **Goals:** no win or loss, but a scorecard with personal bests.

This document is the plan for review before any code is written.

## What already exists

- **The engine runs multi-year worlds.**
  - The calendar has 52 weeks in 4-4-5 months, a big show on Saturday of each month's last week, and the tentpole every December (`calendarWeek`, `weekNights`).
  - The world model, AI and economy run 30-year careers (the calibration harness does).
  - Arrivals, departures, injuries, retirements, the talent pool, the December event budget (committed in week 40 of each year), the inbox and outside contacts all already run for any year.
- **Building a world from parts.** `createWorld(identity, territory)` builds a world from given towns, characters, wrestlers, a promotion and a talent pool. `generateWorld` is that plus generation: staff, `STARTING_ROSTER_SIZE` = 14 veterans, debut alignments from the announcer's estimates, a fast-forward of each veteran's career, ring names, relationships, contacts, then Star Power from a warm-up.
- **Everything the player needs to run a promotion week by week:**
  - the Office, Cards, refusals and broken finishes;
  - Play ahead and delegation;
  - pinned plans and the feud planner, which can start a feud between any two wrestlers;
  - scripted proposals, the plan check, the week's report, and the Books with trends;
  - saves with backups, export, import and rebuild-by-replay; difficulty levels; the tabs.
- **Speed.** Playing 11 weeks ahead takes about 0.2 s in the browser.

## What's missing

1. **A scenario abstraction in the page.** The page assumes Road to December in about 65 places:
   - the start and end weeks, the Classic countdown, "Plan December", the headliner shortlist's horizon, and the planner's end options;
   - the goals panel, the verdict and finale, the save identity (`scenarioId` is fixed), and `judgeRoadToDecember`.
2. **A roster draft.** There is no engine path to generate a larger pool and build the world from a subset.
3. **Save size over a year.**

   | Part | Now (11 played weeks plus 39 office-run weeks) | Projected after 52 played weeks |
   |---|---|---|
   | Whole save | 239 KB | about 600 KB |
   | Weekly reports | 6.5 KB a week | |
   | Decision log | 1 KB a week | |
   | World | 155 KB, of which the past prospects are 38 KB and growing | |

   Keeping the autosave, three backups and a few named saves would approach browser storage's roughly 5 MB per site.
4. **A year end** in place of the win/lose finale.
5. **A fresh territory's first weeks.** With no books yet, the office's crowd forecast is unavailable until shows have run, and no feuds are running.

## The plan, in phases

Each phase lands on its own branch with its tests, as usual.

### S1. Scenarios in the page (no behaviour change for Road to December)

- **A scenario registry,** `scenarios.ts`. Each entry gives:
  - an id, title, era and art;
  - how a run starts: an engine function from the identity, and for the sandbox the picks;
  - the first played week;
  - the end of the run: a fixed week, or a year end that can be continued;
  - the goals: judged with a verdict, or a scorecard;
  - the intro text, and whether the first-week guide applies.
- **"The next Classic,"** replacing `scenario.endWeek` wherever the page means the Classic: the next tentpole week from now (week 51 of the current year). This covers the masthead countdown, the headliner panel and shortlist, the planner's end options, "Plan December", and the December budget copy.
- **The save identity** carries the scenario id. `checkSave` and `saveInfo` accept any registered scenario. A Road to December save is unchanged: its id and data are as they are today.
- **Test:** the whole browser suite passes unchanged.

### S2. The draft in the engine

- **New engine functions**, which leave `generateWorld`'s default path, and so every Road to December world, byte-for-byte the same:
  - `generateDraftPool(identity, c, size)`: staff and `size` veterans (proposal: 28, twice the starting roster). Generated exactly as `generateWorld` does through alignment, fast-forward and ring names, from the same streams. Star Power comes from the warm-up, measured once on the pool's top 14 by card rank, so it doesn't depend on the picks.
  - `createDraftWorld(identity, pool, picks, c)`: the picked wrestlers on the roster; the rest in the talent pool as free agents, arrived at week 0. Then relationships, contacts and estimates as `generateWorld` builds them. Picks are validated: unique, from the pool, within the roster bounds and the budget.
- **Roster bounds.** At least `ROSTER_FLOOR` (10), so the weekly cards fill with cover, and at most 18 (proposal).
- **The budget,** a new rule, because the simulation has no salaries: wrestlers are paid a flat retainer ($75 a week before Negotiation) plus a share of each night's gate (51% at the normal payoff dial), split by position and Star Power.
  - **Proposal:** each wrestler's *expected weekly cost* is the retainer plus his expected gate share at a typical territory gate, by his Star Power share of a full roster. The payroll cap is a fixed sum (to be calibrated) that buys roughly the generated territory's usual roster, so taking every star means a thin card.
  - It's shown in dollars as an estimate, never as the engine's own number. The draft doesn't touch the economy itself.
  - **Alternatives:** an abstract points budget by card-rank tier, or a one-off signing fee taken from starting cash. The fee is real money, but it changes the economy and needs calibrating.
- **Determinism.** Rebuild-by-replay needs the picks: they're stored in the save's scenario state with the seed, so a sandbox run can be regenerated and replayed like Road to December.
- **Engine version:** 0.18.0, for the new API. Road to December worlds are unchanged, and its saves stay loadable.
- **Unit tests:**
  - the pool is deterministic per seed;
  - the picks only partition it;
  - Star Power doesn't depend on the picks;
  - a draft world is valid (`createWorld` invariants, at least one legal card), and its free agents behave as ordinary pool entries.
- **A harness check for balance:**
  - **The draft:** the booker drafts by card rank within the cap.
  - **The year:** the office then runs 52 weeks on 50 seeds.
  - **Reported:** the fold rate, the end-of-year cash, Prestige, and the best match.
  - **Purpose:** to catch a fresh territory folding too often from $100,000 starting cash with no history.

### S3. Setting up a sandbox

- **On New Game:** "Sandbox · a year from scratch" beside Road to December, with the territory and difficulty as now.
- **The draft screen,** a full-width view:
  - the pool as a sortable table like the Talent screen: ring name, side, age, the office's ring, talk and look estimates, Star Power, record, and expected weekly cost;
  - a **payroll meter** (committed against the cap) and a **roster count** (needs 10 to 18);
  - **"Booker's picks",** which fills a sensible roster within the cap, and **"Clear"**;
  - **Start the year,** enabled once the picks are valid.
  - Hard hides the estimates' numbers, as the Talent screen does.
- **The first week:** January, week 1, with the takeover intro rewritten for a new promotion. The first-week guide runs as now. The office's first price has no books behind it, and the copy says so ("the office has no crowds to go on yet"). The Feuds tab opens on the planner, with no running feuds.

### S4. The year end, and continuing

- **After week 52's shows,** a year-end review in place of the finale:
  - **The scorecard:** cash against the start, Prestige, the year's best match by official rating, the biggest crowd, the Classic's house and its main event, feuds blown off, and plans kept or missed.
  - **The highlights:** the 12 big shows' main events.
  - **Personal bests** per difficulty, kept in their own storage key, and marked when beaten.
- **Continue into year 2:** the run's end moves 52 weeks on and the page carries on. The December budget, the Classic and the planner all work from "the next Classic".
- **End here:** keeps the save and returns to the title.
- **Folding** ends the run with the review: "the promotion went out of business in week N".

### S5. Saves over a long run

- **Compact old reports.**
  - **Kept in full:** the last 8 weeks' reports.
  - **Older weeks:** become summaries, with the headline, the decision lines, the gate, crowd and net per night, plans settled, and the main events.
  - **What doesn't change:** the Books, the trends and the year-end review read the summaries; the log and the world are untouched, so rebuild-by-replay still works.
- **A size budget,** tested: a 52-week sandbox save under 400 KB.
  - **Year two:** a second year adds roughly another 150 KB, so that's tested too.
  - **Over budget:** the storage warning offers Export, as it does now.
- **Compression** (`CompressionStream` is asynchronous; a small LZ library is synchronous) only if compaction isn't enough. It's not planned.

### S6. Polish and tests

- **Copy and layout** for a fresh territory: no books, no feuds, no history in Last week.
- **Phone layouts** for the draft and the year-end review.
- **Browser checks:**
  - a draft within and over the cap, and Booker's picks;
  - the first week;
  - laying out a feud from scratch and running it to a big show's blowoff;
  - Play ahead to week 52;
  - the year-end review, then Continue, then week 53 opening on the Office;
  - a 52-week save under the size budget;
  - a sandbox save's rebuild by replay;
  - Road to December's whole suite unchanged.

## Questions for review

1. **The draft budget.** Is an expected-weekly-cost cap the right constraint, given that pay is a retainer plus a gate share? Or would a points budget or a signing fee from cash serve the game better? How should the cap be calibrated?
2. **Pool and roster sizes.** A pool of 28 and a roster of 10 to 18: enough choice, enough cover?
3. **The engine API.** Separate `generateDraftPool` and `createDraftWorld` (default generation untouched), or a `generateWorld` option? And is Star Power measured on the pool's top 14 right?
4. **A fresh territory's economy.** Starting cash of $100,000 with no books, no feuds and a drafted roster: is the S2 harness check (fold rate, cash and Prestige over 52 weeks on 50 seeds) the right gate before shipping? What threshold?
5. **The year end.** Is extending the run's end on Continue sound, given the saves, the log, the backups and rebuild-by-replay over several years?
6. **Save compaction.** Is summarising reports older than 8 weeks safe for everything that reads them (Books, trends, review, decision lines, Inbox links)? What else should be bounded?
7. **Scope.** Is anything here unnecessary for a first open-world demo? Is anything essential missing, such as rival promotions (the territory era has none), staff changes, or a promotion name?
8. **Sequencing.** S1 → S2 → S3 → S4 → S5 → S6: is there a safer order? For example, compaction (S5) before the year end (S4)?
