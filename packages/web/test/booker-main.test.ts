import { describe, expect, it } from 'vitest';
import { bookersMarks, bookersPair } from '../src/booker-main';

const main = { wrestlers: ['Logan', 'Rourke'] as [string, string], plannedWinner: 'Rourke', finish: 'dirty' as const };
const suggested = ['Tully', 'Condor'] as const;

describe("the builder's main event follows the booker's call", () => {
  it('offers the called pair on the main event when it can still be booked', () => {
    expect(bookersPair(0, main, () => true, suggested)).toEqual(['Logan', 'Rourke']);
  });
  it('falls back to the suggestion when the called pair cannot be booked', () => {
    expect(bookersPair(0, main, () => false, suggested)).toEqual(['Tully', 'Condor']);
    expect(bookersPair(0, main, () => false, undefined)).toBeNull();
  });
  it('leaves every other slot to the suggestion', () => {
    expect(bookersPair(2, main, () => true, suggested)).toEqual(['Tully', 'Condor']);
  });
  it("marks the call's winner and finish on the called pair, whatever the fresh ask says", () => {
    expect(bookersMarks(0, ['Rourke', 'Logan'], main, { plannedWinner: 'Logan', finish: 'clean' })).toEqual({ winner: 'Rourke', finish: 'dirty' });
  });
  it('marks the fresh ask on a different pair or slot', () => {
    expect(bookersMarks(0, ['Tully', 'Condor'], main, { plannedWinner: 'Tully', finish: 'clean' })).toEqual({ winner: 'Tully', finish: 'clean' });
    expect(bookersMarks(1, ['Logan', 'Rourke'], main, { plannedWinner: 'Logan', finish: 'clean' })).toEqual({ winner: 'Logan', finish: 'clean' });
    expect(bookersMarks(1, ['Logan', 'Rourke'], main, null)).toEqual({ winner: undefined, finish: undefined });
  });
});
