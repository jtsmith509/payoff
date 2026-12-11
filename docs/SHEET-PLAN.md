# This Week in the Books' hand (plan, D180)

**Status (2026-12-05): the first release is built (I249): the shared rules with slice 1.** Cards as a running order (slice 2) is next, as its own release. The designer's answers are at the end.

**The finding.** The Books feels like something Harbor City Wrestling made for its own office. This Week, where the player spends most of their time, feels like a web dashboard wearing the same colours.

The giveaway isn't one rounded corner or one font. It's that **different jobs get the same treatment**: every thought sits in its own box, several colours each say "look here", repeated modules flatten the stakes, everything gets an icon or a chip, and small grey copy does the explaining.

A schedule, a ledger, a talent file and a gate report should each have a layout suited to how the player uses it. Bringing This Week and Cards closer to the Books does more for the game than new fonts or more art.

**Reviewed:** build 0.41.0 at desktop size. Screens:
- the title screen and New Game;
- the weekly Office and its results;
- Feuds and Roster;
- a wrestler's file and the letterhead;
- the Books and the empty Inbox.

## The shared rules (slice 1, with This Week)

| Element | Rule |
|---|---|
| **Sections** | An ordinary section is spacing and a horizontal rule, as in the Books. A box is for a document, a dialog, or a warning that needs one. Rounding stays on controls. Depth is for an actual overlay, like a file opening over the roster. |
| **Attention** | **One selection treatment** throughout: an outline or a left mark, with the planner's pale blue fill removed. **Rust** is the primary action only. **Amber** is a decision that needs attention. **Red** is a loss or a broken rule (a price you can't pay is neither: it is ink). **Indigo** is the help layer and nothing else (D208). Ordinary statuses are ink. A coloured marker always carries a word. |
| **Type** | Big Shoulders Display for the wordmark, major headings and posters; Public Sans for controls and data; the italic serif for letters, programs and authored passages. 14–15 px working text, 12–13 px secondary labels, tabular figures in tables. |
| **Links and focus** | Links are underlined. Keyboard focus has a visible ring. |
| **Icons** | An icon names a state or an object. Text tabs with an underline; no icons on the tabs or the Office → Cards → Run steps. |
| **Copy** | The decision or the fact goes in the main line. Judgment sits beside the control it affects, in a character's voice; how a rule works goes in the screen's help card (D208). |
| **Who says it** (D183) | **Facts in the interface, judgment in the characters' voices, mechanics on demand.** Plain labels for the facts (Winner, Finish, Minutes); the booker says why, the office says what happened at the gate; the numbers behind a line wait in a closed, keyboard-reachable details box. The test for every line: does it help choose a bout, a winner, a finish or a time? Then it sits beside that choice. Does it explain a calculation? Then it goes in details. Does it repeat a button or a value already on screen? Then it goes. The first-week guide stays explicit. |
| **Game and help** (D208) | **The screen is the game; help looks like help.** A screen shows the world's facts, values and names, and the characters' judgment. How the game works (a rule, a limit, a formula, what a mark means) goes in the help layer: a dashed indigo button with a **?** mark beside the screen's heading ("How talent works") opens a help card with a **Help** kicker, its own indigo border and tint, and a close button; Escape closes it and nothing else. A rule never sits in the screen's own prose or in a footnote under a table, and help never borrows the game's look (no paper, no voices). A column header's tooltip may name what the column is; it never carries a rule. |
| **No template phrasing** (D208) | **A cell is a value, not a sentence.** No phrase repeats down a column: a condition that holds for many rows is said once, above the table, as a figure ("Hiring allowance: $0 left, for signings through week 8"), and each row shows only the value it bears on (the Charge). A cell never repeats its header ("reliable record" under Record is "Reliable"). Empty is "—", unread is "?", with the reason in the title. A button that can't be used is off, described by the line that says why, not by a note on every row. Money lines read as figures ("Room to hire: $525 a week · gate $1,050, payroll $525 (the last 4 weeks)"), with the caveats in the help card. The test: read one column top to bottom; if the same words come back, say them once. |
| **Advice, not choices** (D208) | **Nothing is set in the owner's name.** A choice with consequences (a signing, a release, an answer to a letter) starts empty; the office's or the booker's pick is said beside it in their words, and the step waits for an answer the week can't go on without. Handing the week off is the one way to let the office choose. |
| **Art and motion** | Pixel art on scenario covers, venues, portraits and objects that open. Short transitions for an action finishing or a document opening. Working screens stay quiet; the reduced-motion setting holds. |

## Slice 1: the weekly results and the Office as one sheet

- **Results line first:**
  - "Harbor City sold out" as the headline, then "6,909 paid · +$924 net" on one line beneath it.
  - A row per town that needs one, such as "Lone Pine · 156 paid · 26% full", with **View gate**.
  - The longer reading moves into the gate report.
- **The Office as one ruled form.** Ticket price, talent and the December budget on one sheet. The budget becomes a compact grid headed **Item / Committed / Change / Effect**, with dollar fields in place of the two wide zero-filled inputs, and no rail around the section.
- **The guide's steps at their controls:**
  - the winner lesson above the winner choice;
  - the finish lesson beside the finish comparison;
  - "Got it" as one line beside the results or the Feuds link.
  Skip stays, and focus stays visible.
