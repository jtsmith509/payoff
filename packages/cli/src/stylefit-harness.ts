/**
 * `sim stylefit` (D182 release 3, docs/VARIETY-PLAN.md): ring styles that fit, on matched seeds. Each seed is played
 * twice from the same start, the booker booking every card, without the style rules for the ring and with them: Road
 * to December from the takeover to the Classic, judged as the scenario is, and the stock world for a year (premise
 * rules and Port Quinlan's style in both).
 *
 * Read from the events: every bout between two styles that fit (by the program's styles, in both arms), its length,
 * whether the fit landed (both worked its phase together, with the time for it) and its stars, by length; and the
 * run's 4★ bouts, sellouts and cash.
 *
 *   pnpm sim stylefit --seeds 1-25 [--out out/stylefit]
 *
 * Writes stylefit.csv (a row per run) and stylefit-report.md.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  ENGINE_VERSION, FIT_FULL_MINUTES, FIT_MIN_MINUTES, HARBOR_STYLE, RULESET_VERSION, STANDARD_SCENARIO, STYLE_FIT_SHARE,
  generateWorld, judgeRoadToDecember, ringStyleOf, scenarioOver, startRoadToDecember, styleFit, withPremises, withStyle, withStyleFit,
  type FitPhase, type ScenarioState, type SimEvent, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';
import { play, readRun, type RoutesWorld } from './routes-harness';

/** Length bands, by what the fit gets: none, part of it, all of it. */
export const BANDS = ['short', 'part', 'full'] as const;
export type Band = (typeof BANDS)[number];
const bandOf = (minutes: number): Band => (minutes <= FIT_MIN_MINUTES ? 'short' : minutes < FIT_FULL_MINUTES ? 'part' : 'full');

export interface FitBout { phase: FitPhase; band: Band; minutes: number; stars: number; landed: boolean | null; factor: number | null }

export interface StyleFitRun {
  seed: number; world: RoutesWorld; on: boolean;
  folded: boolean; closingCash: number; bouts: number; meanStars: number; fourStar: number; sellouts: number;
  /** Bouts between fitting styles, and among them the ones that landed (on only). */
  fitted: number; landed: number;
  won: boolean | null;
  fits: FitBout[];
}

function fitsOf(world: World, weeks: readonly SimEvent[][]): { fits: FitBout[]; bouts: number; stars: number } {
  const style = (id: string) => (world.characters[id] ? ringStyleOf(world.identity.seed, world.characters[id]!, world.wrestlers[id]?.attraction?.kind === 'giant') : undefined);
  const fits: FitBout[] = [];
  let bouts = 0, stars = 0;
  for (const evs of weeks) for (const e of evs) {
    if (e.type !== 'match_result' || e.participants.length !== 2) continue;
    const p = e.payload as Record<string, unknown>;
    const s = p.starsRaw as number | null;
    if (s === null || s === undefined) continue;
    bouts++; stars += s;
    const phase = styleFit(style(e.participants[0]!), style(e.participants[1]!));
    if (!phase) continue;
    const fit = p.fit as { factor: number } | undefined;
    fits.push({ phase, band: bandOf(p.minutes as number), minutes: p.minutes as number, stars: s, landed: fit ? fit.factor > 1 : null, factor: fit ? fit.factor : null });
  }
  return { fits, bouts, stars };
}

export function styleFitSeed(seed: number, c: Constants): StyleFitRun[] {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const out: StyleFitRun[] = [];
  let road: { world: World; scenario: ScenarioState } | null;
  try { road = startRoadToDecember(id, c, { style: HARBOR_STYLE, premises: true }); } catch { road = null; }
  const stock0 = withPremises(withStyle(generateWorld(id, c), HARBOR_STYLE));
  for (const on of [false, true]) {
    if (road) {
      const sc: ScenarioState = road.scenario, start = on ? withStyleFit(road.world) : road.world;
      const r = play(start, 'booker', seed, c, (w) => scenarioOver(sc, w));
      const v = judgeRoadToDecember(sc, r.world, r.events.at(-1) ?? []);
      const x = readRun(start, r.world, r.events), f = fitsOf(r.world, r.events);
      out.push(row(seed, 'road', on, x, f, v.won));
    }
    const stock = on ? withStyleFit(stock0) : stock0;
    const r = play(stock, 'booker', seed, c, (w) => w.week >= stock.week + 52);
    out.push(row(seed, 'stock', on, readRun(stock, r.world, r.events), fitsOf(r.world, r.events), null));
  }
  return out;
}

function row(seed: number, world: RoutesWorld, on: boolean, x: ReturnType<typeof readRun>, f: ReturnType<typeof fitsOf>, won: boolean | null): StyleFitRun {
  return { seed, world, on, folded: x.folded, closingCash: x.closingCash, bouts: f.bouts, meanStars: f.bouts ? f.stars / f.bouts : NaN, fourStar: x.fourStar, sellouts: x.sellouts,
    fitted: f.fits.length, landed: f.fits.filter((b) => b.landed).length, won, fits: f.fits };
}

