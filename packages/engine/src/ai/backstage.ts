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
  /** Public record. */
  readonly doBusiness: number;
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

/** A broken finish as the owner sees it when he decides: the start of the next week, from his inbox [overrides O89, O94]. */
export interface Incident {
  readonly matchId: string;
  /** Who competed at the finish (one, or both for a mutual double-cross), still on the roster. */
  readonly offenders: readonly string[];
  /** The wronged wrestler, or null when both competed. */
  readonly victim: string | null;
  readonly townId: string;
  readonly townPopulation: number;
  /** Median population of the loop's towns. */
  readonly loopMedianPopulation: number;
  /** Each offender's reliability band from his public record. */
  readonly reliability: Readonly<Record<string, ReliabilityBand>>;
  /** What an outside office said about an offender, if one called. */
  readonly accounts: Readonly<Record<string, 'reliable' | 'unreliable'>>;
  /** What the booker found, if the owner asked him to look into it. */
  readonly findings: Readonly<Record<string, 'reliable' | 'unreliable'>>;
  /** Whether he may still ask the booker to look into it (once, and only when an outside office has called). */
  readonly canVerify: boolean;
  /** Active, unsuspended roster wrestlers right now. */
  readonly available: number;
}

/**
 * Whether the owner believes an offender unreliable [override O94]: the booker's finding if he has one;
 * otherwise "trouble" means unreliable and "reliable" means reliable, and with "some doubts" the outside
 * account decides (without one, he gets the benefit of the doubt).
 */
export function believedUnreliable(o: string, i: Incident): boolean {
  const f = i.findings[o];
  if (f) return f === 'unreliable';
  const band = i.reliability[o] ?? 'doubts';
  if (band !== 'doubts') return band === 'trouble';
  return i.accounts[o] === 'unreliable';
}

/** Whether an outside account leaves the owner's call on an offender open: it conflicts with his record, or settles a doubtful one. */
const accountMatters = (o: string, i: Incident): boolean => {
  const a = i.accounts[o];
  if (!a || i.findings[o]) return false;
  const band = i.reliability[o] ?? 'doubts';
  return band === 'doubts' || (band === 'reliable') !== (a === 'reliable');
};

/**
 * Recovery [overrides O69, O94]:
 * - Old-Schooler: fires offenders he believes unreliable (all of them), suspends the rest 4 weeks; makes it right.
 *   When an outside account leaves that call open, he first asks the booker to look into it (once).
 * - Money Man: suspends 2 weeks (no retainer while out); makes it right only in a town at or above the loop's median population;
 * - Showman: runs the story angle (when there's a victim) and makes it right;
 * - Expansionist: suspends 2 weeks and makes it right.
 * Nobody is suspended or fired if that would leave fewer than 2 × MIN_CARD_MATCHES available; the owner then runs the
 * story angle instead (or nothing, without a victim).
 * Without an outside call this is exactly O69: "believed unreliable" is the "trouble" band, Do Business < 40.
 */
export function recoveryPolicy(archetype: OwnerArchetype, i: Incident, c: Constants): RecoveryPlan {
  const sideline = i.available - i.offenders.length >= 2 * c.MIN_CARD_MATCHES;
  const weeks = (n: number) => Math.min(c.SUSPENSION_WEEKS_MAX, Math.max(c.SUSPENSION_WEEKS_MIN, n));
  const angle = i.victim !== null;
  const none: RecoveryPlan = { storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false };
  switch (archetype) {
    case 'old_schooler': {
      if (!sideline) return { ...none, storyAngle: angle, makeItRight: true };
      if (i.canVerify && i.offenders.some((o) => accountMatters(o, i))) return { ...none, verify: true };
      const fire = i.offenders.length > 0 && i.offenders.every((o) => believedUnreliable(o, i));
      return { ...none, fire, suspendWeeks: fire ? 0 : weeks(4), makeItRight: true };
    }
    case 'money_man':
      return { ...none, storyAngle: !sideline && angle, suspendWeeks: sideline ? weeks(2) : 0, makeItRight: i.townPopulation >= i.loopMedianPopulation };
    case 'showman':
      return { ...none, storyAngle: angle, makeItRight: true };
    case 'expansionist':
      return { ...none, storyAngle: !sideline && angle, suspendWeeks: sideline ? weeks(2) : 0, makeItRight: true };
  }
}

