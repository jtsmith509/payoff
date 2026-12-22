import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { RngSource } from '../core/rng';
import { clamp } from '../core/numeric';
import { standingInput } from '../core/standing';
import type { CardKind, FinishType, PhaseChoices } from '../model/types';
import { PHASE_WEIGHTS } from '../sim/phases';

/**
 * Ratings over time (spec §6.2–6.7): payoff deltas, Do Business, Longevity and
 * injuries, Star Power, Promoter Loyalty, Organization Prestige.
 */

// ---- §6.2 payoff deltas ------------------------------------------------------------

/** ΔPersona per phase from i's own row: C/C +0.03 · C/D −0.04 · D/C +0.06 · D/D 0. */
export function payoffPhase(mine: boolean, theirs: boolean): number {
  return mine ? (theirs ? 0.03 : -0.04) : theirs ? 0.06 : 0;
}

/** One match's Persona payoff for i, phase-weighted (Σ w_k = 1, so a full match equals the table). */
export function payoffPersona(mine: PhaseChoices, theirs: PhaseChoices): number {
  return PHASE_WEIGHTS.reduce((s, w, k) => s + w * payoffPhase(mine[k]!, theirs[k]!), 0);
}

export const payoffEntry = defineEntry<{ mine: PhaseChoices; theirs: PhaseChoices }, number>({
  id: 'dev.payoffs',
  specSection: '6.2',
  description: 'A wrestler\'s Persona moves with how the dilemma went for him: shining at an opponent\'s expense pays most, being used costs.',
  formulaText: [
    'per phase (i\'s choice / opponent\'s): C/C +0.03 · C/D −0.04 · D/C +0.06 · D/D 0;  phase-weighted, summed over the week\'s matches',
    'one update per wrestler from his own row, folded into the week\'s Persona drivers (one dynamic update)',
  ].join('\n'),
  constants: [],
  compute: ({ mine, theirs }, _c: Constants) => payoffPersona(mine, theirs),
  boundaryCases: [
    { input: { mine: [true, true, true, true], theirs: [true, true, true, true] }, expected: 0.03, note: 'a fully cooperative match: +0.03' },
    { input: { mine: [true, true, true, true], theirs: [false, false, false, false] }, expected: -0.04, note: 'used for a whole match: −0.04' },
    { input: { mine: [false, false, false, false], theirs: [true, true, true, true] }, expected: 0.06, note: 'shone at his expense: +0.06' },
    { input: { mine: [true, false, true, true], theirs: [true, true, true, true] }, expected: 0.75 * 0.03 + 0.25 * 0.06, note: 'competed only in the heat phase' },
  ],
});

// ---- §6.3 Do Business ------------------------------------------------------------------

/** Public-record phase weights: the phase weights (0.10, 0.25, 0.25, 0.40) with the finish counted DB_FINISH_MULT times (spec 10×), renormalized. */
export function coopPublic(choices: PhaseChoices, c: Constants): number {
  const w = [0.1, 0.25, 0.25, 0.4 * c.DB_FINISH_MULT];
  const total = w[0]! + w[1]! + w[2]! + w[3]!;
  return w.reduce((s, x, k) => s + (choices[k] ? x : 0), 0) / total;
}

/** DB ← DB + DB_RATE × (100 × coop_public − DB) × clamp(attendance/1000, 0.5, 2.0)  (spec DB_RATE 0.01). */
export function doBusinessStep(db: number, choices: PhaseChoices, attendance: number, c: Constants): number {
  const audience = clamp(attendance / 1000, 0.5, 2);
  return db + c.DB_RATE * (100 * coopPublic(choices, c) - db) * audience;
}

