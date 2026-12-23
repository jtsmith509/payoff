import { expect, it } from 'vitest';
import { DEFAULT_HOOKS, tick } from '../src/index';
import { C, airCareer, playTo } from './air-career';

// These four offices used to cut one of the two named on the air in week seven.
it.each([4, 9, 11, 18])('keeps both wrestlers through the Saturday it sold in territory %i', (seed) => {
  const eve = playTo(airCareer(seed), 7);
  const sold = eve.tv?.waiting?.find((w) => w.kind === 'sold' && w.week === 8);
  expect(sold).toBeDefined();
  const next = tick(eve, { constants: C, hooks: DEFAULT_HOOKS });
  expect(next.world.promotion!.roster).toEqual(expect.arrayContaining([...sold!.pair]));
});
