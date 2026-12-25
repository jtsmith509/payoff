/** The draft says a loss at first is normal (I517). These are the careers it speaks for, left to the booker. */
import { expect, it } from 'vitest';
import { DEFAULT_HOOKS, tick } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';
import { PROMOTION, NEW_GAME } from '../src/scenarios';

it('a new promotion loses money through its first month and most have stopped by spring', () => {
  const C = loadPinnedConstants();
  const nets = [1, 2, 3, 4, 5].map((seed) => {
    let w = PROMOTION.start(seed, C, undefined, { ...NEW_GAME, economy: { version: 2 }, tvOffers: true, style: { featureStyle: 'balanced', rosterStyle: 'mixed' }, premises: 2, presence: true, townMemory: true, styleFit: true, settledMemory: true } as never).world;
    const cash = [w.promotion!.cash as number];
    while (cash.length <= 26) { w = tick(w, { constants: C, hooks: DEFAULT_HOOKS } as never).world; cash.push(w.promotion!.cash as number); }
    return { month: cash[4]! - cash[0]!, spring: cash[26]! - cash[13]!, low: Math.min(...cash) };
  });
  expect(nets.every((n) => n.month < 0), JSON.stringify(nets)).toBe(true);
  expect(nets.filter((n) => n.spring > 0).length, JSON.stringify(nets)).toBeGreaterThanOrEqual(3);
  expect(nets.every((n) => n.low > 0), JSON.stringify(nets)).toBe(true);
}, 60_000);
