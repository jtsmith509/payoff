/**
 * `sim rent` (D198, docs/RENT-PLAN.md step 2): what hall rent does to a year from scratch the booker runs. For each seed
 * the booker drafts the pool, and the AI office (his prices, his cards, his signings) plays the year under a New Game's
 * rules, once on today's flat rent and once at each rate a seat.
 *
 *   pnpm sim rent --seeds 1-50 [--rates 0.25/0,0.5/0] [--cash 100000,30000] [--out out/rent]
 *
 * `--cash` opens the year with that much cash instead of STARTING_CASH (the same draft and pool; only the bank differs),
 * to see how tight a smaller cushion makes the same year.
 *
 * Writes rent.csv (a row per run) and rent-report.md: by rate, the year's closing cash against the start, the lowest
 * cash (the week a promotion folds counts), folds, and each town's average night as the books settled it (the gate and
 * concessions less the payoffs, rent, travel, production and a star's fee) with its share of losing nights.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, cents, createDraftWorld, generateDraftPool, officeDraft, tick, withTvMarket, type HallRate, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';
import { harnessAdmission } from './rules';

/** A New Game's rules (as the page starts one): deals, the style rules on a balanced, mixed office, and the rest. */
const NEW_GAME = { title: true, economy: { version: 1 as const }, style: { featureStyle: 'balanced' as const, rosterStyle: 'mixed' as const }, premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true, moves: true };

export interface RentRun {
  seed: number; rate: HallRate | null; startCash: number; closingCash: number; lowestCash: number; folded: boolean; foldWeek: number | null;
  /** Weeks that closed below the opening cash; the worst fall from a high (dollars); the weeks' net, its spread (dollars). */
  weeksBelowStart: number; worstFall: number; weeklySpread: number;
  /** By town id: nights, the summed night take (dollars) and losing nights. */
  towns: Record<string, { name: string; seats: number; nights: number; take: number; losing: number; rent: number; gate: number; crowd: number }>;
}

/** `admission`: under the admission rules too (D199; `--admission on`), as a 0.54.0 New Game starts; without, 0.53.0's. */
export function rentYear(seed: number, rate: HallRate | null, c: Constants, startDollars?: number, admission = harnessAdmission() === 'on'): RentRun {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const pool = generateDraftPool(id, c);
  let w: World = withTvMarket(createDraftWorld(pool, officeDraft(pool, 'booker'), c, { ...NEW_GAME, ...(rate !== null ? { halls: rate } : {}), ...(admission ? { admission: true } : {}) }));
  // The same bank for every rate unless asked (the draft under the hall rules opens with HALL_OPENING_CASH).
  w = Object.freeze({ ...w, promotion: Object.freeze({ ...w.promotion!, cash: cents(Math.round((startDollars ?? c.STARTING_CASH) * 100)) }) });
  const start = w.promotion!.cash;
  let lowest: number = start, foldWeek: number | null = null, high: number = start, worstFall = 0, below = 0, prev: number = start;
  const nets: number[] = [];
  const towns: RentRun['towns'] = {};
  for (const t of w.towns) towns[t.id] = { name: t.name, seats: t.capacity, nights: 0, take: 0, losing: 0, rent: 0, gate: 0, crowd: 0 };
  while (w.week < 52 && w.status === 'running') {
    const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    w = r.world;
    if (!w.promotion) { foldWeek = w.week; break; }
    // The week a promotion folds is counted like any other (the 0.53.0 review): its cash, its nights and its fall, before
    // the loop stops.
    const cash = w.promotion.cash;
    lowest = Math.min(lowest, cash); high = Math.max(high, cash); worstFall = Math.max(worstFall, high - cash);
    if (cash < start) below++;
    nets.push(cash - prev); prev = cash;
    // Each night as the books settled it (the 0.53.0 review): the gate and concessions less the payoffs, the rent, travel,
    // production and a visiting star's fee, the same figure the page shows as the night's profit or loss.
    for (const n of r.summary.nights) {
      const seats = w.towns.find((t) => t.id === n.townId)?.capacity ?? 0;
      const t = towns[n.townId] ??= { name: n.townId, seats, nights: 0, take: 0, losing: 0, rent: 0, gate: 0, crowd: 0 };
      t.nights++; t.take += n.net / 100; t.rent += n.rent / 100; t.gate += n.gate / 100; t.crowd += seats ? n.attendance / seats : 0; if (n.net < 0) t.losing++;
    }
    if (w.status !== 'running') { foldWeek = w.week; break; }
  }
  const m = nets.reduce((a, x) => a + x, 0) / Math.max(1, nets.length);
  const spread = Math.sqrt(nets.reduce((a, x) => a + (x - m) ** 2, 0) / Math.max(1, nets.length));
  return {
    seed, rate, startCash: Math.round(start / 100), closingCash: Math.round((w.promotion?.cash ?? 0) / 100), lowestCash: Math.round(lowest / 100), folded: foldWeek !== null, foldWeek,
    weeksBelowStart: below, worstFall: Math.round(worstFall / 100), weeklySpread: Math.round(spread / 100), towns,
  };
}

