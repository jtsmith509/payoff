/**
 * The feud pay in the week (I410): a running feud's advertised meetings pay both sides new Star Power, the blowoff winner
 * takes a final share, and a world without the rules plays as before.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, FEUD_PAY_DECAY, FEUD_PAY_RATE, RULESET_VERSION, STANDARD_SCENARIO, challengerOf, createDraftWorld,
  finalShare, generateDraftPool, greedyBooker, officeDraft, tick, worldHash,
  type FeudPay, type SimEvent, type SimHooks, type WeekCards, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const draft = (seed: number, feudPay: boolean): World => {
  const pool = generateDraftPool(id(seed), c);
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, {
    halls: true, admission: true, finishes: true, feuds: true, promos: true, starPowerRules: 'walk-v1', ...(feudPay ? { feudPay: 1 as const } : {}),
  });
};
const step = (world: World, hooks: SimHooks = DEFAULT_HOOKS) => tick(world, { constants: c, hooks });
const relOf = (world: World, key: string) => world.relationships.find((r) => r.key === key)!;
const sp = (world: World, x: string) => world.wrestlers[x]!.starPower;
const without = (world: World): World => { const { feudPay: _f, ...rest } = world; return rest as World; };
// The rules' own decay against the walk's, on what the week without them left (its summary's after, before decay).
const decayGap = (off: ReturnType<typeof tick>, id: string) => off.summary.starPower[id]!.after * (c.WALK_DECAY - FEUD_PAY_DECAY);
interface Week { before: World; after: World; events: readonly SimEvent[] }
/** A career of the given length, week by week. */
const career = (seed: number, weeks: number): Week[] => {
  const out: Week[] = [];
  let w = draft(seed, true);
  for (let k = 0; k < weeks; k++) { const r = step(w); out.push({ before: w, after: r.world, events: r.events }); w = r.world; }
  return out;
};
const runs = [career(3, 24), career(7, 24)];
const all = runs.flat();
const paysOf = (wk: Week) => wk.events.filter((e) => e.type === 'feud_pay').map((e) => e.payload as { key: string; a: string; b: string; fans: number; take: Record<string, number>; winner: string | null; challenger: string | null; number: boolean });

