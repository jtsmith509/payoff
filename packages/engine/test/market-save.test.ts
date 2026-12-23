import { expect, it } from 'vitest';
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