export const doBusinessEntry = defineEntry<{ db: number; choices: PhaseChoices; attendance: number; blown: boolean }, number>({
  id: 'dev.do_business',
  specSection: '6.3',
  description: 'The public record of reliability: each match pulls Do Business toward how he worked, the finish counting ten times, more in front of bigger crowds; a blown finish costs 35.',
  formulaText: [
    'coop_public = phase-weighted cooperation with the finish counted DB_FINISH_MULT× (spec 10: weights 0.10/0.25/0.25/4.00, renormalized)',
    'audience_weight = clamp(attendance/1000, 0.5, 2.0);  DB ← DB + DB_RATE × (100 × coop_public − DB) × audience_weight  (spec DB_RATE 0.01)',
    'then the blown-finish shock DB −35 (that match); then other DB events (§4.12–4.13); clamp [0, 100]',
  ].join('\n'),
  constants: ['DB_RATE', 'DB_FINISH_MULT'],
  compute: ({ db, choices, attendance, blown }, c: Constants) => clamp(doBusinessStep(db, choices, attendance, c) - (blown ? 35 : 0), 0, 100),
  boundaryCases: [
    { input: { db: 70, choices: [true, true, true, true], attendance: 1000, blown: false }, expected: 70.03, note: 'a clean match in front of 1,000: 0.1% of the way to 100 (DB_RATE tuned 0.01 → 0.001, O86)' },
    { input: { db: 70, choices: [true, true, true, true], attendance: 4000, blown: false }, expected: 70.06, note: 'a big crowd counts double (capped at 2)' },
    { input: { db: 70, choices: [true, true, true, true], attendance: 100, blown: false }, expected: 70.015, note: 'a small crowd still counts half' },
    { input: { db: 70, choices: [false, false, false, true], attendance: 1000, blown: false }, expected: 70 + 0.001 * (100 * 4 / 4.6 - 70), note: 'stiff all match but honest at the finish: still ≈ 87% public cooperation' },
    { input: { db: 70, choices: [true, true, true, false], attendance: 1000, blown: true }, expected: 70 + 0.001 * (100 * 0.6 / 4.6 - 70) - 35, note: 'a blown finish: the update, then −35' },
  ],
});

// ---- §6.4 Longevity and injuries --------------------------------------------------------

/** Per-match injury chance: INJ_P × (1 + nights_last_4_weeks/20) × (1.5 − Constitution/100). */
export function injuryChance(nightsLast4: number, constitution: number, c: Constants): number {
  return c.INJ_P * (1 + Math.max(0, nightsLast4) / 20) * (1.5 - clamp(constitution, 0, 100) / 100);
}

/** Injury drop U(4, 16) from a uniform draw. */
export function injuryDrop(u: number): number {
  return 4 + 12 * u;
}

export interface LongevityMatch {
  readonly minutes: number;
  /** Phases in which the opponent competed (working stiff). */
  readonly opponentCompetedPhases: number;
}

export interface LongevityWeekInput {
  readonly longevity: number;
  readonly longevityStart: number;
  readonly ageYears: number;
  readonly physicality: number;
  readonly matches: readonly LongevityMatch[];
  readonly nightsWorked: number;
}

export interface LongevityWeek {
  readonly next: number;
  readonly ageDrift: number;
  readonly wear: number;
  readonly rest: number;
  readonly noise: number;
  readonly ceilingPull: number;
}

/**
 * Weekly Longevity without the injury term (O3): ΔL = −age_drift − wear + rest + SIGMA_L × z − ceiling_pull.
 *   age_drift = AGE_BASE + 0.0015 × max(0, age − 30)^1.5
 *   wear = Σ matches WEAR_PER_NIGHT × (t/15) × (1.2 − 0.4 × Phys/100) + 0.01 per phase the opponent competed
 *   rest = +0.02 if nights worked < 3 (suspension counts as rest)
 *   ceiling_pull = 0.10 × max(0, L − (L_start + 5));  no floor push (§6.4 authoritative)
 */
export function longevityWeek(i: LongevityWeekInput, z: number, c: Constants): LongevityWeek {
  const ageDrift = c.AGE_BASE + c.AGE_ACCEL * Math.pow(Math.max(0, i.ageYears - c.AGE_ACCEL_FROM), 1.5);
  const phys = clamp(i.physicality, 0, 100) / 100;
  const wear = i.matches.reduce((s, m) => s + c.WEAR_PER_NIGHT * (m.minutes / 15) * (1.2 - 0.4 * phys) + 0.01 * m.opponentCompetedPhases, 0);
  const rest = i.nightsWorked < 3 ? 0.02 : 0;
  const noise = c.SIGMA_L * z;
  const ceilingPull = 0.1 * Math.max(0, i.longevity - (i.longevityStart + 5));
  const next = clamp(i.longevity - ageDrift - wear + rest + noise - ceilingPull, 0, 100);
  return { next, ageDrift, wear, rest, noise, ceilingPull };
}

const lw = (p: Partial<LongevityWeekInput>): LongevityWeekInput => ({ longevity: 60, longevityStart: 60, ageYears: 25, physicality: 50, matches: [], nightsWorked: 0, ...p });
const five15 = Array.from({ length: 5 }, () => ({ minutes: 15, opponentCompetedPhases: 0 }));

