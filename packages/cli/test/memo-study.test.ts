import { expect, it } from 'vitest';
import { career, classify, gaps, selectMemo, rank, returns, flags, type Night } from '../src/memo-study';

const night = (week: number, paid = 100, town = 'Cedar Falls'): Night => ({
  week, town, day: 'Mon', loop: true, paid, seats: 300, price: 150, gate: paid * 150,
  rent: 6000, payoffs: 3000, net: 0, checks: [],
});

it('uses a strict third, gate alone against payoffs plus rent and a full eight-week window', () => {
  const rows = Array.from({ length: 7 }, (_, i) => night(i + 1, 107 - i));
  const alerts = classify([...rows, night(8, 100), night(9, 100), night(10, 60), night(11, 59)]);
  expect(alerts[6]!.low).toBeNull();
  expect(alerts[7]!.low).toBeCloseTo(1 / 101);
  expect(alerts[8]!.low).toBeNull();
  expect(alerts[7]!.thin).toBe(false);
  expect(alerts[9]!.thin).toBe(true);
  expect(alerts[9]!.loss).toBe(0);
  expect(alerts[10]!.loss).toBe(150);
});

it('keeps town histories separate, records the first crossing per wrestler and never divides by zero', () => {
  const rows = Array.from({ length: 7 }, (_, i) => night(i + 1));
  const paid = (week: number, amount: number) => ({ ...night(week, 40, 'Fairview'), checks: [
    { id: 'a', amount, guarantee: 1000 }, { id: 'b', amount: 2222, guarantee: 0 },
  ] });
  const alerts = classify([...rows, paid(8, 1000), paid(9, 1100), paid(10, 1800), paid(11, 2000)]);
  expect(alerts[7]!.low).toBeNull();
  expect(alerts.slice(7).map(a => a.first)).toEqual([[], [1], [1.25, 1.5], []]);
});

it('counts leading and trailing silence, then chooses only one warning for a week', () => {
  expect(gaps([4, 9], 15)).toBe(6);
  expect(gaps([], 52)).toBe(52);
  expect(gaps([1, 3, 10], 11)).toBe(6);
  const candidates = classify([night(1, 20), night(1, 10, 'Fairview')]);
  expect(rank(candidates)?.town).toBe('Fairview');
});

it('replays actual office tickets one step higher and releases the leading eligible name in week ten', () => {
  const base = career(23, 'office', [], 10);
  const high = career(23, 'high', base.prices, 10);
  expect(base.nights.length).toBeGreaterThan(40);
  expect(high.nights.every(n => n.price === base.prices[n.week - 1]![n.loop ? 0 : 1] + 25)).toBe(true);
  const cut = career(23, 'release', [], 10);
  expect(cut.nights.filter(n => n.week < 10)).toEqual(base.nights.filter(n => n.week < 10));
  expect(cut.released).toBeTruthy();
}, 30000);

it('uses the next four local visits, including a good return, with no skipping past a price change', () => {
  const rows = [night(1, 50), night(1, 155, 'Fairview'), night(2, 200), night(3, 55), night(4), night(5), night(6, 25)];
  const seq = returns(classify(rows), 'office');
  expect(seq[0]!.future).toBe(1);
  expect(seq[1]!.future).toBeNull();
  expect(seq[3]!.future).toBeNull();
  rows[2]!.price += 25;
  expect(returns(classify(rows), 'high')[0]!.future).toBeNull();
  const release = Array.from({ length: 8 }, (_, i) => night(i + 6, 33));
  expect(returns(classify(release), 'release')[0]!.future).toBeNull();
});

it('does not treat a result showing a net loss as the gate less rent and payoffs', () => {
  const [loss, net] = classify([{ ...night(1, 45), net: 100 }, { ...night(2, 110), net: -100 }]);
  expect(flags(loss!, [1 / 3, 0, 0, 1])).toEqual(['loss', 'thin']);
  expect(flags(net!, [1 / 3, 0, 0, 1])).toEqual([]);
});

it('waits for a run of poor local visits and gives a gate shortfall priority in a collision', () => {
  const visits = returns(classify([night(1, 80), night(2, 90), night(3, 95), night(3, 35, 'Fairview')]), 'office');
  expect(selectMemo(visits.slice(0, 1))).toBeUndefined();
  expect(selectMemo(visits.slice(1, 2))).toBeUndefined();
  expect(selectMemo(visits.slice(2, 3))?.town).toBe('Cedar Falls');
  expect(selectMemo(visits.slice(2))?.town).toBe('Fairview');
  expect(visits[2]!.prior).toBe(2);
  expect(visits[3]!.prior).toBe(0);
});
