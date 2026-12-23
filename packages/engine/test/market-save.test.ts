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
    restored = readMarketSave(JSON.parse(text), c);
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
