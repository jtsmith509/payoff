/**
 * Step-2 rules beyond the worked week: big-show and tentpole weeks, the
 * substitution ladder, emergency cards, suspension, folding, retirement, and a
 * property test over random weeks (ledger, payouts, appearances, Longevity).
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { calendarWeek, cents, tick, type SimEvent, type SimHooks, type World, type WrestlerState } from '@payoff/engine';
import { C, TOWNS, WEEK23_ROWS, WRESTLERS, card, fixtureWorld, hooks } from './fixtures/territory';

const ofType = (events: readonly SimEvent[], type: SimEvent['type']) => events.filter((e) => e.type === type);
const week23Card: SimHooks['bookCards'] = () => ({ loop: card('C23-L', 'loop', WEEK23_ROWS) });
const injureOn = (day: string, id: string, drop: number): SimHooks['rollInjuries'] => ({ match, night }) =>
  night.day === day && match.wrestlers.includes(id) ? [{ wrestlerId: id, drop }] : [];
const withStatus = (ids: readonly string[], patch: Partial<WrestlerState>) => WRESTLERS.map((w) => (ids.includes(w.id) ? { ...w, ...patch } : w));

describe('big-show and tentpole weeks (O1, O2)', () => {
  it('week 4: Tue–Fri on the loop card, Saturday big show in Town A; every town once; 5 nights for a wrestler on both cards', () => {
    const { events, summary } = tick(fixtureWorld({ week: 3 }), { constants: C, hooks: hooks() });
    expect(summary.calendar.isBigShowWeek).toBe(true);
    expect(summary.nights.map((n) => `${n.day}:${n.townId}:${n.cardId}`)).toEqual(['Tue:T-B:C4-L', 'Wed:T-C:C4-L', 'Thu:T-D:C4-L', 'Fri:T-E:C4-L', 'Sat:T-A:C4-B']);
    expect([...ofType(events, 'show').map((e) => e.payload.townId)].sort()).toEqual(TOWNS.map((t) => t.id));
    expect(summary.appearances.W01).toBe(5);
    expect(ofType(events, 'show').find((e) => e.day === 'Sat')!.payload.kind).toBe('big');
  });

  it('refusal checks: the loop main event plus every big-show match', () => {
    const { events } = tick(fixtureWorld({ week: 3 }), { constants: C, hooks: hooks() });
    const checks = ofType(events, 'refusal_check');
    expect(checks.filter((e) => e.payload.cardId === 'C4-L')).toHaveLength(1);
    expect(checks.filter((e) => e.payload.cardId === 'C4-B')).toHaveLength(6);
    expect(checks.filter((e) => e.payload.cardId === 'C4-B').every((e) => e.payload.stakes === 1)).toBe(true); // clean big-show losses
  });

  it('week 51 is the tentpole: big card kind "tentpole", stakes 1.5 for a clean loss', () => {
    const { events } = tick(fixtureWorld({ week: 50 }), { constants: C, hooks: hooks() });
    expect(ofType(events, 'show').find((e) => e.day === 'Sat')!.payload.kind).toBe('tentpole');
    expect(ofType(events, 'refusal_check').filter((e) => e.payload.cardId === 'C51-B').every((e) => e.payload.stakes === 1.5)).toBe(true);
  });

  it('booking the wrong cards for the calendar is rejected', () => {
    const loopOnly: SimHooks['bookCards'] = ({ calendar }) => ({ loop: card(`C${calendar.week}-L`, 'loop', WEEK23_ROWS) });
    expect(() => tick(fixtureWorld({ week: 3 }), { constants: C, hooks: hooks({ bookCards: loopOnly }) })).toThrow(/big-show week/);
    const withBig: SimHooks['bookCards'] = () => ({ loop: card('L', 'loop', WEEK23_ROWS), big: card('B', 'big', WEEK23_ROWS) });
    expect(() => tick(fixtureWorld({ week: 22 }), { constants: C, hooks: hooks({ bookCards: withBig }) })).toThrow(/no big show/);
    const wrongKind: SimHooks['bookCards'] = () => ({ loop: card('L', 'loop', WEEK23_ROWS), big: card('B', 'big', WEEK23_ROWS) });
    expect(() => tick(fixtureWorld({ week: 50 }), { constants: C, hooks: hooks({ bookCards: wrongKind }) })).toThrow(/kind/);
  });

  it('a full year has 12 big shows, one of them the tentpole, and every town sees 52 shows', () => {
    let world: World = fixtureWorld({ week: 0 });
    const saturdays: string[] = [];
    const perTown: Record<string, number> = {};
    for (let i = 0; i < 52; i++) {
      const r = tick(world, { constants: C, hooks: hooks() });
      for (const e of ofType(r.events, 'show')) {
        perTown[e.payload.townId as string] = (perTown[e.payload.townId as string] ?? 0) + 1;
        if (e.day === 'Sat') saturdays.push(`${r.summary.calendar.weekOfYear}:${e.payload.kind}`);
      }
      world = r.world;
    }
    expect(saturdays).toEqual(['4:big', '8:big', '12:big', '17:big', '21:big', '25:big', '30:big', '34:big', '38:big', '43:big', '47:big', '51:tentpole']);
    expect(Object.values(perTown)).toEqual([52, 52, 52, 52, 52]);
    expect(world.week).toBe(52);
  });
});

describe('substitution ladder and emergency cards (O4)', () => {
  it('no opposite-alignment substitute → a same-alignment substitute, flagged', () => {
    // Spare heel W14 suspended, so the only spare is face W07 against face W03.
    const w = fixtureWorld({ wrestlers: withStatus(['W14'], { status: 'suspended', suspendedWeeksLeft: 1 }) });
    const { events } = tick(w, { constants: C, hooks: hooks({ bookCards: week23Card, rollInjuries: injureOn('Wed', 'W10', 11) }) });
    const s = ofType(events, 'substitution');
    expect(s.map((e) => [e.day, e.payload.in, e.payload.sameAlignment])).toEqual([['Thu', 'W07', true], ['Fri', 'W07', true]]);
  });

  it('no substitute at all → the match is dropped for the rest of the week; positions recompute on the smaller card', () => {
    const w = fixtureWorld({ wrestlers: withStatus(['W07', 'W14'], { status: 'suspended', suspendedWeeksLeft: 1 }) });
    const { events, summary, ledger } = tick(w, { constants: C, hooks: hooks({ bookCards: week23Card, rollInjuries: injureOn('Wed', 'W10', 11) }) });
    expect(ofType(events, 'match_dropped').map((e) => [e.day, e.payload.matchId])).toEqual([['Thu', 'C23-L-4']]);
    expect(summary.nights.map((n) => n.matches)).toEqual([6, 6, 6, 5, 5]);
    expect(summary.appearances.W03).toBe(3); // his opponent lost his match too
    // Thursday's 5-match card: the old 5th-from-top (W05 vs W12) is now 4th (0.3), W04 vs W11 now third (0.4).
    const thu = ofType(events, 'match_result').filter((e) => e.day === 'Thu');
    expect(thu.map((e) => e.payload.position)).toEqual(['opener', 'fourth', 'third', 'semi', 'main']);
    expect(ledger.filter((e) => e.account === 'payoff' && e.day === 'Thu')).toHaveLength(10);
    expect(ofType(events, 'roster_shortage')).toHaveLength(0);
  });

  it('a 4-match card that loses a match with no substitute runs as a 3-match emergency card, logged once', () => {
    const rows = WEEK23_ROWS.slice(2); // 4 matches: W04/W11, W03/W10, W02/W09, W01/W08
    const w = fixtureWorld({ wrestlers: withStatus(['W05', 'W06', 'W07', 'W12', 'W13', 'W14'], { status: 'suspended', suspendedWeeksLeft: 1 }) });
    const { events, summary } = tick(w, { constants: C, hooks: hooks({ bookCards: () => ({ loop: card('C23-L', 'loop', rows) }), rollInjuries: injureOn('Tue', 'W10', 9) }) });
    expect(summary.nights.map((n) => [n.matches, n.emergency])).toEqual([[4, false], [4, false], [3, true], [3, true], [3, true]]);
    const shortage = ofType(events, 'roster_shortage');
    expect(shortage).toHaveLength(1);
    expect(shortage[0]).toMatchObject({ day: 'Wed', payload: { matches: 3, minimum: 4 } });
  });

  it('a minor injury (drop < 8) costs Longevity but the wrestler keeps working', () => {
    const { events, summary } = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: week23Card, rollInjuries: injureOn('Mon', 'W10', 5) }) });
    expect(summary.appearances.W10).toBe(5);
    expect(summary.longevity.W10!.injury).toBe(5);
    expect(ofType(events, 'substitution')).toHaveLength(0);
  });

  it('a card below the minimum at booking is rejected (the booker must build a legal card)', () => {
    const short: SimHooks['bookCards'] = () => ({ loop: card('L', 'loop', WEEK23_ROWS.slice(0, 3)) });
    expect(() => tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: short }) })).toThrow(/below the minimum/);
  });
});

describe('suspension (spec §5.6, §4.13)', () => {
  it('a suspended wrestler gets no retainer, is never offered as a substitute and cannot be booked', () => {
    const w = fixtureWorld({ wrestlers: withStatus(['W14'], { status: 'suspended', suspendedWeeksLeft: 1 }) });
    const r = tick(w, { constants: C, hooks: hooks({ bookCards: week23Card }) });
    const retainers = r.ledger.filter((e) => e.account === 'retainer').map((e) => e.party);
    expect(retainers).toHaveLength(13);
    expect(retainers).not.toContain('W14');
    const booksSuspended: SimHooks['bookCards'] = () => ({ loop: card('L', 'loop', [['W07', 'W14', 'W07', 'clean', 8], ...WEEK23_ROWS.slice(1)]) });
    expect(() => tick(w, { constants: C, hooks: hooks({ bookCards: booksSuspended }) })).toThrow(/suspended/);
  });
});

describe('folding (spec §5.7)', () => {
  it('cash below zero at the weekly fold check folds the promotion: a terminal state with a settlement record, no drift, no more ticks', () => {
    const w = fixtureWorld({ promotion: { cash: cents(50_000) } });
    let driftCalls = 0;
    const r = tick(w, { constants: C, hooks: hooks({ bookCards: week23Card, attendance: () => 0, weeklyLongevityDrift: () => (driftCalls++, -1) }) });
    expect(r.summary.folded).toBe(true);
    expect(r.world.status).toBe('folded');
    expect(r.summary.closingCash).toBeLessThan(0);
    const fold = ofType(r.events, 'fold');
    expect(fold).toHaveLength(1);
    expect(fold[0]!.payload).toMatchObject({ cash: r.summary.closingCash, settlement: { week: 23, openingCash: 50_000, closingCash: r.summary.closingCash } });
    expect(driftCalls).toBe(0);
    expect(r.summary.openingCash + r.ledger.reduce((a, e) => a + e.amount, 0)).toBe(r.summary.closingCash);
    expect(() => tick(r.world, { constants: C, hooks: hooks() })).toThrow(/folded/);
  });

  it('cash can dip below zero mid-week without folding; only the weekly check counts', () => {
    const r = tick(fixtureWorld({ promotion: { cash: cents(100) } }), { constants: C, hooks: hooks({ bookCards: week23Card }) });
    expect(r.summary.folded).toBe(false);
    expect(r.summary.closingCash).toBeGreaterThan(0);
  });
});

describe('retirement timing (spec §0; O3, O11)', () => {
  it('an injury that takes Longevity below the F− edge retires him at the start of next week; he gets that week\'s retainer, not the next', () => {
    const w = fixtureWorld({ wrestlers: WRESTLERS.map((x) => (x.id === 'W10' ? { ...x, longevity: 14 } : x)) });
    const h = hooks({ bookCards: week23Card, rollInjuries: injureOn('Mon', 'W10', 10), weeklyLongevityDrift: () => 0 });
    const r1 = tick(w, { constants: C, hooks: h });
    expect(r1.world.wrestlers.W10).toMatchObject({ longevity: 4, pendingRetirement: true, status: 'active' });
    expect(r1.ledger.filter((e) => e.account === 'retainer' && e.party === 'W10')).toHaveLength(1);
    const r2 = tick(r1.world, { constants: C, hooks: hooks() });
    expect(ofType(r2.events, 'retirement').map((e) => e.participants)).toEqual([['W10']]);
    expect(r2.world.wrestlers.W10!.status).toBe('retired');
    expect(r2.world.promotion!.roster).not.toContain('W10');
    expect(r2.ledger.filter((e) => e.party === 'W10')).toHaveLength(0);
  });

  it('the threshold is the F− edge 100/15, not 6.67: Longevity 6.668 does not retire', () => {
    const w = fixtureWorld({ wrestlers: WRESTLERS.map((x) => (x.id === 'W07' ? { ...x, longevity: 6.668 } : x)) });
    const r = tick(w, { constants: C, hooks: hooks({ bookCards: week23Card, weeklyLongevityDrift: () => 0 }) });
    expect(r.world.wrestlers.W07!.pendingRetirement).toBe(false);
    const w2 = fixtureWorld({ wrestlers: WRESTLERS.map((x) => (x.id === 'W07' ? { ...x, longevity: 6.666 } : x)) });
    expect(tick(w2, { constants: C, hooks: hooks({ bookCards: week23Card, weeklyLongevityDrift: () => 0 }) }).world.wrestlers.W07!.pendingRetirement).toBe(true);
  });
});

describe('property: random weeks always reconcile', () => {
  it('ledger balances, payoffs sum to each pool, each town once, appearances ≤ nights, Longevity = start − injuries + drift', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 103 }),
        fc.array(fc.double({ min: 0, max: 1, noNaN: true }), { minLength: 6, maxLength: 6 }),
        fc.array(fc.record({ day: fc.constantFrom('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'), who: fc.constantFrom(...WRESTLERS.map((x) => x.id)), drop: fc.double({ min: 0.5, max: 16, noNaN: true }) }), { maxLength: 4 }),
        fc.double({ min: -0.5, max: 0.5, noNaN: true }),
        (startWeek, fill, injuries, drift) => {
          const w = fixtureWorld({ week: startWeek });
          const r = tick(w, {
            constants: C,
            hooks: hooks({
              attendance: ({ town, night }) => Math.floor(town.capacity * fill[['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(night.day)]!),
              rollInjuries: ({ match, night }) => injuries.filter((i) => i.day === night.day && match.wrestlers.includes(i.who)).map((i) => ({ wrestlerId: i.who, drop: i.drop })),
              weeklyLongevityDrift: () => drift,
            }),
          });
          const { ledger, summary, events } = r;
          if (summary.openingCash + ledger.reduce((a, e) => a + e.amount, 0) !== summary.closingCash) return false;
          for (const n of summary.nights) {
            const paid = -ledger.filter((e) => e.account === 'payoff' && e.day === n.day).reduce((a, e) => a + e.amount, 0);
            if (paid !== n.payoffPool) return false;
          }
          const towns = ofType(events, 'show').map((e) => e.payload.townId as string).sort();
          if (JSON.stringify(towns) !== JSON.stringify(TOWNS.map((t) => t.id))) return false;
          if (Object.values(summary.appearances).some((a) => a > summary.nights.length)) return false;
          for (const x of WRESTLERS) {
            const L = summary.longevity[x.id]!;
            const expected = Math.min(100, Math.max(0, Math.max(0, 60 - L.injury) + L.drift));
            if (Math.abs(r.world.wrestlers[x.id]!.longevity - expected) > 1e-9) return false;
            if (L.injury < 0) return false;
          }
          return calendarWeek(startWeek + 1).week === summary.calendar.week;
        },
      ),
      { numRuns: 200 },
    );
  });
});
