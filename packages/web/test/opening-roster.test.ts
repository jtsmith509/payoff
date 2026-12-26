import { describe, expect, it } from 'vitest';
import { loadPinnedConstants } from '@payoff/constants';
import { DRAFT, createDraftWorld, draftFingerprint, draftProblem, draftTerms, generateDraftPool, officeDraft } from '@payoff/engine';
import { NEW_GAME, PROMOTION, ROAD, SANDBOX, openingEconomy, runIdentity, savedDraftProblem } from '../src/scenarios';

const C = loadPinnedConstants();
const seed = 2;
const pool = generateDraftPool(runIdentity(seed, C), C);
const ids = pool.candidates.map(x => x.id);
const economy = { version: 2 } as const;
const opening = { ...NEW_GAME, economy };

describe('Promotion Mode opening contracts', () => {
  it('admits nineteen under the points limit, opening with the same terms on a restart', () => {
    const picks = ids.slice(-19).sort();
    const drafted = { picks, poolVersion: pool.version, fingerprint: pool.fingerprint };
    const run = PROMOTION.start(seed, C, { drafted }, opening);
    expect(run.scenario.startCash).toBe(5_000_000);
    expect(run.world.promotion!.roster).toEqual(picks);
    expect(run.world.promotion!.allowance).toBeUndefined();
    expect(run.world.economy).toEqual(economy);
    expect(PROMOTION.start(seed, C, { drafted: run.drafted }, opening).world).toEqual(run.world);
    expect(createDraftWorld(pool, picks, C, { economy }).promotion!.cash).toBe(5_000_000);
  });

  it('checks every commitment, accepting the last hundredth and refusing the next', () => {
    const picks = ids.slice(0, 10); // More than the old opening allowance.
    const terms = draftTerms(pool, economy);
    const limit = picks.reduce((v, id) => v + Math.round(100 * terms[id]!.points), 0) / 100;
    expect(draftProblem(pool, picks, { terms, limit })).toBeNull();
    expect(createDraftWorld(pool, picks, { ...C, CONTRACT_POINT_CAP: limit }, opening).promotion!.roster).toHaveLength(10);
    expect(() => createDraftWorld(pool, picks, { ...C, CONTRACT_POINT_CAP: limit - 0.01 }, opening)).toThrow(/point/);
    expect(() => createDraftWorld(pool, ids, C, opening)).toThrow(/point/);
    expect(() => createDraftWorld(pool, picks.slice(1), C, opening)).toThrow(/at least 10/);
    expect(() => createDraftWorld(pool, [...picks, picks[0]!], C, opening)).toThrow(/twice/);
    expect(() => createDraftWorld(pool, [...picks, 'stranger'], C, opening)).toThrow(/draft pool/);
  });

  it('prices all 28 picks as signed, even when the booker passed on them', () => {
    expect(ids).toHaveLength(28);
    const terms = draftTerms(pool, economy);
    for (const picks of [ids.slice(0, 14), ids.slice(14)]) {
      const world = createDraftWorld(pool, picks, C, opening);
      for (const id of picks) expect(world.wrestlers[id]!.deal).toMatchObject(terms[id]!);
    }
  });

  it('keeps fourteen legal booker picks, including when dear picks have to give way', () => {
    const terms = draftTerms(pool, economy, C, 'trade-v1');
    const cheap = [...ids].sort((a, b) => terms[a]!.points - terms[b]!.points).slice(0, DRAFT.RECOMMENDED);
    const floor = cheap.reduce((v, id) => v + Math.round(100 * terms[id]!.points), 0) / 100;
    for (const limit of [C.CONTRACT_POINT_CAP, floor]) {
      const picks = officeDraft(pool, 'booker', { terms, limit });
      expect(picks).toHaveLength(14);
      expect(draftProblem(pool, picks, { terms, limit })).toBeNull();
      expect(PROMOTION.start(seed, { ...C, CONTRACT_POINT_CAP: limit }, undefined, opening).drafted!.picks).toEqual(picks);
    }
  });

  it('keeps the old pool, allowance and maximum on an older draft or replay', () => {
    // A new career talks salaries (D253, I523); the written stories and an older draft don't.
    expect(openingEconomy(PROMOTION.id, false)).toEqual({ ...economy, talks: 1 });
    expect(openingEconomy(PROMOTION.id, true)).toBeNull();
    for (const def of [SANDBOX, ROAD]) expect(openingEconomy(def.id, false)).toEqual({ version: 1 });
    const old = openingEconomy(PROMOTION.id, false, true);
    expect(old).toEqual({ version: 1 });
    const drafted = { picks: officeDraft(pool, 'booker'), poolVersion: 4, fingerprint: '253d83b0a00d00fd' };
    expect(savedDraftProblem(seed, C, drafted)).toBeNull();
    for (const opts of [NEW_GAME, { ...NEW_GAME, economy: old! }]) {
      const run = PROMOTION.start(seed, C, { drafted }, opts);
      expect(run.world.promotion!.allowance!.left).toBe(0);
      expect(() => createDraftWorld(pool, ids.slice(-19), C, opts)).toThrow(/at most 18/);
      expect(() => createDraftWorld(pool, ids.slice(0, 10), C, opts)).toThrow(/allowance/);
    }
  });
});