export const longevityEntry = defineEntry<{ input: LongevityWeekInput }, number>({
  id: 'dev.longevity',
  specSection: '6.4',
  description: 'Weekly career wear: age, matches worked (longer, stiffer and with less Physicality wear more), rest, noise and a soft ceiling; injuries are charged separately on the night.',
  formulaText: [
    'ΔL = −age_drift − wear + rest + SIGMA_L × N(0,1) − ceiling_pull  (no injury term: injuries are charged on the night, O3; no floor push)',
    'age_drift = AGE_BASE + AGE_ACCEL × max(0, age − AGE_ACCEL_FROM)^1.5 [spec 0.0015 and 30; override O101];  wear = Σ WEAR_PER_NIGHT × (t/15) × (1.2 − 0.4 × Phys/100) + 0.01 per phase the opponent competed',
    'rest = +0.02 if nights worked < 3 (suspension counts as rest);  ceiling_pull = 0.10 × max(0, L − (L_start + 5))',
    'injury per match (rolled on the night): P = INJ_P × (1 + nights_last_4_weeks/20) × (1.5 − Constitution/100); drop U(4, 16)',
    'retire when L < 100/15 (F−), effective next week  [override O11]',
  ].join('\n'),
  constants: ['AGE_BASE', 'AGE_ACCEL', 'AGE_ACCEL_FROM', 'WEAR_PER_NIGHT', 'INJ_P', 'SIGMA_L'],
  compute: ({ input }, c: Constants, rng?: RngSource) => {
    if (!rng) throw new Error('dev.longevity needs an RNG stream');
    return longevityWeek(input, rng.normal(), c).next;
  },
  boundaryCases: [
    { input: { input: lw({}) }, rng: { normals: [0] }, expected: 60 - 0.008 + 0.02, note: 'age 25, idle week: −0.008 age, +0.02 rest' },
    { input: { input: lw({ matches: five15, nightsWorked: 5 }) }, rng: { normals: [0] }, expected: 60 - 0.008 - 5 * 0.0008, note: 'a full 15-minute week at Physicality 50: wear 0.004 (WEAR_PER_NIGHT tuned to 0.0008, O101)' },
    { input: { input: lw({ ageYears: 40, nightsWorked: 5 }) }, rng: { normals: [0] }, expected: 60 - (0.008 + 0.0009 * Math.pow(8, 1.5)), note: 'age 40: drift 0.008 + 0.0009 × (40 − 32)^1.5 ≈ 0.028 (AGE_ACCEL tuned to 0.0009 from age 32, O101)' },
    { input: { input: lw({ matches: [{ minutes: 15, opponentCompetedPhases: 2 }], nightsWorked: 3 }) }, rng: { normals: [0] }, expected: 60 - 0.008 - 0.0008 - 0.02, note: 'an opponent who competed in two phases: +0.02 wear' },
    { input: { input: lw({ longevity: 70, longevityStart: 60, nightsWorked: 5 }) }, rng: { normals: [0] }, expected: 70 - 0.008 - 0.5, note: '5 above the soft ceiling (65): pulled down 0.5' },
    { input: { input: lw({ longevity: 0.001, nightsWorked: 5 }) }, rng: { normals: [-3] }, expected: 0, note: 'clamped at 0' },
  ],
});

export const injuryEntry = defineEntry<{ nightsLast4: number; constitution: number }, number>({
  id: 'dev.injury_chance',
  specSection: '6.4',
  description: 'The chance of an injury in one match: higher for a busy schedule and a weak constitution.',
  formulaText: 'P = INJ_P × (1 + nights_last_4_weeks/20) × (1.5 − Constitution/100);  nights from the previous four completed weeks [override O50];  drop U(4, 16)',
  constants: ['INJ_P'],
  compute: ({ nightsLast4, constitution }, c: Constants) => injuryChance(nightsLast4, constitution, c),
  boundaryCases: [
    { input: { nightsLast4: 20, constitution: 50 }, expected: 0.0005, note: 'a full schedule, average Constitution: 0.05% a match (≈ 0.13 injuries a year; INJ_P tuned to 0.00025, O84)' },
    { input: { nightsLast4: 0, constitution: 100 }, expected: 0.000125, note: 'rested and durable: a quarter of that' },
    { input: { nightsLast4: 20, constitution: 0 }, expected: 0.00075, note: 'fragile: 1.5× the base' },
  ],
});