- **The Office stays open until the week runs (question 1):**
  - **Review cards** commits nothing. The Office folds to one line, for example "$1.50 · no signings · budget unchanged", with **Change**.
  - Changing it after the cards are built keeps the owner's bouts. Only the booker's untouched bouts are proposed again, and the page says which.
  - The week commits at **Run**, as now.
- **The footer:**
  - one obvious next action, **Review cards**, on the right, with **Delegate…** beside it holding the existing choices;
  - the left side shows only pending changes;
  - reset appears only when there's something to reset.

## What the first release built (I249)

- **The shared rules** on This Week: the desk on a rule with no card around it; one selection treatment (outline and a left mark, no fill); rust only on the primary action; amber for the guide and what needs attention; ink for statuses, tabs and the current step; 14.5px working text; underlined links; the same focus ring; text tabs and steps.
- **The results line:** the headline, "9,135 paid · +$2,357 net", and a row with View gate for each town under a third full.
- **The Office as one sheet:** price, talent and the December budget on one ruled form; the budget grid (Item / Committed / Change / Effect) with dollar fields; no rail.
- **Editable until Run:** Review cards commits nothing; the Office folds to its line with Change on every later step and reopens as it was set. The owner's bouts survive a change and the booker's are booked again, and the Cards say which.
- **The guide at its controls,** and **the footer:** Delegate… beside the one primary; the left side only the changes; Reset only when there's something to reset.
- **Left for later:** the rules reach the other tabs with their slices (Cards next). The held Cards live in the page, not the save, so a reload while the Office is reopened loses the owner's held bouts.

## Slice 2: Cards as a running order

- The bouts in one row structure, with aligned columns: opponent, winner, finish, time.
- The active bout expands in place.
- The finish comparison as three rows (**Clean / Dirty / DQ**) against three columns (**Heat / Star power / Crowd**).
- The booker's reason appears once, under the finish he suggests.

## Slice 3: Feuds

- **One feud list and one selected plan.**
  - The list has columns for **Feud / Heat / Weeks built / Earliest payoff / This week**. It's used for filtering, sorting and opening a feud, in place of Running Feuds, All Feuds and the wall of matchup pills.
  - The December headliner sits above the selected plan.
- **The whole calendar at a glance.**
  - A thin date strip or a compact vertical schedule replaces the row of 148-pixel week cards.
  - Landmarks are called out: the big shows and **Dec. 20 · Lamplight Classic**. The destination is visible on entry.
  - The selected week shows its winner, finish and heat in full.
  - Repeated weeks read as one line, for example "Radford wins dirty, Weeks 41–46", each still editable.
- **The warning at its date:** "Projected heat 3.79 · feud goes stale before Dec. 20", in words, at the payoff date or candidate it applies to.
- **The town map** stays beside the schedule, in its muted palette, with the forecast table aligned to it.

## Slice 4: the title screen and New Game

- **The first screen** is composed around the wordmark, the art and the main menu, with the ring inside the first view.
  - The save line is short, for example "Harbor City Wrestling · Week 41"; the scenario and difficulty are in Load Game.
  - The build, contact, credits and save notice go to a compact About area, and motion to Settings.
- **The scenario picker as an index:** ruled rows on one surface with the era above the list and a clear selected state. The selected scenario's art and title do the selling.
- **Art that names the scenario before the text does:**
  - Road to December keeps the snowy marquee;
  - Channel 6 gets a studio camera, ring ropes and an **ON AIR** lamp;
  - The First Champion gets the belt, close up.
- **Goals and difficulty where they matter:** the selected scenario's goals sit under its art, and one line under the difficulty, for example "Normal · Staff give you forecast ranges." The booking philosophy goes into Advanced setup.

## Slice 5: Roster and the portraits

- **Default columns:** Wrestler / Side / Style / Ring / Talk / Look / Star power / This week.
  - Scouting and contract details get their own column views, or live in the file.
  - The name stays in view when a wider view scrolls.
  - Face / Heel is one selection; the less common filters go under **Filter**.
- **Portraits (question 3):** one square portrait per wrestler, in the Talent File's clipped-photograph treatment, used in the Roster, the feud list, the cards and the file.
  - The Weasel and The Midnight Condor come first.
  - The rest of the roster follows once both read apart at table size.

## Slice 6: the Books' structure elsewhere, and the Inbox

- **The weekly gate report** in the ledger's structure. The payoff checks (D179) and the bookkeeper's memos sit behind the figures they explain.
- **The Inbox as a correspondence tray:** a **Correspondence** heading and a clear empty line. Items in a dated list with sender and subject; the open telegram or memo carries the period styling.

## The designer's answers

1. **When the Office commits:** at **Run**. It stays editable until then, so Review cards commits nothing.
   - Declined: keeping the lock with a clearer button name.
   - Declined: locking at the first changed bout.
2. **The first release:** the shared rules with slice 1 (the results line, the Office sheet with its new commit point, the guide at its controls, the one-action footer). Cards as a running order is the next release.
   - Declined: all of This Week at once.
   - Declined: the shared rules alone across every screen first.
3. **Portraits:** square everywhere, one portrait per wrestler in the file's treatment, The Weasel and The Midnight Condor first.
   - Declined: square portraits in files only.
   - Declined: keeping the round avatars for now.

## Order

The shared rules and slice 1, then slice 2 (Cards), then Feuds (slice 3), the title and New Game (4), Roster and the portraits (5), and the gate report and Inbox (6). Each is a page release: the engine doesn't change. The Office's new commit point replays the week's decisions from its start, as the page's step machine already does.
