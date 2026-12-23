import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { RngSource } from '../core/rng';
import { assertFinite, clamp } from '../core/numeric';
import type { Character, FinishType, PairValues, PhaseChoices, Relationship, TraitName, WrestlerState } from '../model/types';
import { PHASE_WEIGHTS } from '../sim/phases';
import { DRAW_HEAT_BUILD, stipReset, type StipulationKind } from '../sim/stipulation';
import type { FallScore } from '../model/types';
import { PREMISE_OPEN, premiseFactor, premisePaidOff, premiseWeek, type PremiseKind, type PremiseVerdict, type ProgramPremise } from './premise';
import { PROMO_SHOWUP_COOL } from './promos';

/**
 * Relationships (spec §3): creation, heat, Affinity and private cooperation
 * memory. One record per pair, keyed by the sorted pair of IDs.
 */

export function pairKey(x: string, y: string): string {
  if (x === y) throw new Error(`pairKey: a character has no relationship with himself (${x})`);
  if (x.includes('|') || y.includes('|')) throw new Error('pairKey: "|" is not allowed in IDs');
  return x < y ? `${x}|${y}` : `${y}|${x}`;
}

/** Read a per-direction value by its holder's ID. */
export function directional(r: Pick<Relationship, 'a' | 'b'>, v: PairValues, holder: string): number {
  if (holder === r.a) return v.a;
  if (holder === r.b) return v.b;
  throw new Error(`${holder} is not in relationship ${r.a}|${r.b}`);
}

/** A_i←j: i's Affinity toward the other member of the pair. */
export function affinityOf(r: Pick<Relationship, 'a' | 'b' | 'affinity'>, holder: string): number {
  return directional(r, r.affinity, holder);
}

/** C_i←j: i's private memory of the other's cooperation (wrestler pairs only). */
export function coopOf(r: Pick<Relationship, 'a' | 'b' | 'coopMemory'>, holder: string): number {
  if (!r.coopMemory) throw new Error(`relationship ${r.a}|${r.b} has no cooperation memory (not two wrestlers)`);
  return directional(r, r.coopMemory, holder);
}

/** A trait's fixed value in M1: the start for wrestlers and recruits, the ceiling for staff (O24, O26). */
export function traitValue(ch: Pick<Character, 'traits' | 'source'>, t: TraitName): number {
  return ch.source === 'staff' ? ch.traits[t].ceiling : ch.traits[t].start;
}

// ---- §3.1 creation -----------------------------------------------------------

export interface CreateInput {
  readonly a: Pick<Character, 'id' | 'traits' | 'source'>;
  readonly b: Pick<Character, 'id' | 'traits' | 'source'>;
  /** Wrestler state when the character wrestles; heat and cooperation memory exist only for wrestler pairs. */
  readonly wa: Pick<WrestlerState, 'grades' | 'doBusiness'> | null;
  readonly wb: Pick<WrestlerState, 'grades' | 'doBusiness'> | null;
  readonly week: number;
}

/**
 * Heat Base (always > 1): skill = mean(Story_i, Persona_i, Story_j, Persona_j)/100;
 *   u = clamp(0.35 + 0.30 × (skill − 0.5) × 2 + 0.18 z, 0, 1);  B = 1.02 + 0.23 u
 */
export function heatBase(storyA: number, personaA: number, storyB: number, personaB: number, z: number): number {
  const skill = (storyA + personaA + storyB + personaB) / 400;
  const u = clamp(0.35 + 0.3 * (skill - 0.5) * 2 + 0.18 * z, 0, 1);
  return 1.02 + 0.23 * u;
}

/** Starting Affinity: clamp(50 + 10z + 0.1·(mean Charisma − 50) − 0.1·(mean Ego − 50), 0, 100). */
export function startingAffinity(meanCharisma: number, meanEgo: number, z: number): number {
  return clamp(50 + 10 * z + 0.1 * (meanCharisma - 50) - 0.1 * (meanEgo - 50), 0, 100);
}

/**
 * Create a relationship. Draws (stream: relationship): the heat z (wrestler
 * pairs only), then the Affinity z, which both directions share at creation
 * [override O32]. Cooperation memory C_i←j = DoBusiness_j / 100 (wrestler pairs).
 */
export function createRelationship(input: CreateInput, rng: RngSource): Relationship {
  const [lo, hi] = input.a.id < input.b.id ? [input.a, input.b] : [input.b, input.a];
  const [wlo, whi] = input.a.id < input.b.id ? [input.wa, input.wb] : [input.wb, input.wa];
  const wrestlers = wlo !== null && whi !== null;
  const heat = wrestlers
    ? { base: heatBase(wlo.grades.storytelling.value, wlo.grades.persona.value, whi.grades.storytelling.value, whi.grades.persona.value, rng.normal()), exponent: 0 }
    : null;
  const aff = startingAffinity((traitValue(lo, 'charisma') + traitValue(hi, 'charisma')) / 2, (traitValue(lo, 'ego') + traitValue(hi, 'ego')) / 2, rng.normal());
  return {
    key: pairKey(lo.id, hi.id),
    a: lo.id,
    b: hi.id,
    createdWeek: input.week,
    heat,
    affinity: { a: aff, b: aff },
    coopMemory: wrestlers ? { a: whi.doBusiness / 100, b: wlo.doBusiness / 100 } : null,
    program: null,
    storyAngleWeeksLeft: 0,
    lastWorkedWeek: null,
  };
}

