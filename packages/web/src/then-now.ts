import { calendarOf, LETTER_BANDS, type OwnerRosterEntry, type OwnerView, type Town, type World } from '@payoff/engine';
import { yearName } from './civil';
import { h } from './dom';
import { changeText, measureName, measures, officeRatings, readingText, visible, type Ratings } from './roster-history';
import type { Save } from './save';
import { dollars } from './screens/formatters';
import { moodOf } from './town-tastes';

interface Signing extends Ratings { week: number; pay: number | null }
export interface Openings {
  files: Record<string, Signing>;
  towns: Record<string, { week: number; popularity: number }>;
}

// The Talent File uses letter bands even on Easy. Keep the displayed bands, never their underlying estimates.
function signing(r: OwnerRosterEntry, week: number, flat: number | null): Signing {
  return { ...visible(officeRatings(r), 'standard'), week, pay: r.deal?.guarantee ?? r.ask?.guarantee ?? flat };
}

/** Start at the first known Office. On commit keep only the final roster, using the pre-show offer for new hires. */
export function recordOpenings(g: Save, view: OwnerView | undefined, flat: number | null, after?: World): void {
  const week = g.world.week + 1;
  const book = g.openings ??= { files: {}, towns: Object.fromEntries(g.world.towns.map(t => {
    const old = g.townBooks?.[t.id]?.years[0];
    return [t.id, { week: old?.from ?? week, popularity: old?.start ?? t.popularity }];
  })) };
  const keep = after?.promotion?.roster;
  if (view) {
    for (const r of view.roster) book.files[r.id] ??= signing(r, week, flat);
    if (keep) for (const r of view.pool) if (keep.includes(r.id)) book.files[r.id] = signing(r, week, flat);
  }
  if (keep) for (const id of Object.keys(book.files)) if (!keep.includes(id)) delete book.files[id];
}

export function readOpenings(raw: unknown, start: number, now: number): Openings | undefined {
  const b = raw as Openings | undefined;
  const validWeek = (n: number) => Number.isInteger(n) && n >= start && n <= now;
  if (!b?.files || typeof b.files !== 'object' || Array.isArray(b.files)
    || !b.towns || typeof b.towns !== 'object' || Array.isArray(b.towns)) return;
  if (!Object.values(b.towns).every(t => t && validWeek(t.week) && Number.isFinite(t.popularity))) return;
  return Object.values(b.files).every(r => r && validWeek(r.week) && (r.pay === null || Number.isSafeInteger(r.pay) && r.pay >= 0)
    && measures.every(k => {
      const v = r[k];
      return v === null || Number.isInteger(v) && v >= 0 && v < (k === 'star' ? 10001 : k === 'age' ? 101 : LETTER_BANDS.length);
    })) ? b : undefined;
}

interface Row { key: string; label: string; cells: string[]; month?: number }

export function comparisonTable(title: string, heads: string[], rows: Row[]): HTMLElement {
  return h('table', { class: 'avg-table num', 'aria-label': title },
    h('thead', {}, h('tr', {}, heads.map(x => h('th', { scope: 'col' }, x)))),
    h('tbody', {}, rows.map(({ key, label, cells, month }) =>
      h('tr', { 'data-reading': key, 'data-month': month },
        h('th', { scope: 'row' }, label), cells.map(x => h('td', {}, x))))));
}

export const fileHeads = ['Talent', ...measures.map(k => measureName[k]), 'Weekly pay'];

function rows(g: Save, week: number | undefined, current: string[], first: () => string[], change: () => string[]): Row[] {
  const now = { key: 'current', label: 'Current', cells: current };
  if (!week || week > g.world.week || g.world.week < g.scenario.startWeek + 3) return [now];
  const c = calendarOf(g.world, week);
  const label = week === g.scenario.startWeek ? 'Opening' : `Week ${c.weekOfYear} · ${yearName(c.year)}`;
  return [{ key: 'first', label, cells: first() }, now, { key: 'change', label: 'Change', cells: change() }];
}

const money = (v: number | null) => v === null ? '—' : dollars(v);
const sign = (v: number) => v < 0 ? '−' : v > 0 ? '+' : '';
const difference = (a: number | null, b: number | null) => {
  if (a === null || b === null) return '—';
  const d = Math.round(b / 100) - Math.round(a / 100);
  return sign(d) + dollars(Math.abs(d) * 100);
};

export function fileRows(g: Save, r: OwnerRosterEntry, flat: number | null): Row[] {
  const now = signing(r, g.world.week + 1, flat), old = g.openings?.files[r.id] ?? now;
  const line = (x: Signing) => [...measures.map(k => readingText(x, k, 'standard')), money(x.pay)];
  return rows(g, old.week, line(now), () => line(old),
    () => [...measures.map(k => changeText(old, now, k, 'standard')), difference(old.pay, now.pay)]);
}

interface Visit { n: { attendance: number; gate: number } }

/** The Circuit supplies visits newest first. Round before subtracting so the printed figures add up. */
export function townComparisonRows(g: Save, town: Pick<Town, 'id' | 'popularity'>, visits: Visit[]): Row[] {
  const first = g.openings?.towns[town.id];
  const mean = (group: Visit[], k: 'attendance' | 'gate') =>
    group.length ? group.reduce((sum, x) => sum + x.n[k], 0) / group.length : null;
  const figures = (group: Visit[], pop: number) => ({
    mood: moodOf(pop), paid: mean(group, 'attendance')?.toFixed(1) ?? '—', gate: mean(group, 'gate'),
  });
  const now = figures(visits.slice(0, 4), town.popularity);
  const old = figures(visits.slice(-4), first?.popularity ?? town.popularity);
  const line = (x: typeof now) => [x.mood, x.paid, money(x.gate)];
  return rows(g, visits.length >= 5 ? first?.week : undefined, line(now), () => line(old), () => {
    const d = Number(now.paid) - Number(old.paid);
    return [now.mood === old.mood ? '=' : town.popularity > first!.popularity ? '↑' : '↓',
      sign(d) + Math.abs(d).toFixed(1), difference(old.gate, now.gate)];
  });
}
