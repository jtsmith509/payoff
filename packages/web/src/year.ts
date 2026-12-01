/**
 * The year's facts and the year-end checkpoint (D135 S1). Facts are recorded as each week commits, from its report, so
 * they never have to be reconstructed from reports that are later compacted (the archive, below), or from plans the
 * player later replaced. After week 52 the year closes into a review the save keeps; the page shows it until the player
 * has seen it (`lastReviewedYear`). Pure: no DOM or storage, tested directly.
 */
import { calendarWeek, type World } from '@payoff/engine';
import type { MatchLine, WeekReport } from './report';

/** A match worth remembering: who, the result and its official rating. */
export interface FactMatch { week: number; a: string; b: string; winner: string | null; finish: string; official: number; blowoff: boolean }
/** What a year has held so far (D135). Names are as they were that week. */
export interface YearFacts {
  year: number;
  /** Weeks played this year, and the first and last of them (absolute). */
  weeks: number; first: number; last: number;
  /** Cash (cents) going into the year's first played week, and after its last; the gate in cents. */
  cashStart: number; cashEnd: number;
  /** Total gate. */
  gate: number;
  /** The best-rated match of the year, any slot. */
  best: FactMatch | null;
  /** The biggest crowd of a single night. */
  crowd: { week: number; town: string; attendance: number; capacity: number } | null;
  /** The Classic: its house and its main event, once played. */
  classic: { week: number; town: string; attendance: number; capacity: number; main: FactMatch | null } | null;
  /** Feuds blown off, and feuds that ended because the pair stopped working together. */
  blowoffs: number; apart: number;
  /** The owner's plans settled this year, in order (kept as they settle: a plan replaced later still counts). */
  plans: Array<{ week: number; text: string; met: boolean }>;
  /** The promotion folded this year. */
  folded: boolean;
}
/** A closed year: its facts, with the engine's own annual profit and Prestige when it recorded them. */
export interface YearReview extends YearFacts { profit: number | null; prestige: number | null }

const fact = (week: number, m: MatchLine): FactMatch | null =>
  m.official === null ? null : { week, a: m.a, b: m.b, winner: m.winner, finish: m.finish, official: m.official, blowoff: m.blowoff };

/** The year's facts with week `rep` added. A report from a later year starts a new year's facts. */
export function recordWeek(facts: YearFacts | undefined, rep: WeekReport): YearFacts {
  const cal = calendarWeek(rep.week);
  const f: YearFacts = facts && facts.year === cal.year ? structuredClone(facts) : {
    year: cal.year, weeks: 0, first: rep.week, last: rep.week, cashStart: rep.cashBefore, cashEnd: rep.cashBefore, gate: 0,
    best: null, crowd: null, classic: null, blowoffs: 0, apart: 0, plans: [], folded: false,
  };
  f.weeks += 1;
  f.last = rep.week;
  f.cashEnd = rep.cashAfter;
  for (const n of rep.nights) {
    f.gate += n.gate;
    if (!f.crowd || n.attendance > f.crowd.attendance) f.crowd = { week: rep.week, town: n.town, attendance: n.attendance, capacity: n.capacity };
    for (const m of n.matches) {
      const x = fact(rep.week, m);
      if (x && (!f.best || x.official > f.best.official)) f.best = x;
    }
  }
  if (cal.isTentpole) {
    const night = rep.nights.find((n) => n.kind === 'tentpole') ?? rep.nights.find((n) => n.day === 'Sat');
    const main = night?.matches.at(-1);
    if (night) f.classic = { week: rep.week, town: night.town, attendance: night.attendance, capacity: night.capacity, main: main ? fact(rep.week, main) : null };
  }
  f.blowoffs += rep.feudsEnded.filter((e) => e.how === 'blowoff').length;
  f.apart += rep.feudsEnded.filter((e) => e.how === 'apart').length;
  for (const p of rep.plans ?? []) f.plans.push({ week: rep.week, text: p.text, met: p.met });
  if (rep.folded) f.folded = true;
  return f;
}

