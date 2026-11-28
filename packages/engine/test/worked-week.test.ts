/**
 * The brief's worked week (§3a) with the overrides amendment (design/m1a-overrides.md):
 * week 23, an ordinary June week. Six-match loop card; main event Dolan (face)
 * over Sabre (heel) by DQ. A midcard heel (Rocco Bruno, W10) takes an 11-point
 * injury on Wednesday and misses Thursday and Friday; the booker substitutes.
 */
import { describe, expect, it } from 'vitest';
import { formatCents, splitPayoffs, tick, type SimEvent, type TickResult } from '@payoff/engine';
import { C, FIXED_ATTENDANCE, TOWNS, WEEK23_ROWS, card, fixtureWorld, hooks } from './fixtures/territory';

const DRIFT = -0.05;

function runWeek23(): { before: ReturnType<typeof fixtureWorld>; result: TickResult } {
  const before = fixtureWorld({ week: 22 });
  const result = tick(before, {
    constants: C,
    hooks: hooks({
      bookCards: () => ({ loop: card('C23-L', 'loop', WEEK23_ROWS) }),
      rollInjuries: ({ match, night }) => (night.day === 'Wed' && match.wrestlers.includes('W10') ? [{ wrestlerId: 'W10', drop: 11 }] : []),
      weeklyLongevityDrift: () => DRIFT,
    }),
  });
  return { before, result };
}

const ofType = (events: readonly SimEvent[], type: SimEvent['type']) => events.filter((e) => e.type === type);

