# Progress over time — design

Status: written 2026-12-14; approved by the owner 2026-12-14. Release 1 plan: docs/superpowers/plans/2026-12-14-progress-r1.md.

## Intent

The owner asked: "I want to be able to track my progress over time, at each level. Wrestler progress, venue progress,
promotion progress, feud progress, etc. I want to be able to see my wrestler's star power and ratings over time. This is
a big change, and it's important, so let's plan it to get it right."

The owner wants it for two moments, both equally:

1. **Deciding.** Week to week, while choosing who to push, which feud to keep or end, and which town to run or what to
   charge there, the owner can see whether a wrestler, feud or town is going up or down, and whether the last call did
   anything.
2. **Looking back.** At a season's end, or any time, the owner reads the season's story: who rose, who faded, the feud
   that carried the year, the town that was won, and how the money went.

Why it matters: progress you can see is part of making Payoff feel like a game rather than a website (the owner's
standing push). Cause next to effect also teaches the game: "I put him on top three times and he went up 40."

## Goals

- Every wrestler, town (with its hall), feud and the promotion has a card that shows its line over time, with the
  owner's calls marked on that line.
- A direction mark (▲ rising / ▼ falling, over the last 4 played weeks) beside a wrestler's name wherever the page lists
  wrestlers for a decision, and beside a town where the page offers a town choice or a price.
- A season look-back: the Courier's year-end edition, the story up front, every name linking to its card, and an index
  at the back. It can be opened at any time, for any season played.
- Older saves get their whole season back by replay where they can (release 2).

## Non-goals

- No change to the game's rules or balance. The simulation keeps its eight-week books (`HISTORY_WEEKS`).
- No forecasting. The lines show what happened, never what will.
- No new art. The cards and the edition use the existing paper and plot styles.
- No comparison between saves or players.

## Anti-goals (a failure even if it works)

- **Leaking what the difficulty hides.** On Hard, no number appears that Hard hides today. A history must not reveal a
  wrestler's true ratings more precisely than his card does now.
- **Showing a false climb.** Stan's estimates narrow as he sees more bouts; a line of his estimates would "rise" when only
  his read got sharper (the year review's most-improved bug, Codex R11/R12). The lines plot what truly happened, shown
  through today's lens.
- **A wall of charts.** A number that didn't move gets words, not a chart.
- **Slowing the week down or bloating the save.** Recording is a small step at Run; the save grows by a little per week.
- **Breaking an existing save.** A save that can't be replayed still opens and shows what it has.

## What the owner decided (2026-12-14)

1. Both moments: deciding who to push, and looking back at the season.
2. The wrestler card shows Star Power and all his ratings: Ring, Talk, Look, Potential, Face/Heel grades, and each
   bout's stars.
3. The wrestler card layout (below) is right.
4. Towns and feuds as sketched (below) are right.
5. The promotion card and the look-back's contents (below) are right.
6. The look-back is both: the story up front, with links to the cards.
7. Built as approach B: record each week as it runs, then fill in older saves by replay.
8. Rating histories: true numbers on Easy only; Stan's letter for each week on Normal and Hard (asked after the builder
   check).
9. A town's feelings (how much its fans like you, how far they trust you) are shown, though no level shows them today:
   true numbers on Easy, a letter grade per week on Normal and Hard (asked after the builder check). This is new
   information on every level and gets its own decision entry when it ships.

## What is recorded today, and what isn't

Already in every save, back to week one (the weekly reports, compacted after a year but kept):

- each night's crowd, capacity, gate and money by town; each bout's pair, winner, finish and stars; belt changes;
  feuds ended and how; TV episodes and their audiences; cash before and after each week.
- each season's Star Power peak per wrestler (`StarBook`, `records.ts`); the year's facts and review (`year.ts`).

Not recorded week to week (each starts recording with this work):

- a wrestler's Star Power, Ring, Talk, Look, Potential, Face and Heel grades;
- a town's popularity ("like you"), reputation ("trust you") and buzz;
- a feud's heat (Stan's weekly estimate survives only on recent, unarchived reports);
- the promotion's Prestige (kept only at year end).

