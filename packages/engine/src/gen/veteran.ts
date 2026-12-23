import type { Constants } from '@payoff/constants';
import type { RngSource } from '../core/rng';
import { dynamicUpdate } from '../core/dynamic-update';
import { agePhysicalityWeek, alignmentDriver, devDrivers, DEV_SIGMA } from '../dev/development';
import type { Alignment, WrestlerGrades } from '../model/types';

/**
 * Veteran fast-forward (spec §2.2): a starting-world veteran's grades are
 * developed through the years he has already worked, at the standard schedule
 * (5 matches a week) against average opponents (grade 50).
 *
 * Each week [override O28]: age the Physicality ceiling (O8); sum the §6.1
 * drivers for Physicality, Persona and Storytelling over 5 matches against 50s;
 * apply core.dynamic_update (σ = 0.3) to each; the active alignment grade gets
 * +0.06 × Charisma/100 per match through the same update; the inactive one is
 * unchanged. No §6.2 payoff deltas or Star Making in the fast-forward. Four
 * normals per week, from the `development` stream.
 */
export const FAST_FORWARD_MATCHES_PER_WEEK = 5;
export const FAST_FORWARD_OPPONENT_GRADE = 50;

export interface FastForwardInput {
  readonly grades: WrestlerGrades;
  readonly alignment: Alignment;
  readonly charisma: number;
  readonly workEthic: number;
  readonly entryAgeYears: number;
  readonly weeks: number;
  readonly careerMatches?: number;
}

export function fastForwardVeteran(input: FastForwardInput, c: Constants, rng: RngSource): { grades: WrestlerGrades; careerMatches: number } {
  if (!Number.isInteger(input.weeks) || input.weeks < 0) throw new Error(`fastForwardVeteran: weeks must be a non-negative integer, got ${input.weeks}`);
  let { physicality, persona, storytelling, face, heel } = input.grades;
  let career = input.careerMatches ?? 0;
  const opponents = Array.from({ length: FAST_FORWARD_MATCHES_PER_WEEK }, () => FAST_FORWARD_OPPONENT_GRADE);
  for (let w = 0; w < input.weeks; w++) {
    const age = input.entryAgeYears + w / 52;
    physicality = agePhysicalityWeek(physicality, age, c);
    const step = (g: typeof physicality, drivers: number) => ({ ...g, value: dynamicUpdate({ g: g.value, floor: g.floor, ceiling: g.ceiling, drivers, sigma: DEV_SIGMA }, c, rng) });
    physicality = step(physicality, devDrivers({ grade: physicality.value, opponents, workEthic: input.workEthic, careerMatches: career }));
    persona = step(persona, devDrivers({ grade: persona.value, opponents, workEthic: input.workEthic, careerMatches: career }));
    storytelling = step(storytelling, devDrivers({ grade: storytelling.value, opponents, workEthic: input.workEthic, careerMatches: career }));
    const align = alignmentDriver(input.charisma, FAST_FORWARD_MATCHES_PER_WEEK);
    if (input.alignment === 'face') face = step(face, align);
    else heel = step(heel, align);
    career += FAST_FORWARD_MATCHES_PER_WEEK;
  }
  return { grades: { physicality, persona, storytelling, face, heel }, careerMatches: career };
}
