/**
 * Specialists (D164 step 3): a wrestler whose one dominant skill is elite, set directly with a floor near it, and whose
 * other skills keep credible weaknesses. The development formula is unchanged: the floor holds the dominant grade up
 * against the weekly pull toward his opponents, and aging still wears a Ring specialist's ceiling (and the floor that
 * follows it) down, so his prime ends naturally.
 */
import { BAND_EDGES } from '../core/grades';
import type { BoundedGrade, WrestlerState } from '../model/types';

export type SpecialistSkill = 'physicality' | 'storytelling' | 'persona';
export const SPECIALIST_SKILLS: readonly SpecialistSkill[] = ['physicality', 'storytelling', 'persona'];

/** A− starts here (k = 12 of 15 bands). */
const A_MINUS = BAND_EDGES[12]!;

export const SPECIALIST = Object.freeze({
  /** The dominant grade: an A− specialist, or an A one. */
  A_MINUS: 83,
  A: 89,
  /**
   * The floor sits this far under the dominant grade, and never under A−'s edge. The floor's push is soft (K_FLOOR, 0.2
   * a week per point under it) and the pull of much weaker opponents is at most about 0.4 a week on a full week's
   * nights, so the grade settles up to about 2 points under its floor: a floor at the grade itself keeps an A−
   * specialist A-range under ordinary booking.
   */
  FLOOR_GAP: 0,
  /** The ceiling, if lower, is lifted to this far above the dominant grade. */
  CEILING_GAP: 2,
  /** The other skills' current grades are held to C+ at most: a specialist has a weaker side. */
  OTHERS_CAP: 58,
});

/** The specialist's dominant grade with its floor and ceiling. */
export function specialistGrade(g: BoundedGrade, value: number): BoundedGrade {
  return Object.freeze({ value, floor: Math.max(A_MINUS, value - SPECIALIST.FLOOR_GAP), ceiling: Math.max(g.ceiling, value + SPECIALIST.CEILING_GAP) });
}

/** A weaker side: the grade held to OTHERS_CAP, its floor with it; the ceiling is his own, so he can still grow there. */
function capped(g: BoundedGrade): BoundedGrade {
  if (g.value <= SPECIALIST.OTHERS_CAP) return g;
  return Object.freeze({ value: SPECIALIST.OTHERS_CAP, floor: Math.min(g.floor, SPECIALIST.OTHERS_CAP), ceiling: g.ceiling });
}

/** The wrestler made a specialist in `skill` at grade `value`. Face and Heel, his crowd reads, are left as they are. */
export function makeSpecialist(w: WrestlerState, skill: SpecialistSkill, value: number): WrestlerState {
  const grades = { ...w.grades };
  for (const s of SPECIALIST_SKILLS) grades[s] = s === skill ? specialistGrade(w.grades[s], value) : capped(w.grades[s]);
  return Object.freeze({ ...w, grades: Object.freeze(grades) });
}
