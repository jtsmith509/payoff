/**
 * Two periods side by side (I476, backlog 117's Review 30): which pairs a career can set beside each other, and one
 * period's statement: what came in, what went out, the profit, and the cash, which moves in a different week when the
 * December budget is paid ahead.
 */
import { describe, expect, it } from 'vitest';
import { pairs, pairWords, ratios, rounds, statement, type PeriodWeek } from '../src/periods';

const FIXED = { booker: 750_00, announcer: 375_00, advertising: 375_00, overhead: 500_00 }, OFFICE = 2_000_00;
type N = PeriodWeek['nights'][number];
const night = (town: string, gate: number, over: Partial<N> & { payoffs?: number } = {}): N => {
  const concessions = Math.round(gate / 10), payoffs = over.payoffs ?? 300_00, rent = 100_00, travel = 20_00, production = 30_00;
  const { payoffs: _p, ...rest } = over;
  return { town, kind: 'loop', attendance: 800, capacity: 1_000, gate, money: { concessions, payoffs, rent, travel, production, fee: 0, net: gate + concessions - payoffs - rent - travel - production }, ...rest };
};
/** A week whose cash moves by exactly what's on it: its nights, the office, the guarantees and anything else named. */
function week(n: number, before: number, over: Partial<PeriodWeek> & { settled?: number } = {}): PeriodWeek {
  const { settled = 0, ...rest } = over;
  const nights = rest.nights ?? [night('Millbrook', 1_000_00), night('Fairview', 700_00)], payroll = { guarantees: 400_00 };
  const tv = rest.tv?.episode ? rest.tv.episode.rights - rest.tv.episode.production : 0;
  const budget = rest.budget ? rest.budget.paid ?? rest.budget.production + rest.budget.promotion : 0;
  const net = nights.reduce((a, x) => a + (x.money?.net ?? 0), 0) - payroll.guarantees - OFFICE + tv - budget - settled;
  return { week: n, cashBefore: before, cashAfter: before + net, budget: null, payroll, ...rest, nights };
}
const run = (from: number, to: number, make: (n: number) => Partial<PeriodWeek> & { settled?: number } = () => ({})): PeriodWeek[] => {
  const out: PeriodWeek[] = [];
  for (let n = from; n <= to; n++) out.push(week(n, out.at(-1)?.cashAfter ?? 50_000_00, make(n)));
  return out;
};
const amounts = (xs: readonly { key: string; amount: number }[]) => Object.fromEntries(xs.map((x) => [x.key, x.amount]));

describe('which periods can be set side by side', () => {
  const kinds = (last: number, start = 1) => pairs(last, start).map((p) => [p.kind, p.before.from, p.before.to, p.after.from, p.after.to]);
  it('nothing in the first week, then the week before', () => {
    expect(kinds(1)).toEqual([]);
    expect(kinds(2)).toEqual([['week', 1, 1, 2, 2]]);
  });
  it('a month so far takes the same weeks of the month before, and full months stand whole', () => {
    // January and February have four weeks, March five.
    expect(kinds(6)).toEqual([['week', 5, 5, 6, 6], ['month', 1, 2, 5, 6]]);
    expect(kinds(10)).toEqual([['week', 9, 9, 10, 10], ['month', 5, 6, 9, 10], ['months', 1, 4, 5, 8]]);
    // A finished month has no "so far": it stands against the whole of the one before, a week shorter or longer.
    expect(kinds(13)).toEqual([['week', 12, 12, 13, 13], ['months', 5, 8, 9, 13]]);
    expect(kinds(17).slice(1)).toEqual([['months', 9, 13, 14, 17]]);
  });
  it('a year back once there is one, and two finished years', () => {
    expect(kinds(58).slice(3)).toEqual([['month-year', 5, 6, 57, 58], ['year-so-far', 1, 6, 53, 58]]);
    expect(kinds(104).slice(1)).toEqual([['months', 96, 99, 100, 104], ['month-year', 48, 52, 100, 104], ['years', 1, 52, 53, 104]]);
    expect(kinds(110).at(-1)).toEqual(['years', 1, 52, 53, 104]);
  });
  it('leaves out a pair whose earlier half is before the career opened, and keeps one it opened inside', () => {
    // October opens in week 40, so a career that opened in 38 has the last of September to set against it.
    expect(kinds(43, 40).map((x) => x[0])).toEqual(['week']);
    expect(kinds(43, 38).map((x) => x[0])).toEqual(['week', 'months']);
  });
});

