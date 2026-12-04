/**
 * `sim pay` (D156, D157; docs/SALARY-PLAN.md): the salary plan's paired harness. For each seed it plays the stock world
 * and the sandbox's Booker's draft (with its vacant championship, as the page starts it), each under the legacy economy
 * and under economy 1, with the AI office, and compares them.
 *
 *   pnpm sim pay --seeds 1-40 [--years 5] [--out out/pay]
 *
 * Writes pay.csv (a row per run) and pay-report.md. Money in dollars. Operating revenue is the gate plus concessions;
 * refusal payoffs are kept apart from regular pay (guarantees or the retainer, plus payoffs); the draft's allowance is
 * neither cash nor pay. The cohort for earnings is the same for both economies: wrestlers on the roster at least 8 weeks
 * and booked on at least half the nights they were on it.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, loadPinnedConstants, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, generateDraftPool, generateWorld, officeDraft, tick,
  type Economy, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

export type PayWorld = 'stock' | 'sandbox';
export type PayEconomy = 'legacy' | 'deals';
const ECONOMY_1: Economy = Object.freeze({ version: 1 });

export interface PayRun {
  seed: number; world: PayWorld; economy: PayEconomy; archetype: string; weeks: number;
  folded: boolean; foldWeek: number | null;
  /** First 12 weeks and year one. */
  revenue12: number; pay12: number; revenueY1: number; payY1: number; refusalY1: number; guaranteeY1: number; payoffY1: number;
  closingCashY1: number; lowestCashY1: number; prestigeY1: number;
  /** The cohort's weekly earnings in year one: median, top, and top ÷ median. */
  cohort: number; cohortMedian: number; cohortTop: number; topOverMedian: number;
  /** The opening roster's guarantees (economy 1 only): lowest, median, highest, and the roster's weekly total. */
  gMin: number; gMedian: number; gMax: number; gTotal: number;
  /** The last year played: its revenue, pay, loop gate per show, closing cash and Prestige; year one's loop gate. */
  revenueLast: number; payLast: number; loopGateY1: number; loopGateLast: number; closingCash: number; prestige: number;
  /** The median guarantee on the roster at the end of year one and of the last year, roster-wide and for those on both. */
  gMedianEndY1: number; gMedianEnd: number; gFixedY1: number; gFixedEnd: number; fixedCount: number;
  /** Renewals over the whole run (economy 1): accepted at the ask, countered and taken, countered and refused, let go. */
  renewAccepted: number; renewCountered: number; renewRefused: number; renewLetGo: number;
}

const median = (xs: readonly number[]): number => quantile(xs, 0.5);
function quantile(xs: readonly number[], q: number): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b), k = (s.length - 1) * q, lo = Math.floor(k), hi = Math.ceil(k);
  return s[lo]! + (s[hi]! - s[lo]!) * (k - lo);
}
const dollars = (c: number): number => Math.round(c) / 100;
const guaranteesOf = (w: World): Record<string, number> =>
  Object.fromEntries((w.promotion?.roster ?? []).flatMap((id) => (w.wrestlers[id]?.deal ? [[id, w.wrestlers[id]!.deal!.guarantee / 100]] : [])));