describe('worked week 23 (brief §3a + overrides amendment)', () => {
  const { before, result } = runWeek23();
  const { events, ledger, summary, world } = result;

  it('is an ordinary week: five nights, Mon A … Fri E', () => {
    expect(summary.calendar).toMatchObject({ week: 23, month: 6, weekOfMonth: 2, isBigShowWeek: false });
    expect(summary.nights.map((n) => `${n.day}:${n.townId}`)).toEqual(['Mon:T-A', 'Tue:T-B', 'Wed:T-C', 'Thu:T-D', 'Fri:T-E']);
  });

  it('start of week: one refusal check, on Sabre in the main event, stakes 0.3 × 0.3 = 0.09, no refusal; then cards lock', () => {
    const checks = ofType(events, 'refusal_check');
    expect(checks).toHaveLength(1);
    expect(checks[0]!.payload).toMatchObject({ loser: 'W08', matchId: 'C23-L-6', refused: false });
    expect(checks[0]!.payload.stakes).toBeCloseTo(0.09, 12);
    const order = events.map((e) => e.type);
    expect(order.indexOf('refusal_check')).toBeLessThan(order.indexOf('cards_locked'));
    expect(order.indexOf('cards_locked')).toBeLessThan(order.indexOf('show'));
  });

  it('each of the five towns sees exactly one show', () => {
    const towns = ofType(events, 'show').map((e) => e.payload.townId);
    expect([...towns].sort()).toEqual(TOWNS.map((t) => t.id));
  });

  it('Dolan and Sabre each work 5 nights; the injured wrestler works 3; his substitute works 2; the spare face works none', () => {
    expect(summary.appearances.W01).toBe(5);
    expect(summary.appearances.W08).toBe(5);
    expect(summary.appearances.W10).toBe(3);
    expect(summary.appearances.W14).toBe(2);
    expect(summary.appearances.W07).toBeUndefined();
    for (const id of ['W02', 'W03', 'W04', 'W05', 'W06', 'W09', 'W11', 'W12', 'W13']) expect(summary.appearances[id], id).toBe(5);
  });

  it('the injury is charged once, on Wednesday, and sidelines him for Thursday and Friday', () => {
    const injuries = ofType(events, 'injury');
    expect(injuries).toHaveLength(1);
    expect(injuries[0]).toMatchObject({ day: 'Wed', participants: ['W10'] });
    expect(injuries[0]!.payload).toMatchObject({ drop: 11, longevityBefore: 60, longevityAfter: 49, unavailableRestOfWeek: true });
  });

  it('he is replaced on Thursday and Friday (2 substitutions, each logged) by a heel, keeping a face-vs-heel match', () => {
    const subsEv = ofType(events, 'substitution');
    expect(subsEv.map((e) => [e.day, e.payload.out, e.payload.in, e.payload.continuing, e.payload.sameAlignment])).toEqual([
      ['Thu', 'W10', 'W14', false, false],
      ['Fri', 'W10', 'W14', true, false],
    ]);
    const thu = ofType(events, 'match_result').filter((e) => e.day === 'Thu' && e.payload.matchId === 'C23-L-4');
    expect(thu[0]!.participants).toEqual(['W03', 'W14']);
    expect(thu[0]!.payload.winnerId).toBe('W14'); // the substitute inherits the booked win
    expect(ofType(events, 'match_dropped')).toHaveLength(0);
  });

  it('the injury costs exactly 11 Longevity in total, recorded separately from ordinary drift', () => {
    expect(summary.longevity.W10).toEqual({ injury: 11, drift: expect.closeTo(DRIFT, 12) });
    expect(world.wrestlers.W10!.longevity).toBeCloseTo(60 - 11 + DRIFT, 12);
    expect(summary.longevity.W01).toEqual({ injury: 0, drift: expect.closeTo(DRIFT, 12) });
    expect(world.wrestlers.W01!.longevity).toBeCloseTo(60 + DRIFT, 12);
  });

  it('every payout reconciles: each night\'s payoffs sum exactly to its pool and go only to that night\'s card', () => {
    for (const n of summary.nights) {
      const pay = ledger.filter((e) => e.account === 'payoff' && e.day === n.day);
      expect(-pay.reduce((a, e) => a + e.amount, 0), n.day).toBe(n.payoffPool);
      expect(pay).toHaveLength(12);
      const paid = new Set(pay.map((e) => e.party));
      expect(paid.has('W10'), n.day).toBe(['Mon', 'Tue', 'Wed'].includes(n.day));
      expect(paid.has('W14'), n.day).toBe(['Thu', 'Fri'].includes(n.day));
      expect(paid.has('W07')).toBe(false);
    }
  });

  it('nightly revenue and costs match hand calculation', () => {
    const mon = summary.nights[0]!;
    // 2,400 × $1.50; concessions 2,400 × $0.25; pool 35%; rent $250 + 10%; travel 14 crew × $15; production $100 (costs ×5, O87).
    expect(mon).toMatchObject({ attendance: 2400, gate: 360_000, concessions: 60_000, payoffPool: 126_000, rent: 61_000, travel: 21_000, production: 10_000, net: 202_000 });
    expect(summary.nights.map((n) => n.attendance)).toEqual(TOWNS.map((t) => FIXED_ATTENDANCE[t.id]));
    expect(summary.nights.map((n) => n.payoffPool)).toEqual([126_000, 78_750, 57_750, 36_750, 19_950]);
  });

  it('retainers are charged once per roster wrestler, staff once, promotion and overhead once', () => {
    const weekly = ledger.filter((e) => e.day === null);
    const retainers = weekly.filter((e) => e.account === 'retainer');
    expect(retainers.map((e) => e.party)).toEqual(before.promotion!.roster);
    expect(retainers.every((e) => e.amount === -7_500)).toBe(true);
    expect(weekly.filter((e) => e.account !== 'retainer').map((e) => [e.account, e.amount])).toEqual([
      ['staff_booker', -75_000],
      ['staff_announcer', -37_500],
      ['promotion', -37_500],
      ['overhead', -50_000],
    ]);
  });

  it('the ledger balances to the cent: opening + Σ entries = closing = $10,686.00', () => {
    const sum = ledger.reduce((a, e) => a + e.amount, 0);
    expect(summary.openingCash).toBe(1_000_000);
    expect(summary.openingCash + sum).toBe(summary.closingCash);
    expect(world.promotion!.cash).toBe(summary.closingCash);
    // Nights: 9,120 gate + 1,520 concessions − 3,192 payoffs − 2,162 rent − 1,050 travel − 500 production = 3,736.
    // Week: − 1,050 retainers − 1,125 staff − 375 promotion − 500 overhead = −3,050. Net +686 (costs ×5, O87).
    expect(formatCents(summary.closingCash)).toBe('$10,686.00');
    expect(ledger.every((e) => Number.isInteger(e.amount))).toBe(true);
  });

  it('payoff weights use frozen start-of-week Star Power and card position', () => {
    const mon = ledger.filter((e) => e.account === 'payoff' && e.day === 'Mon');
    const pos = [0.15, 0.2, 0.3, 0.4, 0.6, 1.0];
    const recipients = WEEK23_ROWS.flatMap(([a, b], i) => [a, b].map((id) => ({ id, wPos: pos[i]!, starPower: before.wrestlers[id]!.starPower })));
    const expected = splitPayoffs(126_000 as never, recipients);
    expect(mon.map((e) => [e.party, -e.amount])).toEqual(expected.map((p) => [p.id, p.amount]));
    const dolan = mon.find((e) => e.party === 'W01')!;
    const opener = mon.find((e) => e.party === 'W13')!;
    expect(-dolan.amount).toBeGreaterThan(-opener.amount * 5);
  });

  it('the world advances one week; the input world is untouched; events and ledger have contiguous IDs', () => {
    expect(world.week).toBe(23);
    expect(before.week).toBe(22);
    expect(before.wrestlers.W10!.longevity).toBe(60);
    expect(before.promotion!.cash).toBe(1_000_000);
    expect(events.map((e) => e.id)).toEqual(events.map((_, i) => `E${i + 1}`));
    expect(ledger.map((e) => e.seq)).toEqual(ledger.map((_, i) => i + 1));
    expect(world.nextEventSeq).toBe(events.length + 1);
  });

  it('determinism: the same world and hooks give byte-identical results', () => {
    const again = runWeek23().result;
    expect(JSON.stringify(again)).toBe(JSON.stringify(result));
  });
});
