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
import type { FinishType, MatchOutcome } from '../model/types';
import type { AirOption } from './broadcast-offers';
import type { EpisodeOffer } from './tv';

/** What a broadcast is for. */
export type AirReason = 'audience' | 'feud' | 'star' | 'show' | 'town';
/** What goes out: a match, one wrestler talking, one rival calling out the other, a brawl, or two face to face. */
export type AirForm = 'match' | 'interview' | 'challenge' | 'brawl' | 'faceoff';
export type AirResult = 'flop' | 'fair' | 'good' | 'fire';
/** Viewers, a feud's heat (as the page shows it), Star Power, people who want in (a share more), a town's popularity. */
export type AirMeasure = 'audience' | 'heat' | 'power' | 'want' | 'popularity';

/** What moves a broadcast's chances, as the card names it. */
export type AirFact = 'talk' | 'presence' | 'first' | 'forecast' | 'known' | 'heat' | 'taste' | 'noWinner' | 'sameNames' | 'sameReason';

/** A show a broadcast sells: its night, and the crowd it would draw without the broadcast beside the hall's seats. */
export interface AirShow { readonly week: number; readonly day: string; readonly townId: string; readonly big: boolean; readonly wanted: number; readonly seats: number }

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
  FEWER: { audience: 0, feud: 3, show: 4, town: 4, star: 5 } as Readonly<Record<AirReason, number>>,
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
    /** How far a match goes along what a town loves, from half way to all the way. */
    TASTE: { PER: 1, MID: 0.75 },
    /** The same names, or the same reason (never the audience), as last week's broadcast. */
    SAME_NAMES: -0.5,
    SAME_REASON: -0.35,
  },
  /**
   * What giving a match away costs after a clean win: the feud's heat, that week's later road shows with the match on the
   * card, and the next big Saturday within `WEEKS` where they meet. A dirty win costs `DIRTY` of each. No winner costs
   * nothing and marks lower for the audience.
   */
  GIVEAWAY: { HEAT: [0.2, 0.35] as readonly [number, number], ROAD: 0.16, BIG: 0.2, WEEKS: 3, DIRTY: 0.5, NO_WINNER: -0.4 },
  /** What an offer does besides its own measure, as a share of that measure's size at the same mark. */
  ALSO: { WINNER: 0.1, FEUD_WANT: 0.3, SHOW_HEAT: 0.25, HATED: 0.5 },
} as const;

/** Eight in ten of a normal curve sits within this many spreads of its middle. */
export const EIGHT_IN_TEN = 1.2816;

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
/** Each band's share of the curve below it, and the share inside it. */
const SHARE: Readonly<Record<AirResult, readonly [number, number]>> = (() => {
  const of = ([from, to]: readonly [number, number]) => [below(from), below(to) - below(from)] as const;
  return { flop: of(BAND.flop), fair: of(BAND.fair), good: of(BAND.good), fire: of(BAND.fire) };
})();

export function resultAt(x: number): AirResult {
  assertFinite(x, 'broadcast.mark');
  return x < FAIR ? 'flop' : x < GOOD ? 'fair' : x < FIRE ? 'good' : 'fire';
}

