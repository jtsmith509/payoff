/**
 * `sim road` (I276): Road to December as a new game starts it (`--moves on|off`: Port Quinlan's style, the premise, town
 * and style-fit rules, with or without the move rules), its December played by the office (every proposal as made) to
 * the Classic, and judged as the page judges it. Read: the Classic's best blowoff (official stars), its house share,
 * the cash against week 40's, and how often the run wins over a grid of the two bars.
 *
 *   pnpm sim road --seeds 1-25 --moves on [--out out/road]
 *
 * `--december on|off` (I489) adds the booker's December rules, as a new game has them.
 *
 * Writes road.csv (a row per run) and road-report.md.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, barsOf, houseWords, judgeRoadToDecember, scenarioOver, startRoadToDecember, tick,
  type SimEvent,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';
import { harnessAdmission, harnessDecember, harnessFinishes, harnessHalls, harnessMoves, pageRules, pageWorld } from './rules';

export interface RoadRun { seed: number; folded: boolean; blowoff: number | null; share: number; cashUp: boolean; won: boolean }

export function runRoad(seed: number, c: Constants): RoadRun | null {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  let start;
  try { start = startRoadToDecember(id, c, { economy: { version: 1 }, ...pageRules() }); } catch { return null; }
  let w = start.world, last: readonly SimEvent[] = [];
  while (!scenarioOver(start.scenario, w)) { const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS }); w = r.world; last = r.events; }
  const v = judgeRoadToDecember(start.scenario, w, last);
  const show = last.find((e) => e.type === 'show' && e.payload.kind === 'tentpole');
  const blowoffs = last.filter((e) => e.type === 'match_result' && e.payload.cardKind === 'tentpole' && (e.payload.booked as { blowoff?: boolean } | undefined)?.blowoff === true);
  const stars = blowoffs.map((e) => e.payload.starsDisplay as number | null).filter((s): s is number => s !== null);
  const cap = (show?.payload.capacity as number | undefined) ?? 0;
  return {
    seed, folded: w.status === 'folded' || !w.promotion, blowoff: stars.length ? Math.max(...stars) : null,
    share: cap > 0 ? ((show?.payload.attendance as number | undefined) ?? 0) / cap : 0, cashUp: v.goals.find((g) => g.id === 'cash')?.met === true, won: v.won,
  };
}

const STARS = [3.5, 3.75, 4, 4.25, 4.5, 4.75, 5];
const SHARES = [0.8, 0.85, 0.9, 0.95, 1];
const wins = (rs: readonly RoadRun[], stars: number, share: number) => rs.filter((r) => !r.folded && r.cashUp && r.blowoff !== null && r.blowoff >= stars && r.share >= share).length;

export function renderRoadReport(runs: readonly RoadRun[], seeds: readonly number[]): string {
  const n = runs.length, pct = (k: number) => `${k} (${Math.round((100 * k) / Math.max(1, n))}%)`;
  const bars = barsOf(ROAD_TO_DECEMBER, pageWorld());
  const lines = [
    `# sim road: Road to December's bars${harnessMoves() ? `, move rules ${harnessMoves()}` : ''}${harnessHalls() ? `, hall rules ${harnessHalls()}` : ''}${harnessAdmission() ? `, admission rules ${harnessAdmission()}` : ''}${harnessFinishes() ? `, finishes rules ${harnessFinishes()}` : ''}${harnessDecember() ? ', December rules on' : ''} (I276)`, '',
    `Seeds ${seeds[0]}–${seeds.at(-1)} (${n} runs); engine ${ENGINE_VERSION}; ${harnessMoves() ? 'a new game\'s rules' : 'the harness\'s own rules'}, the office booking every week to the Classic. Bars these runs are judged on: a blowoff ${bars.blowoffStars}★, the Classic ${houseWords(bars.houseShare)}, more cash than at week 40 (the bars before the move, hall and admission rules: ${ROAD_TO_DECEMBER.blowoffStars}★, ${houseWords(ROAD_TO_DECEMBER.houseShare)}).`, '',
    `Won as judged: ${pct(runs.filter((r) => r.won).length)}. Cash up: ${pct(runs.filter((r) => r.cashUp).length)}. A blowoff at the Classic: ${pct(runs.filter((r) => r.blowoff !== null).length)}. Folded: ${runs.filter((r) => r.folded).length}.`, '',
    'Best blowoff (official stars): ' + STARS.map((s) => `≥${s}: ${runs.filter((r) => r.blowoff !== null && r.blowoff >= s).length}`).join(' · '), '',
    'House share: ' + SHARES.map((s) => `≥${Math.round(100 * s)}%: ${runs.filter((r) => r.share >= s).length}`).join(' · '), '',
    '## Wins over the bars (cash up as well)', '',
    `| Blowoff ★ | ${SHARES.map((s) => `${Math.round(100 * s)}%`).join(' | ')} |`, `|---:|${SHARES.map(() => '---:').join('|')}|`,
    ...STARS.map((s) => `| ${s} | ${SHARES.map((h) => wins(runs, s, h)).join(' | ')} |`),
    '', 'Per run: road.csv.',
  ];
  return lines.join('\n') + '\n';
}

export function runRoadHarness(seeds: readonly number[], c: Constants, outDir: string): { runs: RoadRun[]; report: string } {
  ensureDir(outDir);
  const csv = new CsvWriter(outDir, 'road.csv', ['seed', 'folded', 'blowoff', 'share', 'cashUp', 'won'], `sim road ${harnessMoves() ?? 'as built'}`);
  const runs: RoadRun[] = [];
  for (const seed of seeds) { const r = runRoad(seed, c); if (r) { runs.push(r); csv.row({ ...r }); } }
  csv.close();
  const report = renderRoadReport(runs, seeds);
  writeFileSync(join(outDir, 'road-report.md'), report);
  return { runs, report };
}
