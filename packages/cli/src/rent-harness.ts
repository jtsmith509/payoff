/**
 * `sim rent` (D198, docs/RENT-PLAN.md step 2): what hall rent does to a year from scratch the booker runs. For each seed
 * the booker drafts the pool, and the AI office (his prices, his cards, his signings) plays the year under a New Game's
 * rules, once on today's flat rent and once at each rate a seat.
 *
 *   pnpm sim rent --seeds 1-50 [--rates 0.25,0.5,0.75] [--out out/rent]
 *
 * Writes rent.csv (a row per run) and rent-report.md: by rate, the year's closing cash against the start, the lowest
 * cash, folds, and each town's average night (the gate and concessions less the payoffs and the rent) with its share of
 * losing nights.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, generateDraftPool, officeDraft, tick, withTvMarket, type HallRate, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

/** A New Game's rules (as the page starts one): deals, the style rules on a balanced, mixed office, and the rest. */
const NEW_GAME = { title: true, economy: { version: 1 as const }, style: { featureStyle: 'balanced' as const, rosterStyle: 'mixed' as const }, premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true, moves: true };

export interface RentRun {
  seed: number; rate: HallRate | null; startCash: number; closingCash: number; lowestCash: number; folded: boolean; foldWeek: number | null;
  /** By town id: nights, the summed night take (dollars) and losing nights. */
  towns: Record<string, { name: string; seats: number; nights: number; take: number; losing: number; rent: number; gate: number; crowd: number }>;
}

export function rentYear(seed: number, rate: HallRate | null, c: Constants): RentRun {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const pool = generateDraftPool(id, c);
  let w: World = withTvMarket(createDraftWorld(pool, officeDraft(pool, 'booker'), c, { ...NEW_GAME, ...(rate !== null ? { halls: rate } : {}) }));
  const start = w.promotion!.cash;
  let lowest: number = start, foldWeek: number | null = null;
  const towns: RentRun['towns'] = {};
  for (const t of w.towns) towns[t.id] = { name: t.name, seats: t.capacity, nights: 0, take: 0, losing: 0, rent: 0, gate: 0, crowd: 0 };
  while (w.week < 52 && w.status === 'running') {
    w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    if (w.status !== 'running' || !w.promotion) { foldWeek = w.week; break; }
    lowest = Math.min(lowest, w.promotion.cash);
    for (const s of w.history.at(-1)?.shows ?? []) {
      const t = towns[s.townId] ??= { name: s.townId, seats: s.capacity, nights: 0, take: 0, losing: 0, rent: 0, gate: 0, crowd: 0 };
      const take = s.gate + s.concessions - s.payoffPool - s.rent;
      t.nights++; t.take += take / 100; t.rent += s.rent / 100; t.gate += s.gate / 100; t.crowd += s.attendance / s.capacity; if (take < 0) t.losing++;
    }
  }
  return { seed, rate, startCash: Math.round(start / 100), closingCash: Math.round((w.promotion?.cash ?? 0) / 100), lowestCash: Math.round(lowest / 100), folded: foldWeek !== null, foldWeek, towns };
}

const quantile = (xs: readonly number[], q: number): number => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b), k = (s.length - 1) * q, lo = Math.floor(k), hi = Math.ceil(k);
  return s[lo]! + (s[hi]! - s[lo]!) * (k - lo);
};
const usd = (n: number) => `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;

export const rateLabel = (r: HallRate | null, c: Constants) => (r === null ? `flat $${c.RENT_PER_SHOW} + ${Math.round(100 * c.RENT_GATE_SHARE)}%` : `$${r.perSeat.toFixed(2)} a seat + ${Math.round(100 * r.gateShare)}%`);

export function runRentHarness(seeds: readonly number[], rates: readonly HallRate[], c: Constants, out: string): { runs: RentRun[]; report: string } {
  ensureDir(out);
  const runs: RentRun[] = [];
  const csv = new CsvWriter(out, 'rent.csv', ['seed', 'rate', 'startCash', 'closingCash', 'lowestCash', 'folded', 'foldWeek'], `sim rent · engine ${ENGINE_VERSION}`);
  for (const seed of seeds) for (const rate of [null, ...rates]) {
    const r = rentYear(seed, rate, c);
    runs.push(r);
    csv.row({ seed: r.seed, rate: rateLabel(r.rate, c), startCash: r.startCash, closingCash: r.closingCash, lowestCash: r.lowestCash, folded: r.folded ? 1 : 0, foldWeek: r.foldWeek ?? '' });
  }
  csv.close();
  const lines = [
    '# Hall rent: the booker\'s year from scratch (D198)', '',
    `Engine ${ENGINE_VERSION}. Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}). Each run: the booker's draft, a New Game's rules, the AI office for 52 weeks.`, '',
    '| Rent | Median close − start | P10 | P90 | Median lowest | Folds |', '|---|---|---|---|---|---|',
  ];
  for (const rate of [null, ...rates]) {
    const rs = runs.filter((r) => r.rate === rate), d = rs.map((r) => r.closingCash - r.startCash);
    lines.push(`| ${rateLabel(rate, c)} | ${usd(quantile(d, 0.5))} | ${usd(quantile(d, 0.1))} | ${usd(quantile(d, 0.9))} | ${usd(quantile(rs.map((r) => r.lowestCash), 0.5))} | ${rs.filter((r) => r.folded).length} |`);
  }
  lines.push('', '## Each town\'s average night', '', 'The gate and concessions less the payoffs and the rent (before travel and production), the share of nights that lost money, how full the hall was, and its rent.', '');
  const ids = Object.keys(runs[0]?.towns ?? {});
  lines.push(`| Rent | ${ids.map((t) => `${runs[0]!.towns[t]!.name} (${runs[0]!.towns[t]!.seats.toLocaleString('en-US')})`).join(' | ')} |`, `|---|${ids.map(() => '---').join('|')}|`);
  for (const rate of [null, ...rates]) {
    const rs = runs.filter((r) => r.rate === rate);
    const cell = (t: string) => {
      const n = rs.reduce((a, r) => a + (r.towns[t]?.nights ?? 0), 0), take = rs.reduce((a, r) => a + (r.towns[t]?.take ?? 0), 0), losing = rs.reduce((a, r) => a + (r.towns[t]?.losing ?? 0), 0);
      const crowd = rs.reduce((a, r) => a + (r.towns[t]?.crowd ?? 0), 0), rentT = rs.reduce((a, r) => a + (r.towns[t]?.rent ?? 0), 0);
      return n ? `${usd(take / n)} · ${Math.round((100 * losing) / n)}% lose · ${Math.round((100 * crowd) / n)}% full · rent ${usd(rentT / n)}` : '—';
    };
    lines.push(`| ${rateLabel(rate, c)} | ${ids.map(cell).join(' | ')} |`);
  }
  const report = lines.join('\n') + '\n';
  writeFileSync(join(out, 'rent-report.md'), report);
  return { runs, report };
}
