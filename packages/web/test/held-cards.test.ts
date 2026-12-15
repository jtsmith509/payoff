/**
 * The held Cards after an Office change (D180): the owner's edited bouts kept, the rest the booker's new ones, and the
 * promos on the card legal on the bouts that came back (the 0.66.0 iPad playtest: a ticket-price change kept six bouts and
 * pinned the booker's new promos beside them, "promo after C5-L-4 must be by one of its two").
 */
import { describe, expect, it } from 'vitest';
import { promoProblems, type Card, type MatchBooking, type SegmentBooking } from '@payoff/engine';
import { fitHeldPromos, mergeHeld } from '../src/held-cards';

const m = (id: string, a: string, b: string): MatchBooking => ({ id, wrestlers: [a, b], plannedWinner: a, finish: 'clean', minutes: 10 }) as MatchBooking;
const sig = (x: MatchBooking) => `${x.wrestlers.join('|')}|${x.plannedWinner}`;
const card = (matches: readonly MatchBooking[], segments?: SegmentBooking[]): Card => ({ id: 'C5-L', kind: 'loop', matches, ...(segments ? { segments } : {}) }) as Card;
const sg = (id: string, wrestlerId: string, after: string): SegmentBooking => ({ id, wrestlerId, focus: 'match', tone: 'over', at: { after } });
const ctx = { bookable: () => true, division: () => 'men' as const };
const works = () => true;

describe('mergeHeld', () => {
  const was = card([m('C5-L-1', 'A', 'B'), m('C5-L-2', 'C', 'D')]);
  const mine = card([m('C5-L-1', 'C', 'E'), m('C5-L-2', 'A', 'F')]);
  const now = card([m('C5-L-1', 'A', 'B'), m('C5-L-2', 'C', 'D')], [sg('C5-L-S1', 'A', 'C5-L-1'), sg('C5-L-S2', 'C', 'C5-L-2')]);
  it("keeps the owner's bouts and leaves no promo beside a bout its speaker isn't in", () => {
    const r = mergeHeld(mine, was, now, sig, works)!;
    expect(r.card.matches.map((x) => x.wrestlers.join(' vs '))).toEqual(['C vs E', 'A vs F']);
    expect(r.kept).toBe(2);
    expect(promoProblems(r.card, true, ctx)).toEqual([]);
  });
  it("the owner's own promos come back when changed", () => {
    const own = card(mine.matches, [sg('C5-L-S9', 'E', 'C5-L-1')]);
    expect(mergeHeld(own, was, now, sig, works)!.card.segments?.map((s) => s.id)).toEqual(['C5-L-S9']);
  });
  it("an untouched bout is the booker's new one, counted as booked again", () => {
    const r = mergeHeld(card([m('C5-L-1', 'A', 'B'), m('C5-L-2', 'C', 'E')]), was, card([m('C5-L-1', 'A', 'F'), m('C5-L-2', 'C', 'D')]), sig, works)!;
    expect(r.card.matches.map((x) => x.wrestlers.join(' vs '))).toEqual(['A vs F', 'C vs E']);
    expect([r.kept, r.again]).toEqual([1, 1]);
  });
  it("a booker's promo by someone who came off the card goes", () => {
    const off = card(now.matches, [sg('C5-L-S1', 'B', 'C5-L-1'), sg('C5-L-S2', 'C', 'C5-L-2')]);
    expect(mergeHeld(mine, was, off, sig, works)!.card.segments?.map((s) => s.id)).toEqual(['C5-L-S2']);
  });
  it('a merge that books someone twice, or someone who can no longer work, is refused', () => {
    expect(mergeHeld(card([m('C5-L-1', 'A', 'B'), m('C5-L-2', 'C', 'E')]), was, card([m('C5-L-1', 'C', 'F'), m('C5-L-2', 'C', 'D')]), sig, works)).toBeNull();
    expect(mergeHeld(mine, was, now, sig, () => false)).toBeNull();
  });
});

describe('fitHeldPromos: a save stuck before the fix', () => {
  it('keeps the bouts and moves each promo beside its speaker, so the week runs', () => {
    const loop = card([m('C5-L-4', 'C', 'E'), m('C5-L-5', 'A', 'F')], [sg('C5-L-S1', 'A', 'C5-L-4'), sg('C5-L-S2', 'E', 'C5-L-5')]);
    expect(promoProblems(loop, true, ctx)).toHaveLength(2);
    const fixed = fitHeldPromos({ cards: { loop } } as never).cards!.loop;
    expect(fixed.matches).toEqual(loop.matches);
    expect(promoProblems(fixed, true, ctx)).toEqual([]);
  });
  it('a week with no cards answer is left alone', () => {
    const a = { owner: { price: 1.25 } } as never;
    expect(fitHeldPromos(a)).toBe(a);
  });
});
