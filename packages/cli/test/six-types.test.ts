import { expect, it } from 'vitest';
import { dealTaste, draftProblem } from '@payoff/engine';
import { dealtType, grades, play, debut } from '../src/ring-talk-look';
import { twinFiles, countTwins, draft, deal, seeds, sumGrades, weights, makeWorld, teams, wins } from '../src/six-types';

it('stratifies by the home crowd before looking at results', () => {
  expect(new Set(seeds).size).toBe(60);
  for (const love of ['talk','wrestling','fight','stars']) {
    expect(seeds.filter(seed => dealTaste(seed, 'T-A').love === love)).toHaveLength(15);
  }
});

it('keeps each grade total and deals at least four kinds in every territory', () => {
  const mixes = new Set<string>();
  for (const seed of seeds.slice(0, 8)) {
    const { pool, original, common } = deal(seed);
    const pounds = weights(pool);
    const found = pool.candidates.map(({ id }) => dealtType(grades(pool.wrestlers[id]!), pounds[id]!));
    expect(new Set(common).size).toBe(4);
    for (const role of common) expect(found.filter(x => x === role).length).toBeGreaterThanOrEqual(3);
    mixes.add([...common].sort().join());
    sumGrades(original).forEach((v, i) => expect(sumGrades(pool)[i]).toBeCloseTo(v, 8));
    for (const { id } of pool.candidates) {
      for (const k of ['physicality','storytelling','persona'] as const) {
        const g = pool.wrestlers[id]!.grades[k];
        expect(g.floor).toBeLessThanOrEqual(g.value);
        expect(g.value).toBeLessThanOrEqual(g.ceiling);
      }
    }
  }
  expect(mixes.size).toBeGreaterThan(1);
}, 30000);

it('signs different legal rosters from one pool and reproduces the unaltered draft', () => {
  const seed = 736, { pool, original } = deal(seed);
  const slates = teams.map(team => {
    const { ids, contracts } = draft(pool, team);
    expect(ids).toHaveLength(14);
    expect(draftProblem(pool, ids, contracts)).toBeNull();
    return ids.join();
  });
  expect(new Set(slates).size).toBe(7);
  const w = makeWorld(original, 'office');
  expect(play(w, 'stock', 0, false, 4)).toEqual(play(debut(seed), 'stock', 0, false, 4));
  expect(play(makeWorld(pool, 'mix'), 'stock', 0.2, false, 4, 'tickets').weeks).toBe(4);
}, 30000);

it('requires a unique highest profit for a win', () => {
  expect(wins([1, 8, 5])).toBe(1);
  expect(wins([8, 8, 4])).toBe(-1);
  expect(wins([-2, -9])).toBe(0);
});

it('allows the same hires when both strategies compete for the same few slots', () => {
  const { pool } = deal(705);
  expect(draft(pool, 'giant').ids).toEqual(draft(pool, 'idol').ids);
});

it('compares all opening candidates once per person under the Q7 rule', () => {
  const { pool } = deal(705);
  const files = twinFiles(pool);
  expect(files).toHaveLength(28);
  const a = files[0]!;
  expect(countTwins([a], [])).toEqual({ local: 0, prior: 0 });
  expect(countTwins([a, { ...a }, { ...a }], [a])).toEqual({ local: 3, prior: 3 });
  expect(countTwins([a, { ...a, surname: 'other', name: 'other', portrait: 'other' }], []).local).toBe(0);
});

it('also tries two of each common type on the same candidates and towns', () => {
  const many = deal(736, 3), few = deal(736, 2);
  expect(few.common).toEqual(many.common);
  expect(few.guest).toEqual(many.guest);
  expect(few.pool.candidates).toEqual(many.pool.candidates);
  expect(few.pool.fingerprint).not.toBe(many.pool.fingerprint);
  sumGrades(few.original).forEach((v, i) => expect(sumGrades(few.pool)[i]).toBeCloseTo(v, 8));
});

it('can reserve a single place for each scarce type while varying the common four', () => {
  for (const seed of [705, 800, 835]) {
    const { pool } = deal(seed, 2, true);
    const pounds = weights(pool);
    const kinds = pool.candidates.map(({ id }) => dealtType(grades(pool.wrestlers[id]!), pounds[id]!));
    expect(new Set(kinds.filter(k => k !== 'none')).size).toBe(6);
  }
});
