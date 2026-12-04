/**
 * The facts under the promotion's record book (D162 part 1, `docs/RECORDS-PLAN.md`): occurrence keys for every bout,
 * each wrestler's Star Power peak per season, and the run record. They're kept at the weekly commit, beside the report
 * and the year's facts, so previewing, stepping through a decision or reopening a save adds nothing. The boards that
 * read them come later (part 2). Pure: no DOM or storage, tested directly.
 */
import { calendarWeek, type World } from '@payoff/engine';
import { nameIn, type WeekReport } from './report';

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
const seasonOf = (week: number): number => calendarWeek(Math.max(1, week)).year;

/**
 * The book with the roster sampled at checkpoint `week` (the world after it): a wrestler's peak moves only on a higher
 * score, so a tie keeps the earlier week and sampling the same checkpoint twice changes nothing.
 */
export function sampleStars(book: StarBook | undefined, w: World, week: number): StarBook {
  const out: StarBook = book ? { v: 1, since: book.since, seasons: { ...book.seasons } } : { v: 1, since: week, seasons: {} };
  const roster = w.status === 'folded' ? [] : w.promotion?.roster ?? [];
  if (!roster.length) return out;
  const key = String(seasonOf(week));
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

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
/** A save's Star Power book, kept only if whole. */
export function validStarBook(x: unknown): x is StarBook {
  return isObj(x) && x.v === 1 && Number.isInteger(x.since) && isObj(x.seasons)
    && Object.entries(x.seasons).every(([k, s]) => Number.isInteger(Number(k)) && isObj(s) && Object.values(s).every((p) => isObj(p) && isNum(p.sp) && Number.isInteger(p.week) && isStr(p.name)));
}
/** A save's run record, kept only if whole. */
export function validRunRecord(x: unknown): x is RunRecord {
  if (!isObj(x) || x.v !== 1 || !isStr(x.id) || !/^[0-9a-f]{32}$/.test(x.id) || !isStr(x.scenario) || !isNum(x.seed)) return false;
  if (x.opening !== undefined && !Number.isInteger(x.opening)) return false;
  const d = x.draft;
  if (d !== undefined && !(isObj(d) && Number.isInteger(d.poolVersion) && isStr(d.fingerprint) && typeof d.mine === 'boolean')) return false;
  if (!['easy', 'standard', 'hard'].includes(x.difficulty as string) || !isStr(x.engine) || !(x.economy === null || Number.isInteger(x.economy))) return false;
  if (!isStr(x.constants) || !isStr(x.ruleset) || typeof x.custom !== 'boolean' || !Number.isInteger(x.rules)) return false;
  if (!(x.first === null || Number.isInteger(x.first)) || !(x.last === null || Number.isInteger(x.last))) return false;
  if (x.origin !== 'new' && x.origin !== 'older_save') return false;
  return x.rebuilt === undefined || isStr(x.rebuilt);
}
