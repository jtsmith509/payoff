import { expect, it } from 'vitest';
import { matchChoices, type MatchOption } from '../src/match-wall';
import { heatWords } from '../src/pair-heat';

const match = (n: number, extras: Partial<MatchOption> = {}): MatchOption => ({
  a: 'A', b: String(n), names: 'A ' + n, score: 4 - n / 100, minutes: 16, warning: null,
  prog: false, canEnd: false, hf: { now: 0, after: n / 10 }, ...extras,
});
const list = Array.from({ length: 30 }, (_, i) => match(i));
const view = (rows: MatchOption[], opts = {}) => matchChoices(rows, { hide: false, champion: false, feuds: false, heat: false, ...opts });

it('opens on the booked pair, first due plan, booker or first tile, in that order', () => {
  const items = [match(0), match(1, { pick: 'Stan' }), match(2, { plan: { rank: 0, label: 'Due' } }),
    match(3, { booked: true }), match(4, { plan: { rank: 1, label: 'Next' } })];
  expect(view(items).first?.b).toBe('3');
  expect(view(items.filter(r => !r.booked)).first?.b).toBe('2');
  expect(view(items.slice(0, 2)).first?.b).toBe('1');
  expect(view(items.slice(0, 1)).first?.b).toBe('0');
});

it('retains 25 plus every feud, puts tags first and ranks heat by the forecast', () => {
  const last = match(32, { prog: true, canEnd: true, pick: 'Stan', plan: { rank: 0, label: 'Due' }, hottest: true });
  const choices = view([...list, last]);
  expect(choices.rows).toHaveLength(26);
  expect(choices.rows.slice(0, 3).map(r => r.b)).toEqual(['0', '32', '1']);
  expect(choices.tags(last)).toEqual(['Due', 'Stan’s pick', 'Can end tonight', 'Hottest feud']);
  expect(view([...list, last], { heat: true }).rows[0]).toBe(last);
  expect(view([...list, last], { feuds: true }).rows).toEqual([last]);
});

it('calls a feud the hottest only when it’s the one Feuds names, not the hottest still free (I488)', () => {
  const free = match(31, { prog: true, hf: { now: 1.8, after: 2 } });
  expect(view([...list, free]).tags(free)).not.toContain('Hottest feud');
  expect(view([...list, { ...free, hottest: true }]).tags({ ...free, hottest: true })).toContain('Hottest feud');
});

it('filters before cutting off at 25, preserves edits, and leaves a way back from no hits', () => {
  const warned = match(32, { warning: 'Two heels', prog: true, pick: 'Stan' });
  const v = view([...list, warned], { hide: true });
  expect(v.hidden).toBe(1);
  expect(v.rows).toHaveLength(25);
  expect(v.first?.b).toBe('0');
  expect(view([warned], { hide: true }).first).toBeUndefined();
  expect(view([{ ...warned, booked: true }], { hide: true }).first?.b).toBe('32');
});

it('keeps the full alphabetical wall behind the running feuds on Champion without a rating tag or a heat prediction', () => {
  const f = match(30, { prog: true, pick: 'Stan', hf: { now: 0.75, after: 3.5 } });
  const v = view([...list, f], { champion: true });
  expect(v.rows).toHaveLength(31);
  expect(v.rows.slice(0, 4).map(r => r.b)).toEqual(['30', '0', '1', '10']);
  expect(v.tags(v.rows[1]!)).not.toContain('Best on paper');
  expect(v.tags(f)).toContain('Stan’s pick');
  expect(heatWords(f.hf, true, true)?.line).not.toContain('→');
});
