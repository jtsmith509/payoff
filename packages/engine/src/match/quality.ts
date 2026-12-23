import { earlyTrial } from './early-trial';
export { withEarlyTrial, type EarlyTrial } from './early-trial';
import type { Constants } from '@payoff/constants';
import { PACED_STAMINA } from '../sim/stipulation';
import { defineEntry } from '../registry/types';
import { clamp } from '../core/numeric';
import type { DialLevel } from '../model/types';
import type { PositionLabel } from '../sim/card';
import { PHASE_WEIGHTS } from '../sim/phases';

/**
 * Match quality pieces (spec §4.2–4.4, §4.6, §4.8).
 */

export interface WorkGrades {
  readonly physicality: number;
  readonly storytelling: number;
  readonly persona: number;
}

/** Grade weights per phase: [Physicality, Storytelling, Persona] (spec §4.2). */
export const PHASE_GRADE_WEIGHTS: readonly (readonly [number, number, number])[] = [
  [0.3, 0.4, 0.3], // opening
  [0.2, 0.5, 0.3], // heat / control
  [0.5, 0.3, 0.2], // comeback
  [0.3, 0.4, 0.3], // finish
];

type Four = [number, number, number, number];

/** pair_G = 0.6 × min(x_i, x_j) + 0.4 × max(x_i, x_j), on x = g/100. */
export function pairGrade(gi: number, gj: number): number {
  const xi = clamp(gi, 0, 100) / 100, xj = clamp(gj, 0, 100) / 100;
  return 0.6 * Math.min(xi, xj) + 0.4 * Math.max(xi, xj);
}

/** Qbase_k = Σ_G weight_{k,G} × pair_G (spec §4.3). */
export function qbasePair(i: WorkGrades, j: WorkGrades): Four {
  const p = pairGrade(i.physicality, j.physicality), s = pairGrade(i.storytelling, j.storytelling), r = pairGrade(i.persona, j.persona);
  return PHASE_GRADE_WEIGHTS.map(([wp, ws, wr]) => wp * p + ws * s + wr * r) as Four;
}

/** Qbase_i,k from one wrestler's own grades, for individual performance (spec §4.10). */
export function qbaseSolo(i: WorkGrades): Four {
  const p = clamp(i.physicality, 0, 100) / 100, s = clamp(i.storytelling, 0, 100) / 100, r = clamp(i.persona, 0, 100) / 100;
  return PHASE_GRADE_WEIGHTS.map(([wp, ws, wr]) => wp * p + ws * s + wr * r) as Four;
}

export const baseEntry = defineEntry<{ i: WorkGrades; j: WorkGrades }, Four>({
  id: 'match.base',
  specSection: '4.3',
  description: 'Base quality of each phase from the pair\'s grades, weighted toward the weaker worker and by what each phase asks for.',
  formulaText: [
    'phases (w_k; Phys/Story/Persona weights): opening 0.10 (0.3/0.4/0.3) · heat 0.25 (0.2/0.5/0.3) · comeback 0.25 (0.5/0.3/0.2) · finish 0.40 (0.3/0.4/0.3)',
    'pair_G = 0.6 × min(x_i, x_j) + 0.4 × max(x_i, x_j);  Qbase_k = Σ_G weight_{k,G} × pair_G',
  ].join('\n'),
  constants: [],
  compute: ({ i, j }: { i: WorkGrades; j: WorkGrades }, _c: Constants) => qbasePair(i, j),
  boundaryCases: [
    { input: { i: { physicality: 50, storytelling: 50, persona: 50 }, j: { physicality: 50, storytelling: 50, persona: 50 } }, expected: [0.5, 0.5, 0.5, 0.5], note: 'two average workers: 0.5 in every phase' },
    { input: { i: { physicality: 100, storytelling: 100, persona: 100 }, j: { physicality: 0, storytelling: 0, persona: 0 } }, expected: [0.4, 0.4, 0.4, 0.4], note: 'a great worker carries a novice only to 0.4 (weighted to the weaker)' },
    { input: { i: { physicality: 100, storytelling: 0, persona: 0 }, j: { physicality: 100, storytelling: 0, persona: 0 } }, expected: [0.3, 0.2, 0.5, 0.3], note: 'pure athletes shine in the comeback, struggle in the heat phase' },
  ],
});

// ---- §4.4 dilemma payoffs ------------------------------------------------------

