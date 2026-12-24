import type { Character, FinishType, Relationship, WeekCards, WrestlerState } from '../model/types';
import type { World } from '../model/world';
import { billedWeight, sizeLabel } from '../gen/profile';
import { VETERAN_MATCHES, NEWCOMER_MATCHES } from '../ai/style';

/**
 * Feud premises (D178, docs/LEVERAGE-PLAN.md slice 1): the story a program is sold on. Three, each read from what the
 * game already keeps:
 * - **Cut Him Down to Size** (`size`): a big man with the reputation against a smaller face the crowd can believe in.
 *   The underdog surviving builds it; the big man winning clean twice running, or the underdog winning clean too early,
 *   stalls it. The crowd wants the underdog's clean win at the blowoff. A big face against a small heel turns it round
 *   (I502): the heel steals the wins and the hero gets the last one, so the hero is the one favoured.
 * - **Last Word** (`lastWord`): two talkers, or a talker against someone the crowd wants to see answer in the ring. A
 *   promo between them builds it; two weeks running with none stalls it. The crowd wants a decisive (clean) finish.
 * - **The Old Guard** (`oldGuard`): a veteran against a newcomer or a mid-career hand. The veteran making him earn it
 *   builds it; the prospect winning clean before the payoff stalls it. The crowd wants the prospect's clean win at the
 *   blowoff.
 *
 * Pure: no draws. A world carries the premise rules (`World.premises`) or doesn't; without them nothing here is read.
 */
export type PremiseKind = 'size' | 'lastWord' | 'oldGuard';
export const PREMISE_KINDS: readonly PremiseKind[] = Object.freeze(['size', 'lastWord', 'oldGuard']);
export type PremiseFit = 'strong' | 'fair' | 'weak';
export type PremiseVerdict = 'route' | 'stall' | 'neither';

/**
 * A week booked along the premise's route builds this much more heat (D178: started at 1.15; `sim premise` raised it to
 * 1.20, since heat's diminishing returns left a strong fit's six-week build only 8.6% over no premise, short of the 10% gate).
 */
export const PREMISE_ROUTE = 1.2;
/** A week that stalls it builds this much (D178: start 0.75). A stall only slows the feud. */
export const PREMISE_STALL = 0.75;
/**
 * The payoff the crowd wants, delivered at the planned blowoff (D178: start + 0.15): the winner takes this much more Star
 * Power from the result. (The plan first put it on the blowoff's reset, but a bigger reset only spends more of the pair's
 * heat, a cost, so it goes to what the winner takes.)
 */
export const PREMISE_PAYOFF = 0.15;
/** The opening week, by fit: a strong pitch opens stronger, a weak one weaker. */
export const PREMISE_OPEN: Readonly<Record<PremiseFit, number>> = Object.freeze({ strong: 1.1, fair: 1, weak: 0.85 });
/** Cut Him Down to Size: a gap this many pounds, or a size class apart, is a size mismatch. */
export const SIZE_GAP_LB = 40;
/** Last Word: a talker has Talk this high; a lead talker this high; the one he calls out works the ring this well. */
export const TALK_FIT = 60;
export const TALK_LEAD = 70;
export const RING_ANSWER = 60;

/** The premise on a running program (D178). */
export interface ProgramPremise {
  readonly kind: PremiseKind;
  /** The one the route reads: the underdog, the talker, the prospect. */
  readonly favoured: string;
  readonly fit: PremiseFit;
  /**
   * Weeks running against it: the big man's clean wins in a row (Cut Him Down to Size), weeks without a promo between
   * them (Last Word). The Old Guard keeps 0.
   */
  readonly streak: number;
  /** Program weeks on its route, and weeks that stalled it, so far. */
  readonly routes: number;
  readonly stalls: number;
}

/** A premise as chosen on a week's cards (D178): the pair and the kind. The office reads who it favours and the fit. */
export interface PremiseChoice {
  readonly a: string;
  readonly b: string;
  readonly kind: PremiseKind;
}

/** What a premise reads about one wrestler: public records and the office's estimates. */
export interface PremiseSubject {
  readonly id: string;
  readonly alignment: 'face' | 'heel';
  readonly starPower: number;
  readonly careerMatches: number;
  readonly est: { readonly physicality: number; readonly storytelling: number };
  /** His billed weight; absent reads as no size gap. */
  readonly weightLb?: number;
  /** The women's division has no weight classes. */
  readonly women?: boolean;
}

/** Why a premise fits or doesn't, for the booker's words (the page) and the tests. */
export type PremiseReason =
  | 'size_gap' | 'no_size_gap' | 'big_reputation' | 'small_reputation' | 'underdog_face' | 'underdog_heel'
  | 'hero_size' | 'heel_name' | 'hero_name'
  | 'two_talkers' | 'talker_vs_worker' | 'one_talker' | 'no_talker'
  | 'veteran_newcomer' | 'veteran_midcareer' | 'no_veteran' | 'two_veterans';

