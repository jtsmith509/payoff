/**
 * `sim settled` (D187, docs/SETTLED-PLAN.md): does a payoff settle anything? On matched seeds, a year from scratch as a new
 * game starts it (the booker's draft, a vacant championship, personal deals, the style, premise, town and style-fit rules),
 * played by the AI owner and booker for 52 weeks. Read from the events:
 *
 * - **Blowoffs,** and the pairs blown off more than once in the year.
 * - **Returns:** after a blowoff, the first week the pair meets again in a main event or semi-main (any card), and how many
 *   blowoffs see one within RETURN_WINDOW weeks.
 * - **The championship:** its reigns (a crowning or a change), the champions, the share of reigns the two most frequent
 *   holders account for, and the share of title bouts between the most common pair.
 *
 *   pnpm sim settled --seeds 1-25 [--out out/settled]
 *
 * Writes settled.csv (a row per run) and settled-report.md.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  CHANNEL_SIX, DEFAULT_HOOKS, ENGINE_VERSION, FIRST_CHAMPION, ROAD_TO_DECEMBER, VACANT_BELT, judgeChannelSix, judgeRoadToDecember, judgeVacantBelt,
  SETTLED_COST, startChannelSix, startFirstChampion, startRoadToDecember, startVacantBelt, withSettledMemory, type RunIdentity, type ScenarioState, type ScenarioVerdict, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, generateDraftPool, officeDraft, pairKey, tick,
  type Economy, type SimEvent, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

/** Weeks after a blowoff in which a featured meeting of the same pair counts as a return. */
export const RETURN_WINDOW = 26;
const WEEKS = 52;

export interface SettledRun {
  seed: number; arm: string; folded: boolean; closingCash: number;
  blowoffs: number; repeatPairs: number;
  /** Blowoffs whose pair met again in a main event or semi-main within RETURN_WINDOW weeks; the mean weeks to that meeting. */
  returns: number; returnWeeks: number;
  /** Featured bouts (main events and semi-mains), and how many were between a pair blown off earlier in the year. */
  featured: number; featuredSettled: number;
  /** The championship: reigns, champions, the two most frequent holders' share of reigns, the commonest pair's share of title bouts. */
  reigns: number; champions: number; topTwoShare: number; titleBouts: number; topPairShare: number;
}

/** A new game's year from scratch (the page's defaults on 0.45): the booker's draft and every rule a new run starts with. */
export function startYear(seed: number, c: Constants, opts: { settled?: (w: World) => World } = {}): World {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const pool = generateDraftPool(id, c);
  const w = createDraftWorld(pool, officeDraft(pool, 'booker'), c, {
    title: true, economy: { version: 1 } as Economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: true, townMemory: true, styleFit: true,
  });
  return opts.settled ? opts.settled(w) : w;
}

export function playYear(start: World, seed: number, c: Constants): { world: World; events: SimEvent[][] } {
  let w = start;
  const events: SimEvent[][] = [];
  while (w.week < start.week + WEEKS && w.status !== 'folded') {
    const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    events.push([...r.events]);
    w = r.world;
  }
  void seed;
  return { world: w, events };
}

export function readSettled(weeks: readonly SimEvent[][]): Omit<SettledRun, 'seed' | 'arm' | 'folded' | 'closingCash'> {
  const blown = new Map<string, number[]>();
  const featuredBy = new Map<string, number[]>();
  let featured = 0, featuredSettled = 0;
  const holders: string[] = [];
  const titlePairs = new Map<string, number>();
  for (const evs of weeks) for (const e of evs) {
    const p = e.payload as Record<string, unknown>;
    if (e.type === 'blowoff') { const k = p.key as string; (blown.get(k) ?? blown.set(k, []).get(k)!).push(e.week); }
    if (e.type === 'match_result' && e.participants.length === 2) {
      const idx = p.index as number, n = p.matchCount as number;
      if (n >= 2 && idx >= n - 2) {
        const k = pairKey(e.participants[0]!, e.participants[1]!);
        featured++;
        if ((blown.get(k) ?? []).some((wk) => wk < e.week)) featuredSettled++;
        (featuredBy.get(k) ?? featuredBy.set(k, []).get(k)!).push(e.week);
      }
    }
    if (e.type === 'title_change') holders.push(p.to as string);
    if ((e.type === 'title_change' || e.type === 'title_defense') && e.participants.length === 2 && (e.type === 'title_change' || p.holder)) {
      const k = pairKey(e.participants[0]!, e.participants[1]!);
      titlePairs.set(k, (titlePairs.get(k) ?? 0) + 1);
    }
  }
  let blowoffs = 0, returns = 0, returnSum = 0;
  for (const [k, weeksBlown] of blown) for (const wk of weeksBlown) {
    blowoffs++;
    const next = (featuredBy.get(k) ?? []).find((x) => x > wk);
    if (next !== undefined && next - wk <= RETURN_WINDOW) { returns++; returnSum += next - wk; }
  }
  const byHolder = new Map<string, number>();
  for (const h of holders) byHolder.set(h, (byHolder.get(h) ?? 0) + 1);
  const counts = [...byHolder.values()].sort((a, b) => b - a);
  const titleBouts = [...titlePairs.values()].reduce((a, b) => a + b, 0);
  return {
    blowoffs, repeatPairs: [...blown.values()].filter((x) => x.length > 1).length,
    returns, returnWeeks: returns ? returnSum / returns : NaN,
    featured, featuredSettled,
    reigns: holders.length, champions: byHolder.size, topTwoShare: holders.length ? ((counts[0] ?? 0) + (counts[1] ?? 0)) / holders.length : NaN,
    titleBouts, topPairShare: titleBouts ? Math.max(...titlePairs.values()) / titleBouts : NaN,
  };
}

