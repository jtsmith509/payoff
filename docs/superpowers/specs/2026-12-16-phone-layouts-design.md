# The Polish Audit, release 2: decision screens on phones (Version 227)

Page only. Engine, constants and saves unchanged.

## Intent

The Polish Audit (BACKLOG 97) found that the decisions a player makes every week are hard to reach on a phone or a narrow tablet. Call the main event's finish table squeezes three figures beside a long name. Start a feud and the matchup picker draw the full desktop table: names scroll off screen and the Start or Book button is hard to find. Talent's panel squeezes the table at in-between widths. Controls such as chips, search and sort are 24–36 px, below the 44 px a thumb needs.

This release makes those decision screens usable from 320 px up to desktop without changing what desktop looks like. The Books screens (Night-by-night, Circuit Returns, the Classic table, the budget row and the Show File tabs) come in the next release.

## Goals

1. **Call the main event's finish table becomes a card on narrow widths.**
   - Every finish's name, marks, Heat, star power and crowd stay readable.
   - Nothing overlaps.
2. **Start a feud and the matchup picker get phone rows.** They use the same two-line rows and Sort control that the roster, Feuds and Free agents already have.
3. **Every list with phone rows gets a Filters button.** On a phone, its filter chips sit behind one "Filters (N on)" button.
4. **Talent follows one width rule for the panel.** Below the width where the Booking view fits beside the panel, the wrestler opens in the sheet.
5. **Touch targets are at least 44 px.** This covers every control on these screens on a phone or touch screen.
6. **Version 226's five deferred minors are fixed**, each test-first.

## Non-goals

- The Books screens and their purpose-built tables (the next release).
- Any change to desktop layouts at 1000 px and above. The exceptions are All attributes' drawer (section 4) and taller targets on a touch screen (section 5).
- New sorting or filtering features. Phones get the same filters, behind a button.
- Engine, save or copy changes beyond the labels named here.

## Anti-goals

- No sideways scroll on these screens at 320–760 px, except Compare, which keeps its pinned name column and scrolls on purpose.
- A wrestler's name and the row's action are never off-screen or covered.
- The checkmark is never used for the booker's recommendation (audit p4). It marks only the player's own choice.

## Approaches (owner chose 1)

1. **Extend the phone rows we already have (chosen).**
   - The shared list (`simTable`) already draws two-line rows and a Sort control on a phone (D227) for the roster, Feuds and Free agents.
   - Start a feud and matchups get a `phone` config.
   - The Filters button is added to the shared list once.
   - The finish table becomes a card using styling only.
   - Desktop is untouched, and every list behaves the same way on a phone.
2. **Restyle the existing tables into cards using styling only.**
   - This is the cheapest option.
   - It loses the sort, which lives in the column headers.
   - These two lists would behave differently from the lists that already have phone rows.
3. **Build new card screens for each decision.**
   - This gives the most freedom.
   - It repeats the search, sort, filter and count logic in more places.

## The design

### 1. Call the main event: the finish card

When the finish table's own width is 540 px or less (a container query on `.finish-table`), each finish row (`#step-finish .ft-row`) becomes a card:

```
┌───────────────────────────────────────────┐
│ Time-limit draw         ✓ Selected        │
│ [Stan's call]                  Heat 2.39  │
│ Star power  Logan 0 · Rourke 0            │
│ Crowd       Wants a rematch               │
└───────────────────────────────────────────┘
```

**Layout**
- **Line 1:** the finish name (long names wrap) and the player's choice mark on the right. When the row is pressed, the mark reads "✓ Selected".
- **Line 2:** the booker's mark and any plan mark on the left, and Heat on the right. The heat figure is right-aligned, with its label visible.
- **Below:** Star power and Crowd, each with a visible label and full width.
  - Today these labels are `so-k sr`, visible to screen readers only; in the card they become visible.
  - On Hard the card shows Feud and Crowd, matching the table's two columns.
- The column header row (`.ft-head`) is hidden in card form.

