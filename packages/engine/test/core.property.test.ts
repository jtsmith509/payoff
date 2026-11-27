import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { loadPinnedConstants } from '@payoff/constants';
import {
  BAND_COUNT,
  BAND_EDGES,
  LETTER_BANDS,
  RngStream,
  ScriptedRng,
  bandIndex,
  clampGrade,
  clampStanding,
  dynamicUpdate,
  letterBand,
  normalizeGrade,
  seedStream,
  skewedNoise,
  standingInput,
} from '@payoff/engine';

const c = loadPinnedConstants();
const finite = fc.double({ noNaN: true, noDefaultInfinity: true, min: -1e6, max: 1e6 });

describe('grade scale (§1.1)', () => {
  it('property: clampGrade ∈ [0, 100]; normalized ∈ [0, 1]', () => {
    fc.assert(fc.property(finite, (g) => {
      const v = clampGrade(g);
      const x = normalizeGrade(g);
      return v >= 0 && v <= 100 && x >= 0 && x <= 1;
    }));
  });

  it('band edges: a value on an edge is in the upper band; the double just below is in the lower band', () => {
    expect(BAND_EDGES).toHaveLength(BAND_COUNT);
    for (let k = 1; k < BAND_COUNT; k++) {
      const edge = BAND_EDGES[k]!;
      expect(bandIndex(edge)).toBe(k);
      const below = edge - Math.max(Number.EPSILON * edge, Number.MIN_VALUE);
      expect(below).toBeLessThan(edge);
      expect(bandIndex(below)).toBe(k - 1);
    }
    expect(letterBand(0)).toBe('F-');
    expect(letterBand(100)).toBe('A+');
    expect(LETTER_BANDS).toHaveLength(15);
  });

  it('band edges are 100/15 apart (6.67 wide)', () => {
    for (let k = 1; k < BAND_COUNT; k++) expect(BAND_EDGES[k]! - BAND_EDGES[k - 1]!).toBeCloseTo(100 / 15, 12);
    expect(BAND_EDGES[14]).toBeCloseTo(93.3333333333, 9);
  });

  it('property: band index is monotone non-decreasing in g and in [0, 14]', () => {
    fc.assert(fc.property(finite, finite, (a, b) => {
      const [lo, hi] = a <= b ? [a, b] : [b, a];
      const ka = bandIndex(lo), kb = bandIndex(hi);
      return ka <= kb && ka >= 0 && kb <= 14;
    }));
  });

  it('NaN is surfaced, not clamped', () => {
    expect(() => clampGrade(Number.NaN)).toThrow();
  });
});

describe('standing scale (§1.2)', () => {
  it('property: standing ≥ 0; ln(1+S) ≥ 0 and monotone', () => {
    fc.assert(fc.property(finite, finite, (a, b) => {
      const [lo, hi] = a <= b ? [a, b] : [b, a];
      return clampStanding(a) >= 0 && standingInput(a) >= 0 && standingInput(lo) <= standingInput(hi);
    }));
  });
});