// ---- §6.5 Star Power ------------------------------------------------------------------------

/** gain_i = perf_i × (attendance/1000) × w_pos × (1 + 0.5 × (Heat − 1)). */
export function starPowerGain(perf: number, attendance: number, wPos: number, heat: number): number {
  return Math.max(0, perf) * (attendance / 1000) * wPos * (1 + 0.5 * (heat - 1));
}

/** Star Power transfer factor of a finish (§4.8): clean 1.0 · dirty 0.5 · DQ 0.2 · no contest 0. */
export function transferFactor(f: FinishType | 'no_contest'): number {
  return f === 'clean' ? 1 : f === 'dirty' ? 0.5 : f === 'dq' ? 0.2 : 0;
}

/**
 * Win/loss transfer: u = clamp(1 + (S_loser − S_winner)/(S_loser + S_winner + 1), 0.5, 2.0);
 * T = TAU × finish_transfer_factor × u × S_loser  (TAU_LOOP on the loop, TAU_BIG at big shows and the tentpole).
 */
export function starPowerTransfer(sWinner: number, sLoser: number, finish: FinishType | 'no_contest', kind: CardKind, c: Constants): number {
  const u = clamp(1 + (sLoser - sWinner) / (sLoser + sWinner + 1), 0.5, 2);
  return (kind === 'loop' ? c.TAU_LOOP : c.TAU_BIG) * transferFactor(finish) * u * Math.max(0, sLoser);
}

/** Segment exposure (§4.11): 0.3 × (Persona/100) × framing_mult × attendance/1000 × w_pos. */
export function segmentExposure(persona: number, framing: number, attendance: number, wPos: number): number {
  return 0.3 * (clamp(persona, 0, 100) / 100) * (0.8 + 0.4 * clamp(framing, 0, 100) / 100) * (attendance / 1000) * wPos;
}

