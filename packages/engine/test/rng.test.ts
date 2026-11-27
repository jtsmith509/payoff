import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { RngStream, STREAM_NAMES, seedStream, seedStreams } from '@payoff/engine';

describe('core.rng', () => {
  it('xoshiro128** matches the reference implementation for a known state', () => {
    // Reference values computed from the public-domain C reference (Blackman & Vigna) with s = {1, 2, 3, 4}.
    const s = new RngStream([1, 2, 3, 4]);
    expect([s.nextUint32(), s.nextUint32(), s.nextUint32(), s.nextUint32()]).toEqual([11520, 0, 5927040, 70819200]);
  });

  it('same seed → identical stream states and sequences', () => {
    expect(seedStreams(7)).toEqual(seedStreams(7));
    const a = new RngStream(seedStream(7, 'match'));
    const b = new RngStream(seedStream(7, 'match'));
    for (let i = 0; i < 100; i++) expect(a.nextFloat()).toBe(b.nextFloat());
  });

  it('different seeds and different names give different streams', () => {
    expect(seedStream(7, 'match')).not.toEqual(seedStream(8, 'match'));
    expect(seedStream(7, 'match')).not.toEqual(seedStream(7, 'draw'));
    // Seeds that differ only above 32 bits still differ.
    expect(seedStream(1, 'match')).not.toEqual(seedStream(1 + 2 ** 32, 'match'));
  });

  it('snapshot → reopen continues the same sequence', () => {
    const a = new RngStream(seedStream(99, 'ai'));
    for (let i = 0; i < 37; i++) a.nextUint32();
    const b = new RngStream(a.snapshot());
    for (let i = 0; i < 50; i++) expect(b.nextUint32()).toBe(a.nextUint32());
  });

  it('rejects bad seeds and all-zero state', () => {
    expect(() => seedStream(-1, 'x')).toThrow();
    expect(() => seedStream(1.5, 'x')).toThrow();
    expect(() => new RngStream([0, 0, 0, 0])).toThrow();
  });

  it('property: nextFloat ∈ [0, 1), nextUint32 is a uint32', () => {
    fc.assert(
      fc.property(fc.nat({ max: Number.MAX_SAFE_INTEGER }), fc.constantFrom(...STREAM_NAMES), (seed, name) => {
        const s = new RngStream(seedStream(seed, name));
        for (let i = 0; i < 50; i++) {
          const f = s.nextFloat();
          const u = s.nextUint32();
          if (!(f >= 0 && f < 1)) return false;
          if (!(Number.isInteger(u) && u >= 0 && u < 2 ** 32)) return false;
        }
        return true;
      }),
    );
  });

  it('statistical: uniform mean ≈ 0.5, normal mean ≈ 0 and sd ≈ 1 (fixed seed, n = 200,000)', () => {
    const s = new RngStream(seedStream(2026, 'match'));
    const n = 200_000;
    let su = 0, sn = 0, sn2 = 0;
    for (let i = 0; i < n; i++) {
      su += s.nextFloat();
      const z = s.normal();
      sn += z;
      sn2 += z * z;
    }
    const mean = sn / n;
    expect(Math.abs(su / n - 0.5)).toBeLessThan(0.005);
    expect(Math.abs(mean)).toBeLessThan(0.01);
    expect(Math.abs(Math.sqrt(sn2 / n - mean * mean) - 1)).toBeLessThan(0.01);
  });
});