export type SettledArm = { name: string; settled?: (w: World) => World };

/**
 * The arms `sim settled` compares (D187): today's rules; and at a few costs, the crowd alone (the booker books as if it
 * didn't remember) against the crowd and the booker, so the booker's memory is judged by the money it makes.
 */
export const SETTLED_ARMS: readonly SettledArm[] = [
  { name: 'today' },
  ...[0.3, SETTLED_COST].flatMap((cost) => [
    { name: `crowd ${cost}`, settled: (w: World) => withSettledMemory(w, { cost, booker: false }) },
    { name: `crowd and booker ${cost}`, settled: (w: World) => withSettledMemory(w, { cost }) },
  ]),
]

export function settledSeed(seed: number, c: Constants, arms: readonly SettledArm[]): SettledRun[] {
  return arms.map((arm) => {
    const start = startYear(seed, c, arm.settled ? { settled: arm.settled } : {});
    const r = playYear(start, seed, c);
    return { seed, arm: arm.name, folded: r.world.status === 'folded', closingCash: r.world.promotion?.cash ?? 0, ...readSettled(r.events) };
  });
}

export const SETTLED_COLUMNS = [
  'seed', 'arm', 'folded', 'closingCash', 'blowoffs', 'repeatPairs', 'returns', 'returnWeeks', 'featured', 'featuredSettled',
  'reigns', 'champions', 'topTwoShare', 'titleBouts', 'topPairShare',
] as const;

export function runSettledHarness(seeds: readonly number[], out: string, c: Constants, arms: readonly SettledArm[] = SETTLED_ARMS): { report: string; runs: SettledRun[] } {
  ensureDir(out);
  const csv = new CsvWriter(out, 'settled.csv', SETTLED_COLUMNS, `settled: one row per run; seeds ${seeds.length}; engine ${ENGINE_VERSION}`);
  const runs: SettledRun[] = [];
  for (const s of seeds) for (const r of settledSeed(s, c, arms)) { runs.push(r); csv.row(r as unknown as Record<string, unknown>); }
  csv.close();
  const report = settledReport(runs, seeds, arms) + scenariosReport(settledScenarios(seeds, c));
  writeFileSync(join(out, 'settled-report.md'), report);
  return { report, runs };
}

export function settledReport(runs: readonly SettledRun[], seeds: readonly number[], arms: readonly SettledArm[]): string {
  const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—');
  const mean = (xs: readonly number[]) => { const ys = xs.filter(Number.isFinite); return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : NaN; };
  const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '—');
  const lines = [
    '# sim settled: does a payoff settle anything? (D187)', '',
    `Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}); engine ${ENGINE_VERSION}; a year from scratch (the booker's draft, a vacant championship, personal deals, Balanced, the premise, town and style-fit rules), 52 weeks, the AI owner and booker. A return is the blown-off pair meeting again in a main event or semi-main within ${RETURN_WINDOW} weeks.`, '',
    '| Arm | Blowoffs | Pairs blown off twice or more | Returns within 26 weeks | Weeks to a return | Featured bouts between a settled pair | Reigns | Champions | Two commonest holders\' share | Commonest pair\'s share of title bouts | Folded | Median cash |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|',
  ];
  for (const arm of arms) {
    const rs = runs.filter((r) => r.arm === arm.name);
    const cash = [...rs.map((r) => r.closingCash)].sort((a, b) => a - b);
    lines.push(`| ${arm.name} | ${sum(rs.map((r) => r.blowoffs))} | ${sum(rs.map((r) => r.repeatPairs))} | ${sum(rs.map((r) => r.returns))} (${pct(sum(rs.map((r) => r.returns)), sum(rs.map((r) => r.blowoffs)))}) | ${f(mean(rs.map((r) => r.returnWeeks)), 1)} | ${sum(rs.map((r) => r.featuredSettled))} of ${sum(rs.map((r) => r.featured))} (${pct(sum(rs.map((r) => r.featuredSettled)), sum(rs.map((r) => r.featured)))}) | ${f(mean(rs.map((r) => r.reigns)), 1)} | ${f(mean(rs.map((r) => r.champions)), 1)} | ${f(mean(rs.map((r) => r.topTwoShare)))} | ${f(mean(rs.map((r) => r.topPairShare)))} | ${rs.filter((r) => r.folded).length}/${rs.length} | $${Math.round((cash[Math.floor(cash.length / 2)] ?? 0) / 100).toLocaleString('en-US')} |`);
  }
  lines.push('', 'Per run: settled.csv.');
  return lines.join('\n') + '\n';
}

