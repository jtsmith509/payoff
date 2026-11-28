import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { RngSource } from '../core/rng';
import { clamp } from '../core/numeric';
import type { FinishType } from '../model/types';

/**
 * Town buzz (spec §5.4) and popularity (spec §5.8). Each town updates once a
 * week, even without a show (buzz still decays).
 */

/** Crowd (buzz) cost of a finish (spec §4.8): clean 0 · dirty −0.015 · DQ −0.03 · no contest −0.10 × (1 − 0.4 × DamageControl/100). */
export function finishCrowdCost(finish: FinishType | 'no_contest', damageControl: number): number {
  switch (finish) {
    case 'clean': return 0;
    case 'dirty': return -0.015;
    case 'dq': return -0.03;
    case 'no_contest': return -0.1 * (1 - 0.4 * (clamp(damageControl, 0, 100) / 100));
  }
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
}

/**
 * buzz ← 0.85 × buzz + 0.05 × (avg_stars − 2.0) × occupancy + Σ finish crowd costs + plug_value;
 * plug_value = 0.02 × (Credibility/100) × (sells / phases called) at that town's show [provisional D47];
 * clamp to [−1, 1]. A town without a show only decays. A show with no rated match adds no stars term.
 */
export function nextBuzz(i: BuzzInput): number {
  let b = 0.85 * i.buzz;
  const s = i.show;
  if (s) {
    if (s.stars.length > 0) b += 0.05 * (s.stars.reduce((x, y) => x + y, 0) / s.stars.length - 2) * s.occupancy;
    for (const f of s.finishes) b += finishCrowdCost(f, i.damageControl);
    if (s.boothPhases > 0) b += 0.02 * (clamp(i.credibility, 0, 100) / 100) * (s.sells / s.boothPhases);
  }
  return clamp(b, -1, 1);
}

/** Pop ← clamp(Pop + 1.5 × buzz + events − 0.005 × (Pop − 50) + 0.2 × z, 0, 100), using this week's updated buzz. */
export function nextPopularity(popularity: number, buzz: number, events: number, z: number): number {
  return clamp(popularity + 1.5 * buzz + events - 0.005 * (popularity - 50) + 0.2 * z, 0, 100);
}

const show = (p: Partial<TownShowWeek>): TownShowWeek => ({ stars: [2, 2, 2], occupancy: 0.6, finishes: ['clean', 'clean', 'clean'], boothPhases: 12, sells: 0, ...p });

export const buzzEntry = defineEntry<BuzzInput, number>({
  id: 'econ.buzz',
  specSection: '5.4',
  description: 'How last week felt in a town: good matches in a full house raise buzz, screwy finishes and no contests cost it, the announcer\'s plugs add a little, and it fades 15% a week.',
  formulaText: [
    'buzz_m ← 0.85 × buzz_m + 0.05 × (avg_stars_town_week − 2.0) × occupancy + Σ finish crowd costs + plug_value;  clamp [−1, 1]',
    'finish crowd cost: clean 0 · dirty −0.015 · DQ −0.03 · no contest −0.10 × (1 − 0.4 × DamageControl/100)',
    'plug_value = 0.02 × (Credibility/100) × (sells / phases called) at that town\'s show  [provisional D47]',
    'a town without a show this week only decays',
  ].join('\n'),
  constants: [],
  compute: (i: BuzzInput, _c: Constants) => nextBuzz(i),
  boundaryCases: [
    { input: { buzz: 0, show: show({}), credibility: 50, damageControl: 50 }, expected: 0, note: 'a 2★ week with clean finishes and no plugs leaves buzz at 0' },
    { input: { buzz: 0.4, show: null, credibility: 50, damageControl: 50 }, expected: 0.34, note: 'no show: buzz decays 15%' },
    { input: { buzz: 0, show: show({ stars: [4, 4], occupancy: 1 }), credibility: 50, damageControl: 50 }, expected: 0.1, note: 'a 4★ show in a full house: +0.05 × 2 × 1' },
    { input: { buzz: 0, show: show({ finishes: ['dirty', 'dq'] }), credibility: 50, damageControl: 50 }, expected: -0.045, note: 'a dirty finish and a DQ cost 0.045' },
    { input: { buzz: 0, show: show({ finishes: ['no_contest'] }), credibility: 50, damageControl: 100 }, expected: -0.06, note: 'a no contest costs 0.10, softened 40% by a top Damage Control' },
    { input: { buzz: 0, show: show({ sells: 6 }), credibility: 100, damageControl: 50 }, expected: 0.01, note: 'half the phases sold by a fully credible announcer: +0.01' },
    { input: { buzz: 0.99, show: show({ stars: [5, 5], occupancy: 1, sells: 12 }), credibility: 100, damageControl: 50 }, expected: 1, note: 'clamped to 1' },
  ],
});

export const popularityEntry = defineEntry<{ popularity: number; buzz: number; events: number }, number>({
  id: 'econ.town_popularity',
  specSection: '5.8',
  description: 'A town\'s long-term goodwill: it follows buzz, jumps with how disasters are handled, reverts slowly to 50, and scales the town\'s fan base.',
  formulaText: [
    'Pop_m ← clamp(Pop_m + 1.5 × buzz_m + events − 0.005 × (Pop_m − 50) + 0.2 × N(0,1), 0, 100)  (uses this week\'s updated buzz)',
    'events: made it right after a no contest +5 · declined to make it right −8  (step 9)',
    'fans_m = population × FAN_SHARE × (0.6 + 0.8 × Pop_m/100)',
  ].join('\n'),
  constants: [],
  compute: ({ popularity, buzz, events }, _c: Constants, rng?: RngSource) => {
    if (!rng) throw new Error('econ.town_popularity needs an RNG stream');
    return nextPopularity(popularity, buzz, events, rng.normal());
  },
  boundaryCases: [
    { input: { popularity: 50, buzz: 0, events: 0 }, rng: { normals: [0] }, expected: 50, note: 'neutral: unchanged' },
    { input: { popularity: 50, buzz: 0.2, events: 0 }, rng: { normals: [0] }, expected: 50.3, note: 'buzz +0.2 lifts popularity 0.3 a week' },
    { input: { popularity: 90, buzz: 0, events: 0 }, rng: { normals: [0] }, expected: 89.8, note: 'reverts 0.5% of the gap to 50' },
    { input: { popularity: 50, buzz: 0, events: -8 }, rng: { normals: [0] }, expected: 42, note: 'declining to make it right costs 8' },
    { input: { popularity: 1, buzz: -1, events: -8 }, rng: { normals: [-2] }, expected: 0, note: 'clamped to 0' },
  ],
});
