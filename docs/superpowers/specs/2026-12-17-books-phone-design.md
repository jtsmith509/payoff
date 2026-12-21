# The Books on phones (Polish Audit, release 3, Version 228)

Status: draft for the owner's approval. Page only: engine, constants and saves unchanged.

## Intent

The Books are where the owner checks whether the territory is working: which towns draw, what each week cleared, what television is worth. On a phone today they read badly:

- **Sideways scroll inside tables.** Measured at week 51 of Road to December and week 13 of Channel 6:
  - Circuit returns is 376–386 px wide inside a 320 px box at 390 px (inside 250 px at 320 px). The ticket price and the forecast are off-screen.
  - Payroll is 303 px inside 250 at 320 px.
  - The occupancy table is 307–313 px inside 250 at 320 px.
  - Who draws where is 312 px inside 250 at 320 px.
- **No way to get around.** The Books run 4,849 px (Road, week 51) to 7,060 px (Channel 6 at 320 px). They have up to eight sections and nothing at the top to reach them. The outside audit measured 7,821 px at week 51.
- **No order controls on the long lists.** The occupancy table grows by about 5 visits a week (55–61 rows by late season). The television ledgers grow by one broadcast a week. Neither can be narrowed to a town or ranked by how full the house was.

The audit (2026-12-15, page 7, "Tables for reading the record") asks for:

- section links;
- tables that fit;
- sorts and filters on the record tables;
- keeping dates and totals when the order changes.

The owner chose a narrower release than every control the audit lists:

| Question | Owner's choice |
|---|---|
| Scope | **Fit, links, long lists.** Every Books table fits; a jump list at the top; sorts and filters only on the long lists. The short ledgers keep their fixed order. |
| Navigation | **Sticky jump row.** A row of short section names under the Books heading, pinned while scrolling. Every section stays open. |
| Table fit | **Keep columns, stack figures.** Tables stay ledgers with right-aligned figures read down a column. On a phone a secondary figure sits under its partner in the same cell. |
| Long lists | **Town (or station) filter + sort, latest 10.** A picker and a Sort picker above each long list, the latest 10 shown, then "Show all N". No search box. |

## Goals

1. Each Books table fits its box at 320, 360, 375, 390 and 430 px, with no scroll inside the table and no page scroll. The tables are:
   - Circuit returns (`.visits-table`);
   - Weekly accounts (`#books-table`);
   - Payroll (`#payroll-table`);
   - the occupancy table (`#occupancy-table`);
   - the TV deal table (`#tv-table`);
   - the TV archive (`#tv-all`);
   - Who draws where (`#draws-table`);
   - the title lineage;
   - Past years;
   - any table inside Records.

   Every figure stays readable, nothing is clipped and no cell overlaps another.
2. A jump row lists the sections the Books show this week, in page order, under short names: Returns · Accounts · Crowds · TV (or the station's short name) · Draws · Records · Title (or the belt's short name) · Years. Tapping a name scrolls its section's heading into view under the pinned row and focuses that heading.
3. The occupancy table and the TV ledgers get the following controls.
   - A **Town** picker on the occupancy table and a **Station** picker on the TV archive, the station picker only when the archive holds more than one station.
   - A **Sort** picker:
     - occupancy: Newest, Fullest (percent), Most seats;
     - TV: Newest, Audience, Net.
   - The first 10 rows in the chosen order, then a "Show all N" button.
4. Dates and totals never change with the order. The section's lead sentences and summary figures describe every row, not the shown ones. Each row keeps its date.

## Non-goals

- Sorts or filters on the short ledgers. These keep their fixed order: Circuit returns (route order), Weekly accounts (newest first), Payroll, Who draws where, Records, lineage and Past years.
- The Active feuds table on the Feuds tab: the next release, with the rest of the audit's decision tables.
- The Night by night Back button and the Classic results table inside a week's report. Both are separate BACKLOG 97 items.
- A type scale, the Contracts column split, forecast disclosures and label proofreads. Also separate BACKLOG 97 items.
- Folding sections.
- The desktop's look beyond the jump row (shown at every width, pinned only on a phone) and the long lists' controls (*my call*: the occupancy table and the TV ledgers are just as long on a desktop, so their pickers and their 10-row limit apply at every width, and one remembered sort serves both widths).

## Anti-goals

- A ledger that becomes cards. The owner chose columns: figures still read down a column.
- A figure moved out of view behind a fold or a tap, or a total that changes when the order or filter changes.
- A filter or sort that survives into a state the player can't see. The pickers always show their current value, and "Show all" goes back to the first 10 whenever either picker changes.

## Constraints

