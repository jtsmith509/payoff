/** An ordinary week's results (the text pilot, TEXT-PLAN §5): what the owner set, each result once, the hint and its detail. */
import { describe, expect, it } from 'vitest';
import { feudEndLine, ownerCalls, priceCallText, rosterCallText, soldCommon, soldTake, splitDecisions, thinTake } from '../src/results-copy';

describe("the week's results", () => {
  it('sorts the decision lines by kind, and an old report without kinds keeps every line as a call', () => {
    const s = splitDecisions([{ text: 'a' }, { text: 'b', kind: 'booker' }, { text: 'c', kind: 'money', go: 'books' }, { text: 'd', kind: 'territory', go: 'inbox' }]);
    expect(s.calls.map((l) => l.text)).toEqual(['a']);
    expect(s.booker.map((l) => l.text)).toEqual(['b']);
    expect(s.money.map((l) => l.text)).toEqual(['c']);
    expect(s.territory.map((l) => l.text)).toEqual(['d']);
    expect(splitDecisions([{ text: 'x' }, { text: 'y', go: 'books' }]).calls.map((l) => l.text)).toEqual(['x', 'y']);
    expect(splitDecisions(undefined).calls).toEqual([]);
  });
  it('says a price the owner changed, with what it drew', () => {
    expect(priceCallText({ which: 'Road', from: 175, to: 200, drew: '7,412 paid on the loop' })).toBe('Tickets $1.75 → $2.00 · 7,412 paid on the loop.');
    expect(priceCallText({ which: 'Saturday', from: 175, to: 250, drew: '3,104 paid' })).toBe('Saturday tickets $1.75 → $2.50 · 3,104 paid.');
  });
  it('says a signing or a release, and nothing when there was none', () => {
    expect(rosterCallText({ hired: ['Pete Rourke'], released: [] })).toBe('Signed Pete Rourke.');
    expect(rosterCallText({ hired: [], released: ['Al Burke', 'Dan Kosky'] })).toBe('Released Al Burke and Dan Kosky.');
    expect(rosterCallText({ hired: ['Pete Rourke'], released: ['Al Burke'] })).toBe('Signed Pete Rourke. Released Al Burke.');
    expect(rosterCallText({ hired: [], released: [] })).toBeNull();
  });
  it('groups ended feuds but keeps each actual reason', () => {
    const apart = { a: 'Conley', b: 'Novak', how: 'apart' as const };
    const other = { a: 'Wilder', b: 'Wade', how: 'apart' as const };
    expect(feudEndLine([apart])).toBe('Conley and Novak stopped working together.');
    expect(feudEndLine([apart, other])).toBe('Conley and Novak stopped working together. Wilder and Wade stopped working together.');
    expect(feudEndLine([{ ...apart, how: 'blowoff' }])).toBe('Conley and Novak settled their feud.');
    expect(feudEndLine([apart, { ...other, how: 'blowoff' }])).toBe('Wilder and Wade settled their feud. Conley and Novak stopped working together.');
    expect(feudEndLine([apart, { ...other, how: 'left' }, { a: 'E', b: 'F', how: 'dropped' }])).toBe('Conley and Novak stopped working together. Wilder and Wade ended their feud when one of them left the roster. The office dropped the feud between E and F.');
    expect(feudEndLine([])).toBeNull();
  });
  it('labels below forecast only beside the affected crowd and gives a real previous gate as detail', () => {
    const one = { name: 'Lone Pine', paid: 153, cap: 600 };
    expect(thinTake([one])).toEqual({ line: 'Lone Pine · 153 of 600', detail: null });
    expect(thinTake([{ ...one, below: true }]).line).toBe('Lone Pine · 153 of 600 · Below forecast');
    expect(thinTake([{ ...one, below: true, previous: 'Last visit at $2.25 · 190 paid' }]).detail).toBe('Lone Pine · Last visit at $2.25 · 190 paid');
    expect(thinTake([one, { name: 'Ashby', paid: 180, cap: 1700, below: true }]).line).toBe('Lone Pine · 153 of 600 · Ashby · 180 of 1,700 · Below forecast');
    expect(thinTake([{ ...one, below: false }])).toEqual(thinTake([one]));
    expect(thinTake([{ ...one, below: false }, { ...one, name: 'Ashby', below: true }]).detail).toBeNull();
  });
  it("names only what the owner's answer changed from the office's proposal", () => {
    const office = { ticketPrice: 175, saturdayPrice: 250, hire: 'pete', release: null };
    // Delegated: the answer is the proposal, so nothing is his, though the office signed a man (the final review).
    expect(ownerCalls(office, office)).toEqual({ road: false, sat: false, hire: null, release: null, visitor: false, bids: false });
    expect(ownerCalls(office, { ...office, ticketPrice: 200, release: 'al' })).toEqual({ road: true, sat: false, hire: null, release: 'al', visitor: false, bids: false });
    expect(ownerCalls(office, { ...office, hire: 'sam' })).toEqual({ road: false, sat: false, hire: 'sam', release: null, visitor: false, bids: false });
    // The scenario's answers are his only where they differ from what the office answered.
    const ask = { counter: true, towns: [] };
    expect(ownerCalls({ ...office, visitor: ask }, { ...office, visitor: { ...ask } }).visitor).toBe(false);
    expect(ownerCalls({ ...office, visitor: null }, { ...office, visitor: ask }).visitor).toBe(true);
    expect(ownerCalls({ ...office, bids: { counter: true } }, { ...office, bids: { counter: true } }).bids).toBe(false);
    expect(ownerCalls(office, { ...office, bids: { accept: 'keystone' } }).bids).toBe(true);
    expect(ownerCalls(office, { ...office, saturdayPrice: 300 }).sat).toBe(true);
    // A Saturday priced by the office's rule is the office's, whatever it comes to.
    expect(ownerCalls(office, { ...office, saturdayPrice: 300, saturdayBy: 'office' }).sat).toBe(false);
    expect(ownerCalls({ ticketPrice: 175 }, { ticketPrice: 175, saturdayPrice: null }).sat).toBe(false);
  });
});