it('uses the same trial constants to quote an opening roster and issue its contracts', () => {
  const picks = ids.slice(0, 10);
  const trial = { ...C, CONTRACT_GUARANTEE_BASE: 20, CONTRACT_POINT_SCALE: 1.25 };
  const preview = draftTerms(pool, economy, trial)[picks[0]!]!;
  const usual = draftTerms(pool, economy, C)[picks[0]!]!;
  expect(preview.points).toBeLessThan(usual.points);
  expect(preview.guarantee).toBeLessThan(usual.guarantee);
  const w = createDraftWorld(pool, picks, trial, opening);
  expect(w.wrestlers[picks[0]!]!.deal).toMatchObject({ points: preview.points, guarantee: preview.guarantee });
});

it('rebuilds territory 2 from all four recorded recipe 4 prints (Q18), keeping the original picks', () => {
  const picks = officeDraft(pool, 'booker');
  const fingerprints = ['253d83b0a00d00fd', '2094256a0b7ca39e', '86a2e6defe9775ad', 'f2242c532376e69f'];
  for (const fingerprint of fingerprints) {
    const drafted = { picks, poolVersion: 4, fingerprint };
    expect(savedDraftProblem(seed, C, drafted)).toBeNull();
    const rebuilt = PROMOTION.start(seed, C, { drafted }, NEW_GAME);
    expect(rebuilt.world.promotion!.roster).toEqual(picks);
    expect(rebuilt.drafted!.fingerprint).toBe(pool.fingerprint);
    expect(savedDraftProblem(seed + 1, C, drafted)).toMatch(/different pool/);
    expect(savedDraftProblem(seed, C, { ...drafted, poolVersion: 2 })).toMatch(/different pool/);
    expect(savedDraftProblem(seed, C, { ...drafted, picks: [...picks, 'stranger'] })).toBeTruthy();
  }
});

it('keeps an exact older print outside Q18 and rejects a real grade change in both formats', () => {
  const other = generateDraftPool(runIdentity(17, C), C);
  const picks = officeDraft(other, 'booker');
  const who = picks[0]!, w = other.wrestlers[who]!;
  const changed = { ...other, wrestlers: { ...other.wrestlers, [who]: { ...w, grades: { ...w.grades,
    persona: { ...w.grades.persona, value: w.grades.persona.value + 1 },
  } } } };
  for (const format of ['legacy', 'current'] as const) {
    const drafted = { picks, poolVersion: 4, fingerprint: draftFingerprint(other, 4, format)! };
    expect(savedDraftProblem(17, C, drafted)).toBeNull();
    const different = { ...drafted, fingerprint: draftFingerprint(changed, 4, format)! };
    expect(savedDraftProblem(17, C, different)).toMatch(/different pool/);
    expect(() => PROMOTION.start(17, C, { drafted: different })).toThrow(/different pool/);
  }
});
