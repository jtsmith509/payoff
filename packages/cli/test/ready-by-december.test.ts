import { expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { december } from '../src/ready-by-december';

const c = loadPinnedConstants();
it('tracks the November gap through the opening of the Classic', () => {
  const five = december(5, 'road', 'today', c);
  expect(five.ready).toBe(0);
  expect(five.cause).toBe('settled');
  expect(five.gate).toBeGreaterThan(0);
  expect(five.autumn).toBeGreaterThan(five.gate);
  expect(five.saturdays).toBe(4);
  expect(five.stars).toBeGreaterThan(0);
  expect(december(17, 'road', 'today', c).cause).toBe('dropped');
  expect(december(79, 'road', 'today', c).cause).toBe('left');
  expect(december(90, 'road', 'today', c).cause).toBe('idle');
});

it('tries the changes separately, with no extra starts after the deadline', () => {
  const start = december(5, 'road', 'start', c), hold = december(5, 'road', 'hold', c);
  expect(start.advanced).toBeGreaterThanOrEqual(44);
  expect(start.advanced).toBeLessThanOrEqual(47);
  expect(start.held).toBe(false);
  expect(hold.advanced).toBe(0);
  expect(hold.held).toBe(true);
  expect(hold.ready).toBeGreaterThan(0);
  expect(hold.open).toBe(start.open);
});

it('counts available feuds before booking, including more than one', () => {
  const base = december(1, 'career', 'today', c);
  expect(base.ready).toBeGreaterThan(1);
  expect(base.cause).toBeNull();
  expect(base.nights).toBeGreaterThan(50);
  expect(base.repeats).toBeLessThan(base.nights);
});
