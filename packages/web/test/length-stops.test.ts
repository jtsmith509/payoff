import { describe, expect, it } from 'vitest';
import { lengthStops, nextStop, roomLine, stopAt, type LengthRead } from '../src/length-stops';

const read = (minutes: number, shown: string, mid: number, state: LengthRead['state'] = 'right'): LengthRead => ({ minutes, shown, mid, state });
const READS = [read(8, '2–3★', 2.5, 'short'), read(9, '2–3★', 2.6, 'short'), read(10, '2.5–3.5★', 2.9, 'short'), read(11, '2.5–3.5★', 3), read(12, '2.75–4★', 3.2),
  read(13, '2.75–4★', 3.3), read(14, '2.75–4★', 3.3), read(15, '2.75–4★', 3.25), read(16, '2–3★', 2.6, 'long'), read(17, '2–3★', 2.5, 'long')];

describe('the lengths a match can go (I500)', () => {
  it('offers neighbouring lengths that print the same as one choice', () => {
    expect(lengthStops(READS).map((x) => [x.from, x.to])).toEqual([[8, 9], [10, 11], [12, 15], [16, 17]]);
  });
  it('stops at the best minute of each stretch, the shorter on a tie', () => {
    expect(lengthStops(READS).map((x) => x.minutes)).toEqual([9, 11, 13, 16]);
  });
  it('stops at the booker\'s own length where he has one in the stretch', () => {
    expect(lengthStops(READS, 15).map((x) => x.minutes)).toEqual([9, 11, 15, 16]);
  });
  it('keeps two stretches apart when they print the same on either side of the best', () => {
    const stops = lengthStops(READS);
    expect(stops[0]!.shown).toBe(stops[3]!.shown);
    expect(stops).toHaveLength(4);
  });
  it('finds the stretch a typed length falls in, or the nearest end', () => {
    const stops = lengthStops(READS);
    expect(stopAt(stops, 14)?.from).toBe(12);
    expect(stopAt(stops, 40)?.from).toBe(16);
    expect(stopAt(stops, 1)?.from).toBe(8);
    expect(stopAt([], 14)).toBeUndefined();
  });
  it('steps to the next stretch, so every step changes the rating', () => {
    const stops = lengthStops(READS);
    expect(nextStop(stops, 13, 1)?.minutes).toBe(16);
    expect(nextStop(stops, 13, -1)?.minutes).toBe(11);
    expect(nextStop(stops, 16, 1)?.minutes).toBe(16);
    expect(nextStop(stops, 9, -1)?.minutes).toBe(9);
  });
});

describe('what a length leaves the rest of the card (I500)', () => {
  it('says what is left for the matches still open, and about how much each', () => {
    expect(roomLine({ minutes: 18, booked: 0, room: 94, open: 5 })).toBe('Leaves 76 of the card\'s 94 minutes for the 5 matches still open, about 15 each.');
    expect(roomLine({ minutes: 20, booked: 60, room: 94, open: 1 })).toBe('Leaves 14 of the card\'s 94 minutes for the match still open.');
  });
  it('says how the card stands once every match has a length', () => {
    expect(roomLine({ minutes: 14, booked: 78, room: 94, open: 0 })).toBe('The card runs 92 of its 94 minutes.');
  });
  it('says how far over the card it goes', () => {
    expect(roomLine({ minutes: 20, booked: 78, room: 94, open: 0 })).toBe('That\'s 4 minutes more than the card has.');
    expect(roomLine({ minutes: 17, booked: 78, room: 94, open: 2 })).toBe('That\'s 1 minute more than the card has.');
  });
  it('warns when the open matches would be left with almost nothing', () => {
    expect(roomLine({ minutes: 30, booked: 58, room: 94, open: 3 })).toBe('Leaves only 6 of the card\'s 94 minutes for the 3 matches still open.');
  });
  it('says so when nothing is left for the others', () => {
    expect(roomLine({ minutes: 6, booked: 88, room: 94, open: 1 })).toBe('Leaves nothing for the match still open.');
    expect(roomLine({ minutes: 22, booked: 72, room: 94, open: 2 })).toBe('Leaves nothing for the 2 matches still open.');
  });
  it('names who the other matches are waiting on', () => {
    expect(roomLine({ minutes: 20, booked: 0, room: 94, open: 5, whose: 'Otto has booked' })).toBe('Leaves 74 of the card\'s 94 minutes for the 5 matches Otto has booked, about 15 each.');
  });
  it('says nothing without a length', () => {
    expect(roomLine({ minutes: undefined, booked: 0, room: 94, open: 5 })).toBe('The card has 94 minutes for 6 matches.');
    expect(roomLine({ minutes: undefined, booked: 60, room: 94, open: 1 })).toBe('The card has 34 minutes left for 2 matches.');
    expect(roomLine({ minutes: undefined, booked: 80, room: 94, open: 0 })).toBe('The card has 14 minutes left for this match.');
  });
});
