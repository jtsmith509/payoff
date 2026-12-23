import { expect, it } from 'vitest';
import { compare, printedIdea, readerWeeks, wording, roadFact, statesEscapes, type Reading } from '../src/proof';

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

it('reads the weekly wording after the decision, including the career and shared surnames', () => {
  const why = { winner: 'a', loser: 'b', code: 'over_better' } as const;
  const idea = { job: 'over', finish: 'clean', minutes: 12, winner: 'a', why } as const;
  const read = (seed: number, week: number, other = 'Blue Banks') => printedIdea(idea, ['Red Sutter', other],
    id => id === 'a' ? 'Red Sutter' : other, () => ({ he: 'he', him: 'him', his: 'his', himself: 'himself', He: 'He', His: 'His' }), seed, week);
  expect(read(1, 1)).toEqual({ line: 'Red Sutter wins clean · 12 min', reason: "Sutter goes over clean. I'd bring Sutter along." });
  expect(read(1, 2).reason).not.toEqual(read(1, 1).reason);
  expect(read(2, 1).reason).toEqual(read(1, 2).reason);
  expect(read(1, 1, 'Blue Sutter').reason).toContain('Red Sutter');
  expect(() => read(1, 0)).toThrow(/week/);
});

it('counts returning weeks once and keeps the optional reading path separate', () => {
  const row = (week: number, text: string, more = false): Reading => ({ seed: 3, week, key: 'same', kind: 'Reason', text, more });
  const rows = [row(1, 'A'), row(1, 'A'), row(2, 'A', true), row(3, 'A', true), row(9, 'B'), row(9, 'B'), row(10, 'A')];
  expect(readerWeeks(rows)).toEqual({ first: { shown: 3, exact: 0, wording: 2 }, more: { shown: 2, exact: 1, wording: 1 } });
});

it('leaves a redundant reason off the card even when the decision is printed', () => {
  const why = { winner: 'a', loser: 'b', code: 'build_protect' } as const;
  const idea = { job: 'build', finish: 'dq', minutes: 15, winner: 'a', why } as const;
  expect(printedIdea(idea, ['a', 'b'], id => id, () => { throw Error('unused reason'); }, 2, 4))
    .toEqual({ line: 'a by DQ · 15 min', reason: null });
});