export const createEntry = defineEntry<{ story: [number, number]; persona: [number, number]; charisma: [number, number]; ego: [number, number]; doBusiness: [number, number] }, { base: number; affinity: number; coopAB: number; coopBA: number }>({
  id: 'rel.create',
  specSection: '3.1',
  description: 'Creates a relationship at first interaction: a heat Base above 1 from both wrestlers\' storytelling and persona plus natural chemistry, a starting Affinity, and private trust set to each other\'s Do Business.',
  formulaText: [
    'skill = mean(Story_i, Persona_i, Story_j, Persona_j)/100;  u = clamp(0.35 + 0.30 × (skill − 0.5) × 2 + 0.18 z, 0, 1);  B = 1.02 + 0.23 u;  E = 0',
    'A_i←j = A_j←i = clamp(50 + 10 z′ + 0.1·(mean Charisma − 50) − 0.1·(mean Ego − 50))  (one z′ for both directions [override O32])',
    'C_i←j = DoBusiness_j / 100;  heat and cooperation memory exist for wrestler pairs only',
    'created when two characters first share employment or interact [override O31]',
  ].join('\n'),
  constants: [],
  compute: (i, _c: Constants, rng?: RngSource) => {
    if (!rng) throw new Error('rel.create needs an RNG stream');
    const base = heatBase(i.story[0], i.persona[0], i.story[1], i.persona[1], rng.normal());
    const affinity = startingAffinity((i.charisma[0] + i.charisma[1]) / 2, (i.ego[0] + i.ego[1]) / 2, rng.normal());
    return { base, affinity, coopAB: i.doBusiness[1] / 100, coopBA: i.doBusiness[0] / 100 };
  },
  boundaryCases: [
    { input: { story: [50, 50], persona: [50, 50], charisma: [50, 50], ego: [50, 50], doBusiness: [70, 30] }, rng: { normals: [0, 0] }, expected: { base: 1.02 + 0.23 * 0.35, affinity: 50, coopAB: 0.3, coopBA: 0.7 }, note: 'average pair: B = 1.1005, Affinity 50; each trusts the other at his Do Business' },
    { input: { story: [100, 100], persona: [100, 100], charisma: [50, 50], ego: [50, 50], doBusiness: [70, 70] }, rng: { normals: [3, 0] }, expected: (o) => Math.abs(o.base - 1.25) < 1e-12, note: 'great workers with strong chemistry hit the top: B = 1.25 (natural rivalry)' },
    { input: { story: [0, 0], persona: [0, 0], charisma: [50, 50], ego: [50, 50], doBusiness: [70, 70] }, rng: { normals: [-3, 0] }, expected: (o) => Math.abs(o.base - 1.02) < 1e-12, note: 'the floor: B = 1.02 (slow builder), still above 1' },
    { input: { story: [50, 50], persona: [50, 50], charisma: [90, 90], ego: [10, 10], doBusiness: [70, 70] }, rng: { normals: [0, 0] }, expected: (o) => Math.abs(o.affinity - 58) < 1e-12, note: 'charismatic, humble pair start friendlier: 50 + 4 + 4' },
    { input: { story: [50, 50], persona: [50, 50], charisma: [50, 50], ego: [50, 50], doBusiness: [70, 70] }, rng: { normals: [0, 6] }, expected: (o) => o.affinity === 100, note: 'Affinity is clamped to 100' },
  ],
});

// ---- §3.2 heat -----------------------------------------------------------------

export function heatValue(base: number, exponent: number): number {
  if (!(base > 1)) throw new Error(`heat base must be > 1, got ${base}`);
  if (!(exponent >= 0)) throw new Error(`heat exponent must be ≥ 0, got ${exponent}`);
  return Math.pow(base, exponent);
}

/** The exponent once something moves a pair's heat by `by`, as the page counts it: never below none, or past the most the two can draw. */
export function heatMoved(heat: { readonly base: number; readonly exponent: number }, by: number, c: Constants): number {
  const now = heatValue(heat.base, heat.exponent), most = Math.max(now, heatValue(heat.base, c.HEAT_E_MAX));
  return Math.log(Math.min(most, Math.max(1, now + by))) / Math.log(heat.base);
}

/** Display grade: 50 + 50 × tanh(ln(Heat) / 0.5). */
export function heatDisplay(heat: number): number {
  return 50 + 50 * Math.tanh(Math.log(heat) / 0.5);
}

