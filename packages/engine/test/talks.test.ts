import { describe, expect, it } from 'vitest';
import { cents } from '../src/core/money';
import { PAYROLL } from '../src/econ/payroll';
import { TALKS, askFor, gateValue, lastPrice, offerProblem, readOffer, reasonsFor, under, wordOf, type Circumstances, type TalkAsk } from '../src/econ/talks';
import type { WeekRecord } from '../src/model/types';

const t = TALKS[1];
const plain: Circumstances = { age: 30, perPoint: 15_000, mains: 0, semis: 0, openers: 0, nights: 30, belt: null, peer: null, weeksWith: 20, sour: false };
const man = { promoterLoyalty: 50, loyalty: 50, ego: 50, businessSense: 50, draw: 0.5 };
const worth = { guarantee: cents(20_000), points: 3 };
const ask = (x: Partial<Circumstances> = {}): TalkAsk => askFor(worth, { ...plain, ...x }, t);
const kinds = (x: Partial<Circumstances>) => reasonsFor(worth, { ...plain, ...x }, t).map((r) => r.kind);

const show = (gate: number, label: string, who: [string, string]) => ({ week: 1, townId: 'T-A', kind: 'loop' as const, capacity: 1000, attendance: 500, price: cents(200), gate: cents(gate), concessions: cents(0), payoffPool: cents(0), rent: cents(0), lineup: [{ label, wrestlers: who }] });
const week = (n: number, shows: ReturnType<typeof show>[], pay: Record<string, number> = {}): WeekRecord => ({ week: n, shows, outflow: cents(0), net: cents(0), pay: pay as never });

describe('what a point is worth to him (D253)', () => {
  it('counts one percent of the gates he worked, over the weeks he worked', () => {
    const h = [week(1, [show(200_000, 'main', ['A', 'B']), show(300_000, 'opener', ['C', 'D'])]), week(2, [show(400_000, 'main', ['A', 'B'])]), week(3, [show(900_000, 'main', ['C', 'D'])])];
    expect(gateValue(h, 'A', { version: 2 }, undefined, 2)).toBe(3000);
  });
  it('falls back to the average man when he has not worked', () => {
    const h = [week(1, [show(200_000, 'main', ['A', 'B']), show(300_000, 'main', ['A', 'C'])])];
    // A worked $5,000 of gates, B $2,000, C $3,000: the mean is $3,333.33, and a point is one percent of it.
    expect(gateValue(h, 'Z', { version: 2 }, undefined, 2)).toBe(3333);
    expect(gateValue([], 'Z', { version: 2 }, undefined, 2)).toBeGreaterThan(0);
  });
  it('reads the pay itself under the older pool rules', () => {
    const deal = { key: 'A/1', guarantee: cents(5_000), points: 2, signedWeek: 1, endsWeek: 53 };
    const h = [week(2, [show(200_000, 'main', ['A', 'B'])], { A: 9_000 }), week(3, [show(200_000, 'main', ['A', 'B'])], { A: 11_000 })];
    expect(gateValue(h, 'A', { version: 1 }, deal, 4)).toBe(2500);
  });
});

describe('his ask has reasons (D253)', () => {
  it('starts at his worth, near enough, with nothing to say', () => {
    expect(ask().reasons).toEqual([]);
    expect(ask().guarantee).toBe(Math.round(200 * (1 + t.MARKUP)) * 100);
    expect(ask().points).toBeCloseTo(3 * (1 + t.MARKUP), 2);
  });
  it('knows his place on the card, his belt, a dearer equal, his years here and the last talks', () => {
    expect(kinds({ mains: 20 })).toEqual(['main']);
    expect(kinds({ openers: 28 })).toEqual(['opener']);
    expect(kinds({ belt: 'now' })).toEqual(['belt']);
    expect(kinds({ belt: 'past' })).toEqual(['had_belt']);
    expect(kinds({ peer: { id: 'X', guarantee: cents(30_000) } })).toEqual(['peer']);
    expect(kinds({ peer: { id: 'X', guarantee: cents(21_000) } })).toEqual([]);
    expect(kinds({ weeksWith: 120 })).toEqual(['tenure']);
    expect(kinds({ weeksWith: 120, sour: true })).toEqual([]);
    expect(kinds({ cut: 0.1 })).toEqual(['beaten']);
    expect(kinds({ cut: 0 })).toEqual(['paid']);
  });
  it('never moves more than a tenth either way in all', () => {
    const top = ask({ mains: 30, belt: 'now', peer: { id: 'X', guarantee: cents(90_000) } }), low = ask({ openers: 30, weeksWith: 400, cut: 0 });
    expect(top.guarantee).toBeLessThanOrEqual(Math.round(200 * (1 + t.MARKUP) * 1.1) * 100);
    expect(low.guarantee).toBeGreaterThanOrEqual(Math.round(200 * (1 + t.MARKUP) * 0.9) * 100);
  });
});

