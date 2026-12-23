import { expect, it } from 'vitest';
import { sha256Hex } from '@payoff/constants';
import { DEFAULT_HOOKS, tick, worldHash, type World } from '../src';
import { readMarketSave, writeMarketSave } from '../src/sim/market-save';
import { c, career } from './market-fixtures';

const run = (w: World) => tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;

it('stores only the changes to the seeded cast and restores every field in order', () => {
  let world = career(15);
  expect(JSON.stringify(writeMarketSave(world, c).outside).length).toBeLessThan(12000);
  for (let week = 0; week <= 104; week++) {
    if ([0, 13, 52, 104].includes(week)) {
      const text = JSON.stringify(writeMarketSave(world, c));
      const restored = readMarketSave(JSON.parse(text), c);
      expect(JSON.stringify(restored) === JSON.stringify(world)).toBe(true);
      expect(JSON.stringify(writeMarketSave(restored, c)) === text).toBe(true);
      expect(worldHash(run(restored))).toBe(worldHash(run(world)));
      if (week === 104) {
        expect(world.outside!.cast.some(p => p.yours)).toBe(true);
        expect(world.pastProspects.length).toBeGreaterThan(0);
        const damaged = JSON.parse(text);
        damaged.identity.seed++;
        expect(() => readMarketSave(damaged, c)).toThrow();
      }
    }
    world = run(world);
  }
}, 90000);

it('leaves the unflagged record alone', () => {
  const w = career(7, false);
  expect(writeMarketSave(w, c)).toBe(w);
  expect(readMarketSave(w, c)).toBe(w);
});

it('loads on a browser whose math differs in the last digit', () => {
  const world = run(career(15));
  const text = JSON.stringify(writeMarketSave(world, c));
  const { log, exp } = Math;
  let restored: World;
  try {
    Math.log = x => log(x) * (1 + Number.EPSILON);
    Math.exp = x => exp(x) * (1 + Number.EPSILON);
    // Its own constants, so the cast is made on this browser instead of taken from the reads above.
    restored = readMarketSave(JSON.parse(text), { ...c });
  } finally {
    Object.assign(Math, { log, exp });
  }
  expect(JSON.stringify(restored) === JSON.stringify(world)).toBe(false);
  let widest = 0;
  const compare = (a: unknown, b: unknown): void => {
    if (typeof a === 'number' && typeof b === 'number') { widest = Math.max(widest, Math.abs(a - b)); return; }
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') { expect(a).toBe(b); return; }
    expect(Object.keys(a)).toEqual(Object.keys(b));
    for (const [key, value] of Object.entries(a)) compare(value, (b as Record<string, unknown>)[key]);
  };
  compare(JSON.parse(JSON.stringify(world)), JSON.parse(JSON.stringify(restored)));
  expect(widest).toBeLessThan(1e-6);
  expect(run(restored).week).toBe(world.week + 1);
});

it('refuses a save with a changed number', () => {
  const save = JSON.parse(JSON.stringify(writeMarketSave(run(career(15)), c)));
  save.promotion.prestige += 0.01;
  expect(() => readMarketSave(save, c)).toThrow('damaged');
});

it('refuses a cast that a different recipe would regenerate', () => {
  const save = JSON.parse(JSON.stringify(writeMarketSave(run(career(15)), c)));
  expect(readMarketSave(save, c).week).toBe(save.week);
  save.outside.seeded[1] += 1;
  save.outside.hash = sha256Hex(JSON.stringify({ ...save, outside: { ...save.outside, hash: '' } }));
  expect(() => readMarketSave(save, c)).toThrow('did not reproduce');
});

it('rebuilds a career’s opening cast once, however many of its saves are read', () => {
  const world = run(career(15)), later = run(world);
  const [first, second] = [world, later].map(w => JSON.stringify(writeMarketSave(w, c))) as [string, string];
  let reads = 0;
  const counted = new Proxy(c, { get(t, k, r) { reads++; return Reflect.get(t, k, r) as unknown; } });
  const opened = readMarketSave(JSON.parse(first), counted);
  const rebuilding = reads;
  expect(rebuilding).toBeGreaterThan(100);
  // Two reads of one save, and one of a later save of the same career. None goes back to the generator.
  const again = readMarketSave(JSON.parse(first), counted);
  expect(JSON.stringify(readMarketSave(JSON.parse(second), counted)) === JSON.stringify(later)).toBe(true);
  expect(reads).toBe(rebuilding);
  // A loaded world is the player's own. Nothing done to it reaches the next one read.
  expect(JSON.stringify(again) === JSON.stringify(opened)).toBe(true);
  for (const p of again.outside!.cast) (p.wrestler.grades.physicality as { value: number }).value = -1;
  expect(JSON.stringify(readMarketSave(JSON.parse(first), counted)) === JSON.stringify(world)).toBe(true);
  // Another territory is another cast.
  readMarketSave(JSON.parse(JSON.stringify(writeMarketSave(career(16), c))), counted);
  expect(reads).toBeGreaterThan(rebuilding);
});

it('regenerates the cast that careers already saved were made with', () => {
  // Every living career leaves out what its seed can make again. If this fails, those saves no longer load:
  // keep the generator's old path for them instead of changing these two values.
  const { seeded } = (writeMarketSave(career(15), c) as unknown as { outside: { seeded: readonly [string, number] } }).outside;
  expect(seeded[0]).toBe('363ba7e16cd831ba5e51f89db9facf8053d75784d803ed7c1266a9d88a2cf49a');
  expect(seeded[1]).toBeCloseTo(533744.457, 1);
});
