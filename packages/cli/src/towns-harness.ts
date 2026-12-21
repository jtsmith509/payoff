/**
 * `sim towns` (D182 release 2, docs/VARIETY-PLAN.md): a town remembers a feud, on matched seeds. Each seed is played six
 * ways from the same start: the three layouts of `sim routes` (the booker alone, the planner's old layout, the booker's
 * routes), each without the town rules and with them. Two worlds, as `sim routes`: Road to December from the takeover to
 * the Classic, judged as the scenario is, and the stock world for a year (premise rules and Port Quinlan's style in both).
 *
 * Read from the events, beside `sim routes`' measures: the town rules' cost (repeated town visits, and the heat exponent
 * they took), and the heat going into each blowoff.
 *
 *   pnpm sim towns --seeds 1-25 [--out out/towns]
 *
 * Writes towns.csv (a row per run) and towns-report.md.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  ENGINE_VERSION, HARBOR_STYLE, REPEAT_BEAT, RULESET_VERSION, STANDARD_SCENARIO,
  generateWorld, judgeRoadToDecember, scenarioOver, startRoadToDecember, withPremises, withStyle, withTownMemory,
  type ScenarioState, type SimEvent, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';
import { ROUTE_ARMS, play, readRun, type RoutesArm, type RoutesWorld } from './routes-harness';

export interface TownsRun {
  seed: number; world: RoutesWorld; arm: RoutesArm; towns: boolean;
  folded: boolean; closingCash: number; prestige: number;
  programs: number; streak: number; streak3: number; variety: number; blowoffs: number; payoffWeeks: number;
  fourStar: number; sellouts: number;
  /** Repeated town visits (Σ count − 1) and the exponent they cost; the mean exponent going into a blowoff. */
  repeats: number; cost: number; blowoffHeat: number;
  won: boolean | null; houseGoal: boolean | null; cashGoal: boolean | null;
}

function townsRead(weeks: readonly SimEvent[][]): { repeats: number; cost: number; blowoffHeat: number } {
  let repeats = 0, cost = 0;
  const heat: number[] = [];
  for (const evs of weeks) for (const e of evs) {
    const p = e.payload as Record<string, unknown>;
    if (e.type === 'heat' && Array.isArray(p.townRepeats)) {
      repeats += (p.townRepeats as Array<{ count: number }>).reduce((x, t) => x + t.count - 1, 0);
      cost += (p.townCost as number) ?? 0;
    }
    if (e.type === 'blowoff') heat.push(p.exponentBefore as number);
  }
  return { repeats, cost, blowoffHeat: heat.length ? heat.reduce((a, b) => a + b, 0) / heat.length : NaN };
}

export function townsSeed(seed: number, c: Constants): TownsRun[] {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const out: TownsRun[] = [];
  let road: { world: World; scenario: ScenarioState } | null;
  try { road = startRoadToDecember(id, c, { style: HARBOR_STYLE, premises: true }); } catch { road = null; }
  const stock0 = withPremises(withStyle(generateWorld(id, c), HARBOR_STYLE));
  for (const towns of [false, true]) {
    for (const arm of ROUTE_ARMS) {
      if (road) {
        const sc = road.scenario, start = towns ? withTownMemory(road.world) : road.world;
        const r = play(start, arm, seed, c, (w) => scenarioOver(sc, w));
        const v = judgeRoadToDecember(sc, r.world, r.events.at(-1) ?? []);
        const goal = (k: string) => v.goals.find((g) => g.id === k)?.met ?? false;
        const x = readRun(start, r.world, r.events);
        out.push({ seed, world: 'road', arm, towns, ...pick(x), ...townsRead(r.events), won: v.won, houseGoal: goal('house'), cashGoal: goal('cash') });
      }
      const stock = towns ? withTownMemory(stock0) : stock0;
      const r = play(stock, arm, seed, c, (w) => w.week >= stock.week + 52);
      out.push({ seed, world: 'stock', arm, towns, ...pick(readRun(stock, r.world, r.events)), ...townsRead(r.events), won: null, houseGoal: null, cashGoal: null });
    }
  }
  return out;
}

function pick(x: ReturnType<typeof readRun>) {
  const { folded, closingCash, prestige, programs, streak, streak3, variety, blowoffs, payoffWeeks, fourStar, sellouts } = x;
  return { folded, closingCash, prestige, programs, streak, streak3, variety, blowoffs, payoffWeeks, fourStar, sellouts };
}

