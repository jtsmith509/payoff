# Management at 360 px: the boards as rows on a phone

BACKLOG 78, the mobile milestone's second part. Designed with the owner on 2026-12-13, one question at a time; the owner
approved the design in conversation ("It's OK. Go.").

## Intent

The mobile playtest of 0.65.0 found the management screens unusable on a phone: the Roster is 1,526 px wide, Underpaid
1,468, Feuds 1,039 and Free agents 880, in 372 px of screen, and every action (Raise, Release, Turn, Sign, Book) sits at
the end of a horizontal pan. On a phone a player should find a person or a feud and act on them at a glance, with no
sideways scroll; comparing grades across the whole roster becomes something chosen (Compare), not forced.

Roster, Free agents and Feuds are one shared component, `simTable` (`packages/web/src/main.ts`); the playtest's
"Underpaid" is the Roster with its Underpaid filter on. Rows are built once, in that component, and every board that
opts in gets them, behaving the same way.

## Goals

- At 760 px wide or less, the Roster, Free agents and Feuds boards show **rows**, not the table: no horizontal scroll
  on the page or in the board, every action one or two taps away.
- A **Rows / Compare** toggle keeps today's full table one tap away on a phone.
- Sorting still works without column headers, and the sorted figure is always visible on the row.
- A feud's plan opens as a **full-width sheet** on a phone.

## Non-goals

- Desktop and any width over 760 px: unchanged.
- The "start a feud" picker (`feud-start-table`) and the card builder's Matchups board: not named by the backlog, and
  Matchups was reshaped by the builder's phone work. They don't opt in.
- The Office's Underpaid list (already rows) and the wrestler profile (tapping a name does what it does today).
- No engine change, no new information: a row shows only what the table already shows at the same difficulty.

## Anti-goals (a failure even if it works)

- A row that tells more than the table at the same level (a number on Hard where the table shows a letter).
- Two different looks or behaviours for the three boards.
- Actions lost: every action the table offers on a row is reachable from the phone row, with the same disabled states
  and the same reasons.
- A filter, sort or search that behaves differently between Rows and Compare.

## Approaches considered

1. **Column hints.** Each table column says which line of a phone row it belongs on; `simTable` assembles rows from the
   same columns. Cheapest for new tables, but the rows the owner chose are not a subset of the columns: Underpaid's line
   leads with a composed deal phrase, marks gather several columns into words, and the ⋯ menu gathers the action cell.
   The hints would grow into a second layout language.
2. **A row renderer per board, one shell (chosen).** `simTable` owns everything shared: the switch at 760 px, the
   Rows / Compare toggle, the Sort control, the list markup, the ⋯ menu, the bold sorted figure, the count, search,
   chips and Show more. Each board passes a small `phone` option that returns its row's parts (line 1 extras, line 2
   items, actions). Each board's content is explicit and testable; the behaviour is shared.
3. **CSS only.** Restyle the table's rows as grids under a media query. Cheapest, but it can't build the ⋯ menu, the
   composed Underpaid phrase or the bold sorted figure, and re-laid-out table cells read badly to a screen reader.

The owner handed over how it is built; approach 2 is the builder's pick.

## The design

### 1. When rows appear

Rows replace the table when the window is **760 px wide or less** (the width the page already treats as a phone,
`main.ts` Inbox) and the board passes `phone`. Crossing 760 px (rotating a phone, resizing a window) redraws the board in
the other mode, keeping sort, filters, search and Show more. Over 760 px the board is exactly today's table, toggle and
Sort control absent.

### 2. A row

Two lines, one row per person or feud, the whole row at most the screen's width:

```
Roster        [face] Sid Tully  Champion · booked              [⋯]
                     Ring B · Talk C · Look A · Pot B+ · SP 42 · feud · on card
Underpaid     [face] Sid Tully                                 [Raise]
              (filter on) $900/wk · 2 pts · to wk 40 · Underpaid, sore · SP 42
Free agents   [face] Abe Slade                                 [Sign]
                     Ring B · Talk D · Look B · Pot A · asks $1,200 · 3 pts
Feuds         [face][face] Tully vs Slade                      [Book this feud]
                     Heat ▲ B · built 5 wk · Eligible · next payoff Oct 25
```

- **Line 1:** the portrait (the same `face()` as the table, 28 px; a feud shows both), the name (the table's own name
  cell: ring name, Champion badge, booked mark), and the actions at the right end.
- **Line 2:** the board's figures as short "label value" items joined by " · ", wrapping onto a further line rather than
  scrolling if the screen is narrower than the content.
  - **Roster:** the side as the Side column says it (face, heel, "face → heel this week" while a turn is drafted,
    "turned, 77% there"), Ring, Talk, Look, Potential, Star Power, then marks in words: in a feud, on the card,
    unavailable (its status word), underpaid.
  - **Roster with Underpaid on:** the deal leads, in the deal cell's own words (the weekly guarantee and points, "to
    week N", and its Underpaid or "Underpaid, sore" mark; no dollar shortfall, which the table never shows), then Star
    Power. *(Builder's call after the check: the conversation's sketch said "short $300", which the no-new-information
    rule rules out.)* While that filter is on, the row's **Raise** button sits on the row itself instead of in the ⋯ menu (where a
    raise is possible; the others stay in the menu).
  - **Free agents:** the side, Ring, Talk, Look, Potential, the ask (guarantee and points); the allowance's charge
    while the opening allowance lasts.
  - **Feuds:** heat (with its change), weeks built, status, next payoff date, and where it's booked this week ("Loop
    main", or "not booked"); a pending feud its start, an ended one its week and reason, as the table's Status cell says
    them. Line 1 is the two portraits and "A vs B" with at most the cell's first label (Hottest feud, Eligible for a
    payoff, the booker's pick) as a badge; the premise line and the origin badge live in the sheet (6), which opens on
    the feud's name.
