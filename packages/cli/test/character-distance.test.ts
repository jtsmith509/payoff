import { expect, it } from 'vitest';
import { encounters, distance, label, countTwins } from '../src/character-distance';

it('keeps unsigned candidates, counts each once and includes the first new woman', () => {
  const { people } = encounters(1, 5);
  expect(people.filter(p => p.week === 0)).toHaveLength(28);
  expect(new Set(people.map(p => p.id)).size).toBe(people.length);
  expect(people.filter(p => p.division === 'women').map(p => p.week)).toEqual([0, 0, 0, 0, 0, 0, 5]);
  expect(people.every(p => p.story && p.portrait && p.grades.length === 3)).toBe(true);
});

it('ignores identifiers and private legal names, and compares visible changes symmetrically', () => {
  const a = encounters(1, 1).people[0]!;
  const b = { ...a, id: 'new', seed: 81, legal: 'Other name' };
  expect(distance(a, b)).toBe(0);
  const other = { ...b, portrait: 'other', style: 'other', hook: 'different', name: 'New billing', surname: 'billing' };
  expect(distance(a, other)).toBeCloseTo(.68);
  expect(distance(a, other)).toBe(distance(other, a));
  expect(label(distance(a, other))).toBe('different');
  expect(distance(a, { ...a, division: 'women' })).toBe(1);
});

it('counts both sides of a local twin once, never counting the same file against itself', () => {
  const p = encounters(1, 1).people[0]!;
  expect(countTwins([p], []).local).toBe(0);
  expect(countTwins([p, { ...p, id: 'second' }, { ...p, id: 'third' }], [p, p])).toMatchObject({ local: 3, prior: 3 });
  expect(countTwins([p], [{ ...p, division: 'women' }])).toMatchObject({ local: 0, prior: 0 });
});

it('keeps punctuation inside the streetcar quotation from swallowing the next job', () => {
  const streetcar = encounters(1, 13).people.filter(p => p.story.startsWith('At home, a penny'));
  expect(streetcar.length).toBeGreaterThan(0);
  for (const p of streetcar) expect(p.origin).toMatch(/Sporting tickets\.”$/);
});
