/**
 * The controlled aging test (D112, Codex 0.11.0 review): career length to retirement with aging, wear and injuries
 * alone, no departures, releases or folds. School recruits work a fixed schedule from signing until Longevity falls
 * below the retirement line (F−, 100/15). Live runs report every exit separately; the aging targets are judged here.
 */
import type { Constants } from '@payoff/constants';
import { BAND_EDGES, RngStream, ageAt, generateProspect, injuryChance, longevityWeek, seedStream, traitValue } from '@payoff/engine';

/** The fixed schedule: about the live median of 248 appearances a wrestler-year (I107), at a mid-card length. */
export const AGING_SCHEDULE = { nightsPerWeek: 5, minutes: 12 } as const;
const RETIREMENT_LINE = BAND_EDGES[1]!;
const MAX_WEEKS = 60 * 52;

export interface AgingResult {
  readonly careers: number;
  readonly years: readonly number[];
  readonly median: number;
  readonly p90: number;
}

const quantile = (sorted: readonly number[], q: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(q * sorted.length) - 1))]!;

export function controlledAging(c: Constants, careers = 2000, seed = 1): AgingResult {
  const years: number[] = [];
  for (let k = 0; k < careers; k++) {
    const rng = new RngStream(seedStream(seed * 1_000_003 + k, 'aging'));
    const p = generateProspect({ id: `A${k}`, name: 'Aging Test', source: 'school', week: 1 }, rng);
    const constitution = traitValue(p.character, 'constitution');
    let L = p.wrestler.longevity;
    const nightsLast4 = 4 * AGING_SCHEDULE.nightsPerWeek;
    let week = 1;
    for (; week <= MAX_WEEKS && L >= RETIREMENT_LINE; week++) {
      const matches = Array.from({ length: AGING_SCHEDULE.nightsPerWeek }, () => ({ minutes: AGING_SCHEDULE.minutes, opponentCompetedPhases: 0 }));
      for (let m = 0; m < matches.length; m++) if (rng.nextFloat() < injuryChance(nightsLast4, constitution, c)) L = Math.max(0, L - (4 + 12 * rng.nextFloat()));
      L = longevityWeek({ longevity: L, longevityStart: p.wrestler.longevityStart, ageYears: ageAt(p.character, week), physicality: p.wrestler.grades.physicality.value, matches, nightsWorked: AGING_SCHEDULE.nightsPerWeek }, rng.normal(), c).next;
    }
    years.push((week - 1) / 52);
  }
  const sorted = [...years].sort((a, b) => a - b);
  return { careers, years, median: quantile(sorted, 0.5), p90: quantile(sorted, 0.9) };
}