- **Every value is the table's own text** at the same difficulty: grades, heat letters on Hard, the deal's words as
  `dealCell`/`worthText` give them. The row reuses the column's cell or its text function; it never formats a number
  the table doesn't show.
- Columns that appear **only in Compare:** Face and Heel grades, Age, Style, Record, Division, Deal (but under
  Underpaid), Pay/wk, Progress, December, Last result, This week (but as the "on card" mark). Their clickable parts
  (Pay/wk's check and envelope, the Underpaid mark's fold with its second Raise) are reached through Compare; the row's
  own Raise covers the fix.

### 3. The ⋯ menu (Roster)

One **⋯** button per Roster row (`aria-label` "Actions for <name>", `aria-haspopup="menu"`, `aria-expanded`). It opens a
small menu under the button holding the row's existing buttons: **Turn face/heel, Raise, Release**, the very buttons
the table renders (same ids, same greyed-out states and titles, same drafts: Release keeps whatever confirmation it has
today). Escape, tapping outside, or choosing an action closes it; focus returns to the ⋯ button. Only one menu is open
at a time. The menu holds exactly the buttons the table renders for that row (greyed ones included, with their
reasons); a row for which the table renders no button (an away wrestler with nothing to release, or any row away from
the Office step, where the table has no action column) shows no ⋯. Free agents (Sign) and Feuds (Book this feud) have one action each and show it on the row.

### 4. Rows / Compare

On a phone, the tools row (search, chips, count) gains a two-way **Rows | Compare** control at its end. Compare is
today's table, unchanged (names and actions pinned, horizontal pan inside the board). The choice is kept per board with
the board's list state (the same `listState` and `localStorage` key), so it survives a reload. Over 760 px the control
is absent and the table shows.

### 5. Sort without headers

In Rows mode a **Sort** dropdown sits beside the toggle, listing the table's sortable columns by name (the column's
`name`, else its text label) with the direction as a second option or a reverse button. It reads and writes the same
list state as the headers, so a sort chosen in Compare carries to Rows and back. **Line 2 shows the sorted figure in
bold**; sorting by something line 2 doesn't carry (Age, Pay/wk, Record) **appends** that figure, bold, to the end of
line 2.

```
Sort: [Talk ▾] [↓]                       [Rows | Compare]
[face] Sid Tully                                       [⋯]
       Ring B · **Talk C** · Look A · SP 42 · feud
```

### 6. A feud's plan as a sheet

On a phone (760 px or less, in Rows **and** in Compare, since a fold inside a 1,039 px table is the problem), the
feud's plan (today's fold, `feudFold` / `pendingFold`) shows as a **full-width sheet**: a modal `<dialog>` the screen's
width, its own scroll, a Close button at the top, the feud's names, premise and origin as its heading. The sheet is
how an open feud draws on a phone: it shows whenever `feudOpen` names a feud on the board, so it stays open through
the fold's own renders (Take it over, change storyline, the ending, Drop and its Undo) exactly as the fold does on
desktop, and anything that sets `feudOpen` from elsewhere (starting a feud, View feud on a wrestler card) opens it.
Close or Escape sets `feudOpen` to null and returns focus to the row's name. A dialog opened from inside (Pin a plan)
stacks on top of the sheet. Over 760 px the fold stays under the row, as today.

## Constraints

- Page only (`packages/web`); engine, saves and constants untouched; no save migration.
- Element ids of every action and toggle stay as they are (`turn-<id>`, `raise-<id>`, `release-<id>`, `sign-<id>`,
  `feud-book-<a>-<b>`, `feud-toggle-<a>-<b>`), in both modes, so the browser suite and focus restoring keep working.
  New ids follow the board's id: `<board>-row-<rowId>`, `<board>-menu-<rowId>`, `<board>-view-rows`,
  `<board>-view-compare`, `<board>-sort`.
- Hard and Easy show the same information on a row as in the table (see 2).
- Light and dark themes; touch targets at least 44 px tall for ⋯, Sort, the toggle and row actions; screen readers get a
  list (`ul`/`li`) with each row's name as its accessible label, the sorted value announced in the row's text.
- Reduced motion: the sheet and menu open without animation when the player asks for less motion.
- Bundle size: no new library.
- Browser checks run at 390 px today: checks that click a Roster row's Turn, Raise or Release at phone width open its ⋯
  menu first; the suite migrates as part of the work.

## Left to the builder

- The exact shape of the `phone` option (a function returning line-1 extras, line-2 items with their sort keys, and
  the actions) and how `simTable` maps the sorted column to a line-2 item.
- Whether the ⋯ menu is a `<dialog>`, a popover or a positioned list, provided the behaviour in 3 holds.
- How the Sort control shows direction (a second select, a reverse button or "Talk ↓/↑" options).
- Spacing, type sizes and the row's divider, within the page's existing tokens.
- Tests: one new browser check at **360 × 780** proving, for Roster, Underpaid, Free agents and Feuds: no horizontal
  scroll (document and board `scrollWidth` ≤ the viewport), each action reachable (⋯ → Raise drafts the raise; Sign; Book
  this feud), Compare shows the table and Rows returns, a Sort change bolds the sorted figure and carries to Compare, and
  the feud sheet opens and closes with focus back on the row; a desktop check that nothing changed over 760 px; unit
  tests for any pure helper (line-2 assembly, the sorted-figure rule).
