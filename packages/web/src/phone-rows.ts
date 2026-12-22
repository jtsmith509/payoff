/**
 * The boards as rows on a phone (BACKLOG 78, management at 360 px): the pure rules behind `simTable`'s phone mode.
 * A row's second line is the board's figures as short "label value" items; the figure the list is sorted by is bold,
 * and appended when the line doesn't carry it. Every value is the table's own text: these rules only arrange it.
 */

/** The width the page treats as a phone (the Inbox's media query). */
export const PHONE_QUERY = '(max-width: 760px)';

/** One figure on a row's second line: the column it stands for (or a mark's key), its label ('' for a mark) and its text. */
export interface PhoneItem { key: string; label: string; text: string; crowd?: 'hot' | 'cold' | undefined }
/** One piece of the second line, already worded. */
export interface PhoneBit { text: string; bold: boolean; crowd?: PhoneItem['crowd'] }

/** "Ring B"; a mark ("in a feud") alone. */
export function itemText(i: PhoneItem): string {
  return i.label ? `${i.label} ${i.text}`.trim() : i.text;
}

/**
 * The second line: each item as a bit, the sorted one bold; a sorted figure the line doesn't carry is appended, bold.
 * Nothing is bolded or appended for no sort, or for a sort on a line-1 column (`skip`). Empty items are dropped.
 */
export function phoneLine(items: readonly PhoneItem[], sorted: PhoneItem | null, skip: readonly string[]): PhoneBit[] {
  const key = sorted && !skip.includes(sorted.key) ? sorted.key : null;
  const kept = items.filter((i) => i.text !== '');
  const bit = (i: PhoneItem): PhoneBit => ({ text: itemText(i), bold: key !== null && i.key === key, ...(i.crowd ? { crowd: i.crowd } : {}) });
  const out = kept.map(bit);
  if (key !== null && sorted!.text !== '' && !kept.some((i) => i.key === key)) out.push(bit(sorted!));
  return out;
}

/** The Sort control's choices: the sortable columns in table order, named by `name`, else a string label, else the key. */
export function sortChoices(cols: ReadonlyArray<{ key: string; name?: string; label: unknown; sort?: unknown }>): Array<{ key: string; name: string }> {
  return cols.filter((c) => c.sort).map((c) => ({ key: c.key, name: c.name ?? (typeof c.label === 'string' && c.label ? c.label : c.key) }));
}

/** A board on a phone: its rows, or the full table (Compare). */
export type BoardView = 'rows' | 'compare';
export function viewOf(st: { view?: unknown }): BoardView {
  return st.view === 'compare' ? 'compare' : 'rows';
}

/** The phone's Filters button (Version 227): "Filters", or how many of this list's own filters are on. */
export function filtersLabel(on: readonly string[], keys: readonly string[]): string {
  const n = on.filter((k) => keys.includes(k)).length;
  return n ? `Filters (${n} on)` : 'Filters';
}

const kept = (items: PhoneItem[]): PhoneItem[] => items.filter((i) => i.text !== '');
/** A pair on Start a feud (Version 227): its heat, and the booker's first-match forecast (none on Hard). */
export function startItems(x: { heat: string | null; first: string | null }): PhoneItem[] {
  return kept([{ key: 'heat', label: 'Heat', text: x.heat ?? '' }, { key: 'stars', label: 'First match', text: x.first ?? '' }]);
}
/** A matchup in the picker (Version 227): stars (none on Hard), heat, the feud's weeks, Can end, and the booker's length. */
export function matchupItems(x: { stars: string | null; heat: string; feud: string | null; canEnd: boolean; mins: string }): PhoneItem[] {
  return kept([
    { key: 'stars', label: 'Stars', text: x.stars ?? '' },
    { key: 'heat', label: 'Heat', text: x.heat },
    { key: 'feud', label: 'Feud', text: x.feud ?? '' },
    { key: 'end', label: '', text: x.canEnd ? 'Can end' : '' },
    { key: 'mins', label: '', text: `${x.mins} min` },
  ]);
}

/** Where focus goes when a width change hides the focused list control (the final review): a chip goes behind the phone's
 *  Filters button, and the button (or its Clear filters) gives way to the search box and the chips on a wide screen. */
export function focusFallback(id: string): string | null {
  if (id.endsWith('-filters-clear')) return `${id.slice(0, -'-filters-clear'.length)}-filters`;
  if (id.endsWith('-filters')) return `${id.slice(0, -'-filters'.length)}-search`;
  const at = id.lastIndexOf('-chip-');
  return at > 0 ? `${id.slice(0, at)}-filters` : null;
}
