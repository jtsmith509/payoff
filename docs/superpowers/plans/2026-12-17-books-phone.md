# The Books on Phones Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every Books table fits 320–430 px, a pinned jump row reaches each section, and the occupancy table and the TV ledgers get a Town/Station picker, a Sort picker and a latest-10 list with "Show all N" (Version 228).

**Architecture:** The ordering, filtering, counting, short-name and current-section rules live in a new pure module `books-ledger.ts` with unit tests. `main.ts` builds the jump row and the long lists from it; phone stacking is CSS only (`.ph-only` copies shown ≤760 px, `.wide-only` columns hidden there), so no re-render on a width change and one copy is ever in the accessibility tree.

**Tech Stack:** TypeScript page (`packages/web`), vitest units, Playwright browser checks in `test-browser/smoke.cjs`.

**Spec:** `docs/superpowers/specs/2026-12-17-books-phone-design.md` (approved 2026-12-17).

## Global Constraints

- Page only: engine, constants and saves unchanged.
- 1952 era words: never "taped", "audition", "pilot fee" or "episode" in page strings. Minus signs are U+2212 (−).
- No "his/her/him/himself" for a wrestler in page copy.
- Phone width rule: ≤760 px (`PHONE_QUERY` in `phone-rows.ts`). Controls are at least 44 px tall on phones and coarse pointers.
- Ids that stay: `books-visits`, `books-money`, `books-crowds`, `books-tv`, `books-draws`, `books-records`, `books-title`, `books-years`, `occupancy-table`, `tv-table`, `tv-all`, `tv-money`, `tv-all-money`, `books-visits-title` and every `${section}-title`.
- The occupancy table stays inside its "Occupancy as a table" fold, its controls inside the fold too.
- Totals, money lines and lead sentences always describe every row, never the shown ones.
- The desktop at 1440 px is unchanged apart from the unpinned jump row and the two long lists' controls.
- Stage named files only; never `git add packages/web` wholesale. Remove `zz-*` shard files before `pnpm check` or a commit.

## Review Focus

1. **A long run (scorecard) where the occupancy grid charts only the last 26 weeks** — the table and its count describe the same 26 weeks the grid shows, and the Town picker lists only towns in them. Pinned by `ledgerRows` tests plus check 292 on Road week 51.
2. **A filter set, then the Books reopened from a paper link (`openRecords`, `openFile('books', towns)`)** — filters back to All, Show all back to 10, sort kept. Pinned in check 292.
3. **Fewer than 11 rows** — no "Show all" button at all, and the count says "Showing all N". Pinned by the `countLine` unit test and check 293 (Channel 6 early weeks).
4. **A jump-row tap while the More sheet or a dialog is open, and `openRecords` from the paper** — the heading lands below the pinned row, not under it. Pinned in check 291 (`openRecords` landing).
5. **A ledger with an unknown value (a TV broadcast with no audience recorded, a night with capacity 0)** — capacity-0 nights stay out as today; a missing sort value sorts last in either order. Pinned by `ledgerRows` test "missing values last".

---

### Task 1: The pure rules (`books-ledger.ts`)

**Files:**
- Create: `packages/web/src/books-ledger.ts`
- Test: `packages/web/test/books-ledger.test.ts`

**Interfaces:**
- Produces:
  - `export const LEDGER_PAGE = 10;`
  - `export interface LedgerRow { key: string; group: string; label: string; week: number; order: number; values: Readonly<Record<string, number | null>> }` — `group` is what the Town/Station picker filters on (the base town, or the station); `label` is the row's shown name ("Millbrook · Saturday"); `order` is the route order within the week.
  - `export function groupChoices(rows: readonly LedgerRow[]): string[]` — each `group` once, in the order the rows first meet it.
  - `export function ledgerRows<T extends LedgerRow>(rows: readonly T[], o: { group: string | null; sort: string; all: boolean }): { shown: T[]; total: number }` — `total` counts after the group filter.
  - `export function countLine(shown: number, total: number, noun: string): string`
  - `export function shortName(name: string, fallback: string): string`
  - `export const JUMP_NAMES: Readonly<Record<string, string>>`
  - `export function currentSection(tops: ReadonlyArray<{ id: string; top: number }>, line: number): string | null`

