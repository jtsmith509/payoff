/** The owner's own cap on points (I525), as the draft, the Roster, the contract and the Office's page read and say it. */
import { describe, expect, it } from 'vitest';
import { capNow, capSaid, comingFree, newPromises, rosterCap, startingCap, type CapInput } from '../src/points-cap';

const base = { now: 53.15, after: 53.15, limit: 75, cap: 60, fresh: false };

describe('the owner\'s own cap on points', () => {
  it('counts what is promised, what this week adds, and what is left under the lower of the two', () => {
    expect(capNow({ ...base, after: 57.25, fresh: true })).toEqual({ most: 60, left: 2.75, week: 4.1, stopped: null, raiseTo: null });
    expect(capNow({ ...base, cap: null })).toEqual({ most: 75, left: 21.85, week: 0, stopped: null, raiseTo: null });
  });
  it('stops a new promise that would pass it, and names the whole number that would carry it', () => {
    expect(capNow({ ...base, after: 63.15, fresh: true })).toMatchObject({ left: -3.15, stopped: 'cap', raiseTo: 64 });
    // Exactly on it is under it.
    expect(capNow({ ...base, after: 60, fresh: true })).toMatchObject({ left: 0, stopped: null });
    // Past the last whole point below the game's limit, the way out is to take the cap off.
    expect(capNow({ ...base, after: 74.2, fresh: true })).toMatchObject({ stopped: 'cap', raiseTo: 75 });
  });
  it('never stops a roster that only got smaller, or stayed as it was', () => {
    expect(capNow({ ...base, cap: 50 })).toMatchObject({ left: -3.15, stopped: null, raiseTo: null });
    expect(capNow({ ...base, cap: 50, after: 51 })).toMatchObject({ left: -1, week: -2.15, stopped: null });
  });
  it('leaves the game\'s own limit to stop everything past it, cap or no cap', () => {
    for (const cap of [null, 60]) expect(capNow({ ...base, cap, after: 76.5, fresh: true })).toMatchObject({ stopped: 'limit', raiseTo: null });
  });

  it('says it in points, never in the same words for the two limits', () => {
    const said = (x: Partial<CapInput>) => { const i = { ...base, ...x }; return capSaid(i, capNow(i)); };
    expect(said({})).toBe('6.85 left under your cap.');
    expect(said({ cap: null })).toBe('21.85 left.');
    expect(said({ after: 60, fresh: true })).toBe('Your cap is full.');
    expect(said({ after: 63.15, fresh: true })).toBe('3.15 over your cap.');
    expect(said({ after: 76.5, fresh: true })).toBe('1.50 over the limit of 75.');
    expect(said({ cap: 50 })).toBe('3.15 over your cap. Every deal you have stands, but no new one fits until you’re back under it.');
    expect(said({ cap: 59, after: 60, fresh: true })).toBe('1.00 over your cap.');
  });

  it('knows a new promise from one already confirmed', () => {
    const none = { hire: null, release: null };
    expect(newPromises(none, undefined)).toBe(false);
    expect(newPromises({ hire: null, release: 'a' }, undefined)).toBe(false);
    expect(newPromises({ hire: 'x', release: null }, undefined)).toBe(true);
    expect(newPromises({ hire: 'x', release: null }, { hire: 'x', release: null })).toBe(false);
    expect(newPromises({ hire: 'x', release: null, extraHires: ['y'] }, { hire: 'x', release: null })).toBe(true);
    expect(newPromises({ ...none, raises: ['a'] }, { ...none, raises: [] })).toBe(true);
    expect(newPromises({ ...none, raises: ['a'] }, { ...none, raises: ['a', 'b'] })).toBe(false);
  });

  it('does not count a raise that adds no points as a new promise', () => {
    const view = { roster: [{ id: 'a', status: 'active', deal: { points: 5, guarantee: 100, worth: 120 }, raisePoints: 7 }, { id: 'b', status: 'active', deal: { points: 6, guarantee: 100, worth: 120 }, raisePoints: 6 }], pool: [], pointLimit: 75, pointsCap: 10 } as never;
    const at = (raises: string[]) => rosterCap(view, { hire: null, release: null, raises }, undefined);
    expect(at(['b'])).toEqual({ now: 11, after: 11, limit: 75, cap: 10, fresh: false });
    expect(at(['a'])).toEqual({ now: 11, after: 13, limit: 75, cap: 10, fresh: true });
  });

  it('opens a little above what is promised, inside the range', () => {
    expect(startingCap(53.15, 28)).toBe(55);
    expect(startingCap(55, 28)).toBe(55);
    expect(startingCap(3, 28)).toBe(28);
    expect(startingCap(74.4, 28)).toBe(74);
  });

  it('tells what comes free as deals end, soonest first, a week at a time', () => {
    const r = (id: string, points: number, endsWeek: number, more = {}) => ({ id, status: 'active', deal: { points, endsWeek }, ...more });
    const roster = [r('a', 2.1, 14), r('b', 4.35, 9), r('c', 1.2, 14), r('d', 6, 30), r('e', 1, 41), { id: 'f', status: 'active' }, r('g', 9, 9, { leaving: true })];
    expect(comingFree(roster, 5)).toEqual([{ week: 9, points: 13.35, deals: 2 }, { week: 14, points: 3.3, deals: 2 }, { week: 30, points: 6, deals: 1 }]);
    expect(comingFree([], 5)).toEqual([]);
  });
});
