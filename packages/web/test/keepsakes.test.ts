import { expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, tick, type Weekday } from '@payoff/engine';
import { dateLong, nightDate } from '../src/civil';
import { millbrookStubs } from '../src/keepsakes';
import { weekReport, type NightLine, type WeekReport } from '../src/report';
import { NEW_GAME, PROMOTION } from '../src/scenarios';
import { compactReports, packReports, unpackReports } from '../src/year';

const c = loadPinnedConstants();
const start = () => PROMOTION.start(27, c, undefined, { ...NEW_GAME, economy: { version: 2 }, tvOffers: true }).world;
const week = (n: number, paid: number, day = 'Tue', townId?: string): WeekReport => ({
  week: n, nights: [{ townId, town: 'Millbrook', day, kind: 'loop', attendance: paid, gate: paid * 1050,
    matches: [{ slot: 'main', winner: null, finish: 'draw' }] }],
} as WeekReport);

it('keeps the earliest ticket and the first night to reach a strictly bigger house', () => {
  const read = (...rows: WeekReport[]) => millbrookStubs(rows, 1, 27);
  expect(read()).toEqual([]);
  expect(read(week(1, 50, 'Tue', 'T-A'))).toEqual([]);
  const a = week(1, 22), b = week(2, 21), d = week(3, 22);
  expect(read(a, b, d)).toMatchObject([{ label: 'First show', paid: 22, price: 1050, result: 'Main event drawn' }]);
  expect(read(b, d)).toMatchObject([{ label: 'Oldest on file', week: 2 }, { label: 'Best house on file', week: 3 }]);
  const sat = week(2, 23, 'Sat');
  b.nights.unshift(sat.nights[0]!);
  expect(read(a, b, week(3, 23))).toMatchObject([{ week: 1 }, { week: 2, day: 'Sat', label: 'Best house' }]);
  expect(read(a, b, week(3, 24))[1]?.paid).toBe(24);
  expect(millbrookStubs([d], 3, 27)[0]?.label).toBe('First show');
  expect(read(week(1, 0))[0]?.price).toBeNull();
  expect(read(a)[0]?.seat).not.toBe(millbrookStubs([a], 1, 28)[0]?.seat);
});

it('keeps the date order within one week and never credits a winner after a no contest', () => {
  const both = week(1, 15, 'Sat');
  const early = week(1, 12).nights[0]!;
  early.matches[0]!.finish = 'no_contest';
  both.nights.push(early);
  expect(millbrookStubs([both], 1, 12)).toMatchObject([
    { label: 'First show', date: 'Jan. 1, 1952', result: 'Main event ruled no contest' },
    { label: 'Best house', date: 'Jan. 5, 1952' },
  ]);
});

it('takes every new ticket from that night for two seasons, including packed weeks', () => {
  let world = start();
  let first: { week: number; n: NightLine } | undefined, best: typeof first, seat: string | undefined;
  let reports: WeekReport[] = [];
  let changes = 0;
  for (let weekNo = 1; weekNo <= 104; weekNo++) {
    const r = tick(world, { constants: c, hooks: DEFAULT_HOOKS });
    const report = weekReport(world, r);
    world = r.world;
    reports = compactReports([...reports, report]);
    for (const n of report.nights.filter(x => x.town === 'Millbrook')) {
      if (!first) first = { week: report.week, n };
      else if (n.attendance > (best ?? first).n.attendance) { best = { week: report.week, n }; changes++; }
    }
    const stubs = millbrookStubs(reports, 1, 27);
    const expected = first ? best ? [first, best] : [first] : [];
    expect(stubs).toHaveLength(expected.length);
    for (const [i, { week: num, n }] of expected.entries()) {
      const m = n.matches.at(-1)!;
      const stub = stubs[i]!;
      seat ??= stub.seat;
      expect(stub).toMatchObject({ week: num, day: n.day, date: dateLong(nightDate(num, n.day as Weekday)), seat,
        price: n.gate / n.attendance, paid: n.attendance });
      if (m.winner) expect(stub.result).toContain(m.winner);
    }
  }
  expect(changes).toBeGreaterThan(0);
  const loaded = unpackReports(JSON.parse(JSON.stringify(packReports(reports)))) as WeekReport[];
  expect(loaded[0]?.archived).toBe(true);
  expect(millbrookStubs(loaded, 1, 27)).toEqual(millbrookStubs(reports, 1, 27));
});
