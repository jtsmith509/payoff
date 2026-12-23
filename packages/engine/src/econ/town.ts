import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { RngSource } from '../core/rng';
import { clamp } from '../core/numeric';
import type { FinishType } from '../model/types';

/**
 * Town buzz (spec §5.4) and popularity (spec §5.8). Each town updates once a
 * week, even without a show (buzz still decays).
 */

/** Crowd (buzz) cost of a finish (spec §4.8): clean 0 · dirty or a time-limit draw (D150) −FINISH_COST_DIRTY · DQ −FINISH_COST_DQ · no contest −FINISH_COST_NO_CONTEST × (1 − 0.4 × DamageControl/100). */
export function finishCrowdCost(finish: FinishType | 'no_contest', damageControl: number, c: Constants): number {
  switch (finish) {
    case 'clean': return 0;
    case 'dirty':
    case 'draw': return -c.FINISH_COST_DIRTY;
    case 'dq': return -c.FINISH_COST_DQ;
    case 'no_contest': return -c.FINISH_COST_NO_CONTEST * (1 - 0.4 * (clamp(damageControl, 0, 100) / 100));
  }
}

/** How far a town's Smart grade moves its finish costs (the style plan's step 4): Smart 75 pays 1.5×, Smart 35 pays 0.7×. */
export const SMART_FINISH_K = 1;

/** The scale on a town's finish costs from its Smart grade: 1 + SMART_FINISH_K × (smart − 50)/50, held to [0, 2]; 1 without a grade. */
export function smartFactor(smart: number | undefined): number {
  return smart === undefined ? 1 : clamp(1 + (SMART_FINISH_K * (clamp(smart, 0, 100) - 50)) / 50, 0, 2);
}

/** What one show's finishes cost a town's buzz, with its Smart grade under the style rules (undefined: the legacy rules). */
export function townFinishCost(finishes: ReadonlyArray<FinishType | 'no_contest'>, damageControl: number, smart: number | undefined, c: Constants): number {
  let f = 0;
  for (const x of finishes) f += finishCrowdCost(x, damageControl, c);
  return smart === undefined ? f : f * smartFactor(smart);
}

export interface TownShowWeek {
  /** Unrounded stars of the rated matches at the town's show this week. */
  readonly stars: readonly number[];
  /** attendance / capacity. */
  readonly occupancy: number;
  /** Finish of every match at the show. */
  readonly finishes: ReadonlyArray<FinishType | 'no_contest'>;
  /** Phases the announcer worked at the show, and how many he sold. */
  readonly boothPhases: number;
  readonly sells: number;
}

export interface BuzzInput {
  readonly buzz: number;
  /** The town's show this week, or null if it had none. */
  readonly show: TownShowWeek | null;
  readonly credibility: number;
  readonly damageControl: number;
  /** The event budget's build-week buzz in this town, added before the one clamp [override O104]. */
  readonly promotionBuzz?: number;
  /** The town's Smart grade under the style rules (D158): scales the finish costs. Absent: the legacy rules. */
  readonly smart?: number;
}

/**
 * buzz ← 0.85 × buzz + 0.05 × (avg_stars − 2.0) × occupancy + Σ finish crowd costs + plug_value;
 * plug_value = 0.02 × (Credibility/100) × (sells / phases called) at that town's show [override O45];
 * clamp to [−1, 1]. A town without a show only decays. A show with no rated match adds no stars term.
 */
export function nextBuzz(i: BuzzInput, c: Constants): number {
  let b = c.BUZZ_RETENTION * i.buzz;
  const s = i.show;
  if (s) {
    if (s.stars.length > 0) b += c.BUZZ_STARS_WEIGHT * (s.stars.reduce((x, y) => x + y, 0) / s.stars.length - c.BUZZ_STARS_PIVOT) * s.occupancy;
    if (i.smart === undefined) for (const f of s.finishes) b += finishCrowdCost(f, i.damageControl, c);
    else b += townFinishCost(s.finishes, i.damageControl, i.smart, c);
    if (s.boothPhases > 0) b += c.PLUG_VALUE * (clamp(i.credibility, 0, 100) / 100) * (s.sells / s.boothPhases);
  }
  return clamp(b + (i.promotionBuzz ?? 0), -1, 1);
}

/** Pop ← clamp(Pop + POP_BUZZ_WEIGHT × buzz + events − POP_REVERSION × (Pop − 50) + POP_NOISE × z, 0, 100), using this week's updated buzz. */
export function nextPopularity(popularity: number, buzz: number, events: number, z: number, c: Constants): number {
  return clamp(popularity + c.POP_BUZZ_WEIGHT * buzz + events - c.POP_REVERSION * (popularity - 50) + c.POP_NOISE * z, 0, 100);
}

const show = (p: Partial<TownShowWeek>): TownShowWeek => ({ stars: [2, 2, 2], occupancy: 0.6, finishes: ['clean', 'clean', 'clean'], boothPhases: 12, sells: 0, ...p });

