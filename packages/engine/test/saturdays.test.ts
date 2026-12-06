/**
 * Added Saturdays (D192): a scenario can schedule a big card in a named town on any week but the tentpole's. It takes
 * that town's loop night, as the monthly show takes Monday's in Town A; a world without them plays as before.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, attractionFee, calendarOf, cents, calendarWeek, generateWorld, tick, weekNights,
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
  it('is paid once a date: on a Saturday week, from the Saturday\'s gate, though he works the loop too', () => {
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
    expect(new Set(worked.map((e) => e.day)).size).toBeGreaterThan(1);
  });
});
