/**
 * How a broadcast can go (I439, docs/superpowers/specs/2026-12-23-broadcast-offers-design.md), under
 * `tvRules: 'offers-v1'`.
 *
 * A broadcast gets one **mark**: a mean from what the show is and who's on it, a spread from how sure it is, and one roll
 * fixed for the week. The mark gives the result (a flop, fair, good, or it catches fire) and the size of every measure.
 * The card's odds and range use the same functions with the office's own mean and spread, so what the card says and what
 * the night does can't disagree.
 *
 * Pure and deterministic. The week's roll comes from its own keyed stream, so it moves no other draw.
 */
import { RngStream, seedKeyedStream } from '../core/rng';
import { assertFinite } from '../core/numeric';

/** What a broadcast is for. */
export type AirReason = 'audience' | 'feud' | 'star' | 'show' | 'town';
/** What goes out: a match, one wrestler talking, one rival calling out the other, a brawl, or two face to face. */
export type AirForm = 'match' | 'interview' | 'challenge' | 'brawl' | 'faceoff';
export type AirResult = 'flop' | 'fair' | 'good' | 'fire';
/** Viewers, a feud's heat (as the page shows it), Star Power, people who want in (a share more), a town's popularity. */
export type AirMeasure = 'audience' | 'heat' | 'power' | 'want' | 'popularity';

type Bands = Readonly<Record<AirResult, readonly [number, number]>>;

/** Every number of the broadcast's rules. The size table is the owner's approved starting point. */
export const AIR = {
  /** The marks where fair, good and catching fire begin: 1 in 6, half, 1 in 4 and 1 in 12 at mean 0 and spread 1. */
  CUTS: [-0.9674, 0.4307, 1.383] as readonly [number, number, number],
  /** Each result's lowest and highest, for a clear signal; the audience is for "Win the audience". */
  SIZES: {
    audience: { flop: [16, 19], fair: [20, 23], good: [24, 28], fire: [29, 34] },
    heat: { flop: [-0.1, -0.05], fair: [0.05, 0.1], good: [0.15, 0.2], fire: [0.28, 0.32] },
    power: { flop: [-20, -8], fair: [3, 10], good: [12, 25], fire: [40, 70] },
    want: { flop: [0, 0], fair: [0.05, 0.05], good: [0.12, 0.12], fire: [0.25, 0.25] },
    popularity: { flop: [-1, -1], fair: [0.5, 0.5], good: [1.2, 1.2], fire: [2.5, 2.5] },
  } as Readonly<Record<AirMeasure, Bands>>,
  /** What a signal is worth for tickets and popularity: [reach from, share], strongest first; no signal, nothing. */
  SIGNAL: [[0.9, 1], [0.5, 0.75], [0, 0.5]] as readonly (readonly [number, 0.5 | 0.75 | 1])[],
  /** Viewers a reason gives up against "Win the audience" on the same result. */
  FEWER: { audience: 0, feud: 4, show: 5, town: 5, star: 6 } as Readonly<Record<AirReason, number>>,
  /** How sure it is; they multiply. */
  SPREAD: { BASE: 1, FIRST: 1.3, BOLD: 1.6, SAFE: 0.45 },
  /** A match is judged on its stars: most of the mark, against an ordinary road match. A great one can't flop. */
  MATCH: { SHARE: 0.85, MID: 3.1, SD: 0.6, SAFE_FROM: 4.75 },
  /** What moves the mean: so much per point away from the middle. */
  SHIFT: {
    TALK: { PER: 1.6, MID: 0.55 },
    PRESENCE: { PER: 0.01, MID: 50 },
    /** The audience only: a hot feud, and faces the station's towns know. */
    HEAT: { PER: 0.5, MID: 1.3, MOST: 0.5 },
    KNOWN: { PER: 0.8, MID: 0.35 },
    /** The same names, or the same reason (never the audience), as last week's broadcast. */
    SAME_NAMES: -0.5,
    SAME_REASON: -0.35,
  },
  /**
   * What giving a match away costs after a clean win: the feud's heat, that week's later road shows with the match on the
   * card, and the next big Saturday within `WEEKS` where they meet. A dirty win costs `DIRTY` of each. No winner costs
   * nothing and marks lower for the audience.
   */
  GIVEAWAY: { HEAT: [0.1, 0.2] as readonly [number, number], ROAD: 0.08, BIG: 0.1, WEEKS: 3, DIRTY: 0.5, NO_WINNER: -0.4 },
  /** What an offer does besides its own measure, as a share of that measure's size at the same mark. */
  ALSO: { WINNER: 0.1, FEUD_WANT: 0.3, SHOW_HEAT: 0.25, HATED: 0.5 },
} as const;