describe('word gets round the dressing room (D253)', () => {
  const deal = (cut: number | undefined, signedWeek: number) => ({ signedWeek, ...(cut === undefined ? {} : { cut }) });
  it('is what the others signed for under their asks over the past year', () => {
    expect(wordOf([], 60, t)).toBe(0);
    expect(wordOf([deal(0, 50), deal(0, 40), deal(undefined, 30)], 60, t)).toBe(0);
    expect(wordOf([deal(0.1, 50)], 60, t)).toBeLessThan(wordOf([deal(0.1, 50), deal(0.1, 40), deal(0.1, 30)], 60, t));
    expect(wordOf([deal(0.1, 50), deal(0, 40)], 60, t)).toBeLessThan(wordOf([deal(0.1, 50)], 60, t));
    expect(wordOf([deal(0.1, 7)], 60, t)).toBe(0);
  });
  it('makes a man who was never beaten down himself ask for more, and say why', () => {
    expect(kinds({ word: 0.08 })).toEqual(['word']);
    expect(kinds({ word: 0 })).toEqual([]);
    expect(ask({ word: 0.08 }).guarantee).toBeGreaterThan(ask().guarantee);
  });
  it('has its own limit, on top of the tenth his other reasons may come to', () => {
    const full = { mains: 30, belt: 'now', peer: { id: 'X', guarantee: cents(90_000) } } as const;
    expect(ask({ ...full, cut: 0.2, word: 0.2 }).guarantee).toBe(Math.round(200 * (1 + t.MARKUP) * (1 + t.CAP + t.HAGGLE_MAX)) * 100);
  });
});

describe('what an offer is worth to him (D253)', () => {
  it('weighs each half by the money it brings him, a gate dollar a little less than a sure one', () => {
    const rich = ask({ perPoint: 20_000 }), poor = ask({ perPoint: 1_000 });
    const lessShare = (a: TalkAsk) => under(a, { guarantee: a.guarantee, points: a.points * 0.81 }), lessCash = (a: TalkAsk) => under(a, { guarantee: cents(Math.round(a.guarantee * 0.81)), points: a.points });
    expect(lessShare(rich)).toBeGreaterThan(lessCash(rich));
    expect(lessShare(poor)).toBeLessThan(lessCash(poor));
    expect(ask({ age: 41 }).sure).toBeGreaterThan(ask({ age: 24 }).sure);
  });
  it('gives nothing away for moving money between the two halves', () => {
    for (const age of [22, 30, 41]) for (const perPoint of [4_000, 9_000, 20_000]) {
      const a = ask({ age, perPoint }), cost = (o: { guarantee: number; points: number }) => o.guarantee + o.points * perPoint, whole = cost(a);
      for (const k of [0.5, 0.7, 0.9, 0.95, 1.05, 1.2]) {
        const points = a.points * k, guarantee = a.guarantee * Math.exp(((1 - a.sure) * Math.log(a.points / points)) / a.sure);
        expect(under(a, { guarantee: guarantee as never, points })).toBeCloseTo(0, 9);
        expect(cost({ guarantee, points })).toBeGreaterThan(whole * 0.985);
      }
    }
  });
});