export const heatEntry = defineEntry<{ base: number; exponent: number }, { heat: number; display: number }>({
  id: 'rel.heat',
  specSection: '3.2',
  description: 'Crowd investment in a pair\'s conflict: Heat = Base ^ Exponent, never below 1, shown as a grade.',
  formulaText: 'Heat = B ^ E  (B > 1, E ≥ 0, so Heat ≥ 1);  display grade = 50 + 50 × tanh(ln(Heat) / 0.5)',
  constants: [],
  compute: ({ base, exponent }: { base: number; exponent: number }, _c: Constants) => {
    const heat = heatValue(base, exponent);
    return { heat, display: heatDisplay(heat) };
  },
  boundaryCases: [
    { input: { base: 1.1, exponent: 0 }, expected: { heat: 1, display: 50 }, note: 'a new pair: Heat 1, grade 50' },
    { input: { base: 1.1, exponent: 5.7 }, expected: (o) => Math.abs(o.heat - 1.72) < 0.005 && o.display > 80, note: 'spec target: six strong weeks at B = 1.10 → Heat ≈ 1.72' },
    { input: { base: 1.25, exponent: 8 }, expected: (o) => Math.abs(o.heat - 5.9605) < 1e-3, note: 'the asymptote of a natural rivalry' },
  ],
});

export interface ChapterInput {
  /** Mean unrounded stars of the pair's matches this week; 0 if they only had a segment. */
  readonly avgStars: number;
  readonly segment: boolean;
  /** Announcer Framing, 0–100. */
  readonly framing: number;
  /** The promo's speaker's Talk (Storytelling), 0–100 (D164); absent: an average speaker. */
  readonly speaker?: number;
  /** Under the promo rules (D211): the promo term in place of [segment] (0 for a self push); absent: [segment]. */
  readonly promoTerm?: number;
}

/**
 * How much the speaker's Talk scales a promo's part of the chapter (D164): 1 for an average speaker (Talk 50), from
 * 0.75 for the worst to 1.25 for the best. A promo with no speaker named counts as an average one.
 */
export const SPEAKER_SLOPE = 0.5;
export function speakerMult(talk: number | undefined): number {
  return talk === undefined ? 1 : 1 + SPEAKER_SLOPE * ((clamp(assertFinite(talk, 'speaker talk'), 0, 100) - 50) / 100);
}

/**
 * chapter = clamp(0.4 + 0.6 × (avg_stars/5) + 0.3 × [segment] × framing_mult × speaker_mult, 0, 1.5);
 * framing_mult = 0.8 + 0.4 × Framing/100; speaker_mult = 1 + 0.5 × (Talk − 50)/100 (D164).
 */
export function chapterValue({ avgStars, segment, framing, speaker, promoTerm }: ChapterInput): number {
  const framingMult = 0.8 + 0.4 * (clamp(framing, 0, 100) / 100);
  const term = promoTerm === undefined ? (segment ? 1 : 0) : assertFinite(promoTerm, 'promo term');
  return clamp(0.4 + 0.6 * (assertFinite(avgStars, 'avg stars') / 5) + 0.3 * term * framingMult * speakerMult(speaker), 0, 1.5);
}

export interface BuildupInput {
  readonly exponent: number;
  readonly chapter: number;
  /** Booker Long-Term Planning, 0–100. */
  readonly longTermPlanning: number;
  readonly storyAngle: boolean;
}

/** E += G × (0.8 + 0.4 × LTP/100) × (1 − E/E_MAX) × chapter × story_mult;  story_mult = 1.3 during a story angle. */
export function buildup({ exponent, chapter, longTermPlanning, storyAngle }: BuildupInput, c: Constants): number {
  return exponent + c.HEAT_G * (0.8 + 0.4 * (clamp(longTermPlanning, 0, 100) / 100)) * (1 - exponent / c.HEAT_E_MAX) * chapter * (storyAngle ? 1.3 : 1);
}

