import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { CardKind, FinishType, OwnerArchetype } from '../model/types';
import type { RecoveryPlan, RefusalResponse } from '../sim/refusal';

/**
 * The owner's backstage policies (spec §4.12 "AI owner policy", §4.13), by
 * archetype, from public records (Do Business, Star Power, the books) and his
 * own situation. Pure functions; the tick resolves the outcomes.
 */

/** A refusal as the owner sees it. */
export interface RefusalSituation {
  readonly wrestlerId: string;
  readonly opponentId: string;
  readonly matchId: string;
  readonly cardKind: CardKind;
  readonly finish: FinishType;
  readonly stakes: number;
  /** His Do Business, for the AI owner's rule (O68). A player-facing screen shows `reliability` instead (I111). */
  readonly doBusiness: number;
  /** How reliable he looks from his public record: the band a player sees (O89, I111). */
  readonly reliability: ReliabilityBand;
  readonly starPower: number;
  /** What paying him off would cost (cents): 2 × his trailing weekly pay. */
  readonly payoffCost: number;
  /** The gate the card is expected to draw this week (cents): trailing mean gate per show × its shows this week. */
  readonly expectedGate: number;
}

/**
 * Refusal responses [override O68]:
 * - Old-Schooler: calls the bluff of a wrestler with Do Business ≥ 50 (he expects him to do business); threatens the rest;
 * - Money Man: pays when the cost is at most MONEY_MAN_PAYOFF_GATE_SHARE of the card's expected gate; otherwise calls the bluff;
 * - Showman: changes the finish to protect the show;
 * - Expansionist: calls the bluff.
 */
export function refusalPolicy(archetype: OwnerArchetype, s: RefusalSituation, c: Constants): RefusalResponse {
  switch (archetype) {
    case 'old_schooler': return s.doBusiness >= 50 ? 'call_bluff' : 'threaten';
    case 'money_man': return s.payoffCost <= c.MONEY_MAN_PAYOFF_GATE_SHARE * s.expectedGate ? 'pay' : 'call_bluff';
    case 'showman': return 'change_finish';
    case 'expansionist': return 'call_bluff';
  }
}

/** How reliable a wrestler looks from his public record [override O89]: a band, not the number. */
export type ReliabilityBand = 'reliable' | 'doubts' | 'trouble';
export const reliabilityBand = (doBusiness: number, c: Constants): ReliabilityBand =>
  doBusiness < c.RELIABILITY_BAND_LOW ? 'trouble' : doBusiness >= c.RELIABILITY_BAND_HIGH ? 'reliable' : 'doubts';

/**
 * A decision request [overrides O94, O97]: one broken finish as the owner sees it when he decides, the same for the
 * AI owner and the player. It names the case (`id`) and the round (`phase`), and holds only what the owner knows.
 */
export interface Incident {
  /** The case: its match occurrence, `<show id>/<match id>`. */
  readonly id: string;
  /** First decision, or the decision after the booker's finding. */
  readonly phase: 'first' | 'after_finding';
  /** The week he decides in (its start). */
  readonly week: number;
  readonly matchId: string;
  /** Who competed at the finish and is still on the roster (empty if they've all left: only the town is left to answer). */
  readonly offenders: readonly string[];
  /** The wronged wrestler, or null when both competed. */
  readonly victim: string | null;
  readonly townId: string;
  readonly townPopulation: number;
  /** Median population of the loop's towns. */
  readonly loopMedianPopulation: number;
  /** Each offender's reliability band from his public record before the incident. */
  readonly reliability: Readonly<Record<string, ReliabilityBand>>;
  /** What an outside office said about an offender, if one called. */
  readonly accounts: Readonly<Record<string, 'reliable' | 'unreliable'>>;
  /** What the booker found, if the owner asked him to look into it. */
  readonly findings: Readonly<Record<string, 'reliable' | 'unreliable'>>;
  /** How often his booker's findings are right: the owner knows his own booker's grade (0.5 + 0.5 × Locker Room Management / 100). */
  readonly bookerAccuracy: number;
  /** Whether he may still ask the booker to look into it (once, and only when an outside office has called). */
  readonly canVerify: boolean;
  /** Active, unsuspended roster wrestlers right now, the offenders included if they are active. */
  readonly available: number;
  /** How many of the offenders are active (only they leave the card if he sidelines them). */
  readonly activeOffenders: number;
  /** What he may do in this request (Codex 0.7.0 review): checked by `checkRecoveryPlan` before the week runs. */
  readonly legal: RecoveryLegal;
  /** The wronged opponent is in another division from an offender (D144): no story angle between them. */
  readonly divided?: true;
}