**Marks**
- The booker's mark (`badge booker-call`: "Stan's call", "booker's call", "your plan") keeps its outlined tag shape and is at least 12 px.
- The ✓ appears only on the player's pressed row.

**Other**
- The whole card stays one button with the same id, so its tap target and keyboard behaviour don't change.
- The note explaining why a finish is unavailable (`ft-off`) and the tie note sit under the card, full width.
- Above 540 px the table is unchanged.

### 2. Phone rows for Start a feud and the matchup picker

Both lists pass `phone` to `simTable`, like the roster.

**Start a feud (`feud-start-table`)**
- **Line 1:** the pair's faces, then "A vs B" (wrapping), then Start on the right.
- **Line 2:** "Heat 1.00 · First match 2.25–3★".
  - Hard: "Heat warm"; no first match.
- **Line 3 (new):** the style note, full width, muted. This is an optional `note` on `SimPhone`. It is shown only when styles are on.
- A cooling pair keeps "Cooling down: only you can start it" under the names.
- The count keeps today's wording ("25 of 91 shown · 91 in all" while paged).
- Start a feud has no filter chips today and gets none. It has search and Sort, but no Filters button.

**Matchups (`matchups`)**
- **Line 1:** faces, then "A vs B", then Book on the right (or "Booked ✓", pressed).
- **Line 2:** "Stars 2.25–3 · Heat warm → hot ▲ · Feud 4 wk · Can end · 14 min".
  - An item with no value is dropped.
  - Hard shows no stars.
- The sides and "same side" line stays under the names, muted.

**Both lists**
- Sort is the shared Sort control: Pair, Proj. stars/First match, Heat, Feud, Min. It follows the list's sortable columns.
- **Compare:** the roster's Rows/Compare toggle exists because it has many columns. These two lists don't need Compare, so they show Rows only and no toggle. (My call: their tables have five or fewer columns, which phone rows already cover.)

### 3. Filters behind one button (every list with phone rows)

On a phone (`PHONE_QUERY`, ≤760 px), the list's control row is:

```
[ Search pairs…                     ]
[ Sort: Proj. stars ▾ ][↓]  [ Filters (2 on) ]
```

**Layout**
- Search sits on its own full-width line.
- Sort and direction sit with Filters on the line below. Every control is 44 px high.
- When the list has no filters, the Filters button is left out.

**The Filters button**
- It toggles a panel holding today's chips at 44 px (`aria-expanded`, `aria-controls`).
- The panel holds the same filters, groups and Clear filters as desktop.
- The button's label counts the chips that are on: "Filters" or "Filters (2 on)".

**Panel behaviour**
- The panel stays open while chips are tapped, and its open state is kept for the page's life (not saved).
- A filter change redraws the rows below, not the panel.
- Escape closes the panel and returns focus to the button.

**Scope:** this applies to every list with phone rows and filters: the roster, Free agents, Feuds and matchups. Start a feud has no filters. Desktop keeps the chips in view as today.

### 4. Talent: one width rule for the panel

**The rule**
- A new `SHEET_QUERY = '(max-width: 999px)'` decides where the wrestler opens: below 1000 px, every view opens the wrestler away from the table.
- At 1000 px and above, the panel stays beside the table, except in All attributes.
- **All attributes** uses the table's full width at every width.