describe('feud pay in the week', () => {
  it('a world without the rules hashes as before', () => {
    let w = draft(3, false);
    for (let k = 0; k < 10; k++) w = step(w).world;
    expect(w).not.toHaveProperty('feudPay');
    expect(worldHash(w)).toBe('fcdf7561ea341836d93b0b0b9f57185078a88ef04585f547674e262ef89de9ff');
  });

  it('the rules are on the world', () => {
    expect(draft(3, true).feudPay).toBe(1);
  });

  it('a feud that starts opens its record at the week\'s Star Power, with its challenger', () => {
    let seen = 0;
    for (const wk of all) {
      for (const e of wk.events.filter((x) => x.type === 'program_start')) {
        const key = (e.payload as { key: string }).key;
        const r = relOf(wk.after, key);
        if (!r.program) continue;
        const pay = r.program.pay!;
        expect(pay).toBeDefined();
        expect(pay.paid).toBe(0);
        expect(pay.opening).toEqual({ [r.a]: sp(wk.before, r.a), [r.b]: sp(wk.before, r.b) });
        // The roster as the week's feuds see it: anyone retiring or leaving this week is already off it.
        const roster = wk.before.promotion!.roster.filter((x) => !['retired', 'departed'].includes(wk.after.wrestlers[x]?.status ?? 'departed'));
        const order = [...roster].sort((x, y) => sp(wk.before, y) - sp(wk.before, x) || (x < y ? -1 : 1));
        expect(pay.challenger).toBe(challengerOf(r.a, r.b, (x) => order.indexOf(x) + 1, roster.length));
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(2);
  });

  it('a working week pays the rate on the fans it brought, into both sides\' Star Power', () => {
    const paid = all.flatMap((wk) => paysOf(wk).map((p) => ({ wk, p })));
    expect(paid.length).toBeGreaterThan(3);
    for (const { p } of paid) {
      expect(p.fans).toBeGreaterThan(0);
      expect(p.take[p.a]! + p.take[p.b]!).toBeCloseTo(FEUD_PAY_RATE * p.fans, 6);
    }
    // The same week without the rules: each side ends with its take less than with them (decay after).
    const { wk, p } = paid.find(({ wk: x, p: q }) => !x.events.some((e) => e.type === 'blowoff' && (e.payload as { key: string }).key === q.key))!;
    const off = step(without(wk.before));
    for (const x of [p.a, p.b]) expect(sp(wk.after, x) - sp(off.world, x)).toBeCloseTo(p.take[x]! * (1 - FEUD_PAY_DECAY) + decayGap(off, x), 6);
  });

  it('the record adds the week\'s take and the winner\'s week', () => {
    for (const wk of all) for (const p of paysOf(wk)) {
      const before = relOf(wk.before, p.key).program?.pay;
      const after = relOf(wk.after, p.key).program?.pay;
      if (!before || !after) continue;
      expect(after.paid).toBeCloseTo(before.paid + p.take[p.a]! + p.take[p.b]!, 6);
      if (p.winner) expect(after.won[p.winner]).toBe((before.won[p.winner] ?? 0) + 1);
    }
  });

  it('a week apart pays nothing and leaves the record alone', () => {
    let seen = 0;
    for (const wk of all) for (const r0 of wk.before.relationships) {
      if (!r0.program?.pay) continue;
      const met = wk.events.some((e) => e.type === 'match_result' && e.participants.includes(r0.a) && e.participants.includes(r0.b));
      const r1 = wk.after.relationships.find((r) => r.key === r0.key);
      if (met || !r1?.program) continue;
      expect(paysOf(wk).some((p) => p.key === r0.key)).toBe(false);
      expect(r1.program.pay).toEqual(r0.program.pay);
      seen++;
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('the blowoff winner takes the final share, and the blowoff says what the feud paid', () => {
    let seen = 0;
    for (const wk of all) for (const e of wk.events.filter((x) => x.type === 'blowoff')) {
      const pl = e.payload as { key: string; pay?: { opening: Record<string, number>; closing: Record<string, number>; paid: number; final: number; winner: string | null } };
      const r0 = relOf(wk.before, pl.key);
      if (!r0.program?.pay) continue;
      expect(pl.pay).toBeDefined();
      const pay = pl.pay!;
      expect(pay.opening).toEqual(r0.program.pay.opening);
      expect(pay.closing).toEqual({ [r0.a]: sp(wk.after, r0.a), [r0.b]: sp(wk.after, r0.b) });
      const week = paysOf(wk).find((p) => p.key === pl.key);
      const take = week ? week.take : { [r0.a]: 0, [r0.b]: 0 };
      expect(pay.paid).toBeCloseTo(r0.program.pay.paid + take[r0.a]! + take[r0.b]!, 6);
      expect(pay.final).toBeCloseTo(pay.winner ? finalShare({ ...r0.program.pay, paid: pay.paid } as FeudPay) : 0, 6);
      expect(relOf(wk.after, pl.key).program).toBeNull();
      const off = step(without(wk.before));
      for (const x of [r0.a, r0.b]) expect(sp(wk.after, x) - sp(off.world, x)).toBeCloseTo((take[x]! + (pay.winner === x ? pay.final : 0)) * (1 - FEUD_PAY_DECAY) + decayGap(off, x), 6);
      seen++;
    }
    expect(seen).toBeGreaterThan(0);
  });

  it('a feud dropped in a week it works pays that week\'s nights and no final share', () => {
    // Find a running feud the cards book, and drop it that week.
    const wk = all.find((x) => paysOf(x).length > 0 && !x.events.some((e) => e.type === 'blowoff'))!;
    const p = paysOf(wk)[0]!;
    const hooks: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => ({ ...greedyBooker(input.view, input.constants, input.rng), feuds: { drop: [{ a: p.a, b: p.b, by: 'owner' }] } } as WeekCards) };
    const r = step(wk.before, hooks);
    const mine = r.events.find((e) => e.type === 'feud_pay' && (e.payload as { key: string }).key === p.key);
    expect(mine).toBeDefined();
    expect(r.events.some((e) => e.type === 'program_end' && (e.payload as { key: string; reason: string }).key === p.key)).toBe(true);
    expect(r.events.some((e) => e.type === 'blowoff' && (e.payload as { key: string }).key === p.key)).toBe(false);
    expect(relOf(r.world, p.key).program).toBeNull();
    const take = (mine!.payload as { take: Record<string, number> }).take;
    const off = step(without(wk.before), hooks);
    for (const x of [p.a, p.b]) expect(sp(r.world, x) - sp(off.world, x)).toBeCloseTo(take[x]! * (1 - FEUD_PAY_DECAY) + decayGap(off, x), 6);
  });

  it('a saved world keeps the record and plays on the same', () => {
    const run = (save: boolean) => {
      let w = draft(7, true);
      for (let k = 0; k < 6; k++) {
        w = step(w).world;
        if (save && k === 3) w = JSON.parse(JSON.stringify(w)) as World;
      }
      return worldHash(w);
    };
    expect(run(true)).toBe(run(false));
  });

  it('Star Power decays at the feud pay\'s rate after the week settles', () => {
    const w0 = all[5]!.before;
    const r = step(w0);
    const ids = Object.keys(r.summary.starPower).filter((x) => r.world.wrestlers[x]!.status === 'active');
    expect(ids.length).toBeGreaterThan(5);
    for (const x of ids) expect(sp(r.world, x)).toBeCloseTo(r.summary.starPower[x]!.after * (1 - FEUD_PAY_DECAY), 9);
  });
});