/** The actions open to the owner on one request. Making it right (or declining) is always open. */
export interface RecoveryLegal {
  readonly fire: boolean;
  /** Suspension lengths allowed, or null when there's nobody to suspend. */
  readonly suspendWeeks: readonly [number, number] | null;
  readonly storyAngle: boolean;
  readonly verify: boolean;
}

export function recoveryLegal(i: Pick<Incident, 'offenders' | 'victim' | 'canVerify'> & { readonly divided?: boolean }, c: Constants): RecoveryLegal {
  const personnel = i.offenders.length > 0;
  return { fire: personnel, suspendWeeks: personnel ? [c.SUSPENSION_WEEKS_MIN, c.SUSPENSION_WEEKS_MAX] : null, storyAngle: personnel && i.victim !== null && !i.divided, verify: i.canVerify };
}

/** Why a plan isn't allowed on this request, or null if it is (Codex 0.7.0 review: reject before rerunning the week). */
export function checkRecoveryPlan(legal: RecoveryLegal, plan: RecoveryPlan): string | null {
  if (plan.verify) {
    if (!legal.verify) return 'he can only have the booker look into it once, and only after an outside office has called';
    if (plan.fire || plan.suspendWeeks > 0 || plan.storyAngle || plan.makeItRight) return '"verify" defers the decision: it can\'t be combined with anything else';
    return null;
  }
  if (plan.fire && plan.suspendWeeks > 0) return 'he can fire or suspend, not both';
  if (plan.fire && !legal.fire) return 'there is nobody left to fire';
  if (plan.suspendWeeks !== 0) {
    if (!legal.suspendWeeks) return 'there is nobody left to suspend';
    const [lo, hi] = legal.suspendWeeks;
    if (!Number.isInteger(plan.suspendWeeks) || plan.suspendWeeks < lo || plan.suspendWeeks > hi) return `a suspension is ${lo}–${hi} weeks`;
  }
  if (plan.storyAngle && !legal.storyAngle) return 'a story angle needs the offender and a wronged opponent still on the roster';
  return null;
}

/**
 * How likely the owner thinks an offender is truly reliable [override O95]: a prior from his record's band, then each
 * report weighed by how far he trusts its source (an office he has no history with: OWNER_ASSUMED_OFFICE_ACCURACY;
 * his own booker: the accuracy he knows from his grade). Odds multiply; no source simply overrides another.
 */
export function reliabilityBelief(o: string, i: Pick<Incident, 'reliability' | 'accounts' | 'findings' | 'bookerAccuracy'>, c: Constants): number {
  const band = i.reliability[o] ?? 'doubts';
  const prior = band === 'reliable' ? c.OWNER_PRIOR_RELIABLE_HIGH : band === 'trouble' ? c.OWNER_PRIOR_RELIABLE_LOW : c.OWNER_PRIOR_RELIABLE_DOUBTS;
  const clampP = (p: number) => Math.min(1 - 1e-9, Math.max(1e-9, p));
  let odds = clampP(prior) / (1 - clampP(prior));
  const weigh = (said: 'reliable' | 'unreliable' | undefined, accuracy: number) => {
    if (!said) return;
    const a = clampP(accuracy);
    odds *= said === 'reliable' ? a / (1 - a) : (1 - a) / a;
  };
  weigh(i.accounts[o], c.OWNER_ASSUMED_OFFICE_ACCURACY);
  weigh(i.findings[o], i.bookerAccuracy);
  return odds / (1 + odds);
}

/** Whether the owner believes an offender unreliable: he thinks it more likely than not [override O95]. */
export const believedUnreliable = (o: string, i: Incident, c: Constants): boolean => reliabilityBelief(o, i, c) < 0.5;

