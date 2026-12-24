import { ageAt, bandIndex, calendarWeek, estimateIndex, estimateKey, estimateValue, letterBand, LETTER_BANDS, MONTH_LENGTHS,
  type OwnerRosterEntry, type OwnerView, type Weekday, type World } from '@payoff/engine';
import { namesFor, type RosterMoves } from './contracts';
import type { Difficulty } from './save';

export const measures = ['star', 'ring', 'talk', 'look', 'age'] as const;
export type Measure = typeof measures[number];
export const measureName: Record<Measure, string> = { star: 'Drawing Power', ring: 'Ring', talk: 'Talk', look: 'Look', age: 'Age' };
export type Ratings = Record<Measure, number | null>;
export interface RosterReading extends Ratings { count: number }

const banded = (key: Measure, level: Difficulty) => level !== 'easy' && key !== 'star' && key !== 'age';

/** Give each person one vote. Average visible bands, never the numbers hidden inside them. */
export function averages(rows: readonly Ratings[], level: Difficulty): RosterReading {
  return summarize(rows.map(r => visible(r, level)), level);
}

export function visible(row: Ratings, level: Difficulty): Ratings {
  const value = (k: Measure) => row[k] === null ? null : banded(k, level) ? bandIndex(row[k]) : Math.round(row[k]);
  return { star: value('star'), ring: value('ring'), talk: value('talk'), look: value('look'), age: value('age') };
}

function summarize(rows: readonly Ratings[], level: Difficulty): RosterReading {
  const mean = (key: Measure): number | null => {
    if (!rows.length) return null;
    const letters = banded(key, level);
    let sum = 0;
    for (const row of rows) {
      const value = row[key];
      if (value === null) return null;
      sum += value;
    }
    return letters ? Math.round(sum / rows.length) : Math.round(sum * 10 / rows.length) / 10;
  };
  return { count: rows.length, star: mean('star'), ring: mean('ring'), talk: mean('talk'), look: mean('look'), age: mean('age') };
}

export function readingText(r: Ratings, key: Measure, level: Difficulty): string {
  const value = r[key];
  if (value === null) return '—';
  if (banded(key, level)) return LETTER_BANDS[value]!.replace('-', '−');
  // Jobber reads the letter everybody else does, with the average itself beside it (I471).
  return `${key === 'star' || key === 'age' ? '' : `${letterBand(value).replace('-', '−')} `}${value.toFixed(1)}`;
}

export function changeText(from: Ratings, to: Ratings, key: Measure, level: Difficulty): string {
  const a = from[key], b = to[key];
  if (a === null || b === null) return '—';
  if (banded(key, level)) return b === a ? '=' : b > a ? '↑' : '↓';
  const delta = Math.round((b - a) * 10) / 10;
  return (delta === 0 ? '' : delta > 0 ? '+' : '−') + Math.abs(delta).toFixed(1);
}

export interface RecordPoint { week: number; reading: RosterReading }
interface Billing { week: number; day: Weekday; a: string; b: string; pair: Ratings[] }
export interface RosterHistory { level: Difficulty; first: RecordPoint; months: RecordPoint[]; featured: Billing[] }

export function officeRatings(r: OwnerRosterEntry): Ratings {
  return { star: r.starPower, age: r.age ?? null, ring: r.est.physicality, talk: r.est.storytelling, look: r.est.persona };
}

/** Start with the complete Office list before its decisions, regardless of the open tab or search. */
export function officeReading(view: OwnerView, world: World, level: Difficulty, moves?: RosterMoves): RosterReading {
  const hires = new Set(namesFor(moves, 'hire')), releases = new Set(namesFor(moves, 'release'));
  const rows = [...view.roster, ...view.pool.filter(x => hires.has(x.id))]
    .filter(x => !releases.has(x.id) && !world.wrestlers[x.id]?.attraction);
  return averages(rows.map(officeRatings), level);
}

export function startHistory(view: OwnerView, world: World, level: Difficulty): RosterHistory {
  const first = { week: view.calendar.week, reading: officeReading(view, world, level) };
  return { level, first, months: [], featured: [] };
}

export function featuredReading(history: RosterHistory): RosterReading {
  return summarize(history.featured.flatMap(x => x.pair), history.level);
}

