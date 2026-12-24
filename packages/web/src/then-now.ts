import { calendarOf, calendarWeek, feudGrade, LETTER_BANDS, WEEKS_PER_YEAR, type OwnerRosterEntry, type OwnerView, type Town, type World } from '@payoff/engine';
import { yearName } from './civil';
import { h } from './dom';
import { changeText, measureName, measures, officeRatings, readingText, visible, type Ratings } from './roster-history';
import { pairKey } from './plans';
import type { WeekReport } from './report';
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

interface Comparison { heads: string[]; rows: Row[] }
type Figure = number | null;
type Format = 'cash' | 'crowd' | 'stars' | 'heat' | 'grade';
interface Column { label: string; format: Format; first: Figure; current: Figure }

// Keep the rounded readings in hundredths (tenths for crowds), whole dollars or grade steps.
// The difference must agree with the two printed numbers, including at a half dollar or eighth star.
function reading(x: Figure, format: Format): Figure {
  if (x === null || !Number.isFinite(x)) return null;
  switch (format) {
    case 'grade': return LETTER_BANDS.indexOf(feudGrade(x));
    case 'cash': return Math.sign(x) * Math.round(Math.abs(x) / 100);
    case 'crowd': return Math.round(x * 10);
    default: return Math.round(Number(x.toFixed(2)) * 100);
  }
}

function display(x: Figure, format: Format, change = false): string {
  if (x === null) return '—';
  if (format === 'grade') return change ? (x > 0 ? '↑' : x < 0 ? '↓' : '=') : LETTER_BANDS[x]!.replace('-', '−');
  const v = Math.abs(x), prefix = change || x < 0 ? sign(x) : '';
  if (format === 'cash') return prefix + dollars(v * 100);
  if (format === 'crowd') return prefix + (v / 10).toFixed(1);
  return prefix + (v / 100).toFixed(2) + (format === 'stars' ? '★' : '');
}

function compare(heading: string, first: string | null, current: string, columns: Column[]): Comparison | null {
  const shown = columns.filter(c => c.current !== null || (first && c.first !== null));
  if (!shown.length) return null;
  const line = (key: 'first' | 'current' | 'change', label: string): Row => ({
    key, label, cells: shown.map(c => {
      const a = reading(c.first, c.format), b = reading(c.current, c.format);
      if (key === 'change') return display(a === null || b === null ? null : b - a, c.format, true);
      return display(key === 'first' ? a : b, c.format);
    }),
  });
  const now = line('current', current);
  return { heads: [heading, ...shown.map(c => c.label)], rows: first ? [line('first', first), now, line('change', 'Change')] : [now] };
}

function period(group: WeekReport[]): string {
  const a = calendarWeek(group[0]!.week), b = calendarWeek(group.at(-1)!.week);
  if (group.length === 1) return `Week ${a.weekOfYear}, ${yearName(a.year)}`;
  const range = (from: number, to: number, y: number) => `${from}${from === to ? '' : '–' + to}, ${yearName(y)}`;
  return 'Weeks ' + (a.year === b.year ? range(a.weekOfYear, b.weekOfYear, a.year)
    : range(a.weekOfYear, WEEKS_PER_YEAR, a.year) + ' and ' + range(1, b.weekOfYear, b.year));
}

/** Match the weekly accounts, including Saturdays. Never substitute another week for a missing report. */
export function booksComparison(reports: WeekReport[], start: number): Comparison | null {
  const end = reports.at(-1)?.week;
  if (!end) return null;
  const recent = reports.slice(-4).reverse();
  const gap = recent.findIndex((r, i) => r.week !== end - i);
  const now = recent.slice(0, gap < 0 ? recent.length : gap).reverse();
  const lastYear = end - WEEKS_PER_YEAR - 3 >= start;
  const from = lastYear ? end - WEEKS_PER_YEAR - 3 : start;
  const earlier = reports.filter(r => r.week >= from && r.week < from + 4);
  const old = now.length === 4 && now[0]!.week > from && earlier.length === 4
    && earlier.every((r, i) => r.week === from + i) ? earlier : null;
  const mean = (group: WeekReport[] | null, field: 'gate' | 'attendance') => group
    ? group.reduce((sum, r) => sum + r.nights.reduce((v, n) => v + n[field], 0), 0) / group.length : null;
  return compare('Accounts', old && (lastYear ? 'Last year' : 'Opening') + ' · ' + period(old), 'Current · ' + period(now), [
    { label: 'Closing cash', format: 'cash', first: old?.at(-1)?.cashAfter ?? null, current: now.at(-1)!.cashAfter },
    { label: 'Avg. gate', format: 'cash', first: mean(old, 'gate'), current: mean(now, 'gate') },
    { label: 'Avg. crowd', format: 'crowd', first: mean(old, 'attendance'), current: mean(now, 'attendance') },
  ]);
}

interface Meeting { heat: Figure; paid: number; rating: Figure }

/** The last appearance carries the booker's estimate for the entire week. Never infer heat from a result. */
export function feudComparison(reports: WeekReport[], start: number, ids: string, names: string, hard: boolean): Comparison | null {
  const meetings: Meeting[] = [];
  for (const r of reports) {
    if (r.week < start) continue;
    const matches = r.nights.flatMap(n => n.matches
      .filter(m => m.ids ? pairKey(...m.ids) === ids : pairKey(m.a, m.b) === names)
      .map(m => ({ m, paid: n.attendance })));
    const heat = matches.at(-1)?.m.weekly?.heat?.[1];
    for (const { m, paid } of matches) meetings.push({ heat: heat ?? null, paid, rating: m.critic });
  }
  if (!meetings.length) return null;
  const two = meetings.length >= 4, size = two ? 2 : 1;
  const first = meetings.slice(0, size), latest = meetings.slice(-size);
  const mean = (group: Meeting[], field: 'paid' | 'rating') => group.some(m => m[field] === null) ? null
    : group.reduce((sum, m) => sum + m[field]!, 0) / group.length;
  const label = (two ? 'First two' : 'First match') + (start < reports[0]!.week ? ' on file' : '');
  const columns: Column[] = [
    { label: 'Heat at week’s end', format: hard ? 'grade' : 'heat', first: first.at(-1)!.heat, current: latest.at(-1)!.heat },
  ];
  if (!hard) columns.push({ label: two ? 'Avg. crowd' : 'Crowd', format: 'crowd', first: mean(first, 'paid'), current: mean(latest, 'paid') });
  columns.push({ label: two ? 'Avg. rating' : 'Rating', format: 'stars', first: mean(first, 'rating'), current: mean(latest, 'rating') });
  return compare('Matches', meetings.length === 1 ? null : label, meetings.length === 1 ? label : two ? 'Last two' : 'Latest', columns);
}

/** Use the roster's narrow layout, with one track per available figure. */
export function comparisonBlock(id: string, title: string, data: Comparison | null, note: string | null = null): HTMLElement | null {
  if (!data) return null;
  const table = comparisonTable(title, data.heads, data.rows);
  for (const row of table.querySelectorAll('tr')) row.style.gridTemplateColumns = `repeat(${data.heads.length - 1}, 1fr)`;
  return h('div', { id, style: 'container-type: inline-size; margin-block: 8px' },
    h('h4', { class: 'label', style: 'margin: 0 0 4px' }, 'Then and now'), table, note ? h('p', { class: 'note', style: 'margin: 4px 0 0' }, note) : null);
}