export interface PremiseRead {
  readonly kind: PremiseKind;
  readonly favoured: string;
  readonly fit: PremiseFit;
  readonly reasons: readonly PremiseReason[];
}

const band = (n: number) => (n >= VETERAN_MATCHES ? 'veteran' : n < NEWCOMER_MATCHES ? 'newcomer' : 'mid');

/** How well a premise fits a pair, by the office's read (D178). Pure; the order of `x` and `y` doesn't matter. */
export function readPremise(kind: PremiseKind, x: PremiseSubject, y: PremiseSubject, rules: PremiseVersion = 2): PremiseRead {
  const [p, q] = x.id < y.id ? [x, y] : [y, x];
  if (kind === 'size') {
    const wp = p.weightLb ?? 0, wq = q.weightLb ?? 0;
    const [big, small] = wp > wq || (wp === wq && p.starPower >= q.starPower) ? [p, q] : [q, p];
    const gap = (big.weightLb ?? 0) - (small.weightLb ?? 0);
    const classes = !big.women && !small.women && big.weightLb !== undefined && small.weightLb !== undefined && sizeLabel(big.weightLb) !== sizeLabel(small.weightLb);
    const mismatch = gap >= SIZE_GAP_LB || classes;
    // A big hero is nobody's bully: the small heel is the one to be cut down, a story worth selling when he has the name (version 2, I502).
    if (rules === 2 && big.alignment === 'face' && small.alignment === 'heel') {
      const name = small.starPower > big.starPower;
      return { kind, favoured: big.id, fit: mismatch && name ? 'fair' : 'weak', reasons: [mismatch ? 'hero_size' : 'no_size_gap', name ? 'heel_name' : 'hero_name'] };
    }
    const rep = big.starPower > small.starPower, face = small.alignment === 'face';
    const reasons: PremiseReason[] = [mismatch ? 'size_gap' : 'no_size_gap', rep ? 'big_reputation' : 'small_reputation', face ? 'underdog_face' : 'underdog_heel'];
    const fit: PremiseFit = !mismatch ? 'weak' : rep && face ? 'strong' : rep || face ? 'fair' : 'weak';
    return { kind, favoured: small.id, fit, reasons };
  }
  if (kind === 'lastWord') {
    const [talker, other] = p.est.storytelling >= q.est.storytelling ? [p, q] : [q, p];
    const both = talker.est.storytelling >= TALK_FIT && other.est.storytelling >= TALK_FIT;
    const answer = talker.est.storytelling >= TALK_LEAD && other.est.physicality >= RING_ANSWER;
    const one = talker.est.storytelling >= TALK_FIT;
    const reason: PremiseReason = both ? 'two_talkers' : answer ? 'talker_vs_worker' : one ? 'one_talker' : 'no_talker';
    return { kind, favoured: talker.id, fit: both || answer ? 'strong' : one ? 'fair' : 'weak', reasons: [reason] };
  }
  const [vet, young] = p.careerMatches >= q.careerMatches ? [p, q] : [q, p];
  const vb = band(vet.careerMatches), yb = band(young.careerMatches);
  if (vb !== 'veteran') return { kind, favoured: young.id, fit: 'weak', reasons: ['no_veteran'] };
  if (yb === 'veteran') return { kind, favoured: young.id, fit: 'weak', reasons: ['two_veterans'] };
  return { kind, favoured: young.id, fit: yb === 'newcomer' ? 'strong' : 'fair', reasons: [yb === 'newcomer' ? 'veteran_newcomer' : 'veteran_midcareer'] };
}

/** Every premise's read for a pair, in `PREMISE_KINDS` order. */
export function readPremises(x: PremiseSubject, y: PremiseSubject, rules: PremiseVersion = 2): readonly PremiseRead[] {
  return PREMISE_KINDS.map((k) => readPremise(k, x, y, rules));
}

/**
 * The booker's pick for a program he starts (D178): a premise that fits it strongly, else one that fits fairly (`sim
 * premise`: strong fits alone were too rare for the circuit to show premises), or none. Among equally good fits he
 * prefers the one the promotion is running least right now (D182: `inUse`, the premises on its running programs and the
 * ones he has already picked this week), then the first in `PREMISE_KINDS` order; without `inUse` it's the first.
 */