export const starPowerEntry = defineEntry<{ perf: number; attendance: number; wPos: number; heat: number; sWinner: number; sLoser: number; finish: FinishType | 'no_contest'; kind: CardKind }, { gain: number; transfer: number }>({
  id: 'dev.star_power',
  specSection: '6.5',
  description: 'Star Power reflects performance, crowd and result. Drafts with walk-v1 reward upsets, protect good losses and remember hot and cold nights.',
  formulaText: [
    'per match: gain_i = perf_i × (attendance/1000) × w_pos × (1 + 0.5 × (Heat − 1))',
    'decisive result: u = clamp(1 + (S_loser − S_winner)/(S_loser + S_winner + 1), 0.5, 2.0);  T = TAU × finish_factor × u × S_loser',
    'S_winner += gain + T + WIN_BONUS × gain;  S_loser += gain − T;  TAU_LOOP on the loop, TAU_BIG at big shows;  finish factor clean 1 · dirty 0.5 · DQ 0.2',
    'computed from start-of-week Star Power and applied at end of week [override O6];  weekly S ← S × 0.995;  S ≥ 0',
    'walk-v1: the winner scales T by surprise and forecast error and earns WALK_UPSET_SHARE of a positive gap, scaled by the finish and the beaten wrestler’s share of the leader’s power to WALK_UPSET_BILLING. The loser pays the base transfer times the loss share. Only the winner earns the sweep and blowoff lifts.',
    'crowd_reaction by show, match and wrestler: multiply performance gain and its win bonus. A big night also closes WALK_BIG_SHARE of the remaining gap to #1, a cold night costs WALK_COLD_SHARE of own power.',
    'the crowd responds to grades, slot, local memory, result, move, stars against forecast, freshness, age and a fading mark. Weekly S ← S × (1 − WALK_DECAY).',
    'segment exposure: 0.3 × (Persona/100) × framing_mult × attendance/1000 × w_pos  [w_pos of his match that night, override O51]',
  ].join('\n'),
  constants: [
    'TAU_LOOP', 'TAU_BIG', 'WIN_BONUS',
    'WALK_AGE', 'WALK_BAD_LOSS', 'WALK_BIG_RATE', 'WALK_BIG_SHARE', 'WALK_CENTRE', 'WALK_CLASSIC',
    'WALK_COLD_RATE', 'WALK_COLD_SHARE', 'WALK_COLD_WEIGHT', 'WALK_DECAY', 'WALK_FEATURE', 'WALK_FORECAST',
    'WALK_FRESH', 'WALK_GOOD_LOSS', 'WALK_GOOD_PERF', 'WALK_GRADE', 'WALK_HOME', 'WALK_MARK',
    'WALK_MARK_WEEKS', 'WALK_MEMORY', 'WALK_MOVE', 'WALK_PERF_GAP', 'WALK_RUN', 'WALK_SHORT',
    'WALK_SLIDE', 'WALK_STALE', 'WALK_STALE_NIGHTS', 'WALK_SWING', 'WALK_UPSET', 'WALK_UPSET_BILLING', 'WALK_UPSET_SHARE', 'WALK_WEAK', 'WALK_WIN',
    'WALK_WIN_GAP', 'WALK_WIN_QUALITY',
  ],
  compute: (i, c: Constants) => ({ gain: starPowerGain(i.perf, i.attendance, i.wPos, i.heat), transfer: starPowerTransfer(i.sWinner, i.sLoser, i.finish, i.kind, c) }),
  boundaryCases: [
    { input: { perf: 0.5, attendance: 2000, wPos: 1, heat: 1, sWinner: 10, sLoser: 10, finish: 'clean', kind: 'loop' }, expected: { gain: 1, transfer: 0.03 }, note: 'main event before 2,000: gain 1.0; equal stars, clean: T = 0.003 × 10' },
    { input: { perf: 0.5, attendance: 2000, wPos: 1, heat: 3, sWinner: 10, sLoser: 10, finish: 'clean', kind: 'big' }, expected: { gain: 2, transfer: 0.15 }, note: 'a hot feud (Heat 3) doubles the gain; a big show transfers 5×' },
    { input: { perf: 0.5, attendance: 2000, wPos: 1, heat: 1, sWinner: 0, sLoser: 40, finish: 'clean', kind: 'loop' }, expected: (o) => Math.abs(o.transfer - 0.003 * (1 + 40 / 41) * 40) < 1e-12, note: 'an upset: an unknown beats a star (u ≈ 1.98)' },
    { input: { perf: 0.5, attendance: 2000, wPos: 1, heat: 1, sWinner: 40, sLoser: 0, finish: 'clean', kind: 'loop' }, expected: (o) => o.transfer === 0, note: 'beating someone with no Star Power takes nothing' },
    { input: { perf: 0.5, attendance: 2000, wPos: 1, heat: 1, sWinner: 10, sLoser: 10, finish: 'dq', kind: 'loop' }, expected: (o) => Math.abs(o.transfer - 0.006) < 1e-12, note: 'a DQ protects the loser (factor 0.2)' },
    { input: { perf: 0.5, attendance: 2000, wPos: 1, heat: 1, sWinner: 10, sLoser: 10, finish: 'no_contest', kind: 'loop' }, expected: (o) => o.transfer === 0, note: 'no contest: no transfer' },
  ],
});

// ---- §6.6 Promoter Loyalty ---------------------------------------------------------------------

export interface LoyaltyWeekInput {
  readonly promoterLoyalty: number;
  /** The Loyalty trait it reverts toward. */
  readonly loyalty: number;
  /** This week's pay rank among the roster, 0 (lowest) to 1 (highest). */
  readonly payRank: number;
  /** Mean card position this week, −1 (opener) to +1 (main event) (O12); null if he didn't work. */
  readonly cardPosition: number | null;
  /** Not booked this week (and not suspended). */
  readonly unbooked: boolean;
  readonly ownerLockerRoomLeadership: number;
  /** Economy 1 (D157): the pull from being underpaid (`underpayPull`), in place of the pay-rank term; absent in a legacy world. */
  readonly payPull?: number;
}

/**
 * Weekly: + 0.05 × (pay_rank − 0.5) + 0.03 × card_position − 0.3 × [unbooked] + 0.02 × (LRL_owner − 50)/50
 * + 0.01 × (Loyalty − PL) (reversion) + 0.3 × z;  clamp [0, 100].
 */
export function promoterLoyaltyWeek(i: LoyaltyWeekInput, z: number): number {
  const pay = i.payPull === undefined ? 0.05 * (i.payRank - 0.5) : -i.payPull;
  const d = pay + 0.03 * (i.cardPosition ?? 0) - (i.unbooked ? 0.3 : 0) + 0.02 * ((i.ownerLockerRoomLeadership - 50) / 50) + 0.01 * (i.loyalty - i.promoterLoyalty) + 0.3 * z;
  return clamp(i.promoterLoyalty + d, 0, 100);
}

