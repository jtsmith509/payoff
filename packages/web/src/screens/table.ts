import { gradeWords } from './roster-overview';
import { cellText } from './formatters';
import { h, type Child } from '../dom';
import { sortShown, viewSort, type ViewSort } from '../list-sort';
import { type BoardView, filtersLabel, PHONE_QUERY, type PhoneItem, phoneLine, sortChoices, viewOf } from '../phone-rows';
import { powerMark } from './board-rows';
import { board } from './board-page';

/** A column of a sim table (D125 E4): its header, how to sort by it, and its cell. */
export interface SimCol<T> { key: string; label: Child; /** The column's name, for a header that's an icon on a phone (D159). */ name?: string; title?: string; cls?: string; sort?: (x: T, y: T) => number; cell: (r: T) => Child; /** The cell's words on a phone row (D227), where its text alone would run together. */ phoneText?: (r: T) => string; /** A row whose value isn't known ("?"): last in either direction (Version 226). */ missing?: (r: T) => boolean }
/** A filter chip; chips in one group widen each other (Face or Heel), groups narrow (and on the card). */
interface SimFilter<T> { key: string; label: string; group?: string; test: (r: T) => boolean }
/** Each list's sort, direction, filters and search, remembered for the session and, where the browser allows, across visits. */
/** On a phone (D227) a board also keeps its view, Rows or Compare (kept across visits), and how many rows Show more has
 * opened (this session only, so a turn of the phone that redraws the page keeps them). */
type ListState = { sort: string; dir: 1 | -1; on: string[]; q: string; view?: BoardView; shown?: number; /** Each column view's own sort (Version 226). */ sorts?: Record<string, ViewSort> };
const listState = new Map<string, ListState>();
export function listStateOf(id: string, sort: string, dir: 1 | -1, on: readonly string[] = []) {
  if (!listState.has(id)) {
    let kept: ListState | null = null;
    try { kept = JSON.parse(localStorage.getItem(`payoff-list-${id}`) ?? 'null'); } catch { /* not kept */ }
    listState.set(id, kept && typeof kept.sort === 'string' && (kept.dir === 1 || kept.dir === -1) && Array.isArray(kept.on) ? { sort: kept.sort, dir: kept.dir, on: kept.on, q: '', view: viewOf(kept), ...(kept.sorts && typeof kept.sorts === 'object' ? { sorts: kept.sorts } : {}) } : { sort, dir, on: [...on], q: '' });
  }
  return listState.get(id)!;
}
/** Which phone lists have their Filters open (Version 227): for the page's life, not kept. */
const filtersOpen = new Map<string, boolean>();
function keepListState(id: string): void { try { const st = listState.get(id); if (st) localStorage.setItem(`payoff-list-${id}`, JSON.stringify({ ...st, q: '', shown: undefined })); } catch { /* not kept */ } }
/** A phone's width (D227): the boards draw two-line rows there. */
export function phoneNow(): boolean { try { return matchMedia(PHONE_QUERY).matches; } catch { return false; } }
/** Close every open ⋯ menu but `keep` (D227); `focusBtn` puts focus back on the closed menu's ⋯. */
export function closeRowMenus(keep: Element | null = null, focusBtn = false): void {
  for (const m of document.querySelectorAll<HTMLElement>('.row-menu:not([hidden])')) {
    if (m === keep) continue;
    m.hidden = true;
    const b = document.querySelector<HTMLElement>(`[aria-controls="${m.id}"]`);
    b?.setAttribute('aria-expanded', 'false');
    if (focusBtn) b?.focus();
  }
}
/**
 * A board's phone rows (D227): line 1 its own name cell and the row's actions, line 2 the figures as words. No new
 * information: every item is a cell's own text. `skip` names the columns line 1 already shows.
 */
