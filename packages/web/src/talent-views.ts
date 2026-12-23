/**
 * Talent's views (audit pass 3, release 2): the table shows one view's columns at a time, after the wrestler's name.
 * Pure, so the column sets, the remembered view and the Underpaid jump can be tested on their own.
 */
export type TalentView = 'booking' | 'scouting' | 'contracts' | 'performance' | 'all';

/** The whole roster, even when a search or filter hides some wrestlers. A second booking adds no wrestler. */
export function rosterTotals(rows: ReadonlyArray<{ r: { alignment?: string | null }; slot: string | null }>): string {
  const side = (label: string) => {
    const n = rows.filter(x => x.r.alignment === label).length;
    return `${n} ${label}${n === 1 ? '' : 's'}`;
  };
  return `${side('face')} · ${side('heel')} · ${rows.filter(x => x.slot).length} booked`;
}

/** Radford's program line stands alone. Other combinations from the catalog keep their own second line. */
export function programCopy(lines: readonly string[]): string {
  if (lines[0]?.endsWith('picks up the microphone in Port Quinlan, the beer line stops moving.')
      && lines[1]?.endsWith('feet and quicker off the top rope.')) return lines[0];
  return lines.join(' ');
}

/** The views, in the order the tabs show them. */
export const TALENT_VIEWS: ReadonlyArray<{ id: TalentView; label: string }> = [
  { id: 'booking', label: 'Booking' },
  { id: 'scouting', label: 'Scouting' },
  { id: 'contracts', label: 'Contracts' },
  { id: 'performance', label: 'Performance' },
  { id: 'all', label: 'All attributes' },
];

/** The roster's columns by view (the table's column keys); `name` always comes first and isn't listed. null: every column but the actions. */
export const VIEW_COLUMNS: Readonly<Record<TalentView, readonly string[] | null>> = {
  booking: ['style', 'star', 'feud', 'slot', 'grade'],
  scouting: ['age', 'ring', 'talk', 'look', 'pot', 'prog'],
  contracts: ['deal', 'points', 'ends', 'pay', 'short'],
  performance: ['record', 'star', 'face', 'heel'],
  all: null,
};

/** The free agents' columns: only these views are offered for them. */
export const FREE_VIEW_COLUMNS: Readonly<Partial<Record<TalentView, readonly string[] | null>>> = {
  booking: ['style', 'star', 'ask', 'points'],
  scouting: ['age', 'ring', 'talk', 'look', 'pot', 'prog'],
  contracts: ['ask', 'points', 'charge'],
  all: null,
};

/** Where the browser keeps the last view chosen. */
export const TALENT_VIEW_KEY = 'payoff-talent-view';

const isView = (v: unknown): v is TalentView => typeof v === 'string' && TALENT_VIEWS.some((x) => x.id === v);

/** The view Talent opens on: the stored one, or Booking when storage throws or holds anything else. */
export function rememberedView(read: () => string | null): TalentView {
  try {
    const v = read();
    return isView(v) ? v : 'booking';
  } catch {
    return 'booking';
  }
}

/** Filtering Underpaid opens Contracts, where the pay columns are; any other filter keeps the view. */
export const viewForFilters = (on: readonly string[], current: TalentView): TalentView => (on.includes('short') ? 'contracts' : current);

/** Below this width (and above a phone's) a picked wrestler opens in a drawer at the right, not the panel (Version 227). */
export const SHEET_QUERY = '(max-width: 999px)';

/**
 * Where a picked wrestler shows (Version 227): a phone's full-screen sheet; a 360 px drawer below 1000 px, or in All
 * attributes at any width, so the table keeps its full width; else the panel beside the table.
 */
export function talentPlace(x: { phone: boolean; narrow: boolean; view: TalentView }): 'panel' | 'sheet' | 'drawer' {
  if (x.phone) return 'sheet';
  return x.narrow || x.view === 'all' ? 'drawer' : 'panel';
}
