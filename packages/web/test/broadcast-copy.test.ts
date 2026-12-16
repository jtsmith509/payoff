/** The broadcast desk's words (the text pilot, TEXT-PLAN §4): choices named by what they do, audiences against a target. */
import { describe, expect, it } from 'vitest';
import { airNote, airWhen, choiceTitle, counterTarget, reachText } from '../src/broadcast-copy';

describe('the broadcast desk', () => {
  it('names each choice by what it does', () => {
    expect(choiceTitle('clean')).toBe('Settles a pairing');
    expect(choiceTitle('dirty')).toBe('Settles a pairing');
    expect(choiceTitle('dq')).toBe('Keeps the rematch open');
    expect(choiceTitle('draw')).toBe('Keeps the rematch open');
    expect(choiceTitle(null)).toBe('Interview only');
  });
  it('says whether an audience range reaches the counter week target', () => {
    expect(reachText({ low: 18.4, high: 20.1 }, null)).toBe('18.4–20.1');
    expect(reachText({ low: 18.4, high: 20.1 }, 22.5)).toBe('18.4–20.1, short of 22.5');
    expect(reachText({ low: 21.1, high: 23.4 }, 22.5)).toBe('21.1–23.4, can reach 22.5');
    expect(reachText({ low: 22.6, high: 24 }, 22.5)).toBe('22.6–24.0, clears 22.5');
    expect(reachText({ low: 19, high: 19 }, null)).toBe('19.0');
  });
  it('a station goes out live on the loop night; a network airs in its slot, filmed on the loop night (the TV audit)', () => {
    expect(airWhen(null, 'Monday', 'Harbor City')).toBe('goes out live Monday from Harbor City');
    expect(airWhen('Saturday 7:00–8:00 p.m.', 'Monday', 'Harbor City')).toBe('goes out Saturday 7:00–8:00 p.m., filmed Monday in Harbor City');
    expect(airWhen('Saturday 11:00–11:30 p.m.', 'Tuesday', null)).toBe('goes out Saturday 11:00–11:30 p.m., filmed Tuesday');
    expect(airNote(null, 'Mon', 'Harbor City')).toBe('Live Mon from Harbor City');
    expect(airNote('Saturday 7:00–8:00 p.m.', 'Mon', 'Harbor City')).toBe('Filmed Mon in Harbor City for Saturday 7:00–8:00 p.m.');
  });
  it('the counter week\'s target: gone after an outright accept, "your counter" only with one out (the TV audit)', () => {
    expect(counterTarget({ recordWeek: false, accepted: false, counterOut: true }, 22.5)).toBeNull();
    expect(counterTarget({ recordWeek: true, accepted: true, counterOut: false }, 22.5)).toBeNull();
    expect(counterTarget({ recordWeek: true, accepted: true, counterOut: true }, 22.5)).toBeNull();
    expect(counterTarget({ recordWeek: true, accepted: false, counterOut: true }, 22.5)).toBe('This week\'s audience answers your counter: 22.5 or better.');
    expect(counterTarget({ recordWeek: true, accepted: false, counterOut: false }, 22.5)).toBe('This week\'s audience goes on the record a counter is judged by: 22.5 or better.');
  });
});