/**
 * Whether having the booker look into it could change the Old-Schooler's call [override O95]: a "reliable" finding would
 * leave every offender believed reliable while an "unreliable" one would leave them all believed unreliable (he fires
 * only if all are). Then a week's wait buys a decision; otherwise it buys nothing.
 */
function findingDecides(i: Incident, c: Constants): boolean {
  if (!i.canVerify || !i.offenders.length) return false;
  const withFinding = (f: 'reliable' | 'unreliable') => {
    const findings = Object.fromEntries(i.offenders.map((o) => [o, f]));
    return i.offenders.every((o) => reliabilityBelief(o, { ...i, findings }, c) < 0.5);
  };
  return withFinding('reliable') !== withFinding('unreliable');
}

/**
 * Recovery [overrides O69, O94, O95]:
 * - Old-Schooler: fires the offenders if he believes every one of them unreliable, suspends them 4 weeks otherwise;
 *   makes it right. If the booker's finding could change that call, he first has the booker look into it (once).
 * - Money Man: suspends 2 weeks (no retainer while out); makes it right only in a town at or above the loop's median population;
 * - Showman: runs the story angle (when there's a victim) and makes it right;
 * - Expansionist: suspends 2 weeks and makes it right.
 * Nobody is suspended or fired if that would leave fewer than 2 × MIN_CARD_MATCHES active wrestlers; the owner then runs the
 * story angle instead (or nothing, without a victim). If every offender has left, only the town remains to answer.
 */
export function recoveryPolicy(archetype: OwnerArchetype, i: Incident, c: Constants): RecoveryPlan {
  const sideline = i.available - i.activeOffenders >= 2 * c.MIN_CARD_MATCHES;
  const weeks = (n: number) => Math.min(c.SUSPENSION_WEEKS_MAX, Math.max(c.SUSPENSION_WEEKS_MIN, n));
  const angle = i.victim !== null && i.offenders.length > 0 && !i.divided;
  const none: RecoveryPlan = { storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false };
  const personnel = i.offenders.length > 0;
  switch (archetype) {
    case 'old_schooler': {
      if (!personnel) return { ...none, makeItRight: true };
      if (!sideline) return { ...none, storyAngle: angle, makeItRight: true };
      if (findingDecides(i, c)) return { ...none, verify: true };
      const fire = i.offenders.every((o) => believedUnreliable(o, i, c));
      return { ...none, fire, suspendWeeks: fire ? 0 : weeks(4), makeItRight: true };
    }
    case 'money_man':
      return { ...none, storyAngle: !sideline && angle, suspendWeeks: personnel && sideline ? weeks(2) : 0, makeItRight: i.townPopulation >= i.loopMedianPopulation };
    case 'showman':
      return { ...none, storyAngle: angle, makeItRight: true };
    case 'expansionist':
      return { ...none, storyAngle: !sideline && angle, suspendWeeks: personnel && sideline ? weeks(2) : 0, makeItRight: true };
  }
}

// ---- registry ----------------------------------------------------------------

const sit = (o: Partial<RefusalSituation>): RefusalSituation => ({
  wrestlerId: 'W1', opponentId: 'W2', matchId: 'M', cardKind: 'big', finish: 'clean', stakes: 1, doBusiness: 30, reliability: 'trouble', starPower: 10, payoffCost: 12_000, expectedGate: 200_000, ...o,
});

