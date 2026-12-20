import { it, expect } from 'vitest';
import { observer } from '../../src/special/observe';
import { history } from '../../src/special/history';
it('carries revisions through cancellation and distinguishes zero from an unobserved loss', async () => {
  const run = await observer(),
    end = history(run('cancel')).at(-1)!;
  expect(end.budget).toMatchObject({ paid: 380000, returned: 52500, net: 327500, effect: 245000 });
  expect(end.shows.at(-1)).toMatchObject({ cancelled: true, prepaid: 245000, posts: [], net: null });
  expect(history(run('unfunded')).at(-1)!.shows.at(-1)!.prepaid).toBe(0);
  expect(() => history(run('unfunded', 'prepaid'))).toThrow('prepaid');
}, 30000);
it('keeps a rounded cut with no posting and rejects an omitted offsetting credit', async () => {
  const run = await observer();
  expect(history(run('rounding')).at(-1)!.budget.revision).toMatchObject({ paid: 0, refund: 0, posts: [] });
  expect(() => history(run('wash', 'refund'))).toThrow('posting stream');
}, 25000);
it('distinguishes an excluded refund from a missing check and accounts for replacement pay', async () => {
  const run = await observer();
  expect(() => history(run('decline', 'exit'))).toThrow('exit review');
  const f = history(run('replace'))[0]!;
  expect(f.allowance.moves.map((x) => x.delta)).toEqual([500000, -500000]);
  expect(f.dues.some((d) => d.party === 'C0011')).toBe(true);
  expect(f.dues.some((d) => d.party === 'C0004')).toBe(false);
});
it('binds the first meeting, request, terms, actual match and fee to the right date', async () => {
  const run = await observer(),
    r = history(run('permission'));
  expect(r[4]!.visit!.answer).toMatchObject({
    local: 'C0015',
    first: r[2]!.visit!.matches[0]!.id,
    agreed: true,
    delivered: false,
  });
  expect(r[4]!.visit!.fee).toMatchObject({ bonus: 50000, total: 75000 });
  expect(r[5]!.visit).toMatchObject({ fee: null, departed: true });
  expect(() => history(run('permission', 'meeting'))).toThrow('manager basis');
  const bad = run('permission');
  bad[4]!.trace.ask!.first!.stars = 2;
  expect(() => history(bad)).toThrow('manager basis');
}, 20000);
it('records four negative payment checks and one fee for a five-night loop', async () => {
  const run = await observer(),
    v = history(run('road'))[0]!.visit!;
  expect(v.matches).toHaveLength(5);
  expect(v.fee?.total).toBe(140000);
  expect(() => history(run('road', 'skipped'))).toThrow('fee checks');
  expect(() => history(run('road', 'fee'))).toThrow('fee basis');
});
