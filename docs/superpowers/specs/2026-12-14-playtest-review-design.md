# The 0.66.0 playtest review: trust, the hub's week model, the big night

**Status:** approved by the owner on 2026-12-14 (proposals A, B and C).
**Sources:** the FM27 and OOTP27 playtest reports on build 0.66.0 (5d6692a, Road to December, territory 2, Easy), checked against the code. The full review, with every claim's status, is the published page "Playtest design review: build 0.66.0".

## Why

The two playtesters ran the same season and hit the same failure. Two parts of the game answered one question separately, and the answers disagreed:

- the main button against the call rows;
- the big-date tile against the plan;
- the crowd chip against the Office;
- the guided call against the card.

A player cannot price a show or trust a plan when Home disagrees with the page behind it. The hub's next step (decisions as cards) would draw these answers as cards. They have to be one answer each before that.

## Goals

- Every card the player locks is one the engine accepts. A winner outside the pair is impossible.
- Every crowd figure says what it covers: the road week, a Saturday, or the Classic. Each uses that night's own price and hall.
- The button, the rows, the date tile, Goals, the call, the Courier and Play ahead give one answer about what is owed and whether a promise can still be kept.
- On a big night, the finish is seen first.

## Non-goals

- A new calendar screen. The calendar links land on the calendar. Town history is progress release 3.
- A plan score or meter. A promise has a status, a reason and a latest safe week.
- A new delegation setting. A deal that threatens a plan becomes a threat row, and Play ahead already stops on threats.
- Generated editorial prose. The season story uses recorded events in fixed wording.
- Capping the wrong forecast at capacity.

## Proposal A: the trust pass (0.66.x)

These fixes add no new screens. They build on the review-066 branch, which does not ship as it stands.

1. **The call follows the card.** An open call whose main event's pair has changed (a script, a headliner pinned) is dropped and reopened on the new pair, with the existing "no longer the main event" line. Lock refuses a call whose pair is not the card's main event. `applyCall` never writes a winner who is not in the main event.
2. **Crowd figures carry their scope.**
   - The road chip is the week total, with the number of nights: "6,345–7,495 · 5 nights". The per-night average goes in details, where there is room. Easy keeps its narrow central range. Hard keeps the comparison in words.
   - A big Saturday shows its own house and gate from the Office's Saturday forecast (review-066's chips).
   - The Classic shows its seats and its take at a sellout ("4,000 seats", "$7,000 at a sellout"), never an estimate.
   - The call editor's crowd line follows the same rule.
3. **Home tells the truth about this week.**
   - The poster shows the main event the player locked.
   - A Play ahead stop on a plan is an owed row, so it matches the button.
   - "Headliner chosen" shows only while the headliner plan can still run. When it cannot (a wrestler gone, or the planner's own "can no longer be booked"), the tile says so and opens the headliner panel.
4. **Notices belong to their career.** The commit line, the call note, the plan acknowledgement and the start notice are cleared on New Game and Load. A notice that a load itself writes is kept.
5. **Small false screens.**
   - "Lay it out" with a preselected pair shows no "no pair is free" text.
   - The Circuit card gets its paper colours outside the Show File dialog, and its text meets 4.5:1.
   - The calendar links land on the calendar.
6. **The big night.**
   - After a big show, closing the automatic Show File lands at the top of the results, with the finish in view. A Show File opened by the player still returns to its link.
   - The finish's description follows the painted frame.
   - No line says "his" or "her" of a wrestler.
7. **The week's money adds up.** The results show one line, nights plus the week's other costs equals the week's net, so +$4,985 and +$1,717 are both explained.

## Proposal B: the hub's week model (before hub step 2)

This proposal amends `2026-12-14-game-hub-design.md`. It is planned on its own and gates step 2. It has five parts:

1. **One obligation list.**
   - `callsFor` ranks rows as owed, threatens a plan, or optional.
   - `nextAction` takes the first owed row, or else the step's own action.
   - A Play ahead stop is an owed row.
   - Invariant: the button never names something the list calls optional.
2. **Rows that point at the thing itself.**
   - A call's target is a panel plus a focus: a wrestler, an offer, a feud, a night or a plan.
   - A renewal supersedes a raise.
   - Similar pay rows group: one named row, then "three other pay concerns".
3. **One plan check.**
   - A pure assessment runs from this week to the plan's date. It returns on track, at risk (with the reason and the latest safe week), cannot run, or replaced.
   - An expiring contract is a risk. A release is a fact.
   - It starts from `planCtx`, `conflictsNow` and `plansStrip`.
   - The date tile, rows, Goals, planner, call, Courier advice and Play ahead read it.
   - On Hard it speaks in words.
4. **Typed forecasts.**
   - Each forecast carries its scope, nights, towns, price and seats, and either a range or a reason it is withheld.
   - The label comes from the scope.
   - Every surface reads the same object.
   - A price change can show the previous projection beside the new one.
5. **Notices and the current main event.**
   - A notice is keyed to its career, its week and its source, and expires on the next transition it describes.
   - One function gives the current main event, including locked slots.

## Proposal C: the big night and the season's story

This proposal amends two approved specs.

- **Match show (BACKLOG 83):**
  - The finish comes first, then the results from the top.
  - The Show File is the keepsake, one click away.
  - Skip is always visible, with an instant-results setting.
- **Verdict:**
  - Both scores are shown, with the target the run was started on.
  - "Official decision pending" holds the suspense until the official score shows.
- **Progress release 1:**
  - It records the owner's decisions: a renewal accepted, declined or countered; a release; a plan made, changed or repaired; a headliner set or changed; a price change; a Play ahead stop resolved.
  - It stores the run's goal target.
  - Its copy uses no "his".
  - Three turning points from that record lead the verdict.
- **Arena:** check the arena's first frame at a sellout, with reduced motion on and off.

## Still open

Nothing. Heat decimals, the one question left open, are settled: the owner chose to keep two decimals on Easy and Normal
(2026-12-14, "Keep two decimals"). Nothing changes.
