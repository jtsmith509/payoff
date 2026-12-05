/**
 * `sim dealstv` (D175; Codex's channel-6 review): the sandbox with and without personal deals, each with and without the
 * station. Each seed drafts the Booker's roster once and plays it four ways on the AI office for `years`:
 *
 * - `legacy` / `deals`: the economy (deals = economy 1, the personal deals a New Game now starts on).
 * - `no TV`: no station in the world. `TV`: the sandbox's station (D174), whose every offer the office accepts, airing
 *   the booker's pick and never taking the show off the air.
 *
 *   pnpm sim dealstv --seeds 1-60 [--years 2] [--out out/dealstv]
 *
 * Writes dealstv.csv (a row per run) and dealstv-report.md: folds and the cash runway, the station's offers (when, and
 * how often the office qualified), the deal's money and renewals, and whether the top earners stayed.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { constantsHash, type Constants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, generateDraftPool, officeDraft, tick, withTvMarket,
  type Economy, type SimHooks, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';

const ECONOMY_1: Economy = Object.freeze({ version: 1 });
export type DtEconomy = 'legacy' | 'deals';
export type DtTv = 'none' | 'tv';

export interface DtRun {
  seed: number; economy: DtEconomy; tv: DtTv;
  folded: boolean; foldWeek: number | null;
  /** Cash: the start, the lowest in year one, the closing cash each year (the last for a fold is what it folded with). */
  startCash: number; lowestY1: number; lowest: number; cashY1: number; cash: number;
  /** The station: its first offer's week (null: none), offers made, pilots aired, renewals, passes; the deal's net. */
  firstOffer: number | null; offers: number; pilots: number; renewals: number; passes: number; episodes: number; tvNet: number;
  /** The top five earners of weeks 1–12 (by what they were paid): still on the roster at the end of year one and of the run. */
  topKeptY1: number; topKept: number;
  /** Exits over the run: jumped for money, not renewed, released, other departures and retirements. */
  jumped: number; notRenewed: number; released: number; departed: number; retired: number;
}

const dollars = (c: number): number => Math.round(c) / 100;
function quantile(xs: readonly number[], q: number): number {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b), k = (s.length - 1) * q, lo = Math.floor(k), hi = Math.ceil(k);
  return s[lo]! + (s[hi]! - s[lo]!) * (k - lo);
}

/** Play one start for `years` on the AI office, accepting the station's every offer when it writes. */
export function playDt(start: World, years: number, c: Constants): Omit<DtRun, 'seed' | 'economy' | 'tv'> {
  let w = start;
  const hooks: SimHooks = {
    ...DEFAULT_HOOKS,
    ownerDecisions: (i) => {
      const d = DEFAULT_HOOKS.ownerDecisions(i);
      const due = !!w.tvMarket && w.tv?.status === 'offered' && w.tv.offered === w.week + 1;
      return due ? { ...d, television: 'accept' } : d;
    },
  };
  const startCash = start.promotion!.cash;
  let lowestY1: number = startCash, lowest: number = startCash, cashY1 = NaN, foldWeek: number | null = null;
  let firstOffer: number | null = null, offers = 0, pilots = 0, renewals = 0, passes = 0, episodes = 0, tvNet = 0;
  const exits = { jumped: 0, notRenewed: 0, released: 0, departed: 0, retired: 0 };
  const paid: Record<string, number> = {};
  let top: string[] = [], topKeptY1 = 0;
  for (let i = 0; i < 52 * years && w.status === 'running'; i++) {
    const r = tick(w, { constants: c, hooks });
    for (const e of r.ledger) {
      if (e.account === 'tv_production' || e.account === 'tv_rights') tvNet += e.amount;
      if (i < 12 && e.party && (e.account === 'payoff' || e.account === 'retainer' || e.account === 'guarantee')) paid[e.party] = (paid[e.party] ?? 0) - e.amount;
    }
    for (const e of r.events) {
      if (e.type === 'retirement') exits.retired++;
      else if (e.type === 'release') exits.released++;
      else if (e.type === 'departure') {
        const why = (e.payload as { reason?: string }).reason;
        if (why === 'jumped') exits.jumped++; else if (why === 'not_renewed') exits.notRenewed++; else exits.departed++;
      }
    }
    const before = w.tv, after = r.world.tv;
    if (after && after !== before) {
      if (after.status === 'offered' && (before?.status !== 'offered' || before.offered !== after.offered)) { offers++; firstOffer ??= after.offered; }
      if (after.status === 'pilot' && before?.status !== 'pilot') pilots++;
      if (after.status === 'renewed' && (before?.status !== 'renewed' || before.until !== after.until)) renewals++;
      if (after.status === 'passed' && before?.status !== 'passed') passes++;
      episodes += Math.max(0, after.episodes.length - (before && before.offered === after.offered ? before.episodes.length : 0));
    }
    w = r.world;
    if (i === 11) top = Object.entries(paid).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 5).map(([id]) => id);
    if (w.status !== 'running' || !w.promotion) { foldWeek = w.week; break; }
    const cash = w.promotion.cash;
    lowest = Math.min(lowest, cash);
    if (i < 52) lowestY1 = Math.min(lowestY1, cash);
    if (i === 51) { cashY1 = cash; topKeptY1 = top.filter((id) => w.promotion!.roster.includes(id)).length; }
  }
  const roster = new Set(w.promotion?.roster ?? []);
  return {
    folded: foldWeek !== null, foldWeek, startCash: dollars(startCash), lowestY1: dollars(lowestY1), lowest: dollars(lowest),
    cashY1: dollars(Number.isNaN(cashY1) ? (w.promotion?.cash ?? 0) : cashY1), cash: dollars(w.promotion?.cash ?? 0),
    firstOffer, offers, pilots, renewals, passes, episodes, tvNet: dollars(tvNet),
    topKeptY1, topKept: top.filter((id) => roster.has(id)).length, ...exits,
  };
}

