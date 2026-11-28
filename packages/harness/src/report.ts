/**
 * The calibration report (brief §7a, §10): every Formula Spec §11.2 measure with
 * its target, measured value, counts and denominators, and status; a diagnosis
 * for each miss (candidate drivers and their evidence; causal claims only from
 * controlled reruns); controlled reruns; and the benchmark. Pure: returns Markdown.
 */
import type { Aggregate, Metric } from './aggregate';
import { diagnose } from './diagnosis';

export interface ReportInput {
  readonly identity: { scenarioId: string; engineVersion: string; rulesetVersion: string; constantsHash: string };
  readonly years: number;
  readonly aggregate: Aggregate;
  readonly reruns: ReadonlyArray<{ key: string; value: number; from: number; set?: Readonly<Record<string, number>>; fromSet?: Readonly<Record<string, number>>; baseline: Aggregate; variant: Aggregate }>;
  readonly benchmark: { machine: { cpu: string; cores: number; node: string }; workers: number; wallSeconds: number; runs: number; secondsPer30YearWorld: { median: number | null } };
  readonly rerunSeeds: number;
  readonly fixedPriceSeeds: number;
}

const STATUS: Record<Metric['status'], string> = { meets: '✅ meets', misses: '❌ misses', reported: 'ℹ️ reported', unavailable: '⚪ unavailable' };
const cell = (s: string) => s.replace(/\|/g, '\\|');

export function renderReport(r: ReportInput): string {
  const a = r.aggregate;
  const count = (s: Metric['status']) => a.metrics.filter((m) => m.status === s).length;
  const out: string[] = [];
  out.push('# Payoff M1a — calibration report', '');
  out.push(`Scenario \`${r.identity.scenarioId}\`, engine ${r.identity.engineVersion}, ruleset ${r.identity.rulesetVersion}, constants \`${r.identity.constantsHash.slice(0, 16)}…\`.`);
  out.push(`${a.seeds} seeds × ${r.years} years on the real AI (owner pricing), ${a.territoryYears.toFixed(0)} territory-years; ${r.fixedPriceSeeds} fixed-price runs; controlled reruns on ${r.rerunSeeds} seeds each. Fixed staff (spec §2.4).`, '');
  out.push(`**Summary:** ${count('meets')} measures meet their target, ${count('misses')} miss, ${count('reported')} are reported without a numeric target, ${count('unavailable')} are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.`, '');
  out.push('## Every §11.2 measure', '');
  out.push('| Measure | Target | Measured | Counts / denominator | Status |', '|---|---|---|---|---|');
  for (const m of a.metrics) out.push(`| ${cell(m.title)} | ${cell(m.target)} | ${cell(m.measured)} | ${cell(m.basis)} | ${STATUS[m.status]}${m.note ? `: ${cell(m.note)}` : ''} |`);
  out.push('');
  out.push('## Diagnosis of the misses', '');
  out.push('For each missed target: candidate drivers and the evidence for them. These are hypotheses unless a controlled rerun (one constant changed, same seeds) is cited.', '');
  for (const section of diagnose(a, r.reruns)) out.push(`### ${section.title}`, '', ...section.lines, '');
  if (r.reruns.length) {
    out.push('## Controlled reruns', '', 'One constant changed, the same seeds, everything else equal. Each row compares the variant with the baseline on those seeds.', '');
    out.push('| Change | Measure | Baseline | Variant |', '|---|---|---|---|');
    for (const x of r.reruns) {
      for (const id of RERUN_MEASURES) {
        const b = x.baseline.metrics.find((m) => m.id === id), v = x.variant.metrics.find((m) => m.id === id);
        const change = x.set && x.fromSet ? Object.keys(x.set).map((k) => `\`${k}\` ${x.fromSet![k]} → ${x.set![k]}`).join(', ') : `\`${x.key}\` ${x.from} → ${x.value}`;
        if (b && v) out.push(`| ${change} | ${cell(b.title)} | ${cell(b.measured)} | ${cell(v.measured)} |`);
      }
    }
    out.push('');
  }
  out.push('## Supporting series', '');
  for (const [k, v] of Object.entries(a.evidence)) out.push(`- **${k}:** \`${JSON.stringify(v)}\``);
  out.push('');
  const b = r.benchmark;
  out.push('## Benchmark', '');
  out.push(`${b.runs} runs on ${b.workers} worker threads in ${b.wallSeconds.toFixed(0)} s wall time; median ${b.secondsPer30YearWorld.median?.toFixed(2) ?? 'n/a'} s per 30-year world per worker, summary mode (${b.machine.cpu}, ${b.machine.cores} cores, Node ${b.machine.node}). Target: 1–2 s per 30-year world (brief §7).`, '');
  return out.join('\n');
}

/** The measures shown for each controlled rerun. */
export const RERUN_MEASURES = ['popularity_band', 'occupancy_launch', 'refusals_rate', 'double_cross_rate', 'career_median', 'career_any', 'occupancy_mature', 'stars_median', 'top_star_power'] as const;
