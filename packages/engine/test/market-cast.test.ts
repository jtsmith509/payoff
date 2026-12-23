import { expect, it } from 'vitest';
import { divisionOf, RngStream, seedKeyedStream, timeAway, topUp, type OutsideWrestler } from '../src';
import { c, career, draft } from './market-fixtures';

const pool = draft(1);
const one = career(1, true, pool);
const stream = (k: number) => new RngStream(seedKeyedStream(1, 'market', 'trial/' + k));

it('makes 56 men for the four offices, with names nobody shares', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const w = career(seed), cast = w.outside!.cast;
    expect(cast).toHaveLength(56);
    expect(new Set([...Object.values(w.characters), ...cast.map(x => x.character)].map(x => x.name)).size).toBe(Object.keys(w.characters).length + 56);
    expect(new Set([...Object.values(w.wrestlers), ...cast.map(x => x.wrestler)].map(x => x.ringName)).size).toBe(84);
    expect(cast.every(x => x.until >= 3 && x.until <= 52 && divisionOf(x.character) === 'men' && w.contacts.some(k => k.id === x.officeId))).toBe(true);
    expect(cast.some(x => w.wrestlers[x.id] || w.characters[x.id])).toBe(false);
    expect(new Set(cast.map(x => x.id)).size).toBe(56);
    expect(w.outside?.stretch.kind).toBe('ordinary');
  }
});

it('leaves the draft alone and reuses the cast for a rebuild', () => {
  const old = career(1, false, pool);
  expect(one.characters).toEqual(old.characters);
  expect(one.promotion).toEqual(old.promotion);
  expect(one.rng).toEqual(old.rng);
  for (const { id } of pool.candidates) expect(one.wrestlers[id]?.grades).toEqual(old.wrestlers[id]?.grades);
  expect(one.outside).toBeDefined();
  expect(career(1, true, pool).outside).toBe(one.outside);
});

function aged(p: OutsideWrestler, age: number, worn = false) {
  return { ...p, character: { ...p.character, birthWeek: -52 * age },
    wrestler: { ...p.wrestler, starPower: 400, longevity: worn ? 8 : 55 } };
}

it('ages people while away, with retirement for those already near the line', () => {
  let change = 0, retired = 0;
  const cast = one.outside!.cast;
  for (let i = 0; i < 400; i++) {
    const p = cast[i % cast.length]!;
    const after = timeAway(aged(p, 39, i % 20 === 0), 104, c, stream(i));
    expect(timeAway(aged(p, 25), 104, c, stream(i))).not.toBe('retired');
    if (after === 'retired') { retired++; continue; }
    expect(after.wrestler.careerMatches).toBe(p.wrestler.careerMatches + 520);
    change += after.wrestler.grades.physicality.value - p.wrestler.grades.physicality.value;
  }
  expect(retired).toBeGreaterThan(0);
  expect(change).toBeLessThan(0);
});

it('leans up when young and down when old', () => {
  const mean = (age: number) => {
    const p = aged(one.outside!.cast[0]!, age);
    let total = 0;
    for (let i = 0; i < 2000; i++) {
      const next = timeAway(p, 1, c, stream(i));
      if (next === 'retired') throw Error('unexpected retirement');
      total += next.wrestler.starPower;
    }
    return total / 2000;
  };
  expect(mean(25)).toBeGreaterThan(415);
  expect(mean(40)).toBeLessThan(375);
});

it('keeps the cast near 56', () => {
  const cast = one.outside!.cast;
  const add = topUp(cast.slice(0, 40), 1, 13, one.nextCharacterSeq, one.contacts, new Set(), new Set());
  expect(add.cast).toHaveLength(56);
  expect(add.cast.slice(40).every(x => x.until >= 21 && x.until <= 38 && x.wrestler.starPower === 0)).toBe(true);
  const many = [...cast, ...career(2).outside!.cast.slice(0, 19)].map((p, i) => ({ ...p, id: 'W' + i, wrestler: { ...p.wrestler, starPower: 74 - i } }));
  const cut = topUp(many, 1, 13, 90, one.contacts, new Set(), new Set());
  expect(cut.cast).toHaveLength(70);
  expect(cut.dropped.map(x => x.wrestler.starPower).sort()).toEqual([0, 1, 2, 3, 4]);
});

it('brings back four weeks of outside work without a local promo streak or a stale swing', () => {
  const p = aged(one.outside!.cast[0]!, 25);
  const traveler = { ...p, wrestler: { ...p.wrestler, recentNights: [3, 1, 0, 1], selfPromos: 5,
    crowd: { run: 2, badLosses: 0, lastWeek: 0, recent: [200, 220, 300] } } };
  const back = timeAway(traveler, 12, c, stream(10));
  if (back === 'retired') throw Error('unexpected retirement');
  expect(back.wrestler.recentNights).toEqual([5, 5, 5, 5]);
  expect(back.wrestler.selfPromos).toBeUndefined();
  expect(back.wrestler.crowd?.recent).toEqual([]);
  expect(back.wrestler.crowd?.lastWeek).toBe(0);
  expect(back.wrestler.careerMatches).toBe(p.wrestler.careerMatches + 60);
});