/** Eight in ten of a normal curve sits within this many spreads of its middle. */
const EIGHT_IN_TEN = 1.2816;

/** The normal curve's share below `x` (G. West, 2005: good to double precision, so sizes never step back). */
function below(x: number): number {
  const z = Math.abs(x);
  if (z > 37) return x > 0 ? 1 : 0;
  const e = Math.exp(-z * z / 2);
  let tail: number;
  if (z < 7.07106781186547) {
    let top = 3.52624965998911e-2 * z + 0.700383064443688;
    for (const k of [6.37396220353165, 33.912866078383, 112.079291497871, 221.213596169931, 220.206867912376]) top = top * z + k;
    let bottom = 8.83883476483184e-2 * z + 1.75566716318264;
    for (const k of [16.064177579207, 86.7807322029461, 296.564248779674, 637.333633378831, 793.826512519948, 440.413735824752]) bottom = bottom * z + k;
    tail = e * top / bottom;
  } else {
    tail = e / (z + 1 / (z + 2 / (z + 3 / (z + 4 / (z + 0.65))))) / 2.506628274631;
  }
  return x > 0 ? 1 - tail : tail;
}

const [FAIR, GOOD, FIRE] = AIR.CUTS;
const BAND: Readonly<Record<AirResult, readonly [number, number]>> = {
  flop: [-Infinity, FAIR], fair: [FAIR, GOOD], good: [GOOD, FIRE], fire: [FIRE, Infinity],
};

export function resultAt(x: number): AirResult {
  assertFinite(x, 'broadcast.mark');
  return x < FAIR ? 'flop' : x < GOOD ? 'fair' : x < FIRE ? 'good' : 'fire';
}

/** A measure's size at a mark: inside its result's band, by how far through the band the mark is. */
export function sizeAt(measure: AirMeasure, x: number): number {
  const result = resultAt(x), [low, high] = AIR.SIZES[measure][result], [from, to] = BAND[result];
  const start = below(from), through = (below(x) - start) / (below(to) - start);
  return low + (high - low) * Math.min(1, Math.max(0, through));
}

/** The chance of each result. */
export function chancesOf(mean: number, spread: number): Readonly<Record<AirResult, number>> {
  if (!(spread > 0)) throw new Error(`A broadcast's spread must be above 0, got ${spread}`);
  const [fair, good, fire] = AIR.CUTS.map((cut) => below((cut - mean) / spread)) as [number, number, number];
  return { flop: fair, fair: good - fair, good: fire - good, fire: 1 - fire };
}

/** What the card shows: the range that holds the real size 8 times in 10. */
export function rangeOf(measure: AirMeasure, mean: number, spread: number): readonly [number, number] {
  return [sizeAt(measure, mean - EIGHT_IN_TEN * spread), sizeAt(measure, mean + EIGHT_IN_TEN * spread)];
}

/** What a town's signal is worth to a broadcast, for tickets and popularity. */
export function signalOf(reach: number): 0 | 0.5 | 0.75 | 1 {
  if (!(reach > 0)) return 0;
  return AIR.SIGNAL.find(([from]) => reach >= from)![1];
}

/** The week's one roll, a standard normal: the same whatever goes on the air, and the same after a reload. */
export function airRoll(seed: number, week: number): number {
  return new RngStream(seedKeyedStream(seed, 'broadcast', `roll/${week}`)).normal();
}

/** The broadcast's mark. With `stars` (a match that went out), how the match really came out decides most of it. */
export function markOf(i: { mean: number; spread: number; roll: number; stars?: number }): number {
  if (i.stars === undefined) return i.mean + i.spread * i.roll;
  const { SHARE, MID, SD, SAFE_FROM } = AIR.MATCH;
  const x = i.mean + i.spread * (SHARE * (i.stars - MID) / SD + Math.sqrt(1 - SHARE * SHARE) * i.roll);
  return i.stars >= SAFE_FROM ? Math.max(FAIR, x) : x;
}
