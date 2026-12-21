import { describe, expect, it } from 'vitest';
import { routeRows, wonThrough } from '../src/verdict-rows';

// Verdicts in the stored shape, as saves made before this release hold them: the roles come from the goal ids alone.
const goal = (id: string, met: boolean) => ({ id, label: `${id} goal`, met, detail: `${id} detail` }) as const;
const verdict = (won: boolean, goals: ReadonlyArray<ReturnType<typeof goal>>) => ({ finished: true, won, goals }) as never;

describe('a win leads with its route', () => {
  it('Three Saturdays won through the town alone: the other routes are another route, not a miss', () => {
    const r = routeRows(verdict(true, [goal('money', false), goal('star', false), goal('town', true)]), ['money', 'star', 'town']);
    expect(r.won.map((x) => x.id)).toEqual(['town']);
    expect(r.common).toEqual([]);
    expect(r.rows.map((x) => [x.goal.id, x.role])).toEqual([['money', 'other'], ['star', 'other'], ['town', 'won']]);
  });

  it('Three Saturdays lost: every route is missed', () => {
    const r = routeRows(verdict(false, [goal('money', false), goal('star', false), goal('town', false)]), ['money', 'star', 'town']);
    expect(r.won).toEqual([]);
    expect(r.rows.every((x) => x.role === 'missed')).toBe(true);
  });

  it('Bids won through the market with the floor met: the floor stands apart', () => {
    const r = routeRows(verdict(true, [goal('house', true), goal('money', false), goal('face', false), goal('market', true)]), ['money', 'face', 'market'], ['house']);
    expect(r.common.map((x) => [x.id, x.met])).toEqual([['house', true]]);
    expect(r.won.map((x) => x.id)).toEqual(['market']);
    expect(r.rows.map((x) => [x.goal.id, x.role])).toEqual([['money', 'other'], ['face', 'other'], ['market', 'won']]);
    expect(r.rows.some((x) => x.goal.id === 'house')).toBe(false);
  });

  it('Bids lost on the floor: a reached target still has a check, without a winning route', () => {
    const r = routeRows(verdict(false, [goal('house', false), goal('money', true), goal('face', false), goal('market', false)]), ['money', 'face', 'market'], ['house']);
    expect(r.common[0]!.met).toBe(false);
    expect(r.won).toEqual([]);
    expect(r.rows.map((x) => x.role)).toEqual(['met', 'missed', 'missed']);
  });

  it('a judge that gates each Bids result can still show which targets were reached', () => {
    const r = routeRows(verdict(false, [goal('house', false), goal('money', false), goal('face', false), goal('market', false)]),
      ['money', 'face', 'market'], ['house'], ['money', 'market']);
    expect(r.won).toEqual([]);
    expect(r.rows.map((x) => x.role)).toEqual(['met', 'missed', 'met']);
  });

  it('names the routes a win came through', () => {
    expect(wonThrough(['Millbrook'])).toBe('Won through Millbrook');
    expect(wonThrough(['the money', 'Millbrook'])).toBe('Won through the money and Millbrook');
    expect(wonThrough(['the money', 'a local star', 'Millbrook'])).toBe('Won through the money, a local star and Millbrook');
  });
});