export function dtSeed(seed: number, years: number, c: Constants): DtRun[] {
  const id = { seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
  const pool = generateDraftPool(id, c);
  const picks = officeDraft(pool, 'booker');
  const out: DtRun[] = [];
  for (const economy of ['legacy', 'deals'] as const) {
    const drafted = createDraftWorld(pool, picks, c, { title: true, ...(economy === 'deals' ? { economy: ECONOMY_1 } : {}) });
    for (const tv of ['none', 'tv'] as const) {
      let run: Omit<DtRun, 'seed' | 'economy' | 'tv'>;
      try { run = playDt(tv === 'tv' ? withTvMarket(drafted) : drafted, years, c); }
      catch (e) { console.error(`seed ${seed} ${economy} ${tv}: ${(e as Error).message.slice(0, 120)}`); continue; }
      out.push({ seed, economy, tv, ...run });
    }
  }
  return out;
}

const pct = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : '—');
const money = (x: number) => (Number.isNaN(x) ? '—' : `${x < 0 ? '−' : ''}$${Math.round(Math.abs(x)).toLocaleString('en-US')}`);
const q3 = (xs: number[]) => `${money(quantile(xs, 0.25))} / ${money(quantile(xs, 0.5))} / ${money(quantile(xs, 0.75))}`;

