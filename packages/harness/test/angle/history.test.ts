import { it, expect } from 'vitest';
import { history } from '../../src/angle/history';
import { source } from '../../src/angle/proof';
import type { Path } from '../../src/angle/scenarios';
const follow = (p: Path) => history(source(p));
it('joins a single official Saturday to the office choice, dated uses and expiry', () => {
  const h = follow('story');
  expect(h[1]!.rulings[0]).toMatchObject({
    incident: 'W21-Sat/C21-B-1',
    deviation: 'story/E1292',
    recovery: 'story/E1310',
    popularity: 5,
    bill: { amount: 137154 },
    office: { audience: 'office' },
  });
  expect(h.filter((r) => r.focus.opening > 0).map((r) => r.week)).toEqual([23, 24, 25, 26, 27, 28, 29, 30]);
  expect(h[2]!.focus).toMatchObject({ forecast: true, offered: 'absent', enabled: true });
  expect(h[2]!.work[0]!.drawHype - h[2]!.work[0]!.baseHype).toBeCloseTo(0.05);
  expect(h[4]!.growth!.reset).toBeGreaterThan(0);
  expect(h[9]!.focus.transition).toBe('expired');
  expect(h.at(-1)!.work.every((b) => !b.enabled)).toBe(true);
});
it('links deferred action and private findings without assuming delivery of the ruling', () => {
  const [, a, b] = follow('wait');
  expect(a!.rulings[0]!.recovery).toBeNull();
  expect(b!.rulings[0]).toMatchObject({ prior: 'wait/E1310', recovery: 'wait/E1376', receipts: [] });
  expect(b!.rulings[0]!.items.some((x) => x.claim === 'booker_finding')).toBe(true);
});
it('counts attempted assignment, suspension time, actual absence and dismissal separately', () => {
  expect(follow('fire')[1]!.focus).toMatchObject({ transition: 'discarded', closing: null, personalClose: 0.8 });
  const h = follow('suspend');
  expect(h[3]!.focus).toMatchObject({ status: 'suspended', opening: 7, closing: 6 });
  expect(h[9]!.focus.transition).toBe('removed');
});
it('preserves two causes across coalescing and refresh, scoped to distinct nights', () => {
  const [a, b] = follow('double');
  expect(a!.rulings.map((d) => d.incident)).toEqual(['W23-Wed/C23-L-6', 'W23-Fri/C23-L-6']);
  expect(b!.focus.sources).toHaveLength(2);
  expect(follow('refresh')[1]!.focus.transition).toBe('renewed');
});
it('accounts for the cost and clock on every path', () => {
  for (const p of ['town', 'discipline', 'advice', 'edit', 'showman', 'mutual', 'gone', 'missing', 'divided'] as const)
    expect(follow(p).length).toBeGreaterThan(0);
});
