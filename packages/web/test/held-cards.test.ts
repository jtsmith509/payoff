/**
 * The held Cards after an Office change (D180): the owner's edited bouts kept, the rest the booker's new ones, and the
 * promos on the card legal on the bouts that came back (the 0.66.0 iPad playtest: a ticket-price change kept six bouts and
 * pinned the booker's new promos beside them, "promo after C5-L-4 must be by one of its two").
 */
import { describe, expect, it } from 'vitest';
import { promoProblems, type Card, type MatchBooking, type SegmentBooking } from '@payoff/engine';
import { fitHeldPromos, mergeHeld, restoreEditedCard } from '../src/held-cards';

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

describe('edited cards after several roster changes', () => {
  const was = card([m('a', 'A', 'B'), m('b', 'C', 'D'), m('c', 'E', 'F')]);
  const mine = card([{ ...was.matches[0]!, finish: 'dq' }, was.matches[1]!, { ...was.matches[2]!, finish: 'dirty' }]);
  const available = (ids: readonly string[]) => !ids.includes('B');
  const signature = (x: MatchBooking) => JSON.stringify(x);
  const saturday = (...matches: MatchBooking[]): Card => ({ id: 'C4-B', kind: 'big', matches });
  const proposed = saturday(was.matches[0]!, was.matches[1]!, { ...was.matches[2]!, title: 'heavyweight' });
  const smaller = saturday(m('a', 'C', 'D'), { ...m('b', 'E', 'F'), title: 'heavyweight' });
  it('keeps the title off the champion’s surviving bout on a smaller card', () => {
    const off = saturday(...was.matches);
    const r = restoreEditedCard(off, proposed, smaller, signature, available, { rebook: () => smaller });
    expect(r.card.matches.some(x => x.title)).toBe(false);
  });
  it('keeps the chosen bout for a vacant title when the booker renumbers the card', () => {
    const chosen = saturday(was.matches[0]!, { ...was.matches[1]!, title: 'heavyweight' }, was.matches[2]!);
    const r = restoreEditedCard(chosen, proposed, smaller, signature, available, { rebook: () => smaller });
    expect(r.card.matches.map(x => x.title)).toEqual(['heavyweight', undefined]);
  });
  it('leaves the new title proposal alone when the chosen pairing was lost', () => {
    const chosen = saturday({ ...was.matches[0]!, title: 'heavyweight' }, was.matches[1]!, was.matches[2]!);
    const r = restoreEditedCard(chosen, proposed, smaller, signature, available, { rebook: () => smaller });
    expect(r.lost).toEqual([['A', 'B']]);
    expect(r.card.matches).toEqual(smaller.matches);
  });
  it('rebooks the released pairing while keeping the other finish', () => {
    const now = card([m('a', 'A', 'G'), ...was.matches.slice(1)]);
    const r = restoreEditedCard(mine, was, now, signature, available);
    expect(r.card.matches).toEqual([now.matches[0], now.matches[1], mine.matches[2]]);
    expect(r.lost).toEqual([['A', 'B']]);
    expect(r.kept).toBe(1);
  });
  it('leaves the playable edit locked when the new proposal would book someone twice', () => {
    const now = card([m('a', 'A', 'G'), m('b', 'E', 'D'), m('c', 'C', 'F')]);
    const r = restoreEditedCard(mine, was, now, signature, available);
    expect(r.slots).toEqual([expect.objectContaining({ locked: true, wrestlers: ['E', 'F'], finish: 'dirty' }), null, null]);
    expect(r.card.matches).toEqual(now.matches);
  });
  it('keeps both ends in order on a smaller card without duplicating anyone', () => {
    const now = card([m('a', 'A', 'B'), m('b', 'E', 'F')]);
    const r = restoreEditedCard(mine, was, now, signature, works);
    expect(r.slots?.map(s => s?.wrestlers)).toEqual([['E', 'F'], ['A', 'B']]);
  });
  it('fills around the locks and fits a promo to the finished card after its original target leaves', () => {
    const now = card([m('a', 'A', 'G'), m('b', 'E', 'D'), m('c', 'C', 'F')]);
    const replacement = card([now.matches[0]!, was.matches[1]!, mine.matches[2]!]);
    const own = card(mine.matches, [{ id: 'P1', wrestlerId: 'H', targetId: 'B' }, sg('P2', 'B', 'a')]);
    const r = restoreEditedCard(own, was, now, signature, available, {
      rebook: (slots, count) => {
        expect(slots[0]).toMatchObject({ wrestlers: ['E', 'F'], locked: true, finish: 'dirty' });
        expect(count).toBe(1);
        return replacement;
      },
    });
    expect(r.slots).toBeUndefined();
    expect(r.card.matches).toEqual(replacement.matches);
    expect(r.card.segments).toEqual([{ id: 'P1', wrestlerId: 'H' }]);
    expect(promoProblems(r.card, true, ctx)).toEqual([]);
  });
  it('keeps unfinished promo rows apart from the legal segments when a speaker is released', () => {
    const now = card([m('a', 'A', 'G'), ...was.matches.slice(1)]);
    const r = restoreEditedCard(mine, was, now, signature, available, {
      promos: [
        { id: 'P1', wrestlerId: 'B', tone: 'over' },
        { id: 'P2', wrestlerId: 'H', targetId: 'B', focus: 'self', tone: 'heat', at: { after: 'a' } },
        { id: 'P3', tone: 'over' },
      ],
    });
    expect(r.promos?.map(p => p.id)).toEqual(['P2', 'P3']);
    expect(r.promos?.[0]).not.toHaveProperty('targetId');
    expect(r.card.segments).toEqual([{ id: 'P2', wrestlerId: 'H', focus: 'self', tone: 'heat' }]);
  });
  it('keeps promo-only speakers and their targets, drops a released speaker and fits the places to the new bouts', () => {
    const now = card([m('a', 'F', 'G'), m('b', 'A', 'D'), m('c', 'E', 'C')]);
    const own = card(was.matches, [
      { ...sg('1', 'H', 'a'), targetId: 'I' }, { ...sg('2', 'I', 'a'), targetId: 'B' },
      sg('3', 'A', 'a'), sg('4', 'B', 'a'),
    ]);
    const r = restoreEditedCard(own, was, now, signature, available);
    expect(r.card.segments?.map(s => [s.wrestlerId, s.targetId, s.at])).toEqual([
      ['H', 'I', undefined], ['I', undefined, undefined], ['A', undefined, { after: 'b' }],
    ]);
    expect(promoProblems(r.card, true, { ...ctx, bookable: id => available([id]) })).toEqual([]);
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