/** Play one world for `years` and measure it. */
export function playPay(start: World, years: number, c: Constants): Omit<PayRun, 'seed' | 'world' | 'economy'> {
  let w = start;
  const weeks = 52 * years;
  let revenue12 = 0, pay12 = 0, revenueY1 = 0, payY1 = 0, refusalY1 = 0, guaranteeY1 = 0, payoffY1 = 0, lowest: number = start.promotion!.cash;
  let revenueYear = 0, payYear = 0, revenueLast = 0, payLast = 0;
  let closingCashY1 = 0, prestigeY1 = 0, foldWeek: number | null = null;
  const loopGates: number[][] = [];
  const earn: Record<string, { pay: number; weeks: number; nights: number; available: number }> = {};
  const opening = guaranteesOf(start);
  let endY1: Record<string, number> = {};
  const renew = { accepted: 0, countered: 0, refused: 0, let_go: 0 };
  for (let i = 0; i < weeks && w.status === 'running'; i++) {
    const roster = new Set(w.promotion!.roster);
    const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    const year = Math.floor(i / 52);
    let rev = 0, pay = 0;
    const nightsThisWeek = r.summary.nights.length;
    for (const e of r.ledger) {
      if (e.account === 'gate' || e.account === 'concessions') rev += e.amount;
      if (e.account === 'payoff' || e.account === 'retainer' || e.account === 'guarantee') {
        pay -= e.amount;
        if (year === 0) { if (e.account === 'payoff') payoffY1 -= e.amount; else guaranteeY1 -= e.amount; }
        if (year === 0 && e.party) {
          const x = (earn[e.party] ??= { pay: 0, weeks: 0, nights: 0, available: 0 });
          x.pay -= e.amount;
          if (e.account === 'payoff') x.nights++;
        }
      }
      if (e.account === 'refusal_payoff' && year === 0) refusalY1 -= e.amount;
    }
    if (year === 0) for (const id of roster) { const x = (earn[id] ??= { pay: 0, weeks: 0, nights: 0, available: 0 }); x.weeks++; x.available += nightsThisWeek; }
    for (const e of r.events) if (e.type === 'deal') { const how = (e.payload as { how?: keyof typeof renew }).how; if (how && how in renew) renew[how]++; }
    for (const s of r.world.history.at(-1)?.shows ?? []) if (s.kind === 'loop') (loopGates[year] ??= []).push(s.gate / 100);
    if (i < 12) { revenue12 += rev; pay12 += pay; }
    if (year === 0) { revenueY1 += rev; payY1 += pay; }
    revenueYear += rev; payYear += pay;
    w = r.world;
    if (w.status !== 'running' || !w.promotion) { foldWeek = w.week; break; }
    if (year === 0) lowest = Math.min(lowest, w.promotion.cash);
    if (i === 51) { closingCashY1 = w.promotion.cash; prestigeY1 = w.promotion.prestige; endY1 = guaranteesOf(w); }
    if ((i + 1) % 52 === 0) { revenueLast = revenueYear; payLast = payYear; revenueYear = 0; payYear = 0; }
  }
  const cohort = Object.values(earn).filter((x) => x.weeks >= 8 && x.nights >= x.available / 2).map((x) => x.pay / 100 / x.weeks);
  const g = Object.values(opening);
  const end = guaranteesOf(w);
  const fixed = Object.keys(endY1).filter((id) => end[id] !== undefined);
  const lg = (ys: number[] | undefined) => (ys?.length ? ys.reduce((a, b) => a + b, 0) / ys.length : NaN);
  return {
    archetype: start.promotion!.staff.owner.archetype, weeks: w.week - start.week, folded: foldWeek !== null, foldWeek,
    revenue12: dollars(revenue12), pay12: dollars(pay12), revenueY1: dollars(revenueY1), payY1: dollars(payY1), refusalY1: dollars(refusalY1),
    guaranteeY1: dollars(guaranteeY1), payoffY1: dollars(payoffY1),
    closingCashY1: dollars(closingCashY1), lowestCashY1: dollars(Math.min(lowest, closingCashY1 || lowest)), prestigeY1: Math.round(prestigeY1),
    cohort: cohort.length, cohortMedian: Math.round(median(cohort)), cohortTop: Math.round(Math.max(...cohort, 0)), topOverMedian: Math.round((Math.max(...cohort, 0) / median(cohort)) * 100) / 100,
    gMin: g.length ? Math.min(...g) : 0, gMedian: g.length ? median(g) : 0, gMax: g.length ? Math.max(...g) : 0, gTotal: g.reduce((a, b) => a + b, 0),
    revenueLast: dollars(revenueLast), payLast: dollars(payLast), loopGateY1: Math.round(lg(loopGates[0])), loopGateLast: Math.round(lg(loopGates[years - 1])),
    closingCash: dollars(w.promotion?.cash ?? 0), prestige: Math.round(w.promotion?.prestige ?? 0),
    gMedianEndY1: Object.keys(endY1).length ? median(Object.values(endY1)) : 0, gMedianEnd: Object.keys(end).length ? median(Object.values(end)) : 0,
    gFixedY1: fixed.length ? median(fixed.map((id) => endY1[id]!)) : 0, gFixedEnd: fixed.length ? median(fixed.map((id) => end[id]!)) : 0, fixedCount: fixed.length,
    renewAccepted: renew.accepted, renewCountered: renew.countered, renewRefused: renew.refused, renewLetGo: renew.let_go,
  };
}

export function paySeed(seed: number, years: number, c: Constants): PayRun[] {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const pool = generateDraftPool(id, c);
  const picks = officeDraft(pool, 'booker');
  const out: PayRun[] = [];
  for (const economy of ['legacy', 'deals'] as const) {
    const opt = economy === 'deals' ? { economy: ECONOMY_1 } : {};
    out.push({ seed, world: 'stock', economy, ...playPay(generateWorld(id, c, opt), years, c) });
    out.push({ seed, world: 'sandbox', economy, ...playPay(createDraftWorld(pool, picks, c, { title: true, ...opt }), years, c) });
  }
  return out;
}

const fmt = (n: number, d = 0): string => (Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }) : '—');
const pct = (n: number): string => `${(n * 100).toFixed(1)}%`;

