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
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, generateDraftPool, generateWorld, isCompetentOwner, officeDraft, PAYROLL, tick,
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
  /** The same wrestlers' median first guarantee in the run: his worth when he signed (an opening deal or a hire's), before any renewal or raise (D164 follow-up to I193). */
  gFixedSigned: number;
  /** Renewals over the whole run (economy 1): accepted at the ask, countered and taken, countered and refused, let go. */
  renewAccepted: number; renewCountered: number; renewRefused: number; renewLetGo: number;
  /** Raises mid-term (D163): the AI owner re-signing a sore wrestler at his worth before his deal ends. */
  raised: number;
  /** Exits over the whole run, by kind (step 3), and the roster's wrestler-weeks they are counted against. */
  rosterWeeks: number; exitRetired: number; exitReleased: number; exitDeparted: number; exitJumped: number; exitNotRenewed: number;
  /** The median weeks on the roster of those who left; each year's top three by Star Power still there at its end, of those tracked. */
  tenureMedian: number; topKept: number; topTracked: number;
  /** Wrestler-weeks materially short of his worth (economy 1), and of those, past the grace period: sore, losing loyalty. */
  shortWeeks: number; soreWeeks: number;
  /** The owner's Business Sense is 50 or more (the main harness's competent owner). */
  competent: boolean;
  /** Prestige before the opening roster's first deals end (week 8) and after the last of them has come up (week 56). */
  prestige8: number; prestige56: number;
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
  // Each wrestler's first guarantee in the run, his worth when he signed: the opening deal, or a hire's first deal.
  const signed: Record<string, number> = { ...opening };
  let endY1: Record<string, number> = {};
  const renew = { accepted: 0, countered: 0, refused: 0, let_go: 0, raised: 0 };
  const exits = { retired: 0, released: 0, departed: 0, jumped: 0, not_renewed: 0 };
  const joined: Record<string, number> = {}, tenures: number[] = [];
  let rosterWeeks = 0, shortWeeks = 0, soreWeeks = 0, prestige8 = NaN, prestige56 = NaN, topKept = 0, topTracked = 0, top: string[] = [];
  for (let i = 0; i < weeks && w.status === 'running'; i++) {
    const roster = new Set(w.promotion!.roster);
    for (const id of roster) joined[id] ??= i;
    rosterWeeks += roster.size;
    if (i % 52 === 0) top = [...roster].sort((a, b) => w.wrestlers[b]!.starPower - w.wrestlers[a]!.starPower || (a < b ? -1 : 1)).slice(0, 3);
    const r = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    const year = Math.floor(i / 52);
    for (const e of r.events) {
      const who = e.type === 'release' ? (e.payload as { wrestlerId?: string }).wrestlerId : e.participants[0];
      let kind: keyof typeof exits | null = null;
      if (e.type === 'retirement') kind = 'retired';
      else if (e.type === 'release') kind = 'released';
      else if (e.type === 'departure') { const why = (e.payload as { reason?: string }).reason; kind = why === 'jumped' ? 'jumped' : why === 'not_renewed' ? 'not_renewed' : 'departed'; }
      if (!kind || !who) continue;
      exits[kind]++;
      if (joined[who] !== undefined) tenures.push(i - joined[who]!);
    }
    for (const id of r.world.promotion?.roster ?? []) {
      const ws = r.world.wrestlers[id]?.weeksShort ?? 0;
      if (ws > 0) shortWeeks++;
      if (ws > PAYROLL[1].UNDERPAY_GRACE) soreWeeks++;
    }
    if (i % 52 === 51 || i === weeks - 1) { const now = new Set(r.world.promotion?.roster ?? []); topTracked += top.length; topKept += top.filter((id) => now.has(id)).length; }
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
    for (const e of r.events) if (e.type === 'deal') {
      const p = e.payload as { how?: keyof typeof renew; kind?: string; guarantee?: number };
      if (p.how && p.how in renew) renew[p.how]++;
      if (p.kind === 'signed' && typeof p.guarantee === 'number' && e.participants[0]) signed[e.participants[0]] ??= p.guarantee / 100;
    }
    for (const s of r.world.history.at(-1)?.shows ?? []) if (s.kind === 'loop') (loopGates[year] ??= []).push(s.gate / 100);
    if (i < 12) { revenue12 += rev; pay12 += pay; }
    if (year === 0) { revenueY1 += rev; payY1 += pay; }
    revenueYear += rev; payYear += pay;
    w = r.world;
    if (w.status !== 'running' || !w.promotion) { foldWeek = w.week; break; }
    if (year === 0) lowest = Math.min(lowest, w.promotion.cash);
    if (i === 7) prestige8 = w.promotion.prestige;
    if (i === 55) prestige56 = w.promotion.prestige;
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
    gFixedSigned: fixed.filter((id) => signed[id] !== undefined).length ? median(fixed.filter((id) => signed[id] !== undefined).map((id) => signed[id]!)) : 0,
    renewAccepted: renew.accepted, renewCountered: renew.countered, renewRefused: renew.refused, renewLetGo: renew.let_go, raised: renew.raised,
    rosterWeeks, exitRetired: exits.retired, exitReleased: exits.released, exitDeparted: exits.departed, exitJumped: exits.jumped, exitNotRenewed: exits.not_renewed,
    tenureMedian: tenures.length ? median(tenures) : NaN, topKept, topTracked, shortWeeks, soreWeeks,
    competent: isCompetentOwner(start.characters[start.promotion!.staff.owner.id]!),
    prestige8: Math.round(prestige8), prestige56: Math.round(prestige56),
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
  lines.push('## Opening cost', '', 'The change is the pooled total across seeds; individual seeds spread widely around it, so the last column gives each world\'s 10th and 90th percentile seed and its full range.', '', '| World | Weeks | Legacy pay | Economy 1 pay | Change | Seeds within ±5% |', '|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) {
    const L = of(world, 'legacy'), D = of(world, 'deals');
    for (const [label, k] of [['1–12', 'pay12'], ['year one', 'payY1']] as const) {
      const l = sum(L, k), d = sum(D, k), ch = d / l - 1;
      const per = D.map((r, i) => r[k] / L[i]![k] - 1);
      const within = per.filter((x) => Math.abs(x) <= 0.05).length;
      // Codex P2: the per-seed bounds are the 10th and 90th percentiles, labelled so, beside the full spread.
      lines.push(`| ${world} | ${label} | ${fmt(l)} | ${fmt(d)} | ${pct(ch)} | ${within} of ${per.length} (p10 ${pct(quantile(per, 0.1))} to p90 ${pct(quantile(per, 0.9))}; every seed ${pct(Math.min(...per))} to ${pct(Math.max(...per))}) |`);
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
    lines.push('', `Runs whose loop gate grew at least 10% from year one to year ${years}: ${grew.length}. Their median guarantee (same wrestlers) went from ${fmt(median(grew.map((r) => r.gFixedSigned)))} when they signed (${fmt(median(grew.map((r) => r.gFixedY1)))} at the end of year one) to ${fmt(median(grew.map((r) => r.gFixedEnd)))}. The growth gate (≥ 1.5× where gates grew) is step 3's, measured from each wrestler's worth when he signed, since raises keep year one's deals current.`, '');
  }
  lines.push('## Renewals (economy 1, the AI owner)', '', '| World | Accepted at the ask | Countered, taken | Countered, refused | Let go | Refused or let go, share | Raised mid-term (D163) |', '|---|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) {
    const rs = of(world, 'deals'), a = sum(rs, 'renewAccepted'), ct = sum(rs, 'renewCountered'), rf = sum(rs, 'renewRefused'), lg = sum(rs, 'renewLetGo'), all = a + ct + rf + lg;
    lines.push(`| ${world} | ${fmt(a)} | ${fmt(ct)} | ${fmt(rf)} | ${fmt(lg)} | ${all ? pct((rf + lg) / all) : '—'} | ${fmt(sum(rs, 'raised'))} |`);
  }
  lines.push('');
  lines.push('## Renewals by owner (economy 1)', '', 'The Money Man should sign affordable asks near his market rather than counter them (D160).', '',
    '| World | Owner | Runs | Accepted at the ask | Countered, taken | Countered, refused | Let go | Countered, share |', '|---|---|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) for (const arch of [...new Set(of(world, 'deals').map((r) => r.archetype))].sort()) {
    const rs = of(world, 'deals').filter((r) => r.archetype === arch), a = sum(rs, 'renewAccepted'), ct = sum(rs, 'renewCountered'), rf = sum(rs, 'renewRefused'), lg = sum(rs, 'renewLetGo'), all = a + ct + rf + lg;
    lines.push(`| ${world} | ${arch} | ${rs.length} | ${fmt(a)} | ${fmt(ct)} | ${fmt(rf)} | ${fmt(lg)} | ${all ? pct((ct + rf) / all) : '—'} |`);
  }
  lines.push('');
  lines.push('## Prestige through the first renewal wave', '', 'The opening roster\'s first deals end between weeks 9 and 52; Prestige before them (week 8) and after (week 56), median of the runs alive at week 56.', '',
    '| World | Economy | Week 8 | Week 56 | Change |', '|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) for (const economy of ['legacy', 'deals'] as const) {
    const rs = of(world, economy).filter((r) => Number.isFinite(r.prestige56));
    const a = median(rs.map((r) => r.prestige8)), b = median(rs.map((r) => r.prestige56));
    lines.push(`| ${world} | ${economy === 'deals' ? 'economy 1' : 'legacy'} | ${fmt(a)} | ${fmt(b)} | ${pct(b / a - 1)} |`);
  }
  lines.push('');
  lines.push(`## Weak and competent owners (${years} year${years === 1 ? '' : 's'})`, '', 'Competent: the owner\'s Business Sense is 50 or more, as in the main harness. Run with more years for the long-run check.', '',
    '| World | Owner | Economy | Runs | Folds in years 1–2 | Folds in the run | Median closing cash (alive) |', '|---|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) for (const competent of [false, true]) for (const economy of ['legacy', 'deals'] as const) {
    const rs = of(world, economy).filter((r) => r.competent === competent);
    if (!rs.length) continue;
    const early = rs.filter((r) => r.foldWeek !== null && r.foldWeek <= 104).length;
    lines.push(`| ${world} | ${competent ? 'competent' : 'weak'} | ${economy === 'deals' ? 'economy 1' : 'legacy'} | ${rs.length} | ${early} | ${rs.filter((r) => r.folded).length} | ${fmt(median(rs.filter((r) => !r.folded).map((r) => r.closingCash)))} |`);
  }
  lines.push('');
  lines.push('## Exits and tenure (whole run)', '', 'Exits per 1,000 wrestler-weeks on the roster, by kind, so churn can\'t move between kinds and look stable.', '',
    '| World | Economy | Retired | Released | Departed | Jumped for money | Not renewed | All | Median tenure of leavers (weeks) | Top three kept through the year | Weeks below market, not sore | Weeks sore |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const world of ['stock', 'sandbox'] as const) for (const economy of ['legacy', 'deals'] as const) {
    const rs = of(world, economy), rw = sum(rs, 'rosterWeeks'), per = (k: keyof PayRun) => fmt((sum(rs, k) / rw) * 1000, 2);
    const all = (sum(rs, 'exitRetired') + sum(rs, 'exitReleased') + sum(rs, 'exitDeparted') + sum(rs, 'exitJumped') + sum(rs, 'exitNotRenewed')) / rw * 1000;
    lines.push(`| ${world} | ${economy === 'deals' ? 'economy 1' : 'legacy'} | ${per('exitRetired')} | ${per('exitReleased')} | ${per('exitDeparted')} | ${per('exitJumped')} | ${per('exitNotRenewed')} | ${fmt(all, 2)} | ${fmt(median(rs.map((r) => r.tenureMedian).filter(Number.isFinite)))} | ${pct(sum(rs, 'topKept') / sum(rs, 'topTracked'))} | ${pct((sum(rs, 'shortWeeks') - sum(rs, 'soreWeeks')) / rw)} | ${pct(sum(rs, 'soreWeeks') / rw)} |`);
  }
  lines.push('');
  if (years >= 5) {
    const grown = of('stock', 'deals').concat(of('sandbox', 'deals')).filter((r) => !r.folded && r.fixedCount && r.loopGateLast >= 1.1 * r.loopGateY1);
    const flat = of('stock', 'deals').concat(of('sandbox', 'deals')).filter((r) => !r.folded && r.fixedCount && r.loopGateLast < 1.1 * r.loopGateY1);
    const ratio = (rs: PayRun[]) => median(rs.filter((r) => r.gFixedSigned > 0).map((r) => r.gFixedEnd / r.gFixedSigned));
    const fromY1 = (rs: PayRun[]) => median(rs.map((r) => r.gFixedEnd / r.gFixedY1));
    gates.push([`economy 1: the same wrestlers' median guarantee, worth at signing → year ${years}, where the loop gate grew ≥ 10% (${grown.length} runs)`, '≥ 1.5×', `${fmt(ratio(grown), 2)}×`, ratio(grown) >= 1.5]);
    gates.push([`economy 1: the same, where it didn't (${flat.length} runs; reported)`, '—', `${fmt(ratio(flat), 2)}×`, null]);
    gates.push([`economy 1: where the gate grew, from the end of year 1 instead (reported; raises keep year one current)`, '—', `${fmt(fromY1(grown), 2)}×`, null]);
  }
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
    'gMedianEndY1', 'gMedianEnd', 'gFixedY1', 'gFixedEnd', 'fixedCount', 'gFixedSigned', 'renewAccepted', 'renewCountered', 'renewRefused', 'renewLetGo', 'raised',
    'rosterWeeks', 'exitRetired', 'exitReleased', 'exitDeparted', 'exitJumped', 'exitNotRenewed', 'tenureMedian', 'topKept', 'topTracked', 'shortWeeks', 'soreWeeks', 'competent', 'prestige8', 'prestige56'] as const;
  const csv = new CsvWriter(dir, 'pay.csv', [...cols], `pay harness: one row per run; engine ${ENGINE_VERSION}`);
  const runs: PayRun[] = [];
  for (const seed of seeds) for (const r of paySeed(seed, years, c)) { runs.push(r); csv.row(r as unknown as Record<string, unknown>); }
  csv.close();
  const report = renderPayReport(runs, seeds, years);
  writeFileSync(join(dir, 'pay-report.md'), report);
  return { runs, report, passed: !report.includes('❌') };
}