export function renderDtReport(runs: readonly DtRun[], seeds: readonly number[], years: number, c: Constants): string {
  const L: string[] = [];
  L.push('# Personal deals × the sandbox\'s station — paired harness', '');
  L.push(`Engine ${ENGINE_VERSION}, ruleset ${RULESET_VERSION}, constants \`${constantsHash(c)}\`. Seeds ${seeds[0]}–${seeds.at(-1)} (${seeds.length}), ${years} year${years === 1 ? '' : 's'} each: the sandbox's Booker's draft (a vacant championship), the AI office playing. Each seed is played four ways: the legacy economy or personal deals (economy 1), each with no station or with the sandbox's station (D174), whose every offer the office accepts and whose broadcasts air the booker's pick. Deltas are paired on the same seed.`, '');
  const arms = [['legacy', 'none'], ['legacy', 'tv'], ['deals', 'none'], ['deals', 'tv']] as const;
  const of = (e: DtEconomy, t: DtTv) => runs.filter((r) => r.economy === e && r.tv === t);
  L.push('## Runway', '', '| Economy | Station | Runs | Folded | Lowest cash, year one (p25 / median / p75) | Cash at the end of year one | Cash at the end |', '|---|---|---|---|---|---|---|');
  for (const [e, t] of arms) { const rs = of(e, t); L.push(`| ${e} | ${t === 'tv' ? 'yes' : 'no'} | ${rs.length} | ${pct(rs.filter((r) => r.folded).length, rs.length)} | ${q3(rs.map((r) => r.lowestY1))} | ${q3(rs.map((r) => r.cashY1))} | ${q3(rs.map((r) => r.cash))} |`); }
  L.push('', '## The station', '', 'Offers need the home town drawing and the cash for production (D174). Net is the station\'s fees less production over the run.', '');
  L.push('| Economy | Offered at all | First offer, median week | Offers | Pilots | Renewed at least once | Episodes, median | TV net (p25 / median / p75) |', '|---|---|---|---|---|---|---|---|');
  for (const e of ['legacy', 'deals'] as const) {
    const rs = of(e, 'tv'), offered = rs.filter((r) => r.firstOffer !== null);
    L.push(`| ${e} | ${pct(offered.length, rs.length)} | ${offered.length ? Math.round(quantile(offered.map((r) => r.firstOffer!), 0.5)) : '—'} | ${rs.reduce((a, r) => a + r.offers, 0)} | ${rs.reduce((a, r) => a + r.pilots, 0)} | ${pct(rs.filter((r) => r.renewals > 0).length, rs.length)} | ${Math.round(quantile(rs.map((r) => r.episodes), 0.5))} | ${q3(rs.map((r) => r.tvNet))} |`);
  }
  L.push('', '## The top earners and the exits', '', 'The five best paid of weeks 1–12, still on the roster; exits over the run, per run.', '');
  L.push('| Economy | Station | Top five kept, year one (mean) | Top five kept at the end (mean) | Jumped | Not renewed | Released | Departed | Retired |', '|---|---|---|---|---|---|---|---|---|');
  const mean = (xs: number[]) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(2) : '—');
  for (const [e, t] of arms) { const rs = of(e, t); L.push(`| ${e} | ${t === 'tv' ? 'yes' : 'no'} | ${mean(rs.map((r) => r.topKeptY1))} | ${mean(rs.map((r) => r.topKept))} | ${mean(rs.map((r) => r.jumped))} | ${mean(rs.map((r) => r.notRenewed))} | ${mean(rs.map((r) => r.released))} | ${mean(rs.map((r) => r.departed))} | ${mean(rs.map((r) => r.retired))} |`); }
  L.push('', '## Paired deltas', '', 'On the same seed, p25 / median / p75 of the difference in cash at the end.', '');
  const pair = (a: readonly [DtEconomy, DtTv], b: readonly [DtEconomy, DtTv]) => {
    const ds: number[] = [];
    for (const s of seeds) { const x = runs.find((r) => r.seed === s && r.economy === a[0] && r.tv === a[1]), y = runs.find((r) => r.seed === s && r.economy === b[0] && r.tv === b[1]); if (x && y) ds.push(x.cash - y.cash); }
    return `${q3(ds)} (${ds.length} seeds)`;
  };
  L.push('| Comparison | Δ cash at the end |', '|---|---|');
  L.push(`| The station, legacy (TV − none) | ${pair(['legacy', 'tv'], ['legacy', 'none'])} |`);
  L.push(`| The station, deals (TV − none) | ${pair(['deals', 'tv'], ['deals', 'none'])} |`);
  L.push(`| Deals, no station (deals − legacy) | ${pair(['deals', 'none'], ['legacy', 'none'])} |`);
  L.push(`| Deals, with the station (deals − legacy) | ${pair(['deals', 'tv'], ['legacy', 'tv'])} |`);
  const folds = runs.filter((r) => r.folded);
  if (folds.length) L.push('', `Folds: ${folds.map((r) => `seed ${r.seed} ${r.economy}${r.tv === 'tv' ? ' with TV' : ''} (week ${r.foldWeek})`).join('; ')}.`);
  return L.join('\n') + '\n';
}

export function runDtHarness(seeds: readonly number[], years: number, out: string, c: Constants): { runs: DtRun[]; report: string } {
  ensureDir(out);
  const runs = seeds.flatMap((s) => dtSeed(s, years, c));
  const csv = new CsvWriter(out, 'dealstv.csv', Object.keys(runs[0] ?? {}), `sim dealstv, engine ${ENGINE_VERSION}`);
  for (const r of runs) csv.row(r as unknown as Record<string, unknown>);
  csv.close();
  const report = renderDtReport(runs, seeds, years, c);
  writeFileSync(join(out, 'dealstv-report.md'), report);
  return { runs, report };
}
