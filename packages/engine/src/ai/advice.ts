import type { Constants } from '@payoff/constants';
import type { Incident, RefusalSituation } from './backstage';
import type { RecoveryPlan, RefusalResponse } from '../sim/refusal';

/**
 * The booker's advice to a player owner (D114, D115): an attributed opinion with a reason, built only from what the office
 * knows: the wrestler's public reliability band (O89), the stakes, the cost against the gate, what outside offices said
 * and what the booker found. It never reads hidden values, so it can't give them away.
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
/** A finding is worth waiting a week for only from a booker at least this accurate (D115). */
const USEFUL_FINDING = 0.7;

export function bookerRefusalAdvice(s: RefusalSituation, _c: Constants): RefusalAdvice {
  const band = s.reliability;
  if (s.payoffCost <= CHEAP_PAYOFF_SHARE * s.expectedGate) return { suggests: 'pay', reason: 'Pay him. It\'s small money next to what this card draws, and it ends the argument.' };
  if (s.cardKind === 'tentpole' && band !== 'reliable') return { suggests: 'change_finish', reason: 'Not at the tentpole. Change the finish; we can\'t have him cross us in front of a full house.' };
  if (band === 'trouble') return { suggests: 'change_finish', reason: 'His record says he means it. I\'d change the finish rather than find out in the ring.' };
  if (band === 'reliable') return { suggests: 'call_bluff', reason: 'He\'s always done business before. I\'d call his bluff.' };
  return { suggests: 'threaten', reason: 'He\'s had his moments. Lean on him; he\'ll fold if you push.' };
}

/**
 * What the office's sources say about the offenders: each is a vote, for (+1) or against (−1) his having done it on
 * purpose. The record counts as a source (trouble against, reliable for); an outside account and the booker's finding are
 * the others. The booker's finding is weighed by how far the owner trusts his judgment.
 */
function evidence(i: Incident): { against: string[]; forHim: string[]; net: number } {
  const against: string[] = [], forHim: string[] = [];
  for (const id of i.offenders) {
    if (i.reliability[id] === 'trouble') against.push('his record');
    if (i.reliability[id] === 'reliable') forHim.push('his record');
    if (i.accounts[id] === 'unreliable') against.push('the other office');
    if (i.accounts[id] === 'reliable') forHim.push('the other office');
    if (i.findings[id] === 'unreliable') against.push('what I found');
    if (i.findings[id] === 'reliable') forHim.push('what I found');
  }
  const findingWeight = i.bookerAccuracy >= USEFUL_FINDING ? 1.5 : 0.5;
  const weigh = (list: string[]) => list.reduce((a, x) => a + (x === 'what I found' ? findingWeight : 1), 0);
  return { against, forHim, net: weigh(forHim) - weigh(against) };
}

const listed = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

export function bookerRecoveryAdvice(i: Incident): RecoveryAdvice {
  const none: RecoveryPlan = { storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false };
  const bigTown = i.townPopulation >= i.loopMedianPopulation;
  if (i.offenders.length === 0) return { plan: { ...none, makeItRight: true }, reason: 'There\'s nobody left to punish. Square things with the town so they come back.' };
  const { against, forHim, net } = evidence(i);
  const disagree = against.length > 0 && forHim.length > 0;
  const split = disagree ? `${listed(against)} say${against.length === 1 && against[0] !== 'what I found' ? 's' : ''} he did it on purpose; ${listed(forHim)} say${forHim.length === 1 && forHim[0] !== 'what I found' ? 's' : ''} otherwise. ` : '';
  // Wait for a finding only when the evidence is unresolved, a finding could change the answer, and it's worth having.
  if (i.legal.verify && Object.keys(i.findings).length === 0 && Math.abs(net) < 1.5 && disagree && i.bookerAccuracy >= USEFUL_FINDING) {
    return { plan: { ...none, verify: true }, reason: `${split}Let me look into it before you decide; I'll know by next week, and it changes what I'd do.` };
  }
  if (net < 0 && i.legal.suspendWeeks) {
    const sure = !disagree && against.length >= 2;
    const weeks = Math.min(i.legal.suspendWeeks[1], Math.max(i.legal.suspendWeeks[0], sure ? 6 : 4));
    return { plan: { ...none, suspendWeeks: weeks, makeItRight: bigTown }, reason: `${split || (sure ? `${listed(against)} all point the same way. ` : `${listed(against)} says he did it on purpose. `)}Sit him down for ${weeks} weeks${bigTown ? ', and make it right with the town; it\'s too big to lose' : ''}.` };
  }
  if (net > 0 && i.legal.storyAngle) return { plan: { ...none, storyAngle: true }, reason: `${split}It looks like a one-off. We can sell it as part of the feud and make money on it.` };
  return { plan: { ...none, makeItRight: true }, reason: `${split}${disagree ? 'I can\'t call it either way. ' : 'It looks like a one-off. '}Square things with the town and move on.` };
}

/** How far the owner can trust his booker's findings, in words rather than the number (D114). */
export function bookerTrustLabel(accuracy: number): string {
  return accuracy >= 0.85 ? 'he\'s usually right about these things' : accuracy >= 0.7 ? 'he\'s right more often than not' : 'his read on people is hit and miss';
}
