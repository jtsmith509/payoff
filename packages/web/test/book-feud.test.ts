import { describe, expect, it } from 'vitest';
import type { BoutPlan, MatchBooking } from '@payoff/engine';
import { payoffProblem, bookFeudSlot, cardSlots, feudCardOf, keepBouts, replaceFeudSlot } from '../src/book-feud';

const pair: [string, string] = ['A', 'B'];
const open = (n: number): Array<BoutPlan | null> => new Array<BoutPlan | null>(n).fill(null);

describe('bookFeudSlot (D209)', () => {
  it('places into the next open bout with the beat locked', () => {
    const slots = open(4);
    slots[0] = { wrestlers: ['C', 'D'] };
    const r = bookFeudSlot(slots, pair, { winner: 'A', finish: 'dq' }, false);
    expect(r.kind).toBe('placed');
    if (r.kind !== 'placed') return;
    expect(r.at).toBe(1);
    expect(r.slots[1]).toEqual({ wrestlers: ['A', 'B'], plannedWinner: 'A', finish: 'dq', locked: true });
    expect(r.slots[0]).toEqual({ wrestlers: ['C', 'D'] });
    expect(slots[1]).toBeNull();
  });

  it("the big card on the plan's big-show week: the blowoff, the owner's call", () => {
    const r = bookFeudSlot(open(3), pair, { winner: 'B', finish: 'clean' }, true);
    expect(r.kind === 'placed' && r.slots[0]).toEqual({ wrestlers: ['A', 'B'], plannedWinner: 'B', finish: 'clean', locked: true, blowoff: true, blowoffBy: 'owner' });
  });

  it('a draw is never the blowoff', () => {
    const r = bookFeudSlot(open(3), pair, { winner: 'B', finish: 'draw' }, true);
    expect(r.kind === 'placed' && r.slots[0]?.blowoff).toBeUndefined();
  });

  it('no beat leaves winner and finish to the booker', () => {
    const r = bookFeudSlot(open(2), pair, null, false);
    expect(r.kind === 'placed' && r.slots[0]).toEqual({ wrestlers: ['A', 'B'] });
  });

  it('full card asks, its locked bouts flagged', () => {
    const slots: Array<BoutPlan | null> = [{ wrestlers: ['C', 'D'], locked: true }, { one: 'E' }];
    const r = bookFeudSlot(slots, pair, null, false);
    expect(r).toEqual({ kind: 'ask', bouts: [{ at: 0, wrestlers: ['C', 'D'], locked: true }, { at: 1, wrestlers: undefined, locked: false }] });
  });

  it('already booked together returns that bout, either order', () => {
    const slots = open(3);
    slots[2] = { wrestlers: ['B', 'A'] };
    expect(bookFeudSlot(slots, pair, null, false)).toEqual({ kind: 'booked', at: 2 });
  });

  it('another bout that books one of them is cleared for the booker to fill again; a locked one stays', () => {
    const slots: Array<BoutPlan | null> = [{ wrestlers: ['C', 'A'] }, { wrestlers: ['B', 'D'], locked: true }, { one: 'A' }, { wrestlers: ['E', 'F'] }];
    const out = replaceFeudSlot(slots, 3, pair, null, false);
    expect(out).toEqual([null, { wrestlers: ['B', 'D'], locked: true }, null, { wrestlers: ['A', 'B'] }]);
    const placed = bookFeudSlot([{ wrestlers: ['C', 'A'] }, null], pair, null, false);
    expect(placed.kind === 'placed' && placed.slots).toEqual([null, { wrestlers: ['A', 'B'] }]);
  });
  it('a locked bout that books one of them against someone else is a conflict, not a double booking', () => {
    const slots: Array<BoutPlan | null> = [{ wrestlers: ['C', 'D'] }, { wrestlers: ['B', 'E'], locked: true }, null];
    expect(bookFeudSlot(slots, pair, null, false)).toEqual({ kind: 'conflict', bouts: [{ at: 1, wrestlers: ['B', 'E'], locked: true }] });
    const full: Array<BoutPlan | null> = [{ one: 'A', locked: true }, { wrestlers: ['C', 'D'] }];
    expect(bookFeudSlot(full, pair, null, false)).toEqual({ kind: 'conflict', bouts: [{ at: 0, wrestlers: undefined, locked: true }] });
  });
  it('the pair locked together is already booked, not a conflict', () => {
    expect(bookFeudSlot([{ wrestlers: ['B', 'A'], locked: true }, null], pair, null, false)).toEqual({ kind: 'booked', at: 0 });
  });
  it('replaceFeudSlot puts the feud in the chosen bout', () => {
    const slots: Array<BoutPlan | null> = [{ wrestlers: ['C', 'D'], locked: true }, { wrestlers: ['E', 'F'] }];
    const out = replaceFeudSlot(slots, 1, pair, { winner: 'A', finish: 'clean' }, false);
    expect(out[1]).toEqual({ wrestlers: ['A', 'B'], plannedWinner: 'A', finish: 'clean', locked: true });
    expect(out[0]).toBe(slots[0]);
    expect(slots[1]).toEqual({ wrestlers: ['E', 'F'] });
  });
});

