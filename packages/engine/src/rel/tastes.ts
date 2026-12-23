/**
 * Towns with tastes (I418, sameness step 6, BACKLOG 123): every world deals each town one love and one hate from five
 * opposite pairs. After a night the town compares the card with what the booker normally books, one fixed yardstick for
 * every world: more of what it loves warms it, more of what it hates cools it. Module constants, not pinned constants,
 * so a world without the rules keeps its constants hash.
 */
import type { Constants } from '@payoff/constants';
import { clamp } from '../core/numeric';
import { RngStream, seedKeyedStream } from '../core/rng';
import type { RingStyle } from '../gen/profile';
import type { Alignment, StipulationKind, Town } from '../model/types';
import type { World } from '../model/world';
import { positionLabel, positionWeight } from '../sim/card';

/** The five opposite pairs. Each score runs from the second of the pair (−) to the first (+). */
export const TASTE_PAIRS = ['style', 'side', 'names', 'story', 'talk'] as const;
export type TastePair = (typeof TASTE_PAIRS)[number];
export type Taste = 'wrestling' | 'fight' | 'faces' | 'heels' | 'stars' | 'blood' | 'feud' | 'fresh' | 'talk' | 'action';

export const TASTE_OF: Readonly<Record<Taste, { readonly pair: TastePair; readonly sign: 1 | -1 }>> = Object.freeze({
  wrestling: { pair: 'style', sign: 1 }, fight: { pair: 'style', sign: -1 },
  faces: { pair: 'side', sign: 1 }, heels: { pair: 'side', sign: -1 },
  stars: { pair: 'names', sign: 1 }, blood: { pair: 'names', sign: -1 },
  feud: { pair: 'story', sign: 1 }, fresh: { pair: 'story', sign: -1 },
  talk: { pair: 'talk', sign: 1 }, action: { pair: 'talk', sign: -1 },
});
const TASTES = Object.keys(TASTE_OF) as Taste[];

export interface TownTaste { readonly love: Taste; readonly hate: Taste }

/** What a town goes by in one match. */
export interface TasteBout {
  readonly styles: readonly [RingStyle, RingStyle];
  readonly stip?: StipulationKind;
  readonly alignments: readonly [Alignment, Alignment];
  /** Which of the two won, or null for a draw or no contest. */
  readonly winner: 0 | 1 | null;
  /** Where each stands on the roster by Star Power: −1 at the bottom, +1 at the top. */
  readonly rank: readonly [number, number];
  readonly feud: boolean;
  /** They met in the last TASTE.FRESH_WEEKS weeks. */
  readonly metRecently: boolean;
}

/** One night on the five pairs. The first four are averages over the card, main event first; talk counts promos. */
export type TasteScore = Readonly<Record<TastePair, number>>;

export const TASTE = Object.freeze({
  /** Popularity points for a full night of what a town loves, over an ordinary one. */
  NIGHT: 0.6,
  /** A pair apart this many weeks is fresh again. */
  FRESH_WEEKS: 8,
  /** The share of a card's expected crowd the booker keeps when he leans toward a named town. */
  GIVE: 0.97,
});

/**
 * What the Balanced booker's own cards score, over 16 careers: the average, how far from it a full night of each taste
 * lies (first of the pair, then second), and what an ordinary night already gives each.
 */
export const TASTE_YARD: Readonly<Record<TastePair, { readonly mean: number; readonly scale: readonly [number, number]; readonly usual: readonly [number, number] }>> = Object.freeze({
  style: { mean: -0.142, scale: [0.6, 0.6], usual: [0.21, 0.21] },
  side: { mean: 0.013, scale: [1, 1], usual: [0.2, 0.2] },
  names: { mean: 0.153, scale: [0.2, 0.25], usual: [0.25, 0.19] },
  story: { mean: 0.48, scale: [0.4, 0.6], usual: [0.35, 0.2] },
  talk: { mean: 2.31, scale: [2.5, 2.5], usual: [0.15, 0.15] },
});