/** Match multiplier by the two choices: CC 1.00 · CD/DC 0.70 · DD 0.45. */
export function dilemmaMult(ci: boolean, cj: boolean): number {
  return ci && cj ? 1 : ci || cj ? 0.7 : 0.45;
}

/** Individual performance multiplier for the row player: C/C 1.00 · C/D 0.60 · D/C 1.25 · D/D 0.75. */
export function perfMult(mine: boolean, theirs: boolean): number {
  return mine ? (theirs ? 1 : 0.6) : theirs ? 1.25 : 0.75;
}

/** Damage Control softens a damaged phase: m' = m + (1 − m) × 0.3 × DamageControl/100 (spec §4.5). */
export function damageControlled(mult: number, damageControl: number): number {
  return mult + (1 - mult) * 0.3 * (clamp(damageControl, 0, 100) / 100);
}

export const dilemmaEntry = defineEntry<{ ci: boolean; cj: boolean; damageControl: number }, { match: number; perfI: number; perfJ: number }>({
  id: 'match.dilemma',
  specSection: '4.4',
  description: 'Each phase is a prisoner\'s dilemma: cooperating makes the best match, competing makes the competitor look better at his partner\'s expense.',
  formulaText: [
    'match multiplier: CC 1.00 · CD/DC 0.70 · DD 0.45;  softened by Damage Control: m + (1 − m) × 0.3 × DC/100',
    'individual multiplier (row player): C vs C 1.00 · C vs D 0.60 · D vs C 1.25 · D vs D 0.75  (T > R > P > S)',
  ].join('\n'),
  constants: [],
  compute: ({ ci, cj, damageControl }: { ci: boolean; cj: boolean; damageControl: number }, _c: Constants) => ({
    match: damageControlled(dilemmaMult(ci, cj), damageControl),
    perfI: perfMult(ci, cj),
    perfJ: perfMult(cj, ci),
  }),
  boundaryCases: [
    { input: { ci: true, cj: true, damageControl: 50 }, expected: { match: 1, perfI: 1, perfJ: 1 }, note: 'both cooperate: the best match, no one used' },
    { input: { ci: true, cj: false, damageControl: 0 }, expected: { match: 0.7, perfI: 0.6, perfJ: 1.25 }, note: 'j competes: the match suffers, j shines at i\'s expense' },
    { input: { ci: false, cj: false, damageControl: 0 }, expected: { match: 0.45, perfI: 0.75, perfJ: 0.75 }, note: 'both compete: a mess' },
    { input: { ci: false, cj: false, damageControl: 100 }, expected: (o) => Math.abs(o.match - (0.45 + 0.55 * 0.3)) < 1e-12, note: 'a top announcer recovers 30% of the damage' },
  ],
});

// ---- §4.6 multipliers ----------------------------------------------------------

/**
 * Alignment (booked orientation): align = Heel_h/100 × Face_f/100;
 * ALIGN_MULT = 0.70 + 0.60 × sqrt(align). Same-alignment matches: 0.85.
 */
export function alignMult(faceOfFace: number, heelOfHeel: number, sameAlignment: boolean): number {
  if (sameAlignment) return 0.85;
  return 0.7 + 0.6 * Math.sqrt((clamp(heelOfHeel, 0, 100) / 100) * (clamp(faceOfFace, 0, 100) / 100));
}

export function heatMult(heat: number, c: Constants): number {
  return Math.pow(heat, c.HEAT_MULT_EXP);
}

/** Optimal match length by card position: opener 8 → main 20 minutes, evenly spaced by position rank [override O36]. */
const T_OPT: Readonly<Record<PositionLabel, number>> = { opener: 8, fifth: 10.4, fourth: 12.8, third: 15.2, semi: 17.6, main: 20 };
/** Position multiplier: opener 0.95 · lower 0.98 · middle 1.00 · semi 1.05 · main 1.10 (5th and 4th are "lower", 3rd is "middle") [override O36]. */
const F_POS: Readonly<Record<PositionLabel, number>> = { opener: 0.95, fifth: 0.98, fourth: 0.98, third: 1.0, semi: 1.05, main: 1.1 };
/** Production dial multiplier (spec §4.6): 0.95 / 1.00 / 1.05. */
const PROD_DIAL: Readonly<Record<DialLevel, number>> = { low: 0.95, normal: 1, high: 1.05 };

export function tOpt(label: PositionLabel): number {
  return T_OPT[label];
}

export function positionMult(label: PositionLabel): number {
  if (label === 'opener' && earlyTrial && 'opener' in earlyTrial) return earlyTrial.opener;
  return F_POS[label];
}

