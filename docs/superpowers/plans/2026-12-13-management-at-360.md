# Management at 360 px Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On a phone (760 px wide or less) the Roster, Free agents and Feuds boards show two-line rows, with no sideways scroll and every action one or two taps away. The full table stays one tap away as Compare, and a feud's plan opens as a full-width sheet.

**Architecture:**
- **The shell.** `simTable` gains a `phone` option. When the board passes it and the window is phone-wide, `simTable` draws a `ul` of rows instead of the table. The shell owns the Rows | Compare toggle, the Sort control, the bold sorted figure, the ⋯ menu, the count, search, chips and Show more.
- **The boards.** Each board's `phone` option returns only its row's parts: line 1, the line-2 items and the actions.
- **The rules.** The pure rules (line-2 assembly, the sorted-figure rule, sort choices, the stored view) live in a new module with unit tests.
- **The feud sheet.** The Feuds board draws the open feud's fold inside a modal `<dialog>` on a phone. `render()` shows it before any file dialog, so Pin a plan stacks on top.

**Tech Stack:** TypeScript, esbuild single-file page (`packages/web`), vitest, the Playwright browser suite (`packages/web/test-browser/smoke.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-13-management-at-360-design.md` (approved by the owner, 2026-12-13).

## Global Constraints

- **Page only.** Nothing changes under `packages/engine` or `packages/constants`, nor in the calibration reports. Saves load as they are.
- **The phone width** is `(max-width: 760px)`, the Inbox's media query at `main.ts:5461`. Over 760 px every board is exactly today's table, with no toggle and no Sort control.
- **Ids kept in both modes:** `turn-<id>`, `raise-<id>`, `release-<id>`, `sign-<id>`, `feud-book-<a>-<b>`, `feud-toggle-<a>-<b>`.
- **New ids:**
  - `<board>-row-<key>`, `<board>-menu-<key>` (the ⋯ button) and `<board>-menu-<key>-list` (its popup);
  - `<board>-view-rows`, `<board>-view-compare`;
  - `<board>-sort` (the select) and `<board>-sort-dir` (the reverse button);
  - `feud-sheet`, `feud-sheet-title`, `feud-sheet-close`.
- **A row shows the table's own text at the same difficulty.** A figure comes from the column's cell, as its `textContent`, or from the same function the cell calls. The row never formats a number the table doesn't show.
- **Touch targets** are at least 44 px tall: ⋯, Sort, the reverse button, both toggle buttons and every row action.
- **Accessibility:**
  - rows are a `ul`/`li`, each `li` with `aria-label` set to the row's name;
  - reduced motion: no transition on the sheet or the menu;
  - light and dark themes use the page's existing tokens.
- **Size:** no new library. Page budget 6 MiB.
- **House style** (docs/NAMING.md): plain words, neutral pronouns for the player.
- **Repo rules:**
  - stage files by name, never `git add packages/web`;
  - remove `zz-*` shard files with a literal-path `rm -f`, one per call, before `pnpm check` or a commit;
  - don't rebuild while a browser suite runs from that dist;
  - every commit ends with the two attribution lines;
  - merge and publish when the suite passes (standing).

## Rulings made in planning

1. **Three browser checks, not one.** The spec's single 360 × 780 check is split by board: 183 Free agents and the shell, 184 Roster and Underpaid, 185 Feuds and the sheet. Each runs and fails on its own; together they cover every assertion the spec lists. *Cost if wrong:* none in behaviour.
2. **The ⋯ popup is a labelled group, not an ARIA menu.** The ⋯ button carries `aria-expanded`, `aria-controls` and `aria-haspopup="true"`. Its popup is `role="group"` with `aria-label` "Actions for <name>". The spec asked for `aria-haspopup="menu"`, but the popup holds the table's own toggle buttons, whose `aria-pressed` the suite and screen readers rely on, and toggle buttons aren't allowed inside a `role="menu"`. Every behaviour in spec §3 holds. *Cost if wrong:* a screen reader says "pop-up button" rather than "menu button".
3. **Sort direction is a reverse button** (`<board>-sort-dir`, showing "↓" for descending and "↑" for ascending, `aria-label` "Reverse the order") beside the select. Choosing a new column sorts it descending, as clicking a header does.
4. **Show more survives a redraw.** The row limit moves from a `simTable` local into the list state, as a session-only `shown` field. `keepListState` never stores it, just as it never stores `q`. That way crossing 760 px keeps it, as the spec asks; today any `render()` resets it.
5. **Marks on a Roster row read like the filter chips** that select them: "in a feud", "on the card", the status word, "underpaid". The spec's sketch ("feud · on card") was loose.
6. **Checks that read the table at phone width switch to Compare** by clicking `#<board>-view-compare`, as a player would. Checks that click Turn, Raise or Release open ⋯ first. Neither forces Compare through storage.

## Review Focus

1. **A phone rotated mid-action:** a search typed, a chip on, Show more pressed, then the window crosses 760 px. The board redraws in the other mode with all four kept. *Task 2, check 183.*
2. **Choosing Turn, Raise or Release from ⋯:** the draft changes, the menu is gone after the redraw, and focus is on that row's ⋯, not lost to `body`. *Task 3, check 184.*
3. **The sheet through the fold's own redraws:** Take it over, then Drop and its Undo, keep the sheet open on the same feud. Closing it with Escape leaves `feudOpen` null and focus on the row's name. *Task 4, check 185.*
4. **Hard level:** a row's grades and heat are letters, exactly the table's text. *Task 1 unit test (the line is built from cell text), Task 3 check 184 on Hard.*
5. **A row with no buttons** (away from the Office step, or an away wrestler with nothing to release) shows no ⋯. *Task 3, check 184.*

---

### Task 1: The pure rules

**Files:**
- Create: `packages/web/src/phone-rows.ts`
- Test: `packages/web/test/phone-rows.test.ts`

**Interfaces:**
- Produces:
  - `PHONE_QUERY = '(max-width: 760px)'`.
  - `interface PhoneItem { key: string; label: string; text: string }`. The `key` is the column key it stands for (`'ring'`, `'deal'`, `'heat'`, …), or a mark's own key. The `label` is `''` for a mark.
  - `interface PhoneBit { text: string; bold: boolean }`: one piece of line 2, already worded.
  - `itemText(i: PhoneItem): string`: `` `${label} ${text}` ``, trimmed, when there is a label; otherwise `text`.
  - `phoneLine(items: readonly PhoneItem[], sorted: PhoneItem | null, skip: readonly string[]): PhoneBit[]`:
    - each item becomes a bit, bold when its key is `sorted.key`;
    - when no item has that key, `sorted` is appended, bold;
    - nothing is appended or bolded when `sorted` is null or its key is in `skip` (the line-1 columns);
    - items whose `text` is empty are dropped.
  - `sortChoices(cols: ReadonlyArray<{ key: string; name?: string; label: unknown; sort?: unknown }>): Array<{ key: string; name: string }>`: the sortable columns in table order, each named by `name`, else by its label when the label is a string, else by the key.
  - `type BoardView = 'rows' | 'compare'`; `viewOf(st: { view?: unknown }): BoardView`, which is `'compare'` only when `st.view === 'compare'`.

- [ ] **Step 1: Write the failing tests:**
  - `itemText({ key: 'ring', label: 'Ring', text: 'B' })` is `'Ring B'`; `itemText({ key: 'feud', label: '', text: 'in a feud' })` is `'in a feud'`.
  - `phoneLine([ring B, talk C, look A], talk-item, ['name'])` gives three bits with only Talk bold.
  - Sorted by `{ key: 'age', label: 'Age', text: '31' }` over the same three gives four bits, the last `{ text: 'Age 31', bold: true }`.
  - Sorted by `{ key: 'name', … }` with `skip ['name']` gives the three bits with none bold.
  - `phoneLine` with `sorted: null` gives no bold.
  - An item with `text: ''` is dropped.
  - `sortChoices`:
    - `[{ key: 'name', label: 'Wrestler', sort: f }, { key: 'feud', label: 'Feud' }, { key: 'ring', label: {}, name: 'Ring', sort: f }]` gives `[{ key: 'name', name: 'Wrestler' }, { key: 'ring', name: 'Ring' }]`;
    - a sortable column whose label isn't a string and that has no `name` is named by its key.
  - `viewOf({})` is `'rows'`; `viewOf({ view: 'compare' })` is `'compare'`; `viewOf({ view: 'x' })` is `'rows'`.
- [ ] **Step 2: Run** `pnpm vitest run packages/web/test/phone-rows.test.ts`. **Expected:** FAIL (module not found).
- [ ] **Step 3: Implement** `phone-rows.ts` to the interfaces above.
- [ ] **Step 4: Run** the same command. **Expected:** PASS.
- [ ] **Step 5: Commit** both files.

### Task 2: The shell, on Free agents

**Files:**
- Modify: `packages/web/src/main.ts` (`simTable`, `listStateOf`/`keepListState`, the Free agents call in `talentScreen`), `packages/web/src/page.html` (styles)
- Test: `packages/web/test-browser/smoke.cjs` (check 183)

**Interfaces:**
- Consumes everything in Task 1.
- Produces in `main.ts`:
  - `interface SimPhone<T> { key: (r: T) => string; name: (r: T) => string; title: (r: T) => Child; items: (r: T, on: readonly string[]) => PhoneItem[]; actions: (r: T, on: readonly string[]) => { row: Child[]; menu: Child[] }; skip: readonly string[] }`.
    - `title` is line 1's start: the board's own name cell, with its portrait.
    - `name` is the row's accessible label.
    - `skip` lists the line-1 column keys.
    - `menu` stays empty except on the Roster (Task 3).
  - `simTable`'s `opts` gains `phone?: SimPhone<T>`.
  - The list state gains `view?: BoardView` (persisted) and `shown?: number` (session only: `keepListState` writes `{ ...st, q: '', shown: undefined }`).
  - `phoneNow(): boolean`, which is `matchMedia(PHONE_QUERY).matches`. A module-level listener on that query's `change` calls `render()` when a game is open.
  - `cellText(c: Child): string`: the text a cell shows (a string as is; a node's `textContent`; an array joined; null as `''`).
  - CSS classes:
    - `.phone-rows` (the `ul`), `.phone-row` (the `li`), `.pr-head` (line 1), `.pr-line` (line 2), `.pr-acts`;
    - `.view-toggle`, `.sim-sort`.
    - Line 2 wraps (`flex-wrap: wrap`, " · " separators as text), and `.phone-rows` never sets a width over 100%.

**Behaviour** (in `simTable`, when `opts.phone && phoneNow()`):
- **Tools row.** It gains, at its end, the Sort control (a `<select id="<board>-sort">` of `sortChoices(cols)` plus the reverse button) and the toggle (two buttons with `aria-pressed`). The Sort control is hidden in Compare. Both read and write `st.sort`/`st.dir` and then call `keepListState` and `draw()`.
- **Compare** draws today's table unchanged.
- **Rows** draws `ul.phone-rows` with `aria-label` set to `opts.caption`. Each row is `li#<board>-row-<key>` (`tabindex -1`, `aria-label` set to `phone.name(r)`) and holds:
  - line 1: `phone.title(r)`, then `.pr-acts` with `actions.row`;
  - line 2: `phoneLine(phone.items(r, st.on), sorted, phone.skip)`, where `sorted` is the sorted column as `{ key, label: column name, text: cellText(col.cell(r)) }`; each bold bit is a `<b>`.
- **The limit** reads and writes `st.shown`.

- [ ] **Step 1: Write check 183, "Free agents at 360 px: rows, Sign, Compare, Sort, and nothing changes on a desktop"**, at viewport 360 × 780, at the Office step, on the Free agents tab:
  1. `#free-agents .phone-rows` shows, and every `li` in it has an `aria-label`. No `#free-agents table` shows. `document.documentElement.scrollWidth <= 360`, and so is `#free-agents`'s `scrollWidth`. `#free-agents-sort`, `#free-agents-sort-dir`, both toggle buttons and the first `sign-<id>` are each at least 44 px tall.
  2. The first row's line 2 matches `/Ring \S+ · Talk \S+ · Look \S+/`.
  3. Clicking that row's `sign-<id>` sets its `aria-pressed` to true.
  4. Choosing Talk in `#free-agents-sort` puts a `<b>` reading `Talk …` in each row's line 2.
  5. Choosing Age puts a last bit `<b>Age NN</b>`.
  6. Clicking `#free-agents-view-compare` shows the table, with `#free-agents-sort-age` carrying `aria-sort`. A reload keeps Compare. `#free-agents-view-rows` returns the rows.
  7. Rotation: type a search, then set the viewport to 900 × 780. The table shows with the search box still holding the text and the same count. Back at 360 the rows show the same count.
  8. At 1100 × 900, `#free-agents-view-rows` and `#free-agents-sort` are absent and the table shows.
- [ ] **Step 2: Build** (`cd packages/web && npx tsx build.ts`) and **run** check 183 alone through a shard (`python3 ../../../wrapsub3.py test-browser/smoke.cjs test-browser/zz-k0.cjs 183`, then the `__lastPage` shim, then `node test-browser/zz-k0.cjs`). **Expected:** FAIL at item 1.
- [ ] **Step 3: Implement** the shell and pass `phone` from the Free agents board:
  - `key` and `name`: the wrestler's id and name;
  - `title`: the name cell (`wrestlerCell`);
  - `skip`: `['name']`;
  - `items`:
    - the side (`'side'`, label `''`, the Side cell's text);
    - `ring`/`talk`/`look`/`pot`, each labelled with its column `name` (`Pot` for potential) and the cell text;
    - `ask`, labelled `asks`, with the Asks cell's text, when that column exists;
    - `charge`, labelled `charge`, while the allowance lasts;
  - `actions.row`: `[action('hire', id)]` when the Office step is on, else `[]`.
- [ ] **Step 4: Run** check 183. **Expected:** PASS.
- [ ] **Step 5: Commit** `main.ts`, `page.html` and `smoke.cjs` (named files), after `rm -f` of the shard file by its literal path.

### Task 3: The Roster, its ⋯ menu and Underpaid

**Files:**
- Modify: `packages/web/src/main.ts` (the Roster call in `talentScreen`, the menu in `simTable`), `packages/web/src/page.html`
- Test: `packages/web/test-browser/smoke.cjs` (check 184)

**Interfaces:**
- Consumes `SimPhone<T>`, `cellText`, `phoneNow` (Task 2).
- Produces:
  - **The menu in `simTable`.** When `actions.menu` holds at least one button, line 1 ends with `button#<board>-menu-<key>` showing "⋯", with `aria-label` "Actions for <name>", `aria-haspopup="true"`, `aria-expanded` and `aria-controls`. Its popup is `div#<board>-menu-<key>-list.row-menu` (`role="group"`, the same `aria-label`, `hidden`), holding the menu buttons.
    - Opening closes any other open `.row-menu`.
    - Escape inside the popup, or a click outside the popup and its ⋯, closes it and focuses ⋯. Neither calls `render()`.
    - A capture-phase click listener on the popup sets `focusAfter` to the ⋯ id before the button's own handler redraws, so focus lands back on ⋯.
  - The Roster's `rowId`/`key`: `r.id`.

- [ ] **Step 1: Write check 184, "The Roster at 360 px: ⋯ holds the table's buttons, Underpaid puts Raise on the row"**, at 360 × 780, on a run with personal deals and an underpaid wrestler (the fixture or route check 159 uses), at the Office step:
  1. There is no horizontal scroll (document and `#roster-board`).
  2. A row's line 2 matches `/^(face|heel)/` and contains `Ring `, `Talk `, `Look `, `SP `.
  3. The first active row's ⋯ is at least 44 px tall. Clicking it sets `aria-expanded` to true and shows `turn-<id>` and `release-<id>`. Pressing Escape hides them, with focus on that ⋯.
  4. Clicking ⋯ and then `turn-<id>` shows the row's line 2 as `face → heel this week` (or the reverse). The menu is hidden and `document.activeElement.id` is `roster-board-menu-<id>`.
  5. Opening two rows' ⋯ in turn leaves only the second open.
  6. With `#roster-board-chip-short` on, the underpaid row's line 2 begins `$` and contains `pts · to week` and `Underpaid`. `raise-<id>` sits in its `.pr-acts`; clicking it sets `aria-pressed` to true.
  7. Away from the Office step (after the Office is answered, on the Cards step), no `[id^="roster-board-menu-"]` exists.
  8. On Hard (a second run at level Hard), a row's `Ring`, `Talk` and `SP` values on line 2 equal that row's Ring, Talk and Star Power cells in Compare, character for character.
- [ ] **Step 2: Build and run** check 184 alone. **Expected:** FAIL at item 2.
- [ ] **Step 3: Implement** the Roster's `phone` and the menu:
  - `title`: the Wrestler cell;
  - `skip`: `['name']`;
  - `items` (Underpaid off):
    - side, from `sideCell`'s text;
    - `ring`/`talk`/`look`/`pot`;
    - `star`, labelled `SP`;
    - the marks: `feud` "in a feud", `slot` "on the card", `out` with the status word, `short` "underpaid";
  - `items` (Underpaid on: `on` includes `'short'`):
    - `deal`, label `''`: `` `${dollars(g)} · ${pointsText(p)} pts · to week ${wkNo(endsWeek)} · ${sore ? 'Underpaid, sore' : 'Underpaid'}` ``, from the same functions `dealCell` calls;
    - `star` `SP`;
  - `actions`: the act cell's three buttons, built by the same calls and conditions. Raise goes to `row` when `on` includes `'short'`, else to `menu`. Turn and Release always go to `menu`. Off the Office step it is `{ row: [], menu: [] }`.
- [ ] **Step 4: Run** check 184, then checks 81 and 159 (the Underpaid checks). **Expected:** PASS (migrate 81/159 per ruling 6 if they ran at phone width).
- [ ] **Step 5: Commit** the named files.

### Task 4: Feuds as rows, and the plan as a sheet

**Files:**
- Modify: `packages/web/src/main.ts` (`feudsBoard`, `render()`), `packages/web/src/page.html`
- Test: `packages/web/test-browser/smoke.cjs` (check 185)

**Interfaces:**
- Consumes `SimPhone<T>` (Task 2).
- Produces:
  - **Feuds' `phone`:**
    - `key`: `` `${a}-${b}` ``.
    - `title`: `pairFaces(a, b, 28)` and the same `feud-toggle-<a>-<b>` button, or the plain names for an ended feud, then at most the first of `labelsOf(key, tags)` as its badge. There's no premise or origin.
    - `skip`: `['feud']`.
    - `items`:
      - `heat`, labelled `Heat`, with `cellText(heatBar(r))`;
      - `weeks`, labelled `built`, with the Built cell's text;
      - `status`, label `''`: the Status cell's text, which already carries "Next payoff date · …" for a running feud, the start for a pending one, and "Ended · Week N · reason" for an ended one;
      - `slot`, label `''`: its slot or "not booked".
    - `actions.row`: `[bookFeudButton(a, b)]` unless ended.
  - **`feudSheet(x: BoardRow, fold: HTMLElement): HTMLElement`:**
    - a `dialog#feud-sheet.sheet` (full width, its own scroll), with `aria-labelledby` `feud-sheet-title`;
    - a head with `button#feud-sheet-close` "Close" and `h2#feud-sheet-title` ("A vs B", `tabindex -1`), then the premise line and origin badge;
    - then `fold`.
    - Its `onclose`: when the sheet is still in the document (not removed by a redraw), it sets `feudOpen = null`, `feudTake = null`, `focusAfter = feud-toggle-<a>-<b>`, then calls `render()`.
  - On a phone, `feudsBoard`'s `fold` option returns null, and the board appends `feudSheet(...)` for the open row, in both Rows and Compare.
  - `render()`, right after `watchBar()`, calls `showModal()` on `#feud-sheet` when present. When `focusAfter` names an element outside the sheet, focus goes to `#feud-sheet-title` instead.

- [ ] **Step 1: Write check 185, "Feuds at 360 px: rows, Book, and the plan as a sheet"**, at 360 × 780, a run with two feuds (the route the feud check near `smoke.cjs` line 3306 uses):
  1. There is no horizontal scroll (document and `#feuds-board`).
  2. Row line 2 matches `/^Heat \S+/` and contains `built ` and `booked|not booked|Loop|Sat`. Line 1 has at most one `.badge`.
  3. Clicking `feud-book-<a>-<b>` does what it does on desktop (the same assertion that check makes).
  4. Clicking `feud-toggle-<a>-<b>` opens `#feud-sheet` (`open` set, its width ≥ 340). `#feud-lines-<a>-<b>` is inside it, and focus is inside it.
  5. Take it over (the fold's control) keeps the sheet open on the same feud.
  6. Escape closes it, with focus on `feud-toggle-<a>-<b>`.
  7. The same toggle in Compare opens the sheet, not a fold row: no `tr.fold-row` exists.
  8. At 1100 × 900 the toggle opens today's fold row and no `#feud-sheet` exists.
- [ ] **Step 2: Build and run** check 185 alone. **Expected:** FAIL at item 2.
- [ ] **Step 3: Implement** to the interfaces above.
- [ ] **Step 4: Run** check 185 and the existing feud check near line 3306. **Expected:** PASS (migrate per ruling 6).
- [ ] **Step 5: Commit** the named files.

### Task 5: The suite, the docs, the release

**Files:**
- Modify: `packages/web/test-browser/smoke.cjs`, `docs/DECISIONS.md` (D215, I320), `docs/BACKLOG.md` (78 status), `docs/INTERACTIONS.md` if `check:docs` asks.

**Interfaces:**
- Consumes everything above.
- Produces the suite helper `rowAct(page, sel)`: at phone width, when `sel` is a Roster `turn-`/`raise-`/`release-` button that isn't visible, click its row's `roster-board-menu-<id>` first, then `sel`. Phone-width checks use it where they clicked those buttons directly.

- [ ] **Step 1: Build. Run the full suite in three shards in parallel** (`python3 ../../../wrapsub3.py test-browser/smoke.cjs test-browser/zz-kN.cjs all N/3`, N = 0, 1, 2, each with the shim). Then `rm -f` each shard file by its literal path.
- [ ] **Step 2: Triage every failure:**
  - a phone-width click on a Roster action: use `rowAct`;
  - a phone-width read of table cells: switch to Compare first (ruling 6);
  - a real bug: fix it with a failing check first.
- [ ] **Step 3: Rerun** the failed checks until they pass. Then run `pnpm -s check`, with no `zz-*` files present. **Expected:** typecheck, lint, vitest and `check:docs` all green.
- [ ] **Step 4: Docs:**
  - D215 records the owner's answers ("B", "A", "It's OK. Go.", the approval) and the spec's six calls.
  - I320 records the release: page only, saves unchanged, the new checks 183–185 and the migrated ones.
  - BACKLOG 78 says management at 360 px shipped.
- [ ] **Step 5: Final whole-branch review** (fresh reviewer, with the Review Focus list), one fix pass, and the full suite green.
- [ ] **Step 6: Merge to main (`--no-ff`), push, build, publish "Version 192" to the game's artifact.** Ping the owner and switch back to the branch.
