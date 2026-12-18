# One reversible Saturday finish (B04)

The owner approved this design for Version 235. Sources are BACKLOG 100 and 30, the Ringside Audit p. 5, the Next-Round notes (B04 and T08), and I367. D132–D134, D166, D192, D207 and D209 apply.

## Why

On Oct. 25, three disqualifications closed 51 of 93 minutes. Review Saturday points to Logan–Rourke. A promoter who wants one clean decision there should be able to see the cost, try the change and take it back before running the week.

## Goals

- Start with the first bout of the flagged run in running order. Offer just one clean finish on an unlocked bout the booker chose. If the first is protected, try the next eligible bout in that run. For a mixed warning, only dirty wins and DQs are candidates.
- Name the bout, both wrestlers, winner, time, old and new finish and the resulting run. A clean Logan win in 16 minutes still leaves two closing DQs and four dirty wins or DQs in the last five. Keep Hale over Boyle by DQ in 17 minutes and the feud going.
- Preserve every other booking field, both cards, the public bill, planned pay, allocations, promo positions, stipulations, scores and the player's locks. Respect plans, scripts, protection, title consequences, manager terms, availability and refusal risk. Check the week again when applying.
- Explain a blocked choice on the private sheet. Keep the ordinary Run path available. A clean show adds no work.
- Apply only on request. Offer Undo through closing and reopening the review and reloading the save. Keep a delegated week editable until the player submits it. Restore the precise original order and credits, preserving unrelated edits.

## Non-goals

No compulsory changes, new crowd penalty, prediction of a refusal roll, automatic payoff, new balance rule, general undo stack, B08 or copy pass. Page only.

## Approaches considered

Filling the card again could move promos or even replace a pairing. A change to one field keeps the bill and payoff inputs fixed. Use the engine's own booking check at the cards decision so this screen follows the same rules as the booker. Keep a small inverse edit with the draft so a later unrelated edit survives Undo.

## Design

The optional private order in I367 remains the only entry. Scan its warning span from the opener toward the main, checking who booked each bout. The planner tests a copy of the current cards. Keep the first meaningful reason when none qualify. Avoid changing who takes the belt. A clean loss asks more of the loser, so check the public business record and existing refusal decisions without looking ahead at simulation results.

Apply verifies the offer against the latest draft and returns focus to Undo. A delegated card reopens as a draft and Undo can return the unchanged week to Ready. Scope the inverse to this week and this matching bout. Discard it on replacement or submission. Recompute the warning after every change. Do not chain suggestions while Undo is available.

## Constraints

Follow AGENTS.md for wording, controls, testing and shipping. Keep keyboard focus visible, 44×44 controls and readable text at 320, 390 and 430 px in both palettes. Preserve both October fixtures. Use Node 22 and pnpm 10.