describe('his last price (D253)', () => {
  const a = ask(), l = lastPrice(a, man, t, Infinity);
  it('is under his ask, and he signs at it', () => {
    expect(l.guarantee).toBeLessThan(a.guarantee);
    expect(l.points).toBeLessThan(a.points);
    expect(l.guarantee % 100).toBe(0);
    expect(Math.round(l.points * 100) / 100).toBe(l.points);
    expect(readOffer(a, l, man, t).says).toBe('takes');
  });
  it('costs a dollar nothing but a dollar: he names it, and never walks over a near miss', () => {
    expect(readOffer(a, { guarantee: cents(a.guarantee - 100), points: a.points }, man, t).says).toBe('takes');
    expect(readOffer(a, { guarantee: cents(l.guarantee - 100), points: l.points }, man, t).says).toBe('names');
    for (const draw of [0, 0.25, 0.5, 0.75, 0.999]) for (const promoterLoyalty of [0, 50, 100]) {
      const m = { ...man, draw, promoterLoyalty };
      for (const k of [0.99, 0.95, 0.9, 0.85, 0.8, 0.76]) expect(readOffer(a, { guarantee: cents(Math.ceil((a.guarantee * k) / 100) * 100), points: Math.ceil(a.points * k * 100) / 100 }, m, t).says).not.toBe('walks');
    }
  });
  it('is the same whatever you offered first, and he walks only at an insult', () => {
    const low = readOffer(a, { guarantee: cents(a.guarantee * 0.5), points: a.points * 0.5 }, man, t);
    expect(low.says).toBe('walks');
    expect(lastPrice(a, man, t, Infinity)).toEqual(l);
  });
  it('takes the difference in dollars when there is no room for his points', () => {
    const tight = lastPrice(a, man, t, l.points - 0.5);
    expect(tight.points).toBe(Math.round((l.points - 0.5) * 100) / 100);
    expect(tight.guarantee).toBeGreaterThan(l.guarantee);
    expect(readOffer(a, tight, man, t).says).toBe('takes');
  });
  it('gives more when he is happy and loyal, and less when you beat him down last time', () => {
    const give = (x: Partial<typeof man>, c: Partial<Circumstances> = {}) => { const b = ask(c); return under(b, lastPrice(b, { ...man, ...x }, t, Infinity)); };
    expect(give({ promoterLoyalty: 85 })).toBeGreaterThan(give({ promoterLoyalty: 15 }));
    expect(give({ loyalty: 90 })).toBeGreaterThan(give({ loyalty: 10 }));
    expect(give({ ego: 90 })).toBeLessThan(give({ ego: 10 }));
    expect(give({}, { cut: 0.1 })).toBeLessThan(give({}));
  });
});

describe('an offer the page may send (D253)', () => {
  const a = ask();
  it('is whole dollars and hundredths, may trade one half for the other, and is not his ask', () => {
    expect(offerProblem(a, { guarantee: cents(150), points: 1 }, false)).toMatch(/whole number of dollars/);
    expect(offerProblem(a, { guarantee: a.guarantee, points: 0 }, false)).toMatch(/above nothing/);
    expect(offerProblem(a, { guarantee: a.guarantee, points: 1.234 }, false)).toMatch(/nearest hundredth/);
    expect(offerProblem(a, { guarantee: a.guarantee, points: a.points }, false)).toMatch(/his ask/);
    expect(offerProblem(a, { guarantee: cents(a.guarantee + 5_000), points: a.points }, false)).toMatch(/his ask/);
    expect(offerProblem(a, { guarantee: cents(a.guarantee + 5_000), points: 2.5 }, false)).toBeNull();
    expect(offerProblem(a, { guarantee: cents(a.guarantee - 5_000), points: a.points + 1 }, false)).toBeNull();
  });
  it('may be for half a year only when he is past 36 and drawing less than when he signed', () => {
    expect(offerProblem(a, { guarantee: a.guarantee, points: a.points, weeks: 26 }, false)).toMatch(/half a year/);
    expect(offerProblem(a, { guarantee: a.guarantee, points: a.points, weeks: 26 }, true)).toBeNull();
    expect(under(a, { guarantee: a.guarantee, points: a.points, weeks: 26 })).toBeCloseTo(t.SHORT, 9);
  });
});

it('leaves the pay table alone', () => { expect(PAYROLL[2].TERM).toBe(52); });