export const refusalPolicyEntry = defineEntry<{ archetype: OwnerArchetype; doBusiness?: number; payoffCost?: number; expectedGate?: number }, RefusalResponse>({
  id: 'ai.owner.refusal',
  specSection: '4.12',
  description: 'How each kind of owner answers a refusal: the Old-Schooler threatens or calls the bluff, the Money Man pays when it\'s cheap, the Showman changes the finish, the Expansionist calls the bluff.',
  formulaText: [
    'Old-Schooler: DB ≥ 50 → call the bluff; else threaten  [override O68]',
    'Money Man: payoff cost ≤ MONEY_MAN_PAYOFF_GATE_SHARE × the card\'s expected gate this week → pay; else call the bluff',
    'Showman: change the finish;  Expansionist: call the bluff',
    'expected gate = trailing mean gate per show (last 4 weeks of books) × the card\'s shows this week; Do Business is the public record',
  ].join('\n'),
  constants: ['MONEY_MAN_PAYOFF_GATE_SHARE'],
  compute: ({ archetype, ...o }, c: Constants) => refusalPolicy(archetype, sit(o), c),
  boundaryCases: [
    { input: { archetype: 'old_schooler', doBusiness: 30 }, expected: 'threaten', note: 'Old-Schooler threatens an unreliable wrestler' },
    { input: { archetype: 'old_schooler', doBusiness: 60 }, expected: 'call_bluff', note: '…and calls a reliable one\'s bluff' },
    { input: { archetype: 'money_man', payoffCost: 12_000, expectedGate: 200_000 }, expected: 'pay', note: 'Money Man pays $120 against a $2,000 gate (6%)' },
    { input: { archetype: 'money_man', payoffCost: 30_000, expectedGate: 200_000 }, expected: 'call_bluff', note: '…but not $300 (15%)' },
    { input: { archetype: 'showman' }, expected: 'change_finish', note: 'Showman protects the show' },
    { input: { archetype: 'expansionist' }, expected: 'call_bluff', note: 'Expansionist calls the bluff' },
  ],
});

const inc = (o: Partial<Incident>): Incident => ({
  id: 'W1-Mon/M', phase: 'first', week: 2, matchId: 'M', offenders: ['W1'], victim: 'W2', townId: 'A', townPopulation: 100_000, loopMedianPopulation: 80_000,
  reliability: { W1: 'doubts' }, accounts: {}, findings: {}, bookerAccuracy: 0.75, canVerify: false, available: 12, activeOffenders: 1,
  legal: { fire: true, suspendWeeks: [2, 8], storyAngle: true, verify: o.canVerify ?? false }, ...o,
});

type RecoveryCase = { archetype: OwnerArchetype; doBusiness?: number; townPopulation?: number; available?: number; bothCompeted?: boolean; account?: 'reliable' | 'unreliable'; finding?: 'reliable' | 'unreliable'; canVerify?: boolean; bookerAccuracy?: number };

