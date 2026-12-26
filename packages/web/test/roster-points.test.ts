import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { draftValueOk } from '../src/save';
import { batch, changePick, namesFor, sampleWeek } from '../src/contracts';

const terms = (points: number, guarantee = 10000) => ({ points, guarantee });
const roster = [{ id: 'a', deal: { ...terms(5), worth: 14000 }, raisePoints: 7 }, { id: 'b', deal: terms(6) }, { id: 'c', deal: terms(2) }];
const pool = [{ id: 'd', ask: terms(4) }, { id: 'e', ask: terms(6.99, 5000) }];
const moves = { hire: 'd', release: 'b', extraHires: ['e'], extraReleases: ['c'] };
describe('Points in the Office', () => {
  it('pins the limit and the price of new contracts', () => {
    const c = loadPinnedConstants();
    expect(c.CONTRACT_POINT_CAP).toBe(75);
    expect(c.CONTRACT_POINT_SCALE).toBeGreaterThan(1);
  });
  it('counts both lists after raises and releases, to the hundredth', () => {
    const b = batch(roster, pool, { ...moves, raises: ['a', 'b'] });
    expect(b).toMatchObject({ count: 3, points: 17.99, guarantees: 29000 });
    expect(batch(roster, pool, { ...moves, release: 'c', extraReleases: [] }).points).toBe(21.99);
  });
  it('reserves points but excludes pay during suspension', () => {
    expect(batch([{ ...roster[1]!, status: 'suspended' }], [], { hire: null, release: null })).toMatchObject({points: 6, guarantees: 0});
  });
  it('can undo the first name when hidden without disturbing the other choices', () => {
    const n = changePick(moves, 'hire', 'd', true);
    expect(namesFor(n, 'hire')).toEqual(['e']);
    expect(namesFor(n, 'release')).toEqual(['b', 'c']);
    expect(namesFor(changePick(n, 'hire', 'd', true), 'hire')).toEqual(['e', 'd']);
  });
  it('counts only 12 appearances per sample night and all weekly guarantees', () => {
    const narrow = sampleWeek(Array.from({ length: 12 }, () => terms(4)), 5000000);
    const broad = sampleWeek(Array.from({ length: 19 }, () => terms(4)), 5000000);
    expect(narrow.payout).toBe(96000);
    expect(broad.payout).toBe(narrow.payout);
    expect(broad.net).toBe(narrow.net - 70000);
    expect(broad.weeks).toBe(Math.floor(5000000 / -broad.net));
  });
  it('drops malformed and repeated choices in saved Office drafts', () => {
    const o = { ...moves, price: 150, production: 0, promotion: 0 };
    expect(draftValueOk('owner', o)).toBe(true);
    // An offer half written in a contract (I523): two figures, for a year or for half of one.
    expect(draftValueOk('renewal:C1/2', { guarantee: 180, points: 2.7 })).toBe(true);
    expect(draftValueOk('renewal:C1/2', { guarantee: 180, points: 2.7, weeks: 26 })).toBe(true);
    expect(draftValueOk('renewal:C1/2', { guarantee: 180, points: 2.7, weeks: 12 })).toBe(false);
    expect(draftValueOk('owner', { ...o, extraHires: ['d'] })).toBe(false);
    expect(draftValueOk('owner', { ...o, extraReleases: [3] })).toBe(false);
    expect(draftValueOk('owner', { ...o, extraReleases: [null] })).toBe(false);
  });
});

it('requires a pair in the same division to quote gates after a release', () => {
  const moves = { hire: null, release: null };
  const mixed = [{ ...roster[0]!, division: 'men' }, { ...roster[1]!, division: 'women' }];
  expect(batch(mixed, [], moves).canBook).toBe(false);
  expect(batch(roster, [], { ...moves, release: 'a', extraReleases: ['b'] }).canBook).toBe(false);
  expect(batch(mixed, pool, { ...moves, hire: 'd' }).canBook).toBe(true);
});
