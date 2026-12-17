/**
 * The wins record and the launch stamp (Promotion Mode). Pure: storage is passed in. The record lives in its own
 * key, outside every save, and only ever grows: merging never drops a win.
 */
import { ENGINE_VERSION, type CareerFeature } from '@payoff/engine';
import { FIRST, VACANT } from './scenarios';
import type { Save } from './save';

export type Story = 'first-champion' | 'road' | 'channel6' | 'vacant' | 'saturdays' | 'bids';
export interface Win { story: Story; at: number; difficulty: string; route?: string; rulesVersion: string; also?: string[] }
export interface PlayerRecord { schema: 1; wins: Partial<Record<Story, Win>> }
export interface LaunchStamp { release: 'pm1'; at: number }

export const WINS_KEY = 'payoff-wins';
export const LAUNCH_RELEASE = 'pm1';

const empty = (): PlayerRecord => ({ schema: 1, wins: {} });

export function readWins(st: Pick<Storage, 'getItem'> | null): PlayerRecord {
  try {
    const raw = st?.getItem(WINS_KEY);
    if (!raw) return empty();
    const v = JSON.parse(raw) as PlayerRecord;
    if (!v || v.schema !== 1 || typeof v.wins !== 'object' || v.wins === null || Array.isArray(v.wins)) return empty();
    return { schema: 1, wins: { ...v.wins } };
  } catch { return empty(); }
}

function mergeOne(a: Win, b: Win): Win {
  const [first, later] = a.at <= b.at ? [a, b] : [b, a];
  const also = [...(first.also ?? [])];
  for (const d of [...(later.also ?? []), later.difficulty]) {
    if (d !== first.difficulty && !also.includes(d)) also.push(d);
  }
  return also.length ? { ...first, also } : { ...first };
}

export function mergeWins(a: PlayerRecord, b: PlayerRecord): PlayerRecord {
  const wins: Partial<Record<Story, Win>> = { ...a.wins };
  for (const k of Object.keys(b.wins) as Story[]) {
    const w = b.wins[k];
    if (!w) continue;
    const mine = wins[k];
    wins[k] = mine ? mergeOne(mine, w) : { ...w };
  }
  return { schema: 1, wins };
}

/** Re-reads storage, merges, writes. A failed write still returns the merged record; the caller retries on load. */
export function grantWin(st: Pick<Storage, 'getItem' | 'setItem'> | null, win: Win): { record: PlayerRecord; granted: boolean; first?: Win } {
  const before = readWins(st);
  const granted = !before.wins[win.story];
  const record = mergeWins(before, { schema: 1, wins: { [win.story]: win } });
  try { st?.setItem(WINS_KEY, JSON.stringify(record)); } catch { /* full or blocked: the caller retries on the next load */ }
  return granted ? { record, granted, first: record.wins[win.story] } : { record, granted };
}

export function earnedFeatures(r: PlayerRecord): CareerFeature[] {
  return r.wins['first-champion'] ? ['championships'] : [];
}

export function storyGate(r: PlayerRecord, scenarioId: string): string | null {
  return scenarioId === VACANT.id && !r.wins['first-champion'] ? 'Needs a win in The First Champion' : null;
}

export function stripStamp<T extends { stamp?: LaunchStamp }>(save: T): T {
  const { stamp: _stamp, ...rest } = save;
  return rest as T;
}

export function canEarn(save: { stamp?: LaunchStamp; scenario: { id: string } }, inTest: boolean): boolean {
  return save.stamp?.release === LAUNCH_RELEASE && save.scenario.id === FIRST.id && !inTest;
}

/**
 * The win a save has earned and not yet handed to the record: a stamped, finished, won First Champion run whose award is
 * `pending`. Null in a test position and for anything else.
 */
export function claimPending(g: Pick<Save, 'award' | 'verdict' | 'stamp' | 'scenario' | 'difficulty' | 'run'>, inTest: boolean): Win | null {
  if (g.award !== 'pending' || !g.verdict?.finished || !g.verdict.won || !canEarn(g, inTest)) return null;
  const route = g.run?.origin;
  return { story: 'first-champion', at: Date.now(), difficulty: g.difficulty ?? 'normal', ...(route ? { route } : {}), rulesVersion: ENGINE_VERSION };
}

const STORIES: readonly Story[] = ['first-champion', 'road', 'channel6', 'vacant', 'saturdays', 'bids'];
const isWin = (k: string, x: unknown): x is Win => {
  const w = x as Win | null;
  return !!w && typeof w === 'object' && (STORIES as readonly string[]).includes(k) && w.story === k && typeof w.at === 'number' && Number.isFinite(w.at)
    && typeof w.difficulty === 'string' && typeof w.rulesVersion === 'string';
};
/** A progress file's record (Export progress), its wins kept only where well-formed; null for anything else, a save included. */
export function progressFile(x: unknown): PlayerRecord | null {
  const v = x as { schema?: unknown; wins?: unknown; world?: unknown } | null;
  if (!v || typeof v !== 'object' || v.schema !== 1 || 'world' in v || !v.wins || typeof v.wins !== 'object' || Array.isArray(v.wins)) return null;
  const wins: Partial<Record<Story, Win>> = {};
  for (const [k, w] of Object.entries(v.wins)) if (isWin(k, w)) wins[k as Story] = { story: w.story, at: w.at, difficulty: w.difficulty, rulesVersion: w.rulesVersion, ...(typeof w.route === 'string' ? { route: w.route } : {}), ...(Array.isArray(w.also) ? { also: w.also.filter((d): d is string => typeof d === 'string') } : {}) };
  return { schema: 1, wins };
}
