/** What made a broadcast's audience, taken apart (the TV audit): an hour's second bout is its own part, not "known faces". */
import { AUDIENCE, SECOND_BOUT, type Episode } from '@payoff/engine';
import { describe, expect, it } from 'vitest';
import { airedCell, episodeParts, outlookRange } from '../src/episode-parts';

const names = { nameOf: (id: string) => id.toUpperCase(), starText: (s: number | null) => `${s}★` };
const bout = (a: string, b: string, stars: number, decisive = true) => ({ matchId: `${a}${b}`, wrestlers: [a, b] as [string, string], winnerId: a, finish: 'clean' as const, starsRaw: stars, decisive });
const ep = (patch: Partial<Episode>): Episode => ({ week: 30, day: 'Mon', townId: 't1', pickedBy: 'owner', bout: null, interview: null, audience: AUDIENCE.base, ...patch }) as Episode;

describe('a broadcast taken apart', () => {
  it('counts an hour\'s second bout at its own weight, so known faces are only what is left', () => {
    const first = AUDIENCE.perStar * 3 + AUDIENCE.decisive, second = SECOND_BOUT * AUDIENCE.perStar * 2, faces = 0.8;
    const e = ep({ bout: bout('a', 'b', 3), second: bout('c', 'd', 2, false), audience: AUDIENCE.base + first + second + faces });
    const parts = episodeParts(e, undefined, names);
    const two = parts.find((p) => p.what === 'the second bout\'s 2★');
    expect(two?.v).toBeCloseTo(second, 5);
    expect(parts.find((p) => p.what === 'known faces')?.v).toBeCloseTo(faces, 5);
  });
  it('an episode without a second bout has no such part', () => {
    const e = ep({ bout: bout('a', 'b', 3), audience: AUDIENCE.base + AUDIENCE.perStar * 3 + AUDIENCE.decisive });
    expect(episodeParts(e, undefined, names).some((p) => p.what.startsWith('the second bout'))).toBe(false);
  });
});

describe('a broadcast in the Books', () => {
  const finish = (f: string) => (f === 'clean' ? 'clean' : f);
  const b1 = { a: 'Hale', b: 'Boyle', finish: 'clean' }, b2 = { a: 'Weasel', b: 'Calder', finish: 'dq' };
  it('lists both of an hour\'s bouts and the interview', () => {
    expect(airedCell({ bout: b1, second: b2, interview: { name: 'Vane' } }, finish)).toBe('Hale vs Boyle (clean) · Weasel vs Calder (dq) · Vane talks');
  });
  it('says no bout when none aired, and names the station when asked', () => {
    expect(airedCell({ bout: null, interview: { name: 'Vane' } }, finish)).toBe('no bout · Vane talks');
    expect(airedCell({ bout: b1, interview: null }, finish, 'Channel 6')).toBe('Channel 6: Hale vs Boyle (clean)');
    // A broadcast for something is often no match at all (I439).
    expect(airedCell({ bout: null, interview: null }, finish, 'Channel 6', 'Hale and Boyle get into it')).toBe('Channel 6: Hale and Boyle get into it');
  });
});

describe('the desk\'s audience forecast', () => {
  it('adds an hour\'s second bout at its own weight, as the station counts it (the TV audit)', () => {
    const one = outlookRange(10, { low: 2, high: 3, won: AUDIENCE.decisive }, null);
    expect(one).toEqual({ low: 10 + AUDIENCE.perStar * 2 + AUDIENCE.decisive, high: 10 + AUDIENCE.perStar * 3 + AUDIENCE.decisive });
    const two = outlookRange(10, { low: 2, high: 3, won: AUDIENCE.decisive }, { low: 1, high: 2 });
    expect(two.low).toBeCloseTo(one.low + SECOND_BOUT * AUDIENCE.perStar * 1, 5);
    expect(two.high).toBeCloseTo(one.high + SECOND_BOUT * AUDIENCE.perStar * 2, 5);
  });
  it('with no bouts the forecast is the fixed part alone', () => {
    expect(outlookRange(12.5, null, null)).toEqual({ low: 12.5, high: 12.5 });
  });
});
