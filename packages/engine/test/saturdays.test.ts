/**
 * Added Saturdays (D192): a scenario can schedule a big card in a named town on any week but the tentpole's. It takes
 * that town's loop night, as the monthly show takes Monday's in Town A; a world without them plays as before.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, attractionFee, calendarOf, cents, calendarWeek, generateWorld, managerAnswer, managerProblems, tick, weekNights,
  type Attraction, type LedgerEntry, type SimHooks, type VisitorAsk,
  type SimEvent, type World,
} from '../src';

const C = loadPinnedConstants();
const id = (seed: number) => ({ seed, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C), scenarioId: STANDARD_SCENARIO });
const days = (week: number, s?: Parameters<typeof calendarWeek>[1]) => weekNights(calendarWeek(week, s)).map((n) => `${n.day}:${'ABCDE'[n.townIndex]}${n.card === 'big' ? '*' : ''}`).join(' ');

describe('the calendar with added Saturdays', () => {
  it('an added Saturday in Town B takes Tuesday\'s night; the week is a big week', () => {
    const s = [{ week: 23, townIndex: 1 }];
    expect(days(23)).toBe('Mon:A Tue:B Wed:C Thu:D Fri:E');
    expect(days(23, s)).toBe('Mon:A Wed:C Thu:D Fri:E Sat:B*');
    expect(calendarWeek(23, s)).toMatchObject({ isBigShowWeek: true, isTentpole: false, bigTownIndex: 1, added: true });
  });
  it('on a monthly big week it is that month\'s show, moved to its town; in Town A it changes nothing', () => {
    expect(days(25, [{ week: 25, townIndex: 1 }])).toBe('Mon:A Wed:C Thu:D Fri:E Sat:B*');
    expect(calendarWeek(25, [{ week: 25, townIndex: 1 }]).added).toBeUndefined();
    expect(calendarWeek(25, [{ week: 25, townIndex: 0 }])).toEqual(calendarWeek(25));
  });
  it('never moves the tentpole, and other weeks read as the monthly calendar', () => {
    const s = [{ week: 51, townIndex: 2 }, { week: 23, townIndex: 1 }];
    expect(calendarWeek(51, s)).toEqual(calendarWeek(51));
    expect(calendarWeek(24, s)).toEqual(calendarWeek(24));
    expect(calendarOf({ saturdays: s }, 23)).toEqual(calendarWeek(23, s));
    expect(calendarOf({}, 23)).toEqual(calendarWeek(23));
  });
});

describe('a world with added Saturdays', () => {
  const play = (world: World, weeks: number) => {
    const events: SimEvent[] = [];
    for (let k = 0; k < weeks; k++) { const r = tick(world, { constants: C, hooks: DEFAULT_HOOKS }); events.push(...r.events); world = r.world; }
    return { world, events };
  };
  it('runs three Saturdays in a row, one in Town B, and the booker books a big card each week', () => {
    const base = generateWorld(id(3), C);
    const townB = base.towns[1]!.id;
    const world: World = { ...base, saturdays: [{ week: 2, townIndex: 0 }, { week: 3, townIndex: 1 }, { week: 4, townIndex: 0 }] };
    const { events } = play(world, 5);
    const sats = events.filter((e) => e.type === 'match_result' && e.payload.cardKind === 'big');
    const weeks = [...new Set(sats.map((e) => e.week))];
    expect(weeks).toEqual([2, 3, 4]);
    const week3 = events.filter((e) => e.type === 'show' && e.week === 3).map((e) => `${e.day}:${e.payload.townId === townB ? 'B' : 'x'}:${e.payload.kind}`);
    expect(week3).toContain('Sat:B:big');
    expect(week3.some((x) => x.startsWith('Tue'))).toBe(false);
    expect(week3).toHaveLength(5);
  });
  it('a world without them plays exactly as before', () => {
    const a = play(generateWorld(id(4), C), 6), b = play({ ...generateWorld(id(4), C), saturdays: [] }, 6);
    expect(JSON.stringify(b.events)).toBe(JSON.stringify(a.events));
  });
});

describe('a visiting star\'s terms (D192)', () => {
  it('pays his guarantee and share of the gate for each night he works, in place of his payoff and weekly pay', () => {
    const base = generateWorld(id(5), C);
    const star = base.promotion!.roster[0]!;
    const deal = { guarantee: cents(40000), share: 0.2, over: cents(100000) };
    const world: World = { ...base, wrestlers: { ...base.wrestlers, [star]: { ...base.wrestlers[star]!, attraction: { hook: 'a national star', from: 1, to: 1, dates: 1, appeal: 0.6, deal } } } };
    const r = tick(world, { constants: C, hooks: DEFAULT_HOOKS });
    const mine = r.ledger.filter((e) => e.party === star);
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((e) => e.account === 'attraction_fee')).toBe(true);
    for (const e of mine) {
      const gate = r.ledger.find((x) => x.account === 'gate' && x.day === e.day)!.amount;
      expect(-e.amount).toBe(attractionFee(deal, gate));
    }
    const settled = r.events.filter((e) => e.type === 'night_settled' && e.payload.attractionFee);
    expect(settled.length).toBe(mine.length);
    expect(r.world.promotion!.cash - world.promotion!.cash).toBe(r.ledger.reduce((a, e) => a + e.amount, 0));
  });
  it('on a Saturday week works the Saturday only, and is paid from its gate', () => {
    const base = generateWorld(id(5), C);
    const star = base.promotion!.roster[0]!;
    const deal = { guarantee: cents(40000), share: 0.2, over: cents(100000) };
    const world: World = { ...base, saturdays: [{ week: 1, townIndex: 0 }], wrestlers: { ...base.wrestlers, [star]: { ...base.wrestlers[star]!, attraction: { hook: 'a national star', from: 1, to: 1, dates: 1, appeal: 0.6, deal } } } };
    const r = tick(world, { constants: C, hooks: DEFAULT_HOOKS });
    const worked = r.events.filter((e) => e.type === 'match_result' && e.participants.includes(star));
    const mine = r.ledger.filter((e) => e.party === star);
    expect(mine).toHaveLength(1);
    const sat = r.events.find((e) => e.type === 'show' && e.payload.kind === 'big')!;
    expect(mine[0]!.day).toBe(sat.day);
    const gate = r.ledger.find((x) => x.account === 'gate' && x.day === sat.day)!.amount;
    expect(-mine[0]!.amount).toBe(attractionFee(deal, gate));
    expect(worked.map((e) => e.day)).toEqual([sat.day]);
  });
});

describe('the visiting star\'s manager (D192)', () => {
  const play = (world: World, weeks: number) => {
    const events: SimEvent[] = [], ledger: LedgerEntry[] = [];
    for (let k = 0; k < weeks; k++) { const r = tick(world, { constants: C, hooks: DEFAULT_HOOKS }); events.push(...r.events); ledger.push(...r.ledger); world = r.world; }
    return { world, events, ledger };
  };
  const bars = { house: 3000, stars: 3, fee: cents(25000) };
  it('answers a loss by the record: once, for the last date, for a local who drew well and had a good match', () => {
    const first = { house: 3400, stars: 3.5 };
    expect(managerAnswer({ datesLeft: 1, askedBefore: false, first }, bars)).toEqual({ agreed: true, fee: cents(25000) });
    expect(managerAnswer({ datesLeft: 1, askedBefore: true, first }, bars)).toEqual({ agreed: false, reason: 'asked_before' });
    expect(managerAnswer({ datesLeft: 2, askedBefore: false, first }, bars)).toEqual({ agreed: false, reason: 'not_last_date' });
    expect(managerAnswer({ datesLeft: 1, askedBefore: false, first: null }, bars)).toEqual({ agreed: false, reason: 'never_met' });
    expect(managerAnswer({ datesLeft: 1, askedBefore: false, first: { house: 2000, stars: 4 } }, bars)).toEqual({ agreed: false, reason: 'drew_poorly' });
    expect(managerAnswer({ datesLeft: 1, askedBefore: false, first: { house: 3400, stars: 2 } }, bars)).toEqual({ agreed: false, reason: 'poor_match' });
  });
  it('refuses a loss he hasn\'t agreed and the loop on a Saturday week; a DQ, a draw or an agreed loss is fine', () => {
    const deal = { guarantee: cents(40000), share: 0.2, over: cents(100000) };
    const vane: Attraction = { hook: 'a national star', from: 5, to: 7, dates: 3, deal };
    const at = (a: Attraction) => (id: string) => (id === 'V' ? a : undefined);
    const card = (kind: string, plannedWinner: string, finish: 'clean' | 'dirty' | 'dq' | 'draw') => ({ id: kind, kind, matches: [{ id: `${kind}-1`, wrestlers: ['L', 'V'] as const, plannedWinner, finish }] });
    expect(managerProblems([card('big', 'L', 'clean')], at(vane), 5, true)).toEqual(["big-1: V's manager hasn't agreed to a loss"]);
    expect(managerProblems([card('big', 'L', 'dq'), card('big', 'L', 'draw'), card('big', 'V', 'dirty')], at(vane), 5, true)).toEqual([]);
    expect(managerProblems([card('big', 'L', 'clean')], at({ ...vane, lossAgreed: { week: 5, fee: cents(1) } }), 5, true)).toEqual([]);
    expect(managerProblems([card('big', 'L', 'clean')], at({ ...vane, lossAgreed: { week: 6, fee: cents(1) } }), 5, true)).toHaveLength(1);
    expect(managerProblems([card('loop', 'V', 'clean')], at(vane), 5, true)).toEqual(['loop-1: V works the Saturday only on a Saturday week']);
    expect(managerProblems([card('loop', 'V', 'clean')], at(vane), 5, false)).toEqual([]);
    expect(managerProblems([card('big', 'L', 'clean')], at({ hook: 'a touring giant', from: 5, to: 7 }), 5, true)).toEqual([]);
  });
  const visiting = (seed: number, lossWeek?: number, weakest = false) => {
    const base = generateWorld(id(seed), C);
    const star = [...base.promotion!.roster].sort((a, b) => (base.wrestlers[b]!.starPower - base.wrestlers[a]!.starPower) * (weakest ? -1 : 1))[0]!;
    const deal = { guarantee: cents(40000), share: 0.2, over: cents(100000) };
    const attraction: Attraction = { hook: 'a national star', from: 2, to: 4, dates: 3, appeal: 0.6, deal, ...(lossWeek ? { lossAgreed: { week: lossWeek, fee: cents(25000) } } : {}) };
    const world: World = { ...base, saturdays: [{ week: 2, townIndex: 0 }, { week: 3, townIndex: 1 }, { week: 4, townIndex: 0 }], wrestlers: { ...base.wrestlers, [star]: { ...base.wrestlers[star]!, attraction } } };
    return { world, star, deal };
  };
  it('the booker keeps his rules: the Saturday only, never a loss, his terms once a date', () => {
    for (const [seed, weakest] of [[6, false], [7, false], [8, true], [9, true]] as const) {
      const { world, star, deal } = visiting(seed, undefined, weakest);
      const r = play(world, 5);
      const his = r.events.filter((e) => e.type === 'match_result' && e.participants.includes(star));
      expect([...new Set(his.map((e) => e.week))]).toEqual([2, 3, 4]);
      expect(his.every((e) => e.payload.cardKind === 'big')).toBe(true);
      expect(his.every((e) => e.payload.winnerId === star || e.payload.finish === 'dq' || e.payload.finish === 'draw')).toBe(true);
      expect(r.events.some((e) => e.type === 'refusal_check' && e.payload.loser === star)).toBe(false);
      const fees = r.ledger.filter((e) => e.party === star);
      expect(fees.map((e) => e.week)).toEqual([2, 3, 4]);
      for (const e of fees) expect(-e.amount).toBe(attractionFee(deal, r.ledger.find((x) => x.account === 'gate' && x.day === e.day && x.week === e.week)!.amount));
    }
  });
  const asking = (asks: Record<number, VisitorAsk>): SimHooks => ({ ...DEFAULT_HOOKS, ownerDecisions: (i) => ({ ...DEFAULT_HOOKS.ownerDecisions(i), ...(asks[i.view.calendar.week] ? { visitor: asks[i.view.calendar.week] } : {}) }) });
  const run = (world: World, weeks: number, hooks: SimHooks) => {
    const events: SimEvent[] = [], ledger: LedgerEntry[] = [];
    for (let k = 0; k < weeks; k++) { const r = tick(world, { constants: C, hooks }); events.push(...r.events); ledger.push(...r.ledger); world = r.world; }
    return { world, events, ledger };
  };
  it('the owner moves a later date to another town; this week\'s or a week that isn\'t his is refused', () => {
    const { world, star } = visiting(6);
    const r = run(world, 3, asking({ 1: { id: star, towns: [{ week: 3, townIndex: 2 }] } }));
    expect(r.world.saturdays).toEqual([{ week: 2, townIndex: 0 }, { week: 3, townIndex: 2 }, { week: 4, townIndex: 0 }]);
    const sat3 = r.events.find((e) => e.type === 'show' && e.week === 3 && e.payload.kind === 'big')!;
    expect(sat3.payload.townId).toBe(world.towns[2]!.id);
    expect(r.events.find((e) => e.type === 'visitor')!.payload.towns).toEqual([{ week: 3, townIndex: 2 }]);
    expect(() => run(world, 2, asking({ 2: { id: star, towns: [{ week: 2, townIndex: 1 }] } }))).toThrow(/can't be moved/);
    expect(() => run(world, 1, asking({ 1: { id: star, towns: [{ week: 5, townIndex: 1 }] } }))).toThrow(/isn't one of the star's dates/);
  });
  it('the counteroffer is taken once, before his first date', () => {
    const base = visiting(6);
    const counter = { guarantee: cents(20000), share: 0.4, over: cents(100000) };
    const w0 = base.world.wrestlers[base.star]!;
    const world: World = { ...base.world, wrestlers: { ...base.world.wrestlers, [base.star]: { ...w0, attraction: { ...w0.attraction!, counter } } } };
    const r = run(world, 3, asking({ 1: { id: base.star, counter: true } }));
    expect(r.world.wrestlers[base.star]!.attraction!.deal).toEqual(counter);
    const fees = r.ledger.filter((e) => e.party === base.star);
    for (const e of fees) expect(-e.amount).toBe(attractionFee(counter, r.ledger.find((x) => x.account === 'gate' && x.day === e.day && x.week === e.week)!.amount));
    expect(() => run(world, 3, asking({ 3: { id: base.star, counter: true } }))).toThrow(/closed with the first date/);
  });
  it('a loss asked for at his last date is answered by his first match with the local; the answer is final', () => {
    const base = visiting(6);
    const w0 = base.world.wrestlers[base.star]!;
    const manager = { house: 0, stars: -Infinity, fee: cents(25000) };
    const world: World = { ...base.world, wrestlers: { ...base.world.wrestlers, [base.star]: { ...w0, attraction: { ...w0.attraction!, manager } } } };
    const two = run(world, 3, DEFAULT_HOOKS);
    const met = two.world.wrestlers[base.star]!.attraction!.met!;
    expect(met.length).toBeGreaterThan(0);
    expect(met[0]!.week).toBe(2);
    const local = met[0]!.id;
    // Too early: his second date isn't his last.
    const early = run(world, 3, asking({ 3: { id: base.star, loss: { local } } }));
    expect(early.events.find((e) => e.type === 'visitor')!.payload).toMatchObject({ local, agreed: false, reason: 'not_last_date' });
    expect(() => run(early.world, 1, asking({ 4: { id: base.star, loss: { local } } }))).not.toThrow();
    expect(run(early.world, 1, asking({ 4: { id: base.star, loss: { local } } })).events.find((e) => e.type === 'visitor')!.payload).toMatchObject({ agreed: false, reason: 'asked_before' });
    // At his last date, a local who drew: agreed, for the fee, paid with his terms.
    const last = run(two.world, 1, asking({ 4: { id: base.star, loss: { local } } }));
    expect(last.events.find((e) => e.type === 'visitor')!.payload).toMatchObject({ local, agreed: true, fee: 25000 });
    expect(last.world.wrestlers[base.star]!.attraction!.lossAgreed).toEqual({ week: 4, fee: 25000 });
    const fee = last.ledger.find((e) => e.party === base.star)!;
    expect(-fee.amount - attractionFee(base.deal, last.ledger.find((x) => x.account === 'gate' && x.day === fee.day)!.amount)).toBe(25000);
    // A local he never met is refused.
    const stranger = world.promotion!.roster.find((id) => id !== base.star && !met.some((m) => m.id === id))!;
    expect(run(two.world, 1, asking({ 4: { id: base.star, loss: { local: stranger } } })).events.find((e) => e.type === 'visitor')!.payload).toMatchObject({ agreed: false, reason: 'never_met' });
  });
  it('an agreed loss is paid with that week\'s terms', () => {
    const { world, star, deal } = visiting(6, 4);
    const r = play(world, 5);
    const fees = r.ledger.filter((e) => e.party === star);
    const gate = (e: (typeof fees)[number]) => r.ledger.find((x) => x.account === 'gate' && x.day === e.day && x.week === e.week)!.amount;
    expect(fees.map((e) => -e.amount - attractionFee(deal, gate(e)))).toEqual([0, 0, 25000]);
  });
});
