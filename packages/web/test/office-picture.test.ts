/** The Office in pictures (I519): where a dollar went, what the road leaves, the crowd drawn as figures, and who the booker asked about. */
import { valuePerCost, type OwnerView } from '@payoff/engine';
import { describe, expect, it } from 'vitest';
import { askSettled, columnPrices, crowdFigures, dollarCut, hallWords, keepAsk, manFigures, readKept, roadPrices, saturdaySaid, weeksWords, type KeptAsk, type PictureWeek } from '../src/office-picture';

/** A real career's weeks 9 to 12 (career 3), in cents. */
const week = (outflow: number, net: number, pay: number, gate: number, concessions: number, bruno: number): PictureWeek =>
  ({ outflow, net, pay: { bruno, others: pay - bruno }, shows: [{ gate, concessions, rent: 272700 }] });
const weeks = [
  week(1317329, -345454, 682985, 777500, 194375, 28358),
  week(1357747, -275247, 723403, 866000, 216500, 31040),
  week(1371361, -224611, 737017, 917400, 229350, 32597),
  week(1467423, 6202, 833079, 1238900, 234725, 42339),
];

describe('where a dollar went', () => {
  it('cuts what came in between the wrestlers, the halls and the rest, and says what came from the bank', () => {
    const cut = dollarCut(weeks)!;
    expect(cut.pieces.map((p) => [p.key, p.cents])).toEqual([['pay', 64], ['halls', 23], ['rest', 31]]);
    expect(cut).toMatchObject({ weeks: 4, over: 18, kept: 0 });
    expect(Math.round(cut.net / 100)).toBe(-2098);
  });
  it('has a piece for what was kept when more came in than went out', () => {
    const cut = dollarCut([{ outflow: 100000, net: 25000, pay: { a: 60000 }, shows: [{ gate: 110000, concessions: 15000, rent: 20000 }] }])!;
    expect(cut.pieces.map((p) => [p.key, p.cents])).toEqual([['pay', 48], ['halls', 16], ['rest', 16], ['kept', 20]]);
    expect(cut).toMatchObject({ over: 0, kept: 20 });
  });
  it('always adds up to what was spent, whatever the rounding does', () => {
    for (let k = 1; k <= 400; k++) {
      const pay = 1000 * k + 337, rent = 911 * k, other = 13 * k + 1, come = 1700 * k + 77;
      const cut = dollarCut([{ outflow: pay + rent + other, net: come - pay - rent - other, pay: { a: pay }, shows: [{ gate: come, concessions: 0, rent }] }])!;
      expect(cut.pieces.every((p) => p.cents > 0)).toBe(true);
      expect(cut.pieces.reduce((a, p) => a + p.cents, 0)).toBe(100 + cut.over);
    }
  });
  it('counts a station\'s fee as money that came in, since the net has it', () => {
    const cut = dollarCut([{ outflow: 100000, net: 10000, pay: { a: 50000 }, shows: [{ gate: 60000, concessions: 10000, rent: 10000 }] }])!;
    // $1,100 came in: $700 at the doors and $400 from the station.
    expect(cut.come).toBe(110000);
    expect(cut.pieces[0]).toEqual({ key: 'pay', cents: 45 });
  });
  it('keeps December\'s budget apart from the weekly costs', () => {
    const w: PictureWeek = { outflow: 300000, net: -100000, oneTime: 150000, pay: { a: 100000 }, shows: [{ gate: 200000, concessions: 0, rent: 20000 }] };
    expect(dollarCut([w])!.pieces.map((p) => [p.key, p.cents])).toEqual([['pay', 50], ['halls', 10], ['rest', 15], ['december', 75]]);
  });
  it('reads the last four weeks, and says how many it read', () => {
    expect(dollarCut([week(9999999, 0, 1, 1, 1, 0), ...weeks])!.pieces[0]!.cents).toBe(64);
    expect(dollarCut([])).toBeNull();
    expect(dollarCut([{ outflow: 5000, net: -5000, pay: {}, shows: [] }])).toBeNull();
    expect([1, 2, 3, 4].map(weeksWords)).toEqual(['Last week', 'The last two weeks, on average', 'The last three weeks, on average', 'The last four weeks, on average']);
  });
});

