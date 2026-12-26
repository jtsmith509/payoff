/**
 * The year's facts and the year-end checkpoint (D135 S1). Facts are recorded as each week commits, from its report, so
 * they never have to be reconstructed from reports that are later compacted (the archive, below), or from plans the
 * player later replaced. After week 52 the year closes into a review the save keeps; the page shows it until the player
 * has seen it (`lastReviewedYear`). Pure: no DOM or storage, tested directly.
 */
import { calendarWeek, type FallScore, type StipulationKind, type World } from '@payoff/engine';
import { dateShort, saturdayOf } from './civil';
import { nameIn, type MatchLine, type NightLine, type WeekPayroll, type WeekReport, type WeekTv } from './report';

export function classicReviewLine(m: Pick<FactMatch, 'a' | 'b' | 'winner' | 'finish'>, belt?: MatchLine['belt']): string {
  const result = m.winner ? m.winner + ' beat ' + (m.winner === m.a ? m.b : m.a) + (m.finish === 'dq' ? ' by DQ' : '')
    : m.a + ' and ' + m.b + (m.finish === 'draw' ? ' drew' : ' went to a no contest');
  if (!belt) return result;
  if (!belt.holder) return result + '. The belt stayed vacant';
  return belt.from === belt.to ? result + '. ' + belt.holder + ' kept the belt' : result + ' for the belt';
}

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
  /**
   * The year's growth (Codex R11): for each roster wrestler, the booker's estimate of his current headline (better side)
   * and his bouts seen so far, in his first week on the roster that year. The review's most improved starts here. 0.19.0
   * saves kept `climb` (progress, which a sharper read can move without growth); it's ignored.
   */
  growth?: Record<string, [number, number]>;
  climb?: Record<string, number>;
  /**
   * The year's growth as measured from 0.19.2 (Codex R12): each roster wrestler's headline as it truly stands (better
   * side) and his bouts seen, in his first week on the roster that year. `growth` (estimates, whose error narrows) is
   * kept in older saves and not used.
   */
  growthTrue?: Record<string, [number, number]>;
  /** Personal deals (D157): the year's payroll (cents) and renewals, and who jumped for money; absent under the legacy economy. */
  payroll?: WeekPayroll & { weeks: number; counted?: number; countedGuarantees?: number; countedPayoffs?: number };
}
/** A closed year: its facts, with the engine's own annual profit and Prestige when it recorded them. */
/** The championship at a year's end (D138): its champion (by name; null while vacant), since when, its changes that year, its Prestige. */
export interface YearTitle { name: string; holder: string | null; since: number | null; changes: number; prestige: number }
/**
 * The year's most improved (Codex R11): the wrestler whose headline truly rose most, by name, the booker's estimate of
 * it at the year's end, and over how many bouts. `from` is 0.19.2's invented start, kept in old reviews, not shown (Codex R13).
 */
export interface YearImproved { name: string; from?: number; to: number; bouts: number }
/** 0.19.0's biggest climber, by progress: kept in old reviews, no longer shown. */
export interface YearClimber { name: string; from: number; to: number }
export interface YearReview extends YearFacts { profit: number | null; prestige: number | null; title?: YearTitle; improved?: YearImproved; climber?: YearClimber }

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
  f.apart += rep.feudsEnded.filter((e) => e.how !== 'blowoff').length; // every end but a blowoff (D209: lapsed, dropped, faded, left)
  for (const p of rep.plans ?? []) f.plans.push({ week: rep.week, text: p.text, met: p.met });
  if (rep.folded) f.folded = true;
  if (rep.payroll) {
    const p = (f.payroll ??= { weeks: 0, guarantees: 0, payoffs: 0, renewed: 0, countered: 0, refused: 0, letGo: 0, jumped: [] });
    p.weeks += 1;
    p.guarantees += rep.payroll.guarantees; p.payoffs += rep.payroll.payoffs;
    p.renewed += rep.payroll.renewed; p.countered += rep.payroll.countered; p.refused += rep.payroll.refused; p.letGo += rep.payroll.letGo;
    p.jumped.push(...rep.payroll.jumped);
    // Calibration round 2 (D160): per-week figures and the year's deals, counted only from weeks that recorded them.
    if (rep.payroll.paid !== undefined) { p.paid = (p.paid ?? 0) + rep.payroll.paid; p.nights = (p.nights ?? 0) + (rep.payroll.nights ?? 0); p.counted = (p.counted ?? 0) + 1; p.countedGuarantees = (p.countedGuarantees ?? 0) + rep.payroll.guarantees; p.countedPayoffs = (p.countedPayoffs ?? 0) + rep.payroll.payoffs; }
    if (rep.payroll.deals?.length) (p.deals ??= []).push(...rep.payroll.deals);
    if (rep.payroll.raised) p.raised = (p.raised ?? 0) + rep.payroll.raised;
  }
  return f;
}

