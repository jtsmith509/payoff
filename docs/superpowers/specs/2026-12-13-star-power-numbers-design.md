# Star power in numbers, for each wrestler (short design)

**Status:** approved by the owner, 2026-12-13 ("Yes"), after choosing option A for the table before a winner is picked.

## Why

The owner, from the phone: "Being able to see the numerical impact of the feud and heat really helps. The same would be
true [for] star [power], although we likely need to show it for both fighters individually." The Finish table shows heat
as numbers ("1.18 (+0.18)") but star power as words before a winner is picked ("the full swing", "half the swing") and
as one unsigned number after. A finish is chosen to protect a loser or to make a winner, so the screen should say what
each wrestler gains or loses.

## Goals

- The Finish table's Star Power column shows, for every finish, the change to each wrestler: "Reilly +10.5" and
  "Mangler −10.5" on two lines.
- Before a winner is picked, the column shows the numbers for the booker's winner, labelled: the header reads
  "Star Power, if Reilly wins". Picking a winner switches the label and the numbers to that winner.
- Each Winner card adds that wrestler's star power now and after a clean win: "Star power 38 → 48.5 with a clean win"
  (or the chosen finish, "with a dirty win"), beside today's "takes about 10.5 star power from …".
  *Changed 2026-12-14 (the owner, "Keep only the new line"):* the new line replaces that sentence on the card, which
  keeps the call within a 360-px phone; the sentence stays in the card's tooltip.
- One note under the table: "Star power before what the match itself earns them."

## Non-goals

- No change to how star power is computed (the engine's transfer, `starPowerTransfer`, already moves exactly what the
  loser drops onto the winner).
- No forecast of the performance gain or the win bonus: both depend on the match.
- No new Star Power numbers on Hard (it has no Star Power column; the booker's words stay).

## Anti-goals

- Numbers that don't match the week's result for the transfer: the figures are the same `swing()` the page uses today
  (start-of-week star power, every night the bout runs this week).
- A wider Finish table at 360 px: the two lines stack inside the existing cell.

## Rules

- Draw: "0" for both wrestlers.
- Levels: Easy one decimal, Normal whole numbers (today's `spText`), Hard unchanged.
- The booker's winner is the Winner step's marked call (`markWinner`), else the booker's first idea's winner.
- Names are short names (`shortName`, the surname or ring name's last word).
- The bar stays, sized by the winner's gain on the one scale over the table.
- A screen reader hears the cell as "Star Power Reilly +10.5, Mangler −10.5".

## Approaches

1. **Numbers for the booker's winner until a pick, labelled (A, chosen).** Always numbers; one direction; the label says
   whose.
2. Numbers only after a winner is picked (B): the table stays in words at first, which is what the owner objected to.
3. Both possible winners on every row (C): four figures per row, too crowded at phone width.

## Left to the builder

The exact element structure of the two-line cell, the Winner card line's markup, and the check's wording.
