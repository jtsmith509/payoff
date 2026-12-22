/**
 * The rotate loop (I410, sameness step 4): a pairing on consecutive weeknight cards costs the match, the streak read
 * from the pair's meetings, and only a world with the rules records the weeknight meeting.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  BLOWOFF_MIN_MEETINGS, DEFAULT_HOOKS, ENGINE_VERSION, FRESH_LIFT, REPEAT_CAP, REPEAT_COST, RULESET_VERSION, STANDARD_SCENARIO, blowoffReady,
  calendarWeek, createDraftWorld, generateDraftPool, loopStreak, officeDraft, pairKey, repeatMult, runningPrograms,
  syntheticBookerView, tick, type Meeting, type SimHooks, type WeekCards, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const draft = (repeatRules: boolean, seed = 7, feuds = true): World => {
  const pool = generateDraftPool(id(seed), c);
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, { halls: true, admission: true, finishes: true, feuds, promos: true, starPowerRules: 'walk-v1', ...(repeatRules ? { repeatRules: 'rotate-v1' as const } : {}) });
};
const m = (week: number, opts: { loop?: boolean; big?: boolean } = { loop: true }): Meeting => ({
  week, winner: null, finish: 'pinfall', minutes: 10, big: opts.big === true, blowoff: false, ...(opts.loop ? { loop: true as const } : {}),
});

describe('repeatMult', () => {
  it('costs a tenth a week in a row, to the cap, and lifts a fresh pairing', () => {
    expect(repeatMult(0)).toBeCloseTo(1.1, 10);
    expect(repeatMult(1)).toBeCloseTo(0.9, 10);
    expect(repeatMult(2)).toBeCloseTo(0.8, 10);
    expect(repeatMult(3)).toBeCloseTo(0.7, 10);
    expect(repeatMult(5)).toBeCloseTo(0.7, 10);
  });
  it('never costs more than 30% (owner: "Cap it at 30%")', () => {
    expect(REPEAT_COST * REPEAT_CAP).toBeLessThanOrEqual(0.30 + 1e-9);
  });
  it('never lifts a fresh pairing more than 10% (owner: "Balance cost and lift")', () => {
    expect(FRESH_LIFT).toBeGreaterThan(0);
    expect(FRESH_LIFT).toBeLessThanOrEqual(0.10 + 1e-9);
  });
});

describe('loopStreak', () => {
  it('counts weeknight meetings back from last week', () => {
    expect(loopStreak([m(9)], 10)).toBe(1);
    expect(loopStreak([m(7), m(8), m(9)], 10)).toBe(3);
  });
  it('skips a big-show-only week without breaking the streak', () => {
    expect(loopStreak([m(8), m(9, { big: true })], 10)).toBe(1);
  });
  it('ends at a week they did not meet', () => {
    expect(loopStreak([m(7), m(9)], 10)).toBe(1);
  });
  it('counts a week they met on the loop and at the big show', () => {
    expect(loopStreak([m(9, { loop: true, big: true })], 10)).toBe(1);
  });
  it('never counts this week, and nothing without meetings', () => {
    expect(loopStreak([m(10)], 10)).toBe(0);
    expect(loopStreak(undefined, 10)).toBe(0);
  });
});

describe('the weeknight meeting record', () => {
  it('a world with the rules marks the week a pair met on the loop', () => {
    const w = tick(draft(true), { constants: c, hooks: DEFAULT_HOOKS }).world;
    const met = w.relationships.flatMap((r) => r.meetings ?? []).filter((x) => x.week === 1);
    expect(met.length).toBeGreaterThan(0);
    expect(met.every((x) => x.loop === true || x.big)).toBe(true);
    expect(met.some((x) => x.loop === true)).toBe(true);
  });
  it('a world without them records meetings as before, with no loop key', () => {
    const w = tick(draft(false), { constants: c, hooks: DEFAULT_HOOKS }).world;
    const met = w.relationships.flatMap((r) => r.meetings ?? []);
    expect(met.length).toBeGreaterThan(0);
    expect(met.every((x) => !('loop' in x))).toBe(true);
  });
});

describe('two weeknight matches before a blowoff', () => {
  const prog = (weeks: number, loopMeetings?: number) => ({ startWeek: 1, weeks, ...(loopMeetings !== undefined ? { loopMeetings } : {}) });

  it('blowoffReady needs the weeks, and under the rules two weeknight matches', () => {
    expect(BLOWOFF_MIN_MEETINGS).toBe(2);
    const w = c.BLOWOFF_MIN_WEEKS;
    expect(blowoffReady(prog(w, 1), 'rotate-v1', c)).toBe(false);
    expect(blowoffReady(prog(w, 2), 'rotate-v1', c)).toBe(true);
    expect(blowoffReady(prog(w - 1, 5), 'rotate-v1', c)).toBe(false);
    expect(blowoffReady(prog(w), undefined, c)).toBe(true);
    expect(blowoffReady(prog(w), 'rotate-v1', c)).toBe(false);
    expect(blowoffReady(null, 'rotate-v1', c)).toBe(false);
  });

  it('on a big week the booker blows off only the ready feud', () => {
    const big = [...Array(12).keys()].map((k) => k + 2).find((x) => calendarWeek(x).isBigShowWeek)!;
    const roster = [['face', 40, 60, 70], ['heel', 30, 60, 65], ['face', 20, 60, 60], ['heel', 10, 60, 55], ['face', 5, 60, 50], ['heel', 4, 60, 45]] as const;
    const v = syntheticBookerView({ week: big, roster, programs: [[0, 1, 5, 1.5], [2, 3, 5, 1.4]] });
    const pairs = new Map(v.pairs);
    const set = (a: string, b: string, n: number) => { const k = pairKey(a, b); const p = pairs.get(k)!; pairs.set(k, { ...p, program: { ...p.program!, loopMeetings: n } }); };
    set('W10', 'W11', 2);
    set('W12', 'W13', 1);
    const out = runningPrograms({ ...v, pairs, repeatRules: 'rotate-v1' }, c);
    expect(out.find((p) => p.a === 'W10' || p.b === 'W10')?.blowoff).toBe(true);
    expect(out.find((p) => p.a === 'W12' || p.b === 'W12')?.blowoff).toBe(false);
  });

  it("the tick turns down a player's blowoff for a feud short of its weeknight matches, and says why", () => {
    let w = draft(true);
    while (!calendarWeek(w.week + 1).isBigShowWeek) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    let cards: WeekCards | undefined;
    tick(w, { constants: c, hooks: { ...DEFAULT_HOOKS, bookCards: (i) => (cards = DEFAULT_HOOKS.bookCards(i)) } });
    const main = cards!.big!.matches.at(-1)!;
    const k = pairKey(main.wrestlers[0], main.wrestlers[1]);
    const feud = { startWeek: 1, weeks: c.BLOWOFF_MIN_WEEKS + 1, how: 'declared' as const, by: 'booker' as const, unbooked: 0, loopMeetings: 1 };
    const world = { ...w, relationships: w.relationships.map((r) => (r.key === k ? { ...r, program: feud } : r)) };
    const blown = { ...cards!, big: { ...cards!.big!, matches: cards!.big!.matches.map((x) => (x === main ? { ...x, blowoff: true } : x)) } };
    const hooks: SimHooks = { ...DEFAULT_HOOKS, bookCards: () => blown };
    expect(() => tick(world, { constants: c, hooks })).toThrow(/needs one more match on the weeknight card/);
  });

  const follow = (rules: boolean, feuds: boolean) => {
    let w = draft(rules, 7, feuds);
    const seen = { continued: 0, quiet: 0 };
    for (let k = 0; k < 10; k++) {
      const before = w;
      w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
      for (const r of w.relationships) {
        if (!r.program) continue;
        if (!rules) { expect('loopMeetings' in r.program).toBe(false); continue; }
        const met = r.meetings?.at(-1)?.week === before.week + 1 && r.meetings.at(-1)!.loop === true ? 1 : 0;
        const prev = before.relationships.find((x) => x.key === r.key)?.program;
        const same = prev && prev.startWeek === r.program.startWeek;
        expect(r.program.loopMeetings).toBe((same ? prev.loopMeetings ?? 0 : 0) + met);
        if (same) seen.continued++;
        if (same && !met) seen.quiet++;
      }
    }
    return seen;
  };

  it('loopMeetings counts weeknight matches and holds on a quiet week, through the feud rules\' rebuild', () => {
    const seen = follow(true, true);
    expect(seen.continued).toBeGreaterThan(0);
    expect(seen.quiet).toBeGreaterThan(0);
  });

  it('and through the plain heat week (no feud rules)', () => {
    expect(follow(true, false).continued).toBeGreaterThan(0);
  });

  it('a world without the rules never writes it', () => {
    follow(false, true);
    follow(false, false);
  });
});
