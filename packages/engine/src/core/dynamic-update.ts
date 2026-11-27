import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { RngSource } from './rng';
import { assertFinite, clamp } from './numeric';

export interface DynamicUpdateInput {
  /** Current grade g. */
  readonly g: number;
  /** Hidden floor f. */
  readonly floor: number;
  /** Hidden ceiling c. */
  readonly ceiling: number;
  /** Sum of the directional drivers for this update. */
  readonly drivers: number;
  /** SIGMA_g, the per-update random-walk σ for this grade (e.g. 0.3/week for development, §6.1). */
  readonly sigma: number;
  /** False for Longevity, which has no floor push (§1.4 exception; §6.4 is authoritative). Default true. */
  readonly applyFloorPush?: boolean;
}

/**
 * The universal dynamic update (Formula Spec §1.4). Draws exactly one N(0,1)
 * from the stream it is given, even when sigma = 0, so a stream's position
 * never depends on parameter values.
 */
export function dynamicUpdate(input: DynamicUpdateInput, c: Constants, rng: RngSource): number {
  const { g, floor, ceiling, drivers, sigma } = input;
  assertFinite(g, 'dynamic_update.g');
  assertFinite(floor, 'dynamic_update.floor');
  assertFinite(ceiling, 'dynamic_update.ceiling');
  assertFinite(drivers, 'dynamic_update.drivers');
  assertFinite(sigma, 'dynamic_update.sigma');
  if (sigma < 0) throw new Error(`dynamic_update: sigma must be ≥ 0, got ${sigma}`);
  if (floor > ceiling) throw new Error(`dynamic_update: floor ${floor} is above ceiling ${ceiling}`);
  const z = rng.normal();
  const ceilPull = c.K_CEIL * Math.max(0, g - ceiling);
  const floorPush = input.applyFloorPush === false ? 0 : c.K_FLOOR * Math.max(0, floor - g);
  const delta = drivers + sigma * z - ceilPull + floorPush;
  return clamp(assertFinite(g + delta, 'dynamic_update.g_next'), 0, 100);
}

const z0 = { normals: [0] };

export const dynamicUpdateEntry = defineEntry<DynamicUpdateInput, number>({
  id: 'core.dynamic_update',
  specSection: '1.4',
  description: 'Moves a grade by its drivers plus a random walk, pulled back toward its hidden ceiling and pushed up toward its hidden floor.',
  formulaText: [
    'Δg = drivers + SIGMA_g × N(0,1) − K_CEIL × max(0, g − c) + K_FLOOR × max(0, f − g)',
    'g_next = clamp(g + Δg, 0, 100)',
    'Longevity: no floor push (applyFloorPush = false).',
  ].join('\n'),
  constants: ['K_CEIL', 'K_FLOOR'],
  compute: (input: DynamicUpdateInput, c: Constants, rng?: RngSource) => {
    if (!rng) throw new Error('core.dynamic_update needs an RNG stream');
    return dynamicUpdate(input, c, rng);
  },
  boundaryCases: [
    { input: { g: 50, floor: 30, ceiling: 70, drivers: 0, sigma: 0.3 }, rng: z0, expected: 50, note: 'inside [f, c], no drivers, z = 0 → unchanged' },
    { input: { g: 50, floor: 30, ceiling: 70, drivers: 0.5, sigma: 0.3 }, rng: z0, expected: 50.5, note: 'drivers add directly' },
    { input: { g: 50, floor: 30, ceiling: 70, drivers: 0, sigma: 0.3 }, rng: { normals: [1] }, expected: 50.3, note: 'z = +1 adds one SIGMA_g' },
    { input: { g: 80, floor: 30, ceiling: 70, drivers: 0, sigma: 0.3 }, rng: z0, expected: 78, note: '10 above ceiling → pulled down K_CEIL × 10 = 2' },
    { input: { g: 70, floor: 30, ceiling: 70, drivers: 0, sigma: 0.3 }, rng: z0, expected: 70, note: 'exactly at the ceiling → no pull' },
    { input: { g: 20, floor: 30, ceiling: 70, drivers: 0, sigma: 0.3 }, rng: z0, expected: 22, note: '10 below floor → pushed up K_FLOOR × 10 = 2' },
    { input: { g: 20, floor: 30, ceiling: 70, drivers: 0, sigma: 0.3, applyFloorPush: false }, rng: z0, expected: 20, note: 'Longevity exception: no floor push' },
    { input: { g: 99.9, floor: 30, ceiling: 100, drivers: 5, sigma: 0.3 }, rng: z0, expected: 100, note: 'clamped at 100' },
    { input: { g: 0.1, floor: 0, ceiling: 70, drivers: -5, sigma: 0.3 }, rng: z0, expected: 0, note: 'clamped at 0' },
  ],
});
