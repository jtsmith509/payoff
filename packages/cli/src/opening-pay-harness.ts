/**
 * pnpm sim opening-pay [--seeds 1-40] [--years 1] [--out out/opening-pay]
 * BACKLOG 118. Pair the two page starts and keep the opening contracts separate from the checks actually paid.
 * All money in the CSVs is in dollars. A longer run retains the same year-one measurements.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import type { Constants } from '@payoff/constants';
import {
  CAREER_LAST_TURN, DEFAULT_HOOKS, DRAFT, ENGINE_VERSION, WEEKS_PER_YEAR, ageAt, careerOpening, createDraftWorld,
  divisionOf, draftContracts, draftTerms, experienceBand, generateDraftPool, officeDraft, tick, withTvMarket,
  type DraftPool, type Economy, type World,
} from '@payoff/engine';
import { CsvWriter, ensureDir } from './outputs';
import { runIdentity } from './run';

export function percentile(values: readonly number[], q: number): number {
  if (!values.length) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const k = q * (sorted.length - 1), lo = Math.floor(k);
  return sorted[lo]! + (sorted[Math.ceil(k)]! - sorted[lo]!) * (k - lo);
}

const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

export function correlation(xs: readonly number[], ys: readonly number[]): number {
  if (xs.length !== ys.length) throw new Error('Expected paired observations');
  const mx = sum(xs) / xs.length, my = sum(ys) / ys.length;
  let xx = 0, xy = 0, yy = 0;
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i]! - mx, y = ys[i]! - my;
    xx += x * x;
    xy += x * y;
    yy += y * y;
  }
  return xx && yy ? xy / Math.sqrt(xx * yy) : NaN;
}

/** Pool the dollars so a short spell with a small check doesn't weigh as much as a full season. */
export function gatePerDollar(rows: readonly { headlineGateY1: number; payY1: number }[]): number | null {
  const paid = sum(rows.map(x => x.payY1));
  return paid ? sum(rows.map(x => x.headlineGateY1)) / paid : null;
}

/** Absolute guarantee differences among similarly rated teammates on one opening roster. */
export function nearbyGaps(roster: readonly { rating: number; guarantee: number }[]): number[] {
  const gaps: number[] = [];
  for (const [i, a] of roster.entries()) for (const b of roster.slice(i + 1)) {
    if (Math.abs(a.rating - b.rating) <= 1) gaps.push(Math.abs(a.guarantee - b.guarantee));
  }
  return gaps;
}

// main.ts openingRules and scenarios.ts draftStart. The ordinary recipe includes specialists. Moves are off.
const rules = {
  sandbox: { economy: { version: 1 }, title: true },
  promotion: { economy: { version: 2 }, career: careerOpening([], null) },
} as const;
type Opening = keyof typeof rules;
const worlds = ['sandbox', 'promotion'] as const;

function start(pool: DraftPool, picks: readonly string[], world: Opening, c: Constants): World {
  return withTvMarket(createDraftWorld(pool, picks, c, {
    ...rules[world], style: { featureStyle: 'balanced', rosterStyle: 'mixed' },
    premises: true, presence: true, townMemory: true, styleFit: true, settledMemory: true,
    halls: true, admission: true, finishes: true, feuds: true, promos: true, promoEnds: true,
  }));
}

function drafts(pool: DraftPool, c: Constants, economy: Economy) {
  const contracts = draftContracts(pool, c, economy);
  const booker = officeDraft(pool, 'booker', contracts);
  const ranked = pool.candidates.filter(x => booker.includes(x.id));
  const small = ranked.slice(0, DRAFT.MIN).map(x => x.id);
  // The booker's 14 use the entire sandbox allowance. Exchange the lowest-ranked star for the five unpicked
  // prospects, keeping 13 names. Use this same mix in Promotion Mode. createDraftWorld checks each world's limit.
  const drop = ranked.filter(x => x.tier === 'star').at(-1);
  const large = pool.candidates.filter(x => x !== drop && (booker.includes(x.id) || x.tier === 'prospect')).map(x => x.id);
  if (booker.length !== DRAFT.RECOMMENDED || large.length !== DRAFT.MAX) throw new Error('Unexpected booker draft mix');
  return { rosters: [small, booker, large], terms: contracts?.terms ?? draftTerms(pool, economy, c) };
}

