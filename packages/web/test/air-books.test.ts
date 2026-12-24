import { describe, expect, it } from 'vitest';
import type { AirReason, Cents, Episode, EpisodeOffer } from '@payoff/engine';
import { airBooks, gotText, hopedText, seasonTotals, totalText } from '../src/air-books';

const road = { week: 7, day: 'Wed', townId: 'T-B', big: false, wanted: 300, seats: 700 }, saturday = { week: 8, day: 'Sat', townId: 'T-A', big: true, wanted: 1800, seats: 2000 };
const aired = (week: number, reason: AirReason, x: Partial<EpisodeOffer> = {}, audience = 24.04): Episode => ({
  week, day: 'Mon', townId: 'T-A', pickedBy: 'owner', bout: null, interview: null, audience,
  offer: { reason, form: 'brawl', names: ['a', 'b'], result: 'good', hoped: [0, 1], flopChance: 0.1, did: {}, ...(reason === 'show' ? { show: road } : {}), ...(reason === 'town' ? { townId: 'T-C' } : {}), ...x },
});
/** Ten people a night for each point of popularity. */
const nightly = (_town: string, _week: number, by: number) => by * 10;
const books = (...episodes: Episode[]) => airBooks(episodes, nightly);
const tickets = (count: number, dollars: number): NonNullable<EpisodeOffer['tickets']> => ({ count, cents: (dollars * 100) as Cents });

describe('what each broadcast did', () => {
  it('is counted in what it was for, newest first', () => {
    const rows = books(aired(5, 'audience', { hoped: [20, 28] }), aired(6, 'feud', { hoped: [-0.06, 0.28], did: { heat: 0.2149 } }), aired(7, 'star', { hoped: [5, 67], did: { power: 34.4, heat: 0.1 } }),
      aired(8, 'show', { hoped: [0.1, 0.25], did: { want: 0.12 }, tickets: tickets(84, 126) }), aired(9, 'town', { hoped: [-1, 2.5], did: { popularity: 1.2 } }));
    expect(rows.map((r) => r.week)).toEqual([9, 8, 7, 6, 5]);
    expect(rows.map((r) => r.got)).toEqual([12, 84, 34, 0.21, 24]);
    expect(rows.map((r) => gotText(r, 'standard'))).toEqual(['+12 a night', '84 tickets', '+34 Drawing Power', '+0.21 heat', '24.0']);
    expect(rows.map((r) => hopedText(r, 'standard'))).toEqual(['−10 to +25 a night', '+30 to +75 people', '+5 to +67', '−0.06 to +0.28', '20 to 28']);
  });
  it('is nothing for a broadcast nobody made, and leaves out one from before the offers', () => {
    expect(books(aired(5, 'star', { result: 'flop', missing: 'a' })).map((r) => gotText(r, 'easy'))).toEqual(['0 Drawing Power']);
    const { offer: _o, ...old } = aired(5, 'star');
    expect(books(old)).toEqual([]);
  });
  it('waits for a Saturday that’s still to come, and counts a lost one as nothing', () => {
    const [waits] = books(aired(7, 'show', { show: saturday, did: { want: 0.1 } })), [lost] = books(aired(7, 'show', { show: saturday, lost: true })), [flop] = books(aired(7, 'show', { show: saturday, result: 'flop', did: { want: 0 } }));
    expect(waits!.got).toBeNull();
    expect(gotText(waits!, 'standard')).toBe('Still to come');
    expect(lost!.got).toBe(0);
    expect(gotText(lost!, 'standard')).toBe('No tickets');
    expect(flop!.got).toBe(0);
    expect(gotText(books(aired(7, 'show', { tickets: tickets(1, 2) }))[0]!, 'standard')).toBe('1 ticket');
    expect(gotText(books(aired(7, 'show', { tickets: tickets(-20, -30) }))[0]!, 'standard')).toBe('−20 tickets');
  });
  it('has no hopes on Champion, and says heat and towns in a word', () => {
    const rows = books(aired(5, 'town', { did: { popularity: -1 } }), aired(6, 'feud', { did: { heat: 0.2 } }), aired(7, 'feud'), aired(8, 'star', { did: { power: 30 } }));
    expect(rows.map((r) => hopedText(r, 'hard'))).toEqual([null, null, null, null]);
    expect(rows.map((r) => gotText(r, 'hard'))).toEqual(['+30 Drawing Power', 'No change', 'Hotter', 'Colder']);
  });
});

