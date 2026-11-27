import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { PAYOUT_WEIGHT_SCALE, addCents, cents, formatCents, splitLargestRemainder, toCents } from '@payoff/engine';

describe('money (brief §3.8)', () => {
  it('toCents rounds half away from zero and absorbs float artifacts', () => {
    expect(toCents(1.005)).toBe(101); // 1.005 * 100 = 100.49999999999999 in binary
    expect(toCents(0.125)).toBe(13);
    expect(toCents(-0.125)).toBe(-13);
    expect(toCents(1.5)).toBe(150);
    expect(toCents(0.004)).toBe(0);
    expect(toCents(-0.004)).toBe(0);
    expect(Object.is(toCents(-0.001), 0)).toBe(true); // no −0
    expect(toCents(10_000)).toBe(1_000_000);
    expect(() => toCents(Number.NaN)).toThrow();
  });

  it('formatCents', () => {
    expect(formatCents(cents(123456))).toBe('$1,234.56');
    expect(formatCents(cents(-5))).toBe('-$0.05');
    expect(formatCents(addCents(cents(1), cents(2)))).toBe('$0.03');
  });

  it('largest remainder: worked example', () => {
    // $1.00 split three ways equally → 34, 33, 33 (tie goes to the earliest index).
    expect(splitLargestRemainder(cents(100), [1, 1, 1])).toEqual([34, 33, 33]);
    // Remainders .5/.3/.2 of 10 cents by 0.15/0.33/0.52 → exact 1.5, 3.3, 5.2 → 2, 3, 5.
    expect(splitLargestRemainder(cents(10), [0.15, 0.33, 0.52])).toEqual([2, 3, 5]);
    expect(splitLargestRemainder(cents(0), [1, 2])).toEqual([0, 0]);
    expect(splitLargestRemainder(cents(0), [])).toEqual([]);
  });

  it('largest remainder: rejects invalid input', () => {
    expect(() => splitLargestRemainder(cents(5), [])).toThrow();
    expect(() => splitLargestRemainder(cents(5), [0, 0])).toThrow();
    expect(() => splitLargestRemainder(cents(5), [1, -1])).toThrow();
    expect(() => splitLargestRemainder(-5 as never, [1])).toThrow();
  });

  it('property: parts sum exactly to the pool, are ≥ 0, and each is within 1 cent of its exact share at the fixed weight scale', () => {
    const q = (w: number) => Math.round(w * PAYOUT_WEIGHT_SCALE);
    fc.assert(
      fc.property(
        fc.nat({ max: 50_000_000 }),
        fc.array(fc.double({ min: 0, max: 1000, noNaN: true }), { minLength: 1, maxLength: 14 }).filter((ws) => ws.some((w) => q(w) > 0)),
        (pool, ws) => {
          const parts = splitLargestRemainder(cents(pool), ws);
          const total = ws.reduce((a, w) => a + q(w), 0);
          const sum = parts.reduce((a, b) => a + b, 0);
          return (
            sum === pool &&
            parts.every((p, i) => Number.isInteger(p) && p >= 0 && Math.abs(p - (pool * q(ws[i]!)) / total) < 1 + 1e-6)
          );
        },
      ),
    );
  });

  it('weights below half a millionth quantize to 0: they get nothing, and a pool with only such weights is rejected', () => {
    expect(splitLargestRemainder(cents(100), [4e-7, 1])).toEqual([0, 100]);
    expect(() => splitLargestRemainder(cents(1), [5e-324])).toThrow();
  });
});
