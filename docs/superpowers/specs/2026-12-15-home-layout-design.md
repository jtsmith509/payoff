# The home screen's desktop layout: two columns, a one-line welcome, the main event in one place

Approved by the owner on 2026-12-15 ("Run with it"). This amends §2 of `2026-12-14-game-hub-design.md` (the home
screen) for desktop widths. Page only: no engine, rule or save change.

## Intent

The owner, looking at week 1 of a new year: "This seems like an inefficient layout." Measured at 1440 × 900:

- The welcome note is about 230 px tall, so the night starts more than halfway down the first screen.
- This week's calls holds one or two rows, then about 450 px of empty space beside the night.
- The tiles are laid out as a row of five beneath. In week 1 only two exist (Top star, The big date), so both sit below
  the fold with three empty columns beside them.
- The main event's action appears three times: the top bar's button, the call row's Open, and the big panel's buttons.
- The big date tile repeats the top bar's next big show (its night and town).

Goal: the night, what needs the player, and the state of the promotion on the first screen of a laptop or desktop,
without scrolling.

## Approaches

- **A. One right-hand column (chosen).** Calls first, the tiles stacked under them, beside the night. Uses the space the
  calls leave; the tiles rise above the fold.
- B. Keep the row of tiles beneath, but compact everything. The empty column beside the night stays.
- C. Tiles across the top as a stats strip. The top bar already carries the stats; it would repeat them.

## The design

**Desktop (wider than 1000 px):**
- The grid is the big panel (left, three fifths) and one side column (right, two fifths). The side column holds This
  week's calls, then the tiles, two across, the Courier full width. A tile exists only when it has something to show, as
  today; no space is held for a missing one.
- The tiles lose their 190 px minimum height in the side column.

**The welcome (year from scratch only):** the takeover note becomes one strip: the crest, "You've opened <name>", the
opening line (who drafted how many, the first big show), a **Stan's note** toggle, and Dismiss. Stan's quote sits
behind the toggle. "January, year one: a territory from scratch." goes. *My call:* a storyline's takeover keeps its full
brief open, since it carries the scenario's terms and goals the player needs once; only the year from scratch folds.

**The main event in one place:** the big panel is the main event's call, so Home's calls list leaves out the main
event's own row (kind `call`). The panel's buttons on desktop: **Call the finish**, **Book every bout myself**, and an
**Other ways** disclosure holding Different pairing or format and Delegate… (as the phone already folds them). *My
call:* Call the finish stays on the desktop panel (the top bar's button is across the screen; the phone drops it
because the week button sits right below). When the calls list is empty only because the main event was left out, it
reads "Nothing else needs you this week."

*My call:* while an earlier answer is owed (the big panel's "First: <the owed call>"), the panel keeps the line and
drops its own Open; the calls list's row and the top bar's button both open it.

**The big date tile:** on desktop it drops the next big show's night and town (the top bar shows them). On a phone,
where the top bar doesn't show the next show, the line stays.

**Between 761 and 1000 px and on phones:** the layout is unchanged (no side column). *Ruled in the build:* the main
event in one place, the Other ways fold and the date tile without the night and town apply from 761 px up, wherever the
panel carries Call the finish and the top bar shows the next show; on a phone the main event keeps its row in the
calls, since the phone's panel has no Call the finish.

## Non-goals

- The tiles' contents, the calls' kinds or order (`callsFor`), the big panel's art and face-off.
- The week model (proposal B), the storylines' takeover text.

## Tests

- Unit: the calls Home lists (the main event's row left out; the empty line) in `hub-model.test.ts`.
- Browser: a new check at 1440 × 900 and 1280 × 800 on week 1 of a year from scratch: the side column sits beside the
  big panel; the calls and every tile are in the first screen; the welcome strip is at most 110 px tall and its note
  opens; no `call` row on Home; the big panel's Other ways holds the pairing link and Delegate…; the big date tile
  shows no night-and-town line on desktop; no sideways scroll. Existing checks that open the main event through its
  row move to the big panel or the week button, not deleted.
