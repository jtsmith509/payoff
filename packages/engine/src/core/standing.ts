import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import { assertFinite } from './numeric';

/**
 * Standing scale (Formula Spec §1.2): Star Power, Legendary, Reputation and
 * Organization Prestige are unbounded nominal values ≥ 0. Where standing feeds
 * another formula it enters as ln(1 + S).
 */
export function clampStanding(s: number): number {
  return Math.max(0, assertFinite(s, 'standing'));
}

/** ln(1 + S), with S clamped at 0 first. */
export function standingInput(s: number): number {
  return Math.log1p(clampStanding(s));
}

export const standingScaleEntry = defineEntry<{ S: number }, { S: number; input: number }>({
  id: 'core.standing_scale',
  specSection: '1.2',
  description: 'Clamps a standing rating at 0 and gives the ln(1 + S) form other formulas consume.',
  formulaText: 'S ← max(0, S);  input = ln(1 + S)',
  constants: [],
  compute: ({ S }: { S: number }, _c: Constants) => ({ S: clampStanding(S), input: standingInput(S) }),
  boundaryCases: [
    { input: { S: 0 }, expected: { S: 0, input: 0 }, note: 'zero standing contributes nothing' },
    { input: { S: -3 }, expected: { S: 0, input: 0 }, note: 'negative standing clamps to 0' },
    { input: { S: Math.E - 1 }, expected: { S: Math.E - 1, input: 1 }, note: 'S = e − 1 gives input 1' },
    { input: { S: 1e6 }, expected: (o) => o.input > 13.8 && o.input < 13.9, note: 'unbounded but log-compressed' },
  ],
});