const earnings = () => ({ firstWeek: 0, guarantees: 0, payoffs: 0, appearances: 0, headlines: 0, headlineGate: 0 });

function play(opening: World, years: number, c: Constants) {
  const earned = new Map(opening.promotion!.roster.map(id => [id, earnings()]));
  const counts = { departuresY1: 0, releasesY1: 0, retirementsY1: 0, renewalsY1: 0, renewalRefusalsY1: 0,
    letGoY1: 0, raisesY1: 0, refusalsY1: 0 };
  let w = opening;
  let close: number = w.promotion!.cash, low = close, closingCashY1 = close, lowestCashY1 = low;
  let gate = 0, concessions = 0, guarantees = 0, payoffs = 0, refusalPay = 0;
  while (w.status === 'running' && w.week < years * WEEKS_PER_YEAR) {
    const step = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
    w = step.world;
    close = step.summary.closingCash;
    low = Math.min(low, close);
    if (w.week > WEEKS_PER_YEAR) continue;
    closingCashY1 = close;
    lowestCashY1 = low;
    // Keep cents through settlement. Count the entire office, including hires, in the run totals.
    for (const e of step.ledger) {
      if (e.account === 'gate') gate += e.amount;
      if (e.account === 'concessions') concessions += e.amount;
      if (e.account === 'refusal_payoff') refusalPay -= e.amount;
      if (e.account !== 'guarantee' && e.account !== 'payoff') continue;
      if (e.account === 'guarantee') guarantees -= e.amount;
      else payoffs -= e.amount;
      const x = earned.get(e.party!);
      if (!x) continue;
      if (w.week === 1) x.firstWeek -= e.amount;
      if (e.account === 'guarantee') x.guarantees -= e.amount;
      else { x.payoffs -= e.amount; x.appearances++; }
    }
    for (const e of step.events) {
      if (e.type === 'departure') counts.departuresY1++;
      if (e.type === 'release') counts.releasesY1++;
      if (e.type === 'retirement') counts.retirementsY1++;
      if (e.type === 'refusal') counts.refusalsY1++;
      if (e.type === 'deal') {
        if (e.payload.how === 'raised') counts.raisesY1++;
        else if (e.payload.kind === 'renewed') counts.renewalsY1++;
        else if (e.payload.how === 'refused') counts.renewalRefusalsY1++;
        else if (e.payload.how === 'let_go') counts.letGoY1++;
      }
      // One loop card can run in several towns. Credit only actual main events, at that day's gate.
      if (e.type !== 'match_result' || e.payload.position !== 'main') continue;
      const night = step.summary.nights.find(n => n.day === e.day)!;
      for (const id of e.participants) {
        const x = earned.get(id);
        if (x) { x.headlines++; x.headlineGate += night.gate / e.participants.length; }
      }
    }
  }
  const revenue = gate + concessions, pay = guarantees + payoffs;
  return { earned, totals: {
    weeks: w.week, folded: w.status === 'folded', closingCash: close / 100, lowestCash: low / 100,
    foldedY1: w.status === 'folded' && w.week <= WEEKS_PER_YEAR, closingCashY1: closingCashY1 / 100, lowestCashY1: lowestCashY1 / 100,
    gateY1: gate / 100, revenueY1: revenue / 100, guaranteesY1: guarantees / 100, payoffsY1: payoffs / 100,
    payY1: pay / 100, payOverRevenueY1: revenue ? pay / revenue : null, refusalPayY1: refusalPay / 100, ...counts,
  } };
}