export const buildupEntry = defineEntry<BuildupInput & { weeks?: number }, number>({
  id: 'rel.heat.weekly_buildup',
  specSection: '3.2',
  description: 'Each week a pair works or has a segment, its heat builds with diminishing returns, faster with good matches, a framed segment and long-term planning.',
  formulaText: [
    'chapter = clamp(0.4 + 0.6 × (avg_stars_week/5) + 0.3 × [segment] × framing_mult × speaker_mult, 0, 1.5);  framing_mult = 0.8 + 0.4 × Framing/100;  speaker_mult = 1 + 0.5 × (Talk − 50)/100 (D164)',
    'E += HEAT_G × (0.8 + 0.4 × LongTermPlanning/100) × (1 − E/HEAT_E_MAX) × chapter × story_mult  (story_mult 1.3 in a story angle)',
    'one update per pair per week, only if the pair worked or had a segment',
  ].join('\n'),
  constants: ['HEAT_G', 'HEAT_E_MAX'],
  compute: ({ weeks, ...i }: BuildupInput & { weeks?: number }, c: Constants) => {
    let e = i.exponent;
    for (let w = 0; w < (weeks ?? 1); w++) e = buildup({ ...i, exponent: e }, c);
    return e;
  },
  boundaryCases: [
    { input: { exponent: 0, chapter: 1, longTermPlanning: 50, storyAngle: false }, expected: 1.5, note: 'first strong chapter at average planning: E 0 → 1.5' },
    { input: { exponent: 0, chapter: 1, longTermPlanning: 50, storyAngle: false, weeks: 6 }, expected: (e) => Math.abs(e - 5.70) < 0.01, note: 'spec target: six chapters of 1.0 → E ≈ 5.7 (Heat ≈ 1.72 at B = 1.10)' },
    { input: { exponent: 4, chapter: 1, longTermPlanning: 50, storyAngle: false }, expected: 4.75, note: 'diminishing: at E = 4 a full chapter adds half as much' },
    { input: { exponent: 0, chapter: 1, longTermPlanning: 100, storyAngle: true }, expected: 1.5 * 1.2 * 1.3, note: 'top planning and a story angle: × 1.2 × 1.3' },
    { input: { exponent: 2, chapter: 0, longTermPlanning: 50, storyAngle: false }, expected: 2, note: 'a zero chapter adds nothing' },
    { input: { exponent: 0, chapter: chapterValue({ avgStars: 0, segment: true, framing: 50, speaker: 100 }), longTermPlanning: 50, storyAngle: false }, expected: (e) => Math.abs(e - 1.5 * (0.4 + 0.3 * 1.25)) < 1e-9, note: 'a promo alone by the best talker (D164): chapter 0.4 + 0.3 × 1.25' },
    { input: { exponent: 0, chapter: chapterValue({ avgStars: 0, segment: true, framing: 50, speaker: 50 }), longTermPlanning: 50, storyAngle: false }, expected: (e) => Math.abs(e - 1.5 * 0.7) < 1e-9, note: 'a promo alone by an average talker: chapter 0.7, as before D164' },
    { input: { exponent: 0, chapter: chapterValue({ avgStars: 2, segment: false, framing: 50 }), longTermPlanning: 50, storyAngle: false }, expected: 1.5 * 0.64, note: 'an ordinary 2★ week without a segment: chapter 0.64' },
  ],
});

export type ActualFinish = FinishType | 'no_contest';

/**
 * How a finish leaves an ongoing feud [override O106]: a clean finish settles a little of the score, a dirty one or a DQ
 * leaves it unresolved and builds more. Multiplies the week's buildup (a blown finish, a no contest, counts as 1).
 */
export function finishBuild(f: ActualFinish, c: Constants): number {
  return f === 'clean' ? c.FINISH_BUILD_CLEAN : f === 'dirty' ? c.FINISH_BUILD_DIRTY : f === 'dq' ? c.FINISH_BUILD_DQ : f === 'draw' ? DRAW_HEAT_BUILD : 1;
}

export const finishBuildEntry = defineEntry<{ finishes: ActualFinish[] }, number>({
  id: 'rel.heat.finish_build',
  specSection: '3.2',
  description: 'In an ongoing feud the finish shapes the week\'s buildup: clean settles a little of the score, dirty or a DQ leaves it unresolved and builds more.',
  formulaText: [
    'finish_build = mean over the week\'s non-blowoff matches of: clean FINISH_BUILD_CLEAN · dirty FINISH_BUILD_DIRTY · DQ FINISH_BUILD_DQ · time-limit draw DRAW_HEAT_BUILD (1.25; D150) · no contest 1',
    'E += HEAT_G × (0.8 + 0.4 × LTP/100) × (1 − E/E_MAX) × chapter × finish_build × story_mult  [override O106]',
  ].join('\n'),
  constants: ['FINISH_BUILD_CLEAN', 'FINISH_BUILD_DIRTY', 'FINISH_BUILD_DQ'],
  compute: ({ finishes }: { finishes: ActualFinish[] }, c: Constants) => (finishes.length ? finishes.reduce((a, f) => a + finishBuild(f, c), 0) / finishes.length : 1),
  boundaryCases: [
    { input: { finishes: ['clean'] }, expected: 0.9, note: 'a clean week settles a little: buildup × 0.90' },
    { input: { finishes: ['dirty', 'dirty'] }, expected: 1.05, note: 'dirty finishes keep it unresolved: × 1.05' },
    { input: { finishes: ['dq'] }, expected: 1.1, note: 'a DQ leaves it most unresolved: × 1.10' },
    { input: { finishes: [] }, expected: 1, note: 'no matches (a segment only): no finish effect' },
    { input: { finishes: ['draw'] }, expected: 1.25, note: 'a time-limit draw builds most: the crowd wants the rematch (D150)' },
  ],
});