/**
 * A pair's length range (D165 step 3, LENGTH_RULE 1): the length the pair's work suits, pulled a little toward the slot's
 * ideal. Storytelling sustains a long match; a persona that outruns the storytelling (an attraction) is best short; the
 * weaker worker's pace caps the top.
 */
export interface LengthRange {
  readonly low: number;
  readonly ideal: number;
  readonly high: number;
}
/** The slot's share of a pair's ideal length under the range (the rest is the pair's own). */
export const RANGE_SLOT_PULL = 0.3;
/** Minutes either side of the ideal that still suit the pair. */
export const RANGE_HALF = 4;
/** Past the top of the range, f_time falls by e every this many minutes. */
export const RANGE_PAST = 12;

/** own = 6 + 18 × pair_Story − 6 × max(0, pair_Persona − pair_Story);  ideal = (1 − pull) × own + pull × t_opt;  ± RANGE_HALF;  top ≤ 10 + 25 × min(Physicality)/100. */
export function lengthRange(i: WorkGrades, j: WorkGrades, label: PositionLabel): LengthRange {
  const s = pairGrade(i.storytelling, j.storytelling), r = pairGrade(i.persona, j.persona);
  const own = 6 + 18 * s - 6 * Math.max(0, r - s);
  const ideal = (1 - RANGE_SLOT_PULL) * own + RANGE_SLOT_PULL * T_OPT[label];
  const pace = 10 + 25 * (clamp(Math.min(i.physicality, j.physicality), 0, 100) / 100);
  const low = ideal - RANGE_HALF;
  return { low, ideal, high: Math.max(low, Math.min(ideal + RANGE_HALF, pace)) };
}

/**
 * f_time = min(1, t/t_opt)^0.5 × (t > t_stamina ? exp(−(t − t_stamina)/10) : 1);  t_stamina = 10 + 25 × mean(Physicality)/100.
 * With a pair's range (LENGTH_RULE 1), the first factor is (t/low)^0.5 below the range, 1 within it and
 * exp(−(t − high)/RANGE_PAST) above it.
 * A paced match (D207: a falls match or a draw under the finishes rules) needs PACED_STAMINA × t_stamina, and minutes
 * past the pair's range don't count against it: the falls and the rests carry the length.
 */
export function fTime(minutes: number, label: PositionLabel, meanPhysicality: number, range?: LengthRange, paced = false): number {
  const stamina = (10 + 25 * (clamp(meanPhysicality, 0, 100) / 100)) * (paced ? PACED_STAMINA : 1);
  const length = !range ? Math.sqrt(Math.min(1, minutes / T_OPT[label]))
    : minutes < range.low ? Math.sqrt(Math.max(0, minutes) / range.low) : minutes > range.high && !paced ? Math.exp(-(minutes - range.high) / RANGE_PAST) : 1;
  if (earlyTrial && 'relief' in earlyTrial && range && !paced && minutes > Math.max(stamina, range.high)) {
    const overlap = minutes - Math.max(stamina, range.high);
    return length * Math.exp(-(minutes - stamina - overlap * earlyTrial.relief) / 10);
  }
  return length * (minutes > stamina ? Math.exp(-(minutes - stamina) / 10) : 1);
}

/** f_prod = (1 + 0.08 × (p_m × N − 1)) × dial, clamped [0.9, 1.25]  [override O37: the dial scales the whole factor]. */
export function fProd(share: number, matchCount: number, dial: DialLevel): number {
  return clamp((1 + 0.08 * (share * matchCount - 1)) * PROD_DIAL[dial], 0.9, 1.25);
}

/** f_hype = 1 + 0.06 × (h_m × N − 1) (+0.05 during a story angle), clamped [0.95, 1.25]. */
export function fHype(share: number, matchCount: number, storyAngle: boolean): number {
  return clamp(1 + 0.06 * (share * matchCount - 1) + (storyAngle ? 0.05 : 0), 0.95, 1.25);
}

export interface BuildInput {
  readonly minutes: number;
  readonly label: PositionLabel;
  readonly meanPhysicality: number;
  readonly production: number;
  readonly hype: number;
  readonly matchCount: number;
  readonly dial: DialLevel;
  readonly storyAngle: boolean;
  /** The pair's length range, when lengths are judged by it (LENGTH_RULE 1). */
  readonly range?: LengthRange;
  /** A paced match (D207): a falls match or a draw under the finishes rules. */
  readonly paced?: boolean;
}

