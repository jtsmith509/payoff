# Misleading states (Version 226) — design

Approved by the owner on 2026-12-16 ("Misleading states first", then "Approve the design").

## Intent

The Polish Audit (public build `dd7ebb9`, Version 222; rated 7.4/10) found screens that tell the player something wrong or let
them act on something they can't see. This release fixes those first, before the wider refinement cycle (type scale, phone
layouts, purpose-built tables), which the owner will plan separately. Source: the audit's implementation brief, sections 1, 2,
5 and 6.

## Goals

1. **Roster actions follow what's visible.** When a filter or search hides the selected wrestler, the selection clears and the
   side panel closes: no enabled Turn, Raise or Release for a wrestler the results exclude. A consequential action checks
   membership again before it runs. Zero matches shows "No wrestlers match" with Clear filters, and focus returns to the search.
   Changing list (Roster ↔ Free agents) clears the selection. Sorting keeps a visible selection. The alias search stays (Lou
   Tolliver finds The Weasel).
2. **Every view has its own visible sort.** Sort is kept per list and per view; a view never inherits a sort it can't show.
   First-visit defaults: Star Power high to low for Booking, Performance and All attributes; Potential high to low for
   Scouting; Contracts as it is now. Unknown values sort last in either direction. Ties fall back to name, then ID. Typing a
   filter keeps the chosen direction. Header arrows, the phone sort picker and `aria-sort` read from one state. The draft's
   announced order and arrows are corrected to agree with what's shown and with the roster's convention (▲ ascending).
3. **"Known" against the Television Bids goal.** The descriptive tiers stay (familiar face 5%, known 25%, well known 50%). The
   goal's mark (`TV_BIDS.faceRecognition`, 0.45, three towns besides home, one wrestler) is shown beside them wherever the goal
   is discussed:
   - Books' television recognition marks which away towns reach the goal's mark.
   - The goal/checkpoint line names the leading wrestler, how many of the three towns they have, and the closest
     non-qualifying town with its figure ("Sid Tully · 2 of 3 towns. Fairview is closest at 42%.").
   - The ending names the qualifying towns, or says "No wrestler reached 45% in an away town."
   - Where rounding would make a figure look like a pass, it reads "under 45%".
   - Two wrestlers who together cover three towns do not meet it; home never counts.
4. **The guide follows the card.** After a pairing or format change, the guide's instruction, summary and confirm label are
   derived from the current booking; the booker's original pick may stay as a secondary note. A valid draw never asks for a
   winner.
5. **No "−0.00".** One signed formatter for two-decimal changes; a value that rounds to zero shows without a sign.
6. **One reason, said once.** December's headliner screen gives Stan's recommendation and a single reason, not the reasoning
   again after his quote; nicknames inside his quoted lines lose their nested quotation marks.

## Non-goals

- Hiding near-equal forecasts behind a disclosure; splitting Contracts' Deal column and renaming Pay/wk and Short; the five-size
  type scale; phone layouts (Start a feud, the draw row, Change matchup's sort, the roster at 768 px); label proofreads. All
  go to the refinement cycle.
- Any engine, balance, save or recognition change. Saves load as they are.

## Anti-goals

- A fix that hides information rather than correcting it (e.g. dropping the recognition tier instead of showing the mark).
- A sort that changes the visible order without a visible key.

## Constraints

- Page only. No model IDs; no "his/her" for wrestlers; 1952 era words.
- Each fix starts with a test that fails (unit where the logic is pure, a browser check where it is wiring).

## Approaches

- **Chosen: fix at the source.** One sort state per list+view, one selection rule computed from the shown rows, one goal-mark
  helper fed by the scenario constant, one signed formatter. Fewer places to drift.
- Rejected: patch each symptom where the audit saw it. Cheaper now, but the same class of bug returns on the next view.

## Left to the builder

Exact copy within the rules above; where the "closest town" line sits on each screen; how the qualifying mark is drawn in
Books (a column, a marker or a note), provided it is visible without hovering.
