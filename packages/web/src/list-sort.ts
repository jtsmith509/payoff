import type { TalentView } from './talent-views';

/**
 * A sort for each view of a list (Version 226): the Polish Audit saw Contracts' Pay/wk order carried into Scouting with no
 * arrow to show it. Each view keeps its own key and direction; a view never takes a sort it can't show.
 */
export type ViewSort = { sort: string; dir: 1 | -1 };

/** The view's own kept sort when its key is one the view shows, else `fallback`. Never another view's. */
export function viewSort(kept: Readonly<Record<string, ViewSort>> | undefined, view: string, valid: readonly string[], fallback: ViewSort): ViewSort {
  const own = kept?.[view];
  return own && valid.includes(own.sort) && (own.dir === 1 || own.dir === -1) ? { sort: own.sort, dir: own.dir } : fallback;
}

/** Rows in order: unknown values last in either direction, then `dir` × `cmp`, then `tie` ascending (name, then ID). */
export function sortShown<T>(rows: T[], cmp: (a: T, b: T) => number, dir: 1 | -1, missing: (r: T) => boolean, tie: (r: T) => string): T[] {
  return rows.sort((a, b) => {
    const ma = missing(a), mb = missing(b);
    if (ma !== mb) return ma ? 1 : -1;
    const c = ma ? 0 : dir * cmp(a, b);
    if (c !== 0) return c;
    const ta = tie(a), tb = tie(b);
    return ta < tb ? -1 : ta > tb ? 1 : 0;
  });
}

/** Each Talent view's first sort. Contracts' key is checked against what the list shows there (a free agent's has no Pay/wk). */
export const TALENT_SORT_DEFAULTS: Readonly<Record<TalentView, ViewSort>> = {
  booking: { sort: 'star', dir: -1 },
  scouting: { sort: 'pot', dir: -1 },
  contracts: { sort: 'pay', dir: -1 },
  performance: { sort: 'star', dir: -1 },
  all: { sort: 'star', dir: -1 },
};
