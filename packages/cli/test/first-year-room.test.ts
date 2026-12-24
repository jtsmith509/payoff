import { expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, tick, worldHash } from '@payoff/engine';
import { airOpening } from '../src/air-harness';
import { adjust, career, story } from '../src/first-year-room';

const c = loadPinnedConstants(), w = airOpening(7, c);

it('changes one starting property and stops after week one', () => {
  const before = worldHash(w), young = adjust(w, 'age3'), cooler = adjust(w, 'town10');
  expect(young.promotion).toBe(w.promotion);
  expect(young.wrestlers).toBe(w.wrestlers);
  for (const id of w.promotion!.roster) expect(young.characters[id]!.birthWeek).toBe(Math.min(-18 * 52, w.characters[id]!.birthWeek + 156));
  expect(cooler.towns.map(t => t.popularity)).toEqual(w.towns.map(t => t.popularity - 10));
  expect(cooler.characters).toBe(w.characters);
  expect(w.promotion!.prestige).toBe(0);
  for (const size of ['prestige5', 'prestige10'] as const) expect(worldHash(adjust(w, size))).toBe(before);
  const first = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
  expect(first.promotion!.prestige).toBeGreaterThan(0);
  expect(adjust(first, 'earned50').promotion!.prestige).toBe(first.promotion!.prestige / 2);
  expect(adjust(first, 'earned100').promotion!.prestige).toBe(0);
  expect(adjust(first, 'town10')).toBe(first);
  const second = tick(first, { constants: c, hooks: DEFAULT_HOOKS }).world;
  expect(adjust(second, 'earned100')).toBe(second);
  expect(worldHash(w)).toBe(before);
});

it('counts actual seats, includes each night once and keeps the controls paired', () => {
  const a = career(7, c, 'promotion', 'today', 52);
  expect(a.y1).toEqual(Object.values(a.towns).reduce<number[]>((all, t) => all.map((x, i) => x + t[i]!), [0, 0, 0, 0]));
  expect(a.y1[1]).toBeGreaterThan(a.y1[0]!);
  expect(a.y1[2]).toBeGreaterThan(52);
  expect(a.hash).toBe(career(7, c, 'promotion', 'prestige5', 52).hash);
});

it('applies the change before the story takes over', () => {
  const a = story(7, c, 'road', 'today');
  expect(a.open).toBeTruthy();
  expect(story(7, c, 'road', 'town10').open).not.toBe(a.open);
  expect(story(7, c, 'road', 'prestige10')).toEqual({ ...a, arm: 'prestige10' });
});