export const buzzEntry = defineEntry<BuzzInput, number>({
  id: 'econ.buzz',
  specSection: '5.4',
  description: 'How last week felt in a town: good matches in a full house raise buzz, screwy finishes and no contests cost it, the announcer\'s plugs add a little, and it fades 15% a week.',
  formulaText: [
    'buzz_m ← BUZZ_RETENTION × buzz_m + BUZZ_STARS_WEIGHT × (avg_stars_town_week − BUZZ_STARS_PIVOT) × occupancy + Σ finish crowd costs + plug_value;  clamp [−1, 1]',
    'under the style rules (D158): Σ finish crowd costs × clamp(1 + SMART_FINISH_K × (smart_m − 50)/50, 0, 2), SMART_FINISH_K = 1',
    'finish crowd cost: clean 0 · dirty −FINISH_COST_DIRTY · DQ −FINISH_COST_DQ · no contest −FINISH_COST_NO_CONTEST × (1 − 0.4 × DamageControl/100)  (spec: 0.85, 0.05, 2.0; 0.015, 0.03, 0.10; dirty and DQ tuned to 0.003 and 0.006, O83)',
    'plug_value = PLUG_VALUE × (Credibility/100) × (sells / phases called) at that town\'s show  [override O45]',
    'a town without a show this week only decays;  the event budget\'s build-week buzz is added before the clamp  [override O104],  and so is a visiting star\'s date: VISIT_BUZZ (0.3) × that house\'s occupancy  [D192]',
  ].join('\n'),
  constants: ['BUZZ_RETENTION', 'BUZZ_STARS_WEIGHT', 'BUZZ_STARS_PIVOT', 'FINISH_COST_DIRTY', 'FINISH_COST_DQ', 'FINISH_COST_NO_CONTEST', 'PLUG_VALUE'],
  compute: (i: BuzzInput, c: Constants) => nextBuzz(i, c),
  boundaryCases: [
    { input: { buzz: 0, show: show({}), credibility: 50, damageControl: 50 }, expected: 0, note: 'a 2★ week with clean finishes and no plugs leaves buzz at 0' },
    { input: { buzz: 0.4, show: null, credibility: 50, damageControl: 50 }, expected: 0.34, note: 'no show: buzz decays 15%' },
    { input: { buzz: 0, show: show({ stars: [4, 4], occupancy: 1 }), credibility: 50, damageControl: 50 }, expected: 0.1, note: 'a 4★ show in a full house: +0.05 × 2 × 1' },
    { input: { buzz: 0, show: show({ finishes: ['dirty', 'dq'] }), credibility: 50, damageControl: 50 }, expected: -0.009, note: 'a dirty finish and a DQ cost 0.009 (tuned costs 0.003 and 0.006, O83)' },
    { input: { buzz: 0, show: show({ finishes: ['dirty', 'dq'] }), credibility: 50, damageControl: 50, smart: 75 }, expected: -0.0135, note: 'a smart crowd (75) pays 1.5× for the same finishes (D158, the style plan\'s step 4)' },
    { input: { buzz: 0, show: show({ finishes: ['dirty', 'dq'] }), credibility: 50, damageControl: 50, smart: 35 }, expected: -0.0063, note: 'a mark-leaning crowd (35) pays 0.7×' },
    { input: { buzz: 0, show: show({ finishes: ['no_contest'] }), credibility: 50, damageControl: 100 }, expected: -0.06, note: 'a no contest costs 0.10, softened 40% by a top Damage Control' },
    { input: { buzz: 0, show: show({ sells: 6 }), credibility: 100, damageControl: 50 }, expected: 0.01, note: 'half the phases sold by a fully credible announcer: +0.01' },
    { input: { buzz: 0.99, show: show({ stars: [5, 5], occupancy: 1, sells: 12 }), credibility: 100, damageControl: 50 }, expected: 1, note: 'clamped to 1' },
    { input: { buzz: -1, show: show({ finishes: ['no_contest', 'no_contest'] }), credibility: 50, damageControl: 0, promotionBuzz: 0.02 }, expected: -1, note: 'one clamp: a −1.05 week plus +0.02 of event promotion stays at −1 (Codex 0.11.0 review) [override O104]' },
  ],
});

export const popularityEntry = defineEntry<{ popularity: number; buzz: number; events: number }, number>({
  id: 'econ.town_popularity',
  specSection: '5.8',
  description: 'A town\'s long-term goodwill: it follows buzz, jumps with how disasters are handled, reverts slowly to 50, and scales the town\'s fan base. A town with a taste warms to a card with more of what it loves than usual and cools to one with more of what it hates.',
  formulaText: [
    'Pop_m ← clamp(Pop_m + POP_BUZZ_WEIGHT × buzz_m + events − POP_REVERSION × (Pop_m − 50) + POP_NOISE × N(0,1), 0, 100)  (uses this week\'s updated buzz; spec 1.5, 0.005, 0.2; reversion tuned to 0.02, O83)',
    'events: made it right after a no contest +5 · declined to make it right −8  (step 9)',
    'under the town rules (I418): + over(love) − over(hate), where over(x) = TASTE.NIGHT[x] × (how much of x the night gave, 0 to 1, less what an ordinary night gives)',
    'fans_m = population × FAN_SHARE × (0.6 + 0.8 × Pop_m/100)',
  ].join('\n'),
  constants: ['POP_BUZZ_WEIGHT', 'POP_REVERSION', 'POP_NOISE'],
  compute: ({ popularity, buzz, events }, c: Constants, rng?: RngSource) => {
    if (!rng) throw new Error('econ.town_popularity needs an RNG stream');
    return nextPopularity(popularity, buzz, events, rng.normal(), c);
  },
  boundaryCases: [
    { input: { popularity: 50, buzz: 0, events: 0 }, rng: { normals: [0] }, expected: 50, note: 'neutral: unchanged' },
    { input: { popularity: 50, buzz: 0.2, events: 0 }, rng: { normals: [0] }, expected: 50.3, note: 'buzz +0.2 lifts popularity 0.3 a week' },
    { input: { popularity: 90, buzz: 0, events: 0 }, rng: { normals: [0] }, expected: 89.2, note: 'reverts 2% of the gap to 50 (tuned from 0.5%, O83)' },
    { input: { popularity: 50, buzz: 0, events: -8 }, rng: { normals: [0] }, expected: 42, note: 'declining to make it right costs 8' },
    { input: { popularity: 1, buzz: -1, events: -8 }, rng: { normals: [-2] }, expected: 0, note: 'clamped to 0' },
  ],
});
