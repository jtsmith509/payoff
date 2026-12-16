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
    expect(priceCallText({ which: 'Road', from: 175, to: 200, drew: '7,412 paid on the loop' })).toBe('Road price $1.75 → $2.00: 7,412 paid on the loop.');
    expect(priceCallText({ which: 'Saturday', from: 175, to: 250, drew: '3,104 paid' })).toBe('Saturday price $1.75 → $2.50: 3,104 paid.');
  });
  it('says a signing or a release, and nothing when there was none', () => {
    expect(rosterCallText({ hired: ['Pete Rourke'], released: [] })).toBe('Signed Pete Rourke.');
    expect(rosterCallText({ hired: [], released: ['Al Burke', 'Dan Kosky'] })).toBe('Released Al Burke and Dan Kosky.');
    expect(rosterCallText({ hired: ['Pete Rourke'], released: ['Al Burke'] })).toBe('Signed Pete Rourke. Released Al Burke.');
    expect(rosterCallText({ hired: [], released: [] })).toBeNull();
  });
  it('gives the feuds that ended in one line', () => {
    expect(feudEndLine([{ a: 'Conley', b: 'Novak', how: 'apart' }, { a: 'Wilder', b: 'Wade', how: 'apart' }])).toBe('Conley–Novak and Wilder–Wade are over: they stopped working together.');
    expect(feudEndLine([{ a: 'Conley', b: 'Novak', how: 'apart' }])).toBe('Conley–Novak is over: they stopped working together.');
    expect(feudEndLine([{ a: 'Conley', b: 'Novak', how: 'blowoff' }])).toBe('Conley–Novak was blown off.');
    expect(feudEndLine([{ a: 'Conley', b: 'Novak', how: 'apart' }, { a: 'Wilder', b: 'Wade', how: 'blowoff' }])).toBe('Wilder–Wade was blown off. Conley–Novak is over: they stopped working together.');
    expect(feudEndLine([{ a: 'A', b: 'B', how: 'apart' }, { a: 'C', b: 'D', how: 'apart' }, { a: 'E', b: 'F', how: 'apart' }])).toBe('A–B, C–D and E–F are over: they stopped working together.');
    expect(feudEndLine([])).toBeNull();
  });
  it('the hint is the town and the figure, with what it means folded', () => {
    const one = [{ name: 'Lone Pine', paid: 153, cap: 600 }];
    expect(thinTake({ towns: one, verdict: 'under', again: false })).toEqual({ line: "Lone Pine: 153 of 600, under the forecast. One visit isn't a trend.", detail: 'Under the forecast means a worse night than the price and the card called for.' });
    expect(thinTake({ towns: one, verdict: 'under', again: true }).line).toBe('Lone Pine: 153 of 600, under the forecast. It came in under it on the last visit too.');
    expect(thinTake({ towns: one, verdict: null, again: false })).toEqual({ line: 'Lone Pine: 153 of 600.', detail: null });
    expect(thinTake({ towns: [...one, { name: 'Ashby', paid: 180, cap: 700 }], verdict: 'under', again: false }).line).toBe("Lone Pine 153 of 600 · Ashby 180 of 700: under the forecast. One visit isn't a trend.");
    expect(thinTake({ towns: one, verdict: 'about', again: false }).line).toBe('Lone Pine: 153 of 600, about what the office forecast.');
    expect(thinTake({ towns: one, verdict: 'some', again: false }).line).toBe('Lone Pine: 153 of 600, partly foreseen by the office.');
    expect(thinTake({ towns: one, verdict: 'about', again: false }).detail).toMatch(/^The office forecast about that crowd/);
    expect(thinTake({ towns: one, verdict: 'some', again: false }).detail).toMatch(/^Some of that the office foresaw/);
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
    expect(soldTake({ towns: ['Harbor City'], price: '$2.00', runs: 1, was: null })).toEqual({
      text: 'Harbor City sold out at $2.00, so demand there ran above the hall. The price is yours to weigh against the crowd.', repeat: false });
  });
  it('a sell-out at the same price as the visit before says again and how long, and is a repeat', () => {
    expect(soldTake({ towns: ['Harbor City'], price: '$2.00', runs: 3, was: null })).toEqual({
      text: 'Harbor City sold out again at $2.00, the third visit running at that price. A full hall turns people away; the price is yours to weigh.', repeat: true });
    expect(soldTake({ towns: ['Harbor City', 'Millbrook'], price: '$2.00', runs: 2, was: null }).text).toMatch(/^Harbor City and Millbrook sold out again at \$2\.00, the second visit running/);
    expect(soldTake({ towns: ['Harbor City'], price: '$2.00', runs: 14, was: null }).text).toMatch(/the 14th visit running/);
    expect(soldTake({ towns: ['Harbor City'], price: '$2.00', runs: 22, was: null }).text).toMatch(/the 22nd visit running/);
    expect(soldTake({ towns: ['Harbor City'], price: '$2.00', runs: 31, was: null }).text).toMatch(/the 31st visit running/);
  });
  it('several towns share a streak only when each has it (Version 225 review: Millbrook\'s first sell-out read as again)', () => {
    expect(soldCommon([{ runs: 2, was: null }, { runs: 1, was: null }])).toEqual({ runs: 1, was: null });
    expect(soldCommon([{ runs: 3, was: null }, { runs: 3, was: null }])).toEqual({ runs: 3, was: null });
    expect(soldCommon([{ runs: 2, was: 200 }, { runs: 2, was: 200 }])).toEqual({ runs: 2, was: 200 });
    expect(soldCommon([{ runs: 3, was: null }, { runs: 2, was: null }])).toEqual('mixed');
    expect(soldCommon([{ runs: 2, was: 200 }, { runs: 2, was: null }])).toEqual('mixed');
  });
  it('towns that each sold out before, on different runs, say again without a count', () => {
    expect(soldTake({ towns: ['Harbor City', 'Millbrook'], price: '$2.00', runs: 'mixed', was: null })).toEqual({
      text: 'Harbor City and Millbrook sold out again at $2.00: each sold out on its visit before as well, so demand there still runs above the hall.', repeat: false });
  });
  it('a sell-out after a price change is news, not a repeat', () => {
    expect(soldTake({ towns: ['Harbor City'], price: '$2.25', runs: 2, was: '$2.00' })).toEqual({
      text: 'Harbor City sold out again at $2.25, after $2.00 on the visit before: demand still ran above the hall.', repeat: false });
  });
});
