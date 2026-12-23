import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, PAYROLL, cents, dealFor, draftTerms,
  generateDraftPool, tradeTerms, worthOf, type Deal,
} from '../src/index';
import { SHARE, SHARES, dealAt, guaranteeAt, guaranteeAt40, sharePoints } from '../src/econ/share';

const c = loadPinnedConstants();
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const economy = { version: 2 } as const;
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

describe('terms at a share of the gate', () => {
  it('uses the seven steps, whole dollars, the floor and hundredths of a point', () => {
    expect(SHARES).toEqual([30, 35, 40, 45, 50, 55, 60]);
    expect(SHARE.DEFAULT).toBe(40);
    expect(SHARES.map(s => guaranteeAt(cents(10_000), s))).toEqual([15_500, 12_800, 10_000, 8_000, 6_000, 4_000, 2_000]);
    expect(guaranteeAt(cents(4_000), 60)).toBe(1_500);
    expect([150, 260, 600, 750].map(s => sharePoints(s, 1))).toEqual([0, 1, 3.5, 4.89]);
  });
  it('returns every agreed dollar and preserves the trade across a round trip', () => {
    for (const s of SHARES) for (let d = 15; d <= 900; d++) {
      expect(guaranteeAt(guaranteeAt40(cents(d * 100), s), s)).toBe(d * 100);
    }
    const at40 = { guarantee: cents(4_000), traded: cents(1_000) };
    const deal: Deal = { key: 'w1/1', points: 2, signedWeek: 0, endsWeek: 40, ...at40, at40 };
    expect(dealAt(deal, 60).guarantee).toBe(1_500);
    expect(dealAt(dealAt(dealAt(deal, 60), 30), 40)).toEqual(deal);
  });
  it('stops the larger guarantee at half a point and keeps a zero ask out of the trade', () => {
    expect(tradeTerms({ guarantee: cents(30_800), points: 0.6 }, 0.1, 'share')).toMatchObject({ guarantee: 31_800, points: 0.5, traded: -1000 });
    expect(tradeTerms({ guarantee: cents(9_000), points: 0 }, 0.9, 'share')).toEqual({ guarantee: 9_000, points: 0 });
  });
  it('signs a prospect for no points with a guarantee based on the original ask', () => {
    const pool = generateDraftPool(identity(1), c);
    const ch = pool.characters[0]!, w = { id: ch.id, starPower: 0 };
    const base = worthOf(1, w, ch, 1, PAYROLL[2]);
    expect(dealFor(1, w, ch, 1, 1, 53, 1, PAYROLL[2], 60)).toMatchObject({
      guarantee: guaranteeAt(base.guarantee, 60), points: 0, at40: { guarantee: base.guarantee },
    });
  });
  it('keeps every unflagged opening offer for seeds 1 to 5', () => {
    expect([1, 2, 3, 4, 5].map(seed => digest(draftTerms(generateDraftPool(identity(seed), c), economy, c, 'trade-v1')))).toEqual([
      '536a5c9222f9c7751a1ee6db6d51ab9a55b9c4574b5e7836e632394cf2eec240',
      'cc3d54440f5509fd40b54ade23061e22a2d7f6527be4d2ea496f073552d058cc',
      'a581f13d301c068160eae29a72a167a1cfa3a501ee867c65dd7d7f3a21711e12',
      '1af7fe621d8e9ca7060cd392f4f3f3be758d3d936d4476727d6c8d257c74da99',
      '563b3cfaf210b328395323bea1bb7a3a4672974a53abc8843696c3c435a9136b',
    ]);
  });
});
