/**
 * Outside contacts [override O91] (owner prototype; Codex design audit). Fictional booking offices in
 * neighbouring territories, generated with the world. A wrestler with a past elsewhere (every starting
 * veteran; most "other" recruits) has a tie to the office he worked for, with that office's stake in him:
 * friendly (vouches for him), a grudge (runs him down) or neutral. When he breaks a finish here, his old
 * office may phone the owner with its account of him: the truth with probability honesty/100, otherwise
 * what its stake would say. These are the seed of the first beta's booking offices.
 */
import type { Constants } from '@payoff/constants';
import { clamp } from '../core/numeric';
import type { RngSource } from '../core/rng';
import { defineEntry } from '../registry/types';

export type Stake = 'friend' | 'grudge' | 'neutral';
export type Account = 'reliable' | 'unreliable';

export interface ContactTie { readonly wrestlerId: string; readonly stake: Stake }

export interface OutsideContact {
  /** "X1", "X2", …: not characters, so they never enter the roster, the estimates or the relationships. */
  readonly id: string;
  /** The promoter's name. */
  readonly name: string;
  /** The office's territory, e.g. "the Lakeshore office". */
  readonly office: string;
  /** 0–100: the chance (×1/100) that his account of a wrestler is the truth. Hidden. */
  readonly honesty: number;
  /** Wrestlers who worked for him, in ID order. */
  readonly ties: readonly ContactTie[];
}

/** Fictional neighbouring territories (no real promotions or regions' offices). */
export const OFFICE_REGIONS = ['Lakeshore', 'Tri-County', 'Gulf Plains', 'High Desert', 'Piedmont', 'Northern Valley', 'Red River', 'Coastal', 'Big Sky', 'Bluegrass', 'Iron Range', 'Delta', 'Prairie', 'Cascade', 'Ozark', 'Tidewater', 'Panhandle', 'Smoky Hills', 'Twin Ports', 'Sunbelt'] as const;

/** The outside offices of a new world: `CONTACT_OFFICES` of them, each with a name, a region and an honesty. */
export function generateContacts(c: Constants, rng: RngSource, drawName: (taken: ReadonlySet<string>) => string, takenNames: ReadonlySet<string>): OutsideContact[] {
  const taken = new Set(takenNames);
  const out: OutsideContact[] = [];
  for (let k = 0; k < c.CONTACT_OFFICES; k++) {
    const name = drawName(taken);
    taken.add(name);
    const region = OFFICE_REGIONS[k % OFFICE_REGIONS.length]!;
    out.push({ id: `X${k + 1}`, name, office: `the ${region} office`, honesty: clamp(c.CONTACT_HONESTY_MEAN + c.CONTACT_HONESTY_SD * rng.normal(), 0, 100), ties: [] });
  }
  return out;
}

/** Ties a wrestler with a past elsewhere to one office, with its stake in him. Two draws: the office and the stake. */
export function tieWrestler(contacts: readonly OutsideContact[], wrestlerId: string, c: Constants, rng: RngSource): OutsideContact[] {
  if (!contacts.length) return [...contacts];
  const k = Math.min(contacts.length - 1, Math.floor(rng.nextFloat() * contacts.length));
  const stake = stakeFor(rng.nextFloat(), c);
  return contacts.map((x, i) => (i === k ? { ...x, ties: [...x.ties, { wrestlerId, stake }].sort((a, b) => (a.wrestlerId < b.wrestlerId ? -1 : 1)) } : x));
}

/** The office a wrestler worked for, and its stake in him; null if he has no past elsewhere. */
export function tieOf(contacts: readonly OutsideContact[], wrestlerId: string): { contact: OutsideContact; stake: Stake } | null {
  for (const x of contacts) {
    const t = x.ties.find((y) => y.wrestlerId === wrestlerId);
    if (t) return { contact: x, stake: t.stake };
  }
  return null;
}

/** What a wrestler's reliability rests on, at the start of the incident's week: his public record and two hidden values. */
export interface Disposition { readonly doBusiness: number; readonly ego: number; readonly promoterLoyalty: number }