export const recoveryPolicyEntry = defineEntry<RecoveryCase, RecoveryPlan>({
  id: 'ai.owner.recovery',
  specSection: '4.13',
  description: 'How each kind of owner recovers from a double-cross, deciding the next week from his inbox: the Old-Schooler fires whoever he believes unreliable (checking a doubtful outside account first) or suspends, the Money Man suspends and only makes it right in big towns, the Showman turns it into a story angle, the Expansionist suspends.',
  formulaText: [
    'band = trouble if DB < RELIABILITY_BAND_LOW, reliable if DB ≥ RELIABILITY_BAND_HIGH, else some doubts  [override O89]',
    'belief = prior from the band (OWNER_PRIOR_RELIABLE_HIGH / _DOUBTS / _LOW), odds × a/(1−a) per report saying reliable, × (1−a)/a per "unreliable";',
    '  a = OWNER_ASSUMED_OFFICE_ACCURACY for an outside call, the booker\'s known accuracy (0.5 + 0.5 × LRM/100) for his finding;  believed unreliable: belief < 0.5  [override O95]',
    'Old-Schooler: if the booker\'s finding could flip the call (all believed unreliable or not) and he hasn\'t asked yet, ask the booker to look into it;',
    '  else fire if every offender is believed unreliable, otherwise suspend 4 weeks; make it right  [overrides O69, O94, O95]',
    'Money Man: suspend 2 weeks; make it right only if the town\'s population ≥ the loop\'s median',
    'Showman: story angle (if there is a victim) + make it right;  Expansionist: suspend 2 weeks + make it right',
    'no suspension or firing that would leave fewer than 2 × MIN_CARD_MATCHES available: story angle instead (with a victim)',
    'suspension lengths clamped to [SUSPENSION_WEEKS_MIN, SUSPENSION_WEEKS_MAX]',
  ].join('\n'),
  constants: ['MIN_CARD_MATCHES', 'SUSPENSION_WEEKS_MIN', 'SUSPENSION_WEEKS_MAX', 'RELIABILITY_BAND_LOW', 'RELIABILITY_BAND_HIGH', 'OWNER_PRIOR_RELIABLE_HIGH', 'OWNER_PRIOR_RELIABLE_DOUBTS', 'OWNER_PRIOR_RELIABLE_LOW', 'OWNER_ASSUMED_OFFICE_ACCURACY'],
  compute: ({ archetype, doBusiness = 45, townPopulation = 100_000, available = 12, bothCompeted = false, account, finding, canVerify = false, bookerAccuracy = 0.75 }, c: Constants) => {
    const band = reliabilityBand(doBusiness, c);
    return recoveryPolicy(archetype, inc({
      reliability: { W1: band, W2: band }, townPopulation, available, canVerify, bookerAccuracy, activeOffenders: bothCompeted ? 2 : 1,
      accounts: account ? { W1: account } : {}, findings: finding ? { W1: finding } : {},
      ...(bothCompeted ? { offenders: ['W1', 'W2'], victim: null } : {}),
    }), c);
  },
  boundaryCases: [
    { input: { archetype: 'old_schooler', doBusiness: 30 }, expected: { storyAngle: false, suspendWeeks: 0, makeItRight: true, fire: true }, note: 'Old-Schooler fires an unreliable offender' },
    { input: { archetype: 'old_schooler', doBusiness: 45 }, expected: { storyAngle: false, suspendWeeks: 4, makeItRight: true, fire: false }, note: '…and suspends the rest for 4 weeks' },
    { input: { archetype: 'money_man', townPopulation: 50_000 }, expected: { storyAngle: false, suspendWeeks: 2, makeItRight: false, fire: false }, note: 'Money Man skips making it right in a small town' },
    { input: { archetype: 'money_man', townPopulation: 120_000 }, expected: { storyAngle: false, suspendWeeks: 2, makeItRight: true, fire: false }, note: '…but makes it right in a big one' },
    { input: { archetype: 'showman' }, expected: { storyAngle: true, suspendWeeks: 0, makeItRight: true, fire: false }, note: 'Showman runs the story angle' },
    { input: { archetype: 'showman', bothCompeted: true }, expected: { storyAngle: false, suspendWeeks: 0, makeItRight: true, fire: false }, note: 'no victim, no angle' },
    { input: { archetype: 'expansionist', available: 8 }, expected: { storyAngle: true, suspendWeeks: 0, makeItRight: true, fire: false }, note: 'too thin to sideline anyone: story angle instead' },
    { input: { archetype: 'old_schooler', doBusiness: 45, account: 'unreliable', canVerify: true }, expected: { storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false, verify: true }, note: 'a call says a doubtful offender is trouble (belief 0.30): the finding would decide, so he has the booker look into it' },
    { input: { archetype: 'old_schooler', doBusiness: 45, account: 'unreliable', finding: 'unreliable' }, expected: { storyAngle: false, suspendWeeks: 0, makeItRight: true, fire: true }, note: 'the booker agrees: fired' },
    { input: { archetype: 'old_schooler', doBusiness: 30, account: 'reliable', finding: 'reliable' }, expected: { storyAngle: false, suspendWeeks: 4, makeItRight: true, fire: false }, note: 'a call and the booker both clear a "trouble" record (belief 0.55): suspended, not fired' },
    { input: { archetype: 'old_schooler', doBusiness: 70, account: 'reliable', canVerify: true }, expected: { storyAngle: false, suspendWeeks: 4, makeItRight: true, fire: false }, note: 'a call that agrees with a reliable record: no finding could change the call, so he doesn\'t wait' },
    { input: { archetype: 'old_schooler', doBusiness: 70, account: 'unreliable', finding: 'reliable' }, expected: { storyAngle: false, suspendWeeks: 4, makeItRight: true, fire: false }, note: 'a reliable record and the booker outweigh one hostile call' },
    { input: { archetype: 'old_schooler', doBusiness: 70, finding: 'unreliable' }, expected: { storyAngle: false, suspendWeeks: 4, makeItRight: true, fire: false }, note: 'the booker alone can\'t sink a reliable record (belief 0.65): no source simply overrides another' },
  ],
});
