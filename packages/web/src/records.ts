/**
 * The facts under the promotion's record book (D162 part 1, `docs/RECORDS-PLAN.md`): occurrence keys for every bout,
 * each wrestler's Star Power peak per season, and the run record. They're kept at the weekly commit, beside the report
 * and the year's facts, so previewing, stepping through a decision or reopening a save adds nothing. The boards read
 * them (part 2, below): Best Matches, Biggest Crowds and Peak Star Power. Pure: no DOM or storage, tested directly.
 */
import { calendarWeek, type PremiseKind, type World } from '@payoff/engine';
import { nameIn, type MatchLine, type WeekReport } from './report';
import { type FeudEndHow, pairKey } from './plans';
import type { Save } from './save';

/** The record rules' version: what counts and how it's keyed. A change to either is a new version. */
export const RECORD_RULES = 1;

/**
 * A bout's occurrence within a run: its week, its night and its place on that night's card, in the order the report
 * keeps them. A loop card's match ID repeats across the week's towns, but no two bouts share a key. The same key is
 * read from a full report and an archived one, so it survives compaction, packing and a reload. With the run's ID in
 * front (`occurrenceOf`), it names the bout across runs.
 */
export const boutKey = (week: number, day: string, place: number): string => `${week}.${day}.${place}`;
export const occurrenceOf = (runId: string, week: number, day: string, place: number): string => `${runId}/${boutKey(week, day, place)}`;
/** Every bout in a report with its key. */
export function boutsOf(rep: WeekReport): Array<{ key: string; day: string; place: number; match: WeekReport['nights'][number]['matches'][number] }> {
  return rep.nights.flatMap((n) => n.matches.map((match, place) => ({ key: boutKey(rep.week, n.day, place), day: n.day, place, match })));
}

/** One wrestler's highest Star Power in a season: the score, the checkpoint (absolute week) and his billed name then. */
export interface StarPeak { sp: number; week: number; name: string }
/**
 * Star Power peaks (D162): one per wrestler per season, kept after he leaves. `since` is the first checkpoint sampled:
 * the takeover or the end of the draft on a new run, or the week an older save was first opened on this version.
 */
export interface StarBook { v: 1; since: number; seasons: Record<string, Record<string, StarPeak>> }

/** A checkpoint's season: the calendar year of its week (the takeover's checkpoint, week 0, is year 1's). */
export const seasonOfWeek = (week: number): number => calendarWeek(Math.max(1, week)).year;

/**
 * The book with the roster sampled at checkpoint `week` (the world after it): a wrestler's peak moves only on a higher
 * score, so a tie keeps the earlier week and sampling the same checkpoint twice changes nothing.
 */
export function sampleStars(book: StarBook | undefined, w: World, week: number): StarBook {
  const out: StarBook = book ? { v: 1, since: book.since, seasons: { ...book.seasons } } : { v: 1, since: week, seasons: {} };
  const roster = w.status === 'folded' ? [] : w.promotion?.roster ?? [];
  if (!roster.length) return out;
  const key = String(seasonOfWeek(week));
  const season = { ...(out.seasons[key] ?? {}) };
  for (const id of roster) {
    const x = w.wrestlers[id];
    if (!x) continue;
    const sp = Math.round(x.starPower), had = season[id];
    if (!had || sp > had.sp) season[id] = { sp, week, name: nameIn(w, id) };
  }
  out.seasons[key] = season;
  return out;
}

/** Every season's peaks folded into one per wrestler (All Time): the highest, the earliest on a tie. */
export function allTimePeaks(book: StarBook): Record<string, StarPeak> {
  const out: Record<string, StarPeak> = {};
  for (const season of Object.keys(book.seasons).sort((a, b) => Number(a) - Number(b))) {
    for (const [id, p] of Object.entries(book.seasons[season]!)) {
      const had = out[id];
      if (!had || p.sp > had.sp || (p.sp === had.sp && p.week < had.week)) out[id] = p;
    }
  }
  return out;
}

/**
 * The run record (D162): what a later comparison of runs builds on. The ID is drawn once, when the run starts, and the
 * save carries it: renaming a save, moving it to another slot or exporting it keeps it, and a new game on the same seed
 * is a new run. `origin` says whether the record began with the run or with an older save opened on this version.
 */
