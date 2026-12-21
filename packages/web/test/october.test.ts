import { boutGroups } from '../src/courier';
import { describe, expect, it } from 'vitest';
import type { MatchBooking, WeekCards } from '@payoff/engine';
import { finishReview, omissions } from '../src/running-order';
import { loadPinnedConstants } from '@payoff/constants';
import type { BookerView } from '@payoff/engine';
import { finishOffer, undoFinish } from '../src/finish-change';
import { billOf } from '../src/bill';
import { planShow, type ShowInput } from '../src/show-plan';

// Road to December, Easy, Territory 2. Only the main was recorded before the bell.
// Keep both constructed drafts alongside the observed result, opener first.
const card = {
  week: 43, date: '1952-10-25', town: 'Port Quinlan', hall: 'Memorial Hall', paid: 4000, price: 225,
  results: [
    ['Rocky Oakes', 'Professor Kruger', 'clean', 11, 2],
    ['Phantom Terror', 'Flash Earl Radford', 'dirty', 16, 2.25],
    ['The Weasel', 'Steady Sam Calder', 'dirty', 15, 2],
    ['Lefty Logan', 'Otto Rourke', 'dq', 16, 1.75],
    ['The Midnight Condor', 'Sid Tully', 'dq', 18, 3],
    ['Sunny Sam Hale', 'Red Gil Boyle', 'dq', 17, 2.75],
  ] as const,
};
const actual = card.results.map(([winner, loser, finish, minutes, stars]) => ({ winner, loser, finish, minutes, stars }));
const matching: MatchBooking[] = actual.map(({ winner, loser, finish, minutes }, i) =>
  ({ id: 'S' + i, wrestlers: [winner, loser], plannedWinner: winner, finish, minutes }));
const surprise: MatchBooking[] = matching.map((m, i) => i === 3 ? { ...m, finish: 'clean' } : m);
const scan = (...fs: string[]) => finishReview(fs.map((finish) => ({ finish, minutes: 10 })));