/** Finish factor (spec §4.8): clean 1.0 · dirty 0.6 · DQ/count-out 0.3 · no contest or time-limit draw 0. */
export function finishFactor(f: ActualFinish): number {
  return f === 'clean' ? 1 : f === 'dirty' ? 0.6 : f === 'dq' ? 0.3 : 0;
}

/**
 * Planned blowoff: reset = max(R_MIN, clamp((stars − 2)/3, 0, 1)) × finish_factor, then × the stipulation's reset, capped
 * at 1 (D150): a cage cashes in more of the feud, and loser leaves town settles it.
 */
export function blowoffReset(stars: number, finish: ActualFinish, c: Constants, stip?: StipulationKind): number {
  return stipReset(Math.max(c.HEAT_R_MIN, clamp((stars - 2) / 3, 0, 1)) * finishFactor(finish), stip);
}

/** Loop matches: reset = 0.5 × clamp((avg_stars − 3)/2, 0, 1) × finish_factor. */
export function loopReset(avgStars: number, meanFinishFactor: number): number {
  return 0.5 * clamp((avgStars - 3) / 2, 0, 1) * meanFinishFactor;
}

export const spendEntry = defineEntry<{ kind: 'blowoff' | 'loop'; stars: number; finish: ActualFinish }, number>({
  id: 'rel.heat.spend',
  specSection: '3.2',
  description: 'Heat is spent after buildup: a planned blowoff always spends at least half (by finish), and loop matches spend only when very good. Returns the share of E spent.',
  formulaText: [
    'planned blowoff: reset = max(HEAT_R_MIN, clamp((stars − 2)/3, 0, 1)) × finish_factor',
    'loop matches: reset = 0.5 × clamp((avg_stars_week − 3)/2, 0, 1) × finish_factor',
    'E ← E × (1 − reset);  finish factor: clean 1.0 · dirty 0.6 · DQ/count-out 0.3 · no contest or draw 0',
    'a blowoff\'s stipulation multiplies its reset, capped at 1: no DQ × 1.15 · cage × 1.3 · loser leaves town all of it (D150)',
  ].join('\n'),
  constants: ['HEAT_R_MIN'],
  compute: ({ kind, stars, finish }: { kind: 'blowoff' | 'loop'; stars: number; finish: ActualFinish }, c: Constants) =>
    kind === 'blowoff' ? blowoffReset(stars, finish, c) : loopReset(stars, finishFactor(finish)),
  boundaryCases: [
    { input: { kind: 'blowoff', stars: 2, finish: 'clean' }, expected: 0.5, note: 'blowoff at exactly 2★: the floor R_MIN spends half' },
    { input: { kind: 'blowoff', stars: 1, finish: 'clean' }, expected: 0.5, note: 'a disappointing blowoff still spends half' },
    { input: { kind: 'blowoff', stars: 3.5, finish: 'clean' }, expected: 0.5, note: '3.5★: (3.5 − 2)/3 = 0.5, equal to the floor' },
    { input: { kind: 'blowoff', stars: 5, finish: 'clean' }, expected: 1, note: 'blowoff at 5★, clean: all the heat is spent' },
    { input: { kind: 'blowoff', stars: 5, finish: 'dirty' }, expected: 0.6, note: 'dirty finish spends 60% of what a clean one would' },
    { input: { kind: 'blowoff', stars: 5, finish: 'dq' }, expected: 0.3, note: 'DQ keeps most of the heat' },
    { input: { kind: 'blowoff', stars: 5, finish: 'no_contest' }, expected: 0, note: 'a no contest spends nothing' },
    { input: { kind: 'loop', stars: 3, finish: 'clean' }, expected: 0, note: 'loop matches at 3★ spend nothing' },
    { input: { kind: 'loop', stars: 5, finish: 'clean' }, expected: 0.5, note: 'a 5★ loop week spends half' },
    { input: { kind: 'loop', stars: 4, finish: 'dq' }, expected: 0.5 * 0.5 * 0.3, note: '4★ loop week with DQ finishes' },
  ],
});