/**
 * His trouble score [override O95]: the persistent part of the refusal logit (§4.12): record, vanity and disloyalty,
 * without the stakes, the opponent or precedent. Positive: likelier than an average wrestler to refuse.
 */
export const troubleScore = (d: Disposition): number => 2.5 * (50 - d.doBusiness) / 50 + 1.5 * (d.ego - 50) / 50 - 1.0 * (d.promoterLoyalty - 50) / 50;

/** Whether a wrestler is truly reliable: his trouble score at or below `RELIABILITY_TROUBLE_LINE` [override O95]. The record's band is evidence, never proof. */
export const trulyReliable = (d: Disposition, c: Constants): boolean => troubleScore(d) <= c.RELIABILITY_TROUBLE_LINE;

/**
 * An outside promoter's account of a wrestler [override O91]: the truth with probability honesty/100;
 * otherwise his stake talks (a friend says reliable, a grudge says unreliable, a neutral office guesses).
 * Two `ai` floats, always drawn.
 */
export function contactAccount(input: { disposition: Disposition; honesty: number; stake: Stake }, c: Constants, rng: RngSource): { account: Account; honest: boolean } {
  const truth: Account = trulyReliable(input.disposition, c) ? 'reliable' : 'unreliable';
  const u = rng.nextFloat(), v = rng.nextFloat();
  if (u < input.honesty / 100) return { account: truth, honest: true };
  const slant: Account = input.stake === 'friend' ? 'reliable' : input.stake === 'grudge' ? 'unreliable' : v < 0.5 ? 'reliable' : 'unreliable';
  return { account: slant, honest: slant === truth };
}

/**
 * The booker's finding when the owner asks him to look into a wrestler [override O93]: the truth with
 * probability 0.5 + 0.5 × Locker Room Management / 100, else the opposite. One `ai` float.
 */
export function bookerFinding(input: { disposition: Disposition; lockerRoomMgmt: number }, c: Constants, rng: RngSource): { account: Account; correct: boolean } {
  const truth: Account = trulyReliable(input.disposition, c) ? 'reliable' : 'unreliable';
  const correct = rng.nextFloat() < 0.5 + 0.5 * input.lockerRoomMgmt / 100;
  return { account: correct ? truth : truth === 'reliable' ? 'unreliable' : 'reliable', correct };
}

// ---- registry ----------------------------------------------------------------

type DispositionCase = { doBusiness: number; ego?: number; promoterLoyalty?: number };
const disp = (i: DispositionCase): Disposition => ({ doBusiness: i.doBusiness, ego: i.ego ?? 50, promoterLoyalty: i.promoterLoyalty ?? 50 });

export const contactAccountEntry = defineEntry<DispositionCase & { honesty: number; stake: Stake }, Account>({
  id: 'info.contact_account',
  specSection: '9',
  description: 'What an outside promoter tells the owner about a wrestler who worked for him: the truth if he is honest this time, otherwise what his stake in the wrestler would say.',
  formulaText: [
    'trouble = 2.5 × (50 − DB)/50 + 1.5 × (Ego − 50)/50 − 1.0 × (PromoterLoyalty − 50)/50, all at the start of the incident\'s week;  truth = reliable if trouble ≤ RELIABILITY_TROUBLE_LINE  [override O95]',
    'u < honesty / 100 → the truth;  otherwise friend → reliable, grudge → unreliable, neutral → v < 0.5 ? reliable : unreliable  [override O91]',
    'two `ai` floats (u, v), always drawn',
  ].join('\n'),
  constants: ['RELIABILITY_TROUBLE_LINE'],
  compute: (i, c: Constants, rng?: RngSource) => contactAccount({ disposition: disp(i), honesty: i.honesty, stake: i.stake }, c, rng!).account,
  boundaryCases: [
    { input: { doBusiness: 30, honesty: 80, stake: 'friend' }, rng: { floats: [0.5, 0.9] }, expected: 'unreliable', note: 'an honest friend still tells the truth' },
    { input: { doBusiness: 30, honesty: 40, stake: 'friend' }, rng: { floats: [0.5, 0.9] }, expected: 'reliable', note: 'a dishonest friend vouches for him' },
    { input: { doBusiness: 70, honesty: 40, stake: 'grudge' }, rng: { floats: [0.5, 0.9] }, expected: 'unreliable', note: 'a grudge runs down a reliable worker' },
    { input: { doBusiness: 70, honesty: 0, stake: 'neutral' }, rng: { floats: [0.5, 0.2] }, expected: 'reliable', note: 'a neutral office guesses' },
    { input: { doBusiness: 70, ego: 95, promoterLoyalty: 10, honesty: 100, stake: 'friend' }, rng: { floats: [0.5, 0.9] }, expected: 'unreliable', note: 'a clean record, but vain and disloyal: an honest office says trouble' },
  ],
});

