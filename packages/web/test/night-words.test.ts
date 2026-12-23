/** The booker's words for a night (I411): what happened to a match that surprised, the likely length, and the gamble's line. */
import { describe, expect, it } from 'vitest';
import type { NightCause } from '@payoff/engine';
import { gambleLine, likelyMinutes, minutesText, nightLine, tiredLine } from '../src/night-words';

type Turn = -1 | 0 | 1;
/** A match booked for 18 that ran long, short or near, with its turn and cause. */
const line = (length: 'long' | 'short' | 'near', turn: Turn, cause?: NightCause) => nightLine({
  minutes: { long: 24, short: 12, near: 20 }[length], booked: 18, broken: false, ...(turn || cause ? { night: { turn, ...(cause ? { cause } : {}) } } : {}),
});

describe('the booker’s line', () => {
  it('says what happened', () => {
    expect(line('long', 1)).toBe('It caught fire and kept going.');
    expect(line('long', 0)).toBe('It ran long, and was no better or worse for it.');
    expect(line('long', -1)).toBe('It went long and dragged.');
    expect(line('short', 1)).toBe('Short, and it tore the house down.');
    expect(line('short', 0)).toBe('It ended early, and was no better or worse for it.');
    expect(line('short', -1)).toBe('It never got going.');
    expect(line('near', 1)).toBe('Everything clicked.');
    expect(line('near', -1)).toBe('It fell flat.');
  });

  it('adds why when something made the difference', () => {
    const said: Array<['long' | 'short' | 'near', Turn, NightCause, string]> = [
      ['long', 1, 'full', 'They had a full house with them and kept going.'], ['long', 0, 'full', 'A full house kept them going.'],
      ['short', 1, 'full', 'Short, and it had a full house on its feet.'], ['near', 1, 'full', 'A full house lifted it.'],
      ['long', -1, 'thin', 'It dragged in front of a thin house.'], ['short', 0, 'thin', 'They finished early in front of a thin house.'],
      ['short', -1, 'thin', 'It never got going in front of a thin house.'], ['near', -1, 'thin', 'A thin house took the life out of it.'],
      ['long', -1, 'after', 'It dragged after the match before it.'], ['short', 0, 'after', 'They had a hard act to follow and finished early.'],
      ['short', -1, 'after', 'It never got going after the match before it.'], ['near', -1, 'after', 'They had a hard act to follow.'],
      ['near', 1, 'together', 'They worked well together all night.'], ['near', -1, 'apart', 'They worked against each other, and it showed.'],
    ];
    for (const [length, turn, cause, words] of said) expect(line(length, turn, cause), `${length}/${turn}/${cause}`).toBe(words);
  });

  it('says the card ran long for a cut main event, whatever else happened', () => {
    for (const [length, turn] of [['short', -1], ['short', 0], ['near', -1]] as const) expect(line(length, turn, 'cut')).toBe('The card ran long, so the main event was cut short.');
  });

  it('keeps the result when a damaged report names an unknown cause', () => {
    expect(line('long', 1, 'unknown' as NightCause)).toBe('It caught fire and kept going.');
  });

  it('gives no cause it has no words for', () => {
    expect(line('short', 0, 'full')).toBe('It ended early, and was no better or worse for it.');
    expect(line('long', 0, 'thin')).toBe('It ran long, and was no better or worse for it.');
  });

  it('says nothing on an ordinary night, about a broken finish, or for an older report', () => {
    expect(nightLine({ minutes: 20, booked: 18, broken: false })).toBeNull();
    expect(nightLine({ minutes: 18, broken: false })).toBeNull();
    expect(nightLine({ minutes: 28, booked: 18, broken: true })).toBeNull();
  });
});

describe('a match booked past the pair’s stamina', () => {
  it('says they tired only when it ran past it', () => {
    expect(tiredLine({ minutes: 26, tiredAfter: 23 }, true)).toBe('Booked long for this pair: they tired before the end, and the match paid for it.');
    expect(tiredLine({ minutes: 23, tiredAfter: 23 }, true)).toBe('Booked long for this pair, and the match paid for it.');
    expect(tiredLine({ minutes: 14, tiredAfter: 23 }, true)).toBe('Booked long for this pair, and the match paid for it.');
  });

  it('keeps the old words in an older career, and says nothing inside the stamina', () => {
    expect(tiredLine({ minutes: 26, tiredAfter: 23 }, false)).toBe('Ran long: this pair tired before the end, and the match paid for the extra minutes.');
    expect(tiredLine({ minutes: 26 }, true)).toBeNull();
  });
});

describe('minutes', () => {
  it('shows the booking beside a length 6 or more minutes off it', () => {
    expect(minutesText({ minutes: 24, booked: 18 })).toBe('24 (booked 18)');
    expect(minutesText({ minutes: 12, booked: 18 })).toBe('12 (booked 18)');
    expect(minutesText({ minutes: 23, booked: 18 })).toBe('23');
    expect(minutesText({ minutes: 18 })).toBe('18');
  });

  it('gives a fixed length once, with the right unit', () => {
    expect(likelyMinutes({ low: 1, high: 1 })).toBe('Likely 1 minute');
    expect(likelyMinutes({ low: 2, high: 2 })).toBe('Likely 2 minutes');
  });

  it('words a likely length and a gamble', () => {
    expect(likelyMinutes({ low: 13, high: 23 })).toBe('Likely 13–23 minutes');
    expect(gambleLine('nodq')).toBe('No DQ can go either way.');
    expect(gambleLine('cage')).toBe('A cage can go either way.');
    expect(gambleLine('falls')).toBeNull();
    expect(gambleLine(undefined)).toBeNull();
  });
});
