# Feuds: declared or grown, and one table to run them (design)

The owner, 2026-12-11, on 0.63.0's Feuds tab. Decided in conversation, one question at a time.

## Intent

> "Let's deprecate all parts of the Feud tab except for this part at the bottom [the All feuds table]. It's really
> useful, so if we need anything having to do with feuds, put it here. That same format should be used to identify and
> select feuds, too."

> "I want it to be that a feud can be declared by the booker explicitly, or can develop naturally if heat gets above a
> certain threshold. I also want buttons on each row for 'select this feud'. Like booking a match."

> On the per-week heat strip: "The chart showing the pace of the feud is distracting and not helpful."

On the week-by-week planner: "It sits in a liminal area between full auto booking (which can be satisfied by simply
selecting the wrestlers and their storyline), or full manual booking (which the user manually selects each match in
the storyline). So I'm not sure it really adds much."

**Why.** Today any two wrestlers who share a card become a feud that week (`heatWeek`: worked → program starts), and
one week apart ends it. So the Feuds tab fills with one-week "feuds" that are just pairings, each with a full-width
heat strip and a red "it will end unless you book it". The real storylines and the decisions about them are buried.
The table is the one part that reads well.

## Goals

1. A **feud** is a storyline, not a pairing: it exists only when **declared** (by the owner, or by the booker as one of
   his programs) or when it **grows** (a pair's heat passes a threshold).
2. The Feuds tab is the All feuds table, and everything about a feud is reached from its row.
3. Each row has **Book this feud**, which books its next match like booking a match.
4. Anywhere a feud is chosen, it's chosen from the same row format.
5. Two levels of control only: **start a feud** (pair, storyline, ending; the booker books every week) and **override
   any week** in the builder.

**Non-goals.** No change to how heat is computed for a worked pair, to blowoff eligibility (`BLOWOFF_MIN_WEEKS`), to
staleness (`MAX_RUN`), to finishes, or to how the booker picks his card-filling matches. No per-night cards.

**Anti-goals.** A table that still lists pairings that met once. A week-by-week editor by another name. A chart in the
row. Changing a running save's rules under the player.

## Approaches

Picked by the owner: **underpay first as its own small release** (separate design,
`2026-12-11-underpay-raise-design.md`), **then this, engine and page in one release.** Considered: everything in one
release (underpay waits for nothing in return); the page first on today's engine and the rule after (the table would
still fill with one-week pairings, and "declare" would be faked on the page and then rebuilt).

## The feud rule (engine)

A world **rules flag**, like the finishes rules (`World.finishes`): `World.feuds?: FeudRules` (version 1). Absent keeps
today's rule and every older world's hashes; **new games take it**, existing saves keep the old rule (the falls
pattern, D207/T6). Engine minor version bump.

