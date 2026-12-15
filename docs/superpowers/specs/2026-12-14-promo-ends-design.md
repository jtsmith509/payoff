# Promos that open and close the show — short design

Status: decisions settled with the owner, 2026-12-14 (BACKLOG 81). Design awaiting approval.

## Why

BACKLOG 81: the owner chose (2026-12-13) that the show's opening and closing promos earn something of their own. The
first release gave them only a promo's own effects (option A); this is option B.
- **The opener warms the house:** a small lift to the night's first bout.
- **The closer sells the next show:** a small lift to the next show's crowd in that town.

## Decisions (the owner, 2026-12-14)

- "Build the rules now". These are rules underneath; the promo card redesign (how promos look) comes later and may
  restyle them.
- "He uses them on purpose". Stan opens or closes the show with a promo when it pays, so the season's balance may move.

## Goals

- **The opener.** A promo placed before the night's first bout lifts that bout's rating by a small amount.
  - "First bout" means the first in running order: the opener, at the bottom of the card as it reads.
- **The closer.** A promo placed after the main event lifts that town's next show's crowd by a small amount.
  - It is spent at the next show in the same town, whenever that is. One closer's lift at most is carried per town, and
    a newer one replaces it.
- **Sizes.** A promo harness run (`sim promos`) sets both lifts. My target: something a player notices, but smaller
  than one step of a feud's heat on the same bout.
- **Stan.**
  - He places a promo in the opening or closing spot when its lift is worth more than the same promo after its pair's
    bout. That uses the same value reading he already uses.
  - He still books at most one promo per building feud, on the loop card.
- **The player sees it.**
  - The promo editor's effects list a new line when the promo is in one of these spots, e.g. "Opens the show: first bout
    +N" or "Closes the show: next {town} crowd +N%". Easy shows ranges, Normal numbers, Hard words only, as the other
    effects do.
  - The results name the lift where it landed.

## Constraints

- These are new rules, so they bump the engine version and go on new games only. Older saves keep today's promos, as
  the promo rules did in D211.
- **Balance.** Rerun the season calibration. If any written scenario's win rate moves by more than 2 points, retune its
  goals back to the old win rates (the precedent: "goals retuned to old win rates").
- The calibration report and DECISIONS are updated.

## Non-goals

- No change to how promos look on the card; that is the promo card redesign.
- No managers or valets (BACKLOG 75 release 2).

## Approaches

- **Chosen: a flat lift per spot, sized by the harness.** It is simple to read and simple for Stan to value.
- Not chosen: a lift scaled by the speaker's Talk. It reads well, but it doubles what is already a talk-weighted effect
  and is harder to size.

## Left to the builder

- Where in the engine the lift applies:
  - the first bout's rating input;
  - the next same-town show's crowd input.
- The exact sizes, from the run.
- The wording of the editor's lines, following the existing effect lines.
