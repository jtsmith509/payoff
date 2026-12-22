import { expect, it } from 'vitest';
import { DEFAULT_HOOKS, tick, worldHash } from '@payoff/engine';
import { loadPinnedConstants } from '@payoff/constants';
import { sandbox as samenessSandbox } from '../src/sameness-harness';
import { observe, sandbox, share, sizeOpening, sweep } from '../src/engine-audit';

it('reports overlapping marginal shares and distinguishes a fixed input from zero association', () => {
  expect(share(['a', 'a', 'b', 'b'], [1, 3, 1, 3])).toBe(0);
  expect(share([0, 0, 1, 1], [1, 1, 3, 3])).toBe(1);
  expect(share([0, 0, 1, 1], [0, 1, 1, 2])).toBeCloseTo(0.5);
  expect(share([1, 1], [1, 2])).toBeNull();
  expect(share([1, 2], [2, 2])).toBeNull();
  const tail = Array.from({ length: 10 }, (_, k) => k).concat(Array(190).fill(10));
  expect(share(tail, tail.map(v => Number(v === 10)))).toBeCloseTo(1);
});

it('observes a real draft without advancing any draws and replays one week in isolation', () => {
  const constants = loadPinnedConstants();
  let w = sandbox(3);
  expect(w.starPowerRules).toBe('walk-v1');
  expect(worldHash(w)).toBe(worldHash(samenessSandbox(3, true, constants)));
  for (let week = 1; week <= 20; week++) {
    const seen = observe(w);
    expect(seen.result.summary.reactions).toHaveLength(2 * seen.matches.length);
    expect(worldHash(seen.result.world)).toBe(worldHash(tick(w, { constants, hooks: DEFAULT_HOOKS }).world));
    if (seen.result.summary.cards.big === undefined && week > 3) {
      const original = worldHash(w);
      const rows = sweep(w, seen);
      expect(worldHash(w)).toBe(original);
      expect(rows.find(r => r.id === 'p.exponent' && r.level === '8')!.stars).toBeGreaterThan(0);
      expect(rows.find(r => r.id === 'b.winner')!.sp).not.toBe(0);
      expect(rows.find(r => r.id === 'o.price' && r.level === '400')!.stars).toBe(0);
      const change = (id: string, level: string) => rows.find(r => r.id === id && r.level === level)!;
      expect(change('fit.power+aerial.6', 'power').stars).toBe(0);
      expect(change('fit.power+aerial.14', 'power').stars).toBeGreaterThan(0);
      expect(change('p.townBeats', '1').exponent).toBeCloseTo(-0.15);
      expect(change('p.townBeats+promo', '1').exponent).toBe(0);
      expect(change('b.minutes', '60').gate).toBe(0);
      const better = change('n.stars', '0.5');
      expect(better.stars).toBeGreaterThan(0);
      expect(better.gate).toBe(0);
      expect(better.sp).toBeGreaterThan(0);
      expect(better.otherSP).toBeGreaterThanOrEqual(0);
      expect(change('w.mark', 'cold').stars).toBe(0);
      return;
    }
    w = seen.result.world;
  }
  throw Error('no road week');
});

it('separates the weight class boundary from the forty-pound gap on a new Size program', () => {
  const light = sizeOpening(199, 200);
  const level = sizeOpening(200, 200);
  expect(light.fit).toBe('strong');
  expect(level.fit).toBe('weak');
  expect(light.heat).toBeGreaterThan(level.heat);
  expect(sizeOpening(200, 239).fit).toBe('weak');
  expect(sizeOpening(200, 240).fit).toBe('strong');
  expect(sizeOpening(150, 189, true).fit).toBe('weak');
  expect(sizeOpening(150, 190, true).fit).toBe('strong');
});
