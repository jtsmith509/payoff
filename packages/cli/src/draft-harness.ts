/**
 * `sim draft` (D135 S2): the sandbox's balance harness. For each seed it generates the draft pool, drafts it four ways
 * as the office would (Booker's picks, a star-heavy draft, a depth-first draft and a weak one), runs each through 52
 * weeks with the AI office, and runs the paired stock world (`generateWorld`, the same seed) for the same year.
 *
 *   pnpm sim draft --seeds 1-50 [--out out/draft]
 *
 * Writes draft.csv (a row per run) and draft-report.md (each draft's distribution, and the gates for Booker's picks).
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, loadPinnedConstants, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, DRAFT, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, draftSpend, generateDraftPool, generateWorld, officeDraft, tick,
  type DraftStrategy, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

export const DRAFT_STRATEGIES: readonly DraftStrategy[] = ['booker', 'stars', 'depth', 'weak'];

/** One run's year. Money in dollars. */
export interface DraftRun {
  seed: number; draft: DraftStrategy | 'stock'; archetype: string; roster: number; tiers: string; spent: number;
  folded: boolean; foldWeek: number | null; closingCash: number; lowestCash: number; prestige: number;
  emergencyCards: number; januaryNet: number; januaryLosingWeeks: number; hires: number; releases: number; rosterEnd: number;
}

/** Play a world from week 0 through week 52 with the AI office, measuring as it goes. */
export function playYear(start: World, c: Constants): Omit<DraftRun, 'seed' | 'draft' | 'roster' | 'tiers' | 'spent'> {
  let w = start, lowest: number = start.promotion!.cash, emergencyCards = 0, januaryNet = 0, januaryLosingWeeks = 0, hires = 0, releases = 0, foldWeek: number | null = null;
  while (w.week < 52 && w.status === 'running') {
    const before = w.promotion!.cash;
    const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    for (const e of r.events) {
      if (e.type === 'show' && e.payload.emergency === true) emergencyCards++;
      if (e.type === 'hire') hires++;
      if (e.type === 'release') releases++;
    }
    w = r.world;
    if (w.status !== 'running' || !w.promotion) { foldWeek = w.week; break; }
    lowest = Math.min(lowest, w.promotion.cash);
    if (w.week <= 4) { const net = w.promotion.cash - before; januaryNet += net; if (net < 0) januaryLosingWeeks++; }
  }
  return {
    archetype: start.promotion!.staff.owner.archetype, folded: foldWeek !== null, foldWeek,
    closingCash: Math.round((w.promotion?.cash ?? 0) / 100), lowestCash: Math.round(Math.min(lowest, w.promotion?.cash ?? 0) / 100),
    prestige: Math.round(w.promotion?.prestige ?? 0), emergencyCards, januaryNet: Math.round(januaryNet / 100), januaryLosingWeeks,
    hires, releases, rosterEnd: w.promotion?.roster.length ?? 0,
  };
}

export function runSeed(seed: number, c: Constants): DraftRun[] {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const pool = generateDraftPool(id, c);
  const out: DraftRun[] = DRAFT_STRATEGIES.map((draft) => {
    const picks = officeDraft(pool, draft);
    const tier = (x: string) => pool.candidates.find((y) => y.id === x)!.tier;
    const tiers = `${picks.filter((x) => tier(x) === 'star').length}/${picks.filter((x) => tier(x) === 'regular').length}/${picks.filter((x) => tier(x) === 'prospect').length}`;
    return { seed, draft, roster: picks.length, tiers, spent: draftSpend(pool, picks).spent / 100, ...playYear(createDraftWorld(pool, picks, c), c) };
  });
  const stock = generateWorld(id, c);
  out.push({ seed, draft: 'stock', roster: stock.promotion!.roster.length, tiers: '', spent: 0, ...playYear(stock, c) });
  return out;
}

const quantile = (xs: readonly number[], q: number): number => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b), k = (s.length - 1) * q, lo = Math.floor(k), hi = Math.ceil(k);
  return s[lo]! + (s[hi]! - s[lo]!) * (k - lo);
};
const money = (x: number) => `${x < 0 ? '−' : ''}$${Math.round(Math.abs(x)).toLocaleString('en-US')}`;