/** A scenario as a new game starts it (every rule the page starts it with), with or without the settled rules (D187). */
interface ScenarioCase {
  name: string;
  endWeek: number;
  start: (id: RunIdentity, c: Constants, settled: boolean) => { world: World; scenario: ScenarioState };
  judge?: (s: ScenarioState, w: World, last: readonly SimEvent[]) => ScenarioVerdict;
}
const RULES = { economy: { version: 1 } as Economy, style: { featureStyle: 'balanced', rosterStyle: 'mixed' } as const, premises: true, townMemory: true, styleFit: true };
export const SCENARIO_CASES: readonly ScenarioCase[] = [
  { name: 'Road to December', endWeek: ROAD_TO_DECEMBER.endWeek, start: (id, c, settledMemory) => startRoadToDecember(id, c, { ...RULES, settledMemory }), judge: judgeRoadToDecember },
  { name: 'The First Champion', endWeek: FIRST_CHAMPION.endWeek, start: (id, c, settledMemory) => startFirstChampion(id, c, { ...RULES, settledMemory }) },
  { name: 'Wrestling on Channel 6', endWeek: CHANNEL_SIX.endWeek, start: (id, c, settledMemory) => startChannelSix(id, c, { ...RULES, presence: true, settledMemory }), judge: judgeChannelSix },
  { name: 'The Vacant Belt', endWeek: VACANT_BELT.endWeek, start: (id, c, settledMemory) => startVacantBelt(id, c, { ...RULES, settledMemory }), judge: judgeVacantBelt },
];

export interface ScenarioRun { scenario: string; seed: number; settled: boolean; cash: number; won: boolean | null; goals: Record<string, boolean> }

/** Each scenario played to its end by the AI owner and booker, without and with the settled rules (the AI never commissions a belt). */
export function settledScenarios(seeds: readonly number[], c: Constants): ScenarioRun[] {
  const runs: ScenarioRun[] = [];
  for (const sc of SCENARIO_CASES) for (const seed of seeds) for (const settled of [false, true]) {
    const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
    let w: World, scenario: ScenarioState;
    try { ({ world: w, scenario } = sc.start(id, c, settled)); } catch { continue; }
    let last: readonly SimEvent[] = [];
    while (w.week < sc.endWeek && w.status === 'running') { const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS }); w = r.world; last = r.events; }
    const v = sc.judge?.(scenario, w, last);
    runs.push({ scenario: sc.name, seed, settled, cash: w.promotion?.cash ?? 0, won: v ? v.won : null, goals: Object.fromEntries((v?.goals ?? []).map((g) => [g.id, g.met])) });
  }
  return runs;
}

export function scenariosReport(runs: readonly ScenarioRun[]): string {
  const lines = ['', '## The scenarios, played by the AI to their end, without and with the settled rules', '', '| Scenario | Runs | Goals met without → with | Won without → with | Cash with − without (mean, ± s.e.) | Seeds with less cash |', '|---|---:|---|---:|---:|---:|'];
  for (const sc of SCENARIO_CASES) {
    const off = runs.filter((r) => r.scenario === sc.name && !r.settled), on = runs.filter((r) => r.scenario === sc.name && r.settled);
    const pairs = off.map((r) => [r, on.find((x) => x.seed === r.seed)] as const).filter((p): p is readonly [ScenarioRun, ScenarioRun] => p[1] !== undefined);
    const d = pairs.map(([a, b]) => (b.cash - a.cash) / 100);
    const mean = d.reduce((a, b) => a + b, 0) / (d.length || 1);
    const se = d.length > 1 ? Math.sqrt(d.reduce((a, b) => a + (b - mean) ** 2, 0) / (d.length - 1) / d.length) : NaN;
    const ids = [...new Set(off.flatMap((r) => Object.keys(r.goals)))];
    const goals = ids.map((g) => `${g} ${off.filter((r) => r.goals[g]).length} → ${on.filter((r) => r.goals[g]).length}`).join(' · ') || '—';
    const won = sc.judge ? `${off.filter((r) => r.won).length} → ${on.filter((r) => r.won).length}` : '—';
    lines.push(`| ${sc.name} | ${pairs.length} | ${goals} | ${won} | ${Math.round(mean) >= 0 ? '+' : '−'}$${Math.abs(Math.round(mean)).toLocaleString('en-US')} ± ${Number.isFinite(se) ? Math.round(se).toLocaleString('en-US') : '—'} | ${d.filter((x) => x < 0).length} of ${d.length} |`);
  }
  return lines.join('\n') + '\n';
}