export function renderPayReport(runs: readonly PayRun[], seeds: readonly number[], years: number): string {
  const of = (world: PayWorld, economy: PayEconomy) => runs.filter((r) => r.world === world && r.economy === economy);
  const sum = (rs: readonly PayRun[], k: keyof PayRun) => rs.reduce((a, r) => a + (r[k] as number), 0);
  const lines: string[] = [];
  lines.push(`# Salary plan: paired harness (D156, D157)`, '');
  lines.push(`Engine ${ENGINE_VERSION}. Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}), ${years} year${years === 1 ? '' : 's'} each, the AI office playing. Each seed is played four ways: the stock world and the sandbox's Booker's draft (with its vacant championship), each under the legacy economy and under economy 1 (personal deals, renewed by the AI owner's policy: accept, counter or let go). Money in dollars; operating revenue is the gate plus concessions.`, '');
  const gates: Array<[string, string, string, boolean | null]> = [];
  lines.push('## Opening cost', '', '| World | Weeks | Legacy pay | Economy 1 pay | Change | Seeds within ±5% |', '|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) {
    const L = of(world, 'legacy'), D = of(world, 'deals');
    for (const [label, k] of [['1–12', 'pay12'], ['year one', 'payY1']] as const) {
      const l = sum(L, k), d = sum(D, k), ch = d / l - 1;
      const per = D.map((r, i) => r[k] / L[i]![k] - 1);
      const within = per.filter((x) => Math.abs(x) <= 0.05).length;
      lines.push(`| ${world} | ${label} | ${fmt(l)} | ${fmt(d)} | ${pct(ch)} | ${within} of ${per.length} (per-seed ${pct(quantile(per, 0.1))} to ${pct(quantile(per, 0.9))}) |`);
      gates.push([`${world}: talent cost over weeks ${label} within ±5% of legacy`, '±5%', pct(ch), Math.abs(ch) <= 0.05]);
    }
  }
  lines.push('');
  lines.push('## Year one', '', '| World | Economy | Folds | Median closing cash | p10 lowest cash | Median Prestige | Pay ÷ revenue | Guarantees or retainer ÷ pay | Refusal payoffs | Cohort top ÷ median (median of seeds) |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) for (const economy of ['legacy', 'deals'] as const) {
    const rs = of(world, economy);
    const folds = rs.filter((r) => r.foldWeek !== null && r.foldWeek <= 52).length;
    lines.push(`| ${world} | ${economy === 'deals' ? 'economy 1' : 'legacy'} | ${folds} of ${rs.length} | ${fmt(median(rs.map((r) => r.closingCashY1)))} | ${fmt(quantile(rs.map((r) => r.lowestCashY1), 0.1))} | ${fmt(median(rs.map((r) => r.prestigeY1)))} | ${pct(sum(rs, 'payY1') / sum(rs, 'revenueY1'))} | ${pct(sum(rs, 'guaranteeY1') / sum(rs, 'payY1'))} | ${fmt(sum(rs, 'refusalY1'))} | ${fmt(median(rs.map((r) => r.topOverMedian)), 2)}× |`);
  }
  lines.push('');
  const sb = of('sandbox', 'deals'), stockD = of('stock', 'deals');
  const sbFolds = sb.filter((r) => r.foldWeek !== null && r.foldWeek <= 52).length / sb.length;
  gates.push(['sandbox, economy 1: year-one folds (D135)', '≤ 2%', pct(sbFolds), sbFolds <= 0.02]);
  gates.push(['sandbox, economy 1: median closing cash (D135)', '≥ $100,000', fmt(median(sb.map((r) => r.closingCashY1))), median(sb.map((r) => r.closingCashY1)) >= 100_000]);
  gates.push(['sandbox, economy 1: 10th-percentile lowest cash (D135)', '≥ $25,000', fmt(quantile(sb.map((r) => r.lowestCashY1), 0.1)), quantile(sb.map((r) => r.lowestCashY1), 0.1) >= 25_000]);
  const pr = median(sb.map((r) => r.prestigeY1)) / median(stockD.map((r) => r.prestigeY1));
  gates.push(['sandbox, economy 1: median Prestige ÷ stock\'s (D135)', '≥ 90%', pct(pr), pr >= 0.9]);
  for (const r of runs) if (r.economy === 'deals' && !(r.gMin > 0)) gates.push([`seed ${r.seed} ${r.world}: every opening guarantee positive`, '> 0', String(r.gMin), false]);

  lines.push('## The opening roster\'s deals (economy 1)', '', '| World | Lowest | Median | Highest | Highest ÷ lowest | Weekly total (median of seeds) | Legacy retainers, about |', '|---|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) {
    const rs = of(world, 'deals');
    lines.push(`| ${world} | ${fmt(median(rs.map((r) => r.gMin)))} | ${fmt(median(rs.map((r) => r.gMedian)))} | ${fmt(median(rs.map((r) => r.gMax)))} | ${fmt(median(rs.map((r) => r.gMax / r.gMin)), 1)}× | ${fmt(median(rs.map((r) => r.gTotal)))} | ${fmt(median(of(world, 'legacy').map((r) => r.guaranteeY1 / 52)))} a week |`);
  }
  lines.push('');
  if (years > 1) {
    lines.push(`## Over ${years} years (diagnostics)`, '', '| World | Economy | Folds | Median closing cash | Last year\'s pay ÷ revenue | Loop gate, year 1 → last | Median guarantee, end of year 1 → last (roster) | Same wrestlers (median of seeds) |', '|---|---|---|---|---|---|---|---|');
    for (const world of ['stock', 'sandbox'] as const) for (const economy of ['legacy', 'deals'] as const) {
      const rs = of(world, economy), alive = rs.filter((r) => !r.folded);
      lines.push(`| ${world} | ${economy === 'deals' ? 'economy 1' : 'legacy'} | ${rs.filter((r) => r.folded).length} of ${rs.length} | ${fmt(median(alive.map((r) => r.closingCash)))} | ${pct(sum(alive, 'payLast') / sum(alive, 'revenueLast'))} | ${fmt(median(alive.map((r) => r.loopGateY1)))} → ${fmt(median(alive.map((r) => r.loopGateLast)))} | ${economy === 'deals' ? `${fmt(median(alive.map((r) => r.gMedianEndY1)))} → ${fmt(median(alive.map((r) => r.gMedianEnd)))}` : '—'} | ${economy === 'deals' ? `${fmt(median(alive.filter((r) => r.fixedCount).map((r) => r.gFixedY1)))} → ${fmt(median(alive.filter((r) => r.fixedCount).map((r) => r.gFixedEnd)))}` : '—'} |`);
    }
    const grew = of('stock', 'deals').concat(of('sandbox', 'deals')).filter((r) => !r.folded && r.loopGateLast >= 1.1 * r.loopGateY1);
    lines.push('', `Runs whose loop gate grew at least 10% from year one to year ${years}: ${grew.length}. Their median guarantee (same wrestlers) went from ${fmt(median(grew.map((r) => r.gFixedY1)))} to ${fmt(median(grew.map((r) => r.gFixedEnd)))}. The growth gate (≥ 1.5× where gates grew) is step 3's.`, '');
  }
  lines.push('## Renewals (economy 1, the AI owner)', '', '| World | Accepted at the ask | Countered, taken | Countered, refused | Let go | Refused or let go, share |', '|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) {
    const rs = of(world, 'deals'), a = sum(rs, 'renewAccepted'), ct = sum(rs, 'renewCountered'), rf = sum(rs, 'renewRefused'), lg = sum(rs, 'renewLetGo'), all = a + ct + rf + lg;
    lines.push(`| ${world} | ${fmt(a)} | ${fmt(ct)} | ${fmt(rf)} | ${fmt(lg)} | ${all ? pct((rf + lg) / all) : '—'} |`);
  }
  lines.push('');
  lines.push('## Gates', '', '| Gate | Target | Result | |', '|---|---|---|---|');
  for (const [name, target, result, ok] of gates) lines.push(`| ${name} | ${target} | ${result} | ${ok === null ? 'ℹ️' : ok ? '✅' : '❌'} |`);
  lines.push('');
  return lines.join('\n');
}

