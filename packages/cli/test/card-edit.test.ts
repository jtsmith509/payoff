/**
 * A harness's card edit (D211): when it rewrites a card's bouts, the promos on it stay valid under the promo rules.
 */
import { describe, expect, it } from 'vitest';
import type { Card, MatchBooking } from '@payoff/engine';
import { withMatches } from '../src/card-edit';

const m = (id: string, a: string, b: string): MatchBooking => ({ id, wrestlers: [a, b], plannedWinner: a, finish: 'clean', minutes: 10 }) as MatchBooking;
const card: Card = {
  id: 'C1-L', kind: 'loop', matches: [m('m1', 'a', 'b'), m('m2', 'c', 'd')],
  segments: [
    { id: 's1', wrestlerId: 'c', focus: 'match', tone: 'heat', at: { after: 'm2' } },
    { id: 's2', wrestlerId: 'a', targetId: 'b', focus: 'match', tone: 'over', at: { before: 'm1' } },
    { id: 's3', wrestlerId: 'z' },
  ],
} as Card;

describe('a harness rewriting a card\'s bouts', () => {
  it('keeps a promo whose place still holds', () => {
    expect(withMatches(card, [...card.matches]).segments).toEqual(card.segments!.slice(0, 2));
  });
  it('clears the place of a promo whose speaker left its bout, so the card stays valid', () => {
    const out = withMatches(card, [m('m1', 'a', 'b'), m('m2', 'e', 'd'), m('m3', 'c', 'f')]);
    expect(out.segments!.find((s) => s.id === 's1')).toEqual({ id: 's1', wrestlerId: 'c', focus: 'match', tone: 'heat' });
    expect(out.segments!.find((s) => s.id === 's2')).toEqual(card.segments![1]);
  });
  it('clears the place of a promo whose bout is gone', () => {
    const out = withMatches(card, [m('m1', 'a', 'b'), m('m9', 'c', 'd')]);
    expect(out.segments!.find((s) => s.id === 's1')!.at).toBeUndefined();
  });
  it('drops a promo whose speaker or target is off the card, as before', () => {
    const out = withMatches(card, [m('m1', 'a', 'e'), m('m2', 'c', 'd')]);
    expect(out.segments!.map((s) => s.id)).toEqual(['s1']);
  });
});