describe('cardSlots (D209)', () => {
  it("a full card's bouts as the builder's slots, the main event first, all the booker's", () => {
    const matches: MatchBooking[] = [
      { id: 'm1', wrestlers: ['C', 'D'], plannedWinner: 'C', finish: 'clean', minutes: 8 },
      { id: 'm2', wrestlers: ['A', 'B'], plannedWinner: 'B', finish: 'dq', minutes: 15, blowoff: true, stip: 'nodq' },
    ];
    expect(cardSlots(matches)).toEqual([
      { wrestlers: ['A', 'B'], plannedWinner: 'B', finish: 'dq', minutes: 15, minutesBy: 'booker', blowoff: true, blowoffBy: 'booker', stip: 'nodq' },
      { wrestlers: ['C', 'D'], plannedWinner: 'C', finish: 'clean', minutes: 8, minutesBy: 'booker' },
    ]);
  });
});

describe('feudCardOf (D209)', () => {
  it('finds the card that already books the pair, the big show first, in either order', () => {
    const loop: Array<BoutPlan | null> = [{ wrestlers: ['C', 'D'] }, null];
    const big: Array<BoutPlan | null> = [{ wrestlers: ['B', 'A'] }];
    expect(feudCardOf({ loop, big }, pair)).toEqual({ which: 'big', at: 0 });
    expect(feudCardOf({ loop: [null, { wrestlers: ['A', 'B'] }], big: null }, pair)).toEqual({ which: 'loop', at: 1 });
    expect(feudCardOf({ loop, big: null }, pair)).toBeNull();
  });
});

describe('keepBouts (I410): the booker\'s other bouts around a storyline\'s', () => {
  const bout = (a: string, b: string, minutes: number): MatchBooking => ({ id: `${a}${b}`, wrestlers: [a, b], plannedWinner: a, finish: 'clean', minutes });
  // Opener first, as a card lists them: E–F, C–D, then the main event A–X.
  const card = [bout('E', 'F', 8), bout('C', 'D', 12), bout('A', 'X', 20)];
  const story: BoutPlan = { wrestlers: ['A', 'B'], plannedWinner: 'A', finish: 'dirty', minutes: 15, locked: true };

  it('keeps each bout in its own place, as he booked it, and leaves the rest open', () => {
    const r = keepBouts([story, null, null], card);
    expect(r[0]).toBe(story);
    expect(r[1]).toEqual({ wrestlers: ['C', 'D'], plannedWinner: 'C', finish: 'clean', minutes: 12, minutesBy: 'booker' });
    expect(r[2]).toEqual({ wrestlers: ['E', 'F'], plannedWinner: 'E', finish: 'clean', minutes: 8, minutesBy: 'booker' });
  });
  it('drops a bout that books a wrestler the storyline has', () => {
    expect(keepBouts([null, { ...story, wrestlers: ['C', 'B'] }, null], card)).toEqual([
      { wrestlers: ['A', 'X'], plannedWinner: 'A', finish: 'clean', minutes: 20, minutesBy: 'booker' }, { ...story, wrestlers: ['C', 'B'] },
      { wrestlers: ['E', 'F'], plannedWinner: 'E', finish: 'clean', minutes: 8, minutesBy: 'booker' },
    ]);
  });
  it('moves a bout the storyline displaced to the highest open place, its details his to call again', () => {
    expect(keepBouts([{ ...story, wrestlers: ['C', 'D'] }, null, null], card).map((x) => x?.wrestlers)).toEqual([['C', 'D'], ['A', 'X'], ['E', 'F']]);
    expect(keepBouts([{ ...story, wrestlers: ['C', 'D'] }, null, null], card)[1]).toEqual({ wrestlers: ['A', 'X'] });
  });
  it('leaves the given slots alone', () => {
    const slots: Array<BoutPlan | null> = [story, null, null];
    keepBouts(slots, card);
    expect(slots).toEqual([story, null, null]);
  });
});

describe('payoff dates (I465)', () => {
  const tour = { hook: 'Tour', from: 40, to: 49, dates: 3 };
  it('counts the remaining matches at each desk from the first promise until the dates run out', () => {
    for (let now = 42; now <= 45; now++) {
      const worked = [42, 43, 44].filter(w => w < now);
      const issue = payoffProblem({ tour: { ...tour, worked } }, 'Dean', now, 42, 51, String);
      expect(issue?.week).toBe(45);
      expect(issue?.why).toContain(`${45 - now} date`);
    }
  });
  it('charges a week once, even on the final Saturday, and flags an extra appearance before the start', () => {
    expect(payoffProblem({ tour, booked: true }, 'Dean', 47, 47, 49, String)).toBeNull();
    expect(payoffProblem({ tour, booked: false }, 'Dean', 46, 47, 49, String)).toBeNull();
    expect(payoffProblem({ tour, booked: true }, 'Dean', 46, 47, 49, String)).toMatchObject({ week: 49, saveDate: true });
    expect(payoffProblem({ tour: { ...tour, worked: [45, 46] } }, 'Dean', 47, 49, 49, String)).toBeNull();
  });
  it('honours the last working Saturday, first week back and known departure without a date cap', () => {
    expect(payoffProblem({ tour: { hook: 'Tour', from: 40, to: 49 } }, 'Dean', 40, 40, 51, String)?.week).toBe(50);
    expect(payoffProblem({ last: 42 }, 'Dean', 42, 42, 42, String)).toBeNull();
    expect(payoffProblem({ last: 42 }, 'Dean', 42, 42, 47, String)?.week).toBe(43);
    expect(payoffProblem({ suspended: 6 }, 'Dean', 42, 47, 47, String)?.why).toContain('suspended through week 47');
    expect(payoffProblem({ suspended: 5 }, 'Dean', 42, 47, 47, String)).toBeNull();
    expect(payoffProblem({ away: 2 }, 'Dean', 42, 42, 47, String)?.week).toBe(42);
  });
});