export function bookerPremise(x: PremiseSubject, y: PremiseSubject, inUse?: ReadonlyMap<PremiseKind, number>, rules: PremiseVersion = 2): PremiseRead | null {
  const reads = readPremises(x, y, rules);
  const pick = (fit: PremiseFit) => {
    const fits = reads.filter((r) => r.fit === fit);
    if (!inUse || fits.length < 2) return fits[0];
    return fits.reduce((best, r) => ((inUse.get(r.kind) ?? 0) < (inUse.get(best.kind) ?? 0) ? r : best));
  };
  return pick('strong') ?? pick('fair') ?? null;
}

/** One match of the pair's week, as a premise reads it. */
export interface PremiseMatch {
  readonly winner?: string | null;
  readonly finish: FinishType | 'no_contest';
  readonly blowoff: boolean;
}

/**
 * How the week was booked against the premise (D178). The week's last non-blowoff match decides, as a meeting does:
 * - Cut Him Down to Size: the underdog winning clean stalls it (the question answered early); the big man winning clean
 *   counts against it and stalls it the second week running; any other result is the underdog surviving: on the route.
 * - Last Word: a promo between them is on the route; a second week running without one stalls it.
 * - The Old Guard: the prospect winning clean stalls it; any other result (the veteran's win, a narrow one) is the route.
 * A week with only a promo is neither, except for Last Word. A blowoff week is judged by its payoff instead.
 */
export function premiseWeek(p: ProgramPremise, week: { readonly matches: readonly PremiseMatch[]; readonly segment: boolean }): { verdict: PremiseVerdict; streak: number } {
  const last = week.matches.filter((m) => !m.blowoff).at(-1);
  if (p.kind === 'lastWord') {
    if (week.segment) return { verdict: 'route', streak: 0 };
    const streak = p.streak + 1;
    return { verdict: streak >= 2 ? 'stall' : 'neither', streak };
  }
  if (!last) return { verdict: 'neither', streak: p.streak };
  const clean = last.finish === 'clean';
  if (clean && last.winner === p.favoured) return { verdict: 'stall', streak: 0 };
  if (p.kind === 'size' && clean && last.winner) {
    const streak = p.streak + 1;
    return { verdict: streak >= 2 ? 'stall' : 'neither', streak };
  }
  return { verdict: 'route', streak: 0 };
}

/** The chapter's multiplier for a verdict (D178). */
export function premiseFactor(v: PremiseVerdict): number {
  return v === 'route' ? PREMISE_ROUTE : v === 'stall' ? PREMISE_STALL : 1;
}

/** The payoff the crowd wants, at the planned blowoff (D178): the underdog's or prospect's clean win; for Last Word any clean finish. */
export function premisePaidOff(p: Pick<ProgramPremise, 'kind' | 'favoured'>, blowoff: PremiseMatch): boolean {
  if (blowoff.finish !== 'clean' || !blowoff.winner) return false;
  return p.kind === 'lastWord' || blowoff.winner === p.favoured;
}

/** A premise starting on a program (D178). */
export function openPremise(read: Pick<PremiseRead, 'kind' | 'favoured' | 'fit'>): ProgramPremise {
  return Object.freeze({ kind: read.kind, favoured: read.favoured, fit: read.fit, streak: 0, routes: 0, stalls: 0 });
}

/** 1 (D178); 2 (I502) reads Cut Him Down to Size the other way round for a big face against a small heel. */
export type PremiseVersion = 1 | 2;
/** The premise rules a world plays under: its own from the day it starts, so a career under way isn't recast. */
export interface PremiseRules {
  readonly version: PremiseVersion;
}

/** A world under the premise rules (D178): set where the style rules start (`withStyle`). */
export function withPremises<T extends Pick<World, 'premises'>>(world: T, rules: true | PremiseVersion = 1): T {
  return Object.freeze({ ...world, premises: Object.freeze({ version: rules === 2 ? 2 as const : 1 as const }) });
}

/** A wrestler's premise subject from the world (the giant's billing follows his Special Attraction record). */
export function premiseSubject(world: Pick<World, 'identity'>, ch: Character, x: Pick<WrestlerState, 'alignment' | 'starPower' | 'careerMatches' | 'attraction'>, est: PremiseSubject['est']): PremiseSubject {
  return {
    id: ch.id, alignment: x.alignment, starPower: x.starPower, careerMatches: x.careerMatches, est,
    weightLb: billedWeight(world.identity.seed, ch, x.attraction?.kind === 'giant'),
    ...(ch.division === 'women' ? { women: true } : {}),
  };
}

/** The premise running on a pair's program, if any. */
export function premiseOf(r: Pick<Relationship, 'program'> | undefined): ProgramPremise | undefined {
  return r?.program?.premise;
}

/**
 * What's wrong with a week's premises (D178), as the tick checks them: only under the premise rules; each a known kind,
 * a pair booked against each other on this week's cards whose program (if one is running) has no premise yet, and one a pair.
 */
