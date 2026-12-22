// pnpm exec tsx scripts/pay-trade-run.ts
import assert from 'node:assert/strict';
import { fork } from 'node:child_process';
import { percentile } from '../packages/cli/src/opening-pay-harness';
import { ENGINE_VERSION } from '../packages/engine/src/index';
import { promotionTrials } from './pay-options-study';

type Trials = ReturnType<typeof promotionTrials>;
function batch(first: number) {
  return new Promise<Trials>((resolve, reject) => {
    const child = fork(import.meta.filename, [String(first)], { execArgv: ['--import', 'tsx'] });
    const rows: Trials = [];
    child.on('message', (data: Trials) => rows.push(...data));
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve(rows) : reject(new Error('Study worker exited ' + code)));
  });
}

if (process.send) {
  for (let seed = Number(process.argv[2]); seed <= 40; seed += 4) process.send(promotionTrials(seed));
} else {
  const trials = (await Promise.all([1, 2, 3, 4].map(batch))).flat();
  console.log('Engine', ENGINE_VERSION, '· seeds 1–40 · 52 weeks');
  console.log('| Picks | Opening pay | Pull weeks | Departures | Folds | Median closing cash |');
  console.log('|---:|---|---:|---:|---:|---:|');
  for (const picks of [10, 14, 18]) {
    let baseline = 0;
    for (const [arm, label] of Object.entries({ today: 'Current ask', uncredited: 'Trade without credit', fixed: 'Trade with credit' })) {
      const runs = trials.filter(r => r.picks === picks && r.arm === arm);
      assert.equal(new Set(runs.map(r => r.seed)).size, 40);
      const pulls = runs.reduce((n, r) => n + r.pullWeeksY1, 0);
      const departures = runs.reduce((n, r) => n + r.departuresY1, 0);
      const folds = runs.filter(r => r.foldedY1).length;
      const cash = percentile(runs.map(r => r.closingCashY1), 0.5);
      console.log('| ' + [picks, label, pulls, departures, folds, '$' + cash.toLocaleString('en-US', { maximumFractionDigits: 0 })].join(' | ') + ' |');
      if (arm === 'today') baseline = pulls;
      if (arm === 'fixed' && pulls > baseline) process.exitCode = 1;
    }
  }
}
