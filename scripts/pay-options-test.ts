// pnpm exec tsx scripts/pay-options-test.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { toCents } from '../packages/engine/src/index';
import { openingSeed } from '../packages/cli/src/opening-pay-harness';
import { loadPinnedConstants } from '../packages/constants/src/index';
import { price, studySeed } from './pay-options-study';

test('only the first term changes, and an exchange breaks even on $10,000 of gates worked', () => {
  const ask = { guarantee: toCents(200), points: 4 };
  const past = (starPower: number) => ({ guarantee: toCents(starPower), points: starPower / 50 });
  const term = (u: number, age: number, direct = true) => ({ ask, age, u, direct, starPower: 200, past });
  assert.deepEqual(price('today', term(0, 21)), ask);
  assert.deepEqual(price('earlier', term(0, 29)), past(150));
  assert.deepEqual(price('earlier', term(0, 35)), past(250));
  assert.deepEqual(price('earlier', term(0, 30)), ask);
  assert.deepEqual(price('earlier', term(2 / 3, 35)), ask);
  assert.deepEqual(price('offset', term(0, 31)), { guarantee: toCents(150), points: 4 });
  assert.deepEqual(price('exchange', term(0, 31)), { guarantee: toCents(150), points: 4.5 });
  assert.deepEqual(price('exchange', term(1 / 3, 31)), ask);
  assert.deepEqual(price('exchange', term(2 / 3, 31)), { guarantee: toCents(250), points: 3.5 });
  assert.deepEqual(price('exchange', term(0.9, 31, false)), { guarantee: toCents(250), points: 3.8 });
  const floor = { guarantee: toCents(15), points: 1 };
  assert.deepEqual(price('exchange', { ...term(0, 31), ask: floor }), floor);
});

test('pair six legal drafts with the original harness and judge the story on time', () => {
  const cases = studySeed(1);
  assert.equal(cases.length, 28);
  const control = openingSeed(1, 1, loadPinnedConstants());
  for (const { run, wrestlers } of cases) {
    assert.equal(run.weeks, 52);
    assert.equal(run.reloadDifferences, 0);
    assert.equal(run.openingWeeklyPayroll, wrestlers.reduce((s, x) => s + x.guarantee, 0));
    assert.ok(run.pullWeeksY1 >= run.peoplePulledY1);
    assert.ok(run.pullWeeksY1 === 0 ? run.pullPointsY1 === 0 : run.pullPointsY1 > 0);
    if (run.world === 'channel6') {
      assert.equal(run.verdictWeek, 38);
      assert.equal(run.won, run.cashMet && run.tvMet && run.houseMet);
      continue;
    }
    const pair = control.find(x => x.run.world === run.world && x.run.rosterSize === run.rosterSize)!;
    assert.deepEqual(wrestlers.map(x => x.id), pair.wrestlers.map(x => x.id));
    if (run.world === 'promotion') assert.ok(run.peakPoints! <= 75);
    if (run.rule !== 'today') continue;
    for (const k of ['openingWeeklyPayroll', 'closingCashY1', 'lowestCashY1', 'renewalsY1', 'raisesY1',
      'departuresY1', 'payoffsY1', 'guaranteesY1', 'releasesY1'] as const) assert.equal(run[k], pair.run[k], k);
    assert.ok(wrestlers.every(x => x.guarantee === x.ask && x.points === x.askPoints && !x.openingCostDifference));
  }
});
