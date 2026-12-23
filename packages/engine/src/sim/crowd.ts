import { sha256Hex, type Constants } from '@payoff/constants';
import { clamp } from '../core/numeric';
import { RngStream, seedKeyedStream } from '../core/rng';
import type { Weekday } from '../model/types';

type Direction = 'hot' | 'cold';
type Cause = 'classic' | 'upset' | 'home' | 'signature' | 'back' | 'wins' | 'stale' | 'losses' | 'luck';
export interface ReactionFacts {
  classic: boolean; upset: boolean; home: boolean; signature: boolean; back: boolean; run: number; stale: boolean;
}
export interface CrowdMark {
  readonly direction: Direction;
  readonly first: number;
  readonly week: number;
  readonly count: number;
  readonly reason: Cause;
  /** The actual opponent on the first night, retained when the run continues. */
  readonly opponent?: string;
}
export interface CrowdState {
  readonly mark?: CrowdMark;
  readonly run: number;
  readonly badLosses: number;
  readonly lastWeek: number;
  readonly recent: readonly number[];
}
export interface Reaction {
  readonly week: number;
  readonly id: string;
  readonly opponent: string;
  readonly matchId: string;
  readonly day: Weekday;
  readonly base: number;
  readonly gain: number;
  readonly lump: number;
  /** Mean performance gain plus mean lump, conditional on this bout and the mark going in. */
  readonly expected: number;
  readonly expectedGain: number;
  readonly won: boolean;
  readonly goodLoss: boolean;
  readonly tail: Direction | null;
  readonly swing?: { direction: Direction; reason: Cause; line: string; size: number };
}

/** The loop repeats the booking ID, so include the stable show occurrence as for moves and incidents. */
export function crowdDraw(key: { seed: number; show: string; match: string; id: string }): number {
  const parts = [key.show, key.match, key.id];
  const encoded = parts.every(s => /^[A-Za-z0-9_.-]+$/.test(s)) ? parts.join('/') : sha256Hex(JSON.stringify(parts));
  return new RngStream(seedKeyedStream(key.seed, 'crowd_reaction', encoded)).nextFloat();
}

export function crowdLump(side: Direction, power: number, leader: number, c: Constants) {
  return side === 'hot' ? Math.max(0, leader - power) * c.WALK_BIG_SHARE : -power * c.WALK_COLD_SHARE;
}

export function weeklyReactions(reactions: readonly Reaction[]): Reaction[] {
  return reactions.filter(r => r.swing && r.swing.reason !== 'luck').sort((a, b) => b.swing!.size - a.swing!.size).slice(0, 2);
}

export function markStrength(mark: CrowdMark | undefined, week: number, c: Constants) {
  if (!mark) return 0;
  const left = Math.max(0, 1 - (week - mark.week) / c.WALK_MARK_WEEKS);
  return mark.direction === 'hot' ? left : -left;
}

export function advanceMark(mark: CrowdMark | undefined, week: number, side: Direction | null, reason: Cause, c: Constants, opponent?: string) {
  const active = markStrength(mark, week, c) ? mark : undefined;
  if (!side) return active;
  return Object.freeze(active?.direction === side
    ? { ...active, count: active.count + 1, week }
    : { direction: side, first: week, week, count: 1, reason, ...(opponent ? { opponent } : {}) });
}

export function reactionReason(f: ReactionFacts, side: Direction, c: Constants): Cause {
  if (f.classic) return 'classic';
  if (f.upset) return 'upset';
  if (f.home) return 'home';
  if (f.signature) return 'signature';
  if (f.back) return 'back';
  if (f.run >= c.WALK_RUN) return 'wins';
  if (side === 'cold' && f.stale) return 'stale';
  if (side === 'cold' && f.run <= -c.WALK_RUN) return 'losses';
  return 'luck';
}

export function sharpSwing(recent: readonly number[], after: number, leader: number, c: Constants): Direction | null {
  if (!recent.length || leader <= 0) return null;
  const change = after - recent[0]!;
  return Math.abs(change) < c.WALK_SWING * leader ? null : change > 0 ? 'hot' : 'cold';
}

export function reactionLine(reason: Cause, side: Direction, name: string, opponent: string, town: string, run: number, sharp = false) {
  const response = sharp ? `${name} moved ${side === 'hot' ? 'up' : 'down'} in Star Power` : side === 'hot' ? `${town} cheered ${name}` : `${town} went quiet for ${name}`;
  switch (reason) {
    case 'classic': return `${response} after the bout with ${opponent} beat the booker’s forecast.`;
    case 'upset': return `${response} after the upset of ${opponent}.`;
    case 'home': return `${response} on home ground.`;
    case 'signature': return `${response} after the signature finish.`;
    case 'back': return `${response} on the return to the ring.`;
    case 'wins': return `${response} after ${run} straight wins.`;
    case 'stale': return `${response} after four weeks of heavy bookings.`;
    case 'losses': return `${response} after ${-run} straight losses.`;
    case 'luck': return `Nobody can say why, but ${response}.`;
  }
}