/** A town's love and hate for a world: fixed by the seed and the town alone, on a stream of its own. */
export function dealTaste(seed: number, townId: string): TownTaste {
  const rng = new RngStream(seedKeyedStream(seed, 'tastes', townId));
  const pick = (from: readonly Taste[]) => from[Math.floor(rng.nextFloat() * from.length)]!;
  const love = pick(TASTES);
  return { love, hate: pick(TASTES.filter((t) => TASTE_OF[t].pair !== TASTE_OF[love].pair)) };
}

const STYLE_LEAN: Readonly<Record<RingStyle, number>> = { technical: 1, aerial: 1, allRounder: 0, power: -1, brawler: -1 };
const FACE: Readonly<Record<Alignment, number>> = { face: 1, heel: -1 };

/** One match on the four pairs a match can show. */
export function boutAxes(b: TasteBout): Omit<Record<TastePair, number>, 'talk'> {
  return {
    style: b.stip === 'falls' ? 1 : b.stip === 'nodq' || b.stip === 'cage' ? -1 : (STYLE_LEAN[b.styles[0]] + STYLE_LEAN[b.styles[1]]) / 2,
    side: b.winner === null || b.alignments[0] === b.alignments[1] ? 0 : FACE[b.alignments[b.winner]],
    names: (b.rank[0] + b.rank[1]) / 2,
    story: b.feud ? 1 : b.metRecently ? 0 : -1,
  };
}

/** A night's score: its matches, opener first, by their place on the card, and the promos that ran. */
export function tasteScore(bouts: readonly TasteBout[], promos: number, c: Constants): TasteScore {
  const out = { style: 0, side: 0, names: 0, story: 0, talk: promos };
  let all = 0;
  bouts.forEach((b, i) => {
    const w = positionWeight(positionLabel(i, bouts.length), c), x = boutAxes(b);
    all += w;
    for (const p of ['style', 'side', 'names', 'story'] as const) out[p] += w * x[p];
  });
  if (all > 0) for (const p of ['style', 'side', 'names', 'story'] as const) out[p] /= all;
  return out;
}

/** How much of a taste a night gave: 0 at the booker's average or below it, 1 for a full night. */
export function tasteShare(t: Taste, s: TasteScore): number {
  const { pair, sign } = TASTE_OF[t], yard = TASTE_YARD[pair];
  return clamp((sign * (s[pair] - yard.mean)) / yard.scale[sign > 0 ? 0 : 1], 0, 1);
}

/** What the night does to a town's popularity: its love and its hate, each against an ordinary night. */
export function tastePoints(t: TownTaste, s: TasteScore): number {
  const over = (x: Taste) => tasteShare(x, s) - TASTE_YARD[TASTE_OF[x].pair].usual[TASTE_OF[x].sign > 0 ? 0 : 1];
  return TASTE.NIGHT * (over(t.love) - over(t.hate));
}

/** How a town takes a cheap finish: one that wants wrestling minds it, one that wants a fight forgives it, the rest are ordinary. */
export function smartOf(t: TownTaste): number | undefined {
  if (t.love === 'wrestling' || t.hate === 'fight') return 75;
  if (t.love === 'fight' || t.hate === 'wrestling') return 35;
  return undefined;
}

/** A wrestler's place on the roster by Star Power, from −1 (nobody below) to +1 (everybody below). */
export function rankOf(starPower: number, roster: readonly number[]): number {
  return roster.length < 2 ? 0 : (2 * roster.filter((x) => x < starPower).length) / (roster.length - 1) - 1;
}

/** A world under the town rules: every town dealt its taste, which also sets how it takes a cheap finish. */
export function withTastes(world: World): World {
  const towns = world.towns.map(({ smart: _fixed, ...t }): Town => {
    const taste = Object.freeze(dealTaste(world.identity.seed, t.id)), smart = smartOf(taste);
    return Object.freeze({ ...t, taste, ...(smart !== undefined ? { smart } : {}) });
  });
  return Object.freeze({ ...world, townRules: 'tastes-v1' as const, towns: Object.freeze(towns) });
}
