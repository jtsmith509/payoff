import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, careerOpening, createDraftWorld,
  draftContracts, draftPoints, generateDraftPool, judgedWorth, officeDraft, tick, toCents, tradeTerms,
} from '../src/index';

const c = loadPinnedConstants();
const pool = generateDraftPool({ seed: 2, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION,
  rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) }, c);
const economy = { version: 2 } as const, career = careerOpening([]);
const contracts = draftContracts(pool, c, economy, career.openingPay)!;
const ids = pool.candidates.map(x => x.id);

describe('opening trades for gate points', () => {
  it('uses the two exact thirds, rounding half a dollar up and limiting the swing to $100', () => {
    const ask = { guarantee: toCents(310), points: 4.58 };
    const more = { guarantee: toCents(388), points: 3.80, traded: toCents(-78) };
    expect(tradeTerms(ask, 1 / 3 - Number.EPSILON)).toStrictEqual({ guarantee: 23200, points: 5.36, traded: 7800 });
    for (const u of [1 / 3, 1 / 3 + Number.EPSILON, 2 / 3 - Number.EPSILON]) expect(tradeTerms(ask, u)).toStrictEqual(ask);
    for (const u of [2 / 3, 2 / 3 + Number.EPSILON]) expect(tradeTerms(ask, u)).toStrictEqual(more);
    expect(tradeTerms({ ...ask, guarantee: toCents(510) }, 0)).toStrictEqual({ guarantee: 41000, points: 5.58, traded: 10000 });
  });

  it('buys only the points paid for after the $15 floor, omitting a zero trade', () => {
    expect(tradeTerms({ guarantee: toCents(17), points: 2.05 }, 0)).toStrictEqual({ guarantee: 1500, points: 2.07, traded: 200 });
    expect(tradeTerms({ guarantee: toCents(15), points: 2.05 }, 0)).toStrictEqual({ guarantee: 1500, points: 2.05 });
  });

  it('credits only money given up, even as the market moves', () => {
    const lower = { traded: toCents(77) };
    expect(judgedWorth(toCents(308), lower)).toBe(23100);
    expect(judgedWorth(toCents(400), lower)).toBe(32300);
    expect(judgedWorth(toCents(80), lower)).toBe(1500);
    expect(judgedWorth(toCents(308), { traded: toCents(-77) })).toBe(30800);
    expect(judgedWorth(toCents(308), {})).toBe(30800);
  });

  it('prices the full pool before a pick, then signs the same offers in either order, at different sizes and after reload', () => {
    expect(career.openingPay).toBe('trade-v1');
    expect(Object.keys(contracts.terms)).toHaveLength(28);
    expect(contracts.terms.C0028).toStrictEqual({ guarantee: 28300, points: 5.63, traded: 9500 });
    expect(contracts.terms.C0009).toStrictEqual({ guarantee: 43400, points: 3.56, traded: -8700 });
    const record = JSON.parse(JSON.stringify(career));
    for (const picks of [ids.slice(0, 10), ids.slice(0, 14).reverse(), ids.slice(14), officeDraft(pool, 'booker', contracts)]) {
      const w = createDraftWorld(pool, picks, c, { economy, career: record });
      const loaded = JSON.parse(JSON.stringify(w));
      for (const id of picks) {
        const { key, signedWeek, endsWeek, ...terms } = loaded.wrestlers[id].deal;
        expect(terms).toStrictEqual(contracts.terms[id]);
        expect([key, signedWeek, endsWeek]).toEqual([id + '/1', 0, w.wrestlers[id]!.deal!.endsWeek]);
      }
    }
  });

  it('counts all offered hundredths including the bench, allowing 75.00 and refusing 75.01 even at 72.49 in asks', () => {
    const at = ids.slice(0, 20).filter((_, i) => i !== 1 && i !== 5);
    const over = ids.slice(0, 19).filter((_, i) => i !== 1 && i !== 16);
    expect(draftPoints(contracts, at)).toBe(75);
    expect(draftPoints(contracts, over)).toBe(75.01);
    expect(createDraftWorld(pool, at, c, { economy, career }).promotion!.roster).toHaveLength(18);
    expect(() => createDraftWorld(pool, over, c, { economy, career })).toThrow(/75.01/);
    const old = createDraftWorld(pool, over, c, { economy, career: careerOpening([], null) });
    expect(draftPoints(draftContracts(pool, c, economy)!, over)).toBe(72.49);
    expect(old.wrestlers.C0028!.deal).not.toHaveProperty('traded');
  });

  it('leaves the chosen guarantee alone in week one and replaces both terms on a voluntary raise', () => {
    const w = createDraftWorld(pool, ids.slice(0, 14), c, { economy, career });
    const office = { ticketPrice: w.promotion!.ticketPrice, release: null, hire: null };
    const play = (raises: string[]) => tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS, ownerDecisions: () => ({ ...office, raises }) } }).world;
    const kept = play([]).wrestlers.C0028!;
    expect(kept.deal?.traded).toBe(9500);
    expect(kept.weeksShort).toBeUndefined();
    const raised = play(['C0028']).wrestlers.C0028!;
    expect(raised.deal).toMatchObject({ guarantee: 37800, points: 4.68 });
    expect(raised.deal).not.toHaveProperty('traded');
  });
});
