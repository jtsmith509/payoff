import { describe, expect, it } from 'vitest';
import { stripFacts } from '../src/bout-strip';

const heat = { now: 1, after: 1.13, ends: false };
describe('the result at the foot of the booking page (I500)', () => {
  it('gives the rating, the heat before and after, each wrestler\'s Drawing Power and the crowd, in that order', () => {
    expect(stripFacts({ stars: '2.75–4★', heat, power: ['Drummond +7', 'Abbott −7'], crowd: 'doesn\'t mind' })).toEqual([
      { key: 'rating', label: 'Expected rating', lines: ['2.75–4★'] },
      { key: 'heat', label: 'Heat', lines: ['1.00 → 1.13'], gauge: [1, 1.13] },
      { key: 'power', label: 'Drawing Power', lines: ['Drummond +7', 'Abbott −7'] },
      { key: 'crowd', label: 'Crowd', lines: ['doesn\'t mind'] },
    ]);
  });
  it('says a payoff ends the feud', () => {
    expect(stripFacts({ stars: '3–4★', heat: { now: 1.4, after: 0.6, ends: true }, power: null, crowd: 'doesn\'t mind' })[1])
      .toEqual({ key: 'heat', label: 'Heat', lines: ['1.40, then the feud ends'] });
  });
  it('carries a fresh or tired pairing beside the rating', () => {
    expect(stripFacts({ stars: '3–4★', note: 'Fresh match · +10%', heat: null, power: null, crowd: 'minds more' })[0]!.note).toBe('Fresh match · +10%');
  });
  it('keeps to words on Champion: no rating, heat or Drawing Power', () => {
    const facts = stripFacts({ read: 'He likes it', reader: 'Otto', feud: 'leaves it unresolved', crowd: 'minds more', stars: null, heat, power: ['Drummond +7', 'Abbott −7'] });
    expect(facts.map((x) => x.key)).toEqual(['read', 'feud', 'crowd']);
    expect(facts[0]).toEqual({ key: 'read', label: 'Otto\'s read', lines: ['He likes it'] });
    expect(JSON.stringify(facts)).not.toMatch(/\d/);
  });
});
