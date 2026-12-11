# Settling an underpaid wrestler where the mark is (short design)

**Why.** The owner, on 0.63.0's Roster: "How you resolve underpaid wrestlers is very unclear." The "Underpaid, sore" mark
says "Raise him at the Office to settle it", but the Office has no raise control: the Raise button sits in the Roster
row's pinned action column, only during the Office step, and nothing points to it.

**Goal.** The fix is where the problem is shown, and the Office lists who needs it. No engine change: a raise stays
D163's (a new year-long deal at his worth, his grievance settled), drafted into the Office's `raises` as now.

**Non-goals.** No change to who can be raised (`canRaise`), to the raise's terms, or to renewal. **Anti-goal:** a second
place that drafts a raise differently from the first; every control calls `talentRaise`.

## Approaches

Picked in conversation: settle it in the mark (below). Considered: a clearer sentence pointing at the row's button
(still hides the button off-screen and outside the Office step); the Office alone (the owner meets the mark on the
Roster, not the Office).

## The design

1. **The mark's fold carries the fix.** Opening "Underpaid" / "Underpaid, sore" shows the why as now, then:
   - **during the Office step, when `canRaise`:** a commit button **Raise to {terms}** (the same terms by level as
     `raiseButton`: Easy a figure, Normal the range, Hard "his ask") and one line: "+{worth − guarantee} a week on the
     payroll, for a year" (Hard: "more on the payroll for a year"). Pressed, it reads **Raising ✓** with **Undo**
     beside it, and the Roster row's own Raise chip shows the same state;
   - **outside the Office step:** "You can raise {him} at the Office, at the start of next week." in place of a button;
   - **when the deal ends within `RAISE_CLEAR_WEEKS`:** "{His} deal comes up in week {N}: settle it at the renewal."
   The sentence "Raise him at the Office to settle it." goes.
2. **The Office lists them.** Under the Office's talent line, when anyone active is underpaid: a compact "Underpaid"
   list, one line each: portrait, name, the mark ("sore" in the bad colour), weeks short, and the same Raise button
   (or the renewal note). It's absent when nobody is short.
3. **The Talent help card** gets one line on raises: what it costs and that it settles the grievance.

**Left to the builder.** Exact placement of the Office list beside the existing talent advice; the payroll line's
wording on Normal (a range, from the range the terms already show).

**Checks.** A browser check: an underpaid wrestler at the Office step, raised from the mark's fold, shows Raising ✓ in
the fold, the row and the Office list, and the Office's week summary says "raise {name}"; Undo clears all three; the
same mark outside the Office step shows the next-week line and no button.
