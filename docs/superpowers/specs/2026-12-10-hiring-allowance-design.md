# Hiring allowance: departures you didn't choose give the money back

Parking lot 70. A small change. The owner chose option (a) plus the wording from (b), 2026-12-10.

## Why

In a year from scratch the draft and the first eight weeks' signings share one $35,000 allowance, charged by tier ($5,000 a star, $2,500 a regular, $1,000 a prospect). When a man the player drafted jumps or retires in those weeks, his charge is lost, so the player can't replace him with the same money. The rules are also nearly invisible: one caption line, and a reason in a tooltip that a phone can't reach. Nothing says when the allowance closes or what limits hiring after it.

## Goals

- A departure the player didn't choose gives his charge back to the allowance while it's open.
- The screen says plainly how the allowance works and when it closes, and from week 9 on shows the room to hire.

## Non-goals and anti-goals

- No change to the charges, the $35,000, the eight weeks or the written scenarios (they have no allowance).
- No way to make money: releasing a man and signing him again must never refund anything.

## Approaches

- **(a) His charge comes back when he leaves without the player choosing it** (chosen), with the wording from (b).
- (b) Keep the rule and only say it plainly: rejected on its own; it leaves the loss the player hit.
- (c) A standing payroll ceiling all year instead of the allowance: rejected; it means retuning the year-from-scratch economy.

## The design

**Which departures give the money back.** Retirement (injury or age) and a departure the player didn't cause (an off-map departure, a jump for money). Not a release, a firing after a double-cross, a let-go or refused renewal (renewals start at week 8 at the earliest), or a Special Attraction's tour ending. *My call:* a refused counter counts as the player's choice, since he set the terms.

**When.** He goes at the top of a week (the engine already works this way). If that week is still in the allowance (week 8 or earlier), his charge returns. A man who decides in week 8 and goes at the top of week 9 returns nothing: the allowance has closed.

**How much.** Exactly what he was charged when he was drafted or signed. *My call:* the engine keeps a record of each charge on the allowance (`charged`, by wrestler) rather than re-working his tier at departure, because grades change in eight weeks and a re-worked tier could return more than he cost. A man with no recorded charge (a run saved before this change) returns nothing. Saves from 0.60.0 load as they are; rebuilding one by replay still works, since more allowance only permits more.

**Saying it.** The departure says so where it's reported (the week's news and the Inbox): "His $2,500 charge is back in the allowance: $X left, through week 8." While the allowance is open, the Free agents caption names what's left and when it closes, by date, and a visible line (not a tooltip) says: a release returns nothing; a man who retires or leaves on his own returns his charge. A Sign button the allowance can't cover gets its reason as visible text beside it. The draft screen's lead says the same in one sentence.

**Room to hire, from week 9.** The Free agents caption shows: "Payroll $P a week against a gate of $G a week (the last 4 weeks): $R a week of room before rent and costs." *My call:* the room is gate minus payroll, as the owner described it; rent and other costs are named, not subtracted, so the figure stays simple to read. On Hard it shows the same figures (they're the office's own books).

## Left to the builder

The exact event fields, where the Inbox line sits, the 4-week window's handling in the first weeks after 8, and test names. One browser check covers a refund and the week-9 caption.