export function build(i: BuildInput): number {
  return fTime(i.minutes, i.label, i.meanPhysicality, i.range, i.paced === true) * positionMult(i.label) * fProd(i.production, i.matchCount, i.dial) * fHype(i.hype, i.matchCount, i.storyAngle);
}

export const multipliersEntry = defineEntry<{ face: number; heel: number; same: boolean; heat: number; build: BuildInput }, { align: number; heat: number; build: number }>({
  id: 'match.multipliers',
  specSection: '4.6',
  description: 'Alignment, heat and build multiply match quality: a strong face against a strong heel, a hot feud, and the right length, slot, production and hype.',
  formulaText: [
    'ALIGN_MULT = 0.70 + 0.60 × sqrt(Heel_h/100 × Face_f/100);  same-alignment match 0.85',
    'HEAT_MULT = Heat ^ HEAT_MULT_EXP',
    'f_time = min(1, t/t_opt)^0.5 × (t > t_stamina ? exp(−(t − t_stamina)/10) : 1);  t_opt opener 8 → main 20 min;  t_stamina = 10 + 25 × mean(Phys)/100',
    'LENGTH_RULE 1 (D165, the default): f_time\'s first factor = (t/low)^0.5 below the pair\'s range, 1 within it, exp(−(t − high)/12) above;  range = ideal ± 4, ideal = 0.7 × (6 + 18 × pair_Story − 6 × max(0, pair_Persona − pair_Story)) + 0.3 × t_opt, top ≤ 10 + 25 × min(Phys)/100',
    'paced (D207: a falls match or a draw under the finishes rules): t_stamina × PACED_STAMINA (2), and no penalty past the range\'s top',
    'position: opener 0.95 · lower (5th, 4th) 0.98 · middle (3rd) 1.00 · semi 1.05 · main 1.10  [t_opt and slot mapping: override O36]',
    'f_prod = (1 + 0.08 × (p_m × N − 1)) × dial (0.95/1.00/1.05), clamp [0.9, 1.25]  [override O37]',
    'f_hype = 1 + 0.06 × (h_m × N − 1) (+0.05 in a story angle), clamp [0.95, 1.25];  BUILD = f_time × f_position × f_prod × f_hype',
  ].join('\n'),
  constants: ['HEAT_MULT_EXP', 'LENGTH_RULE'],
  compute: (i, c: Constants) => ({ align: alignMult(i.face, i.heel, i.same), heat: heatMult(i.heat, c), build: build(i.build) }),
  boundaryCases: [
    {
      input: { face: 50, heel: 50, same: false, heat: 1, build: { minutes: 15.2, label: 'third', meanPhysicality: 50, production: 1 / 6, hype: 1 / 6, matchCount: 6, dial: 'normal', storyAngle: false } },
      expected: { align: 1, heat: 1, build: 1 }, note: 'average face vs heel, no heat, a middle match at its optimal length with an even share: all 1.0',
    },
    {
      input: { face: 100, heel: 100, same: false, heat: 1.72, build: { minutes: 20, label: 'main', meanPhysicality: 50, production: 1, hype: 1, matchCount: 6, dial: 'normal', storyAngle: false } },
      expected: (o) => Math.abs(o.align - 1.3) < 1e-12 && Math.abs(o.heat - 1.249) < 1e-3 && Math.abs(o.build - 1.1 * 1.25 * 1.25) < 1e-12,
      note: 'perfect face and heel (1.30), a six-week feud (+25%), a fully concentrated main event (1.10 × 1.25 × 1.25)',
    },
    { input: { face: 80, heel: 80, same: true, heat: 1, build: { minutes: 4, label: 'opener', meanPhysicality: 50, production: 0, hype: 0, matchCount: 6, dial: 'normal', storyAngle: false } }, expected: (o) => o.align === 0.85 && Math.abs(o.build - Math.sqrt(0.5) * 0.95 * 0.92 * 0.95) < 1e-12, note: 'same-alignment 0.85; a 4-minute opener at half its optimal length, unfocused: production floor 0.92 and hype floor 0.95 (clamped)' },
    { input: { face: 50, heel: 50, same: false, heat: 1, build: { minutes: 32.5, label: 'main', meanPhysicality: 50, production: 1 / 6, hype: 1 / 6, matchCount: 6, dial: 'normal', storyAngle: false } }, expected: (o) => Math.abs(o.build - Math.exp(-1) * 1.1) < 1e-12, note: 'ten minutes past stamina (22.5) costs a factor of e' },
  ],
});

