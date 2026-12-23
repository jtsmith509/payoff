/**
 * The Channel 6 harness (D166 step 2): the same seed under each use of the slot, deterministic; no TV pays and costs
 * nothing; the marquee policies put the loop card's main event on the air with the finish they ask for.
 */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { CHANNEL_SIX } from '@payoff/engine';
import { OFFER_POLICIES, renderTvReport, runTv, TV_POLICIES } from '../src/tv-harness';

const C = loadPinnedConstants();

describe('the Channel 6 harness', () => {
  const runs = TV_POLICIES.map((p) => runTv(3, C, p));
  it('plays a seed under each policy the same way every time', () => {
    expect(runTv(3, C, 'tease')).toEqual(runs[TV_POLICIES.indexOf('tease')]);
  });
  it('runs no TV without the deal, and the others with its money', () => {
    const none = runs[0]!;
    expect(none).toMatchObject({ policy: 'none', tvNet: 0, renewed: false, pilotScore: 0, afterClean: 0, afterDirty: 0, afterOpen: 0 });
    for (const r of runs.slice(1)) {
      const pilot = (CHANNEL_SIX.decideWeek - CHANNEL_SIX.pilotWeek + 1) * (CHANNEL_SIX.pilotFee - CHANNEL_SIX.production);
      const renewal = (CHANNEL_SIX.endWeek - CHANNEL_SIX.decideWeek) * (CHANNEL_SIX.fee - CHANNEL_SIX.production);
      expect(r.tvNet).toBe(r.renewed ? pilot + renewal : pilot);
    }
  });
  it('airs a clean marquee when it gives it away, and an unsettled one when it teases', () => {
    const gives = runs[TV_POLICIES.indexOf('gives')]!, tease = runs[TV_POLICIES.indexOf('tease')]!;
    expect(gives.afterClean).toBeGreaterThan(0);
    expect(gives.afterOpen + gives.afterDirty).toBeLessThan(gives.afterClean);
    expect(tease.afterClean + tease.afterDirty).toBe(0);
    expect(tease.afterOpen).toBeGreaterThan(0);
  });
  it('reports every policy', () => {
    const report = renderTvReport(runs, [3], C);
    for (const p of TV_POLICIES) expect(report).toContain(`| ${p} |`);
  });
  it('plays Channel 6 on the broadcast’s offers, a plan at a time', () => {
    const on = OFFER_POLICIES.map((p) => runTv(3, C, p, true)), by = Object.fromEntries(on.map((r) => [r.policy, r]));
    expect(by.none!.cash).toBe(runs[0]!.cash);
    expect(by.booker!.cash).not.toBe(runs[TV_POLICIES.indexOf('booker')]!.cash);
    expect(by.audience!.meanAudience).toBeGreaterThan(by.never!.meanAudience);
    expect(new Set(on.map((r) => r.cash)).size).toBeGreaterThan(4);
    const report = renderTvReport(on, [3], C);
    for (const p of OFFER_POLICIES) expect(report).toContain(`| ${p} |`);
    expect(report).not.toContain('| gives |');
  });
});
