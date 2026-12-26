/** Start a feud in pictures (I529): who suits whom, the booker's ideas, the dates and the plot, and the words beside them. */
import { describe, expect, it } from 'vitest';
import { bestAgainst, bookerIdeas, briefNames, dateWord, foeWhy, plotOf, rankLeads, rowOf, spreadDates, type StartLead } from '../src/start-feud';

const lead = (a: string, b: string, x: Partial<StartLead> = {}): StartLead => ({ a, b, heat: 2, end: 8, stars: 3, power: 800, sides: ['face', 'heel'], kind: 'size', fit: 'fair', fits: true, ...x });

describe('Start a feud', () => {
  it('puts the hottest first, and a pair with no date it could be settled on last', () => {
    const xs = rankLeads([lead('A', 'B', { heat: 2.1 }), lead('A', 'C', { heat: 2.8 }), lead('B', 'C', { heat: 3.4, fits: false }), lead('C', 'D', { heat: 2.1, stars: 3.5 })]);
    expect(xs.map((x) => x.a + x.b)).toEqual(['AC', 'CD', 'AB', 'BC']);
  });

  it('orders the same pairs the same way whatever order they come in', () => {
    const xs = [lead('A', 'B'), lead('A', 'C'), lead('B', 'C')];
    expect(rankLeads([...xs].reverse())).toEqual(rankLeads(xs));
  });

  it('gives a wrestler his opponents best first, whichever side of the pair he stands on', () => {
    const xs = rankLeads([lead('A', 'B', { heat: 2.1 }), lead('C', 'A', { heat: 2.8 }), lead('B', 'C', { heat: 3.4 })]);
    expect(bestAgainst(xs, 'A').map((x) => x.id)).toEqual(['C', 'B']);
    expect(bestAgainst(xs, 'Z')).toEqual([]);
  });

  it('has the booker name three pairs with nobody in two of them, a face against a heel, with a story that fits', () => {
    const xs = rankLeads([lead('A', 'B', { heat: 3 }), lead('A', 'C', { heat: 2.9 }), lead('C', 'D', { heat: 2.8, sides: ['heel', 'heel'] }), lead('C', 'E', { heat: 2.7, fit: 'weak', kind: null }),
      lead('D', 'E', { heat: 2.6 }), lead('F', 'G', { heat: 2.5, cooling: true }), lead('C', 'F', { heat: 2.4 }), lead('G', 'H', { heat: 2.3 })]);
    expect(bookerIdeas(xs).map((x) => x.a + x.b)).toEqual(['AB', 'DE', 'CF']);
  });

  it('still names the best pair when none is ideal, and nobody when there is no pair', () => {
    expect(bookerIdeas([lead('C', 'D', { sides: ['heel', 'heel'] }), lead('C', 'E', { sides: ['heel', 'heel'] })]).map((x) => x.a + x.b)).toEqual(['CD']);
    expect(bookerIdeas([])).toEqual([]);
  });

  it('says why each opponent suits him, the crowd first', () => {
    expect(foeWhy(lead('A', 'B', { fit: 'strong', kind: 'oldGuard' }))).toBe('The Old Guard, strong fit');
    expect(foeWhy(lead('A', 'B', { fit: 'weak', kind: null }))).toBe('No story fits them well');
    expect(foeWhy(lead('A', 'B', { sides: ['heel', 'heel'] }))).toBe('Two heels: nobody to cheer');
    expect(foeWhy(lead('A', 'B', { sides: ['face', 'face'], fit: 'strong' }))).toBe('Two faces: nobody to boo');
    expect(foeWhy(lead('A', 'B', { kind: undefined, fit: null }))).toBe('A face against a heel');
    expect(foeWhy(lead('A', 'B', { fits: false }))).toBe('No big show left for them');
    expect(foeWhy(lead('A', 'B', { cooling: true }))).toBe('They\'ve just finished one');
  });

  it('keeps a first name where two share a surname, and no nickname either way', () => {
    const names = briefNames([['A', '"Mad Dog" Otto Wade'], ['B', 'Sam Wade'], ['C', 'The Iron Cobra'], ['D', 'Count Gunther von Brandenhoff']]);
    expect(Object.fromEntries(names)).toEqual({ A: 'Otto Wade', B: 'Sam Wade', C: 'Cobra', D: 'Brandenhoff' });
    expect(briefNames([['A', '"Sweet" Lou']]).get('A')).toBe('Lou');
    const two = briefNames([['A', 'The Iron Cobra'], ['B', 'The Scarlet Cobra'], ['C', 'The Gladiator']]);
    expect([two.get('A'), two.get('B'), two.get('C')]).toEqual(['Iron Cobra', 'Scarlet Cobra', 'Gladiator']);
  });

  it('says when the booker sees nothing between two, whatever the story would be', () => {
    const cool = { a: 'A', b: 'B', heat: 1, end: 8, stars: 3, power: 900, sides: ['face', 'heel'], kind: 'size', fit: 'strong', fits: true } as const;
    expect(foeWhy(cool)).toBe('No spark between them');
    expect(foeWhy({ ...cool, heat: 1.24 })).toBe('No spark between them');
    expect(foeWhy({ ...cool, heat: 1.25 })).toBe('Cut Him Down to Size, strong fit');
    // Nobody to boo is the plainer reason, and comes first.
    expect(foeWhy({ ...cool, sides: ['face', 'face'] })).toBe('Two faces: nobody to boo');
  });
  it('names each date by what choosing it would mean', () => {
    expect(dateWord({ week: 4, ready: false, stale: false }, 8)).toBe('too soon');
    expect(dateWord({ week: 8, ready: true, stale: false }, 8)).toBe('settle it');
    expect(dateWord({ week: 12, ready: true, stale: false }, 8)).toBe('or hold on');
    expect(dateWord({ week: 8, ready: true, stale: false }, 12)).toBe('or go sooner');
    // Past its peak a feud only cools: that's said of the date chosen too, though the heat there can still beat an earlier show's.
    expect(dateWord({ week: 17, ready: true, stale: true }, 8)).toBe('past peak');
    expect(dateWord({ week: 12, ready: true, stale: true }, 12)).toBe('past peak');
  });

  it('says every date it could be settled on, however close, and the others where there\'s room (I541)', () => {
    const x = (wk: number) => wk * 2;
    expect(spreadDates([4, 17, 30, 43], [17], x)).toEqual([4, 17, 30, 43]);
    expect(spreadDates([4, 8, 12, 17, 43], [8, 12, 17], x)).toEqual([8, 12, 17, 43]);
    expect(spreadDates([], [8], x)).toEqual([]);
    // Eleven weeks ahead with March 22 picked, as the live page had it: Feb. 23 and April 26 are still there to press.
    const p = plotOf(Array.from({ length: 17 }, (_, k) => ({ week: k + 1, heatIn: 1 + k / 10 })));
    expect(spreadDates([4, 8, 12, 17], [8, 12, 17], p.x)).toEqual([8, 12, 17]);
  });

  it('lines the dates up under the plot while they fit, and lets them wrap when they don\'t', () => {
    const x = (wk: number) => wk;
    expect(rowOf([0, 30, 60], x)).toBe('');
    expect(rowOf([0, 25, 60], x)).toBe('tight');
    expect(rowOf([0, 14, 60], x)).toBe('plain');
    expect(rowOf([10], x)).toBe('');
  });

  it('plots the weeks on a scale that starts at 1 and always has room for the line', () => {
    const p = plotOf([{ week: 1, heatIn: 1 }, { week: 2, heatIn: 1.5 }, { week: 3, heatIn: 2 }]);
    expect(p.ticks).toEqual([1, 2, 3]);
    expect(p.x(1)).toBe(0);
    expect(p.x(3)).toBe(100);
    expect(p.y(1)).toBe(100);
    expect(p.y(3)).toBe(0);
    expect(p.line).toBe('M0 100 L50 75 L100 50');
    const hot = plotOf([{ week: 1, heatIn: 2 }, { week: 2, heatIn: 4.2 }]);
    expect(hot.ticks).toEqual([1, 2, 3, 4, 5]);
    expect(hot.y(4.2)).toBeGreaterThan(0);
    expect(plotOf([{ week: 5, heatIn: 1 }]).line).toBe('M0 100');
  });
});