**How it opens (owner: side drawer)**
- **On a phone (≤760 px):** today's full-screen sheet (`dialog#talent-sheet`).
- **Above 760 px:** the same dialog as a side drawer.
  - It is 360 px wide (never wider than the screen less 16 px), full height, over the right edge, with Close at the top. The table stays visible on the left.
  - It is modal: focus stays in it, and Escape or Close shuts it.
  - (My call: the drawer also serves 761–999 px, where a full-screen sheet would hide a tablet's table.)
- The sheet or drawer opens only when the player taps a row or presses Enter or Space on it.
- Switching view or crossing a width keeps the pick but never opens the sheet or drawer by itself.
  - Where the panel shows, it shows the pick.
  - Where the sheet or drawer is used, the row stays marked and the next tap opens it.

**Unchanged**
- Phone rows still start at ≤760 px (`PHONE_QUERY`).
- At 761–999 px the table shows its columns at full width.

**Focus**
- Closing the sheet or drawer returns focus to the wrestler's row, as on phones today (check 264).
- When the width crosses 1000 px, or the view changes to or from All attributes, the page redraws (as it does for the phone query).

### 5. 44 px targets

On a phone (≤760 px), and on any coarse pointer (`(pointer: coarse)`) at any width, these controls are at least 44 px high and wide (with padding where the glyph is small):
- filter chips;
- search boxes;
- Sort select and its direction button;
- the Filters button;
- Talent's view tabs (36 px today);
- the row buttons Start, Book and Book this feud;
- the sheet's and drawer's Close;
- the finish cards and the falls-score chips (`#falls-score`).

The roster's Rows/Compare chips are included.

A coarse pointer changes sizes only. The Filters button and the phone rows follow the width.

### 6. Version 226's five deferred minors

1. **Tier word against percent.** A tier word and its percent can disagree at a boundary ("a familiar face (25%)" at 0.2499).
   - Fix: the word is chosen from the same rounded percent that is shown.
2. **Easy's plan checkpoint rounding.** The checkpoint can round onto its own target (0.296 reads "30%" against a 30% target while behind).
   - Fix: a value below its target never rounds up to the target. It shows one decimal place, or reads "just under 30%", as `markPct` already does for the 45% bar.
3. **"Clear filters" beside untrue empty text.** It shows on Start a feud, Feuds and matchups beside empty text that a search can make untrue ("No other pair is free to start a feud.").
   - Fix: give each of these lists a `noMatch` sentence for a search or filter that empties it ("No pair matches this search or these filters.").
4. **The guide's step 2 reads only the loop's build.**
   - Fix: it reads the week's active build (loop or big), even though no start week reaches it today.
5. **The talent capture guard tests the DOM.** It checks whether the row is in the page, not whether it is among the rows shown, so it would swallow clicks if Talent tables ever page.
   - Fix: test the shown rows.

## Checks

Unit tests cover:
- the phone line for each new list (items, bold sort, the note line);
- the Filters label count;
- `SHEET_QUERY`'s choice (view × width);
- each minor.

Browser checks (new numbers from 283) run at 320, 360, 375, 390, 412, 430, 768, 1024 and 1440 px. At each width:
- **Call the main event:** no finish card's text overlaps another's box; every figure is inside its card; the ✓ is only on the pressed card.
- **Start a feud and matchups:** every row's name and action button are fully on screen; there is no sideways scroll; Sort changes the order. On matchups, Filters opens and closes, its count updates, and Escape returns focus.
- **Talent:**
  - At 390 px a tap opens the full-screen sheet.
  - At 768 px and 999 px a tap opens the drawer: 360 px wide, with the table visible beside it. Close returns focus to the row.
  - At 1024 px and 1440 px Booking shows the panel beside the table. All attributes opens the drawer on a tap, and does not open it when the view is switched with a wrestler picked.
- **Targets:** every listed control measures at least 44 px at 390 px.
- **Desktop:** at 1440 px the finish table, Start a feud and matchups are laid out exactly as before (a column count and header presence check).

Each new check must fail on Version 226 first. Existing checks that press chips on a phone open Filters first through a suite helper. New checks join a shard list.

## What's left to the builder

- Exact padding, gaps and type sizes within the stated minimums.
- How the Filters panel animates (none is fine; respect reduced motion).
- The words of the `noMatch` sentences, within the copy rules (no gendered words for wrestlers, 1952 era words, U+2212 minus).

## Copy rules (bind every task)

- No "his", "her", "him" or "himself" for wrestlers; Stan is a fixed male character.
- None of "taped", "audition", "pilot fee" or "episode" in page strings.
- A minus sign is U+2212.