export const stalenessEntry = defineEntry<{ exponent: number; programWeeks: number | null; worked: boolean; sameTownRepeats: number }, number>({
  id: 'rel.heat.staleness',
  specSection: '3.2',
  description: 'Feuds cool off: a program past its maximum run loses heat each extra week, repeating a town in one week costs heat, and weeks apart decay it.',
  formulaText: [
    'program running > MAX_RUN weeks without a blowoff: E −= 0.4 per extra week',
    'pair booked in the same town twice in one week: E −= 0.25 per repeat',
    'week with no match or segment: E ← E × 0.95;  then clamp E ≥ 0',
  ].join('\n'),
  constants: ['MAX_RUN'],
  compute: ({ exponent, programWeeks, worked, sameTownRepeats }: { exponent: number; programWeeks: number | null; worked: boolean; sameTownRepeats: number }, c: Constants) =>
    staleAndDecay(exponent, programWeeks, worked, sameTownRepeats, c),
  boundaryCases: [
    { input: { exponent: 5, programWeeks: 10, worked: true, sameTownRepeats: 0 }, expected: 5, note: 'week 10 of a program: not stale yet' },
    { input: { exponent: 5, programWeeks: 11, worked: true, sameTownRepeats: 0 }, expected: 4.6, note: 'week 11: stale, −0.4' },
    { input: { exponent: 5, programWeeks: 3, worked: true, sameTownRepeats: 1 }, expected: 4.75, note: 'same town twice in a week: −0.25' },
    { input: { exponent: 5, programWeeks: null, worked: false, sameTownRepeats: 0 }, expected: 4.75, note: 'a week apart: × 0.95' },
    { input: { exponent: 0.2, programWeeks: 30, worked: true, sameTownRepeats: 0 }, expected: 0, note: 'E never goes below 0' },
  ],
});

export function staleAndDecay(exponent: number, programWeeks: number | null, worked: boolean, sameTownRepeats: number, c: Constants): number {
  let e = exponent;
  if (!worked) e *= 0.95;
  else {
    if (programWeeks !== null && programWeeks > c.MAX_RUN) e -= 0.4;
    e -= 0.25 * sameTownRepeats;
  }
  return Math.max(0, e);
}

export interface PairWeekMatch {
  readonly stars: number | null;
  /** The night's winner (null: none) and length, for the pair's meetings (D165). */
  readonly winner?: string | null;
  readonly minutes?: number;
  readonly big?: boolean;
  readonly finish: ActualFinish;
  readonly blowoff: boolean;
  readonly townId: string;
  /** The stipulation it ran under (D150). */
  readonly stip?: StipulationKind;
  /** A falls match's score as it went (D207). */
  readonly falls?: FallScore;
  /** Under the town rules (D182 release 2): the card's main event or semi-main, the bouts a town remembers. */
  readonly featured?: boolean;
}

export interface PairWeek {
  readonly matches: readonly PairWeekMatch[];
  readonly segment: boolean;
  /** The promo's speaker's Talk, 0–100 (D164): the best of the week's speakers on the pair; absent: average. */
  readonly speaker?: number;
  /** A returning wrestler's head start (D150): the week's buildup × (1 + this); absent: none. */
  readonly returnBoost?: number;
  /** Under the promo rules (D211): the week's promo term on the pair (the sum of its promos' terms); absent: [segment]. */
  readonly promoTerm?: number;
  /** Under the promo rules (D211): self pushes aimed at this pair's rival this week, each cooling the heat a little. */
  readonly showUp?: number;
}

export interface HeatWeekResult {
  readonly heat: { readonly base: number; readonly exponent: number };
  readonly program: Relationship['program'];
  readonly before: number;
  readonly chapter: number | null;
  readonly reset: number;
  readonly blowoff: boolean;
  readonly stale: boolean;
  readonly rated: boolean;
  readonly programStarted: boolean;
  readonly programEnded: 'blowoff' | 'apart' | null;
  /**
   * The premise's week (D178), when the program is sold on one: how the week was booked against it (null in a blowoff week
   * or before ratings), whether it opened this week, and at a blowoff whether the crowd got the payoff it wanted.
   */
  readonly premise?: { readonly kind: PremiseKind; readonly verdict: PremiseVerdict | null; readonly opened: boolean; readonly paidOff?: boolean };
}

/**
 * One week of heat for a wrestler pair (spec §3.2; brief §3a: one update per
 * pair per week). Order [overrides O34, O35]:
 *  1. worked (a match or segment): program starts or adds a week;
 *     buildup from the week's chapter (a promo-only week under the rotate rules reads the last weeknight rating); then spend: the blowoff spend if a
 *     planned blowoff was worked, otherwise the loop spend over the other matches;
 *     then staleness (programs past MAX_RUN), same-town repeats; a blowoff ends the program
 *  2. apart: E × 0.95 and the program ends (the booker moved on) [override O33]
 * A week whose matches have no star rating yet (before step 5) skips buildup and
 * spend but still counts as worked.
 */