const pl = (p: Partial<LoyaltyWeekInput>): LoyaltyWeekInput => ({ promoterLoyalty: 50, loyalty: 50, payRank: 0.5, cardPosition: 0, unbooked: false, ownerLockerRoomLeadership: 50, ...p });

export const loyaltyEntry = defineEntry<LoyaltyWeekInput, number>({
  id: 'dev.promoter_loyalty',
  specSection: '6.6',
  description: 'Loyalty to the promoter drifts up with good pay, high card spots and a strong locker-room leader, down when left off the card, and reverts toward his Loyalty trait.',
  formulaText: [
    'weekly: +0.05 × (pay_rank_percentile − 0.5) + 0.03 × (avg card position, −1 opener … +1 main [O12]) − 0.3 × [not booked, excluding suspension] + 0.02 × (LRL_owner − 50)/50',
    'reversion toward the Loyalty trait at 1%/week; σ = 0.3;  pay rank = this week\'s pay (payoffs + retainer) among the roster [override O52]',
  ].join('\n'),
  constants: [],
  compute: (i, _c: Constants, rng?: RngSource) => {
    if (!rng) throw new Error('dev.promoter_loyalty needs an RNG stream');
    return promoterLoyaltyWeek(i, rng.normal());
  },
  boundaryCases: [
    { input: pl({}), rng: { normals: [0] }, expected: 50, note: 'average in every way: unchanged' },
    { input: pl({ payRank: 1, cardPosition: 1 }), rng: { normals: [0] }, expected: 50.055, note: 'top pay and the main event: +0.025 + 0.03' },
    { input: pl({ cardPosition: null, unbooked: true }), rng: { normals: [0] }, expected: 49.7, note: 'left off the card: −0.3' },
    { input: pl({ promoterLoyalty: 80, loyalty: 30 }), rng: { normals: [0] }, expected: 79.5, note: 'reverts 1% of the gap toward his Loyalty trait' },
    { input: pl({ ownerLockerRoomLeadership: 100 }), rng: { normals: [1] }, expected: 50.32, note: 'a great locker-room leader +0.02; σ = 0.3' },
  ],
});

// ---- §6.7 Organization Prestige ------------------------------------------------------------------

/** OP ← OP × (1 − 0.003) + 0.002 × attendance_week × (avg_stars_week / 2.5) × max(0, 1 + buzz_avg); OP ≥ 0. */
export function prestigeWeek(op: number, attendanceWeek: number, avgStarsWeek: number, buzzAvg: number): number {
  return Math.max(0, op * (1 - 0.003) + 0.002 * attendanceWeek * (avgStarsWeek / 2.5) * Math.max(0, 1 + buzzAvg));
}

export const prestigeEntry = defineEntry<{ op: number; attendance: number; avgStars: number; buzzAvg: number }, number>({
  id: 'dev.org_prestige',
  specSection: '6.7',
  description: 'Organization Prestige accumulates from the week\'s crowds and match quality, lifted by buzz, and decays slowly.',
  formulaText: [
    'OP ← OP × (1 − 0.003) + 0.002 × attendance_week × (avg_stars_week / 2.5) × max(0, 1 + buzz_avg);  OP ≥ 0',
    'attendance_week = all the week\'s shows; avg_stars_week = all the week\'s rated matches; buzz_avg = mean of the towns\' updated buzz  [override O53]',
  ].join('\n'),
  constants: [],
  compute: ({ op, attendance, avgStars, buzzAvg }, _c: Constants) => prestigeWeek(op, attendance, avgStars, buzzAvg),
  boundaryCases: [
    { input: { op: 0, attendance: 6000, avgStars: 2.5, buzzAvg: 0 }, expected: 12, note: 'a 6,000-fan week of 2.5★ matches: +12' },
    { input: { op: 1000, attendance: 0, avgStars: 0, buzzAvg: 0 }, expected: 997, note: 'an empty week: decays 0.3%' },
    { input: { op: 0, attendance: 6000, avgStars: 2.5, buzzAvg: -1 }, expected: 0, note: 'buzz at −1 earns nothing' },
    { input: { op: 0, attendance: 6000, avgStars: 5, buzzAvg: 0.5 }, expected: 36, note: '5★ week with buzz +0.5: × 2 × 1.5' },
  ],
});

export { standingInput };