describe('what the road leaves', () => {
  const at = (price: number, leaves: number) => ({ price, leaves });
  it('calls prices within four percent of the best about the same', () => {
    const r = roadPrices([at(50, 508300), at(75, 616700), at(100, 714400), at(125, 732000), at(150, 734000), at(175, 723900), at(200, 705300), at(225, 679700), at(250, 649500)]);
    expect(r.flat).toEqual({ from: 100, to: 200 });
    expect(r.rows.map((x) => Math.round(100 * x.height))).toEqual([69, 84, 97, 100, 100, 99, 96, 93, 88]);
  });
  it('stands nine prices round the one in force, and moves along only when the price goes past the end', () => {
    const at = (inForce: number, chosen: number) => columnPrices(inForce, chosen, 50, 25);
    expect(at(100, 100)).toEqual([50, 75, 100, 125, 150, 175, 200, 225, 250]);
    expect(at(100, 200)).toEqual(at(100, 100));
    expect(at(225, 225)).toEqual([125, 150, 175, 200, 225, 250, 275, 300, 325]);
    expect(at(225, 375).at(-1)).toBe(375);
    expect(at(225, 75)[0]).toBe(75);
  });
  it('says nothing of one price alone, and never draws a loss as a height', () => {
    expect(roadPrices([at(100, 100000), at(125, 200000)]).flat).toBeNull();
    const r = roadPrices([at(100, -5000), at(125, -100)]);
    expect(r.flat).toBeNull();
    expect(r.rows.map((x) => x.height)).toEqual([0, 0]);
  });
});

describe('the crowd as figures', () => {
  it('draws one for every fifty seats: those to count on, those who may come, and the empty seats', () => {
    expect(crowdFigures(1800, 1203, 1695)).toEqual({ all: 36, sure: 24, may: 34 });
    expect(crowdFigures(4000, 3267, 4000)).toEqual({ all: 80, sure: 65, may: 80 });
    expect(crowdFigures(4000, 4000, 4000)).toEqual({ all: 80, sure: 80, may: 80 });
  });
  it('never fills a hall that has seats left, or empties one that has people in it', () => {
    expect(crowdFigures(1800, 1795, 1799)).toEqual({ all: 36, sure: 35, may: 35 });
    expect(crowdFigures(600, 3, 10)).toEqual({ all: 12, sure: 1, may: 1 });
    expect(crowdFigures(600, 0, 0)).toEqual({ all: 12, sure: 0, may: 0 });
  });
});

describe('the crowd in words', () => {
  it('says a range of the seats, how near a full house comes, or that it is one', () => {
    expect(hallWords(1800, 1203, 1695)).toEqual(['1,203–1,695', 'of 1,800']);
    expect(hallWords(4000, 3267, 4000)).toEqual(['3,267 up to', 'a full 4,000']);
    expect(hallWords(600, 600, 600)).toEqual(['600', 'a full house']);
    expect(hallWords(600, 412, 412)).toEqual(['412', 'of 600']);
  });
  it('says what to count on for a Saturday, and on Easy the middle and the gate', () => {
    const f = { low: 3163, mid: 4000, high: 4000, floorOnly: true };
    expect(saturdaySaid('standard', 4000, f, 175)).toBe('**Count on 3,163.** Every Saturday there has sold out, so the rest may well come.');
    expect(saturdaySaid('standard', 4000, { low: 2500, mid: 2900, high: 3300, floorOnly: false }, 175)).toBe('**Count on 2,500.** As many as 3,300 may come.');
    expect(saturdaySaid('standard', 4000, { low: 3500, mid: 3900, high: 4000, floorOnly: false }, 175)).toBe('**Count on 3,500.** A good night fills it.');
    expect(saturdaySaid('standard', 4000, { ...f, low: 4000 }, 100)).toBe('**A full house: 4,000.**');
    expect(saturdaySaid('easy', 4000, { low: 2500, mid: 2900, high: 3300, floorOnly: false }, 175)).toBe('**About 2,900 paid, and about $5,075 at the gate.** Count on 2,500.');
  });
});

