import type { World } from '../model/world';
import type { RingStyle } from '../gen/profile';
import { clamp } from '../core/numeric';
import { defineEntry } from '../registry/types';
import { PHASE_WEIGHTS } from '../sim/phases';

/**
 * Ring styles that fit (D182 release 3, docs/VARIETY-PLAN.md): a few pairs of ring styles bring out something in one
 * phase of a match, if both of them work that phase together and the bout has the time for it.
 *
 * - **Brawler and Technical, the heat:** the brawler gives the technician something to sell.
 * - **Technical and Aerial, the comeback:** the technician makes the aerial wrestler's comeback land.
 * - **Power and Aerial, the finish:** power against speed makes the finish a moment.
 *
 * Every other pair, the same style twice and an all-rounder fit nothing. The fit lifts that phase's quality by
 * STYLE_FIT_SHARE / w_k (the same lift to the match, about 5% of its quality, whichever phase it is), only if both
 * cooperate in the phase, and scaled by the bout's length: none at FIT_MIN_MINUTES or less, all of it from
 * FIT_FULL_MINUTES. A fraction of a star at most. A pair with a great heat can still have a weak finish.
 *
 * A wrestler's style is his program's (`ringStyleOf`), drawn from his own keyed stream, never a game stream. A world
 * carries the style rules (`World.styleFit`) or doesn't; without them nothing here is read. Pure: no draws.
 */
export interface StyleFitRules {
  readonly version: 1;
}

/** The phases, as the match runs them. */
export type FitPhase = 'heat' | 'comeback' | 'finish';
export const FIT_PHASE_INDEX: Readonly<Record<FitPhase, number>> = { heat: 1, comeback: 2, finish: 3 };

/** The match's quality a fit adds, whichever phase it lifts (D182 release 3; `sim stylefit` tunes it). */
export const STYLE_FIT_SHARE = 0.05;
/** At this length or less, no phase has room for it. */
export const FIT_MIN_MINUTES = 6;
/** From this length, all of it. */
export const FIT_FULL_MINUTES = 14;

export function withStyleFit<T extends Pick<World, 'styleFit'>>(world: T): T {
  return Object.freeze({ ...world, styleFit: Object.freeze({ version: 1 as const }) });
}

const FITS: ReadonlyArray<readonly [RingStyle, RingStyle, FitPhase]> = [
  ['brawler', 'technical', 'heat'],
  ['technical', 'aerial', 'comeback'],
  ['power', 'aerial', 'finish'],
];

/** The phase two styles fit in, or null. Either order. */
export function styleFit(a: RingStyle | undefined, b: RingStyle | undefined): FitPhase | null {
  if (!a || !b) return null;
  for (const [x, y, p] of FITS) if ((a === x && b === y) || (a === y && b === x)) return p;
  return null;
}

/** How much of the fit the bout's length gives it: 0 at FIT_MIN_MINUTES or less, 1 from FIT_FULL_MINUTES. */
export function fitTime(minutes: number): number {
  return clamp((minutes - FIT_MIN_MINUTES) / (FIT_FULL_MINUTES - FIT_MIN_MINUTES), 0, 1);
}

/** The factor on the fitting phase's quality: 1 + STYLE_FIT_SHARE / w_k × fitTime, if both cooperate in it. */
export function fitFactor(phase: FitPhase, minutes: number, bothCooperate: boolean): number {
  if (!bothCooperate) return 1;
  return 1 + (STYLE_FIT_SHARE / PHASE_WEIGHTS[FIT_PHASE_INDEX[phase]]!) * fitTime(minutes);
}

export const styleFitEntry = defineEntry<{ phase: FitPhase; minutes: number; cooperate: boolean }, number>({
  id: 'match.style_fit',
  specSection: '4.3',
  description: 'Under the style rules (D182), a few pairs of ring styles lift one phase of their match, if both work it together and the bout has the time: Brawler and Technical the heat, Technical and Aerial the comeback, Power and Aerial the finish.',
  formulaText: [
    'fit: Brawler + Technical → heat;  Technical + Aerial → comeback;  Power + Aerial → finish;  any other pair none',
    'q_k × (1 + STYLE_FIT_SHARE / w_k × clamp((t − 6)/8, 0, 1)) in the fitting phase, if both cooperate in it;  STYLE_FIT_SHARE = 0.05',
  ].join('\n'),
  constants: [],
  compute: ({ phase, minutes, cooperate }) => fitFactor(phase, minutes, cooperate),
  boundaryCases: [
    { input: { phase: 'heat', minutes: 16, cooperate: true }, expected: 1.2, note: 'a full-length bout: the heat (w 0.25) lifts 20%, 5% of the match' },
    { input: { phase: 'finish', minutes: 16, cooperate: true }, expected: 1.125, note: 'the finish (w 0.40) lifts 12.5%: the same 5% of the match' },
    { input: { phase: 'comeback', minutes: 10, cooperate: true }, expected: 1.1, note: 'ten minutes: half of it' },
    { input: { phase: 'comeback', minutes: 6, cooperate: true }, expected: 1, note: 'six minutes: no room for it' },
    { input: { phase: 'heat', minutes: 20, cooperate: false }, expected: 1, note: 'one of them competes in the phase: nothing' },
  ],
});