export interface RunRecord {
  v: 1;
  id: string;
  scenario: string;
  seed: number;
  /** The starting configuration: Road's opening, or a sandbox draft's pool version and fingerprint. */
  opening?: number;
  draft?: { poolVersion: number; fingerprint: string; mine: boolean };
  difficulty: 'easy' | 'standard' | 'hard';
  /** The engine version the run started on, and its pay rules (null: the legacy economy). */
  engine: string;
  economy: number | null;
  /** The rules' identity: constants and ruleset as the run plays them; `custom` when they're not the pinned ones. */
  constants: string;
  ruleset: string;
  custom: boolean;
  rules: number;
  /** The weeks the run has committed (absolute), null before the first. */
  first: number | null;
  last: number | null;
  origin: 'new' | 'older_save';
  /** Set when the run was rebuilt on a newer version by replaying its log: the version it came from. */
  rebuilt?: string;
}

/** A fresh run ID: 16 random bytes in hex (no game stream is touched). */
export function newRunId(): string {
  const b = new Uint8Array(16);
  globalThis.crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export interface RunStart {
  world: World; scenarioId: string; opening?: number; drafted?: { poolVersion: number; fingerprint: string; mine?: true } | undefined;
  difficulty: RunRecord['difficulty']; engine: string; pinnedConstants: string; origin: RunRecord['origin'];
}
/** A run's record as it starts (or as an older save is first opened). */
export function startRun(s: RunStart, id: string = newRunId()): RunRecord {
  const ident = s.world.identity;
  return {
    v: 1, id, scenario: s.scenarioId, seed: ident.seed,
    ...(s.opening !== undefined ? { opening: s.opening } : {}),
    ...(s.drafted ? { draft: { poolVersion: s.drafted.poolVersion, fingerprint: s.drafted.fingerprint, mine: s.drafted.mine === true } } : {}),
    difficulty: s.difficulty, engine: s.engine, economy: s.world.economy?.version ?? null,
    constants: ident.constantsHash, ruleset: ident.rulesetVersion, custom: ident.constantsHash !== s.pinnedConstants,
    rules: RECORD_RULES, first: null, last: null, origin: s.origin,
  };
}
/** The record with week `week` committed. */
export const runWeek = (r: RunRecord, week: number): RunRecord => ({ ...r, first: r.first ?? week, last: week });

const integer = Number.isInteger;
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = Number.isFinite;
const isStr = (x: unknown): x is string => typeof x === 'string';
/** A save's Star Power book, kept only if whole. */
export function validStarBook(x: unknown): x is StarBook {
  return isObj(x) && x.v === 1 && integer(x.since) && isObj(x.seasons)
    && Object.entries(x.seasons).every(([k, s]) => integer(Number(k)) && isObj(s) && Object.values(s).every((p) => isObj(p) && isNum(p.sp) && integer(p.week) && isStr(p.name)));
}
/** A save's run record, kept only if whole. */
export function validRunRecord(x: unknown): x is RunRecord {
  if (!isObj(x) || x.v !== 1 || !isStr(x.id) || !/^[0-9a-f]{32}$/.test(x.id) || !isStr(x.scenario) || !isNum(x.seed)) return false;
  if (x.opening !== undefined && !integer(x.opening)) return false;
  const d = x.draft;
  if (d !== undefined && !(isObj(d) && integer(d.poolVersion) && isStr(d.fingerprint) && typeof d.mine === 'boolean')) return false;
  if (!['easy', 'standard', 'hard'].includes(x.difficulty as string) || !isStr(x.engine)) return false;
  if (!isStr(x.constants) || !isStr(x.ruleset) || typeof x.custom !== 'boolean' || !integer(x.rules)) return false;
  if (![x.first, x.last, x.economy].every(v => v === null || integer(v))) return false;
  if (x.origin !== 'new' && x.origin !== 'older_save') return false;
  return x.rebuilt === undefined || isStr(x.rebuilt);
}

// ---- the boards (D162 part 2) ------------------------------------------------------

/** How many entries a board shows. */
export const BOARD_SIZE = 5;
/** A board's view: one season (a calendar year), or every season of the run. */
export type RecordScope = { season: number } | 'all';
/** A checkpoint's or a show's season. */
const inScope = (week: number, scope: RecordScope) => scope === 'all' || seasonOfWeek(week) === scope.season;

/** One entry on a board, with its rank: entries with the same value share it (1, 1, 3), the earliest listed first. */
export interface Ranked { rank: number }
/** A bout on Best Matches: the official rating, the names as billed that night, where and when. */
export interface MatchRecord extends Ranked {
  key: string; week: number; day: string; town: string; townId?: string; kind: string;
  official: number; a: string; b: string; ids?: [string, string]; winner: string | null; finish: string;
  /** The bout as it went (D207; absent in records made before): its length, stipulation, fall score and first fall. */
  minutes?: number; stip?: MatchLine['stip']; falls?: MatchLine['falls']; firstFall?: string;
}
/** A show on Biggest Crowds: the paid house beside the building's capacity. */
export interface CrowdRecord extends Ranked { key: string; week: number; day: string; town: string; townId?: string; kind: string; attendance: number; capacity: number }
/** A wrestler on Peak Star Power: his highest score in the view, the checkpoint, and his billed name then. */
export interface StarRecord extends Ranked { id: string; sp: number; week: number; name: string }

/** The top `n` of a list already in board order (best first, earliest first on a tie), ranked; ties share a rank. */
function ranked<T>(xs: readonly T[], value: (x: T) => number, n: number): Array<T & Ranked> {
  const out: Array<T & Ranked> = [];
  for (let k = 0; k < xs.length && out.length < n; k++) {
    const prev = out.at(-1);
    out.push({ ...xs[k]!, rank: prev && value(prev) === value(xs[k]!) ? prev.rank : k + 1 });
  }
  return out;
}
/** A stable sort keeps equal official ratings in week, night and card order. */
export function bestMatches(reports: readonly WeekReport[], scope: RecordScope = 'all', n = BOARD_SIZE): MatchRecord[] {
  const out: Array<Omit<MatchRecord, 'rank'>> = [];
  for (const rep of reports) {
    if (!inScope(rep.week, scope)) continue;
    for (const { day, town, townId, kind, matches } of rep.nights) matches.forEach((m, place) => {
      if (m.official === null) return;
      const { official, a, b, ids, winner, finish, minutes, stip, falls, firstFall } = m;
      out.push({ key: boutKey(rep.week, day, place), week: rep.week, day, town, townId, kind,
        official, a, b, ids, winner, finish, minutes, stip, falls, firstFall });
    });
  }
  return ranked(out.sort((x, y) => y.official - x.official), x => x.official, n);
}
/** Biggest Crowds: completed shows (a paid house), ranked by attendance, the earliest first on a tie. */
export function biggestCrowds(reports: readonly WeekReport[], scope: RecordScope = 'all', n = BOARD_SIZE): CrowdRecord[] {
  const xs: Array<Omit<CrowdRecord, 'rank'>> = [];
  for (const rep of reports) {
    if (!inScope(rep.week, scope)) continue;
    for (const { day, town, townId, kind, attendance, capacity } of rep.nights)
      if (attendance > 0) xs.push({ key: `${rep.week}.${day}`, week: rep.week, day, town, townId, kind, attendance, capacity });
  }
  return ranked(xs.sort((x, y) => y.attendance - x.attendance), (x) => x.attendance, n);
}
/** Peak Star Power: one entry per wrestler, his highest in the view (a season's, or All Time's), the earliest on a tie. */
export function peakStars(book: StarBook | undefined, scope: RecordScope = 'all', n = BOARD_SIZE): StarRecord[] {
  if (!book) return [];
  const peaks = scope === 'all' ? allTimePeaks(book) : book.seasons[String(scope.season)] ?? {};
  const xs = Object.entries(peaks).map(([id, p]) => ({ id, ...p }))
    .sort((x, y) => y.sp - x.sp || x.week - y.week || (x.name < y.name ? -1 : x.name > y.name ? 1 : 0));
  return ranked(xs, (x) => x.sp, n);
}
/** A feud sold on a premise (D178) that ended: when, the pair, its premise, and whether the blowoff paid it off. */
export interface PremiseFeudRecord { week: number; a: string; b: string; kind: PremiseKind; how: FeudEndHow; paidOff: boolean | null }
/** Premise Feuds: the ones that ended, newest first, each with whether it paid off as the crowd wanted. */
export function premiseFeuds(reports: readonly WeekReport[], scope: RecordScope = 'all', n = BOARD_SIZE): PremiseFeudRecord[] {
  const out: PremiseFeudRecord[] = [];
  for (const rep of reports) {
    if (!inScope(rep.week, scope)) continue;
    for (const f of rep.feudsEnded) if (f.premise) out.push({ week: rep.week, a: f.a, b: f.b, kind: f.premise, how: f.how, paidOff: f.how === 'blowoff' ? f.paidOff ?? null : null });
  }
  return out.reverse().slice(0, n);
}
/** The board's note on a premise feud: every end but a blowoff ended it early (D209), and a blowoff says whether it paid off. */
export function premiseFeudNote(x: PremiseFeudRecord): string {
  return x.how !== 'blowoff' ? 'ended before its blowoff' : x.paidOff ? 'paid off as the crowd wanted' : x.paidOff === false ? 'blown off, but not the payoff the crowd wanted' : 'blown off';
}
/** The seasons the run's records cover, oldest first: every season a report or a Star Power sample falls in. */
export function recordSeasons(reports: readonly WeekReport[], book: StarBook | undefined): number[] {
  const s = new Set<number>(reports.map((r) => seasonOfWeek(r.week)));
  for (const k of Object.keys(book?.seasons ?? {})) s.add(Number(k));
  return [...s].sort((a, b) => a - b);
}

/** A new promotion record set this week: the board, the new holder and the one it displaced. */
export type NewRecord = { board: 'match'; now: MatchRecord; was: MatchRecord } | { board: 'crowd'; now: CrowdRecord; was: CrowdRecord };
/**
 * The promotion records week `week` set (D162 part 2's morning-after line): an all-time first place it took outright
 * from an earlier week. A tie doesn't displace the record (the earliest keeps first place), and a run's first weeks
 * set nothing: a record needs `RECORD_AFTER` earlier weeks behind it to beat.
 */
export const RECORD_AFTER = 4;
export function newRecords(reports: readonly WeekReport[], week: number): NewRecord[] {
  const before = reports.filter((r) => r.week < week);
  const upto = reports.filter((r) => r.week <= week);
  if (before.length < RECORD_AFTER) return [];
  const out: NewRecord[] = [];
  const m0 = bestMatches(before, 'all', 1)[0], m1 = bestMatches(upto, 'all', 1)[0];
  if (m0 && m1 && m1.week === week && m1.official > m0.official) out.push({ board: 'match', now: m1, was: m0 });
  const c0 = biggestCrowds(before, 'all', 1)[0], c1 = biggestCrowds(upto, 'all', 1)[0];
  if (c0 && c1 && c1.week === week && c1.attendance > c0.attendance) out.push({ board: 'crowd', now: c1, was: c0 });
  return out;
}

// Keep the actual night and place on the card. An archived loop can lose the booking ID,
// and a substitute can work under it. A name alone is not proof of an appearance.
export interface FileBout {
  week: number;
  n: WeekReport['nights'][number];
  m: MatchLine;
  opp: string;
  winner?: string;
}
export function fileBouts(reports: WeekReport[], id: string): FileBout[] {
  const bouts: FileBout[] = [];
  for (const { week, nights } of reports) for (const n of nights) for (const m of n.matches) {
    const ids = m.ids;
    if (!ids?.includes(id)) continue;
    // Before winnerId, a decision between namesakes cannot be assigned to either side.
    const winner = m.winnerId ?? (m.a === m.b ? undefined : m.winner === m.a ? ids[0] : m.winner === m.b ? ids[1] : undefined);
    bouts.push({ week, n, m, opp: ids[0] === id ? ids[1] : ids[0], winner });
  }
  return bouts;
}

export function tally(bouts: FileBout[], id: string) {
  const wins = bouts.filter(x => x.winner === id), losses = bouts.filter(x => x.winner && x.winner !== id);
  const won = (finish: string) => wins.filter(x => x.m.finish === finish).length;
  const count = (finish: string) => bouts.filter(x => x.m.finish === finish).length;
  const top = bouts.filter(x => x.m.slot === 'main');
  const belts = bouts.flatMap(x => x.m.belt ?? []);
  const tries = belts.filter(t => t.from !== id);
  const crowd = (xs: FileBout[]) => Math.max(0, ...xs.map(x => x.n.attendance));
  return {
    wins: wins.length, losses: losses.length,
    draws: count('draw'), nc: count('no_contest'),
    clean: won('clean'), dirty: won('dirty'), dq: won('dq'), disqualified: losses.filter(x => x.m.finish === 'dq').length,
    main: top.length, sold: top.filter(({ n }) => n.attendance === n.capacity).length, house: crowd(top), high: crowd(bouts),
    titles: belts.length, defenses: belts.filter(t => t.from === id && t.to === id).length,
    challenges: tries.length, reigns: tries.filter(t => t.to === id).length,
    longest: Math.max(0, ...bouts.map(x => x.m.minutes)), minutes: bouts.reduce((s, x) => s + x.m.minutes, 0),
  };
}

export function ratings(bouts: FileBout[], by: 'critic' | 'official') {
  const rated = bouts.filter(x => x.m[by] !== null).sort((a, b) => b.m[by]! - a.m[by]!);
  const count = rated.length;
  return { count, best: rated[0], average: count ? rated.reduce((s, x) => s + x.m[by]!, 0) / count : null,
    four: rated.filter(x => x.m[by]! >= 4).length, five: rated.filter(x => x.m[by] === 5).length };
}

/** Some packed weeks keep the end but no opening. Never sweep all earlier meetings into that feud. */
export function pairFeuds(g: Pick<Save, 'reports' | 'log'>, pair: FileBout[], running?: number) {
  const key = pairKey(...pair[0]!.m.ids!);
  const same = (x: { a: string; b: string }) => pairKey(x.a, x.b) === key;
  const names = new Set(pair.map(({ m }) => pairKey(m.a, m.b)));
  const starts = new Set(g.log?.filter(x => x.answers.cards?.feuds?.declare?.some(same)).map(x => x.week));
  const feuds: { start?: number; week: number; how: string; bouts: FileBout[] }[] = [];
  let start: number | undefined;
  const add = (week: number, how: string) => {
    feuds.push({ start, week, how, bouts: pair.filter(x => x.week >= (start ?? week) && x.week <= week) });
    start = undefined;
  };
  for (const { week, premises, feudsEnded } of g.reports) {
    if (starts.has(week)) start = week;
    if (premises?.some(p => pairKey(...p.ids) === key)) start ??= week;
    for (const f of feudsEnded) if (names.has(pairKey(f.a, f.b))) add(week, f.how);
  }
  start = running;
  if (start !== undefined) add(g.reports.at(-1)!.week, 'running');
  return feuds;
}

const weeksWords = (n: number) => n ? `${n} ${n === 1 ? 'week' : 'weeks'}` : 'less than a week';

/** How often the belt was held and for how long, from each reign's weeks. */
export function reignsLine(weeks: readonly number[]): string {
  const all = weeks.reduce((a, b) => a + b, 0), longest = Math.max(...weeks), n = weeks.length;
  return `Held ${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}, for ${weeksWords(all)}${n > 1 ? ' in all' : ''}.`
    + (n > 1 && longest < all ? ` The longest reign ran ${weeksWords(longest)}.` : '');
}

/** One reign: the day it was won, how long it ran, its defenses and how it ended. */
export function reignLine(won: string, r: { weeks: number; defenses: number; end?: 'lost' | 'retired' | 'departed' | 'released'; to?: string }, he: string): string {
  const end = !r.end ? 'still champion' : r.end === 'lost' ? `lost${r.to ? ` to ${r.to}` : ''}`
    : `vacant after ${he} ${r.end === 'retired' ? 'retired' : r.end === 'departed' ? 'left' : 'was released'}`;
  return [`Won ${won}`, weeksWords(r.weeks), r.defenses ? `${r.defenses} ${r.defenses === 1 ? 'defense' : 'defenses'}` : 'no defenses', end].join(' · ');
}