const monthEnd = (week: number) => {
  const c = calendarWeek(week);
  return c.weekOfMonth === MONTH_LENGTHS[c.month - 1];
};
interface ResultNight {
  day: string; kind: string;
  matches: { slot: string; a: string; b: string; ids?: [string, string] }[];
}

/** Read the completed week with the Office's existing observations, without creating estimates or drawing again. */
export function weeklyRatings(world: World) {
  const { week } = world;
  const owner = world.promotion?.staff.owner, index = estimateIndex(world.estimates);
  return (id: string): Ratings => {
    const w = world.wrestlers[id], person = world.characters[id];
    const read = (key: 'physicality' | 'storytelling' | 'persona') => {
      if (!owner) return null;
      const record = index.get(estimateKey(owner.id, id, key));
      return w && record ? estimateValue(w.grades[key].value, record, owner.grades.talentEvaluation / 100) : null;
    };
    return { star: w?.starPower ?? null, age: person ? Math.floor(ageAt(person, week)) : null,
      ring: read('physicality'), talk: read('storytelling'), look: read('persona') };
  };
}

export function closingReading(world: World, level: Difficulty, ratings = weeklyRatings(world)): RosterReading {
  const regulars = (world.promotion?.roster ?? []).filter(id => !world.wrestlers[id]?.attraction);
  return averages(regulars.map(ratings), level);
}

export function recordRosterWeek(history: RosterHistory, world: World, nights: readonly ResultNight[]): RosterHistory {
  const { week, promotion } = world;
  if (!promotion || week < history.first.week || week <= Math.max(history.months.at(-1)?.week ?? 0, history.featured.at(-1)?.week ?? 0)) return history;
  const ratings = weeklyRatings(world);
  const { level } = history;
  let months = history.months;
  if (monthEnd(week)) {
    months = [...months, { week, reading: closingReading(world, level, ratings) }];
  }
  // Walk back so the last actual date of a repeat gets the billing, including after a substitution.
  const seen = new Set<string>(), added: Billing[] = [];
  for (const night of [...nights].reverse()) {
    const m = night.matches.find(x => x.slot === 'main');
    if (!m?.ids) continue;
    if (night.kind === 'loop') {
      const key = [...m.ids].sort().join('|');
      if (seen.has(key)) continue;
      seen.add(key);
    }
    added.unshift({ week, day: night.day as Weekday, a: m.a, b: m.b, pair: m.ids.map(id => visible(ratings(id), level)) });
  }
  return { ...history, months, featured: [...history.featured, ...added].slice(-4) };
}

/** This page-only record can be dropped independently of a playable save. */
export function readRosterHistory(raw: unknown, week: number, start: number, level: Difficulty): RosterHistory | undefined {
  const h = raw as RosterHistory | undefined;
  if (!h || h.level !== level || !Array.isArray(h.months) || h.months.length > Math.floor(week / 4) || !Array.isArray(h.featured) || h.featured.length > 4) return;
  const valid = (r: Ratings) => !!r && measures.every(k => {
    const v = r[k];
    return v === null || (Number.isFinite(v) && v >= 0 && (banded(k, level) ? Number.isInteger(v) && v < LETTER_BANDS.length : v <= (k === 'star' ? 10000 : 100)));
  });
  const point = (p: RecordPoint) => p && Number.isSafeInteger(p.week) && p.week >= Math.max(1, start)
    && valid(p.reading) && Number.isSafeInteger(p.reading.count) && p.reading.count >= 0;
  if (!point(h.first) || h.first.week > week + 1) return;
  let last = h.first.week - 1;
  for (const p of h.months) {
    if (!point(p) || p.week > week || p.week <= last || !monthEnd(p.week)) return;
    last = p.week;
  }
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  let prior = 0;
  for (const x of h.featured) {
    if (!x || !Number.isSafeInteger(x.week) || x.week < h.first.week || x.week > week || !days.includes(x.day)
      || typeof x.a !== 'string' || typeof x.b !== 'string' || !Array.isArray(x.pair) || x.pair.length !== 2 || !x.pair.every(valid)) return;
    const date = x.week * 7 + days.indexOf(x.day);
    if (date <= prior) return;
    prior = date;
  }
  return h;
}