describe('what a pair is called', () => {
  const words = (last: number, kind: string) => { const p = pairs(last, 1).find((x) => x.kind === kind)!; return pairWords(p); };
  it('names the later one first, by its real dates, and marks a period still running', () => {
    expect(words(6, 'week')).toMatchObject({ option: 'The last two weeks', after: { name: 'Week 6', dates: 'Feb. 4–9, 1952', of: null }, before: { name: 'Week 5', dates: 'Jan. 28–Feb. 2, 1952', of: null }, longer: null });
    expect(words(6, 'month')).toMatchObject({ option: 'February so far and January', after: { name: 'February', dates: 'Jan. 28–Feb. 9, 1952', of: 4 }, before: { name: 'January', dates: 'Jan. 1–12, 1952', of: 4 } });
    expect(words(13, 'months')).toMatchObject({ option: 'March and February', after: { name: 'March', of: null }, before: { name: 'February', of: null }, longer: 'March' });
    expect(words(17, 'months').longer).toBe('March');
  });
  it('gives the year where the two are in different ones', () => {
    expect(words(58, 'month-year')).toMatchObject({ option: 'February 1953 so far and February 1952', after: { name: 'February 1953', of: 4 }, before: { name: 'February 1952', of: 4 } });
    expect(words(54, 'month')).toMatchObject({ option: 'January 1953 so far and December 1952', after: { name: 'January 1953', of: 4 }, before: { name: 'December 1952', of: 5 } });
    expect(words(58, 'year-so-far')).toMatchObject({ option: '1953 so far and 1952', after: { name: '1953', of: 52 }, before: { name: '1952', of: 52 }, longer: null });
    expect(words(104, 'years')).toMatchObject({ option: '1953 and 1952', after: { name: '1953', dates: 'Dec. 29, 1952–Dec. 26, 1953', of: null } });
  });
});