describe('a Saturday the office charged more for', () => {
  const dearer = { show: saturday, tickets: { count: -30, cents: 100_000 as Cents, dearer: 25 as Cents }, did: { want: 0.12 } };
  it('is told in money, not in tickets', () => {
    const [r] = books(aired(7, 'show', dearer));
    expect(r!.got).toBe(0);
    expect(gotText(r!, 'standard')).toBe('Price and tickets, $1,000');
  });
  it('adds to the season without hiding the tickets', () => {
    const one = seasonTotals(books(aired(7, 'show', dearer))).show!, both = seasonTotals(books(aired(4, 'show', { tickets: tickets(84, 126) }), aired(7, 'show', dearer))).show!;
    expect(one).toEqual({ broadcasts: 1, got: 0, up: 1, cents: 100_000, dearer: true });
    expect(totalText('show', one, 'standard')).toBe('Price and tickets, $1,000');
    expect(both).toEqual({ broadcasts: 2, got: 84, up: 2, cents: 112_600, dearer: true });
    expect(totalText('show', both, 'standard')).toBe('84 tickets and dearer seats, $1,126');
  });
});

describe('what each reason brought in', () => {
  const rows = books(aired(1, 'feud', { did: { heat: 0.214 } }), aired(2, 'feud', { did: { heat: 0.214 }, tickets: tickets(12, 18) }), aired(3, 'feud', { result: 'flop', did: { heat: -0.05 } }),
    aired(4, 'show', { tickets: tickets(84, 126) }), aired(5, 'show', { show: saturday, lost: true }), aired(6, 'show', { show: saturday, did: { want: 0.1 } }),
    aired(7, 'audience', { tickets: tickets(-90, -113) }, 24), aired(8, 'audience', {}, 21.5), aired(9, 'town', { did: { popularity: 2 } }));
  const totals = seasonTotals(rows);
  it('adds up to the rows as they’re shown', () => {
    expect(totals).toEqual({
      feud: { broadcasts: 3, got: 0.37, up: 2, cents: 1800 }, show: { broadcasts: 3, got: 84, up: 1, cents: 12_600 },
      audience: { broadcasts: 2, got: 45.5, up: 2, cents: -11_300 }, town: { broadcasts: 1, got: 20, up: 1, cents: 0 },
    });
    for (const [reason, t] of Object.entries(totals)) expect(rows.filter((r) => r.offer.reason === reason).reduce((a, r) => a + (r.got ?? 0), 0)).toBeCloseTo(t.got, 6);
  });
  it('is told in what each is for, with what it did at the gate', () => {
    expect(totalText('feud', totals.feud!, 'standard')).toBe('+0.37 heat, and sold $18 in tickets');
    expect(totalText('show', totals.show!, 'standard')).toBe('84 tickets, $126');
    expect(totalText('audience', totals.audience!, 'standard')).toBe('22.8 on average, and cost you $113 in tickets');
    expect(totalText('town', totals.town!, 'standard')).toBe('+20 a night');
    expect(totalText('star', { broadcasts: 1, got: 0, up: 0, cents: 0 }, 'standard')).toBe('0 Drawing Power');
    expect(totalText('show', { broadcasts: 1, got: 0, up: 0, cents: 0 }, 'standard')).toBe('No tickets');
  });
  it('counts what worked on Champion, where heat and towns have no numbers', () => {
    expect(totalText('feud', totals.feud!, 'hard')).toBe('2 of 3 left it hotter, and sold $18 in tickets');
    expect(totalText('town', totals.town!, 'hard')).toBe('1 of 1 left it warmer');
    expect(totalText('show', totals.show!, 'hard')).toBe('84 tickets, $126');
  });
});
