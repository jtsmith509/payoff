# Book a Feud: from a wrestler to a first match (plan, D160)

**Replaced (2026-12-11, D209, I309):** the Book a feud panel and the week-by-week planner are gone. A feud is started from the Feuds table (Start a feud: pair, storyline, ending) and booked from its row (Book this feud); the builder overrides any week.

**Status (2026-12-04): build-order 1 is built (I197)**: Book a Feud replaces the Feuds tab's Lay out a feud, with the roster, the opponent comparison, the booker's picks and the first-match handoff; at the Office the first match is held for this week's Cards. Build-order 2 is built too (I198): Ask the booker to lay it out previews his plan, ending at the show with the most heat going in before it goes stale, and Accept writes it. Build-order 3's checks are browser checks 85 and 86. A blocked pairing is checked only where a mixed roster exists.

**Planned before that (D160).** This plan comes from a proposal reviewed against `a6e7607`. It is page work: the comparisons use the booker's view and forecasts the page already has, and the first match goes through the normal booking and simulation rules. No engine rule, save format or simulated result changes.

**The idea.** A feud should be something the owner discovers while running the promotion, not a month of television filled in up front. Today's planner asks for two names and an ending show, then lays out a match every week with default winners and finishes. The card builder already compares opponents on stars and heat, and the December shortlist already tells match quality, crowd investment and draw apart. Bring that judgment to the moment a feud is chosen, and let the first match be the whole commitment by default.

**The acceptance test:** start from a favourite wrestler, find three plausible rivals for different reasons, and lock one match, without filling out a month.

## The designer's choices (D160)

- *A feud starts with its first match.* Book the First Match is the primary action once a pair is chosen; Ask the Booker to Lay It Out and Lay It Out Myself are the full-plan options.
- *Salary fixes first.* This is built after the salary review's fixes.
- *The wrestler card comes with it* (D161, `docs/PROFILES-PLAN.md`): View Profile beside Select Wrestler opens the card, and closing it keeps the pick, the opponent list's order and the place in it.

## What's in the game today

Checked against `a6e7607`:
- **The feud planner** (`feudPlanner` in `packages/web/src/main.ts`): two selects (Wrestler, Against), an Ends at select, and Lay it out, which writes a week script the booker follows (winners and finishes by week, a blowoff at the end). The Feuds tab lists running feuds with their timelines.
- **The card builder's matchups** (the bout step's opponent list): stars and heat for each pairing in the slot being booked, at the reader's level.
- **The December shortlist** (`headlinerCandidates`): Best shot at 4★, Hottest going in and the draw, with Book this pairing at the Cards.
- **Book this pairing** (`bookPair`): puts a pair on this week's card from the Feuds tab.

## Step 1: open on the roster

- Book a Feud opens on a dense roster table with the portraits: name, side, division, active feud, availability. Search and filters; the whole row selects.
- Before a pick, two actions: **Pick a Wrestler** and **Ask the Booker**.
- After a pick, the wrestler is pinned above the list and the rest of the roster becomes an opponent comparison: a few booker picks at the top, the full list below it, any opponent selectable.

## Step 2: the opponent comparison

- One forecast context for every row, stated above the table: *this week's loop · standard slot · the booker's suggested time*. The card builder shows the forecast for the actual booking once the show, slot or finish changes.
- Columns: opponent, first match (stars), heat after the opening week, the booker's read in words (what makes the pairing, what limits it, and any program the opponent is already in that week).
- By level: Easy the star outlook, heat numbers and drivers; Normal the booker's ranges and heat grades; Hard current heat grades, known roster facts and the booker's read in words. On Hard the full list is ordered by what's visible, so the order doesn't leak the hidden forecast.

## Step 3: Ask the Booker

- Works with no wrestler picked (across the available roster) or one (opponents for that wrestler). A recommendation opens the same pairing preview as picking two by hand.
- Three reasons: **Best match on paper**, **Most crowd interest** (existing heat, or an opening week that forecasts well, said apart), **Fits an upcoming big show** (naming the show and the build it assumes). A pair that qualifies twice shows once with both reasons. **Browse all opponents** stays one click away.
- Not yet: "build a future star" picks, until the game can explain the transfer and the bookings that produce it.

## Step 4: the handoff

| Choice | What it commits |
|---|---|
| **Book the First Match** (primary) | Opens the pair in the card builder: winner, finish and time there, then lock the bout. Future weeks stay open. |
| **Ask the Booker to Lay It Out** | Previews a proposed run and payoff show from the existing planner; the owner reviews it before accepting. |
| **Lay It Out Myself** | The existing week-by-week editor with the pair filled in. |

- Choosing a pair or previewing a recommendation leaves the world and the card untouched.
- An existing feud opens on its history and plan, with Book the next match and Plan the payoff.
- A wrestler committed elsewhere names the program and the week. Block only what can't be booked (different divisions, a locked slot); a later clash can still start with one match.

## Build order

1. The roster picker, the opponent comparison and the first-match handoff together, with Ask the Booker's short list from the same booker view and forecasts, and the wrestler card with View Profile (`docs/PROFILES-PLAN.md`, step 1).
2. The two full-plan actions over today's planner and week editor.
3. Browser checks: start from a wrestler, see three rivals for different reasons, lock one match; Ask the Booker with none and one picked; the Hard ordering; an existing feud's view; a blocked pairing named.

## Not in this plan

- No engine change. If a step needs one, it comes back as a decision first.
- No change to what any level reveals.