export function heatWeek(
  rel: Pick<Relationship, 'heat' | 'program' | 'storyAngleWeeksLeft' | 'lastLoopStars'>,
  week: number,
  record: PairWeek | null,
  staff: { longTermPlanning: number; framing: number },
  c: Constants,
  /** A premise chosen for this pair this week (D178): it opens with the program, or on a running one that has none. */
  opening?: ProgramPremise,
): HeatWeekResult {
  if (!rel.heat) throw new Error('heatWeek: this pair has no heat (not two wrestlers)');
  const before = rel.heat.exponent;
  const worked = record !== null && (record.matches.length > 0 || record.segment);
  if (!worked) {
    return {
      heat: { base: rel.heat.base, exponent: staleAndDecay(before, null, false, 0, c) },
      program: null,
      before, chapter: null, reset: 0, blowoff: false, stale: false, rated: true,
      programStarted: false,
      programEnded: rel.program ? 'apart' : null,
    };
  }
  const programStarted = rel.program === null;
  // The premise (D178): the running program's, or one opening this week (with the program, or on one that has none).
  const opened = !rel.program?.premise && opening !== undefined;
  const p0 = rel.program?.premise ?? opening;
  let premise = p0;
  let premiseWeekResult: HeatWeekResult['premise'];
  const rated = record.matches.every((m) => m.stars !== null);
  const blow = record.matches.find((m) => m.blowoff);
  let e = before;
  let chapter: number | null = null;
  let reset = 0;
  if (rated) {
    const stars = record.matches.map((m) => m.stars!);
    // A promo-only week builds on the program's last weeknight match when the rotate loop kept its rating (I410).
    const avg = stars.length ? stars.reduce((x, y) => x + y, 0) / stars.length : rel.lastLoopStars ?? 0;
    chapter = chapterValue({ avgStars: avg, segment: record.segment, framing: staff.framing, ...(record.speaker !== undefined ? { speaker: record.speaker } : {}), ...(record.promoTerm !== undefined ? { promoTerm: record.promoTerm } : {}) });
    // The finish shapes an ongoing feud's buildup [override O106]; a blowoff week is judged by its spend instead.
    const ongoing = blow ? [] : record.matches;
    const fb = ongoing.length ? ongoing.reduce((x, m) => x + finishBuild(m.finish, c), 0) / ongoing.length : 1;
    // A premise's week (D178): the route builds more, a stall less, and the opening week follows the fit.
    let pf = 1;
    if (p0) {
      if (blow) {
        premiseWeekResult = { kind: p0.kind, verdict: null, opened, paidOff: premisePaidOff(p0, blow) };
      } else {
        const pw = premiseWeek(p0, record);
        pf = premiseFactor(pw.verdict);
        premise = Object.freeze({ ...p0, streak: pw.streak, routes: p0.routes + (pw.verdict === 'route' ? 1 : 0), stalls: p0.stalls + (pw.verdict === 'stall' ? 1 : 0) });
        premiseWeekResult = { kind: p0.kind, verdict: pw.verdict, opened };
      }
      if (opened) pf *= PREMISE_OPEN[p0.fit];
    }
    // A self push with no bout between the pair gives the feud nothing that week (D211, cost a): no chapter to build on.
    const nothing = record.matches.length === 0 && record.promoTerm === 0;
    if (nothing) chapter = 0;
    else e = buildup({ exponent: e, chapter: chapter * fb * pf * (1 + (record.returnBoost ?? 0)), longTermPlanning: staff.longTermPlanning, storyAngle: rel.storyAngleWeeksLeft > 0 }, c);
    // A self push at the rival shows him up (D211): the feud cools a little for each.
    if (record.showUp) e *= (1 - PROMO_SHOWUP_COOL) ** record.showUp;
    if (blow) reset = blowoffReset(blow.stars!, blow.finish, c, blow.stip);
    else {
      const ms = record.matches.filter((m) => !m.blowoff);
      if (ms.length) {
        const avgLoop = ms.reduce((x, m) => x + m.stars!, 0) / ms.length;
        const ff = ms.reduce((x, m) => x + finishFactor(m.finish), 0) / ms.length;
        reset = loopReset(avgLoop, ff);
      }
    }
    e *= 1 - reset;
  }
  const towns = new Map<string, number>();
  for (const m of record.matches) towns.set(m.townId, (towns.get(m.townId) ?? 0) + 1);
  const repeats = [...towns.values()].reduce((x, n) => x + Math.max(0, n - 1), 0);
  const program = rel.program
    ? { startWeek: rel.program.startWeek, weeks: rel.program.weeks + 1, ...(premise ? { premise } : {}) }
    : { startWeek: week, weeks: 1, ...(premise ? { premise } : {}) };
  if (p0 && !premiseWeekResult) premiseWeekResult = { kind: p0.kind, verdict: null, opened };
  const stale = !blow && program.weeks > c.MAX_RUN;
  e = staleAndDecay(e, blow ? null : program.weeks, true, repeats, c);
  return {
    heat: { base: rel.heat.base, exponent: e },
    program: blow ? null : program,
    before, chapter, reset, blowoff: blow !== undefined, stale, rated, programStarted,
    programEnded: blow ? 'blowoff' : null,
    ...(premiseWeekResult ? { premise: premiseWeekResult } : {}),
  };
}

// ---- §3.3 Affinity and §3.4 cooperation memory ---------------------------------

/** ΔA_i←j per phase: both cooperated +0.45 · i cooperated, j competed −1.2 · i competed, j cooperated −0.3 · both competed −0.45. */
export function affinityPhaseDelta(iCoop: boolean, jCoop: boolean): number {
  return iCoop ? (jCoop ? 0.45 : -1.2) : jCoop ? -0.3 : -0.45;
}