/** Whether week `week` (absolute) is the last of its year, after which the year closes. */
export const closesYear = (week: number): boolean => calendarWeek(week).weekOfYear === 52;

/** Close the year: its facts, and the engine's profit (cents, as all cash here) and Prestige for it, if the world has them. */
export function closeYear(facts: YearFacts, world: World): YearReview {
  const rec = world.years.find((y) => y.year === facts.year);
  return { ...structuredClone(facts), profit: rec ? rec.profit : null, prestige: rec ? rec.prestige : null };
}

/** The review still to show: the latest closed year, if the player hasn't seen it. */
export function reviewDue(reviews: readonly YearReview[] | undefined, lastReviewed: number | undefined): YearReview | null {
  const r = reviews?.at(-1);
  return r && r.year > (lastReviewed ?? 0) ? r : null;
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const matchOk = (m: unknown) => m === null || (isObj(m) && isNum(m.week) && isStr(m.a) && isStr(m.b) && (m.winner === null || isStr(m.winner)) && isStr(m.finish) && isNum(m.official) && typeof m.blowoff === 'boolean');
/** A save's year facts, kept only if whole. */
export function validFacts(x: unknown): x is YearFacts {
  if (!isObj(x)) return false;
  const nums = ['year', 'weeks', 'first', 'last', 'cashStart', 'cashEnd', 'gate', 'blowoffs', 'apart'];
  if (!nums.every((k) => isNum(x[k])) || typeof x.folded !== 'boolean' || !matchOk(x.best)) return false;
  const c = x.crowd, k = x.classic;
  if (!(c === null || (isObj(c) && isNum(c.week) && isStr(c.town) && isNum(c.attendance) && isNum(c.capacity)))) return false;
  if (!(k === null || (isObj(k) && isNum(k.week) && isStr(k.town) && isNum(k.attendance) && isNum(k.capacity) && matchOk(k.main)))) return false;
  return Array.isArray(x.plans) && x.plans.every((p) => isObj(p) && isNum(p.week) && isStr(p.text) && typeof p.met === 'boolean');
}
/** A save's closed years, kept only if whole and in order. */
export function validReviews(x: unknown): x is YearReview[] {
  return Array.isArray(x) && x.every((r, i) => validFacts(r) && ((r as YearReview).profit === null || isNum((r as YearReview).profit)) && ((r as YearReview).prestige === null || isNum((r as YearReview).prestige))
    && (i === 0 || r.year > (x[i - 1] as YearReview).year));
}

/**
 * A week older than the last 8, kept as a summary (D135 S1, used from S3): what the Books' trends and the year's charts
 * read, without the nights' match lines and inbox items that make a full report large.
 */
export interface ArchivedWeek {
  archived: true;
  week: number; label: string; cashBefore: number; cashAfter: number; folded: boolean;
  /** Each night's crowd, house and gate, without its matches. */
  nights: Array<{ day: string; town: string; kind: string; attendance: number; capacity: number; gate: number }>;
  /** The week's main event: the last match of its biggest show. */
  main: FactMatch | null;
  feudsEnded: WeekReport['feudsEnded'];
  plans?: WeekReport['plans'];
}
/** A full week's report, summarised for the archive. */
export function archiveWeek(rep: WeekReport): ArchivedWeek {
  const top = [...rep.nights].sort((x, y) => (y.kind === 'loop' ? 0 : 1) - (x.kind === 'loop' ? 0 : 1) || y.attendance - x.attendance)[0];
  const m = top?.matches.at(-1);
  return {
    archived: true, week: rep.week, label: rep.label, cashBefore: rep.cashBefore, cashAfter: rep.cashAfter, folded: rep.folded,
    nights: rep.nights.map(({ day, town, kind, attendance, capacity, gate }) => ({ day, town, kind, attendance, capacity, gate })),
    main: m ? fact(rep.week, m) ?? { week: rep.week, a: m.a, b: m.b, winner: m.winner, finish: m.finish, official: 0, blowoff: m.blowoff } : null,
    feudsEnded: rep.feudsEnded, ...(rep.plans ? { plans: rep.plans } : {}),
  };
}