interface CrowdInput extends ReactionFacts {
  persona: number; storytelling: number; age: number; featured: boolean; remembered: boolean;
  surprise: number; result: number; lostUpset: boolean; fresh: boolean; badLosses: number; mark: number;
}

/** No key, seed or draw in a forecast. The ordinary multiplier is uniform around the centre.
 * The two tail masses have fixed offsets, so their expected value is analytic. */
export function expectedReaction(x: CrowdInput, c: Constants) {
  const grade = ((x.persona + x.storytelling) / 2 - 50) * c.WALK_GRADE;
  const feature = (x.featured ? 1 : -1) * c.WALK_FEATURE;
  const local = x.home ? c.WALK_HOME : x.remembered ? c.WALK_MEMORY : 0;
  const form = x.stale ? -c.WALK_STALE : x.fresh ? c.WALK_STALE : 0;
  const score = grade + feature + local + form + x.result * c.WALK_WIN + x.mark * c.WALK_MARK
    + (x.upset ? c.WALK_UPSET : 0) + (x.signature ? c.WALK_MOVE : 0) + x.surprise * c.WALK_FORECAST;
  const decline = Math.max(0, x.age - 30) / 10 * c.WALK_AGE + Math.min(3, x.badLosses) * c.WALK_BAD_LOSS;
  const hot = Math.min(0.4, c.WALK_BIG_RATE * Math.exp(score));
  const slide = x.stale && x.lostUpset && x.run <= -c.WALK_RUN ? c.WALK_SLIDE : 0;
  const cold = Math.min(0.3, c.WALK_COLD_RATE * Math.exp(decline + slide - (score - feature) * c.WALK_COLD_WEIGHT));
  const centre = 1 + c.WALK_CENTRE * clamp(score, -2, 2);
  return { hot, cold, centre, mean: centre + 1.5 * hot - 0.75 * cold };
}

export interface CrowdBout {
  seed: number; week: number; day: Weekday; matchId: string; id: string; opponent: string;
  name: string; opponentName: string; town: string; home: boolean; remembered: boolean;
  persona: number; storytelling: number; age: number; featured: boolean; nights: number;
  result: number; goodLoss: boolean; lostUpset: boolean; squash: boolean; upset: boolean; signature: boolean; surprise: number;
  base: number; power: number; leader: number;
}

type NightEstimate = Omit<CrowdBout, 'seed' | 'day' | 'matchId' | 'id' | 'opponent' | 'name' | 'opponentName' | 'town'>;

/** Shared by the booker's projection and the show. No draw key is needed for either mean. */
export function expectedNight(x: NightEstimate, previous: CrowdState | undefined, c: Constants) {
  const { week, result, base, power, leader } = x;
  const last = previous?.run ?? 0;
  const run = result === 0 ? 0 : result * last > 0 ? last + result : result;
  const badLosses = x.squash ? (previous?.badLosses ?? 0) + 1 : 0;
  const facts = {
    ...x, run, badLosses, classic: x.surprise >= c.WALK_CLASSIC,
    back: !!previous && week - previous.lastWeek > 1, stale: x.featured && x.nights >= c.WALK_STALE_NIGHTS, fresh: x.nights < c.WALK_FRESH,
    mark: markStrength(previous?.mark, week, c),
  };
  const { hot, cold, centre, mean } = expectedReaction(facts, c);
  const expectedGain = base * mean;
  const expected = expectedGain + hot * crowdLump('hot', power, leader, c) + cold * crowdLump('cold', power, leader, c);
  return { facts, hot, cold, centre, expectedGain, expected };
}

/** Each successive night sees the remaining gap and any mark the earlier nights left. */
export function react(x: CrowdBout, previous: CrowdState | undefined, c: Constants): { state: CrowdState; reaction: Reaction; facts: ReactionFacts } {
  const { id, opponent, week, matchId, day, result, base, power, leader } = x;
  const { facts, hot, cold, centre, expectedGain, expected } = expectedNight(x, previous, c);
  const { run, badLosses } = facts;
  const u = crowdDraw({ seed: x.seed, show: `W${week}-${day}`, match: matchId, id });
  const tail = u < hot ? 'hot' : u >= 1 - cold ? 'cold' : null;
  const offset = tail === 'hot' ? 1.5 : tail === 'cold' ? -0.75 : 0.3 * ((u - hot) / (1 - cold - hot) - 0.5);
  const gain = base * (centre + offset);
  const lump = tail ? crowdLump(tail, power, leader, c) : 0;
  const reason = tail ? reactionReason(facts, tail, c) : 'luck';
  const mark = advanceMark(previous?.mark, week, tail, reason, c, opponent);
  const state = { run, badLosses, lastWeek: week, recent: previous?.recent ?? [], ...(mark ? { mark } : {}) };
  const swing: Reaction['swing'] = tail ? {
    direction: tail, reason, size: Math.abs(lump + gain - base),
    line: reactionLine(reason, tail, x.name, x.opponentName, x.town, run),
  } : undefined;
  return { state, facts, reaction: { id, opponent, week, matchId, day, base, gain, lump, expectedGain, expected,
    won: result === 1, goodLoss: x.goodLoss, tail, ...(swing ? { swing } : {}) } };
}
