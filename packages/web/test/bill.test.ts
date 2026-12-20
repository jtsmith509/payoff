/** The Saturday show bill (I202): the public card from the main event down, kept as advertised, and the change of bill. */
import { describe, expect, it } from 'vitest';
import type { MatchBooking } from '@payoff/engine';
import { admission, billChanges, billFromReport, billOf, validShowBill, venueOf, type BillSource } from '../src/bill';
import type { MatchLine, NightLine, WeekReport } from '../src/report';

const NAMES: Record<string, string> = { a: 'Sid Tully', b: 'The Midnight Condor', c: 'Lefty Logan', d: 'Professor Kruger', e: 'Rocky Oakes', f: 'Otto Rourke', g: 'Red Dalton' };
const src = (over: Partial<BillSource> = {}): BillSource => ({
  week: 47, kind: 'big', townId: 'T-A', town: 'Port Quinlan', capacity: 4000, price: 150, promotion: 'Port Quinlan Wrestling', short: 'PQW',
  name: (id) => NAMES[id] ?? id, title: (m) => (m.title ? 'For the Port Quinlan Heavyweight Championship' : undefined), attraction: (id) => id === 'd', ...over,
});
const bout = (id: string, a: string, b: string, more: Partial<MatchBooking> = {}): MatchBooking => ({ id, wrestlers: [a, b], plannedWinner: a, finish: 'clean', minutes: 12, ...more });
/** A card as it runs: opener first, main event last. */
const CARD = [bout('C47-B-1', 'e', 'f'), bout('C47-B-2', 'c', 'd', { stip: 'cage' }), bout('C47-B-3', 'a', 'b', { title: 'belt', blowoff: true })];
const line = (id: string, a: string, b: string, ids: [string, string]): MatchLine => ({ id, slot: '', a, b, ids, winner: a, finish: 'clean', minutes: 12, blowoff: false, critic: 3, official: null, broken: false });
const report = (matches: MatchLine[], night: Partial<NightLine> = {}): WeekReport => ({
  week: 47, label: '', cancelled: [], cashBefore: 0, cashAfter: 0, budget: null, folded: false, items: [], feudsEnded: [],
  nights: [{ day: 'Tue', town: 'Millbrook', townId: 'T-B', kind: 'loop', attendance: 1000, capacity: 2500, gate: 150_000, matches: [] },
    { day: 'Sat', town: 'Port Quinlan', townId: 'T-A', kind: 'big', attendance: 3000, capacity: 4000, gate: 450_000, matches, ...night }],
} as unknown as WeekReport);

describe('the show bill', () => {
  it('bills the card from the main event down, with its billing and no results', () => {
    const b = billOf(CARD, src());
    expect(b.date).toBe('1952-11-22');
    expect(b.venue.name).toBe('Port Quinlan Memorial Hall');
    expect(b.bouts.map((x) => `${x.a} vs ${x.b}`)).toEqual(['Sid Tully vs The Midnight Condor', 'Lefty Logan vs Professor Kruger', 'Rocky Oakes vs Otto Rourke']);
    expect(b.bouts[0]!.title).toBe('For the Port Quinlan Heavyweight Championship');
    expect(b.bouts[1]).toMatchObject({ stip: 'STEEL CAGE', attraction: true });
    expect(b.bouts[2]!.title).toBeUndefined();
    // The public card only: nothing about who wins, how, for how long, or whether it ends the feud.
    expect(JSON.stringify(b)).not.toMatch(/plannedWinner|finish|minutes|blowoff/);
    expect(validShowBill(b)).toBe(true);
    expect(validShowBill({ ...b, bouts: [{ ...b.bouts[0], ids: ['a'] }] })).toBe(false);
    expect(validShowBill({ ...b, date: 'Nov. 22' })).toBe(false);
  });
  it('keeps the names as billed that week, and the hall for any town', () => {
    const b = billOf(CARD, src({ name: (id) => (id === 'a' ? 'Kid Tully' : NAMES[id]!) }));
    expect(b.bouts[0]!.a).toBe('Kid Tully');
    expect(venueOf('T-E', 'Lone Pine').name).toBe('Lone Pine Grange Hall');
    expect(venueOf('T-Z', 'Bayport')).toMatchObject({ name: 'Bayport Municipal Auditorium', street: 'Main Street' });
    expect(admission(150)).toBe('$1.50');
    expect(admission(75)).toBe('75¢');
  });
  it('sees a substitute on the night as a change of bill, by match and wrestler', () => {
    const b = billOf(CARD, src());
    const asBilled = [line('C47-B-1', 'Rocky Oakes', 'Otto Rourke', ['e', 'f']), line('C47-B-2', 'Lefty Logan', 'Professor Kruger', ['c', 'd']), line('C47-B-3', 'Sid Tully', 'The Midnight Condor', ['b', 'a'])];
    expect(billChanges(b, report(asBilled))).toEqual([]);
    const archived = asBilled.map(m => { const copy = { ...m }; delete copy.id; return copy; });
    expect(billChanges(b, report(archived))).toEqual([]);
    expect(billChanges(b, report([archived[0]!, ...asBilled.slice(1)]))).toEqual([]);
    const sub = [asBilled[0]!, asBilled[1]!, line('C47-B-3', 'Red Dalton', 'The Midnight Condor', ['g', 'b'])];
    expect(billChanges(b, report(sub))).toEqual([{ id: 'C47-B-3', was: ['Sid Tully', 'The Midnight Condor'], now: ['Red Dalton', 'The Midnight Condor'] }]);
    expect(billChanges(b, report(asBilled.slice(1)))).toEqual([{ id: 'C47-B-1', was: ['Rocky Oakes', 'Otto Rourke'], now: null }]);
    expect(billChanges(b, undefined)).toEqual([]);
  });
  it('sets an older week\'s bill from its night, marked as not advertised', () => {
    const rep = report([line('C47-B-1', 'Rocky Oakes', 'Otto Rourke', ['e', 'f']), line('C47-B-2', 'Sid Tully', 'The Midnight Condor', ['a', 'b'])]);
    const b = billFromReport(rep, { date: '1952-11-22', price: 150, promotion: 'Port Quinlan Wrestling', short: 'PQW' })!;
    expect(b.advertised).toBe(false);
    expect(b.bouts[0]!.a).toBe('Sid Tully');
    expect(b.venue.name).toBe('Port Quinlan Memorial Hall');
    expect(billChanges(b, rep)).toEqual([]);
    expect(validShowBill(b)).toBe(true);
  });
});