/** A board whose rows select one at a time (audit pass 3, Talent): the row's key, the one selected, and what picking does. */
interface SimSelect<T> { key: (r: T) => string; selected: string | null; pick: (key: string) => void; /** The selected row left the shown rows (a search or filter hid it): drop the selection (Version 226). */ hidden?: () => void; /** The keys of the rows drawn, after paging (Version 227): what a panel may act on. */ shown?: (keys: readonly string[]) => void }
/** A selecting row's click and keys: a click on the row (not on a control inside it), Enter or Space on the row itself. */
const selectRow = (key: string, pick: (key: string) => void) => ({
  onclick: (e: Event) => { if (!(e.target as Element).closest('button, a, input, select, summary, details, label')) pick(key); },
  onkeydown: (e: KeyboardEvent) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); pick(key); } },
});
interface SimPhone<T> { key: (r: T) => string; name: (r: T) => string; title: (r: T) => Child; items: (r: T, on: readonly string[]) => PhoneItem[]; actions: (r: T, on: readonly string[]) => { row: Child[]; menu: Child[] }; skip: readonly string[]; /** A line under the row's figures, across it (Version 227). */ note?: (r: T) => Child; /** Rows only, no Compare (Version 227: lists picked from, not compared). */ noCompare?: true }
/**
 * A sortable, filterable table (D125 E4), shared by the boards: click a header to sort (again to reverse), filter chips,
 * an optional search box, and a count ("7 of 10"). Re-renders its own body in place, so the search box keeps its caret.
 */
