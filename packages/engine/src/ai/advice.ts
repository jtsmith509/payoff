import type { Constants } from '@payoff/constants';
import { reliabilityBand, type Incident, type RefusalSituation } from './backstage';
import type { RecoveryPlan, RefusalResponse } from '../sim/refusal';

/**
 * The booker's advice to a player owner (D114): an attributed opinion with a reason, built only from what the office
 * knows: the wrestler's public reliability band (O89, not the number behind it), the stakes, the cost against the gate,
 * what outside offices said and what the booker found. It never reads hidden values, so it can't give them away.
 */
export interface RefusalAdvice {
  readonly suggests: RefusalResponse;
  readonly reason: string;
}

export interface RecoveryAdvice {
  readonly plan: RecoveryPlan;
  readonly reason: string;
}

/** Paying him is cheap when it costs at most this share of what the card should draw. */
const CHEAP_PAYOFF_SHARE = 0.1;

export function bookerRefusalAdvice(s: RefusalSituation, c: Constants): RefusalAdvice {
  const band = reliabilityBand(s.doBusiness, c);
  if (s.payoffCost <= CHEAP_PAYOFF_SHARE * s.expectedGate) return { suggests: 'pay', reason: 'Pay him. It\'s small money next to what this card draws, and it ends the argument.' };
  if (s.cardKind === 'tentpole' && band !== 'reliable') return { suggests: 'change_finish', reason: 'Not at the tentpole. Change the finish; we can\'t have him cross us in front of a full house.' };
  if (band === 'trouble') return { suggests: 'change_finish', reason: 'His record says he means it. I\'d change the finish rather than find out in the ring.' };
  if (band === 'reliable') return { suggests: 'call_bluff', reason: 'He\'s always done business before. I\'d call his bluff.' };
  return { suggests: 'threaten', reason: 'He\'s had his moments. Lean on him; he\'ll fold if you push.' };
}

export function bookerRecoveryAdvice(i: Incident): RecoveryAdvice {
  const none: RecoveryPlan = { storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false };
  const bigTown = i.townPopulation >= i.loopMedianPopulation;
  if (i.offenders.length === 0) return { plan: { ...none, makeItRight: true }, reason: 'There\'s nobody left to punish. Square things with the town so they come back.' };
  const said = Object.values(i.accounts), found = Object.values(i.findings);
  if (i.legal.verify && found.length === 0 && said.length > 0) return { plan: { ...none, verify: true }, reason: 'Another office has an opinion about him. Let me look into it before you decide; I\'ll know by next week.' };
  const bad = i.offenders.some((id) => i.reliability[id] === 'trouble') || said.includes('unreliable') || found.includes('unreliable');
  if (bad && i.legal.suspendWeeks) {
    return { plan: { ...none, suspendWeeks: Math.min(i.legal.suspendWeeks[1], Math.max(i.legal.suspendWeeks[0], 4)), makeItRight: bigTown }, reason: `Everything says he did it on purpose. Sit him down for a month${bigTown ? ' and make it right with the town; it\'s too big to lose' : ''}.` };
  }
  if (i.legal.storyAngle) return { plan: { ...none, storyAngle: true }, reason: 'It looks like a one-off. We can sell it as part of the feud and make money on it.' };
  return { plan: { ...none, makeItRight: true }, reason: 'It looks like a one-off. Square things with the town and move on.' };
}

/** How far the owner can trust his booker's findings, in words rather than the number (D114). */
export function bookerTrustLabel(accuracy: number): string {
  return accuracy >= 0.85 ? 'he\'s usually right about these things' : accuracy >= 0.7 ? 'he\'s right more often than not' : 'his read on people is hit and miss';
}
