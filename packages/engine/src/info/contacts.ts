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

/** Whether a wrestler is truly reliable: his Do Business at or above `RELIABILITY_LINE` [override O92]. */
export const trulyReliable = (doBusiness: number, c: Constants): boolean => doBusiness >= c.RELIABILITY_LINE;

/**
 * An outside promoter's account of a wrestler [override O91]: the truth with probability honesty/100;
 * otherwise his stake talks (a friend says reliable, a grudge says unreliable, a neutral office guesses).
 * Two `ai` floats, always drawn.
 */
export function contactAccount(input: { doBusiness: number; honesty: number; stake: Stake }, c: Constants, rng: RngSource): { account: Account; honest: boolean } {
  const truth: Account = trulyReliable(input.doBusiness, c) ? 'reliable' : 'unreliable';
  const u = rng.nextFloat(), v = rng.nextFloat();
  if (u < input.honesty / 100) return { account: truth, honest: true };
  const slant: Account = input.stake === 'friend' ? 'reliable' : input.stake === 'grudge' ? 'unreliable' : v < 0.5 ? 'reliable' : 'unreliable';
  return { account: slant, honest: slant === truth };
}

/**
 * The booker's finding when the owner asks him to look into a wrestler [override O93]: the truth with
 * probability 0.5 + 0.5 × Locker Room Management / 100, else the opposite. One `ai` float.
 */
export function bookerFinding(input: { doBusiness: number; lockerRoomMgmt: number }, c: Constants, rng: RngSource): { account: Account; correct: boolean } {
  const truth: Account = trulyReliable(input.doBusiness, c) ? 'reliable' : 'unreliable';
  const correct = rng.nextFloat() < 0.5 + 0.5 * input.lockerRoomMgmt / 100;
  return { account: correct ? truth : truth === 'reliable' ? 'unreliable' : 'reliable', correct };
}

// ---- registry ----------------------------------------------------------------

export const contactAccountEntry = defineEntry<{ doBusiness: number; honesty: number; stake: Stake }, Account>({
  id: 'info.contact_account',
  specSection: '9',
  description: 'What an outside promoter tells the owner about a wrestler who worked for him: the truth if he is honest this time, otherwise what his stake in the wrestler would say.',
  formulaText: [
    'truth = reliable if Do Business ≥ RELIABILITY_LINE, else unreliable  [override O92]',
    'u < honesty / 100 → the truth;  otherwise friend → reliable, grudge → unreliable, neutral → v < 0.5 ? reliable : unreliable  [override O91]',
    'two `ai` floats (u, v), always drawn',
  ].join('\n'),
  constants: ['RELIABILITY_LINE'],
  compute: (i, c: Constants, rng?: RngSource) => contactAccount(i, c, rng!).account,
  boundaryCases: [
    { input: { doBusiness: 30, honesty: 80, stake: 'friend' }, rng: { floats: [0.5, 0.9] }, expected: 'unreliable', note: 'an honest friend still tells the truth' },
    { input: { doBusiness: 30, honesty: 40, stake: 'friend' }, rng: { floats: [0.5, 0.9] }, expected: 'reliable', note: 'a dishonest friend vouches for him' },
    { input: { doBusiness: 70, honesty: 40, stake: 'grudge' }, rng: { floats: [0.5, 0.9] }, expected: 'unreliable', note: 'a grudge runs down a reliable worker' },
    { input: { doBusiness: 70, honesty: 0, stake: 'neutral' }, rng: { floats: [0.5, 0.2] }, expected: 'reliable', note: 'a neutral office guesses' },
  ],
});

export const bookerFindingEntry = defineEntry<{ doBusiness: number; lockerRoomMgmt: number }, Account>({
  id: 'info.booker_finding',
  specSection: '4.13',
  description: 'What the booker reports when the owner asks him to look into a wrestler: right more often the better he knows the locker room.',
  formulaText: 'correct with probability 0.5 + 0.5 × Locker Room Management / 100 (one `ai` float); otherwise the opposite of the truth  [override O93]',
  constants: ['RELIABILITY_LINE'],
  compute: (i, c: Constants, rng?: RngSource) => bookerFinding(i, c, rng!).account,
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

/** What a firing does to the locker room [override O93]: nothing if the man was truly unreliable; −UNJUST_FIRING_LOYALTY to everyone left if he wasn't. */
export const unjustFiringLoyalty = (doBusiness: number, c: Constants): number => (trulyReliable(doBusiness, c) ? -c.UNJUST_FIRING_LOYALTY : 0);

export const unjustFiringEntry = defineEntry<{ doBusiness: number }, number>({
  id: 'ai.owner.unjust_firing',
  specSection: '4.13',
  description: 'Firing a wrestler after a broken finish costs the rest of the roster loyalty when his true record was reliable: the locker room knows he was railroaded.',
  formulaText: 'fired with Do Business ≥ RELIABILITY_LINE → every remaining roster wrestler: Promoter Loyalty −UNJUST_FIRING_LOYALTY; otherwise no change  [override O93]',
  constants: ['RELIABILITY_LINE', 'UNJUST_FIRING_LOYALTY'],
  compute: ({ doBusiness }, c: Constants) => unjustFiringLoyalty(doBusiness, c),
  boundaryCases: [
    { input: { doBusiness: 70 }, expected: -3, note: 'a reliable man railroaded: everyone left loses 3' },
    { input: { doBusiness: 30 }, expected: 0, note: 'a real repeat offender: no reaction' },
  ],
});
