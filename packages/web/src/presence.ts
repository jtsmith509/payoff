/**
 * TV Presence on the page (D178, the leverage plan's slice 2b): who each town knows from the broadcast, week by week;
 * who draws where; the office's read of a wrestler's Presence in words. What the page reads, never new rules: the
 * engine's `recognitionSeries`, `bookingAppeal` and `presenceRead` (slice 2a).
 */
import type { Constants } from '@payoff/constants';
import { bookingAppeal, presenceRead, recognitionSeries, type PresenceRead, type Television, type TvWeek, type World } from '@payoff/engine';

/** How many wrestlers a town's chart follows: three hues tell apart every pair, crossing lines included. */
export const CHART_SERIES = 3;

/** A town's recognition of each followed wrestler, week by week, and its exposure to the broadcast. */
export interface TownSeries {
  readonly townId: string;
  readonly ids: readonly string[];
  readonly weeks: ReadonlyArray<{ readonly week: number; readonly values: readonly number[]; readonly exposure: number }>;
  /** The weeks each followed wrestler was on the air (the featured bout or the interview), by id. */
  readonly appeared: Readonly<Record<string, readonly number[]>>;
}

/** The recognition word the page already uses (Known from television). */
export const knownWord = (v: number): string => v >= 0.5 ? 'well known' : v >= 0.25 ? 'known' : v >= 0.05 ? 'a familiar face' : 'not known';

/** The weeks of this deal a wrestler appeared on, in the featured bout or the interview. */
export function appearedWeeks(tv: Pick<Television, 'episodes'>, id: string): number[] {
  return tv.episodes.filter((e) => e.bout?.wrestlers.includes(id) || e.interview?.wrestlerId === id).map((e) => e.week);
}

/**
 * Who a town's chart follows (at most CHART_SERIES), in a fixed order so a wrestler keeps his colour: Channel 6's
 * proven draw and overlooked performer first while they're on the roster, then the wrestlers the town knows best now
 * (ties by id). Only wrestlers on the roster.
 */
export function chartIds(series: readonly TvWeek[], townId: string, roster: readonly string[], named: readonly (string | undefined)[] = []): string[] {
  const on = new Set(roster);
  const out = named.filter((x): x is string => !!x && on.has(x));
  const now = series.at(-1)?.recognition ?? {};
  const rest = roster.filter((id) => !out.includes(id)).map((id) => ({ id, v: now[id]?.[townId] ?? 0 }))
    .filter((x) => x.v > 0).sort((a, b) => b.v - a.v || (a.id < b.id ? -1 : 1));
  for (const x of rest) { if (out.length >= CHART_SERIES) break; out.push(x.id); }
  return out.slice(0, CHART_SERIES);
}

/**
 * A town's chart from the deal's replayed weeks (null without the Presence rules, or before its first week has run).
 * `toWeek` is the last week that has run.
 */
export function townSeries(tv: Television, toWeek: number, townId: string, roster: readonly string[], named: readonly (string | undefined)[] = []): TownSeries | null {
  const series = recognitionSeries(tv, toWeek);
  if (!series || !series.length) return null;
  const ids = chartIds(series, townId, roster, named);
  return {
    townId, ids,
    weeks: series.map((s) => ({ week: s.week, values: ids.map((id) => s.recognition[id]?.[townId] ?? 0), exposure: s.exposure[townId] ?? 0 })),
    appeared: Object.fromEntries(ids.map((id) => [id, appearedWeeks(tv, id).filter((w) => w <= toWeek)])),
  };
}

/** A town's best main events (D178 slice 2b): the top wrestlers by their best booking there, each with his opponent. */
export interface TownDraw {
  readonly townId: string;
  readonly reach: number;
  readonly exposure: number;
  /** The roster's best bookings there, one per wrestler and one per pairing, best first. */
  readonly top: ReadonlyArray<{ readonly id: string; readonly opponent: string; readonly appeal: number }>;
}

/**
 * Who draws where: each town's top wrestlers by their best main event there (`bookingAppeal`), best first, ties by id,
 * one line for each pairing.
 * Without television a town's reach and exposure are 0.
 */
export function townDraws(world: World, c: Constants, keep = 3): TownDraw[] {
  const roster = [...(world.promotion?.roster ?? [])].sort();
  return world.towns.map((t) => {
    const all = roster.map((id) => { const b = bookingAppeal(world, id, t.id, c); return b ? { id, opponent: b.opponent, appeal: b.appeal } : null; })
      .filter((x): x is { id: string; opponent: string; appeal: number } => x !== null)
      .sort((a, b) => b.appeal - a.appeal || (a.id < b.id ? -1 : 1));
    // One line for each pairing: a wrestler whose best match is the pairing already listed doesn't repeat it.
    const seen = new Set<string>(), top: Array<{ id: string; opponent: string; appeal: number }> = [];
    for (const x of all) { const k = [x.id, x.opponent].sort().join('|'); if (seen.has(k)) continue; seen.add(k); top.push(x); if (top.length >= keep) break; }
    return { townId: t.id, reach: world.tv?.station.reach[t.id] ?? 0, exposure: world.tv?.presence?.exposure[t.id] ?? 0, top };
  });
}

/** Where a wrestler is the roster's best main event, by town id. */
export function drawsBestIn(draws: readonly TownDraw[], id: string): string[] {
  return draws.filter((d) => d.top[0]?.id === id).map((d) => d.townId);
}

/**
 * Two wrestlers' best bookings in a town, compared (the crossover): the ratio of the first's to the second's, and who
 * is ahead. Null when either has no one to work.
 */
export function compareDraws(world: World, c: Constants, a: string, b: string, townId: string): { ratio: number; ahead: string } | null {
  const x = bookingAppeal(world, a, townId, c), y = bookingAppeal(world, b, townId, c);
  if (!x || !y || y.appeal <= 0) return null;
  const ratio = x.appeal / y.appeal;
  return { ratio, ahead: ratio >= 1 ? a : b };
}

/** The middle of the office's read: what the page forecasts with (exact once he's been on three times). */
export const readMid = (r: PresenceRead): number => (r.low + r.high) / 2;

/** The office's read for each id, under the rules (an id without one is left out). */
export function readsFor(world: Pick<World, 'identity' | 'wrestlers' | 'presence' | 'tv'>, ids: readonly string[]): Map<string, PresenceRead> {
  const out = new Map<string, PresenceRead>();
  for (const id of ids) { const r = presenceRead(world, id); if (r) out.set(id, r); }
  return out;
}

/** Exposure in words (D178 slice 2b): how long a town has been watching, as the office reads it. */
export function exposureWords(e: number): string {
  return e >= 0.6 ? 'a town that has watched the show for most of a year: it pays to see the faces it knows from the set'
    : e >= 0.35 ? 'a town that has watched the show for months: the faces it knows from the set sell better than the rest'
    : e >= 0.1 ? 'a town starting to watch: what it knows from the set begins to count'
    : e > 0 ? 'a town that has only just started watching'
    : 'a town the broadcast hasn\'t reached';
}