describe('core.dynamic_update (§1.4)', () => {
  const arbInput = fc
    .record({
      g: fc.double({ min: 0, max: 100, noNaN: true }),
      a: fc.double({ min: 0, max: 100, noNaN: true }),
      b: fc.double({ min: 0, max: 100, noNaN: true }),
      drivers: fc.double({ min: -50, max: 50, noNaN: true }),
      sigma: fc.double({ min: 0, max: 20, noNaN: true }),
      applyFloorPush: fc.boolean(),
      seed: fc.nat(),
    })
    .map(({ a, b, ...rest }) => ({ ...rest, floor: Math.min(a, b), ceiling: Math.max(a, b) }));

  it('property: output ∈ [0, 100] for any valid input and seed', () => {
    fc.assert(fc.property(arbInput, ({ seed, ...input }) => {
      const out = dynamicUpdate(input, c, new RngStream(seedStream(seed, 'talent')));
      return out >= 0 && out <= 100 && Number.isFinite(out);
    }));
  });

  it('property: with z = 0 and no drivers, a grade outside [f, c] moves toward the band and never past it', () => {
    fc.assert(fc.property(arbInput, ({ seed: _s, ...input }) => {
      const out = dynamicUpdate({ ...input, drivers: 0 }, c, new ScriptedRng({ normals: [0] }));
      // Non-strict at the float level: a gap of 1e-300 pulled by 20% can round back to g.
      if (input.g > input.ceiling) return out <= input.g && out >= input.ceiling;
      if (input.g < input.floor) return input.applyFloorPush ? out >= input.g && out <= input.floor : out === input.g;
      return out === input.g;
    }));
  });

  it('rejects floor above ceiling and negative sigma', () => {
    const rng = new ScriptedRng({ normals: [0, 0] });
    expect(() => dynamicUpdate({ g: 50, floor: 60, ceiling: 40, drivers: 0, sigma: 0.3 }, c, rng)).toThrow();
    expect(() => dynamicUpdate({ g: 50, floor: 40, ceiling: 60, drivers: 0, sigma: -1 }, c, rng)).toThrow();
  });
});

describe('core.skewed_noise (§1.5)', () => {
  it('property: downside spread ≥ upside spread for every skill; equal only at s = 1', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 1, noNaN: true }), (s) => {
      const up = skewedNoise(s, c, new ScriptedRng({ normals: [1] }));
      const down = -skewedNoise(s, c, new ScriptedRng({ normals: [-1] }));
      if (!(up >= 0 && down >= up)) return false;
      if (s === 1) return Math.abs(down - up) < 1e-15;
      return s > 1 - 1e-9 || down > up; // strictly wider wherever the difference is representable
    }));
  });

  it('property: higher skill never widens either side', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), (a, b) => {
      const [lo, hi] = a <= b ? [a, b] : [b, a];
      const up = (s: number) => skewedNoise(s, c, new ScriptedRng({ normals: [1] }));
      const dn = (s: number) => -skewedNoise(s, c, new ScriptedRng({ normals: [-1] }));
      return up(hi) <= up(lo) + 1e-15 && dn(hi) <= dn(lo) + 1e-15;
    }));
  });

  it('statistical skew: mean < 0 below s = 1, ≈ 0 at s = 1; median ≈ 0 (n = 100,000 each)', () => {
    const stats = (s: number) => {
      const rng = new RngStream(seedStream(11, 'match'));
      const xs: number[] = [];
      for (let i = 0; i < 100_000; i++) xs.push(skewedNoise(s, c, rng));
      xs.sort((p, q) => p - q);
      return { mean: xs.reduce((p, q) => p + q, 0) / xs.length, median: xs[xs.length >> 1]! };
    };
    const low = stats(0.2), mid = stats(0.6), top = stats(1);
    // Analytic mean = (σ_up − σ_down) / √(2π): s=0.2 → −0.0281, s=0.6 → −0.0102, s=1 → 0.
    const analytic = (s: number) => {
      const up = c.SIGMA_BASE * (1 - 0.6 * s);
      return (up - up * (1 + c.KAPPA * (1 - s))) / Math.sqrt(2 * Math.PI);
    };
    expect(analytic(0.2)).toBeCloseTo(-0.0281, 4);
    expect(Math.abs(low.mean - analytic(0.2))).toBeLessThan(0.001);
    expect(Math.abs(mid.mean - analytic(0.6))).toBeLessThan(0.001);
    expect(Math.abs(top.mean)).toBeLessThan(0.001);
    expect(low.mean).toBeLessThan(mid.mean);
    for (const st of [low, mid, top]) expect(Math.abs(st.median)).toBeLessThan(0.002);
  });

  it('rejects skill outside [0, 1]', () => {
    expect(() => skewedNoise(1.2, c, new ScriptedRng({ normals: [0] }))).toThrow();
    expect(() => skewedNoise(-0.1, c, new ScriptedRng({ normals: [0] }))).toThrow();
  });
});
