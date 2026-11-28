import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import { clamp } from '../core/numeric';
import type { Phase } from '../sim/phases';

/**
 * The wrestler's cooperation choice per phase (spec §4.4; ai.wrestler §7.4). Uses
 * only his own state: Ego, Promoter Loyalty, his Affinity toward and private
 * memory of the opponent, and the booker's locker-room pressure.
 *
 *   p̂ = C_i←j;  temptation = (Ego/50) × [p̂ × 0.25 + (1 − p̂) × 0.15] / 0.25
 *   logit P(C) = BETA_0 + PHASE_BIAS_k + W_EGO × (50 − Ego)/50 + W_AFF × (A_i←j − 50)/50
 *              + W_MEM × (C_i←j − 0.5) × 2 + W_PL × (PL − 50)/50 + W_LRM × (LRM − 50)/50 − W_TEMPT × temptation
 */
export interface CoopInput {
  readonly phase: Phase;
  readonly ego: number;
  /** A_i←j, 0–100. */
  readonly affinity: number;
  /** C_i←j, 0–1. */
  readonly memory: number;
  readonly promoterLoyalty: number;
  /** Booker's Locker Room Mgmt. */
  readonly lockerRoomMgmt: number;
}

export function phaseBias(phase: Phase, c: Constants): number {
  switch (phase) {
    case 'opening': return c.COOP_PHASE_BIAS_OPENING;
    case 'heat': return c.COOP_PHASE_BIAS_HEAT;
    case 'comeback': return c.COOP_PHASE_BIAS_COMEBACK;
    case 'finish': return c.COOP_PHASE_BIAS_FINISH;
  }
}

export function coopLogit(i: CoopInput, c: Constants): number {
  const p = clamp(i.memory, 0, 1);
  const temptation = (clamp(i.ego, 0, 100) / 50) * ((p * 0.25 + (1 - p) * 0.15) / 0.25);
  return (
    c.COOP_BETA_0 +
    phaseBias(i.phase, c) +
    c.COOP_W_EGO * ((50 - i.ego) / 50) +
    c.COOP_W_AFFINITY * ((i.affinity - 50) / 50) +
    c.COOP_W_MEMORY * ((p - 0.5) * 2) +
    c.COOP_W_LOYALTY * ((i.promoterLoyalty - 50) / 50) +
    c.COOP_W_LOCKER_ROOM * ((i.lockerRoomMgmt - 50) / 50) -
    c.COOP_W_TEMPTATION * temptation
  );
}

export function coopProbability(i: CoopInput, c: Constants): number {
  return 1 / (1 + Math.exp(-coopLogit(i, c)));
}

const avg = (phase: Phase): CoopInput => ({ phase, ego: 50, affinity: 50, memory: 0.7, promoterLoyalty: 50, lockerRoomMgmt: 50 });

export const cooperationEntry = defineEntry<CoopInput, number>({
  id: 'match.cooperation',
  specSection: '4.4',
  description: 'The chance a wrestler cooperates in a phase: higher with low Ego, liking and trusting his opponent, loyalty and a strong locker room; lower with temptation; near-certain at the finish.',
  formulaText: [
    'p̂ = C_i←j;  temptation = (Ego_i/50) × [p̂ × 0.25 + (1 − p̂) × 0.15] / 0.25',
    'logit P(C) = COOP_BETA_0 + PHASE_BIAS_k + COOP_W_EGO × (50 − Ego)/50 + COOP_W_AFFINITY × (A_i←j − 50)/50 + COOP_W_MEMORY × (C_i←j − 0.5) × 2',
    '           + COOP_W_LOYALTY × (PL_i − 50)/50 + COOP_W_LOCKER_ROOM × (LRM_booker − 50)/50 − COOP_W_TEMPTATION × temptation',
    'PHASE_BIAS: opening, heat, comeback, finish (the finish bias makes an unannounced double-cross extremely rare)',
  ].join('\n'),
  constants: ['COOP_BETA_0', 'COOP_PHASE_BIAS_OPENING', 'COOP_PHASE_BIAS_HEAT', 'COOP_PHASE_BIAS_COMEBACK', 'COOP_PHASE_BIAS_FINISH', 'COOP_W_EGO', 'COOP_W_AFFINITY', 'COOP_W_MEMORY', 'COOP_W_LOYALTY', 'COOP_W_LOCKER_ROOM', 'COOP_W_TEMPTATION'],
  compute: coopProbability,
  boundaryCases: [
    // Average wrestler, trusting at 0.7: temptation = 1 × (0.175 + 0.045)/0.25 = 0.88; logit = 1.5 + 0.6 − 0.88 = 1.22 (+ phase bias).
    { input: avg('opening'), expected: 1 / (1 + Math.exp(-1.22)), note: 'average wrestler in the opening: logit 1.22 → P(C) ≈ 0.77' },
    { input: avg('heat'), expected: 1 / (1 + Math.exp(-1.52)), note: 'heat phase bias +0.3' },
    { input: avg('finish'), expected: (p) => p > 0.99999, note: 'the finish: logit 11.72 → an unannounced double-cross ≈ 1 in 120,000' },
    { input: { phase: 'opening', ego: 90, affinity: 20, memory: 0.2, promoterLoyalty: 30, lockerRoomMgmt: 50 }, expected: (p) => p < 0.1, note: 'a vain, resentful, distrustful, disloyal wrestler mostly competes' },
    { input: { phase: 'opening', ego: 10, affinity: 80, memory: 1, promoterLoyalty: 80, lockerRoomMgmt: 80 }, expected: (p) => p > 0.99, note: 'a humble, friendly, trusting, loyal wrestler cooperates' },
  ],
});