export const bookerFindingEntry = defineEntry<DispositionCase & { lockerRoomMgmt: number }, Account>({
  id: 'info.booker_finding',
  specSection: '4.13',
  description: 'What the booker reports when the owner asks him to look into a wrestler: right more often the better he knows the locker room.',
  formulaText: 'correct with probability 0.5 + 0.5 × Locker Room Management / 100 (one `ai` float); otherwise the opposite of the truth  [override O93]',
  constants: ['RELIABILITY_TROUBLE_LINE'],
  compute: (i, c: Constants, rng?: RngSource) => bookerFinding({ disposition: disp(i), lockerRoomMgmt: i.lockerRoomMgmt }, c, rng!).account,
  boundaryCases: [
    { input: { doBusiness: 70, lockerRoomMgmt: 80 }, rng: { floats: [0.85] }, expected: 'reliable', note: 'a good booker (90% right) gets it right' },
    { input: { doBusiness: 70, lockerRoomMgmt: 20 }, rng: { floats: [0.65] }, expected: 'unreliable', note: 'a poor one (60% right) can get it wrong' },
  ],
});

/** An outside office's stake in a wrestler who worked for it, from one uniform draw. */
export const stakeFor = (u: number, c: Constants): Stake => (u < c.CONTACT_STAKE_FRIEND ? 'friend' : u < c.CONTACT_STAKE_FRIEND + c.CONTACT_STAKE_GRUDGE ? 'grudge' : 'neutral');

export const contactTieEntry = defineEntry<{ u: number }, Stake>({
  id: 'info.contacts',
  specSection: '9',
  description: 'The outside offices generated with the world, and the stake an office has in a wrestler who worked for it.',
  formulaText: [
    'CONTACT_OFFICES offices, each with honesty = clamp(CONTACT_HONESTY_MEAN + CONTACT_HONESTY_SD × N(0, 1), 0, 100)  [override O91]',
    'tied: every starting veteran; an "other" recruit with probability CONTACT_TIE_P_OTHER; the office uniform over all',
    'stake: u < CONTACT_STAKE_FRIEND → friend; u < CONTACT_STAKE_FRIEND + CONTACT_STAKE_GRUDGE → grudge; else neutral',
    'stream: info',
  ].join('\n'),
  constants: ['CONTACT_OFFICES', 'CONTACT_HONESTY_MEAN', 'CONTACT_HONESTY_SD', 'CONTACT_TIE_P_OTHER', 'CONTACT_STAKE_FRIEND', 'CONTACT_STAKE_GRUDGE'],
  compute: ({ u }, c: Constants) => stakeFor(u, c),
  boundaryCases: [
    { input: { u: 0.1 }, expected: 'friend', note: 'below 0.4: friendly' },
    { input: { u: 0.5 }, expected: 'grudge', note: '0.4–0.7: a grudge' },
    { input: { u: 0.9 }, expected: 'neutral', note: 'the rest: neutral' },
  ],
});

/** What a firing does to the locker room's loyalty [override O93]: nothing if the man was truly unreliable; −UNJUST_FIRING_LOYALTY to everyone left if he wasn't. */
export const unjustFiringLoyalty = (d: Disposition, c: Constants): number => (trulyReliable(d, c) ? -c.UNJUST_FIRING_LOYALTY : 0);

