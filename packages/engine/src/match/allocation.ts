import { earlyTrial } from './early-trial';
import type { Constants } from '@payoff/constants';
import { defineEntry } from '../registry/types';
import type { AllocationShare } from '../model/types';
import { positionWeight, type PositionLabel } from '../sim/card';

/**
 * Per-show resource allocation (spec §4.7): announcer focus f_m, production p_m
 * and hype h_m, each summing to 1 across the card. Default: proportional to
 * card-position weight w_pos (§5.2).
 */
export function defaultAllocation(labels: readonly PositionLabel[], c: Constants): AllocationShare[] {
  const w = labels.map((l) => positionWeight(l, c));
  const total = w.reduce((a, b) => a + b, 0);
  const shares = w.map((x) => ({ focus: x / total, production: x / total, hype: x / total }));
  if (earlyTrial && 'move' in earlyTrial) {
    const first = shares[labels.indexOf('opener')], last = shares[labels.indexOf('main')];
    if (first && last) {
      const delta = last.production * earlyTrial.move;
      first.production += delta;
      last.production -= delta;
    }
  }
  return shares;
}

const TOL = 1e-9;

/** Each resource must be non-negative and sum to 1. Returns problems (empty = valid). */
export function checkAllocation(shares: readonly AllocationShare[]): string[] {
  const problems: string[] = [];
  for (const r of ['focus', 'production', 'hype'] as const) {
    let sum = 0;
    for (const s of shares) {
      if (!Number.isFinite(s[r]) || s[r] < 0) problems.push(`${r} shares must be finite and ≥ 0`);
      sum += s[r];
    }
    if (shares.length > 0 && Math.abs(sum - 1) > TOL) problems.push(`${r} shares sum to ${sum}, not 1`);
  }
  return problems;
}

/**
 * Shares for the matches still on the card after a mid-week drop: each resource
 * rescaled over the survivors to sum to 1 again [override O38]. A resource
 * the survivors had none of is split evenly.
 */
export function renormalize(shares: readonly AllocationShare[]): AllocationShare[] {
  const out = shares.map((s) => ({ ...s }));
  for (const r of ['focus', 'production', 'hype'] as const) {
    const sum = shares.reduce((a, s) => a + s[r], 0);
    out.forEach((s) => { s[r] = sum > 0 ? s[r] / sum : 1 / shares.length; });
  }
  return out;
}

export const allocationEntry = defineEntry<{ labels: PositionLabel[] }, number[]>({
  id: 'match.allocation',
  specSection: '4.7',
  description: 'Announcer focus, production and hype are finite per show; by default each is spread across the card in proportion to card-position weight.',
  formulaText: [
    'f_m, p_m, h_m ≥ 0, each Σ_m = 1 across the night\'s card',
    'default: share_m = w_pos(m) / Σ w_pos;  a booker may concentrate them (e.g. on the main event)',
    'after a mid-week drop, each resource is rescaled over the remaining matches  [override O38]',
  ].join('\n'),
  constants: [],
  compute: ({ labels }: { labels: PositionLabel[] }, c: Constants) => defaultAllocation(labels, c).map((s) => s.focus),
  boundaryCases: [
    { input: { labels: ['opener', 'fifth', 'fourth', 'third', 'semi', 'main'] }, expected: [0.15, 0.2, 0.3, 0.4, 0.6, 1].map((w) => w / 2.65), note: 'a 6-match card: main event ≈ 38% of focus, opener ≈ 6%' },
    { input: { labels: ['opener', 'third', 'semi', 'main'] }, expected: [0.15, 0.4, 0.6, 1].map((w) => w / 2.15), note: 'a 4-match card' },
  ],
});
