/**
 * Play ahead's cash stops (the 0.53.0 review): the runway on recurring costs, and an emergency that a short runway at the
 * press doesn't excuse, so an ordinary first week plays on and a disastrous one stops.
 */
import { describe, expect, it } from 'vitest';
import { emergency, recurring, runway, under, weeklyCost, weeklyLoss } from '../src/ahead';

describe('Play ahead\'s cash stops', () => {
  it('judges the runway on recurring costs: one-time items stay out', () => {
    expect(recurring({ outflow: 30_000, oneTime: 20_000 })).toBe(10_000);
    expect(weeklyCost([{ outflow: 9_000 }, { outflow: 30_000, oneTime: 21_000 }])).toBe(9_000);
    expect(weeklyCost([])).toBe(0);
    expect(under(50_000, 9_000, 8)).toBe(true);
    expect(under(50_000, 0, 8)).toBe(false);
  });
  const wk = (net: number, more: object = {}) => ({ outflow: 17_700, net, ...more });
  it('a promotion that makes money is never short, however little its cash covers (I501)', () => {
    // The owner's own game: $141,113 in the bank, under eight weeks of $17,700 costs, and still earning.
    expect(under(141_113, 17_700, 8)).toBe(true);
    expect(weeklyLoss([wk(900), wk(1_200), wk(-400), wk(3_000)])).toBe(0);
    expect(runway(141_113, [wk(900), wk(1_200), wk(-400), wk(3_000)])).toBeNull();
  });
  it('counts the weeks the cash lasts at what the last five have lost', () => {
    const h = [wk(50_000), wk(-3_000), wk(-5_000), wk(-4_000), wk(-6_000), wk(-2_000)];
    expect(weeklyLoss(h)).toBe(4_000);
    expect(runway(30_000, h)).toBe(7);
    expect(runway(3_000, h)).toBe(0);
  });
  it('waits for four weeks of books, and leaves one-time money out both ways', () => {
    expect(weeklyLoss([wk(-9_000), wk(-9_000), wk(-9_000)])).toBe(0);
    // December's $15,000 budget out, then $6,000 of it back: still a $1,000 loss each week
    expect(weeklyLoss([wk(-1_000), wk(-16_000, { oneTime: 15_000 }), wk(5_000, { oneTimeIn: 6_000 }), wk(-1_000)])).toBe(1_000);
  });
  it('an ordinary first week from $50,000 plays on', () => {
    // about $9,000 of costs against a $6,500 gate: down $2,500
    expect(emergency(50_000, 47_500, { outflow: 9_000 }, 9_000, false)).toBeNull();
  });
  it('a disastrous first week stops, even though the runway was already short at the press', () => {
    // an exceptional $20,000 bill that isn't a one-time budget item: a 40% drop
    expect(emergency(50_000, 30_000, { outflow: 29_000 }, 29_000, false)).toMatchObject({ kind: 'drop', loss: 20_000 });
    // a short runway at the press doesn't excuse the drop
    expect(emergency(50_000, 30_000, { outflow: 29_000 }, 29_000, true)).toMatchObject({ kind: 'drop' });
  });
  it('stops when cash newly falls under two weeks of costs, but not again for a thin start', () => {
    expect(emergency(20_000, 17_000, { outflow: 9_000 }, 9_000, false)).toMatchObject({ kind: 'thin' });
    expect(emergency(20_000, 17_000, { outflow: 9_000 }, 9_000, true)).toBeNull();
  });
  it('a refund in doesn\'t hide a drop (the 0.54.0 review)', () => {
    // the December budget's $15,000 refund came in the week a $30,000 loss went out: down only $15,000 on the books
    expect(emergency(100_000, 85_000, { outflow: 40_000, oneTimeIn: 15_000 }, 10_000, false)).toMatchObject({ kind: 'drop', loss: 30_000 });
    expect(emergency(100_000, 95_000, { outflow: 20_000, oneTimeIn: 15_000 }, 10_000, false)).toBeNull();
  });
  it('stops again when cash climbs back over two weeks and falls under again (the 0.54.0 review)', () => {
    // thin at the press: a week still thin isn't news; then a week ends at $25,000 (over two weeks), and the next under
    const cost = 10_000;
    let wasThin = under(15_000, cost, 2);
    expect(emergency(15_000, 14_000, { outflow: 10_000 }, cost, wasThin)).toBeNull();
    wasThin = under(14_000, cost, 2);
    expect(emergency(14_000, 25_000, { outflow: 10_000 }, cost, wasThin)).toBeNull();
    wasThin = under(25_000, cost, 2);
    expect(wasThin).toBe(false);
    expect(emergency(25_000, 19_000, { outflow: 10_000 }, cost, wasThin)).toMatchObject({ kind: 'thin' });
  });
  it('a planned one-time payment (the December budget) isn\'t a drop on its own', () => {
    expect(emergency(100_000, 70_000, { outflow: 40_000, oneTime: 28_000 }, 12_000, false)).toBeNull();
  });
});