// ---- registry ----------------------------------------------------------------

const sit = (o: Partial<RefusalSituation>): RefusalSituation => ({
  wrestlerId: 'W1', opponentId: 'W2', matchId: 'M', cardKind: 'big', finish: 'clean', stakes: 1, doBusiness: 30, starPower: 10, payoffCost: 12_000, expectedGate: 200_000, ...o,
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
  matchId: 'M', offenders: ['W1'], victim: 'W2', townId: 'A', townPopulation: 100_000, loopMedianPopulation: 80_000, reliability: { W1: 'doubts' }, accounts: {}, findings: {}, canVerify: false, available: 12, ...o,
});

type RecoveryCase = { archetype: OwnerArchetype; doBusiness?: number; townPopulation?: number; available?: number; bothCompeted?: boolean; account?: 'reliable' | 'unreliable'; finding?: 'reliable' | 'unreliable'; canVerify?: boolean };

export const recoveryPolicyEntry = defineEntry<RecoveryCase, RecoveryPlan>({
  id: 'ai.owner.recovery',
  specSection: '4.13',
  description: 'How each kind of owner recovers from a double-cross, deciding the next week from his inbox: the Old-Schooler fires whoever he believes unreliable (checking a doubtful outside account first) or suspends, the Money Man suspends and only makes it right in big towns, the Showman turns it into a story angle, the Expansionist suspends.',
  formulaText: [
    'band = trouble if DB < RELIABILITY_BAND_LOW, reliable if DB ≥ RELIABILITY_BAND_HIGH, else some doubts  [override O89]',
    'believed unreliable = the booker\'s finding if any; else trouble → yes, reliable → no, doubts → the outside account (none: no)  [override O94]',
    'Old-Schooler: if an outside account conflicts with the band or settles a doubtful one, and he hasn\'t yet, ask the booker to look into it;',
    '  else fire if every offender is believed unreliable, otherwise suspend 4 weeks; make it right  [overrides O69, O94]',
    'Money Man: suspend 2 weeks; make it right only if the town\'s population ≥ the loop\'s median',
    'Showman: story angle (if there is a victim) + make it right;  Expansionist: suspend 2 weeks + make it right',
    'no suspension or firing that would leave fewer than 2 × MIN_CARD_MATCHES available: story angle instead (with a victim)',
    'suspension lengths clamped to [SUSPENSION_WEEKS_MIN, SUSPENSION_WEEKS_MAX]',
  ].join('\n'),
  constants: ['MIN_CARD_MATCHES', 'SUSPENSION_WEEKS_MIN', 'SUSPENSION_WEEKS_MAX', 'RELIABILITY_BAND_LOW', 'RELIABILITY_BAND_HIGH'],
  compute: ({ archetype, doBusiness = 45, townPopulation = 100_000, available = 12, bothCompeted = false, account, finding, canVerify = false }, c: Constants) => {
    const band = reliabilityBand(doBusiness, c);
    return recoveryPolicy(archetype, inc({
      reliability: { W1: band, W2: band }, townPopulation, available, canVerify,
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
    { input: { archetype: 'old_schooler', doBusiness: 45, account: 'unreliable', canVerify: true }, expected: { storyAngle: false, suspendWeeks: 0, makeItRight: false, fire: false, verify: true }, note: 'a call says a doubtful offender is trouble: he has the booker look into it first' },
    { input: { archetype: 'old_schooler', doBusiness: 45, account: 'unreliable', finding: 'unreliable' }, expected: { storyAngle: false, suspendWeeks: 0, makeItRight: true, fire: true }, note: 'the booker confirms it: fired' },
    { input: { archetype: 'old_schooler', doBusiness: 30, account: 'reliable', finding: 'reliable' }, expected: { storyAngle: false, suspendWeeks: 4, makeItRight: true, fire: false }, note: 'the booker clears a "trouble" record: suspended, not fired' },
    { input: { archetype: 'old_schooler', doBusiness: 70, account: 'reliable', canVerify: true }, expected: { storyAngle: false, suspendWeeks: 4, makeItRight: true, fire: false }, note: 'a call that agrees with a reliable record settles nothing new: suspended' },
  ],
});