export const TOWNS_COLUMNS = [
  'seed', 'world', 'arm', 'towns', 'folded', 'closingCash', 'prestige', 'programs', 'streak', 'streak3', 'variety', 'blowoffs', 'payoffWeeks',
  'fourStar', 'sellouts', 'repeats', 'cost', 'blowoffHeat', 'won', 'houseGoal', 'cashGoal',
] as const;

export function runTownsHarness(seeds: readonly number[], out: string, c: Constants): { report: string; runs: TownsRun[] } {
  ensureDir(out);
  const csv = new CsvWriter(out, 'towns.csv', TOWNS_COLUMNS, `towns: one row per run; seeds ${seeds.length}; engine ${ENGINE_VERSION}`);
  const runs: TownsRun[] = [];
  for (const s of seeds) for (const r of townsSeed(s, c)) { runs.push(r); csv.row(r as unknown as Record<string, unknown>); }
  csv.close();
  const report = townsReport(runs, seeds);
  writeFileSync(join(out, 'towns-report.md'), report);
  return { report, runs };
}

export function townsReport(runs: readonly TownsRun[], seeds: readonly number[]): string {
  const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—');
  const mean = (xs: readonly number[]) => { const ys = xs.filter(Number.isFinite); return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : NaN; };
  const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
  const median = (xs: readonly number[]) => { const ys = [...xs].sort((a, b) => a - b); return ys.length ? ys[Math.floor(ys.length / 2)]! : NaN; };
  const lines: string[] = [
    `# sim towns: a town remembers a feud (D182 release 2)`, '',
    `Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}); engine ${ENGINE_VERSION}; REPEAT_BEAT ${REPEAT_BEAT}. Matched seeds: every arm starts from the same world.`, '',
    '`pnpm sim towns --seeds ' + `${seeds[0]}-${seeds.at(-1)}` + '` (packages/cli/src/towns-harness.ts). The layouts are `sim routes`\' (the booker alone; the planner\'s old layout; the booker\'s routes), each played without the town rules and with them. A repeat is a town seeing a pair\'s same beat (the same winner, clean or escaping) in a main event or semi-main on its next visit; the cost is the heat exponent the repeats took. 4★ bouts and sellouts count every bout on every card.', '',
  ];
  for (const world of ['road', 'stock'] as const) {
    const of = (arm: RoutesArm, towns: boolean) => runs.filter((r) => r.world === world && r.arm === arm && r.towns === towns);
    if (!of('booker', false).length) continue;
    lines.push(`## ${world === 'road' ? 'Road to December (week 40 to the Classic)' : 'The stock world, one year'}`, '');
    lines.push('| Layout | Town rules | Repeated visits | Heat they cost | Heat going into a blowoff | Longest same beat | 4★ bouts | Sellouts | Blowoffs | Median cash' + (world === 'road' ? ' | Won | House | Cash |' : ' |'));
    lines.push('|---|---|---:|---:|---:|---:|---:|---:|---:|---:|' + (world === 'road' ? '---:|---:|---:|' : ''));
    for (const arm of ROUTE_ARMS) for (const towns of [false, true]) {
      const rs = of(arm, towns);
      const cnt = (k: 'won' | 'houseGoal' | 'cashGoal') => `${rs.filter((r) => r[k]).length}/${rs.length}`;
      lines.push(`| ${arm} | ${towns ? 'on' : 'off'} | ${towns ? sum(rs.map((r) => r.repeats)) : '—'} | ${towns ? f(sum(rs.map((r) => r.cost))) : '—'} | ${f(mean(rs.map((r) => r.blowoffHeat)))} | ${f(mean(rs.map((r) => r.streak)))} | ${sum(rs.map((r) => r.fourStar))} | ${sum(rs.map((r) => r.sellouts))} | ${sum(rs.map((r) => r.blowoffs))} | $${median(rs.map((r) => r.closingCash)).toLocaleString('en-US')}`
        + (world === 'road' ? ` | ${cnt('won')} | ${cnt('houseGoal')} | ${cnt('cashGoal')} |` : ' |'));
    }
    lines.push('');
  }
  return lines.join('\n') + '\n';
}
