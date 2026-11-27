import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { RngSource } from './rng';
import { assertFinite } from './numeric';

/**
 * Skewed execution noise (Formula Spec §1.5): downward-skewed with an upside
 * tail; skill narrows both sides and removes the skew. Draws exactly one N(0,1).
 */
export function skewedNoise(s: number, c: Constants, rng: RngSource): number {
  assertFinite(s, 'skewed_noise.s');
  if (s < 0 || s > 1) throw new Error(`skewed_noise: skill s must be in [0, 1], got ${s}`);
  const z = rng.normal();
  const sigmaUp = c.SIGMA_BASE * (1 - 0.6 * s);
  const sigmaDown = sigmaUp * (1 + c.KAPPA * (1 - s));
  return z >= 0 ? z * sigmaUp : z * sigmaDown;
}

export const skewedNoiseEntry = defineEntry<{ s: number }, number>({
  id: 'core.skewed_noise',
  specSection: '1.5',
  description: 'Execution noise for a skill in [0, 1]: wider on the downside than the upside, both narrowing as skill rises.',
  formulaText: [
    'z ~ N(0,1);  σ_up = SIGMA_BASE × (1 − 0.6 s);  σ_down = σ_up × (1 + KAPPA × (1 − s))',
    'noise = (z ≥ 0) ? z × σ_up : z × σ_down',
  ].join('\n'),
  constants: ['SIGMA_BASE', 'KAPPA'],
  compute: ({ s }: { s: number }, c: Constants, rng?: RngSource) => {
    if (!rng) throw new Error('core.skewed_noise needs an RNG stream');
    return skewedNoise(s, c, rng);
  },
  boundaryCases: [
    { input: { s: 0 }, rng: { normals: [1] }, expected: 0.1, note: 's = 0, z = +1 → σ_up = 0.10' },
    { input: { s: 0 }, rng: { normals: [-1] }, expected: -0.2, note: 's = 0, z = −1 → σ_down = 0.10 × 2 = 0.20 (maximum skew)' },
    { input: { s: 1 }, rng: { normals: [1] }, expected: 0.04, note: 's = 1, z = +1 → σ_up = 0.04' },
    { input: { s: 1 }, rng: { normals: [-1] }, expected: -0.04, note: 's = 1 → symmetric (no skew)' },
    { input: { s: 0.5 }, rng: { normals: [-1] }, expected: -0.105, note: 's = 0.5: σ_up = 0.07, σ_down = 0.105' },
    { input: { s: 0.5 }, rng: { normals: [0] }, expected: 0, note: 'z = 0 → no noise' },
  ],
});
