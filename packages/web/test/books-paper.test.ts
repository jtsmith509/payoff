/** The Books' period pieces (I520): the night's adding-machine slip, the last ticket sold, the check stubs and the notes in the margin. */
import { describe, expect, it } from 'vitest';
import { bigNights, folioDate, fullHouses, nightSlip, stubPage, STUBS, ticketEdge, ticketFacts } from '../src/books-paper';
import type { PayCheck } from '../src/paper';

/** Week 43 of the Road's second opening, as the game saved it (cents). */
const night = (day: string, townId: string, town: string, kind: string, attendance: number, capacity: number, gate: number, concessions: number, payoffs: number, rent: number, net: number, fee = 0) =>
  ({ day, townId, town, kind, attendance, capacity, gate, money: { concessions, payoffs, rent, travel: 16266, production: 10000, fee, net } });
const mil = night('Tue', 'T-B', 'Millbrook', 'loop', 1539, 2500, 346275, 38475, 168592, 67500, 122392);
const lon = night('Fri', 'T-E', 'Lone Pine', 'loop', 239, 600, 53775, 5975, 26182, 16200, -8898);
const por = night('Sat', 'T-A', 'Port Quinlan', 'big', 4000, 4000, 800000, 100000, 389498, 108000, 376236);

describe('a night on the adding machine', () => {
  it('adds up, line by line, to what the night kept', () => {
    for (const n of [mil, lon, por]) {
      const s = nightSlip(n)!;
      expect(s.lines.reduce((a, x) => a + x.cents, 0)).toBe(s.net);
      expect(s.net).toBe(n.money.net);
    }
    expect(nightSlip(mil)!.lines).toEqual([
      { label: 'Gate', cents: 346275 }, { label: 'Refreshments', cents: 38475 }, { label: 'Wrestlers', cents: -168592 },
      { label: 'The hall', cents: -67500 }, { label: 'Trucks', cents: -16266 }, { label: 'Production', cents: -10000 },
    ]);
  });
  it('leaves out what the night didn’t cost, and names a visiting star’s terms', () => {
    const quiet = { ...mil, money: { ...mil.money, travel: 0, production: 0, net: 122392 + 26266 } };
    expect(nightSlip(quiet)!.lines.map((x) => x.label)).toEqual(['Gate', 'Refreshments', 'Wrestlers', 'The hall']);
    const star = { ...mil, money: { ...mil.money, fee: 50000, net: 122392 - 50000 } }, s = nightSlip(star)!;
    expect(s.lines.at(-1)).toEqual({ label: 'Visiting star', cents: -50000 });
    expect(s.lines.reduce((a, x) => a + x.cents, 0)).toBe(s.net);
  });
  it('has none for a night the books never settled', () => {
    expect(nightSlip({ ...mil, money: undefined })).toBeNull();
  });
});

describe('the last ticket sold', () => {
  it('carries the hall, the tickets sold as its number, and SOLD OUT only for a full house', () => {
    expect(ticketFacts(mil)).toMatchObject({ hall: 'Armory', serial: '1,539', full: false });
    expect(ticketFacts(lon)).toMatchObject({ hall: 'Grange Hall', serial: '239', full: false });
    expect(ticketFacts(por)).toMatchObject({ hall: 'Memorial Hall', serial: '4,000', full: true });
    expect(ticketFacts({ ...mil, townId: 'T-F', town: 'Port Adair' })).toMatchObject({ hall: 'Municipal Auditorium' });
  });
  it('is on its town’s own stock, and torn the same way every time', () => {
    const stocks = ['T-A', 'T-B', 'T-C', 'T-D', 'T-E', 'T-F'].map((townId) => ticketFacts({ ...mil, townId }).stock);
    expect(new Set(stocks).size).toBe(6);
    expect(ticketFacts({ ...mil, townId: undefined }).stock).toMatch(/^#[0-9a-f]{6}$/);
    expect(ticketEdge(43, 1)).toBe(ticketEdge(43, 1));
    expect(ticketEdge(43, 1)).not.toBe(ticketEdge(43, 2));
    // Only the right edge is torn, by no more than 7px.
    for (const [, px] of ticketEdge(43, 3).matchAll(/calc\(100% - ([\d.]+)px\)/g)) { expect(Number(px)).toBeGreaterThanOrEqual(1); expect(Number(px)).toBeLessThanOrEqual(7); }
  });
});

describe('the big shows of a week', () => {
  it('are the nights off the road, in the order they ran', () => {
    expect(bigNights({ nights: [mil, lon, por] })).toEqual([por]);
    expect(bigNights({ nights: [mil, { ...por, capacity: 0 }] })).toEqual([]);
    expect(bigNights({ nights: [{ ...por, kind: 'tentpole' }] })).toHaveLength(1);
  });
});

describe('the notes in the margin', () => {
  it('say which nights sold out', () => {
    expect(fullHouses([mil, lon, por])).toBe('full house Sat.');
    expect(fullHouses([{ ...por, day: 'Mon', kind: 'loop' }, mil, por])).toBe('full houses Mon., Sat.');
    expect(fullHouses([mil, lon])).toBeNull();
    expect(fullHouses([{ ...mil, attendance: 2500 }, { ...lon, attendance: 600 }, por])).toBe('every house full');
    expect(fullHouses([{ ...mil, capacity: 0, attendance: 0 }])).toBeNull();
    expect(fullHouses([por])).toBe('full house Sat.');
    expect(fullHouses([{ ...por, day: 'Tue' }, { ...por, day: 'Wed' }, { ...por, day: 'Thu' }, mil])).toBe('full houses Tues., Wed., Thurs.');
  });
  it('date the page by its months', () => {
    expect(folioDate([40, 41, 42, 43])).toBe('1952, October');
    expect(folioDate([1, 2, 9])).toBe('1952, January to March');
    expect(folioDate([53, 54])).toBe('1953, January');
    expect(folioDate([])).toBe('');
  });
});

describe('the check stubs', () => {
  const check = (no: number, total: number): PayCheck => ({ id: `C${no}`, no, week: 43, guarantee: total, retainer: 0, nights: [], total });
  const checks = [check(1041, 142778), check(1042, 30000), check(1043, 41000), check(1049, 102177), check(1050, 100875), check(1051, 141257)];
  it('show the biggest checks first, and all of them in their own order when asked', () => {
    expect(STUBS).toBe(4);
    expect(stubPage(checks, false).map((c) => c.no)).toEqual([1041, 1051, 1049, 1050]);
    expect(stubPage(checks, true).map((c) => c.no)).toEqual([1041, 1042, 1043, 1049, 1050, 1051]);
    expect(stubPage([check(7, 5), check(6, 5)], false).map((c) => c.no)).toEqual([6, 7]);
  });
});
