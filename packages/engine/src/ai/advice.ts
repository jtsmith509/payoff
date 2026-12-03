import type { Constants } from '@payoff/constants';
import { reliabilityBelief, type Incident, type RefusalSituation } from './backstage';
import type { RecoveryPlan, RefusalResponse } from '../sim/refusal';
import { pronouns, type Division } from '../model/types';

/**
 * The booker's advice to a player owner (D114, I111, I114): an attributed opinion with a reason, built only from what the
 * office knows: the wrestler's public reliability band (O89), the stakes, the cost against the gate, what outside offices
 * said and what the booker found. It never reads hidden values, so it can't give them away. Its words stay
 * probabilistic: a record and a phone call make intent more or less likely; they don't prove it.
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
/** Below this belief that he's reliable, the booker would sit him down; above `TRUST`, he'd let it go. */
const DOUBT = 0.4, TRUST = 0.6;

export function bookerRefusalAdvice(s: RefusalSituation, _c: Constants, division?: Division): RefusalAdvice {
  const band = s.reliability;
  const p = pronouns(division); // the refuser's words (backlog 34): the men's read as they always have
  if (s.payoffCost <= CHEAP_PAYOFF_SHARE * s.expectedGate) return { suggests: 'pay', reason: `Pay ${p.him}. It's small money next to what this card draws, and it almost always settles it.` };
  if (s.cardKind === 'tentpole' && band !== 'reliable') return { suggests: 'change_finish', reason: `Not at the tentpole. Change the finish; we can't risk ${p.him} crossing us in front of a full house.` };
  if (band === 'trouble') return { suggests: 'change_finish', reason: `${p.His} record says ${p.he} may well mean it. I'd change the finish rather than find out in the ring.` };
  if (band === 'reliable') return { suggests: 'call_bluff', reason: `${p.He}'s always done business before. I'd call ${p.his} bluff.` };
  return { suggests: 'threaten', reason: `${p.He}'s had ${p.his} moments. Lean on ${p.him}; ${p.he}'ll likely fold if you push.` };
}

/** What each source says about one offender: for him (reliable) or against him. */
function sources(i: Incident, o: string, his: string): { forHim: string[]; against: string[] } {
  const forHim: string[] = [], against: string[] = [];
  const add = (side: 'reliable' | 'unreliable' | 'trouble' | 'doubts' | undefined, label: string) => {
    if (side === 'reliable') forHim.push(label);
    else if (side === 'unreliable' || side === 'trouble') against.push(label);
  };
  add(i.reliability[o], `${his} record`);
  add(i.accounts[o], 'the other office');
  add(i.findings[o], 'what I found');
  return { forHim, against };
}

const listed = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const verb = (xs: string[]) => (xs.length === 1 && xs[0] !== 'what I found' ? 'points' : 'point');

/** What the booker would do, given each offender's belief that he's reliable. Discipline falls on every offender (I116). */
type Action = 'suspend' | 'story' | 'town';
function actionFor(beliefs: readonly number[], i: Incident): Action {
  if (i.legal.suspendWeeks && beliefs.length > 0 && beliefs.every((b) => b < DOUBT)) return 'suspend';
  if (i.legal.storyAngle && beliefs.every((b) => b > TRUST)) return 'story';
  return 'town';
}

/**
 * The booker's advice on a broken finish (I114, I116). Evidence is weighed per offender, but a suspension or a firing
 * falls on every offender of the incident, so he recommends discipline only when the evidence points to deliberate
 * trouble for all of them. In a mixed case he recommends the town remedy and says whose evidence differs. He suggests
 * looking into it only when a finding could change what he'd recommend.
 */
export function bookerRecoveryAdvice(i: Incident, c: Constants, nameOf: (id: string) => string = (id) => id, divisionOf: (id: string) => Division | undefined = () => undefined): RecoveryAdvice {
  const none: RecoveryPlan = { storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false };
  const bigTown = i.townPopulation >= i.loopMedianPopulation;
  if (i.offenders.length === 0) return { plan: { ...none, makeItRight: true }, reason: 'There\'s nobody left to answer for it. Square things with the town so they come back.' };
  const many = i.offenders.length > 1;
  // Per offender: the owner's belief that he's reliable, from his record and each report weighed by its source (O95).
  const per = i.offenders.map((o) => ({ o, belief: reliabilityBelief(o, i, c), ...sources(i, o, pronouns(divisionOf(o)).his) }));
  const one = pronouns(divisionOf(i.offenders[0]!)); // the lone offender's words, when there is one (backlog 34)
  const conflicted = per.filter((x) => x.forHim.length > 0 && x.against.length > 0);
  const on = (o: string) => (many ? `On ${nameOf(o)}` : `On ${one.him}`);
  const split = conflicted.map((x) => `${on(x.o)}, ${listed(x.against)} ${verb(x.against)} to it being deliberate; ${listed(x.forHim)} ${verb(x.forHim)} the other way. `).join('');
  const action = actionFor(per.map((x) => x.belief), i);
  // Wait for a finding only when one could change the recommendation: for some offender with no finding yet, a
  // "reliable" finding and an "unreliable" one would lead to different actions.
  if (i.legal.verify) {
    const withFinding = (o: string, f: 'reliable' | 'unreliable') => actionFor(per.map((x) => (x.o === o ? reliabilityBelief(o, { ...i, findings: { ...i.findings, [o]: f } }, c) : x.belief)), i);
    const decisive = per.some((x) => i.findings[x.o] === undefined && withFinding(x.o, 'reliable') !== withFinding(x.o, 'unreliable'));
    if (decisive) return { plan: { ...none, verify: true }, reason: `${split}It could go either way. Let me look into it before you decide; I'll know by next week, and it would change what I'd do.` };
  }
  if (action === 'suspend') {
    const sure = per.every((x) => x.belief < 0.2);
    const weeks = Math.min(i.legal.suspendWeeks![1], Math.max(i.legal.suspendWeeks![0], sure ? 6 : 4));
    const who = many ? 'them all' : one.him;
    return { plan: { ...none, suspendWeeks: weeks, makeItRight: bigTown }, reason: `${split}${sure ? `Everything we have makes it likely ${many ? 'they' : one.he} did it on purpose. ` : 'On balance, it looks deliberate. '}Sit ${who} down for ${weeks} weeks${bigTown ? ', and make it right with the town; it\'s too big to lose' : ''}.` };
  }
  if (action === 'story') return { plan: { ...none, storyAngle: true }, reason: `${split}It most likely was a one-off. We can sell it as part of the feud and make money on it.` };
  // Mixed: some look deliberate and some don't; a suspension would sit them all down (I116).
  const doubtful = per.filter((x) => x.belief < DOUBT), trusted = per.filter((x) => x.belief >= DOUBT);
  const mixed = many && doubtful.length > 0 && trusted.length > 0 && i.legal.suspendWeeks
    ? `The evidence points to ${listed(doubtful.map((x) => nameOf(x.o)))} doing it on purpose, but not ${listed(trusted.map((x) => nameOf(x.o)))}, and a suspension would sit them all down. `
    : '';
  return { plan: { ...none, makeItRight: true }, reason: `${split}${mixed}${mixed ? '' : conflicted.length ? 'I can\'t call it either way. ' : 'It most likely was a one-off. '}Square things with the town and move on.` };
}

/** How far the owner can trust his booker's findings, in words rather than the number (D114). */
export function bookerTrustLabel(accuracy: number): string {
  return accuracy >= 0.85 ? 'he\'s usually right about these things' : accuracy >= 0.7 ? 'he\'s right more often than not' : 'his read on people is hit and miss';
}