/** A measure's size at a mark: inside its result's band, by how far through the band the mark is. */
export function sizeAt(measure: AirMeasure, x: number): number {
  const result = resultAt(x), [low, high] = AIR.SIZES[measure][result], [start, inside] = SHARE[result];
  return low + (high - low) * Math.min(1, Math.max(0, (below(x) - start) / inside));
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

/** What's known about a broadcast before it goes out: the office's own read for the card, the truth for the night. */
export interface AirFacts {
  /** The speaker's Talk, 0–1 (two face to face: the two together). */
  readonly talk: number;
  /** TV Presence, 0–100: the new star's, or the two in a brawl. */
  readonly presence: number;
  readonly heat: number;
  readonly known: number;
  /** How far the match goes along what the town loves, −1 to 1. */
  readonly taste: number;
  /** Somebody wins the match, by a clean or a dirty finish. */
  readonly winner: boolean;
  readonly sameNames: boolean;
  readonly sameReason: boolean;
}

/** What moves this broadcast's mean, and by how much. A match's stars aren't here: `markOf` has them. */
export function shiftsOf(reason: AirReason, form: AirForm, f: AirFacts): readonly { readonly fact: AirFact; readonly by: number }[] {
  const { TALK, PRESENCE, HEAT, KNOWN, TASTE, SAME_NAMES, SAME_REASON } = AIR.SHIFT, crowd = reason === 'audience', match = form === 'match';
  return ([
    [form === 'interview' || form === 'challenge' || form === 'faceoff', 'talk', TALK.PER * (f.talk - TALK.MID)],
    [reason === 'star' || form === 'brawl', 'presence', PRESENCE.PER * (f.presence - PRESENCE.MID)],
    [crowd, 'heat', Math.max(-HEAT.MOST, Math.min(HEAT.MOST, HEAT.PER * (f.heat - HEAT.MID)))],
    [crowd, 'known', KNOWN.PER * (f.known - KNOWN.MID)],
    [reason === 'town' && match, 'taste', TASTE.PER * (f.taste - TASTE.MID)],
    [crowd && !f.winner, 'noWinner', AIR.GIVEAWAY.NO_WINNER],
    [f.sameNames, 'sameNames', SAME_NAMES],
    [f.sameReason && !crowd, 'sameReason', SAME_REASON],
  ] as const).filter(([on]) => on).map(([, fact, by]) => ({ fact, by }));
}

/** How sure a broadcast is: a newcomer's first time and a bold answer make both ends likelier, a safe one neither. */
export function spreadOf(first: boolean, answer?: 'bold' | 'safe'): number {
  const { BASE, FIRST, BOLD, SAFE } = AIR.SPREAD;
  return BASE * (first ? FIRST : 1) * (answer === 'bold' ? BOLD : answer === 'safe' ? SAFE : 1);
}

/** How well the station's towns know these people: their recognition, each town by its signal. */
export function knownOn(reach: Readonly<Record<string, number>>, recognition: Readonly<Record<string, Readonly<Record<string, number>>>>, names: readonly string[]): number {
  let all = 0, known = 0;
  for (const [town, r] of Object.entries(reach)) for (const id of names) { all += r; known += r * (recognition[id]?.[town] ?? 0); }
  return all > 0 ? known / all : 0;
}

/**
 * Everything a broadcast does at a mark, for a clear signal: its own measure, the audience, and what comes with it. A
 * match somebody wins is seen free, so its feud cools and later shows with it sell less, the more the better it went.
 */
export function sizesOf(reason: AirReason, form: AirForm, x: number, finish: FinishType | 'no_contest' | null): Partial<Record<AirMeasure, number>> {
  const at = (m: AirMeasure) => sizeAt(m, x), { WINNER, FEUD_WANT, SHOW_HEAT } = AIR.ALSO, { HEAT, ROAD, DIRTY } = AIR.GIVEAWAY;
  const given = form !== 'match' ? 0 : finish === 'clean' ? 1 : finish === 'dirty' ? DIRTY : 0;
  return {
    audience: at('audience') - AIR.FEWER[reason],
    ...(given > 0 ? { heat: -given * (HEAT[0] + (HEAT[1] - HEAT[0]) * below(x)), want: -given * ROAD, power: Math.max(0, WINNER * at('power')) } : {}),
    ...(reason === 'feud' ? { heat: at('heat'), want: FEUD_WANT * at('want') } : {}),
    ...(reason === 'star' ? { power: at('power') } : {}),
    ...(reason === 'show' ? { want: at('want'), heat: SHOW_HEAT * at('heat') } : {}),
    ...(reason === 'town' ? { popularity: at('popularity') } : {}),
  };
}

/** Who was really there on the night, and the truth of what the office could only guess. */
export interface AirNight {
  /** The match as it came out, when a match went out. */
  readonly outcome: MatchOutcome | null;
  /** Somebody it needed who wasn't there, or who left it with nothing to show: it never happened. */
  readonly missing: string | null;
  readonly talk: number;
  readonly presence: number;
  readonly heat: number;
  readonly known: number;
  readonly taste: number;
  /** The new star has never been on before. */
  readonly first: boolean;
}

/**
 * How the broadcast went and everything it does, for a clear signal, on the same rules the office's card was read by.
 * With somebody missing it's as bad a flop as there is, and does nothing else.
 */
export function settleAir(reason: AirReason, option: AirOption, night: AirNight, roll: number, i: { answer?: 'bold' | 'safe'; last: EpisodeOffer | null }): { mark: number; result: AirResult; sizes: Partial<Record<AirMeasure, number>> } {
  if (night.missing !== null) return { mark: -Infinity, result: 'flop', sizes: { audience: AIR.SIZES.audience.flop[0] - AIR.FEWER[reason] } };
  const { talk, presence, heat, known, taste, outcome } = night, finish = outcome?.finish ?? null;
  const lately = i.last && i.last.missing === undefined ? i.last.names : [];
  const mean = shiftsOf(reason, option.form, {
    talk, presence, heat, known, taste, winner: finish === 'clean' || finish === 'dirty',
    sameNames: option.names.every((id) => lately.includes(id)), sameReason: i.last?.reason === reason,
  }).reduce((a, s) => a + s.by, 0);
  const mark = markOf({ mean, spread: spreadOf(night.first, i.answer), roll, ...(outcome?.starsRaw != null ? { stars: outcome.starsRaw } : {}) });
  return { mark, result: resultAt(mark), sizes: sizesOf(reason, option.form, mark, finish) };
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
