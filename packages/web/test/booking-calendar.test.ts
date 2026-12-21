import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { withMarketSaturday } from '@payoff/engine';
import { bookingCalendar, bookingWeek } from '../src/booking-calendar';
import { BIDS, PROMOTION, SANDBOX, SATURDAYS } from '../src/scenarios';

const C = loadPinnedConstants();
const { world, scenario } = PROMOTION.start(2, C);
const tour = SATURDAYS.start(2, C);
const bids = BIDS.start(3, C);

describe('the booking calendar', () => {
  it('opens the live career week on Tuesday, January 1 and starts future dates the next Monday', () => {
    const opening = bookingWeek(world, 1);
    expect(opening.nights.map(n => n.day)).toEqual(['Tue', 'Wed', 'Thu', 'Fri']);
    expect(opening.nights[0]).toMatchObject({
      week: 1, date: '1952-01-01', townId: 'T-B', town: 'Millbrook', hall: 'Millbrook Armory', card: 'loop',
    });
    const { weeks } = bookingCalendar(world, scenario);
    expect(weeks.map(w => w.week)).toEqual(Array.from({ length: 52 }, (_, i) => i + 2));
    expect(weeks[0]!.nights[0]).toMatchObject({ day: 'Mon', date: '1952-01-07', townId: 'T-A' });
    expect(weeks.at(-1)!.nights.at(-1)).toMatchObject({ week: 53, day: 'Fri', date: '1953-01-02' });
  });

  it('includes the last story week and its Classic, then offers no more dates', () => {
    const { world, scenario } = bids;
    const { weeks } = bookingCalendar(world, scenario);
    expect(weeks.map(w => w.week)).toEqual([41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51]);
    expect(weeks.at(-1)!.nights.at(-1)).toMatchObject({
      day: 'Sat', date: '1952-12-20', card: 'big', kind: 'tentpole', event: 'Port Quinlan Lamplight Classic',
      townId: 'T-A', town: 'Port Quinlan', hall: 'Port Quinlan Memorial Hall',
    });
    expect(bookingCalendar({ ...world, week: 50 }, scenario).weeks).toEqual([]);
    expect(bookingCalendar({ ...world, week: 51 }, scenario).months).toEqual([]);
  });

  it('stops at the last turn on the career record, including the final ordinary loop', () => {
    const { weeks } = bookingCalendar({ ...world, week: 412 }, { ...scenario, endWeek: 500 });
    expect(weeks.map(w => w.week)).toEqual([414, 415, 416]);
    expect(weeks.at(-1)!.nights.map(n => n.day)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    expect(bookingCalendar({ ...world, week: 415 }, scenario).weeks).toEqual([]);
  });

  it('rolls the sandbox forward past its nominal end and stops on a fold', () => {
    const { world, scenario } = SANDBOX.start(2, C);
    const late = { ...world, week: scenario.endWeek - 1 };
    const { weeks } = bookingCalendar(late, scenario);
    expect(weeks).toHaveLength(52);
    expect(weeks.at(-1)!.week).toBe(scenario.endWeek + 52);
    expect(bookingCalendar({ ...late, status: 'folded' }, scenario)).toEqual({ weeks: [], months: [] });
  });

  it('groups each night by its own civil month and year without splitting the weekly card', () => {
    const { weeks, months } = bookingCalendar(world, scenario);
    const dates = (month: string, week: number) =>
      months.find(m => m.month === month)?.nights.filter(n => n.week === week).map(n => n.date);
    expect(dates('1952-01', 5)).toEqual(['1952-01-28', '1952-01-29', '1952-01-30', '1952-01-31']);
    expect(dates('1952-02', 5)).toEqual(['1952-02-01']);
    expect(dates('1952-12', 53)).toEqual(['1952-12-29', '1952-12-30', '1952-12-31']);
    expect(dates('1953-01', 53)).toEqual(['1953-01-01', '1953-01-02']);
    expect(months.flatMap(m => m.nights)).toEqual(weeks.flatMap(w => w.nights));
  });

  it('leaves Monday blank only in the week its town hosts the monthly Saturday', () => {
    const { weeks } = bookingCalendar(world, scenario);
    const stops = (week: number) => weeks.find(w => w.week === week)?.nights.map(n => [n.day, n.townId]) ?? [];
    expect(stops(3)[0]).toEqual(['Mon', 'T-A']);
    expect(stops(4)).toEqual([['Tue', 'T-B'], ['Wed', 'T-C'], ['Thu', 'T-D'], ['Fri', 'T-E'], ['Sat', 'T-A']]);
    expect(stops(5)[0]).toEqual(['Mon', 'T-A']);
    expect(weeks.find(w => w.week === 4)!.nights.at(-1)).toMatchObject({ date: '1952-01-26', kind: 'big', added: false });
  });

  it('moves the road gap with an added Saturday and uses the town name in the open world', () => {
    const { world, scenario } = tour;
    const towns = world.towns.map(t => t.id === 'T-B' ? { ...t, name: 'Millbrook Heights' } : t);
    const saturdays = world.saturdays!.map(s => s.week === 26 ? { ...s, townIndex: 1 } : s);
    const { weeks } = bookingCalendar({ ...world, towns, saturdays }, scenario);
    const nights = weeks.find(w => w.week === 26)?.nights ?? [];
    expect(nights.map(n => n.day)).toEqual(['Mon', 'Wed', 'Thu', 'Fri', 'Sat']);
    expect(nights.at(-1)).toMatchObject({
      date: '1952-06-28', card: 'big', kind: 'big', added: true, townId: 'T-B', town: 'Millbrook Heights', hall: 'Millbrook Armory',
    });
  });

  it('adds Port Adair on Saturday and keeps all five road stops', () => {
    const { world, scenario } = bids;
    const { weeks } = bookingCalendar({ ...world, saturdays: withMarketSaturday(world.saturdays, 50) }, scenario);
    const nights = weeks.find(w => w.week === 50)?.nights ?? [];
    expect(nights.filter(n => n.card === 'loop').map(n => n.townId)).toEqual(['T-A', 'T-B', 'T-C', 'T-D', 'T-E']);
    expect(nights).toHaveLength(6);
    expect(nights[5]).toMatchObject({
      day: 'Sat', date: '1952-12-13', card: 'big', added: true, townId: 'T-M', town: 'Port Adair', hall: 'Port Adair Municipal Auditorium',
    });
  });

  it('keeps an Office preview separate, reads an answered move and restores the stops on withdrawal', () => {
    const { world, scenario } = tour;
    const before = JSON.stringify(world);
    const move = { visitor: { id: scenario.visitor!, towns: [{ week: 26, townIndex: 1 }] } };
    const edit = bookingCalendar(world, scenario, { proposed: move });
    const june = edit.weeks.find(w => w.week === 26)!;
    expect(june.source).toBe('confirmed');
    expect(june.nights.map(n => n.day)).toEqual(['Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    expect(june.preview?.map(n => n.day)).toEqual(['Mon', 'Wed', 'Thu', 'Fri', 'Sat']);
    expect(june.preview?.at(-1)?.townId).toBe('T-B');
    expect(edit.months.flatMap(m => m.nights).filter(n => n.week === 26)).toEqual(june.nights);

    const answered = bookingCalendar(world, scenario, { answered: move });
    expect(answered.weeks.find(w => w.week === 26)).toMatchObject({ source: 'answered', nights: june.preview });
    expect(answered.weeks.filter(w => w.source === 'answered').map(w => w.week)).toEqual([26]);
    expect(answered.months.flatMap(m => m.nights).filter(n => n.week === 26)).toEqual(june.preview);
    const restored = bookingCalendar(world, scenario).weeks.find(w => w.week === 26)!;
    expect(restored.nights).toEqual(june.nights);
    expect(restored.preview).toBeUndefined();
    expect(JSON.stringify(world)).toBe(before);
  });

  it('shows an answered market date until it is recorded, including a preview of undoing it', () => {
    const { world, scenario } = bids;
    const answered = { bids: { market: 50 } };
    const pending = bookingCalendar(world, scenario, { answered, proposed: {} }).weeks.find(w => w.week === 50)!;
    expect(pending.nights.at(-1)).toMatchObject({ day: 'Sat', townId: 'T-M' });
    expect(pending.preview?.map(n => n.day)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    const recorded = { ...world, saturdays: withMarketSaturday(world.saturdays, 50) };
    const confirmed = bookingCalendar(recorded, scenario).weeks.find(w => w.week === 50)!;
    expect(confirmed.nights).toEqual(pending.nights);
    expect(confirmed.source).toBe('confirmed');
  });

  it('reads the same schedule twice and leaves the entire world byte-for-byte unchanged', () => {
    const { world, scenario } = tour;
    const before = JSON.stringify(world);
    const first = bookingCalendar(world, scenario);
    expect(first.weeks.map(w => w.week)).toEqual([24, 25, 26, 27, 28]);
    expect(JSON.stringify(world)).toBe(before);
    expect(bookingCalendar(world, scenario)).toEqual(first);
    expect(JSON.stringify(world)).toBe(before);
  });
});
