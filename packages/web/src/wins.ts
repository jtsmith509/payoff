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

/**
 * Whether storage holds a wins record this build can't read: a newer build's schema, or text that isn't a record. It is
 * never written over (a newer build's wins would be lost); the record reads as empty here and the win waits (F5).
 */
function unreadable(st: Pick<Storage, 'getItem'> | null): boolean {
  let raw: string | null | undefined;
  try { raw = st?.getItem(WINS_KEY); } catch { return false; }
  if (!raw) return false;
  try {
    const v = JSON.parse(raw) as PlayerRecord | null;
    return !v || v.schema !== 1 || typeof v.wins !== 'object' || v.wins === null || Array.isArray(v.wins);
  } catch { return true; }
}

/**
 * Re-reads storage, merges, writes. `saved` says the record now holds the merge. A failed write still returns the merged
 * record; the caller retries on load. A record this build can't read is left as it is: nothing granted, nothing saved.
 */
export function grantWin(st: Pick<Storage, 'getItem' | 'setItem'> | null, win: Win): { record: PlayerRecord; granted: boolean; saved: boolean; first?: Win } {
  if (unreadable(st)) return { record: readWins(st), granted: false, saved: false };
  const before = readWins(st);
  const granted = !before.wins[win.story];
  const record = mergeWins(before, { schema: 1, wins: { [win.story]: win } });
  let saved = false;
  try { if (st) { st.setItem(WINS_KEY, JSON.stringify(record)); saved = true; } } catch { /* full or blocked: the caller retries on the next load */ }
  return granted ? { record, granted, saved, first: record.wins[win.story] } : { record, granted, saved };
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
  return { story: 'first-champion', at: Date.now(), difficulty: g.difficulty ?? 'standard', ...(route ? { route } : {}), rulesVersion: ENGINE_VERSION };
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

type Store = Pick<Storage, 'getItem' | 'setItem'>;
type Awardable = Pick<Save, 'verdict' | 'stamp' | 'scenario' | 'difficulty' | 'run'> & { award?: Save['award'] };

/**
 * The winning commit (Promotion Mode §5.5): `pending` saved first, then the record, then `granted`. Only a live, player-played
 * week commit earns: a rebuild or import replay (`rebuilding`) neither grants nor saves, so the half-replayed game never
 * reaches the autosave. `granted` only once the record holds the win; the save runs even if the first one is refused.
 */
export function awardRun(g: Awardable, io: { inTest: boolean; rebuilding: boolean; save: () => unknown; storage: Store | null }): void {
  if (io.rebuilding || !g.verdict?.won || !canEarn(g, io.inTest)) return;
  g.award = 'pending';
  io.save();
  const win = claimPending(g, io.inTest);
  if (!win) return;
  grantWin(io.storage, win);
  if (readWins(io.storage).wins[win.story]) { g.award = 'granted'; io.save(); }
}

/** On load: a win the page closed on before it reached the record is granted now, once, and the save marked granted. */
export function settleLoad(g: Awardable, inTest: boolean, storage: Store | null): void {
  const owed = claimPending(g, inTest);
  if (!owed) return;
  grantWin(storage, owed);
  if (readWins(storage).wins[owed.story]) g.award = 'granted';
}
