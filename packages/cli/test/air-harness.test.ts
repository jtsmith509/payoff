/** `sim air` (I439): the broadcast's plans played out over whole careers, and what they came to. */
import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { AIR_PLANS, airReport, measureWorth, playPlans, type AirRow } from '../src/air-harness';

const c = loadPinnedConstants(), WEEKS = 20;
const rows = Object.fromEntries(playPlans(3, AIR_PLANS, c, WEEKS).map((r) => [r.plan, r])) as Record<(typeof AIR_PLANS)[number], AirRow>;

describe('the broadcast harness', () => {
  it('has every plan play its own reason whenever the week offers it, and the audience when it does not', () => {
    for (const plan of ['audience', 'feud', 'star', 'show', 'town'] as const) {
      const { shows } = rows[plan];
      expect(shows.length).toBeGreaterThan(10);
      expect(shows.map((s) => s.reason)).toEqual(shows.map((s) => (s.offered.includes(plan) ? plan : 'audience')));
    }
    expect(rows.never.shows.filter((s) => s.reason === 'audience' && s.offered.length > 1)).toEqual([]);
    expect(new Set(rows.booker.shows.map((s) => s.reason)).size).toBeGreaterThan(1);
  });

  it('gives the same row for the same seed', () => {
    expect(playPlans(3, ['reader'], c, WEEKS)).toEqual([rows.reader]);
  });

  it('keeps a career that says no off the air, over the same weeks', () => {
    expect(rows.none.shows).toEqual([]);
    expect(rows.none.renewed).toBe(false);
    expect(new Set(AIR_PLANS.map((p) => rows[p].from)).size).toBe(1);
    expect(new Set(AIR_PLANS.map((p) => rows[p].cash[0])).size).toBe(1);
    expect(rows.none.cash).toHaveLength(2);
  });

  it('plays today’s television beside it: the old pick on the air, and none of the offers', () => {
    expect(rows.today.shows).toEqual([]);
    expect(rows.today.hash).not.toBe(rows.none.hash);
    expect(rows.today.hash).not.toBe(rows.booker.hash);
  });

  it('judges a broadcast that stopped to ask on its chances after the answer', () => {
    const asked = rows.booker.shows.filter((s) => s.moment !== null);
    expect(asked.length).toBeGreaterThan(0);
    for (const s of asked) {
      if (s.moment === 'safe') expect(s.flop).not.toBe(s.shown.flop); else expect(s.fire).toBeGreaterThan(s.shown.fire);
    }
    for (const s of rows.booker.shows.filter((x) => x.moment === null)) expect([s.flop, s.fire]).toEqual([s.shown.flop, s.shown.fire]);
  });

  it('writes every limit with what it came to', () => {
    const text = airReport(Object.values(rows), c).text;
    for (const limit of ['No single offer is best', 'A mix that reads the week', 'Renewed on the booker’s picks', 'Renewed always going for the audience', 'Renewed never going for it',
      'A year’s cash on the booker’s picks', 'A year’s cash for a good reader', 'Flops', 'Catches fire', 'Extra breakout stars', 'Match ratings', 'The range holds the result', 'The chance of a flop']) expect(text).toContain(limit);
  });

  it('puts a price on a feud’s heat, a wrestler’s Star Power and a town’s popularity', () => {
    const rows = measureWorth(3, c, 4);
    expect(rows.length).toBeGreaterThan(1);
    for (const r of rows) for (const x of [r.heat, r.power, r.popularity]) expect(Number.isFinite(x)).toBe(true);
  });

  it('keeps the first deal’s verdict after the station comes back with another', () => {
    // Territory 2 never goes for the audience. The station drops it after 13 weeks and tries again a year later.
    const [row] = playPlans(2, ['never'], c, 104), weeks = row!.shows.map((s) => s.week);
    expect(weeks[12]).toBe(row!.from + 12);
    expect(weeks[13]).toBeGreaterThan(row!.from + 52);
    expect(row!.renewed).toBe(false);
    expect(row!.seasons[1]).toBeGreaterThan(0);
  });
});
