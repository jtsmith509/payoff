/** A new game's bars under the finishes rules (D207): `barsOf` lays each scenario's `withFinishes` on today's bars. */
import { describe, expect, it } from 'vitest';
import { FIRST_CHAMPION, ROAD_TO_DECEMBER, barsOf } from '../src';

const NEW_GAME = { halls: true, admission: true } as const;

describe('barsOf under the finishes rules', () => {
  it('takes Road to December\'s retuned bars, and today\'s without the rules', () => {
    expect(barsOf(ROAD_TO_DECEMBER, NEW_GAME).houseShare).toBe(0.85);
    expect(barsOf(ROAD_TO_DECEMBER, { ...NEW_GAME, finishes: { version: 1 } }).houseShare).toBe(1);
    expect(barsOf(ROAD_TO_DECEMBER, { ...NEW_GAME, finishes: { version: 1 } }).blowoffStars).toBe(4);
  });

  it('asks First Champion\'s defense for 3.25★ under the rules, 3★ without', () => {
    expect(barsOf(FIRST_CHAMPION, NEW_GAME).defenseStars).toBe(3);
    expect(barsOf(FIRST_CHAMPION, { ...NEW_GAME, finishes: { version: 1 } }).defenseStars).toBe(3.25);
  });
});