describe('the sold-out takeaway remembers the visits before (Version 225)', () => {
  it('a first sell-out says what it means', () => {
    expect(soldTake({ towns: ['Port Quinlan'], price: '$2.00', runs: 1, was: null })).toEqual({
      text: 'Port Quinlan sold out at $2.00.', repeat: false });
  });
  it('a sell-out at the same price as the visit before says again and how long, and is a repeat', () => {
    expect(soldTake({ towns: ['Port Quinlan'], price: '$2.00', runs: 3, was: null })).toEqual({
      text: 'Port Quinlan · Third straight sellout', repeat: true });
    expect(soldTake({ towns: ['Port Quinlan', 'Millbrook'], price: '$2.00', runs: 2, was: null }).text).toMatch(/^$/);
    expect(soldTake({ towns: ['Port Quinlan'], price: '$2.00', runs: 14, was: null }).text).toMatch(/14th straight sellout/);
    expect(soldTake({ towns: ['Port Quinlan'], price: '$2.00', runs: 22, was: null }).text).toMatch(/22nd straight sellout/);
    expect(soldTake({ towns: ['Port Quinlan'], price: '$2.00', runs: 31, was: null }).text).toMatch(/31st straight sellout/);
  });
  it('several towns share a streak only when each has it (Version 225 review: Millbrook\'s first sell-out read as again)', () => {
    expect(soldCommon([{ runs: 2, was: null }, { runs: 1, was: null }])).toEqual({ runs: 1, was: null });
    expect(soldCommon([{ runs: 3, was: null }, { runs: 3, was: null }])).toEqual({ runs: 3, was: null });
    expect(soldCommon([{ runs: 2, was: 200 }, { runs: 2, was: 200 }])).toEqual({ runs: 2, was: 200 });
    expect(soldCommon([{ runs: 3, was: null }, { runs: 2, was: null }])).toEqual('mixed');
    expect(soldCommon([{ runs: 2, was: 200 }, { runs: 2, was: null }])).toEqual('mixed');
  });
  it('towns with different runs stay in the table', () => {
    expect(soldTake({ towns: ['Port Quinlan', 'Millbrook'], price: '$2.00', runs: 'mixed', was: null })).toEqual({
      text: '', repeat: true });
  });
  it('names a price cut in the right direction', () => {
    expect(soldTake({ towns: ['Port Quinlan'], price: '$2.00', runs: 2, was: '$2.25' }).text).toBe('Port Quinlan · Another sellout at $2.00, down from $2.25.');
  });
  it('a sell-out after a price change is news, not a repeat', () => {
    expect(soldTake({ towns: ['Port Quinlan'], price: '$2.25', runs: 2, was: '$2.00' })).toEqual({
      text: 'Port Quinlan · Another sellout at $2.25, up from $2.00.', repeat: false });
  });
});