describe('one period\'s statement', () => {
  it('adds up to the week\'s own cash, line by line', () => {
    const [w] = run(3, 3), s = statement({ from: 3, to: 3 }, [w!], FIXED);
    expect(amounts(s.came)).toEqual({ gate: 1_700_00, concessions: 170_00 });
    expect(amounts(s.went)).toEqual({ wrestlers: 1_000_00, halls: 200_00, travel: 40_00, production: 60_00, office: OFFICE });
    expect(s.profit).toBe(w!.cashAfter - w!.cashBefore);
    expect([s.opening, s.cashIn - s.cashOut, s.closing]).toEqual([50_000_00, s.profit, w!.cashAfter]);
    expect(s.went[0]!.parts).toEqual([{ label: 'Guarantees', amount: 400_00 }, { label: 'Payoffs', amount: 600_00 }]);
    expect(s.came[0]!.parts).toEqual([{ label: 'Millbrook', amount: 1_000_00 }, { label: 'Fairview', amount: 700_00 }]);
    expect(s.went.at(-1)!.parts.map((x) => x.label)).toEqual(['The booker', 'The announcer', 'Advertising', 'Running the office']);
    expect([s.weeks, s.of, s.shows, s.big]).toEqual([1, 1, 2, []]);
  });
  it('keeps Saturdays apart from the road, and a broadcast\'s rights from its cost', () => {
    const [w] = run(4, 4, () => ({
      nights: [night('Millbrook', 1_000_00), night('Port Quinlan', 4_000_00, { kind: 'big', attendance: 4_000, capacity: 4_000 })],
      tv: { station: 'Channel 6', episode: { rights: 400_00, production: 600_00 } } as PeriodWeek['tv'],
    }));
    const s = statement({ from: 4, to: 4 }, [w!], FIXED);
    expect(s.big).toEqual([4]);
    expect(s.came.map((x) => x.key)).toEqual(['gate', 'concessions', 'television']);
    expect(s.came[0]!.parts).toEqual([{ label: 'Millbrook', amount: 1_000_00 }, { label: 'Port Quinlan · Saturday', amount: 4_000_00 }]);
    expect(s.went.find((x) => x.key === 'production')!.parts).toEqual([{ label: 'Shows', amount: 60_00 }, { label: 'Broadcasts', amount: 600_00 }]);
    expect(s.profit).toBe(w!.cashAfter - w!.cashBefore);
  });
  it('charges the December budget to the Classic, not to the week it was paid', () => {
    const weeks = run(40, 52, (n) => (n === 40 ? { budget: { production: 2_500_00, promotion: 1_500_00 } } : n === 45 ? { budget: { production: 3_000_00, promotion: 1_500_00, adjusted: true, paid: 500_00 } } : {}));
    const autumn = statement({ from: 40, to: 43 }, weeks, FIXED), december = statement({ from: 48, to: 52 }, weeks, FIXED), all = statement({ from: 40, to: 52 }, weeks, FIXED);
    const cash = (s: typeof autumn) => s.closing - s.opening;
    expect([autumn.paidAhead, autumn.paidBefore]).toEqual([4_000_00, 0]);
    expect(autumn.profit).toBe(cash(autumn) + 4_000_00);
    expect(autumn.went.some((x) => x.key === 'classic')).toBe(false);
    expect([december.paidAhead, december.paidBefore]).toEqual([0, 4_500_00]);
    expect(amounts(december.went).classic).toBe(4_500_00);
    expect(december.profit).toBe(cash(december) - 4_500_00);
    expect([all.paidAhead, all.paidBefore, all.profit]).toEqual([0, 0, cash(all)]);
  });
  it('gives money settled with a wrestler or a town its own line, and never folds it into the office', () => {
    const [w] = run(3, 3, () => ({ settled: 150_00 }));
    const s = statement({ from: 3, to: 3 }, [w!], FIXED);
    expect(amounts(s.went)).toMatchObject({ office: OFFICE, settled: 150_00 });
    expect(s.profit).toBe(w!.cashAfter - w!.cashBefore);
  });
  it('accounts for the cash of weeks missing in the middle', () => {
    const weeks = run(5, 8), s = statement({ from: 5, to: 8 }, weeks.filter((w) => w.week !== 6), FIXED), missing = weeks[1]!;
    expect([s.weeks, s.of, s.unfiled]).toEqual([3, 4, missing.cashAfter - missing.cashBefore]);
    expect(s.opening + s.profit + s.unfiled).toBe(s.closing);
  });
  it('says what isn\'t on file instead of guessing', () => {
    // An older save kept the night's gate and not its costs, and no guarantees.
    const old = run(1, 1, () => ({ nights: [{ town: 'Millbrook', kind: 'loop', attendance: 500, capacity: 1_000, gate: 900_00 }], payroll: undefined }));
    const weeks = [...old, ...run(3, 3).map((w) => ({ ...w, cashBefore: 1, cashAfter: 1 + w.cashAfter - w.cashBefore }))];
    const s = statement({ from: 1, to: 3 }, weeks, FIXED), change = weeks.reduce((a, w) => a + w.cashAfter - w.cashBefore, 0);
    expect([s.weeks, s.of]).toEqual([2, 3]);
    expect(s.went.at(-1)).toMatchObject({ key: 'unlisted' });
    expect(s.came.reduce((a, x) => a + x.amount, 0) - s.went.reduce((a, x) => a + x.amount, 0)).toBe(change);
    expect(s.profit).toBe(change);
    expect(ratios(s).payroll).toBeUndefined();
  });
});

describe('the four ratios', () => {
  it('reads each from the period\'s own totals', () => {
    const s = statement({ from: 3, to: 4 }, run(3, 4), FIXED), r = ratios(s);
    expect(r.seats).toBeCloseTo(0.8, 9);
    expect(r.ticket).toBeCloseTo(3_400_00 / 3_200, 9);
    expect(r.show).toBeCloseTo(s.profit / 4, 9);
    expect(r.payroll).toBeCloseTo(2_000_00 / (3_400_00 + 340_00), 9);
  });
  it('a period with no shows has none of them, and no broken number', () => {
    const [w] = run(3, 3, () => ({ nights: [] }));
    expect(ratios(statement({ from: 3, to: 3 }, [w!], FIXED))).toEqual({ seats: null, ticket: null, show: null, payroll: null });
  });
});

describe('rounding', () => {
  it('spots a column whose rounded lines miss its rounded profit', () => {
    const s = statement({ from: 3, to: 3 }, run(3, 3), FIXED);
    expect(rounds(s)).toBe(false);
    const [w] = run(3, 3, () => ({ nights: [night('Millbrook', 1_004_45), night('Fairview', 700_00)] }));
    expect(rounds(statement({ from: 3, to: 3 }, [w!], FIXED))).toBe(true);
  });
});
