/**
 * The sandbox draft harness (D135 S2): each seed is drafted four ways and paired with its stock world, the runs are
 * deterministic, and the gates read the right drafts.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { gates, renderDraftReport, runSeed, type DraftRun } from '../src/draft-harness';

const C = loadPinnedConstants();

describe('the draft harness', () => {
  it('drafts a seed four ways, pairs it with the stock world, and plays each through the year the same way every time', () => {
    const a = runSeed(2, C), b = runSeed(2, C);
    expect(a).toEqual(b);
    expect(a.map((r) => r.draft)).toEqual(['booker', 'stars', 'depth', 'weak', 'stock']);
    expect(a.map((r) => r.roster)).toEqual([14, 12, 16, 10, 14]);
    for (const r of a) expect(r.folded || r.closingCash > 0).toBe(true);
  });
  it('gates Booker\'s picks against folds, cash, the lowest cash and the paired stock Prestige', () => {
    const run = (draft: DraftRun['draft'], o: Partial<DraftRun>): DraftRun => ({ seed: 1, draft, archetype: 'x', roster: 14, tiers: '', spent: 0, folded: false, foldWeek: null, closingCash: 120_000, lowestCash: 60_000, prestige: 700, emergencyCards: 0, januaryNet: 0, januaryLosingWeeks: 0, hires: 0, releases: 0, rosterEnd: 14, ...o });
    const ok = [run('booker', {}), run('stock', { prestige: 700 }), run('weak', { folded: true, closingCash: 0 })];
    expect(gates(ok).every((g) => g.pass)).toBe(true);
    const bad = gates([run('booker', { folded: true }), run('booker', { closingCash: 50_000, lowestCash: 10_000, prestige: 500 }), run('stock', { prestige: 700 })]);
    expect(bad.map((g) => g.pass)).toEqual([false, false, false, false]);
    expect(renderDraftReport(ok, [1])).toMatch(/\| Folds \| at most 2% \| 0\.0% \| pass \|/);
  });
});