## Approaches considered

- **A. Record each week as it runs, on the page side,** beside the reports in the save, the way `StarBook` and the
  year's facts are kept. No rule change; true values recorded, shown through the difficulty's lens. Cost: an existing
  save's new lines start the week it's first opened on this version.
- **B. A, then fill in older saves by replaying their decision log** (the save's `log`, replayed the way
  `rebuildSave` upgrades a save today). Cost: replay time on a phone (unmeasured); saves made before the log existed
  can't be replayed.
- **C. The simulation keeps the history.** Rejected: the simulation deliberately keeps eight weeks, it would grow every
  save, and it means a rules version change and a full balance rerun for nothing A doesn't give.

**Chosen: B**, in releases: A first, then the replay backfill once its time is measured.

## The design

### 1. The weekly record

At each Run, after the week settles (where the year's facts are recorded today), the page writes one entry:

- **Wrestlers** on the roster, by wrestler ID: Star Power, Ring, Talk, Look, Potential, Face grade, Heel grade, and
  alignment (true values, as the engine holds them).
- **Towns** by town ID (the circuit's and a TV market's): popularity and reputation. (Buzz is short-term and the crowd
  line already shows it, so it isn't recorded; my call.)
- **Feuds** running that week, by pair key: heat (true), and whether it was declared and by whom.
- **The promotion:** Prestige; the belt's holder.
- **Marks:** the owner's calls that week that the lines annotate (below), by subject ID.

Storage: per subject, a value is stored only in weeks where it changed (run-length), so a flat number costs nothing.
The record lives in the save beside `reports` as its own versioned field, validated on load like the other save fields;
a save without it opens with an empty record. Exact encoding: the builder's call, within the budget below.

**Budget:** a full 52-week season with a 40-wrestler roster adds no more than 60 KB to the save as stored. If it can't
fit, true values are rounded to whole numbers (Easy's ratings show whole numbers).

**Marks** (my call: every such event, whoever booked it; the owner runs the promotion and the booker books under him.
Attribution of who chose a bout isn't kept for past weeks and can't be replayed, so it isn't shown): main event; a win or loss in a featured bout; a title win or loss; a
promo he cut; a turn; a feud declared, blown off or dropped; a Saturday show in a town; a broken finish or a refusal in a
town; a TV deal or first episode; the Classic. Most come from the week's report already; the record keeps them keyed
by subject so a card doesn't have to search every report.

To keep a headliner's line readable (my call), a run of consecutive weeks with the same mark (main event after main
event) draws as one band with a count, not a mark per week; title changes, turns and feud ends always get their own mark.

**The owner's decisions** (added 2026-12-14 with the 0.66.0 playtest review, proposal C, approved by the owner): the
reports hold what happened in the ring but not what the owner decided in the office, and those are the turning points
both playtesters named. The record stores them when they are made, keyed by subject and week:

- a renewal accepted, declined (let go) or countered, and its answer;
- a release;
- a plan made, changed, ended or repaired (a script, a headliner plan, a protection), and which pair it names;
- the headliner set or changed;
- a ticket price changed (road or Saturday), with the old and new price;
- a Play ahead stop and how it was resolved (booked as scripted, re-planned, or run anyway).

They draw as marks on the cards like the others, and they are the season story's raw material (section 7 and the
verdict's turning points below). Stored, not derived, because no report or save field keeps their history.

**The run's goals:** the record keeps the goals the run was judged against as they stood at its start (the bars
`barsOf` gave the new game), once. The verdict, Continue and the goal lines read them from there; a save without them
falls back to `barsOf` as today. (The 0.66.0 playtest saw 4★ in an older save and 3.25★ in a new one, with nothing
saying why.)

### 2. What each difficulty shows

The record holds true values. Each card shows them through the lens the card already uses today:

- **Ratings (Ring, Talk, Look, Potential, Face/Heel grades), the owner's answer (2026-12-14):** Easy shows the true
  numbers moving ("Ring 54 → 61"), which fits Easy's job of showing the numbers behind things. Normal and Hard show
  Stan's letter grade as it stood each week ("C+ → B → B+"), labelled "Stan's read", exactly the letters the card showed
  that week. So the record also keeps, per wrestler per week, the letter the card showed (from the office's estimate).
  A letter that changed only because Stan's read sharpened is still his read; the label says so, and the season's
  "most improved" and the look-back's lead use true values, never his letters.
- **Easy, everything else:** the true numbers (one decimal where Easy shows one today).
- **Normal, Star Power and heat:** as Normal shows them today.
- **Hard:** Star Power keeps the one number Hard shows today, his current Star Power (my call). The line is drawn as a
  shape with that number at its end, with no starting number, no change ("+38") and no numbered axis, because Hard
  hides Star Power changes today. Everything else is words and letter grades only. A sparkline becomes steps ("C → B → B+"); heat and a town's feelings become
  words ("cold → warm → hot"). Charts with numbered axes don't appear on Hard; a wordless line (shape only, no scale) may.

The builder lists every number each card shows on each level, and a browser check confirms that Hard shows none that
Hard hides today.

### 3. The wrestler card

On the wrestler's file (`wrestlerFile`), a new section:

```
CAPT. CLIFF CALDER                                   ▲ rising
─ Star Power ─────────────────────────── 612 → 650  (+38)
 640 ┤                              ╭──●
 600 ┤         ╭───────╯■   ◆ belt Wk 31
 560 ┤ ●──────╯   ■ main event Wk 22
     └ Jan ─────── Mar ─────── May ─────── Jul

─ Ratings this season ────────────────────────────────
 Ring   C+ → B → B+   ▲            Look       B  all season       (Normal/Hard: Stan's read)
 Talk   C  all season               Potential  B+ all season
 Face   C → B → A−   ▲  (turned face Wk 18)
 (Easy: Ring ▁▁▂▂▃▃▃▄ 54 → 61 ▲, Talk steady 48, Face ▂▃▄▅▅▆▆▇ 38 → 71 ▲)

─ Bouts this season ─────────────────────────────────
 ★★½ ★★★ ★★ ★★★½ ★★★★ ★★★ ...   best: ★★★★ vs. Vic Sutter, Wk 27
```

- Star Power gets the large line with marks. Ratings that moved get a sparkline with start → end; a rating that didn't
  move gets a line of words ("B all season").
- The bouts strip is every bout this season, oldest first, with his best named.
- Default range: this season. A control steps to earlier seasons he worked for the promotion.
- A wrestler who arrived mid-season starts at his first week; one who left keeps his card (reachable from the index).

**The direction mark:** ▲ / ▼ (or nothing when steady) by his Star Power over the last 4 played weeks, beside his name
on the Roster, the Talent screen, Matchups and the booking picks. The threshold for "steady": the builder's call, set so
an ordinary week's drift doesn't flip it.

### 4. The town card (town and hall)

Each town has one hall, so "venue" and "town" are one card: the existing venue card (`venueCard`) gains:

```
MILLBROOK · Elks Hall, 2,400 seats                 ▲ growing
─ Crowds ──────────────────────────────────────────────
 2400 ┤· · · · · · · · · · · · · · · · · · · sellout · ·
 1800 ┤              ●   ●──●     ★ ●──●──●
 1200 ┤ ●──●──●──●──╯              ╰ blowoff: Calder–Sutter
     └ Jan ─────── Mar ─────── May ─────── Jul
   ▼ Wk 14 broken finish            ★ Saturday show
─ The town's fans ─────────────────────────────────────
 Like you   ▃▃▄▄▅▅▆▆  52 → 66 ▲    Trust you  ▅▅▃▃▄▅▅▆  dipped Wk 14, back
 Remembers  Calder–Sutter (paid off, Wk 22)
```

- Crowds come from the reports, so they go back to week one on any save.
- "Like you" is popularity; "Trust you" is reputation. Easy shows the numbers (as sketched); Normal and Hard show a
  letter grade for each week ("Trust you: B → C → B"), graded from the true value on the same letter bands the
  wrestler card uses (no estimate exists for a town). No level shows these today; this is new information by the
  owner's choice.
- The town's ▲/▼ (by its crowds over its last 4 shows) shows beside the town on the price screen and the Saturday town
  choice.

### 5. The feud card

On the Feuds board, each feud (running or ended) opens a card:

```
CALDER vs. SUTTER · grudge · Wk 9 → Wk 22, paid off
─ Heat ─────────────────────────────────────────────────
 hot  ┤                    ╭──●──●  ◆ blowoff ★★★★ (Harbor City)
 warm ┤       ╭──●───●────╯  ✎ promo Wk 17
 cold ┤ ●────╯
      └ Wk 9 ──────── Wk 15 ──────── Wk 22
 Matches  ★★ dq · ★★★ count-out · ★★½ draw · ★★★★ clean
─ What it did ──────────────────────────────────────────
 Calder  Star Power 588 → 640 (+52)    Sutter  571 → 590 (+19)
 Crowds where it ran: 1,950 a show (the road's average: 1,600)
```

- The matches and the ending come from the reports; heat from the new record.
- Ended feuds keep their card.

### 6. The promotion card

The existing promotion card (`promotionCard`) gains:

```
HARBOR CITY WRESTLING · 1952                       ▲ growing
─ Prestige ─────────────────────────────── 41 → 58 (+17)
  60 ┤                          ╭──●  ◆ Lamplight Classic
  50 ┤          ╭────●────────╯   ◆ Channel 6 deal Wk 30
  40 ┤ ●───────╯ ◆ first champion Wk 12
     └ Jan ─────── Apr ─────── Jul ─────── Oct
─ Money ─────────────  Cash  $50,000 ▃▂▂▃▄▅▆▇ $71,300
─ Crowds ────────────  a show  1,240 ▂▃▃▄▄▅▆▆ 1,910
─ The belt ──────────  Calder (Wk 12–31) → Sutter (Wk 31–)
─ On television ─────  audience ▃▄▄▅▆  best: Wk 44
```

The Books keep their ledger and trend charts; the promotion card links to them rather than repeating them.

### 7. The season look-back: the Courier's year-end edition

```
┌────────────────────────────────────────────────────────┐
│        THE HARBOR COURIER · YEAR-END EDITION · 1952    │
├────────────────────────────────────────────────────────┤
│  CALDER'S YEAR: FROM THE OPENER TO THE BELT            │
│  Star Power 560 → 650. Won the belt from Sutter in     │
│  Week 31 before 3,800 at the Armory.   [the card →]    │
├───────────────────────────┬────────────────────────────┤
│ FEUD OF THE YEAR          │ TOWN OF THE YEAR           │
│ Calder vs. Sutter         │ Millbrook: 1,200 → 2,100   │
│ 14 weeks, paid off ★★★★   │ a show, two sellouts       │
│ [the feud →]              │ [the town →]               │
├───────────────────────────┼────────────────────────────┤
│ MATCH OF THE YEAR         │ THE NIGHT IT WENT WRONG    │
│ ★★★★½ Calder–Sutter, Wk 31│ Wk 14, Millbrook: broken   │
│                           │ finish, trust fell 12      │
├───────────────────────────┴────────────────────────────┤
│ THE OFFICE: Prestige 41 → 58 · cash $50,000 → $71,300  │
│ [the promotion →]                                      │
├────────────────────────────────────────────────────────┤
│ INDEX: the roster by how far each rose or fell ·       │
│ every feud · every town · the records                  │
└────────────────────────────────────────────────────────┘
```

- **When:** open any time. Mid-season it's headed "The season so far". At week 52 it takes the place of today's year
  review and keeps what that review shows (profit, the belt, the most improved, the biggest climber). Past seasons stay
  openable. A written scenario shorter than a year gets the edition at its finale.
- **Where it opens from:** Home (where the year review shows today) and the Books. Exact entry points: the builder's call.
- **The story picks itself by rules,** from the record and the reports (pure functions, tested):
  - the lead: the wrestler whose Star Power rose most (ties: more main events);
  - feud of the year: the most heat at its peak, paid-off feuds first;
  - town of the year: the biggest rise in its crowds a show, first quarter of its shows against its last;
  - match of the year: the best stars (the critic's where kept, else official);
  - the night it went wrong: the biggest single drop in a town's trust, else a broken finish, else a refusal; left out if
    none happened. Easy says "trust fell 12"; Normal and Hard say "trust fell from B to C";
  - the office: Prestige and cash, start → end.
  A box with nothing to say is left out, never filled with a non-event.
- **The words:** the Courier's voice, from fixed wording with the names and numbers filled in, as the clippings are
  today. No generated prose.
- **Hard:** the edition quotes no number Hard hides; it says "rose from the opener to the main event".
- **The index:** the roster ranked by how far each rose or fell this season, every feud, every town, and a link to the
  Records boards. Every name links to its card.

### 7b. The verdict's turning points (written scenarios)

At a written scenario's finale, the verdict leads with up to three turning points, each one line in fixed wording with
its week, picked by rule from the owner's decision marks and the reports:

1. the decision that made the judged match possible: the headliner set or changed to its pair, else the feud declared;
2. the last repair before the date: a plan repaired or a Play ahead stop resolved on that pair;
3. a contract call on either wrestler of the pair: a renewal or a release.

A slot with nothing behind it is left out. Example: "Week 45: you let The Weasel go. Week 46: you put Terror and
Radford together, one week to spare. Week 48: you stepped in to keep their finish." Hard quotes no hidden number.
This ships after release 1 (it needs the decision marks), with the match show's verdict change.

### 8. Filling in older saves (release 2)

When a save made before the record first opens, and it has a complete decision log, the page replays the log from
week one and fills in the record. Requirements:

- Measure first: time a full season's replay on a mid-range phone profile. If it takes longer than about 3 seconds, it
  runs in the background (off the main thread or in slices) with a small "filling in your season…" note, and the cards
  show what's recorded until it finishes.
- The replay must agree with what the player saw (my call). Week by week, the replayed week's results are compared with
  the saved report for that week: each night's town and attendance, and each bout's pair, winner and finish. Filled-in
  values are kept for every week up to the first week that differs, and dropped from there on. (`rebuildSave` today
  doesn't compare worlds, and an exact world match would fail on saves played across versions that changed running
  games, such as 0.37.0, 0.41.0 and 0.61.0.) A save that went through the cross-version rebuild is treated the same way:
  its record is kept only for weeks whose replay matches its saved reports.
- Saves without a complete log, and saves whose replay diverges: lines start the week the save was first opened on the
  new version; everything the reports already hold still goes back to week one. The card says "recorded from Week N".
- Runs once per save; the result is kept.

## Releases

1. **The record and the wrestler card:** the weekly record (with the owner's decisions and the run's goals), its save
   field and validation, the difficulty lens, the wrestler card section, the direction marks. Ships on its own.
   The verdict's turning points (7b) follow it.
2. **Filling in older saves:** measure, then the replay backfill.
3. **Towns, feuds and the promotion:** the three card sections and the town direction marks.
4. **The year-end edition:** the story rules, the edition, the index, replacing the year review.

Each release: unit tests for the pure parts, browser checks for what's shown (including the Hard check), the full suite,
merge, publish.

## Constraints

- No engine rule change. The page may call existing engine functions; it adds none to the simulation.
- Save compatibility: older saves open; newer fields are optional and validated; export/import carries the record.
- Phone width: every card section works at 360 px with no sideways scroll; charts scale to the card's width.
- Copy: the house style (facts in the interface, judgment in voices); no model names anywhere.
- Charts follow the existing plot and marks styles (UI polish T4–T6) and work in the page's light and dark themes.
- Accessibility: each chart has a text equivalent (its start, end and marks in words) for screen readers.

## Left to the builder

- The record's exact encoding, within the budget.
- The "steady" threshold for direction marks.
- Exact entry points to the edition.
- The control for stepping between seasons on a card.
- How the charts are drawn (SVG or canvas), within the existing plot style.

## Open questions for the owner

None at the time of writing.