- [ ] **Step 1: Write the failing tests** in `books-ledger.test.ts`:

```ts
const r = (key: string, group: string, week: number, order: number, values: Record<string, number | null>, label = group): LedgerRow => ({ key, group, label, week, order, values });
const rows = [
  r('a', 'Millbrook', 50, 0, { fullest: 80, seats: 2000 }), r('b', 'Cedar Falls', 50, 1, { fullest: 100, seats: 1500 }),
  r('c', 'Millbrook', 51, 0, { fullest: 80, seats: 1800 }), r('d', 'Lone Pine', 51, 1, { fullest: null, seats: 900 }),
  r('e', 'Millbrook', 51, 2, { fullest: 95, seats: 2500 }, 'Millbrook · Saturday'),
];
it('newest is week descending, then route order', () => expect(ledgerRows(rows, { group: null, sort: 'newest', all: true }).shown.map((x) => x.key)).toEqual(['c', 'd', 'e', 'a', 'b']));
it('a value sort is descending, ties by newest week then label', () => expect(ledgerRows(rows, { group: null, sort: 'fullest', all: true }).shown.map((x) => x.key)).toEqual(['b', 'e', 'c', 'a', 'd']));
it('missing values last', () => expect(ledgerRows(rows, { group: null, sort: 'fullest', all: true }).shown.at(-1)!.key).toBe('d'));
it('a group keeps all of that town\'s rows, Saturdays too, and total counts after the filter', () => {
  const x = ledgerRows(rows, { group: 'Millbrook', sort: 'newest', all: false });
  expect(x.shown.map((y) => y.key)).toEqual(['c', 'e', 'a']); expect(x.total).toBe(3);
});
it('the first 10 unless all', () => {
  const many = Array.from({ length: 23 }, (_, i) => r(`k${i}`, 'T', i, 0, {}));
  expect(ledgerRows(many, { group: null, sort: 'newest', all: false })).toMatchObject({ total: 23 });
  expect(ledgerRows(many, { group: null, sort: 'newest', all: false }).shown).toHaveLength(10);
  expect(ledgerRows(many, { group: null, sort: 'newest', all: true }).shown).toHaveLength(23);
});
it('an unknown sort falls back to newest', () => expect(ledgerRows(rows, { group: null, sort: 'nope', all: true }).shown[0]!.key).toBe('c'));
it('groups in first-met order', () => expect(groupChoices(rows)).toEqual(['Millbrook', 'Cedar Falls', 'Lone Pine']));
it('count lines', () => {
  expect(countLine(10, 23, 'nights')).toBe('Showing 10 of 23 nights.');
  expect(countLine(7, 7, 'nights')).toBe('Showing all 7 nights.');
  expect(countLine(1, 1, 'broadcasts')).toBe('Showing the 1 broadcast.');
});
it('short names', () => { expect(shortName('Channel 6', 'TV')).toBe('Channel 6'); expect(shortName('Harbor City Heavyweight Championship', 'Title')).toBe('Title'); });
it('jump names', () => expect(JUMP_NAMES).toEqual({ 'books-visits': 'Returns', 'books-money': 'Accounts', 'books-crowds': 'Crowds', 'books-tv': 'TV', 'books-draws': 'Draws', 'books-records': 'Records', 'books-title': 'Title', 'books-years': 'Years' }));
it('the current section is the last whose top is at or above the line', () => {
  const tops = [{ id: 'a', top: -400 }, { id: 'b', top: 90 }, { id: 'c', top: 700 }];
  expect(currentSection(tops, 100)).toBe('b'); expect(currentSection(tops, 50)).toBe('a'); expect(currentSection([{ id: 'a', top: 300 }], 100)).toBe('a');
});
```

- [ ] **Step 2: Run them to see them fail.**
Run: `npx vitest run packages/web/test/books-ledger.test.ts`
Expected: FAIL, cannot resolve `../src/books-ledger`.