/** Whether week `week` (absolute) is the last of its year, after which the year closes. */
export const closesYear = (week: number): boolean => calendarWeek(week).weekOfYear === 52;

/** Close the year: its facts, and the engine's profit (cents, as all cash here) and Prestige for it, if the world has them. */
export function closeYear(facts: YearFacts, world: World): YearReview {
  const rec = world.years.find((y) => y.year === facts.year);
  const t = world.promotion?.title;
  const reign = t?.holder ? t.lineage.at(-1) : undefined;
  const title: YearTitle | undefined = t ? {
    name: t.name, holder: t.holder ? nameIn(world, t.holder) : null, since: reign?.won ?? null,
    changes: t.lineage.filter((r) => r.won >= facts.first && r.won <= facts.last).length, prestige: t.prestige,
  } : undefined;
  return { ...structuredClone(facts), profit: rec ? rec.profit : null, prestige: rec ? rec.prestige : null, ...(title ? { title } : {}) };
}

/** A pending December review still has its closing world. Compare the same measure at
 * both ends, never the booker's changing estimates or an old review's invented start. */
export function reviewClippings(r: YearReview, world: World, reports: readonly WeekReport[],
  headline: (w: World['wrestlers'][string]) => number, paper: (r: WeekReport) => string[]): [string, string][] {
  const weeks = reports.filter(w => w.week >= r.first && w.week <= r.last);
  const changes = weeks.flatMap(w => w.champ ? [dateShort(saturdayOf(w.week)) + ' · ' + (w.champ.name ?? 'vacant')] : []);
  const rows: [string, string][] = [];
  if (changes.length) rows.push(['The title', changes.join(' → ')]);
  const issue = weeks.find(w => w.week === r.classic?.week) ?? weeks.findLast(w => saturdayOf(w.week).getUTCMonth() === 11);
  if (issue) rows.push(['December’s clipping', paper(issue).join(' ')]);
  const improved = r.improved;
  if (improved && r.growthTrue && world.week === r.last) {
    const ids = world.promotion?.roster.filter(id => nameIn(world, id) === improved.name) ?? [];
    const id = ids.length === 1 ? ids[0] : undefined;
    const before = id && r.growthTrue[id], w = id && world.wrestlers[id];
    if (before && w) rows.push(['Most improved · before and after', improved.name + ' · ' + before[0].toFixed(1) + ' → ' + headline(w).toFixed(1)]);
  }
  return rows;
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
/** A week's or a year's payroll, kept only if whole. */
/** What a broadcast was for and what it did (I439), as a save stores it. */
export const airOk = (o: unknown): boolean => isObj(o) && ['audience', 'feud', 'star', 'show', 'town'].includes(o.reason as string) && ['match', 'interview', 'challenge', 'brawl', 'faceoff'].includes(o.form as string)
  && ['flop', 'fair', 'good', 'fire'].includes(o.result as string) && Array.isArray(o.names) && o.names.length > 0 && o.names.every(isStr) && Array.isArray(o.hoped) && o.hoped.length === 2 && o.hoped.every(isNum)
  && isObj(o.did) && Object.values(o.did).every(isNum) && (o.tickets === undefined || (isObj(o.tickets) && isNum(o.tickets.count) && isNum(o.tickets.cents))) && (o.missing === undefined || isStr(o.missing))
  && (o.reason !== 'town' || isStr(o.townId)) && (o.show === undefined ? o.reason !== 'show' : isObj(o.show) && isStr(o.show.townId) && ['week', 'wanted', 'seats'].every((k) => isNum((o.show as Record<string, unknown>)[k])))
  && (o.town === undefined || (isObj(o.town) && isStr(o.town.name) && ['popularity', 'population', 'capacity', 'usual'].every((k) => isNum((o.town as Record<string, unknown>)[k]))))
  && (o.learned === undefined || (isObj(o.learned) && ['id', 'talk', 'presence'].every((k) => { const v = (o.learned as Record<string, unknown>)[k]; return isStr(v) || (k !== 'id' && v === undefined); })));
/** A week's television (D166, D172), as a save stores it: the station, the episode's rundown and money, the station's judgement. */
export function tvOk(t: unknown): t is WeekTv {
  if (!isObj(t) || !isStr(t.station)) return false;
  const e = t.episode, r = t.review;
  if (e !== undefined) {
    if (!isObj(e) || (e.commentator !== undefined && !isStr(e.commentator)) || !isStr(e.day) || !isStr(e.town) || (e.pickedBy !== 'owner' && e.pickedBy !== 'booker') || !isNum(e.audience) || !isNum(e.production) || !isNum(e.rights)) return false;
    const b = e.bout, i = e.interview;
    if (!(b === null || (isObj(b) && isStr(b.a) && isStr(b.b) && (b.winner === null || isStr(b.winner)) && isStr(b.finish) && (b.stars === null || isNum(b.stars)) && typeof b.decisive === 'boolean'))) return false;
    if (!(i === null || (isObj(i) && isStr(i.name) && isNum(i.talk)))) return false;
  }
  if (t.offer !== undefined && !airOk(t.offer)) return false;
  if (t.late !== undefined && !(Array.isArray(t.late) && t.late.every(airOk))) return false;
  if (r !== undefined && !(isObj(r) && (r.kind === 'review' || r.kind === 'renewal') && ['score', 'bar', 'episodes', 'early', 'late'].every((k) => isNum(r[k])) && typeof r.ok === 'boolean')) return false;
  return true;
}
export const payrollOk = (p: unknown, year = false): boolean => isObj(p) && ['guarantees', 'payoffs', 'renewed', 'countered', 'refused', 'letGo', ...(year ? ['weeks'] : [])].every((k) => isNum(p[k])) && Array.isArray(p.jumped) && p.jumped.every(isStr)
  && ['paid', 'nights', 'raised', 'counted', 'countedGuarantees', 'countedPayoffs'].every((k) => p[k] === undefined || isNum(p[k]))
  && (p.deals === undefined || (Array.isArray(p.deals) && p.deals.every((d) => isObj(d) && isStr(d.name) && isNum(d.to) && (d.from === undefined || isNum(d.from)))));
/** A save's year facts, kept only if whole. */
export function validFacts(x: unknown): x is YearFacts {
  if (!isObj(x)) return false;
  const nums = ['year', 'weeks', 'first', 'last', 'cashStart', 'cashEnd', 'gate', 'blowoffs', 'apart'];
  if (!nums.every((k) => isNum(x[k])) || typeof x.folded !== 'boolean' || !matchOk(x.best)) return false;
  const c = x.crowd, k = x.classic;
  if (!(c === null || (isObj(c) && isNum(c.week) && isStr(c.town) && isNum(c.attendance) && isNum(c.capacity)))) return false;
  if (!(k === null || (isObj(k) && isNum(k.week) && isStr(k.town) && isNum(k.attendance) && isNum(k.capacity) && matchOk(k.main)))) return false;
  if (x.climb !== undefined && !(isObj(x.climb) && Object.values(x.climb).every(isNum))) return false;
  const pairs = (v: unknown) => v === undefined || (isObj(v) && Object.values(v).every((p) => Array.isArray(p) && p.length === 2 && p.every(isNum)));
  if (!pairs(x.growth) || !pairs(x.growthTrue)) return false;
  if (x.payroll !== undefined && !payrollOk(x.payroll, true)) return false;
  return Array.isArray(x.plans) && x.plans.every((p) => isObj(p) && isNum(p.week) && isStr(p.text) && typeof p.met === 'boolean');
}
const climberOk = (c: unknown) => c === undefined || (isObj(c) && isStr(c.name) && isNum(c.from) && isNum(c.to));
const improvedOk = (c: unknown) => c === undefined || (isObj(c) && isStr(c.name) && (c.from === undefined || isNum(c.from)) && isNum(c.to) && isNum(c.bouts));
const titleOk = (t: unknown) => t === undefined || (isObj(t) && isStr(t.name) && (t.holder === null || isStr(t.holder)) && (t.since === null || isNum(t.since)) && isNum(t.changes) && isNum(t.prestige));
/** A save's closed years, kept only if whole and in order. */
export function validReviews(x: unknown): x is YearReview[] {
  return Array.isArray(x) && x.every((r, i) => validFacts(r) && ((r as YearReview).profit === null || isNum((r as YearReview).profit)) && ((r as YearReview).prestige === null || isNum((r as YearReview).prestige))
    && titleOk((r as YearReview).title) && climberOk((r as YearReview).climber) && improvedOk((r as YearReview).improved) && (i === 0 || r.year > (x[i - 1] as YearReview).year));
}

/** How many recent weeks a run of many years keeps in full (D135 S3). */
export const FULL_WEEKS = 8;

/**
 * A week older than the last FULL_WEEKS, as a scorecard run keeps it (D135 S3): every night's crowd, house and gate,
 * every bout's result line (so the year's best match can be a January undercard, and a wrestler's or a pair's history
 * still reads back), the money, the feuds it ended, the decisions and the plans. Its inbox and forecasts go, and the
 * bouts lose their card IDs and fatigue notes. The bouts' wrestler IDs and each night's town ID stay (D162), so a record
 * still opens the wrestler behind it. Still a week report, so everything that reads reports reads it.
 */
export type ArchivedWeek = WeekReport & { archived: true };
/** A full week's report, archived. */
export function archiveWeek(rep: WeekReport): ArchivedWeek {
  const { items: _items, payLetters: _payLetters, forecast: _forecast, ...rest } = rep;
  return {
    ...rest, items: [], archived: true,
    nights: rep.nights.map((n) => ({ ...n, matches: n.matches.map(({ id, tiredAfter: _t, ...m }) => n.crew && n.kind !== 'loop' && id ? { ...m, id } : m) })),
  };
}
/** The reports with all but the last FULL_WEEKS archived. */
export function compactReports(reports: readonly WeekReport[]): WeekReport[] {
  const cut = reports.length - FULL_WEEKS;
  return reports.map((r, k) => (k < cut && !r.archived ? archiveWeek(r) : r));
}

/**
 * An archived week as it's stored (D135 S3): its names once, and each night's bouts as positional lines naming them by
 * index. Unpacked on load, so nothing that reads reports sees the difference. About a third of the archived size.
 */
export interface PackedWeek {
  packed: 1;
  rosterEvents?: WeekReport['rosterEvents'];
  injured?: string;
  /** The crowd notes it ran, by number (I546): the words went with the rest of the week's paper. */
  notes?: number[];
  week: number; label: string; cashBefore: number; cashAfter: number; folded: boolean; budget: WeekReport['budget'];
  cancelled: string[]; feudsEnded: WeekReport['feudsEnded']; plans?: WeekReport['plans']; decisions?: WeekReport['decisions']; title?: WeekReport['title']; champ?: WeekReport['champ'];
  payroll?: WeekReport['payroll'];
  /** The week's television (D166), kept whole: absent in weeks packed before the channel-6 review fix, which lost it. */
  tv?: WeekTv;
  names: string[];
  /** The wrestler IDs the bouts name (D162; absent in weeks packed before it). */
  ids?: string[];
  /**
   * [day, town, kind, attendance, capacity, gate, bouts, town ID?, money?, crew?, buzz?, said?]; each bout [slot, a, b, winner (a name's index or
   * -1), finish, minutes, blowoff, flags (1 broken, 2 an upset: D182, so a week packed before it reads 0 or 1; 4 or 8 the
   * winner's ID is a's or b's: the 0.57.0 review, read from the names in a week packed before it), critic,
   * official, a's ID and b's ID (indexes into `ids`)?]. Money (the 0.53.0 review) is [concessions, payoffs, rent, travel,
   * production, fee, net], kept only beside a town ID.
   */
  nights: Array<[string, string, string, number, number, number, Array<PackedBout>, string?, PackedMoney?, 1?, NightLine['buzz']?, Pick<NightLine, 'taste' | 'turn'>?]>;
}
type PackedMoney = [number, number, number, number, number, number, number];
/** After the wrestler IDs, a stipulation's bout (D207): [stipulation, fall score or '', first fall's name index or -1]. */
type PackedStip = [string, string, number];
type PackedBout = [string, number, number, number, string, number, 0 | 1, number, number | null, number | null, number?, number?, PackedStip?, Pick<MatchLine, 'id' | 'fall' | 'scene' | 'belt' | 'weekly'>?];
export function packWeek(r: WeekReport): PackedWeek {
  const names: string[] = [], at = new Map<string, number>(), ids: string[] = [], idAt = new Map<string, number>();
  const ix = (n: string) => { let k = at.get(n); if (k === undefined) { k = names.length; names.push(n); at.set(n, k); } return k; };
  const iy = (n: string) => { let k = idAt.get(n); if (k === undefined) { k = ids.length; ids.push(n); idAt.set(n, k); } return k; };
  const nights = r.nights.map((n): PackedWeek['nights'][number] => {
    const bouts = n.matches.map((m): PackedBout => {
      const won = m.winnerId !== undefined && m.ids ? (m.winnerId === m.ids[0] ? 4 : m.winnerId === m.ids[1] ? 8 : 0) : 0;
      const b: PackedBout = [m.slot, ix(m.a), ix(m.b), m.winner === null ? -1 : ix(m.winner), m.finish, m.minutes, m.blowoff ? 1 : 0, (m.broken ? 1 : 0) | (m.upset ? 2 : 0) | won, m.critic, m.official];
      if (m.ids) {
        b.push(iy(m.ids[0]), iy(m.ids[1]));
        if (m.stip) b.push([m.stip, m.falls ?? '', m.firstFall !== undefined ? ix(m.firstFall) : -1]);
      }
      if (n.crew && n.kind !== 'loop') b[13] = { id: m.id, fall: m.fall, scene: m.scene, belt: m.belt, weekly: m.weekly };
      else if (m.weekly) b[13] = { weekly: m.weekly };
      return b;
    });
    const night: PackedWeek['nights'][number] = [n.day, n.town, n.kind, n.attendance, n.capacity, n.gate, bouts];
    if (n.townId !== undefined) {
      night.push(n.townId);
      if (n.money) night.push([n.money.concessions, n.money.payoffs, n.money.rent, n.money.travel, n.money.production, n.money.fee, n.money.net]);
    }
    if (n.crew) night[9] = n.crew;
    if (n.buzz) night[10] = n.buzz;
    if (n.taste || n.turn) night[11] = { taste: n.taste, turn: n.turn };
    return night;
  });
  return {
    packed: 1, week: r.week, label: r.label, cashBefore: r.cashBefore, cashAfter: r.cashAfter, folded: r.folded, budget: r.budget, cancelled: r.cancelled,
    ...(r.rosterEvents ? { rosterEvents: r.rosterEvents } : {}),
    ...(r.injured ? { injured: r.injured } : {}),
    ...(r.notes ? { notes: r.notes } : {}),
    feudsEnded: r.feudsEnded, ...(r.plans ? { plans: r.plans } : {}), ...(r.decisions ? { decisions: r.decisions } : {}), ...(r.title ? { title: r.title } : {}), ...(r.champ ? { champ: r.champ } : {}), ...(r.payroll ? { payroll: r.payroll } : {}), ...(r.tv ? { tv: r.tv } : {}), names, ...(ids.length ? { ids } : {}), nights,
  };
}
export function unpackWeek(p: PackedWeek): ArchivedWeek {
  const nm = (k: number) => { const n = p.names[k]; if (n === undefined) throw new Error('a packed week names someone it doesn\'t list'); return n; };
  const id = (k: number) => { const n = p.ids?.[k]; if (n === undefined) throw new Error('a packed week names a wrestler it doesn\'t list'); return n; };
  return {
    week: p.week, label: p.label, cashBefore: p.cashBefore, cashAfter: p.cashAfter, folded: p.folded, budget: p.budget, cancelled: p.cancelled, items: [],
    ...(p.rosterEvents ? { rosterEvents: p.rosterEvents } : {}),
    ...(p.injured ? { injured: p.injured } : {}),
    ...(p.notes ? { notes: p.notes } : {}),
    feudsEnded: p.feudsEnded, ...(p.plans ? { plans: p.plans } : {}), ...(p.decisions ? { decisions: p.decisions } : {}), ...(p.title ? { title: p.title } : {}), ...(p.champ ? { champ: p.champ } : {}), ...(p.payroll ? { payroll: p.payroll } : {}), ...(p.tv ? { tv: p.tv } : {}), archived: true,
    nights: p.nights.map(([day, town, kind, attendance, capacity, gate, bouts, townId, money, crew, buzz, said]) => ({
      ...(crew != null ? { crew } : {}),
      ...(buzz != null ? { buzz } : {}),
      ...(said?.taste ? { taste: said.taste } : {}), ...(said?.turn ? { turn: said.turn } : {}),
      day, town, ...(townId != null ? { townId } : {}), kind, attendance, capacity, gate,
      ...(money ? { money: { concessions: money[0], payoffs: money[1], rent: money[2], travel: money[3], production: money[4], fee: money[5], net: money[6] } } : {}),
      matches: bouts.map(([slot, a, b, w, finish, minutes, blowoff, broken, critic, official, ia, ib, st, extra]) => ({
        ...(extra?.id !== undefined ? { id: extra.id } : {}),
        ...(extra?.weekly !== undefined ? { weekly: extra.weekly } : {}),
        ...(extra?.fall !== undefined ? { fall: extra.fall } : {}),
        ...(extra?.scene !== undefined ? { scene: extra.scene } : {}),
        ...(extra?.belt !== undefined ? { belt: extra.belt } : {}),
        slot, a: nm(a), b: nm(b), winner: w < 0 ? null : nm(w), finish, minutes, blowoff: blowoff === 1, broken: (broken & 1) === 1, critic, official,
        ...((broken & 2) !== 0 ? { upset: true as const } : {}),
        ...(ia != null && ib != null ? { ids: [id(ia), id(ib)] as [string, string], ...((broken & 4) !== 0 ? { winnerId: id(ia) } : (broken & 8) !== 0 ? { winnerId: id(ib) } : {}) } : {}),
        ...(st ? { stip: st[0] as StipulationKind, ...(st[1] ? { falls: st[1] as FallScore } : {}), ...(st[2] >= 0 ? { firstFall: nm(st[2]) } : {}) } : {}),
      })),
    })),
  };
}
export const isPacked = (x: unknown): x is PackedWeek => typeof x === 'object' && x !== null && (x as { packed?: unknown }).packed === 1;
/** A save's reports as stored: archived weeks packed. */
export const packReports = (reports: readonly WeekReport[]): Array<WeekReport | PackedWeek> => reports.map((r) => (r.archived ? packWeek(r) : r));
/** Stored reports as the page reads them: packed weeks unpacked; anything else as it is (checked after). */
export const unpackReports = (reports: readonly unknown[]): unknown[] => reports.map((r) => { if (!isPacked(r)) return r; try { return unpackWeek(r); } catch { return null; } });
