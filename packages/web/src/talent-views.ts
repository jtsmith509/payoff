/**
 * Talent's views (audit pass 3, release 2): the table shows one view's columns at a time, after the wrestler's name.
 * Pure, so the column sets, the remembered view and the Underpaid jump can be tested on their own.
 */
export type TalentView = 'booking' | 'scouting' | 'contracts' | 'performance' | 'all';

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
  contracts: ['deal', 'pay', 'short'],
  performance: ['record', 'star', 'face', 'heel'],
  all: null,
};

/** The free agents' columns: only these views are offered for them. */
export const FREE_VIEW_COLUMNS: Readonly<Partial<Record<TalentView, readonly string[] | null>>> = {
  booking: ['style', 'star', 'ask'],
  scouting: ['age', 'ring', 'talk', 'look', 'pot', 'prog'],
  contracts: ['ask', 'charge'],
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