export const STYLEFIT_COLUMNS = ['seed', 'world', 'on', 'folded', 'closingCash', 'bouts', 'meanStars', 'fourStar', 'sellouts', 'fitted', 'landed', 'won'] as const;

export function runStyleFitHarness(seeds: readonly number[], out: string, c: Constants): { report: string; runs: StyleFitRun[] } {
  ensureDir(out);
  const csv = new CsvWriter(out, 'stylefit.csv', STYLEFIT_COLUMNS, `stylefit: one row per run; seeds ${seeds.length}; engine ${ENGINE_VERSION}`);
  const runs: StyleFitRun[] = [];
  for (const s of seeds) for (const r of styleFitSeed(s, c)) { runs.push(r); const { fits: _f, ...rest } = r; csv.row(rest as unknown as Record<string, unknown>); }
  csv.close();
  const report = styleFitReport(runs, seeds);
  writeFileSync(join(out, 'stylefit-report.md'), report);
  return { report, runs };
}

export function styleFitReport(runs: readonly StyleFitRun[], seeds: readonly number[]): string {
  const f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—');
  const mean = (xs: readonly number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
  const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
  const median = (xs: readonly number[]) => { const ys = [...xs].sort((a, b) => a - b); return ys.length ? ys[Math.floor(ys.length / 2)]! : NaN; };
  const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : '—');
  const lines: string[] = [
    `# sim stylefit: ring styles that fit (D182 release 3)`, '',
    `Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}); engine ${ENGINE_VERSION}; STYLE_FIT_SHARE ${STYLE_FIT_SHARE}, none at ${FIT_MIN_MINUTES} minutes or less, all of it from ${FIT_FULL_MINUTES}. Matched seeds: both arms start from the same world, and the booker books every card.`, '',
    '`pnpm sim stylefit --seeds ' + `${seeds[0]}-${seeds.at(-1)}` + '` (packages/cli/src/stylefit-harness.ts). A fitted bout is one between two styles that fit (Brawler and Technical, the heat; Technical and Aerial, the comeback; Power and Aerial, the finish), by the program\'s styles, in both arms; it landed when both worked its phase together. Lengths: short (≤ 6 minutes, no room for it), part (7–13) and full (14 or more).', '',
  ];
  for (const world of ['road', 'stock'] as const) {
    const of = (on: boolean) => runs.filter((r) => r.world === world && r.on === on);
    if (!of(false).length) continue;
    lines.push(`## ${world === 'road' ? 'Road to December (week 40 to the Classic)' : 'The stock world, one year'}`, '');
    lines.push('| Style rules | Bouts | Mean stars | 4★ bouts | Sellouts | Median cash | Fitted bouts | Landed' + (world === 'road' ? ' | Won |' : ' |'));
    lines.push('|---|---:|---:|---:|---:|---:|---:|---:|' + (world === 'road' ? '---:|' : ''));
    for (const on of [false, true]) {
      const rs = of(on);
      lines.push(`| ${on ? 'on' : 'off'} | ${sum(rs.map((r) => r.bouts))} | ${f(mean(rs.map((r) => r.meanStars)), 3)} | ${sum(rs.map((r) => r.fourStar))} | ${sum(rs.map((r) => r.sellouts))} | $${median(rs.map((r) => r.closingCash)).toLocaleString('en-US')} | ${sum(rs.map((r) => r.fitted))} | ${on ? pct(sum(rs.map((r) => r.landed)), sum(rs.map((r) => r.fitted))) : '—'}` + (world === 'road' ? ` | ${rs.filter((r) => r.won).length}/${rs.length} |` : ' |'));
    }
    lines.push('', 'Fitted bouts by length: how many, how many landed, the mean factor on the fitting phase when it landed, and the mean stars, without the rules and with them.', '');
    lines.push('| Phase | Length | Bouts (off / on) | Landed | Factor when landed | Mean stars off | Mean stars on | Difference |');
    lines.push('|---|---|---:|---:|---:|---:|---:|---:|');
    for (const phase of ['heat', 'comeback', 'finish'] as const) for (const band of BANDS) {
      const off = of(false).flatMap((r) => r.fits).filter((b) => b.phase === phase && b.band === band);
      const on = of(true).flatMap((r) => r.fits).filter((b) => b.phase === phase && b.band === band);
      if (!off.length && !on.length) continue;
      const landed = on.filter((b) => b.landed);
      const so = mean(off.map((b) => b.stars)), sn = mean(on.map((b) => b.stars));
      lines.push(`| ${phase} | ${band} | ${off.length} / ${on.length} | ${pct(landed.length, on.length)} | ${f(mean(landed.map((b) => b.factor!)), 3)} | ${f(so)} | ${f(sn)} | ${Number.isFinite(sn - so) ? `${sn - so >= 0 ? '+' : '−'}${Math.abs(sn - so).toFixed(2)}` : '—'} |`);
    }
    lines.push('');
  }
  return lines.join('\n') + '\n';
}
