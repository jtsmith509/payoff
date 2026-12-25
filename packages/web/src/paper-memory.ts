/**
 * What the paper remembers (I522): every match and every house in the reports a career has kept, oldest first, asked
 * about in the ways a story needs. Weeks kept in short (year.ts) hold everything read here.
 */
import type { Weekday } from '@payoff/engine';
import { DAY_NAMES, MONTH_NAMES, nightDate } from './civil';
import type { BeltResult } from './official';
import type { WeekReport } from './report';

export interface Row {
  week: number; day: string; town: string; att: number; cap: number; big: boolean; classic: boolean;
  /** The night's place in its own week's report, for the photograph. */
  at: number;
  a: string; b: string; w: string | null; f: string; min: number;
  /** The critic's stars, or -1 where nobody gave any. */
  stars: number;
  main: boolean; llt: boolean; belt?: BeltResult;
}
export interface House {
  week: number; day: string; town: string; townId?: string; at: number; att: number; cap: number; full: boolean; big: boolean;
  /** What a seat cost, near enough to tell two prices apart. */
  price: number; rows: Row[]; top: Row; stars: number;
}
/** A week the same two had the main event in every town on the road. */
export interface Top { week: number; key: string; a: string; b: string; rows: Row[]; won: string | null }

export const pairOf = (r: { a: string; b: string }): string => [r.a, r.b].sort().join('+');
export const loserOf = (r: Row): string => r.w === r.a ? r.b : r.a;
/** One man beat the other: he won, and not because somebody was thrown out. */
export const beat = (r: Row): boolean => !!r.w && r.f !== 'dq';
export const wins = (rs: readonly Row[], id: string, f?: string): number => rs.filter((r) => r.w === id && (!f || r.f === f)).length;
export const townsIn = (rs: readonly { town: string }[]): number => new Set(rs.map((r) => r.town)).size;
export const paid = (rs: readonly { att: number }[]): number => rs.reduce((n, r) => n + r.att, 0);
export const dayOf = (x: { day: string }): string => DAY_NAMES[x.day] ?? x.day;

type When = { week: number; day: string };
const date = (x: When) => nightDate(x.week, x.day as Weekday);
const monthsApart = (a: Date, b: Date) => (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
/** The month a night fell in, with its year once the month alone could mean this year's. */
export function monthOf(then: When, now: When): string {
  const d = date(then);
  return MONTH_NAMES[d.getUTCMonth()]! + (monthsApart(d, date(now)) >= 11 ? ` ${d.getUTCFullYear()}` : '');
}
export const sameMonth = (a: When, b: When): boolean => monthsApart(date(a), date(b)) === 0;
export const weeksBetween = (a: When, b: When): number => Math.floor((date(b).getTime() - date(a).getTime()) / 6048e5);

export class Memory {
  readonly rows: Row[] = [];
  readonly houses: House[] = [];
  /** The record starts with the promotion's first week and misses none, so "ever" and "never" can be said. */
  readonly whole: boolean;
  readonly week: number;
  private readonly byWeek = new Map<number, House[]>();

  constructor(earlier: readonly WeekReport[], rep: WeekReport) {
    let whole = true, last = 0;
    for (const r of [...earlier, rep]) {
      whole &&= r.week === last + 1;
      last = r.week;
      const week: House[] = [];
      for (const [at, n] of r.nights.entries()) {
        if (n.matches.some((m) => !m.ids)) whole = false;
        const night = { week: r.week, day: n.day, town: n.town, at, att: n.attendance, cap: n.capacity, big: n.kind !== 'loop' };
        const rows = n.matches.flatMap((m, k): Row[] => m.ids ? [{ ...night, classic: n.kind === 'tentpole', a: m.ids[0], b: m.ids[1],
          w: m.broken ? null : m.winnerId ?? (m.winner === null ? null : m.winner === m.a ? m.ids[0] : m.ids[1]), f: m.broken ? 'no_contest' : m.finish, min: m.minutes,
          stars: m.critic ?? -1, main: k === n.matches.length - 1 && m.slot === 'main', llt: m.stip === 'llt', ...(m.belt ? { belt: m.belt } : {}) }] : []);
        this.rows.push(...rows);
        const top = rows.at(-1);
        if (top?.main) week.push({ ...night, ...(n.townId !== undefined ? { townId: n.townId } : {}), full: n.attendance >= n.capacity,
          price: n.attendance ? Math.round(n.gate / n.attendance) : 0, rows, top, stars: Math.max(...rows.map((x) => x.stars)) });
      }
      this.houses.push(...week);
      this.byWeek.set(r.week, week);
    }
    this.whole = whole;
    this.week = rep.week;
  }

  nights(week = this.week): readonly House[] { return this.byWeek.get(week) ?? []; }
  road(week = this.week): readonly House[] { return this.nights(week).filter((h) => !h.big); }
  /** Whether every week from this one on is in the record. */
  since(week: number): boolean {
    for (let k = week; k <= this.week; k++) if (!this.byWeek.has(k)) return false;
    return true;
  }
  pair(a: string, b: string): Row[] { return this.rows.filter((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)); }
  of(id: string): Row[] { return this.rows.filter((r) => r.a === id || r.b === id); }
  visits(town: string): House[] { return this.houses.filter((h) => h.town === town); }
  /** The pair with the main event in every town on the road that week, and who won them all. */
  top(week: number): Top | null {
    const road = this.road(week), first = road[0]?.top;
    if (!first || road.some((h) => pairOf(h.top) !== pairOf(first))) return null;
    const rows = road.map((h) => h.top), w = first.w;
    return { week, key: pairOf(first), a: first.a, b: first.b, rows, won: rows.length >= 4 && w && rows.every((r) => r.w === w) ? w : null };
  }
}
/** How many matches in a row these end with that came out this way for him: 1 won, -1 lost. A draw or no decision ends a run. */
export function runOf(rs: readonly Row[], id: string, way: 1 | -1): number {
  let n = 0;
  for (let k = rs.length - 1; k >= 0 && rs[k]!.w && (rs[k]!.w === id) === (way === 1); k--) n++;
  return n;
}
