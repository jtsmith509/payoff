// pnpm exec tsx scripts/pay-trade-run.ts [--before-walk]
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { nearbyGaps, percentile } from '../packages/cli/src/opening-pay-harness';
import { ENGINE_VERSION } from '../packages/engine/src/index';
import { promotionTrials } from './pay-options-study';

type Trials = ReturnType<typeof promotionTrials>;
function batch(first: number) {
  return new Promise<Trials>((resolve, reject) => {
    const child = fork(import.meta.filename, [String(first), ...process.argv.slice(2)], { execArgv: ['--import', 'tsx'] });
    const rows: Trials = [];
    child.on('message', (data: Trials) => rows.push(...data));
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve(rows) : reject(new Error('Study worker exited ' + code)));
  });
}

const walk = !process.argv.includes('--before-walk');
if (process.send) {
  for (let seed = Number(process.argv[2]); seed <= 40; seed += 4) process.send(promotionTrials(seed, walk));
} else {
  const trials = (await Promise.all([1, 2, 3, 4].map(batch))).flat();
  console.log('Engine', ENGINE_VERSION, walk ? '· walk-v1' : '· before the walk', '· seeds 1–40 · 52 weeks');
  console.log('| Picks | Opening pay | Payroll | Gap | Less | More | Pull weeks | Departures | For money | Folds | Median closing cash |');
  console.log('|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const picks of [10, 14, 18]) {
    let baseline = 0;
    for (const [arm, label] of Object.entries({ today: 'Current ask', uncredited: 'Trade without credit', fixed: 'Trade with credit' })) {
      const runs = trials.filter(r => r.picks === picks && r.arm === arm);
      assert.equal(new Set(runs.map(r => r.seed)).size, 40);
      const payroll = percentile(runs.map(r => r.terms.reduce((n, t) => n + t.guarantee, 0)), 0.5);
      const gap = percentile(runs.flatMap(r => nearbyGaps(r.terms)), 0.5);
      const offers = runs.flatMap(r => r.terms);
      const less = offers.filter(t => t.given > 0).length, more = offers.filter(t => t.given < 0).length;
      const jumped = runs.reduce((n, r) => n + r.jumpedY1, 0);
      const pulls = runs.reduce((n, r) => n + r.pullWeeksY1, 0);
      const departures = runs.reduce((n, r) => n + r.departuresY1, 0);
      const folds = runs.filter(r => r.foldedY1).length;
      const cash = percentile(runs.map(r => r.closingCashY1), 0.5);
      console.log('| ' + [picks, label, payroll, gap, less, more, pulls, departures, jumped, folds, '$' + cash.toLocaleString('en-US', { maximumFractionDigits: 0 })].join(' | ') + ' |');
      if (arm === 'today') baseline = pulls;
      if (arm === 'fixed' && pulls > baseline) process.exitCode = 1;
    }
  }
}