export function openingSeed(seed: number, years: number, c: Constants) {
  const identity = runIdentity(seed, c);
  const pool = generateDraftPool(identity, c), again = generateDraftPool(identity, c);
  return worlds.flatMap(world => {
    const { economy } = rules[world];
    const { rosters, terms } = drafts(pool, c, economy);
    return rosters.map(picks => {
      const opening = start(pool, picks, world, c), restart = start(again, picks, world, c);
      const key = { seed, world, economy: economy.version, rosterSize: picks.length };
      const { earned, totals } = play(opening, years, c);
      const wrestlers = opening.promotion!.roster.map(id => {
        const w = opening.wrestlers[id]!, deal = w.deal!, ch = opening.characters[id]!;
        const age = Math.floor(ageAt(ch, opening.week));
        const candidate = pool.candidates.find(x => x.id === id)!;
        const market = terms[id]!, x = earned.get(id)!;
        const paid = { headlineGateY1: x.headlineGate / 100, payY1: (x.guarantees + x.payoffs) / 100 };
        return {
          ...key, id, name: w.ringName ?? w.name, division: divisionOf(ch), rating: candidate.score,
          role: candidate.tier, experience: experienceBand(w.careerMatches), specialist: pool.specialists?.find(s => s.id === id)?.skill ?? null,
          age, ageBand: age < 30 ? 'under 30' : age < 35 ? '30-34' : '35+', starPower: w.starPower,
          dealKey: deal.key, signedWeek: deal.signedWeek, endsWeek: deal.endsWeek, guarantee: deal.guarantee / 100,
          points: deal.points, marketValue: market.guarantee / 100, marketPoints: market.points,
          reloadIdentical: isDeepStrictEqual(deal, restart.wrestlers[id]?.deal),
          weeklyCost: x.firstWeek / 100, guaranteesY1: x.guarantees / 100, payoffsY1: x.payoffs / 100,
          appearancesY1: x.appearances, headlinesY1: x.headlines, ...paid, gatePerDollarY1: gatePerDollar([paid]),
        };
      });
      const run = {
        ...key, openingWeeklyPayroll: sum(wrestlers.map(x => x.guarantee)),
        reloadDifferences: wrestlers.filter(x => !x.reloadIdentical).length, ...totals,
      };
      return { run, wrestlers };
    });
  });
}

type Sample = ReturnType<typeof openingSeed>[number];
const fmt = (x: number, places = 0) => Number.isFinite(x)
  ? x.toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places }) : '—';

