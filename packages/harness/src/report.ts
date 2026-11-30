/**
 * The calibration report (brief §7a, §10): every Formula Spec §11.2 measure with
 * its target, measured value, counts and denominators, and status; a diagnosis
 * for each miss (candidate drivers and their evidence; causal claims only from
 * controlled reruns); controlled reruns; and the benchmark. Pure: returns Markdown.
 */
import type { Aggregate, Metric } from './aggregate';
import { diagnose, type Rerun } from './diagnosis';

export interface ReportInput {
  readonly identity: { scenarioId: string; engineVersion: string; rulesetVersion: string; constantsHash: string };
  readonly years: number;
  readonly aggregate: Aggregate;
  readonly reruns: readonly Rerun[];
  /** The constants the runs used, so the diagnosis can cite their values (optional for synthetic reports). */
  readonly constants?: Readonly<Record<string, unknown>>;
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
  out.push(`Scenario \`${r.identity.scenarioId}\`, engine ${r.identity.engineVersion}, ruleset ${r.identity.rulesetVersion}, constants \`${r.identity.constantsHash}\`.`);
  out.push(`${a.seeds} seeds × ${r.years} years on the real AI (owner pricing), ${a.territoryYears.toFixed(0)} territory-years; ${r.fixedPriceSeeds} fixed-price runs; controlled reruns on ${r.rerunSeeds} seeds each. Fixed staff (spec §2.4).`, '');
  out.push(`**Summary:** ${count('meets')} measures meet their target, ${count('misses')} miss, ${count('reported')} are reported without a numeric target, ${count('unavailable')} are unavailable (each with its reason). Meeting the targets is not part of M1a's definition of done (brief §10): this report is the starting point for tuning with the designer.`, '');
  out.push('## Every §11.2 measure', '');
  out.push('| Measure | Target | Measured | Counts / denominator | Status |', '|---|---|---|---|---|');
  for (const m of a.metrics) out.push(`| ${cell(m.title)} | ${cell(m.target)} | ${cell(m.measured)} | ${cell(m.basis)} | ${STATUS[m.status]}${m.note ? `: ${cell(m.note)}` : ''} |`);
  out.push('');
  out.push('## Diagnosis of the misses', '');
  out.push('For each missed target: the evidence, which side of the target it misses on, and candidate drivers. Every number is computed from these runs or their constants. Drivers are hypotheses unless a controlled rerun that changes that one constant on the same seeds is cited; a rerun that changes several constants together tests a candidate setting and isn\'t attributed to any one of them.', '');
  for (const section of diagnose(a, r.reruns, r.constants)) out.push(`### ${section.title}`, '', ...section.lines, '');
  if (r.reruns.length) {
    out.push('## Controlled reruns', '', 'Each rerun changes the constants listed, on the same seeds, everything else equal, and each row compares it with the baseline on those seeds. A row that changes one constant is causal for it; a row that changes several is a candidate setting.', '');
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
/**
 * The identity line `renderReport` writes, parsed back: `check:docs` uses it to reject a committed report made
 * with constants, an engine or a ruleset other than the ones shipped (Codex review #3).
 */
export function reportIdentity(md: string): { engineVersion: string; rulesetVersion: string; constantsHash: string } | null {
  const x = /engine (\S+), ruleset (\S+), constants `([0-9a-f]{64})`/.exec(md);
  return x ? { engineVersion: x[1]!, rulesetVersion: x[2]!, constantsHash: x[3]! } : null;
}

export const RERUN_MEASURES = ['popularity_band', 'occupancy_launch', 'refusals_rate', 'double_cross_rate', 'career_median', 'career_any', 'occupancy_mature', 'stars_median', 'top_star_power'] as const;