export function premiseProblems(
  premises: readonly PremiseChoice[] | undefined,
  rules: boolean,
  bouts: readonly { readonly wrestlers: readonly [string, string]; readonly blowoff?: boolean }[],
  programOf: (a: string, b: string) => unknown,
  /** Pairs declared feuds on these cards (D209): an owner's declared pair needn't be booked for its premise. */
  declared?: (a: string, b: string) => boolean,
): string[] {
  if (premises === undefined) return [];
  if (!rules) return ['this world has no premise rules, so the cards can carry no premise'];
  if (!Array.isArray(premises)) return ['premises must be a list'];
  const out: string[] = [];
  const seen = new Set<string>();
  const keyOf = ([x, y]: readonly [string, string]) => (x < y ? `${x}&${y}` : `${y}&${x}`);
  const booked = new Set(bouts.map((m) => keyOf(m.wrestlers)));
  const blowoffs = new Set(bouts.filter((m) => m.blowoff).map((m) => keyOf(m.wrestlers)));
  for (const p of premises) {
    if (!p || typeof p !== 'object' || typeof p.a !== 'string' || typeof p.b !== 'string') { out.push('a premise names two wrestlers'); continue; }
    if (!PREMISE_KINDS.includes(p.kind)) { out.push(`unknown premise ${String(p.kind)}`); continue; }
    const key = p.a < p.b ? `${p.a}&${p.b}` : `${p.b}&${p.a}`;
    if (p.a === p.b || (!booked.has(key) && !declared?.(p.a, p.b))) out.push(`premise ${p.kind}: ${p.a} and ${p.b} aren't booked against each other this week`);
    else if ((programOf(p.a, p.b) as { premise?: unknown } | null)?.premise) out.push(`premise ${p.kind}: ${p.a} and ${p.b} are already sold on a premise; it holds for the program`);
    if (blowoffs.has(key)) out.push(`premise ${p.kind}: ${p.a} and ${p.b} are being blown off this week; a premise is sold before the payoff`);
    if (seen.has(key)) out.push(`premise: ${p.a} and ${p.b} have more than one premise`);
    seen.add(key);
  }
  return out;
}

/**
 * The cards with only the premises they still carry (D178): a premise follows its pair, so when the owner's cards no
 * longer book that pair against each other, or book them for their blowoff, the premise falls away with the pairing.
 * The page applies this to the owner's cards (`stepWeek`); the tick still refuses such a premise from anyone else.
 */
export function keptPremises(cards: WeekCards): WeekCards {
  if (!cards.premises?.length) return cards;
  const matches = [...cards.loop.matches, ...(cards.big?.matches ?? [])];
  const keyOf = (x: string, y: string) => (x < y ? `${x}&${y}` : `${y}&${x}`);
  const booked = new Set(matches.map((m) => keyOf(m.wrestlers[0], m.wrestlers[1])));
  const blowoffs = new Set(matches.filter((m) => m.blowoff).map((m) => keyOf(m.wrestlers[0], m.wrestlers[1])));
  const premises = cards.premises.filter((p) => booked.has(keyOf(p.a, p.b)) && !blowoffs.has(keyOf(p.a, p.b)));
  if (premises.length === cards.premises.length) return cards;
  const { premises: _gone, ...rest } = cards;
  return premises.length ? { ...rest, premises } : rest;
}

/** The premises' titles, as the booker and the paper say them. */
export const PREMISE_TITLE: Readonly<Record<PremiseKind, string>> = Object.freeze({ size: 'Cut Him Down to Size', lastWord: 'Last Word', oldGuard: 'The Old Guard' });

/**
 * The booker on a premise feud's bout (D178): of his two ideas, the one that keeps the premise on track. Outside a
 * blowoff, an idea that would stall it gives way to one that doesn't; at a blowoff, the payoff the crowd wants wins out.
 * Both ideas already obey his rules (D165), so this never books what he wouldn't. Returns the index chosen (0: as usual).
 */
export function premiseIdea(p: ProgramPremise, ideas: readonly { readonly winner: string; readonly finish: FinishType }[], blowoff: boolean, segment: boolean): 0 | 1 {
  const [a, b] = ideas;
  if (!a || !b) return 0;
  if (blowoff) return !premisePaidOff(p, { ...a, blowoff: true }) && premisePaidOff(p, { ...b, blowoff: true }) ? 1 : 0;
  const v = (i: { winner: string; finish: FinishType }) => premiseWeek(p, { matches: [{ winner: i.winner, finish: i.finish, blowoff: false }], segment }).verdict;
  return v(a) === 'stall' && v(b) !== 'stall' ? 1 : 0;
}