export const unjustFiringEntry = defineEntry<DispositionCase, number>({
  id: 'ai.owner.unjust_firing',
  specSection: '4.13',
  description: 'Firing a wrestler after a broken finish costs the rest of the roster loyalty when his true record was reliable: the locker room knows he was railroaded.',
  formulaText: 'fired while truly reliable (trouble ≤ RELIABILITY_TROUBLE_LINE, O95) → every remaining roster wrestler: Promoter Loyalty −UNJUST_FIRING_LOYALTY; otherwise no change  [override O93]',
  constants: ['RELIABILITY_TROUBLE_LINE', 'UNJUST_FIRING_LOYALTY'],
  compute: (i, c: Constants) => unjustFiringLoyalty(disp(i), c),
  boundaryCases: [
    { input: { doBusiness: 70 }, expected: -3, note: 'a reliable man railroaded: everyone left loses 3' },
    { input: { doBusiness: 30 }, expected: 0, note: 'a real repeat offender: no reaction' },
    { input: { doBusiness: 45, ego: 20, promoterLoyalty: 80 }, expected: -3, note: 'a doubtful record, but modest and loyal: truly reliable, so firing him costs' },
  ],
});

/**
 * The chance one wrestler calls a firing a raw deal [override O96]: he reads it right with probability LOCKER_ROOM_READ
 * (a truly reliable man railroaded → raw deal; a truly unreliable one → he had it coming), swayed by his Affinity with
 * the fired man; clamped to [0.02, 0.98]. The dressing room's memo goes out when at least half call it a raw deal.
 */
export const rawDealChance = (unjust: boolean, affinity: number, c: Constants): number =>
  clamp((unjust ? c.LOCKER_ROOM_READ : 1 - c.LOCKER_ROOM_READ) + c.LOCKER_ROOM_AFFINITY_SWAY * affinity / 100, 0.02, 0.98);

export const lockerRoomReadEntry = defineEntry<{ unjust: boolean; affinity: number }, number>({
  id: 'ai.locker_room.read',
  specSection: '4.13',
  description: 'What the dressing room believes about a firing: most read it right, but friendship with the fired man colours the read, so the talk is a clue, never the verdict.',
  formulaText: [
    'P(raw deal) = clamp((truly reliable ? LOCKER_ROOM_READ : 1 − LOCKER_ROOM_READ) + LOCKER_ROOM_AFFINITY_SWAY × Affinity(him → fired)/100, 0.02, 0.98)  [override O96]',
    'one `info` float per remaining roster wrestler, in roster order;  the office hears "a raw deal" when at least half say so',
    'the loyalty cost still follows the truth (UNJUST_FIRING_LOYALTY, O93), whatever the room says',
  ].join('\n'),
  constants: ['LOCKER_ROOM_READ', 'LOCKER_ROOM_AFFINITY_SWAY'],
  compute: ({ unjust, affinity }, c: Constants) => rawDealChance(unjust, affinity, c),
  boundaryCases: [
    { input: { unjust: true, affinity: 0 }, expected: 0.7, note: 'a reliable man railroaded: most call it a raw deal' },
    { input: { unjust: false, affinity: 0 }, expected: (p) => Math.abs(p - 0.3) < 1e-12, note: 'a real repeat offender: most say he had it coming' },
    { input: { unjust: false, affinity: 100 }, expected: 0.6, note: '…but his friends stand up for him' },
    { input: { unjust: true, affinity: -100 }, expected: (p) => Math.abs(p - 0.4) < 1e-12, note: 'and nobody mourns a man they couldn\'t stand' },
  ],
});

/** An outside hire has an office of origin. Keep a previous tie if there is one. */
export function tieTo(contacts: readonly OutsideContact[], wrestlerId: string, officeId: string, c: Constants, rng: RngSource): OutsideContact[] {
  if (tieOf(contacts, wrestlerId)) return [...contacts];
  const tie = { wrestlerId, stake: stakeFor(rng.nextFloat(), c) };
  return contacts.map(x => x.id !== officeId ? x : { ...x, ties: [...x.ties, tie].sort((a, b) => a.wrestlerId < b.wrestlerId ? -1 : 1) });
}
