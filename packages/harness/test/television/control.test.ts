import { it, expect } from 'vitest';
import { observer } from '../../src/television/observe';
import { history } from '../../src/television/history';
it('matches the edited broadcast and market card while taking the original time slot without a counter', async () => {
  const run = await observer();
  const a = run('earlier'),
    b = run('original');
  expect(b[0]!.answers.broadcast).toEqual(a[0]!.answers.broadcast);
  expect(b[0]!.trace.counter).toBeUndefined();
  expect(b[6]!.trace.market?.card).toEqual(a[6]!.trace.market?.card);
  expect(b[6]!.before.tv!.network!.slot.teach).toBe(0.6);
  expect(history(b)[6]!.market?.attendance).toBe(1188);
}, 15000);
it('refuses actual observation losses while the untouched simulation still agrees', async () => {
  const run = await observer();
  expect(() => history(run('decline', 'quiet'))).toThrow(/station check/);
  expect(() => history(run('empty', 'charge'))).toThrow(/charge/);
  expect(() => history(run('fee', 'face'))).toThrow(/exposure/);
}, 15000);