- [ ] **Step 3: Implement the module.** `shortName` keeps `name` when it is at most 14 characters, else `fallback`. `countLine(1, 1, 'broadcasts')` singularises by dropping a final "s". `currentSection` returns the first id when no top is at or above the line (the page's top). `ledgerRows` sorts with `sortShown` from `list-sort.ts` where it fits (missing last, `dir: -1`), tie on week descending then `label`.

- [ ] **Step 4: Run them to see them pass.**
Run: `npx vitest run packages/web/test/books-ledger.test.ts`
Expected: all pass.

- [ ] **Step 5: Commit** `git add packages/web/src/books-ledger.ts packages/web/test/books-ledger.test.ts && git commit -m "Books ledger rules: order, filter, count, short names, current section"`

---

### Task 2: The jump row

**Files:**
- Modify: `packages/web/src/main.ts` (`booksFile` ~7783, `openFile` ~1879, `openRecords` ~7827, the width listener ~6566)
- Modify: `packages/web/src/page.html` (ledger CSS ~1502)
- Test: `packages/web/test-browser/smoke.cjs` (new check 291)

**Interfaces:**
- Consumes: `JUMP_NAMES`, `shortName`, `currentSection` (Task 1).
- Produces: `function booksJump(ids: readonly string[]): HTMLElement` building `nav#books-jump[aria-label="Books sections"]` with buttons `#jump-${sectionId}`; `function fitBooksJump(): void` that sets `--books-jump-top` and `--books-stick` on `#view-books`.

- [ ] **Step 1: Write check 291** after check 290, in the numbered-comment style. Road to December, `playAheadTo(page)` to week 51, open the Books with `page.click('#tab-books')`, at 390 px:
  - `#books-jump` exists, its buttons' texts equal the present sections' short names in page order (`Returns,Accounts,Crowds,Records` on Road; the TV and Draws names on Channel 6 if the route reaches them).
  - For each button: click; afterwards `document.activeElement.id === '${id}-title'`, and the heading's top is ≥ the row's bottom − 1 and < row bottom + 60.
  - After scrolling to the Records heading, `#jump-books-records` has `aria-current="true"` and no other button does.
  - The row's computed `position` is `sticky` at 390 px and `static` at 1440 px; its top at 390 px equals the bottom of the pinned top bar ±1; scrolling 2,000 px keeps it in view.
  - Every button is ≥ 44 px tall at 390 px.
  - `openRecords` from the paper's record line (as an existing Records check reaches it) lands the Records heading below the row.
  - No page errors.
- [ ] **Step 2: Run it to see it fail.** Build the worktree (`cd packages/web && npx tsx build.ts`), then `bash $S/runchecks.sh <abs web dir> <abs smoke src> 291 $S/p2/c291.log` and `grep -E "^(ok|FAIL)|exit=" $S/p2/c291.log`.
Expected: FAIL (no `#books-jump`).
- [ ] **Step 3: Build the row.** In `booksFile`, collect the present sections' ids in page order, and put `booksJump(ids)` after `totals`. The name for `books-tv` is `shortName(station.name, 'TV')`; for `books-title` it is `shortName(titleOf(world).name, 'Title')`; the rest come from `JUMP_NAMES`. A tap scrolls the section into view (`scrollIntoView({ block: 'start' })`) and focuses `${id}-title` with `preventScroll`.
- [ ] **Step 4: Pin it.** CSS at ≤760 px: `#books-jump { position: sticky; top: var(--books-jump-top, 0px); z-index: 8; overflow-x: auto; white-space: nowrap; background: the sheet's colour }`. Every `.ledger-sec` gets `scroll-margin-top: var(--books-stick, 0px)`. `fitBooksJump()` measures each top bar whose computed `position` is `sticky` or `fixed` and is displayed (`.masthead`, `.views`). It sets `--books-jump-top` to their bottom edge and `--books-stick` to that plus the row's height plus 8 px. Run it after a Books render and on resize or a width change.
- [ ] **Step 5: Mark the current section.** One passive scroll listener, throttled with `requestAnimationFrame` and added once, while `view === 'books'`. It calls `currentSection` with each section's `getBoundingClientRect().top` and the line `rowBottom + 8`, and sets `aria-current="true"` on that button only. It scrolls the active button into view in the row (`inline: 'nearest'`).
- [ ] **Step 6: Run it to see it pass.** Rebuild, rerun check 291.
Expected: `ok` and `exit=0`.
- [ ] **Step 7: Commit** `main.ts`, `page.html` and `smoke.cjs` by name with "Books: a pinned jump row to each section (check 291)".

---

### Task 3: The occupancy table as a long list

**Files:**
- Modify: `packages/web/src/main.ts` (`occupancyGrid` ~7622, `openFile`)
- Modify: `packages/web/src/page.html` (`.occ-table` ~1763, the ledger phone rules)
- Test: `packages/web/test-browser/smoke.cjs` (new check 292; migrate the check at ~3514)

**Interfaces:**
- Consumes: `LedgerRow`, `ledgerRows`, `groupChoices`, `countLine`, `LEDGER_PAGE` (Task 1).
- Produces: in `main.ts`:
  - `const ledgerSort = new Map<string, string>()` (the session's sort, by table id);
  - `const ledgerView = new Map<string, { group: string | null; all: boolean }>()`, cleared in `openFile` whenever `view === 'books'`;
  - `function ledgerList<T extends LedgerRow>(id: string, rows: readonly T[], o: { sorts: ReadonlyArray<{ key: string; name: string }>; group?: { label: 'Town' | 'Station'; all: string }; noun: string; head: () => HTMLElement; row: (r: T) => HTMLElement }): HTMLElement`.
  - It renders `#${id}-tools`: an optional labelled `select#${id}-group` and a labelled `select#${id}-sort`, each ≥ 44 px on phones. Then the table `#${id}` with `head()` and the shown rows. Then `p#${id}-count.note` with `countLine`, and `button#${id}-more` "Show all N" only when `total > LEDGER_PAGE` and not all.
  - A picker change sets state, resets `all` to false, re-renders, focuses the picker and `announce(countLine(...))`.
  - Show all re-renders with all rows and focuses the 11th row's first button. If that row has none, the focus goes to its first cell, given `tabindex="-1"`.

- [ ] **Step 1: Write check 292.** Road week 51, Books, open `#occupancy-table summary`:
  - `#occupancy-table-group` options: "All towns" first, then towns with no repeats.
  - Sort options: `Newest,Fullest,Most seats`.
  - 10 body rows and a "Show all N" button where N > 10.
  - Newest: weeks non-increasing down the rows.
  - Fullest: percents non-increasing.
  - Most seats: attendance non-increasing.
  - Picking a town: every row's label starts with that town; the count is N′; the summary reads `Occupancy as a table · <town>`.
  - Show all: N′ rows (or N), focus is on row 11's town button when one exists, and the button is gone.
  - Changing the sort brings back 10 rows.
  - Reopening the Books through `#tab-home` then `#tab-books`: the town is back to "All towns", the sort is kept, and 10 rows show.
  - At 320 px the table has 2 visible columns and `scrollWidth <= clientWidth`; each row shows the week under the town and the percent under the seats.
  - At 1440 px it has 4 visible columns.
  - `#fig-fullest` and the grid's cell count are unchanged before and after any filter.
  - The paper's record link (`openRecords`) resets the town filter.
- [ ] **Step 2: Migrate the check at ~3514:** click `#occupancy-table-more` (when present) before reading the rows, and read only visible cells (`innerText` of the row) so the phone copies don't double the text. Keep its assertions.
- [ ] **Step 3: Run checks 292 and the one at ~3514 (find its number above line 3505) to see 292 fail.**
Expected: 292 FAIL (no `#occupancy-table-group`); the migrated check still `ok` against the old page.
- [ ] **Step 4: Rebuild the table on `ledgerList`.** Rows come from the same `cell` map over `reports` (the charted weeks). Each row's `group` is `n.town`, its `label` is `rowOf(n)`, its `order` is the night's index in `r.nights`, and its `values` are `{ fullest: pct, seats: att }`. The sorts are Newest, Fullest, Most seats, and the noun is "nights".
  - Cells: the town button (id `occ-${week}-${day}`, as today) with a `.ph-only` week line; `td.wide-only` for Week; Seats filled with a `.ph-only` percent line; `td.wide-only` for Full.
  - The summary text adds ` · ${group}` while a group is set.
  - The fold keeps its `open` state across the re-render: track it in `openDetails` or the fold's own `ontoggle`.
- [ ] **Step 5: CSS.** `.ledger .ph-only { display: none }`. At ≤760 px: `.ledger .ph-only { display: block }`, `.ledger .wide-only { display: none }`, `.ledger tr.ph-row { display: table-row }`; outside that query, `.ledger tr.ph-row { display: none }`. The tools row wraps and its selects are ≥ 44 px at ≤760 px and on `(pointer: coarse)`.
- [ ] **Step 6: Rerun both checks.**
Expected: both `ok`.
- [ ] **Step 7: Commit** by name: "Books: the occupancy table filters by town, sorts, shows the latest 10 (check 292)".

---

### Task 4: The TV ledgers as long lists

**Files:**
- Modify: `packages/web/src/main.ts` (`tvBooks` ~9057)
- Modify: `packages/web/src/page.html`
- Test: `packages/web/test-browser/smoke.cjs` (new check 293; migrate the checks reading `#tv-table tr` at ~7158, ~7165 and ~9238)

**Interfaces:**
- Consumes: `ledgerList` and the state maps (Task 3), Task 1's rules.

- [ ] **Step 1: Write check 293.** Run Channel 6 on to at least 12 broadcasts (follow the long-run route the check at ~7160 uses), then open the Books:
  - `#tv-table-sort` options: `Newest,Audience,Net`.
  - 10 rows and "Show all N" when N > 10; fewer than 11 rows show no button and "Showing all N broadcasts." (or "Showing the 1 broadcast.").
  - Audience sort: audiences non-increasing; Net sort: nets non-increasing (read the − sign).
  - `#tv-money` text is identical before and after sorting and Show all.
  - At 320 px: `scrollWidth <= clientWidth`, the Week column hidden, and the week line above the Aired note.
  - If `#tv-archive` exists: its own `#tv-all-sort`, a `#tv-all-group` only when its rows hold more than one station, and `#tv-all-money` unchanged by its controls.
- [ ] **Step 2: Migrate the existing TV checks.** Where a check counts or reads `#tv-table tr` as the whole deal, click `#tv-table-more` first when present. Read visible text only. Keep their assertions.
- [ ] **Step 3: Run 293 and the migrated checks to see 293 fail and the migrated ones still pass.**
Expected: 293 FAIL; the others `ok`.
- [ ] **Step 4: Build both tables on `ledgerList`.**
  - Each row: `group` is the report's `tv.station` label, `label` is the week label, `order` is 0, and `values` are `{ audience: e.audience, net: e.rights - e.production }`. The noun is "broadcasts".
  - The deal table `tv-table` has no group picker.
  - The archive `tv-all` gets `group: { label: 'Station', all: 'All stations' }` only when `groupChoices(rows).length > 1`.
  - Cells: `td.wide-only` for Week; the Aired cell starts with a `.ph-only` week line; Audience and Net stay right-aligned with `nowrap`; the Aired note wraps.
  - `#tv-money`, `#tv-all-money`, the audience chart and `tvJudged` stay computed from every broadcast.
- [ ] **Step 5: Rerun.**
Expected: all `ok`.
- [ ] **Step 6: Commit** by name: "Books: the TV ledgers sort and show the latest 10; the archive filters by station (check 293)".

---

### Task 5: The short ledgers fit

**Files:**
- Modify: `packages/web/src/main.ts` (`circuitReturns` ~7685, `payrollTable` ~6424, `drawsPanel` ~9034)
- Modify: `packages/web/src/page.html`
- Test: `packages/web/test-browser/smoke.cjs` (new check 294; the Circuit returns checks at ~6775–6811 and ~11270 rerun)

- [ ] **Step 1: Write check 294.** Two routes:
  - Road week 51, including one town history opened.
  - Channel 6 at the furthest week the route reaches, for Who draws where and TV.

  At each of 320, 360, 375, 390 and 430 px, for every table under `#view-books`:
  - `scrollWidth <= clientWidth + 1` for the table and its `.scroll` box;
  - `document.documentElement.scrollWidth <= innerWidth`;
  - no two visible text boxes in a row overlap (the `meet` helper from check 287);
  - no visible number cell has `scrollWidth > clientWidth`.

  The tables are `.visits-table`, `#books-table`, `#payroll-table`, `#occupancy-table` (open), `#tv-table`, `#tv-all`, `#draws-table`, `#lineage-table`, `#years-table` and any table in `#books-records`.

  At 390 px in Circuit returns: the ticket price sits under the house strip; the forecast (when shown) sits under the night; with no shared main event, a `tr.ph-row` spans the row with the main event.

  At 1440 px: Circuit returns keeps its header cells (`Town,Night,House,Ticket[,Office forecast][,Main event]`); payroll keeps 3 columns and the draws table 4.
- [ ] **Step 2: Run 294 to see it fail.**
Expected: FAIL at 320 px on `.visits-table`, `#payroll-table` and `#draws-table` (the recon's 376/303/312 in 250).
- [ ] **Step 3: Circuit returns.**
  - Ticket becomes `td.wide-only`, with a `.ph-only` price line under the strip in the House cell.
  - Office forecast becomes `td.wide-only`, with a `.ph-only` forecast-and-verdict line under the night button in the `when` cell.
  - Without a shared main event, Main event becomes `td.wide-only`, and each row (history rows too) is followed by `tr.ph-row` holding one `td` with `colspan` = the visible column count and the main event's text.
  - The `th` cells follow the same classes. The `when` cell may wrap at ≤760 px.
- [ ] **Step 4: Payroll.** At ≤760 px the row labels and the Renewals and Jumped cells wrap (`white-space: normal; overflow-wrap: anywhere`), and the money cells stay `nowrap`. If check 294 still fails at 320 px, move the Renewals and Jumped values into a `.ph-only` line under their row and record the ruling in the ledger.
- [ ] **Step 5: Who draws where.** First try wrapping only. If 320 px still fails, Signal goes under Town and Next goes under Best main event as `.ph-only` lines, with `wide-only` columns. Record which was needed.
- [ ] **Step 6: Lineage, Past years, Records.** Fix any that check 294 finds spilling, the same way: the secondary figure goes under its partner.
- [ ] **Step 7: Two lines of copy without a pronoun** (standing rule).
  - The draws note becomes `'Each town\'s best main events this week: the wrestler, the best opponent there, and what the town knows of them from television. Heat sells everywhere; what a town has watched on the set sells only where the signal reaches.'`
  - The payroll note becomes `'Guarantees are paid every week a wrestler works, booked or not; payoffs are a share of each night\'s gate, by the wrestler\'s points.'`
- [ ] **Step 8: Rerun check 294, the Circuit returns checks (the numbers whose blocks hold lines ~6775 and ~11270), and units plus typecheck.**
Run: the checks, then `npx vitest run packages/web/test` and `npx tsc --noEmit -p packages/web`.
Expected: the checks `ok`; 1162 + the new unit tests pass; no type errors.
- [ ] **Step 9: Commit** by name: "Books: every ledger fits from 320 px; secondary figures under their partner (check 294)".

---

### Task 6: Docs and the whole suite

**Files:**
- Modify: `docs/DECISIONS.md` (new `I361` after I360), `docs/BACKLOG.md` (item 97's status line for release 3)
- Modify: `$S/shardlists.txt` (scratch: add 291–294 to the third line)

- [ ] **Step 1: Write I361.** Write it in the house style of I360: "The Polish Audit, release 3: the Books on phones (Version 228)". Page only. It covers the jump row, the long lists' rules (sort for the session, filters reset on reopening, latest 10), the fit per table, and the checks 291–294. Mark BACKLOG 97's Books item done, with Active feuds as next.
- [ ] **Step 2: Repo checks.** `rm -f` any `zz-*` file under `packages/web/test-browser`, then `pnpm -s check`, `npx vitest run packages/web/test` and `npx tsc --noEmit -p packages/web`.
Expected: all exit 0.
- [ ] **Step 3: Full browser suite.** Rebuild the dist, then run `runchecks.sh` once per shard line, two at a time.
Expected: every shard exits 0. Check 221 is the known "noSave" shard flake; rerun it together with check 44, where it must pass.
- [ ] **Step 4: Commit** the docs by name: "Docs: I361, BACKLOG 97 (Version 228)".