function renderReport(samples: Sample[], years: number): string {
  const rows = samples.flatMap(s => s.wrestlers);
  const lines = [
    '# Opening pay and the first year', '',
    `Engine ${ENGINE_VERSION}. The AI office played ${samples.length} starts for up to ${years * WEEKS_PER_YEAR} weeks each.`,
    `Of ${fmt(rows.length)} deals, ${rows.filter(x => !x.reloadIdentical).length} changed on restart and ${rows.filter(x => x.guarantee !== x.marketValue || x.points !== x.marketPoints).length} differed from the draft ask.`, '',
    'Opening payroll adds up weekly guarantees in dollars. The wrestler CSV gives the first week’s actual cost in `weeklyCost`, including nightly checks. Sandbox points weight a pool. Promotion points are percentages of the gate on nights worked.', '',
    'The table covers year one. Pay includes guarantees and nightly checks. Revenue is tickets plus concessions.',
    'Each spread shows the median, then the 10th–90th percentiles and the full range across territories.', '',
    '| World | Size | Weekly payroll | Pay ÷ revenue (%) | Closing cash | Lowest cash | Folds | Rating vs guarantee (r) |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
  ];
  const spread = (xs: number[], digits = 0) => {
    const q = (p: number) => fmt(percentile(xs, p), digits);
    return `${q(0.5)} (${q(0.1)}–${q(0.9)}, ${q(0)}–${q(1)})`;
  };
  for (const world of worlds) {
    for (const size of [DRAFT.MIN, DRAFT.RECOMMENDED, DRAFT.MAX]) {
      const group = samples.filter(x => x.run.world === world && x.run.rosterSize === size);
      const runs = group.map(x => x.run), picks = group.flatMap(x => x.wrestlers);
      const r = correlation(picks.map(x => x.rating), picks.map(x => x.guarantee));
      const shares = runs.flatMap(x => x.payOverRevenueY1 === null ? [] : [100 * x.payOverRevenueY1]);
      const cells = [
        world, size, spread(runs.map(x => x.openingWeeklyPayroll)), spread(shares, 1),
        spread(runs.map(x => x.closingCashY1)), spread(runs.map(x => x.lowestCashY1)),
        `${runs.filter(x => x.foldedY1).length} of ${runs.length}`, fmt(r, 3),
      ];
      lines.push(`| ${cells.join(' | ')} |`);
    }
  }
  lines.push('', '## Booker’s picks', '');
  for (const world of worlds) {
    const gaps = samples.filter(x => x.run.world === world && x.run.rosterSize === DRAFT.RECOMMENDED).flatMap(x => nearbyGaps(x.wrestlers));
    if (gaps.length) lines.push(`In ${world}, ${gaps.length} pairs of teammates were within one rating point. Their weekly guarantees differed by $${fmt(percentile(gaps, 0.5), 1)} at the median and $${fmt(percentile(gaps, 1))} at most.`, '');
  }
  lines.push('For this comparison each main event gives half the ticket gate to each participant. Gate per dollar divides this credit by all regular pay in the group. Experience and specialist rows overlap the draft tiers.', '',
    '| World | Group | Picks | Lowest guarantee | Median | Highest | Gate per dollar |',
    '|---|---|---:|---:|---:|---:|---:|');
  for (const world of worlds) {
    const picks = rows.filter(x => x.world === world && x.rosterSize === DRAFT.RECOMMENDED);
    const show = (label: string, group: typeof picks) => {
      if (!group.length) return;
      const g = group.map(x => x.guarantee);
      lines.push(`| ${world} | ${label} | ${group.length} | ${fmt(percentile(g, 0))} | ${fmt(percentile(g, 0.5), 1)} | ${fmt(percentile(g, 1))} | ${fmt(gatePerDollar(group) ?? NaN, 2)} |`);
    };
    const band = (rating: number) => Math.floor(rating / 5) * 5;
    for (const low of [...new Set(picks.map(x => band(x.rating)))].sort((a, b) => a - b)) {
      show(`Rating ${low} to under ${low + 5}`, picks.filter(x => band(x.rating) === low));
    }
    for (const role of ['prospect', 'regular', 'star']) show(role, picks.filter(x => x.role === role));
    for (const exp of ['newcomer', 'journeyman', 'veteran']) show(exp, picks.filter(x => x.experience === exp));
    show('Specialist', picks.filter(x => x.specialist));
  }
  return lines.join('\n') + '\n';
}

export function runOpeningPayHarness(seeds: readonly number[], years: number, out: string, c: Constants): string {
  if (!seeds.length) throw new Error('Expected at least one territory');
  if (!Number.isInteger(years) || years < 1 || years * WEEKS_PER_YEAR > CAREER_LAST_TURN) {
    throw new Error(`Expected --years from 1 to ${CAREER_LAST_TURN / WEEKS_PER_YEAR} for Promotion Mode`);
  }
  const dir = ensureDir(out);
  const samples = seeds.flatMap(seed => openingSeed(seed, years, c));
  const write = (file: string, rows: Record<string, unknown>[]) => {
    const csv = new CsvWriter(dir, file, Object.keys(rows[0]!), `opening pay in dollars, engine ${ENGINE_VERSION}, up to ${years * WEEKS_PER_YEAR} weeks`);
    for (const row of rows) csv.row(row);
    csv.close();
  };
  write('opening-pay.csv', samples.flatMap(x => x.wrestlers));
  write('opening-runs.csv', samples.map(x => x.run));
  const report = renderReport(samples, years);
  writeFileSync(join(dir, 'opening-pay-report.md'), report);
  return report;
}
