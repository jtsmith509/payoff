// From the repo root: pnpm exec tsx scripts/pay-options-run.ts
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { ENGINE_VERSION } from '../packages/engine/src/index';
import { correlation, gatePerDollar, nearbyGaps, percentile } from '../packages/cli/src/opening-pay-harness';
import { CsvWriter } from '../packages/cli/src/outputs';
import { rules, studySeed, type Sample } from './pay-options-study';

function write(file: string, rows: Record<string, unknown>[]) {
  const csv = new CsvWriter('docs', 'pay-options-' + file + '.csv', Object.keys(rows[0]!),
    'pay options, dollars, engine ' + ENGINE_VERSION + ', seeds 1-40, 52 weeks');
  for (const row of rows) csv.row(row);
  csv.close();
}

// Run totals have at most six decimal places (loyalty). Sum as integers before displaying fractions.
const sum = (xs: number[]) => xs.reduce((s, n) => s + Math.round(n * 1e6), 0) / 1e6;
const median = (xs: number[]) => percentile(xs, 0.5);
const average = (xs: number[]) => xs.length ? sum(xs) / xs.length : null;

function summarize(group: Sample[]) {
  const runs = group.map(s => s.run), people = group.flatMap(s => s.wrestlers);
  const { world, rosterSize, rule } = runs[0]!;
  const gaps = group.flatMap(s => nearbyGaps(s.wrestlers));
  const offsets = people.map(x => x.guarantee - x.ask);
  const below = offsets.filter(x => x < 0).map(Math.abs), above = offsets.filter(x => x > 0);
  const closes = runs.map(r => r.closingCashY1);
  const total = (fn: (r: Sample['run']) => number) => sum(runs.map(fn));
  const wins = (fn: (r: Sample['run']) => boolean | undefined) => world === 'channel6' ? runs.filter(fn).length : null;
  return {
    world, rosterSize, rule, starts: runs.length, contracts: people.length,
    payrollMedian: median(runs.map(r => r.openingWeeklyPayroll)),
    correlation: correlation(people.map(x => x.rating), people.map(x => x.guarantee)),
    pairs: gaps.length, gapMedian: median(gaps), gap90: Number(percentile(gaps, 0.9).toFixed(1)),
    below: below.length, meanDiscount: average(below), above: above.length, meanPremium: average(above),
    closeMedian: Number(median(closes).toFixed(3)), close10: Number(percentile(closes, 0.1).toFixed(3)),
    minCash: Math.min(...runs.map(x => x.lowestCashY1)),
    lostMoney: runs.filter(x => x.closingCashY1 < x.startingCash).length, folds: runs.filter(x => x.foldedY1).length,
    guaranteeShare: total(x => x.guaranteesY1) / total(x => x.payY1),
    pay12: total(x => x.pay12), payY1: total(x => x.payY1),
    renewals: total(x => x.renewalsY1), failed: total(x => x.refusedY1 + x.letGoY1), raises: total(x => x.raisesY1),
    peoplePulled: total(x => x.peoplePulledY1), pulls: total(x => x.pullWeeksY1), pullPoints: total(x => x.pullPointsY1),
    departures: total(x => x.departuresY1), jumped: total(x => x.jumpedY1), nonrenewals: total(x => x.notRenewedY1),
    hires: total(x => x.hiresY1), releases: total(x => x.releasesY1), retired: total(x => x.retirementsY1),
    starReturn: gatePerDollar(people.filter(x => x.role === 'star')),
    prospectReturn: gatePerDollar(people.filter(x => x.role === 'prospect')),
    tvMet: wins(x => x.tvMet), houseMet: wins(x => x.houseMet), cashMet: wins(x => x.cashMet), won: wins(x => x.won),
  };
}

function report(samples: Sample[]) {
  const summary = (['promotion', 'sandbox', 'channel6'] as const).flatMap(world => {
    const starts = samples.filter(s => s.run.world === world);
    const sizes = [...new Set(starts.map(s => s.run.rosterSize))];
    return sizes.flatMap(size => rules.map(rule => summarize(starts.filter(s =>
      s.run.rosterSize === size && s.run.rule === rule))));
  });
  assert.equal(samples.length, 40 * 7 * rules.length);
  assert.ok(summary.every(g => g.starts === 40));
  assert.ok(samples.every(s => 'won' in s.run && (s.run.world === 'channel6') === (s.run.won !== undefined)));
  write('runs', samples.map(s => s.run));
  write('contracts', samples.flatMap(s => s.wrestlers));
  write('summary', summary);
  const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  const labels = { today: 'Current ask', earlier: 'Earlier Star Power', offset: 'Guarantee only', exchange: 'Trade for points' };
  console.log('| Opening terms | Weekly payroll | Gap | Below / above ask | Closing cash | Renewals | Pulls | Departures | Folds |');
  console.log('|---|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const g of summary.filter(x => x.world === 'promotion' && x.rosterSize === 14)) {
    console.log('| ' + [labels[g.rule], '$' + fmt(g.payrollMedian), '$' + g.gapMedian, g.below + ' / ' + g.above,
      '$' + fmt(g.closeMedian), g.renewals, fmt(g.pulls), g.departures, g.folds + '/40'].join(' | ') + ' |');
  }
}

// Split independent territories across cores. Keep seed order in the files on any machine.
function batch(seeds: number[]) {
  return new Promise<Sample[]>((resolve, reject) => {
    // Preserve undefined goal fields on non-story rows so the first row supplies every CSV header.
    const child = fork(import.meta.filename, seeds.map(String), { execArgv: ['--import', 'tsx'], serialization: 'advanced' });
    const rows: Sample[] = [];
    child.on('message', (seed: Sample[]) => rows.push(...seed));
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve(rows) : reject(new Error('Study worker exited ' + code)));
  });
}

if (process.send) {
  for (const seed of process.argv.slice(2).map(Number)) process.send(studySeed(seed));
} else {
  const seeds = Array.from({ length: 40 }, (_, i) => i + 1);
  const size = Math.ceil(seeds.length / Math.min(4, availableParallelism()));
  const batches = [];
  for (let i = 0; i < seeds.length; i += size) batches.push(batch(seeds.slice(i, i + size)));
  report((await Promise.all(batches)).flat());
}