/** Phase-weighted ΔA_i←j for one match. */
export function affinityMatchDelta(ci: PhaseChoices, cj: PhaseChoices): number {
  return PHASE_WEIGHTS.reduce((s, w, k) => s + w * affinityPhaseDelta(ci[k]!, cj[k]!), 0);
}

export const affinityMatchEntry = defineEntry<{ ci: PhaseChoices; cj: PhaseChoices }, number>({
  id: 'rel.affinity.match',
  specSection: '3.3',
  description: 'After a match, a wrestler\'s off-screen bond with his opponent moves by how they treated each other in each phase, weighted by phase.',
  formulaText: [
    'ΔA_i←j = Σ_k w_k × table(i_k, j_k);  w = 0.10 / 0.25 / 0.25 / 0.40',
    'table: both cooperated +0.45 · i cooperated, j competed −1.2 · i competed, j cooperated −0.3 · both competed −0.45',
    'applied at the end of the week (brief §3a); the blown-finish shock is §4.9\'s',
  ].join('\n'),
  constants: [],
  compute: ({ ci, cj }: { ci: PhaseChoices; cj: PhaseChoices }, _c: Constants) => affinityMatchDelta(ci, cj),
  boundaryCases: [
    { input: { ci: [true, true, true, true], cj: [true, true, true, true] }, expected: 0.45, note: 'a full cooperative match equals the table: +0.45' },
    { input: { ci: [true, true, true, true], cj: [false, false, false, false] }, expected: -1.2, note: 'used for a whole match: −1.2' },
    { input: { ci: [false, false, false, false], cj: [true, true, true, true] }, expected: -0.3, note: 'the one who used him: −0.3' },
    { input: { ci: [true, true, true, true], cj: [true, false, true, true] }, expected: 0.75 * 0.45 + 0.25 * -1.2, note: 'stiffed only in the heat phase (w = 0.25)' },
  ],
});

/** coop_private_j = phase-weighted cooperation with ordinary weights (the finish is not up-weighted). */
export function coopPrivate(cj: PhaseChoices): number {
  return PHASE_WEIGHTS.reduce((s, w, k) => s + (cj[k] ? w : 0), 0);
}

export const coopEntry = defineEntry<{ memory: number; cj: PhaseChoices }, number>({
  id: 'rel.coop_history',
  specSection: '3.4',
  description: 'Each wrestler privately remembers how his opponent worked, as a moving average of the opponent\'s cooperation with ordinary phase weights.',
  formulaText: 'after each match: C_i←j ← 0.9 × C_i←j + 0.1 × coop_private_j;  coop_private_j = Σ_k w_k × [j cooperated in phase k]',
  constants: [],
  compute: ({ memory, cj }: { memory: number; cj: PhaseChoices }, _c: Constants) => 0.9 * memory + 0.1 * coopPrivate(cj),
  boundaryCases: [
    { input: { memory: 0.7, cj: [true, true, true, true] }, expected: 0.73, note: 'a clean match nudges trust up' },
    { input: { memory: 0.7, cj: [false, false, false, false] }, expected: 0.63, note: 'a stiff match costs trust' },
    { input: { memory: 0.7, cj: [true, false, false, true] }, expected: 0.63 + 0.1 * 0.5, note: 'stiff in the middle, honest at the finish: remembered at ordinary weights' },
  ],
});

/** Weekly drift: A ← clamp(A + 0.01 × (50 − A) + 0.5 z, 0, 100). */
export function affinityDrift(a: number, z: number): number {
  return clamp(a + 0.01 * (50 - a) + 0.5 * z, 0, 100);
}

export const affinityWeeklyEntry = defineEntry<{ affinity: number }, number>({
  id: 'rel.affinity.weekly',
  specSection: '3.3',
  description: 'Every week each direction of Affinity wanders a little and reverts 1% toward 50.',
  formulaText: 'A ← clamp(A + 0.01 × (50 − A) + 0.5 × N(0,1), 0, 100)  (weekly drift, both directions, current employees only)',
  constants: [],
  compute: ({ affinity }: { affinity: number }, _c: Constants, rng?: RngSource) => {
    if (!rng) throw new Error('rel.affinity.weekly needs an RNG stream');
    return affinityDrift(affinity, rng.normal());
  },
  boundaryCases: [
    { input: { affinity: 50 }, rng: { normals: [0] }, expected: 50, note: 'at 50 with no noise: unchanged' },
    { input: { affinity: 90 }, rng: { normals: [0] }, expected: 89.6, note: 'reverts 1% of the gap toward 50' },
    { input: { affinity: 50 }, rng: { normals: [1] }, expected: 50.5, note: 'random walk σ = 0.5' },
    { input: { affinity: 99.9 }, rng: { normals: [3] }, expected: 100, note: 'clamped to 100' },
  ],
});