export function runPayHarness(seeds: readonly number[], years: number, out: string): { runs: PayRun[]; report: string; passed: boolean } {
  const c = loadPinnedConstants();
  const dir = ensureDir(out);
  const cols = ['seed', 'world', 'economy', 'archetype', 'weeks', 'folded', 'foldWeek', 'revenue12', 'pay12', 'revenueY1', 'payY1', 'refusalY1', 'guaranteeY1', 'payoffY1', 'closingCashY1', 'lowestCashY1', 'prestigeY1',
    'cohort', 'cohortMedian', 'cohortTop', 'topOverMedian', 'gMin', 'gMedian', 'gMax', 'gTotal', 'revenueLast', 'payLast', 'loopGateY1', 'loopGateLast', 'closingCash', 'prestige',
    'gMedianEndY1', 'gMedianEnd', 'gFixedY1', 'gFixedEnd', 'fixedCount', 'renewAccepted', 'renewCountered', 'renewRefused', 'renewLetGo'] as const;
  const csv = new CsvWriter(dir, 'pay.csv', [...cols], `pay harness: one row per run; engine ${ENGINE_VERSION}`);
  const runs: PayRun[] = [];
  for (const seed of seeds) for (const r of paySeed(seed, years, c)) { runs.push(r); csv.row(r as unknown as Record<string, unknown>); }
  csv.close();
  const report = renderPayReport(runs, seeds, years);
  writeFileSync(join(dir, 'pay-report.md'), report);
  return { runs, report, passed: !report.includes('❌') };
}
