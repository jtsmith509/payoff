import { expect, it } from 'vitest';
import { bucket, breakdown, range, roundOrder, summarize, weekWorld } from '../src/week-time';

it('selects all 38 requested weeks and no gaps', () => {
  const groups = Array.from({ length: 208 }, (_, i) => bucket(i + 1));
  expect([0, 1, 2].map(i => groups.filter(b => b === i).length)).toEqual([12, 13, 13]);
  expect([0, 1, 12, 13, 39, 40, 52, 53, 195, 196, 208, 209].map(bucket))
    .toEqual([-1, 0, 0, -1, -1, 1, 1, -1, -1, 2, 2, -1]);
});

it('uses the middle and full range of at least five repeats', () => {
  expect(range([5, 7, 1, 4, 3])).toEqual([4, 1, 7]);
  expect(() => range([1, 2, 3])).toThrow();
});

it('credits time to the sampled leaf and records its immediate caller', () => {
  const nodes = [{ id: 1, name: 'root', children: [2] }, { id: 2, name: 'tick', children: [3] }, { id: 3, name: 'rank' }];
  expect(summarize(nodes, [2, 3, 3])).toEqual({ tick: { root: 1 }, rank: { tick: 2 } });
});

it('charges nested work once and leaves time for the browser', () => {
  expect(breakdown([[1, 9, 'draw'], [2, 3, 'engine'], [4, 6, 'save']], 10)).toEqual({ engine: 1, save: 2, draw: 5, rest: 2 });
});

it('starts the office on the living market with town tastes and the draw for names', () => {
  const w = weekWorld(1);
  expect(w.career).toMatchObject({ market: 'living-v1', draw: 'names-v1' });
  expect(w.townRules).toBe('tastes-v1');
  expect(w.promotion!.roster).toHaveLength(14);
});

it('gives each trial every position in a complete rotation', () => {
  const rows = [0, 1, 2].map(i => roundOrder(['base', 'first', 'second'], i));
  expect(rows).toEqual([
    ['base', 'first', 'second'],
    ['first', 'second', 'base'],
    ['second', 'base', 'first'],
  ]);
  expect(roundOrder(['base', 'first', 'second'], 3)).toEqual(rows[0]);
});
