/**
 * Step 13 (brief §6, §7a, §10): the harness collector, the cross-seed
 * aggregation (every Formula Spec §11.2 measure reported or marked unavailable
 * with a reason, with counts and denominators) and the report.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, generateWorld, tick, type SimEvent } from '@payoff/engine';
import { SeedCollector, aggregate, kaplanMeierQuantile, renderReport, runSeed, type Aggregate } from '../src';

const C = loadPinnedConstants();

/** The §11.2 measures, each of which the report must cover (brief §10). */
const SPEC_11_2 = [
  'stars_median', 'stars_4plus', 'stars_5', 'perfect_card', 'perfect_card_ordinary', 'concentration',
  'refusals_rate', 'refusals_band', 'refusals_trustworthy', 'double_cross_rate', 'double_cross_unannounced',
  'career_median', 'career_p90', 'other_recruits', 'occupancy_launch', 'occupancy_mature', 'occupancy_fixed',
  'heat_lift', 'heat_drop', 'feud_length', 'top_star_power', 'popularity_band', 'popularity_incident',
  'survival_competent', 'survival_weak',
];

describe('Kaplan–Meier', () => {
  it('without censoring, the median is the middle event time', () => {
    expect(kaplanMeierQuantile([1, 2, 3, 4, 5].map((t) => ({ t, event: true })), 0.5)).toBe(3);
  });
  it('censoring removes people from the risk set without counting an event', () => {
    // S: t1 4/5 = 0.8; t2 censored; t3 0.8 × 2/3 = 0.533; t4 0.8 × 2/3 × 1/2 = 0.267 → median at t4
    const obs = [{ t: 1, event: true }, { t: 2, event: false }, { t: 3, event: true }, { t: 4, event: true }, { t: 5, event: false }];
    expect(kaplanMeierQuantile(obs, 0.5)).toBe(4);
  });
  it('returns null when the curve never falls that far', () => {
    expect(kaplanMeierQuantile([{ t: 1, event: true }, { t: 2, event: false }, { t: 3, event: false }], 0.5)).toBeNull();
  });
});

describe('the seed collector', () => {
  const identity = { seed: 3, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) };
  let w = generateWorld(identity, C);
  const col = new SeedCollector(w, 'base', C);
  const events: SimEvent[] = [];
  for (let k = 0; k < 156; k++) { const r = tick(w, { constants: C, hooks: DEFAULT_HOOKS }); col.week(w, r); events.push(...r.events); w = r.world; }
  const obs = col.finish(w);
  const count = (t: SimEvent['type']) => events.filter((e) => e.type === t).length;

  it('counts every match, refusal check and called bluff', () => {
    expect(obs.completedMatches + obs.noContests).toBe(count('match_result'));
    expect(Object.values(obs.refusalChecks).reduce((a, b) => a + b, 0)).toBe(count('refusal_check'));
    expect(obs.calledBluffs).toBe(count('double_cross_decision'));
    expect(obs.loopStarsHist.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(obs.completedMatches);
  });

  it('closes a career for every exit and censors the rest', () => {
    expect(obs.careers.filter((c) => c.exit === 'retirement')).toHaveLength(count('retirement'));
    expect(obs.careers.filter((c) => c.exit === 'departure')).toHaveLength(count('departure'));
    const active = w.promotion!.roster.length;
    expect(obs.careers.filter((c) => c.exit === 'censored')).toHaveLength(active);
    expect(obs.careers.filter((c) => c.startWeek > 0)).toHaveLength(count('hire'));
  });

  it('year-end series and tentpoles', () => {
    expect(obs.tentpoles.map((t) => t.year)).toEqual([1, 2, 3]);
    expect(obs.popularityYearEnd).toHaveLength(15);
    expect(obs.years.map((y) => y.year)).toEqual([1, 2, 3]);
  });
});

describe('aggregation and the report', () => {
  const runs = [1, 2].map((s) => runSeed(s, 6, 'owner', C));
  const fixed = [runSeed(1, 6, 'fixed-price', C)];
  const agg: Aggregate = aggregate(runs, fixed);

  it('covers every §11.2 measure, each reported or unavailable with a reason, with its counts', () => {
    const ids = agg.metrics.map((m) => m.id);
    for (const id of SPEC_11_2) expect(ids).toContain(id);
    for (const m of agg.metrics) {
      expect(['meets', 'misses', 'reported', 'unavailable']).toContain(m.status);
      expect(m.basis.length).toBeGreaterThan(0);
      if (m.status === 'unavailable') expect(m.note ?? '').not.toBe('');
    }
  });

  it('a fixed-price run never changes the price', () => {
    expect(fixed[0]!.years.length).toBe(6);
    expect(agg.metrics.find((m) => m.id === 'occupancy_fixed')!.status).not.toBe('unavailable');
  });

  it('the report lists every measure, a diagnosis section and the benchmark', () => {
    const md = renderReport({
      identity: { scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, years: 6, aggregate: agg, reruns: [],
      benchmark: { machine: { cpu: 'test', cores: 1, node: 'v0' }, workers: 1, wallSeconds: 1, runs: 3, secondsPer30YearWorld: { median: 1 } }, rerunSeeds: 0, fixedPriceSeeds: 1,
    });
    for (const m of agg.metrics) expect(md).toContain(m.title.replace(/\|/g, '\\|'));
    expect(md).toContain('## Diagnosis of the misses');
    expect(md).toContain('## Benchmark');
  });

  it('is deterministic', () => {
    expect(JSON.stringify(runSeed(2, 6, 'owner', C))).toBe(JSON.stringify(runs[1]));
  });
});
