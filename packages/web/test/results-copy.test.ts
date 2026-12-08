/** An ordinary week's results (the text pilot, TEXT-PLAN §5): what the owner set, each result once, the hint and its detail. */
import { describe, expect, it } from 'vitest';
import { feudEndLine, priceCallText, rosterCallText, splitDecisions, thinTake } from '../src/results-copy';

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
});
