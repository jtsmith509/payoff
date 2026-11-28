/**
 * Step 13 (brief §6, §7a, §10): the harness collector, the cross-seed
 * aggregation (every Formula Spec §11.2 measure reported or marked unavailable
 * with a reason, with counts and denominators) and the report.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, generateWorld, tick, type SimEvent } from '@payoff/engine';
import { SeedCollector, aggregate, diagnose, kaplanMeierQuantile, renderReport, reportIdentity, runSeed, type Aggregate } from '../src';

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

describe('M1a review #4: the elite cut and the concentration verdict', () => {
  const base = runSeed(1, 1, 'owner', C);
  const seeds = (n: number, f: (seed: number) => Partial<typeof base>) =>
    Array.from({ length: n }, (_, k) => ({ ...base, identity: { ...base.identity, seed: k + 1 }, tentpoles: [], bigShows: [], ...f(k + 1) }));

  it('elite is exactly the top tenth by Prestige, ties broken by the lower seed', () => {
    // 20 seeds with a year-5 tentpole; seeds 18, 19 and 20 tie at the top, so exactly 18 and 19 are elite.
    const runs = seeds(20, (s) => ({ tentpoles: [{ year: 5, prestigeBefore: s >= 18 ? 100 : s, fiveStars: s === 18 ? 2 : 0, matches: 6, mainFive: false }] }));
    const pc = aggregate(runs).metrics.find((m) => m.id === 'perfect_card')!;
    expect(pc.values.eligible).toBe(2);
    expect(pc.values.rate).toBe(0.5);
  });

  const show = (mainFocus: number, mainStars: number, undercardMean: number) => ({ kind: 'big', year: 1, prestigeBefore: 0, mainFocus, mainStars, undercardMean });
  const conc = (runs: ReturnType<typeof seeds>) => aggregate(runs).metrics.find((m) => m.id === 'concentration')!;

  it('concentration is unavailable in live runs under O98, with a note saying why (Codex 0.7.0 review)', () => {
    for (const runs of [seeds(20, (s) => ({ bigShows: [show(1, s <= 2 ? 5 : 3, 1), show(0.3, 3, 2)] })), seeds(20, () => ({ bigShows: [show(1, 5, 1)] }))]) {
      const m = conc(runs);
      expect(m.status).toBe('unavailable');
      expect(m.note).toMatch(/O98.*paired same-card experiment/);
    }
  });

  it('the peak counts a 5★ anywhere on the card; the main event is reported beside it (Codex 0.7.0 review)', () => {
    // 20 seeds, year 5: seeds 19 and 20 are elite (top tenth). Seed 20: a 5★ semi only. Seed 19: a 5★ main only.
    // Ordinary seeds 1–3: a 5★ main and semi (a perfect card, seed 1), a 5★ semi (seed 2), nothing else.
    const t = (s: number) => ({ year: 5, prestigeBefore: s, matches: 6, ...(s === 20 ? { fiveStars: 1, mainFive: false } : s === 19 ? { fiveStars: 1, mainFive: true } : s === 1 ? { fiveStars: 2, mainFive: true } : s === 2 ? { fiveStars: 1, mainFive: false } : { fiveStars: 0, mainFive: false }) });
    const ms = aggregate(seeds(20, (s) => ({ tentpoles: [t(s)] }))).metrics;
    const get = (id: string) => ms.find((m) => m.id === id)!.values;
    expect(get('tentpole_five')).toMatchObject({ rate: 1, eligible: 2 }); // both elite cards had a 5★ somewhere
    expect(get('tentpole_five_main')).toMatchObject({ elite: 0.5, ordinary: 1 / 18 }); // only seed 19's was the main; seed 1's among ordinary
    expect(get('tentpole_five_ordinary')).toMatchObject({ rate: 2 / 18, n: 18 });
    expect(get('perfect_card')).toMatchObject({ rate: 0 });
    expect(get('perfect_card_ordinary')).toMatchObject({ rate: 1 / 18 });
  });
});

describe('M1a review #3: the report derives its claims from the data and identifies its constants', () => {
  const metric = (id: string, status: 'meets' | 'misses', values: Record<string, number | null>, bounds?: { key: string; lo: number; hi: number }) =>
    ({ id, title: id, target: 't', measured: `${Object.values(values)[0]}`, basis: 'b', status, values, ...(bounds ? { bounds } : {}) });
  const synthetic = (metrics: ReturnType<typeof metric>[], evidence: Record<string, unknown> = {}): Aggregate => ({ seeds: 1, territoryYears: 1, metrics, evidence });
  const titles = (a: Aggregate) => diagnose(a, []).map((s) => s.title);

  it('a section is written only when one of its own measures misses', () => {
    // occupancy at a fixed price misses; popularity meets: no popularity section, and no "collapse" claim
    const a = synthetic([
      metric('popularity_band', 'meets', { share: 1, median: 48 }),
      metric('occupancy_launch', 'meets', { rate: 0.78 }, { key: 'rate', lo: 0.4, hi: 0.8 }),
      metric('occupancy_mature', 'meets', { rate: 0.66 }, { key: 'rate', lo: 0.4, hi: 0.8 }),
      metric('occupancy_fixed', 'misses', { mature: 0.84 }, { key: 'mature', lo: 0.4, hi: 0.8 }),
    ]);
    const d = diagnose(a, []);
    expect(d.map((s) => s.title)).toEqual(['Occupancy at a fixed price is too high']);
    const text = d.flatMap((s) => s.lines).join('\n');
    expect(text).toMatch(/owners charge more than \$1\.50/);
    expect(text).not.toMatch(/collapse|popularity/i);
  });

  it('says which side of the target a miss is on', () => {
    const band = { key: 'perYear', lo: 1, hi: 6 };
    expect(titles(synthetic([metric('refusals_rate', 'misses', { perYear: 0.2 }, band)]))).toEqual(['Refusals are too rare']);
    expect(titles(synthetic([metric('refusals_rate', 'misses', { perYear: 9 }, band)]))).toEqual(['Refusals are too frequent']);
    expect(titles(synthetic([metric('stars_5', 'misses', { share: 0.07 }, { key: 'share', lo: 0, hi: 0.005 })]))).toEqual(['Star distribution: too many 5★']);
  });

  it('cites the constants it was run with, and a controlled rerun only when there is one', () => {
    const a = synthetic([metric('popularity_band', 'misses', { share: 0.2, median: 20 })], { buzzByYear: [{ year: 5, median: -0.2 }], finishShares: { dirty: 0.5, dq: 0.25 } });
    const lines = diagnose(a, [], { POP_BUZZ_WEIGHT: 1.5, POP_REVERSION: 0.02, FINISH_COST_DIRTY: 0.004, FINISH_COST_DQ: 0.008 }).flatMap((s) => s.lines).join('\n');
    expect(lines).toContain('predicts 35'); // 50 + (1.5 / 0.02) × −0.2
    expect(lines).toContain('0.0040 of buzz per match'); // 0.5 × 0.004 + 0.25 × 0.008
    expect(lines).toContain('**Untested.**');
    const after = synthetic([metric('popularity_band', 'misses', { share: 0.5, median: 30 })]);
    const withRerun = diagnose(a, [{ key: 'POP_REVERSION', value: 0.04, from: 0.02, baseline: a, variant: after }]).flatMap((s) => s.lines).join('\n');
    expect(withRerun).toContain('`POP_REVERSION` 0.02 → 0.04 on the same seeds: popularity_band 0.2 → 0.5');
    expect(withRerun).not.toContain('**Untested.**');
  });

  it('the year-1 peak is reported only when year 1 beats the mature years', () => {
    const peak = { profitByYear: [{ year: 1, median: 300 }, { year: 5, median: 100 }, { year: 10, median: 120 }] };
    expect(titles(synthetic([], peak))).toEqual(['Other findings for tuning (not §11.2 targets)']);
    expect(titles(synthetic([], { profitByYear: [{ year: 1, median: 50 }, { year: 5, median: 100 }] }))).toEqual([]);
  });

  it('the report carries the full constants hash, and reportIdentity reads it back', () => {
    const id = { scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) };
    const md = renderReport({ identity: id, years: 1, aggregate: synthetic([]), reruns: [], benchmark: { machine: { cpu: 'test', cores: 1, node: 'v0' }, workers: 1, wallSeconds: 1, runs: 1, secondsPer30YearWorld: { median: 1 } }, rerunSeeds: 0, fixedPriceSeeds: 0 });
    expect(reportIdentity(md)).toEqual({ engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
    expect(reportIdentity(md.replace(constantsHash(C), constantsHash(C).slice(0, 16) + '…'))).toBeNull();
  });
});

describe('report direction survives a JSON round-trip', () => {
  it('a measure with no upper limit still misses "too short" after metrics.json is read back', () => {
    const a: Aggregate = { seeds: 1, territoryYears: 1, evidence: {}, metrics: [{ id: 'career_p90', title: 'p90', target: '≥ 25 years', measured: '22.8 years', basis: 'b', status: 'misses', values: { p90: 22.8 }, bounds: { key: 'p90', lo: 25, hi: null } }] };
    const back = JSON.parse(JSON.stringify(a)) as Aggregate;
    expect(diagnose(back, []).map((s) => s.title)).toEqual(['Careers to retirement: the 90th percentile is too short']);
  });
});