- Page only. `packages/web/src/main.ts`, `page.html`, and helpers in their own small modules with unit tests (the Version 226/227 pattern: `list-sort.ts`, `phone-rows.ts`).
- 1952 era words. Never "taped", "audition", "pilot fee" or "episode" in page strings (the era-words test). Minus signs are U+2212.
- Phone width rule: ≤760 px, the same rule Version 227 uses. Controls are at least 44 px on phones and coarse pointers (Version 227's rule).
- The existing ids stay. Browser checks and the paper's links land on `books-visits`, `books-money`, `books-crowds`, `books-tv`, `books-draws`, `books-records`, `books-title` and `books-years`, and on `occupancy-table`, `tv-table` and `tv-all`. `openRecords` scrolls to `books-records` and must still land under the pinned row.
- The occupancy table stays inside its "Occupancy as a table" fold, with its controls inside the fold too. Opening a cell of the occupancy grid still opens that night.

## Approaches considered

**Navigation**
- **Sticky jump row** (chosen): one tap to any ledger; the page stays long.
- **Folded sections:** a short page, but reading two ledgers takes two opens.
- **Both:** the most moving parts.

**Table fit**
- **Keep columns, stack the secondary figure in its partner's cell** (chosen): an accountant's book.
- **Version 227 two-line phone rows:** consistent with the decision lists, but loses reading down a column.

**Long lists**
- **Town or station picker plus Sort, latest 10** (chosen).
- **The full shared list kit** (search, Filters chips, Sort, count): heavy inside a ledger.
- **Latest 10 and Show all only:** leaves "which town draws" to scrolling.

## The design

### Jump row

```
THE BOOKS                         LAST CLOSED WEEK 12
Returns · Accounts · Crowds · Channel 6 · Draws · Records   ← pinned at ≤760 px
```

- **Markup.** A `nav` with `aria-label="Books sections"` and id `books-jump`, placed after the Books heading and totals.
- **Contents.** One link-styled button per section on the page, in page order. The row scrolls sideways if it overflows. This is the one sideways scroll allowed, with its own controls.
- **Pinning.** At ≤760 px it is `position: sticky` just under the top bar. A section's heading scrolls to sit just below the row, by `scroll-margin-top` on each section heading set from the row's height.
- **Focus.** Tapping a name moves focus to the section's `h3` (already `tabindex="-1"`).
- **Current section.** The section in view is marked by `aria-current="true"` on its name, updated on scroll.
- **Desktop.** On a desktop the row shows unpinned.

### Fitting the ledgers (≤760 px)

| Table | Change |
|---|---|
| Circuit returns | The price moves under the house strip in the same cell. The forecast range and its verdict move under the night. When the main event is shown per row, it sits on its own line under the row's figures, spanning the row. |
| Payroll | *My call*: it has no secondary figures, only long row labels and long Renewals and Jumped text. It gets wrapping only, with the year columns right-aligned. If it still spills at 320 px, the long notes move to a line under their row. |
| Occupancy table | "1,800 of 2,500" stays in Seats filled, and the percent full sits under it. The week moves under the town. This takes the table to 2 columns on a phone. |
| TV deal table and archive | Audience and Net stay right-aligned. The Aired note wraps inside its cell, and the week sits above the Aired note. |
| Who draws where | *My call*: four text columns, no figures. Wrapping only if it then fits at 320 px. Otherwise Signal goes under Town and Next under Best main event, giving two columns. This is not a figure column, so the "read down a column" rule doesn't apply. |
| Lineage, Past years, Records | Checked at 320 px. Any that spill get the same treatment. |

The desktop keeps every column as it is.

### Long lists: occupancy and TV

```
Occupancy as a table ▾
  Town [All towns ▾]   Sort [Newest ▾]
  Millbrook   Wk 51 …  2,500 of 2,500 · 100%
  … (10 rows)
  [Show all 61]
```

- **Rows.** Each row is one town on one night (Saturday and the Classic apart, as today).
- **Town picker.** Offers All towns, then each town once, in the order the table first meets it today, which is the circuit's order.
  - *My call*: picking a town shows all of that town's rows, its loop nights, its Saturdays and its Classic, each still labelled as today ("Millbrook · Saturday").
  - A town that only hosts Saturday or the Classic is listed like any other.
- **Sort orders.**
  - Newest: week descending, then route order.
  - Fullest: percent full descending.
  - Most seats: attendance descending.
- **Ties** break by newest week, then town name.
- **Show all.** "Show all N" names the count after the town filter. It returns to 10 when either picker changes or the Books are reopened.
- **Remembered.** The Sort value lasts for the session in the page's memory (as the Talent sorts do), not in the save.
  - *My call*: the Town and Station filters reset to All when the Books are reopened, so a filter never waits unseen inside a closed fold.
  - While the Books stay open, a fold whose filter is set names it on its summary line ("Occupancy as a table · Millbrook").

**TV ledgers**
- Both the deal table and the archive get Sort: Newest, Audience, Net.
- Only the archive offers Station, and only when it holds more than one station.
- Both show the latest 10 and "Show all N".
- The money lines above them (`#tv-money`, `#tv-all-money`) always count every broadcast.

### Accessibility

- The pickers are labelled `select` elements, or the Talent Sort picker's component if it is a select-like control: the builder reuses whichever the Talent views use.
- A change to a picker announces the new count through the existing polite live region.
- Show all moves focus to the first newly shown row's first cell link, or keeps it on the button's replacement.

## Left to the builder

- **Jump row.** The exact sticky offset under the top bar and More sheet. How `aria-current` is computed (IntersectionObserver or a scroll handler).
- **Payroll and Who draws where.** Which figure is secondary in each, read from their columns.
- **The picker component.** Reuse the Talent Sort picker if it fits a ledger, else a plain labelled `select`.
- **Unit tests.** The pure order and filter helpers get unit tests, e.g. `ledgerRows(rows, { town, sort, all })`.
- **Browser checks.**
  - Each table at 320 and 430 px: `scrollWidth <= clientWidth` and no overlapping cell text.
  - The jump row: tapping each name puts its heading in view and focuses it.
  - The occupancy and TV controls: count, order, Show all, and totals unchanged.
  - `openRecords` landing under the row.
  - The desktop at 1440 px unchanged except for the row.