const quantile = (xs: readonly number[], q: number): number => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b), k = (s.length - 1) * q, lo = Math.floor(k), hi = Math.ceil(k);
  return s[lo]! + (s[hi]! - s[lo]!) * (k - lo);
};
const usd = (n: number) => `${n < 0 ? '−' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;

export const rateLabel = (r: HallRate | null, c: Constants) => (r === null ? `flat $${c.RENT_PER_SHOW} + ${Math.round(100 * c.RENT_GATE_SHARE)}%` : `$${r.perSeat.toFixed(2)} a seat + ${Math.round(100 * r.gateShare)}%`);

export function runRentHarness(seeds: readonly number[], rates: readonly HallRate[], c: Constants, out: string, cashes: readonly number[] = [c.STARTING_CASH]): { runs: RentRun[]; report: string } {
  ensureDir(out);
  const runs: RentRun[] = [];
  const csv = new CsvWriter(out, 'rent.csv', ['seed', 'rate', 'startCash', 'closingCash', 'lowestCash', 'folded', 'foldWeek', 'weeksBelowStart', 'worstFall', 'weeklySpread'], `sim rent · engine ${ENGINE_VERSION}`);
  for (const seed of seeds) for (const cash of cashes) for (const rate of [null, ...rates]) {
    const r = rentYear(seed, rate, c, cash === c.STARTING_CASH ? undefined : cash);
    runs.push(r);
    csv.row({ seed: r.seed, rate: rateLabel(r.rate, c), startCash: r.startCash, closingCash: r.closingCash, lowestCash: r.lowestCash, folded: r.folded ? 1 : 0, foldWeek: r.foldWeek ?? '', weeksBelowStart: r.weeksBelowStart, worstFall: r.worstFall, weeklySpread: r.weeklySpread });
  }
  csv.close();
  const lines = [
    '# Hall rent: the booker\'s year from scratch (D198)', '',
    `Engine ${ENGINE_VERSION}. Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}). Each run: the booker's draft, a New Game's rules${harnessAdmission() === 'on' ? ' with the admission rules (Saturday\'s own price, D199)' : ''}, the AI office for 52 weeks.`, '',
    '| Start | Rent | Median close − start | P10 | P90 | Median lowest | P10 lowest | Weeks below start | Worst fall | Week\'s swing | Folds |', '|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  const at = (cash: number, rate: HallRate | null) => runs.filter((r) => r.rate === rate && r.startCash === cash);
  for (const cash of cashes) for (const rate of [null, ...rates]) {
    const rs = at(cash, rate), d = rs.map((r) => r.closingCash - r.startCash), lows = rs.map((r) => r.lowestCash);
    lines.push(`| ${usd(cash)} | ${rateLabel(rate, c)} | ${usd(quantile(d, 0.5))} | ${usd(quantile(d, 0.1))} | ${usd(quantile(d, 0.9))} | ${usd(quantile(lows, 0.5))} | ${usd(quantile(lows, 0.1))} | ${Math.round(quantile(rs.map((r) => r.weeksBelowStart), 0.5))} of 52 | ${usd(quantile(rs.map((r) => r.worstFall), 0.5))} | ${usd(quantile(rs.map((r) => r.weeklySpread), 0.5))} | ${rs.filter((r) => r.folded).length} of ${rs.length} |`);
  }
  lines.push('', 'Medians over the seeds. *Lowest*: the year\'s lowest closing cash. *Weeks below start*: weeks that closed under the opening cash. *Worst fall*: the biggest drop from a high. *Week\'s swing*: the spread (one standard deviation) of a week\'s net.');
  lines.push('', '## Each town\'s average night', '', `Opening with ${usd(cashes[0]!)}. Each night as the books settled it: the gate and concessions less the payoffs, the rent, travel, production and a visiting star's fee (the page's profit or loss on the night; the week's guarantees, staff and overhead are in the weekly books). Then the share of nights that lost money, how full the hall was, and its rent.`, '');
  const ids = Object.keys(runs[0]?.towns ?? {});
  lines.push(`| Rent | ${ids.map((t) => `${runs[0]!.towns[t]!.name} (${runs[0]!.towns[t]!.seats.toLocaleString('en-US')})`).join(' | ')} |`, `|---|${ids.map(() => '---').join('|')}|`);
  for (const rate of [null, ...rates]) {
    const rs = at(cashes[0]!, rate);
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