describe('Port Quinlan, Oct. 25', () => {
  it('reads each DQ by the sides in that bout, independent of the two drafts and the streak', () => {
    const night: ShowInput['night'] = {
      day: 'Sat', kind: 'big', town: card.town, attendance: card.paid, capacity: 4000, gate: card.paid * card.price,
      matches: actual.map(({ winner, loser, minutes, stars, finish }) => ({
        slot: 'x', a: winner, b: loser, winner, winnerId: winner, ids: [winner, loser],
        finish, minutes, official: stars, critic: stars, blowoff: false, broken: false,
      })),
    };
    const endings = (sides: ShowInput['sides']) => planShow({
      night, nightIndex: 0, week: card.week, sellout: true, thin: false, finishBout: 5, canDraw: () => true, sides,
    }, {} as Parameters<typeof planShow>[1], () => '').bouts.slice(3).map(b => b.ending.reaction);
    // The observed card did not supply roles. Try two sets, then leave the sides unknown.
    expect(endings(id => ['Lefty Logan', 'Sid Tully', 'Sunny Sam Hale'].includes(id) ? 'face' : 'heel')).toEqual(['pop', 'boos', 'pop']);
    expect(endings(id => actual.some(r => r.winner === id) ? 'face' : 'heel')).toEqual(['pop', 'pop', 'pop']);
    expect(endings(() => undefined)).toEqual([null, null, null]);
  });
  it('leads with Logan and the closing 51 minutes, once', () => {
    const review = finishReview(matching);
    expect(review).toMatchObject({ minutes: 93, counts: { clean: 1, dirty: 2, dq: 3 }, flag: { at: 3, length: 3, minutes: 51, kind: 'dq' } });
    expect(card.price * card.paid).toBe(900000);
  });
  it('the fourth changes in the ring without changing the warning, lock or public proof', () => {
    const source = { week: 43, town: card.town, townId: 'T-A', price: 225, capacity: 4000, kind: 'big' as const, promotion: 'Port Quinlan Wrestling', short: 'PQW', name: String, title: () => undefined, attraction: () => false };
    const proof = billOf(surprise, source);
    expect(proof).toMatchObject({ date: card.date, venue: { name: `${card.town} ${card.hall}` } });
    expect(finishReview(surprise).flag?.kind).toBe('mixed');
    expect(finishReview(actual)).toEqual(finishReview(matching));
    expect(finishReview(surprise).flag?.kind).toBe('mixed');
    expect(proof).toEqual(billOf(matching, source));
    expect(JSON.stringify(proof)).not.toMatch(/plannedWinner|finish|minutes/);
    expect(surprise.at(-1)).toMatchObject({ plannedWinner: 'Sunny Sam Hale', minutes: 17, finish: 'dq' });
    expect(surprise.at(-1)?.blowoff).toBeUndefined();
  });
  it('offers Logan over Rourke clean without moving the promos or Hale’s lock, then restores the exact order', () => {
    const cards: WeekCards = {
      loop: { id: 'L', kind: 'loop', matches: [] },
      big: { id: 'S', kind: 'big', matches: matching, segments: [
        { id: 'P', wrestlerId: 'Lefty Logan', at: { after: 'S3' } },
        { id: 'Q', wrestlerId: 'Sunny Sam Hale', at: { before: 'S5' } },
      ] },
    };
    const original = structuredClone(cards);
    const view = { calendar: { week: card.week }, roster: matching.flatMap(m => m.wrestlers).map((id, i) =>
      ({ id, starPower: 100 - i, doBusiness: 75 })) } as unknown as BookerView;
    const offer = finishOffer(cards, { view, check: () => {}, booker: m => m.id !== 'S5' }, loadPinnedConstants());
    if (!offer || 'reason' in offer) throw new Error('expected one clean alternative');
    expect(offer).toMatchObject({ index: 3, closing: 2, edit: { id: 'S3', from: 'dq' } });
    expect(offer.cards).toEqual({ ...cards, big: { ...cards.big, matches: surprise } });
    expect(offer.cards.big!.matches.at(-1)).toBe(matching.at(-1));
    expect(finishReview(offer.cards.big!.matches)).toMatchObject({ minutes: 93, flag: { kind: 'mixed' } });
    expect(cards).toEqual(original);
    expect(undoFinish(offer.cards, offer.edit, card.week)).toEqual(original);
  });
  it('counts only dirty wins and DQs in a full five, keeping draws and no contests distinct', () => {
    expect(scan('dirty', 'dq', 'draw', 'dq', 'dirty').flag?.kind).toBe('mixed');
    expect(scan('dirty', 'dirty', 'dirty', 'dirty').flag).toBeNull();
    expect(scan('dq', 'dq', 'draw', 'dq', 'no_contest')).toMatchObject({ flag: null, counts: { draw: 1, no_contest: 1, dq: 3 } });
    expect(scan('dq', 'dq', 'dq', 'clean', 'dq', 'dq', 'dq', 'dq').flag).toMatchObject({ at: 4, length: 4 });
    expect(scan('clean', 'clean', 'clean').flag).toBeNull();
  });
  it('checks both cards and targeted promos, keeping uncertain endings distinct from drops', () => {
    const cards: WeekCards = { loop: { id: 'L', kind: 'loop', matches: [matching[0]!], segments: [{ id: 'P', wrestlerId: 'B', targetId: 'A' }] },
      big: { id: 'S', kind: 'big', matches: matching.slice(3) }, feuds: { drop: [{ a: 'E', b: 'F', by: 'booker' }] } };
    const active = [...matching.map((m) => m.wrestlers), ['A', 'B'] as const, ['E', 'F'] as const].map(([a, b]) => ({ a, b }));
    expect(omissions(cards, active)).toEqual([
      { a: 'Phantom Terror', b: 'Flash Earl Radford', ends: false },
      { a: 'The Weasel', b: 'Steady Sam Calder', ends: false },
      { a: 'E', b: 'F', ends: true },
    ]);
  });
});

it('prints all six October 25 decisions in order, including a clean fourth only if it stood', () => {
  for (const clean of [false, true]) {
    const matches = actual.map(({ winner, loser, finish, minutes, stars }, i) => ({
      slot: String(i), a: winner, b: loser, winner, finish: clean && i === 3 ? 'clean' : finish, minutes,
      critic: stars, official: null, blowoff: false, broken: false,
    }));
    const rows = boutGroups([{ day: 'Sat', kind: 'big', town: card.town, attendance: card.paid, capacity: card.paid, gate: card.paid * card.price, matches }]);
    expect(rows.map(r => r.runs[0]!.m.winner)).toEqual(actual.map(r => r.winner));
    expect(rows.filter(r => r.decision.includes('by DQ'))).toHaveLength(clean ? 2 : 3);
    expect(rows[3]!.critic).toContain('1.75★');
    expect(rows[3]!.decision).toBe(clean ? 'Lefty Logan won clean' : 'Lefty Logan won by DQ');
  }
});