Under version 1, a pair's program carries how it began: `how: 'declared' | 'grown'`, and for declared, `by: 'owner' |
'booker'`.

- **Declared by the owner:** an owner decision on the week's cards (in the decision log, so replay rebuilds it) names
  the pair. The program opens that week whether or not they work together that week; weeks built count from their
  first worked week.
- **Declared by the booker:** the pairs he chooses as programs (step 1 of the M1a booker: keep the running ones, start
  new ones until `PROGRAMS_MIN`) are declared by him. His card-filling matches (step 2) are not.
- **Grown:** a pair with no program that works together this week and whose heat crosses `FEUD_GROW_HEAT` from below
  in the week's update becomes a grown feud that week, unless the pair is cooling down (below). Its built weeks start
  at 1. Heat that was already above the line (after a blowoff, say) doesn't grow a feud.
- **A worked pair that isn't a feud** still gets the week's heat buildup and spend as today, so a run of good matches
  grows into a feud. It gets no staleness, no built weeks, no blowoff, no feud finishes from the booker (his "over"
  branch, as for a non-program today).
- **Ends:**
  - any feud: a blowoff; a wrestler leaving; the owner's **Drop**;
  - declared: never by a week apart. A week apart applies the heat decay (× 0.95) as today, and doesn't add a built
    week. It **lapses** after 3 weeks in a row without a match between them; a week either wrestler is injured or
    suspended pauses the count rather than adding to it (the owner, 2026-12-11);
  - booker-declared: also when the booker drops it (he does today at `MAX_RUN` without a blowoff);
  - grown: when its heat falls below `FEUD_GROW_HEAT` × `FEUD_FADE` (a little under the line, so it doesn't flicker).
    The owner or booker declaring it makes it declared.
- **Cooling down:** after a blowoff or a Drop the pair cools down for about 8 weeks (`FEUD_COOL_WEEKS`): it can't grow
  a feud, and the booker won't declare it. The owner can declare it at any time (the owner, 2026-12-11).
- **`FEUD_GROW_HEAT`:** set with the harness so a pair lands there after about **three good matches in a row**, and
  feuds start about as often as the booker's real programs do now. Report the number of running feuds per week, feuds
  per season, blowoffs per season and heat at blowoff, old rule against new, as the falls report did.
- Premises (D178) open with a program as today: with a declared feud at its declaration, with a grown one when it grows.

**Retune.** Each written scenario's goals retuned to their old win rates under the new rule, as for falls (T6).

## The Feuds tab (page)

The tab is the **All feuds table**: its search, filters and columns as today (Feud, Heat, Built, Status with next payoff
date, December, Last result, This week), plus:

- **Start a feud** above the table;
- an **Ended** filter (replacing the "Ended last week" list);
- a pinned action column with **Book this feud** on every row;
- a flag on the row when its storyline's week strayed ("⚑ Week 27 off script").

Under the old rule (existing saves) the table lists programs as today; the panels still go.

The Running feuds panel's other contents move (the owner, 2026-12-11):

- each scenario's goal panel (the Classic headliner, the champion, the station, the visitor, the networks) and the
  Classic strip go to **This week**, where the calls they're about are made;
- the Hottest, Best on paper and Eligible tags become labels in the table's Feud column.

The Feuds tab is then the table alone.

### A row opened

Text only, no chart:

- the storyline (one of the booker's three routes: one side escapes, they trade wins, one holds the upper hand) and the
  ending show;
- the next few weeks' results ("Wk 28 Kane wins dirty · Wk 29 Shadow wins clean · Wk 30 payoff");
- the booker's call ("Blow it off at the week-30 big show (heat about 1.94 going in), before it goes stale in week 32");
- the last result, with Open bout;
- actions: **Change storyline** (the route buttons, with the booker's pick and reason), **Change ending** (the ending
  shows), **Drop**.

A grown feud, or a booker-declared one, has no owner storyline yet: its fold shows the booker's call and **Take it
over** (choose storyline and ending, as in Start a feud).

### Start a feud

Opens the same table, listing **pairs that aren't feuding** (legal pairs, both available, same division): the pair
cell as in the table; the pair's current heat; the booker's forecast stars for their first match; the style fit (D182
release 3); and a **Start** action. Start opens, in the row: storyline (three routes, the booker's pick marked), ending
show, the premise under premise rules, and **Start this feud**. It declares the feud and stores the plan (today's
`FeudScript`, beats laid out by the booker along the route). The booker then books every week.

### Book this feud

On a cards step: puts the pair into the next open bout of this week's card (the loop card, unless the plan's week is a
big show), with the plan's winner and finish for this week, locked; then opens that bout in the builder. If no bout is
open, it asks which bout it replaces (the same row list of this week's bouts). Not on a cards step: disabled, with the
reason ("Book it when this week's cards are open").

### Off-script weeks

The plan check's warning, as today ("The card strays from the script"), with two fixes: **Book it as scripted** (as
today) and **Re-plan from here** (the booker lays out the remaining weeks along the same route, starting from the
result booked this week). The flag shows on the row and in the builder.

### The same format elsewhere

The shared row (pair cell, heat bar, built bar, status) is used wherever a feud is chosen:

- Start a feud;
- the December headliner shortlist;
- this week's bouts when Book this feud asks what to replace.

### What goes

- the Book a feud panel: the roster picker, opponent comparison and pairings tabs;
- the week-by-week editor: script tabs, week detail, night-by-night impact;
- the Running feuds panel and its heat strips (its goal panels and tags move, above);
- the "Your feuds" quick chips.

## Constraints

- Game decisions go through the decision log; a save rebuilt by replay must reach the same world.
- House style D208: the screen is the game; help looks like help; a table holds values, not sentences.
- Keyboard focus and a 390px width work for every new control.

## My calls (from the builder check)

- **A grown feud the booker keeps stays grown.** Only the owner's Take it over changes how it began. Every feud,
  grown or declared, counts toward the booker's cap (`PROGRAMS_MAX`), so a grown one can take one of his slots.
- **The tuning target is the total.** Feud starts per season (declared plus grown) should match the booker's old
  step-1 program starts per season. If "about three good matches" and that rate disagree, the rate wins and the report
  says how many matches it now takes.
- **One feud per wrestler.** Start a feud lists only pairs where neither wrestler is feuding; a pair can grow only if
  neither is feuding; the booker never declares a pair with a feuding wrestler.
- **Old saves** (no rules flag) keep the table, Start a feud and Book this feud, run on today's script mechanics: a
  started feud is a script, and the old heat rule decides when it runs and ends.

## Left to the builder

- Names, the exact `FeudRules` shape, and how the owner's declare/drop decisions ride on the week's cards.
- `FEUD_FADE`'s value; how many weeks a row's fold shows ahead.
- How the pinned Keep and End plans (K3) relate to a declared feud and its ending: my call is that a declared feud
  replaces Keep, and its ending replaces End for that pair. Protect and Clean win stay.
- Which browser checks are retired with the panels and which are rewritten against the table.