export function simTable<T>(id: string, rows: readonly T[], allCols: ReadonlyArray<SimCol<T>>, opts: { fitTable?: (box: HTMLElement) => void; filters?: ReadonlyArray<SimFilter<T>>; search?: (r: T) => string; sort: string; dir?: 1 | -1; empty: string; caption: string; /** Rows shown before Show more (search and filters cover them all). */ page?: number; /** Filters on when the list is first opened. */ defaultOn?: string[]; /** A row's id. */ rowId?: (r: T) => string; /** A row opened under it, across the table (D209). */ fold?: (r: T) => HTMLElement | null; /** Rows shown only while this filter is on (the Feuds table's Ended, D209). */ only?: { key: string; test: (r: T) => boolean }; /** Two-line rows on a phone (D227). */ phone?: SimPhone<T>; /** Rows that select (audit pass 3): a click, Enter or Space picks the row. */ select?: SimSelect<T>; /** After a filter chip changes (Talent's Underpaid opens Contracts). */ onFilters?: (on: readonly string[]) => void; /** The columns the table shows (Talent's views); phone Rows, which the views don't cover, still sort by every column. */ view?: (key: string) => boolean; /** The column view shown, which keeps its own sort (Version 226), and each view's first sort. */ sortView?: string; sortDefaults?: Readonly<Record<string, ViewSort>>; /** Equal rows in this order (name, then ID). */ tie?: (r: T) => string; /** What an empty result says while a search or filter is on, beside Clear filters (Version 226). */ noMatch?: string }): HTMLElement {
  const st = listStateOf(id, opts.sort, opts.dir ?? -1, opts.defaultOn);
  const limit = () => st.shown ?? opts.page ?? Infinity;
  const phone = opts.phone && phoneNow() ? opts.phone : null;
  const cols = opts.view ? allCols.filter((c) => opts.view!(c.key)) : allCols, rowsCols = allCols;
  const choices = phone ? sortChoices(rowsCols) : [];
  const sortSel = phone ? h('select', { id: `${id}-sort`, 'aria-label': 'Sort by', onchange: (e: Event) => setSort({ sort: (e.target as HTMLSelectElement).value, dir: -1 }) }, choices.map((c) => h('option', { value: c.key }, c.name))) as HTMLSelectElement : null;
  // WebKit's native menu keeps its 22px height even with min-height on the phone toolbar.
  if (sortSel && id === 'free-agents') sortSel.style.height = '44px';
  const sortDir = phone ? h('button', { class: 'ghost', id: `${id}-sort-dir`, 'aria-label': 'Reverse the order', onclick: () => { const a = activeSort(rowsCols); setSort({ sort: a.sort, dir: a.dir === 1 ? -1 : 1 }); } }) : null;
  const foldSort = id === 'feuds-board';
  const filterName = (keys: string[]) => {
    const text = filtersLabel(st.on, keys);
    return foldSort && viewOf(st) === 'rows' ? 'Sort and ' + text.toLowerCase() : text;
  };
  const sortBox = phone ? h('span', { class: 'sim-sort row' }, sortSel, sortDir) : null;
  const viewBtn = (v: BoardView, label: string) => h('button', { class: 'chip', id: `${id}-view-${v}`, onclick: () => { st.view = v; keepListState(id); draw(); } }, label);
  const views = phone && !phone.noCompare ? [viewBtn('rows', 'Rows'), viewBtn('compare', 'Compare')] : [];
  const body = h('div', { id: `${id}-body` });
  const count = h('span', { class: 'note num', id: `${id}-count`, 'aria-live': 'polite', tabindex: -1 });
  const more = h('div', { class: 'sim-more' });
  // The sort shown (Version 226): each column view keeps its own, and never takes a sort it has no column for.
  const vn = opts.sortView ?? '';
  const activeSort = (pool: ReadonlyArray<SimCol<T>>): ViewSort => {
    const valid = pool.filter((c) => c.sort).map((c) => c.key);
    const def = opts.sortDefaults?.[vn] ?? { sort: opts.sort, dir: opts.dir ?? -1 };
    const fallback: ViewSort = valid.includes(def.sort) ? def : { sort: valid.find((k) => k !== 'name') ?? valid[0] ?? def.sort, dir: -1 };
    return viewSort(vn ? st.sorts : { '': { sort: st.sort, dir: st.dir } }, vn, valid, fallback);
  };
  // The selected row, until a search or filter hides it (Version 226): then the selection goes, not only the row.
  let sel = opts.select?.selected ?? null;
  const clearFilters = () => {
    st.on = []; st.q = '';
    const box = document.getElementById(`${id}-search`) as HTMLInputElement | null;
    if (box) box.value = '';
    for (const f of opts.filters ?? []) document.getElementById(`${id}-chip-${f.key}`)?.setAttribute('aria-pressed', 'false');
    keepListState(id); draw();
    opts.onFilters?.(st.on);
    document.getElementById(`${id}-search`)?.focus();
  };
  const searchBox = () => opts.search ? h('input', { type: 'search', id: `${id}-search`, placeholder: 'Search', 'aria-label': 'Search', value: st.q, autocomplete: 'off', oninput: (e: Event) => { st.q = (e.target as HTMLInputElement).value; draw(); } }) : null;
  let filterParts: { btn: HTMLElement; clear: HTMLElement; keys: string[] } | null = null;
  const setSort = (s: ViewSort) => { if (vn) st.sorts = { ...st.sorts, [vn]: s }; else { st.sort = s.sort; st.dir = s.dir; } keepListState(id); draw(); };
  const draw = () => {
    const on = (opts.filters ?? []).filter((f) => st.on.includes(f.key));
    const groups = new Map<string, Array<SimFilter<T>>>();
    for (const f of on) groups.set(f.group ?? f.key, [...(groups.get(f.group ?? f.key) ?? []), f]);
    const q = st.q.trim().toLowerCase();
    const rowsView = phone !== null && (phone.noCompare === true || viewOf(st) === 'rows');
    const pool = rowsView ? rowsCols : cols;
    const active = activeSort(pool), dir = active.dir;
    const col = pool.find((c) => c.key === active.sort && c.sort);
    // Which layout the body holds, for styles around the board (Talent hides its column views over phone rows).
    body.dataset.view = rowsView ? 'rows' : 'table';
    if (phone) {
      views.forEach((b) => b.setAttribute('aria-pressed', String(b.id.endsWith(`-${viewOf(st)}`))));
      sortBox!.hidden = !rowsView;
      if (col) sortSel!.value = col.key;
      sortDir!.textContent = dir === 1 ? '↑' : '↓';
    }
    if (filterParts) { filterParts.btn.textContent = filterName(filterParts.keys); filterParts.clear.hidden = !st.on.some((k) => filterParts!.keys.includes(k)); }
    const shown = rows.filter((r) => (!opts.only || !opts.only.test(r) || st.on.includes(opts.only.key)) && [...groups.values()].every((g) => g.some((f) => f.test(r))) && (!q || !opts.search || opts.search(r).toLowerCase().includes(q)));
    if (sel !== null && opts.select && !shown.some((r) => opts.select!.key(r) === sel)) { sel = null; opts.select.hidden?.(); }
    if (col?.sort) sortShown(shown, col.sort, dir, col.missing ?? (() => false), opts.tie ?? (() => ''));
    count.textContent = shown.length > limit() ? `${limit()} of ${shown.length} shown · ${rows.length} in all` : `${opts.select ? 'Showing ' : ''}${shown.length} of ${rows.length}`;
    const total = shown.length;
    shown.splice(limit());
    opts.select?.shown?.(shown.map(opts.select.key));
    more.replaceChildren(total > shown.length ? h('button', { class: 'ghost', id: `${id}-more`, onclick: () => { st.shown = limit() + (opts.page ?? total); draw(); document.getElementById(`${id}-more`)?.focus(); } }, `Show ${Math.min(opts.page ?? total, total - shown.length)} more`) : '');
    if (rowsView && phone && shown.length) {
      const sortName = col ? sortChoices([col])[0]?.name ?? col.key : '';
      body.replaceChildren(h('ul', { class: 'phone-rows', 'aria-label': opts.caption }, shown.map((r) => {
        const acts = phone.actions(r, st.on);
        const bits = phoneLine(phone.items(r, st.on), col ? { key: col.key, label: sortName, text: col.phoneText?.(r) ?? cellText(col.cell(r)) } : null, phone.skip);
        const menu = acts.menu.filter((x) => x !== null && x !== undefined && x !== false);
        const menuId = `${id}-menu-${phone.key(r)}`, label = `Actions for ${phone.name(r)}`;
        let list: HTMLElement | null = null, btn: HTMLElement | null = null;
        if (menu.length) {
          list = h('div', { class: 'row-menu', id: `${menuId}-list`, role: 'group', 'aria-label': label, hidden: true }, menu);
          // Before the chosen button's own handler redraws: focus lands back on this row's ⋯.
          list.addEventListener('click', () => { board.focusAfter = menuId; }, true);
          btn = h('button', { class: 'ghost row-menu-btn', id: menuId, 'aria-label': label, 'aria-haspopup': 'true', 'aria-expanded': 'false', 'aria-controls': `${menuId}-list`, onclick: () => {
            const opening = list!.hidden;
            closeRowMenus();
            list!.hidden = !opening;
            btn!.setAttribute('aria-expanded', String(opening));
          } }, '⋯');
        }
        const pickable = opts.select ? selectRow(opts.select.key(r), opts.select.pick) : null;
        return h('li', { class: opts.select ? 'phone-row pickable' : 'phone-row', id: `${id}-row-${phone.key(r)}`, tabindex: opts.select ? 0 : -1, 'aria-label': phone.name(r), ...(pickable ? { onclick: pickable.onclick } : {}),
          onkeydown: (e: KeyboardEvent) => { if (e.key === 'Escape' && list && !list.hidden) { e.preventDefault(); e.stopPropagation(); closeRowMenus(null, true); return; } pickable?.onkeydown(e); } },
          h('div', { class: 'pr-head' }, h('span', { class: 'pr-title' }, phone.title(r)), acts.row.some(Boolean) || btn ? h('span', { class: 'pr-acts' }, acts.row, btn) : null),
          list,
          bits.length ? h('div', { class: 'pr-line' }, bits.map((b, i) => [i ? ' · ' : '', h(b.bold ? 'b' : 'span', { class: b.text.length > 24 ? 'pr-bit pr-wrap' : 'pr-bit' }, (id === 'roster-board' || id === 'free-agents') && /^(Ring|Talk|Look|Pot|Grade|Face|Heel) /.test(b.text) ? gradeWords(b.text) : b.text, b.crowd ? [' ', powerMark(b.crowd)] : null)])) : null,
          ((n) => (n === null || n === undefined || n === '' ? null : h('div', { class: 'pr-note' }, n)))(phone.note?.(r)),
          opts.fold?.(r) ?? null);
      })));
      return;
    }
    body.replaceChildren(shown.length ? h('div', { class: 'scroll' }, h('table', { class: 'sim-table' },
      h('caption', { class: 'visually-hidden' }, opts.caption),
      h('thead', {}, h('tr', {}, cols.map((c) => h('th', { class: c.cls ?? '', scope: 'col', 'aria-sort': c.sort && c.key === col?.key ? (dir === 1 ? 'ascending' : 'descending') : undefined, title: c.title },
        c.sort ? h('button', { class: 'th-sort', id: `${id}-sort-${c.key}`, 'aria-label': c.name ? `Sort by ${c.name}` : undefined, onclick: () => setSort(c.key === col?.key ? { sort: c.key, dir: dir === 1 ? -1 : 1 } : { sort: c.key, dir: -1 }) }, c.label, c.key === col?.key ? (dir === 1 ? ' ▲' : ' ▼') : '') : c.label)))),
      h('tbody', {}, shown.map((r) => [h('tr', { ...(opts.rowId ? { id: opts.rowId(r), tabindex: -1 } : {}), ...(opts.select ? ((k) => ({ 'data-id': k, 'aria-selected': String(k === sel), tabindex: 0, class: 'pickable', ...selectRow(k, opts.select!.pick) }))(opts.select.key(r)) : {}) }, cols.map((c) => h('td', { class: c.cls ?? '' }, c.cell(r)))),
        ((f) => (f ? h('tr', { class: 'fold-row' }, h('td', { colspan: cols.length }, f)) : null))(opts.fold?.(r) ?? null)])))) : rows.length && (q || on.length)
      ? h('div', { class: 'row sim-none' }, h('p', { class: 'note' }, opts.noMatch ?? opts.empty), h('button', { class: 'secondary', id: `${id}-clear`, onclick: clearFilters }, 'Clear filters'))
      : h('p', { class: 'note' }, opts.empty));
    if (shown.length) opts.fitTable?.(body.firstElementChild as HTMLElement);
  };
  const chips = (opts.filters ?? []).map((f) => h('button', { class: 'chip', id: `${id}-chip-${f.key}`, 'aria-pressed': String(st.on.includes(f.key)), onclick: (e: Event) => {
    st.on = st.on.includes(f.key) ? st.on.filter((k) => k !== f.key) : [...st.on, f.key];
    (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(st.on.includes(f.key)));
    keepListState(id); draw();
    opts.onFilters?.(st.on);
  } }, f.label));
  // On a phone the chips sit behind one Filters button (Version 227), which counts what's on; open or shut for the page's life.
  if (phone && chips.length) {
    const keys = (opts.filters ?? []).map((f) => f.key);
    const shut = !filtersOpen.get(id);
    const btn = h('button', { class: 'secondary sim-filters-btn', id: `${id}-filters`, 'aria-expanded': String(!shut), 'aria-controls': `${id}-filter-panel`, onclick: () => {
      const open = panel.hasAttribute('hidden');
      panel.hidden = !open; btn.setAttribute('aria-expanded', String(open)); filtersOpen.set(id, open);
    } }, filterName(keys));
    const clear = h('button', { class: 'ghost', id: `${id}-filters-clear`, onclick: clearFilters, hidden: !st.on.some((k) => keys.includes(k)) }, 'Clear filters');
    const panel: HTMLElement = h('div', { class: 'row sim-filter-panel', id: `${id}-filter-panel`, role: 'group', 'aria-label': foldSort ? 'Sort and filters' : 'Filters', hidden: shut }, foldSort ? sortBox : null, chips, clear);
    // Escape anywhere in the tools (the chips, Clear filters, the button itself) closes an open panel, and only the panel.
    const escClose = (e: KeyboardEvent) => { if (e.key !== 'Escape' || panel.hidden) return; e.preventDefault(); e.stopPropagation(); panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); filtersOpen.set(id, false); btn.focus(); };
    filterParts = { btn, clear, keys };
    draw();
    return h('div', { class: 'sim-list', id },
      h('div', { class: 'row sim-tools sim-phone', onkeydown: escClose }, searchBox(), foldSort ? null : sortBox, btn, count, views.length ? h('span', { class: 'view-toggle row', role: 'group', 'aria-label': 'View' }, views) : null, panel),
      body, more);
  }
  draw();
  return h('div', { class: 'sim-list', id },
    h('div', { class: 'row sim-tools' }, searchBox(), chips,
      count, sortBox, views.length ? h('span', { class: 'view-toggle row', role: 'group', 'aria-label': 'View' }, views) : null),
    body, more);
}