describe('what a wrestler costs and brings in', () => {
  // The rest of the roster's Drawing Power is one number here, so the shares come out as the career's did.
  const roster = [{ id: 'bruno', starPower: 77.229, status: 'active' }, { id: 'others', starPower: 4316, status: 'active' }, { id: 'hurt', starPower: 900, status: 'injured' }];
  const all = manFigures(roster, weeks);
  it('reads his pay and his share of the gate from the books', () => {
    expect(Math.round(all.of('bruno', 77.229)!.cost / 100)).toBe(336);
    expect(Math.round(all.of('bruno', 77.229)!.brings / 100)).toBe(208);
    expect(all.everybody.toFixed(2)).toBe('1.57');
  });
  it("agrees with the office's own rule, which picks whom to let go", () => {
    const him = valuePerCost({ roster, history: weeks } as unknown as OwnerView).find((x) => x.id === 'bruno')!, his = all.of('bruno', 77.229)!;
    expect(his.brings / his.cost).toBeCloseTo(him.vpc, 9);
  });
  it('counts somebody who has just joined from his first check, and says nothing before it', () => {
    const joined = weeks.map((w, i) => (i < 2 ? w : { ...w, pay: { ...w.pay, new: 40000 + 10000 * i } }));
    expect(manFigures(roster, joined).of('new', 100)!.cost).toBe(65000);
    expect(manFigures(roster, weeks).of('new', 100)).toBeNull();
  });
  it('works out a newcomer from his price: his guarantee, and his points of the gate', () => {
    expect(Math.round(all.newcomer(233, { guarantee: 11700, points: 3.74 }).cost / 100)).toBe(472);
  });
  it('counts a newcomer in the roster he would join, so signing him changes nothing', () => {
    const him = { id: 'new', starPower: 233, status: 'active' as const };
    const signed = manFigures([...roster, him], [...weeks.slice(0, -1), { ...weeks.at(-1)!, pay: { ...weeks.at(-1)!.pay, new: 40000 } }]);
    expect(all.newcomer(233, { guarantee: 11700, points: 3.74 }).brings).toBeCloseTo(signed.of('new', 233)!.brings, 6);
  });
  it('has nothing to say before the first week', () => {
    expect(manFigures(roster, []).known).toBe(false);
    expect(all.known).toBe(true);
  });
});

describe('"Keep him"', () => {
  const kept: KeptAsk = { kind: 'release', week: 13, cash: 2087900, rate: 0.62, active: 11 };
  const now = { week: 14, cash: 2100000, rate: 0.6, active: 11 };
  it('holds for a month, then lets him ask again', () => {
    expect([13, 14, 15, 16].map((w) => askSettled(kept, 'release', { ...now, week: w }))).toEqual([true, true, true, true]);
    expect(askSettled(kept, 'release', { ...now, week: 17 })).toBe(false);
    expect(askSettled(undefined, 'release', now)).toBe(false);
  });
  it('ends sooner when he brings in a quarter less for a dollar, or half the money is gone', () => {
    expect(askSettled(kept, 'release', { ...now, rate: 0.47 })).toBe(true);
    expect(askSettled(kept, 'release', { ...now, rate: 0.46 })).toBe(false);
    expect(askSettled(kept, 'release', { ...now, cash: 1043000 })).toBe(false);
  });
  it('ends sooner for a signing when he is worth a quarter more for a dollar or the roster gets shorter', () => {
    const no: KeptAsk = { kind: 'hire', week: 16, cash: 2000000, rate: 2.28, active: 9 };
    const later = { week: 17, cash: 2000000, rate: 2.3, active: 9 };
    expect(askSettled(no, 'hire', later)).toBe(true);
    expect(askSettled(no, 'hire', { ...later, rate: 2.9 })).toBe(false);
    expect(askSettled(no, 'hire', { ...later, active: 8 })).toBe(false);
    // A no to letting somebody go is no answer about signing him later.
    expect(askSettled(no, 'release', later)).toBe(false);
  });
  it('reads back only what it could have written', () => {
    expect(readKept({ a: { ...kept, week: 13, extra: 1 }, b: { ...kept, week: 14 }, c: { ...kept, kind: 'raise' } }, 13)).toEqual({ a: { ...kept, week: 13 } });
    expect(readKept([kept], 13)).toBeUndefined();
  });
  it('keeps one answer a wrestler, and forgets the ones that have run out', () => {
    const old = { a: { ...kept, week: 2 }, b: { ...kept, week: 12 } };
    expect(keepAsk(old, 'c', kept, 13)).toEqual({ b: { ...kept, week: 12 }, c: kept });
    expect(keepAsk(old, 'b', null, 13)).toBeUndefined();
  });
});