/** The provisional gates for Booker's picks (D135 S2). */
export function gates(runs: readonly DraftRun[]): Array<{ measure: string; gate: string; value: string; pass: boolean }> {
  const b = runs.filter((r) => r.draft === 'booker'), s = runs.filter((r) => r.draft === 'stock');
  const folds = b.filter((r) => r.folded).length / Math.max(1, b.length);
  const cash = quantile(b.map((r) => r.closingCash), 0.5);
  const low = quantile(b.map((r) => r.lowestCash), 0.1);
  const prestige = quantile(b.map((r) => r.prestige), 0.5), stockPrestige = quantile(s.map((r) => r.prestige), 0.5);
  return [
    { measure: 'Folds', gate: 'at most 2%', value: `${(folds * 100).toFixed(1)}%`, pass: folds <= 0.02 },
    { measure: 'Median closing cash', gate: 'at least $100,000', value: money(cash), pass: cash >= 100_000 },
    { measure: '10th percentile of the lowest in-season cash', gate: 'at least $25,000', value: money(low), pass: low >= 25_000 },
    { measure: 'Median Prestige', gate: 'at least 90% of the paired stock run', value: `${Math.round(prestige)} (stock ${Math.round(stockPrestige)}: ${Math.round((prestige / stockPrestige) * 100)}%)`, pass: prestige >= 0.9 * stockPrestige },
  ];
}

export function renderDraftReport(runs: readonly DraftRun[], seeds: readonly number[]): string {
  const rows = (['booker', 'stars', 'depth', 'weak', 'stock'] as const).map((d) => {
    const xs = runs.filter((r) => r.draft === d);
    const q = (f: (r: DraftRun) => number, p: number) => quantile(xs.map(f), p);
    return `| ${d} | ${Math.round(q((r) => r.roster, 0.5))} | ${xs.filter((r) => r.folded).length} | ${money(q((r) => r.closingCash, 0.5))} | ${money(q((r) => r.closingCash, 0.1))} | ${money(q((r) => r.lowestCash, 0.1))} | ${Math.round(q((r) => r.prestige, 0.5))} | ${xs.reduce((s, r) => s + r.emergencyCards, 0)} | ${money(q((r) => r.januaryNet, 0.5))} | ${(xs.reduce((s, r) => s + r.hires, 0) / Math.max(1, xs.length)).toFixed(1)} |`;
  });
  const g = gates(runs);
  return [
    '# Sandbox draft harness (D135 S2)',
    '',
    `Engine ${ENGINE_VERSION}; ${seeds.length} seeds (${seeds[0]}–${seeds.at(-1)}); each drafted four ways by the office and played 52 weeks by the AI office, beside the paired stock world on the same seed. The allowance is ${money(DRAFT.ALLOWANCE / 100)}; charges ${money(DRAFT.CHARGES.star / 100)} a star, ${money(DRAFT.CHARGES.regular / 100)} a regular, ${money(DRAFT.CHARGES.prospect / 100)} a prospect; signings draw on what's left through week ${DRAFT.EARLY_WEEKS}.`,
    '',
    '## The gates for Booker\'s picks',
    '',
    '| Measure | Gate | Value | |',
    '|---|---|---|---|',
    ...g.map((x) => `| ${x.measure} | ${x.gate} | ${x.value} | ${x.pass ? 'pass' : '**miss**'} |`),
    '',
    '## Each draft',
    '',
    '| Draft | Roster | Folds | Median closing cash | 10th pct closing cash | 10th pct lowest cash | Median Prestige | Emergency cards | Median January net | Hires a year |',
    '|---|---|---|---|---|---|---|---|---|---|',
    ...rows,
    '',
  ].join('\n');
}

export function runDraftHarness(seeds: readonly number[], out: string): { runs: DraftRun[]; report: string } {
  const c = loadPinnedConstants();
  const dir = ensureDir(out);
  const cols = ['seed', 'draft', 'archetype', 'roster', 'tiers', 'spent', 'folded', 'foldWeek', 'closingCash', 'lowestCash', 'prestige', 'emergencyCards', 'januaryNet', 'januaryLosingWeeks', 'hires', 'releases', 'rosterEnd'] as const;
  const csv = new CsvWriter(dir, 'draft.csv', [...cols], `draft harness: one row per run; engine ${ENGINE_VERSION}`);
  const runs: DraftRun[] = [];
  for (const seed of seeds) for (const r of runSeed(seed, c)) { runs.push(r); csv.row(r as unknown as Record<string, unknown>); }
  csv.close();
  const report = renderDraftReport(runs, seeds);
  writeFileSync(join(dir, 'draft-report.md'), report);
  return { runs, report };
}