// ---- §4.8 stars ----------------------------------------------------------------

/** stars = clamp(5.3 / (1 + exp(−(M_out − STAR_MID)/STAR_WIDTH)), 0, 5). */
export function starsFrom(mOut: number, c: Constants): number {
  return clamp(5.3 / (1 + Math.exp(-(mOut - c.STAR_MID) / c.STAR_WIDTH)), 0, 5);
}

/** Display stars: the nearest ¼★ (output only; brief §3.7). */
export function starsDisplay(starsRaw: number): number {
  return Math.round(starsRaw * 4) / 4;
}

export function isFiveStar(starsRaw: number, c: Constants): boolean {
  return starsRaw >= c.FIVE_STAR_DISPLAY_THRESHOLD;
}

export const starsEntry = defineEntry<{ mOut: number }, { starsRaw: number; starsDisplay: number; fiveStar: boolean }>({
  id: 'match.result',
  specSection: '4.8',
  description: 'Turns noisy match quality into an unrounded star rating on an S-curve, plus a ¼★ display value; a match that displays 5★ counts as five-star.',
  formulaText: [
    'q_k = Qbase_k × dilemma_mult_k × booth_k;  raw = Σ_k w_k × q_k;  M = raw × HEAT_MULT × ALIGN_MULT × BUILD',
    's = 0.8 × mean(Story_i, Story_j)/100 + 0.2 × MatchMaking_booker/100;  M_out = M × (1 + skewed_noise(s))',
    'M = Σ_k w_k × Qbase_k × dilemma_k × booth_k × HEAT × ALIGN × BUILD × occasion (the annual tentpole: 1 + (TENTPOLE_OCCASION_MULT − 1) × (1 − e^(−event production/EVENT_PROD_SCALE)); otherwise 1) [override O103];  M_out = M × (1 + skewed noise)',
    'starsRaw = clamp(5.3 / (1 + exp(−(M_out − STAR_MID)/STAR_WIDTH)), 0, 5);  starsDisplay = nearest ¼★',
    'five-star ⇔ starsRaw ≥ FIVE_STAR_DISPLAY_THRESHOLD (4.875: displays as 5★)  [override O10]',
  ].join('\n'),
  constants: ['STAR_MID', 'STAR_WIDTH', 'FIVE_STAR_DISPLAY_THRESHOLD', 'TENTPOLE_OCCASION_MULT', 'EVENT_PROD_SCALE'],
  compute: ({ mOut }: { mOut: number }, c: Constants) => {
    const s = starsFrom(mOut, c);
    return { starsRaw: s, starsDisplay: starsDisplay(s), fiveStar: isFiveStar(s, c) };
  },
  boundaryCases: [
    { input: { mOut: 0.68 }, expected: { starsRaw: 2.65, starsDisplay: 2.75, fiveStar: false }, note: 'at STAR_MID (0.68, tuned, O85): 2.65★ (displays 2¾)' },
    { input: { mOut: 0.525 }, expected: (o) => Math.abs(o.starsRaw - 5.3 / (1 + Math.exp(0.155 / 0.4))) < 1e-12 && o.starsDisplay === 2.25, note: 'an average card\'s match (M ≈ 0.525): ≈ 2.14★, near the target median' },
    { input: { mOut: 3 }, expected: { starsRaw: 5, starsDisplay: 5, fiveStar: true }, note: 'the curve tops out above 5; clamped to 5' },
    { input: { mOut: 0 }, expected: (o) => Math.abs(o.starsRaw - 5.3 / (1 + Math.exp(1.7))) < 1e-12 && o.starsDisplay === 0.75, note: 'zero quality: ≈ 0.82★ (the tuned curve is wide, so it has a floor, O85)' },
    { input: { mOut: 0.68 - 0.4 * Math.log(5.3 / 4.875 - 1) + 1e-9 }, expected: (o) => o.fiveStar && o.starsDisplay === 5 && Math.abs(o.starsRaw - 4.875) < 1e-6, note: 'at 4.875★ a match displays as 5★ and counts as five-star (O10)' },
    { input: { mOut: 0.68 - 0.4 * Math.log(5.3 / 4.86 - 1) }, expected: (o) => !o.fiveStar && o.starsDisplay === 4.75, note: '4.86★ displays as 4¾ and is not five-star' },
  ],
});

export { PHASE_WEIGHTS };
