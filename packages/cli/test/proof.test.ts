import { expect, it } from 'vitest';
import { compare, wording, roadFact, statesEscapes, type Reading } from '../src/proof';

it('hides the cast, place and figures but keeps the result', () => {
  const a = wording('"Mean" Gus Farrell beat Farrell in Port Quinlan before 4,000.', ['"Mean" Gus Farrell', 'Farrell'], ['Port Quinlan']);
  const b = wording('Red Smith beat Smith in Lakeshore before 11.', ['Red Smith', 'Smith'], ['Lakeshore']);
  expect(a).toBe(b);
  expect(a).not.toBe(b.replace('beat', 'lost to'));
});

it('counts a return eight weeks later, without charging two lines on the same card or another career', () => {
  const row = (seed: number, week: number): Reading => ({ seed, week, text: 'Here', key: 'here', kind: 'Lead' });
  const s = compare([row(1, 1), row(1, 1), row(1, 9), row(1, 18), row(2, 18)], 2);
  expect([s.eight, s.year, s.shared]).toEqual([1, 2, 1]);
});

it('rejects a sold-out story if even one seat is empty and checks the finish separately', () => {
  const fact = { fact: 'sold', finish: 'clean' } as const;
  const match = { finish: 'clean', attendance: 4000, capacity: 4000, highest: true, best: false, main: false, previous: [] };
  expect(roadFact(fact, match)).toBe(true);
  expect(roadFact(fact, { ...match, attendance: 3999 })).toBe(false);
  expect(roadFact(fact, { ...match, finish: 'dirty' })).toBe(false);
});

it('checks only escapes the reason actually mentions after the proposed winner changes', () => {
  expect(statesEscapes('build_turn', 1)).toBe(false);
  expect(statesEscapes('build_turn', 2)).toBe(true);
  expect(statesEscapes('settle_payback', 1)).toBe(true);
  expect(statesEscapes('over_again', 2)).toBe(false);
});
