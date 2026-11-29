import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { RngSource } from '../core/rng';
import type { Character, CharacterSource, WrestlerState } from '../model/types';
import { generateCharacter, ageAt, type BoomRule } from '../gen/character';
import { deriveWrestler } from '../gen/derive';

/**
 * Talent flow (spec §9): arrivals from the local school and "other" sources,
 * the unsigned window, and off-map departures. Draws are on `talent`
 * [override O71].
 */

/** Poisson(λ) by inversion from one uniform u (one draw per count, whatever the result). */
export function poissonFromUniform(lambda: number, u: number): number {
  if (!(lambda >= 0)) throw new Error(`poisson: λ must be ≥ 0, got ${lambda}`);
  let k = 0;
  let p = Math.exp(-lambda);
  let cum = p;
  while (u > cum && k < 1000) {
    k++;
    p *= lambda / k;
    cum += p;
  }
  return k;
}

/** This week's arrivals: school graduates ~ Poisson(ARRIVAL_SCHOOL_RATE), then "other" ~ Poisson(ARRIVAL_OTHER_RATE) (2 floats). */
export function drawArrivals(c: Constants, rng: RngSource): { school: number; other: number } {
  return { school: poissonFromUniform(c.ARRIVAL_SCHOOL_RATE, rng.nextFloat()), other: poissonFromUniform(c.ARRIVAL_OTHER_RATE, rng.nextFloat()) };
}

/**
 * A new prospect (spec §2.2–2.3): character, then entry grades. Rookie Star Power 0, Do Business 70, precedent 0,
 * no matches and no recent nights (O50). Alignment is assigned by the announcer when he arrives.
 */
export function generateProspect(input: { id: string; name: string; source: Extract<CharacterSource, 'school' | 'other'>; week: number }, rng: RngSource, boomRule?: BoomRule): { character: Character; wrestler: Omit<WrestlerState, 'alignment'> } {
  const character = generateCharacter(input, rng, boomRule);
  const d = deriveWrestler(character, ageAt(character, input.week), false, rng);
  return {
    character,
    wrestler: {
      id: input.id, name: input.name, grades: d.grades, starPower: 0, longevity: d.longevity, longevityStart: d.longevity,
      promoterLoyalty: d.promoterLoyalty, doBusiness: d.doBusiness, refusalPrecedent: 0, status: 'prospect', suspendedWeeksLeft: 0,
      pendingRetirement: false, pendingDeparture: false, weeksUnbooked: 0, careerMatches: 0, lifetimeAppearances: 0, recentNights: [0, 0, 0, 0],
    },
  };
}

export interface DepartureInput {
  readonly promoterLoyalty: number;
  /** Pay rank percentile ≤ 0.25 this week. */
  readonly bottomQuartilePay: boolean;
  /** Unbooked 3+ consecutive weeks (suspension weeks don't count). */
  readonly longUnbooked: boolean;
}

/** P(leave) = DEPART_BASE × exp(−(PromoterLoyalty − 50)/15) × (1 + 0.5 × [bottom-quartile pay]) × (1 + 1.0 × [unbooked 3+ weeks]), capped at 1. */
export function departureProbability(i: DepartureInput, c: Constants): number {
  return Math.min(1, c.DEPART_BASE * Math.exp(-(i.promoterLoyalty - 50) / 15) * (i.bottomQuartilePay ? 1.5 : 1) * (i.longUnbooked ? 2 : 1));
}

export const arrivalsEntry = defineEntry<{ lambda: number; u: number }, number>({
  id: 'talent.arrivals',
  specSection: '9',
  description: 'New prospects each week: school graduates and the occasional bouncer or collegiate (a few of whom boom); each stays available to sign for eight weeks.',
  formulaText: [
    'school graduates ~ Poisson(ARRIVAL_SCHOOL_RATE); "other" ~ Poisson(ARRIVAL_OTHER_RATE); one `talent` float each, by inversion  [override O71]',
    'each arrival: §2.2 character (school U(18, 24), ceiling N(55, 15); other U(20, 30), boom p = 0.15), §2.3 entry grades, debut alignment by the announcer (§7.3)  [override O72]',
    'available for UNSIGNED_WEEKS weeks; unsigned at the start of the week after that → leaves, counted as "unsigned"',
  ].join('\n'),
  constants: ['ARRIVAL_SCHOOL_RATE', 'ARRIVAL_OTHER_RATE', 'UNSIGNED_WEEKS'],
  compute: ({ lambda, u }) => poissonFromUniform(lambda, u),
  boundaryCases: [
    { input: { lambda: 0.3, u: 0.5 }, expected: 0, note: 'P(0) = e^−0.3 ≈ 0.74: a median week has no school graduate' },
    { input: { lambda: 0.3, u: 0.9 }, expected: 1, note: 'P(≤1) ≈ 0.963' },
    { input: { lambda: 0.3, u: 0.99 }, expected: 2, note: 'P(≤2) ≈ 0.9964' },
    { input: { lambda: 0.1, u: 0.95 }, expected: 1, note: '"other": P(0) = e^−0.1 ≈ 0.905' },
    { input: { lambda: 0, u: 0.999 }, expected: 0, note: 'λ = 0: never' },
  ],
});

export const departureEntry = defineEntry<DepartureInput, number>({
  id: 'talent.departure',
  specSection: '9',
  description: 'The weekly chance a wrestler drifts off the map: much higher when he\'s disloyal, badly paid or left off the card for weeks.',
  formulaText: [
    'P = DEPART_BASE × exp(−(PromoterLoyalty − 50)/15) × (1 + 0.5 × [bottom-quartile pay]) × (1 + 1.0 × [unbooked 3+ consecutive weeks])',
    'checked at the end of each week after Promoter Loyalty (one `talent` float per roster wrestler, sorted); takes effect at the start of next week; logged apart from retirement  [overrides O71, O73]',
    'bottom-quartile pay: this week\'s pay rank ≤ 0.25 (O52); unbooked streak: weeks on neither card, suspension weeks neither count nor reset it',
  ].join('\n'),
  constants: ['DEPART_BASE'],
  compute: departureProbability,
  boundaryCases: [
    { input: { promoterLoyalty: 50, bottomQuartilePay: false, longUnbooked: false }, expected: 0.001, note: 'an average wrestler: 0.1% a week (about 5% a year; DEPART_BASE tuned to 0.001, O84)' },
    { input: { promoterLoyalty: 80, bottomQuartilePay: false, longUnbooked: false }, expected: 0.001 * Math.exp(-2), note: 'a loyal one: × e^−2' },
    { input: { promoterLoyalty: 20, bottomQuartilePay: true, longUnbooked: true }, expected: 0.001 * Math.exp(2) * 3, note: 'disloyal, underpaid and benched: ≈ 2.2% a week' },
    { input: { promoterLoyalty: -1000, bottomQuartilePay: true, longUnbooked: true }, expected: 1, note: 'capped at 1' },
  ],
});
