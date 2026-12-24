/** The matches behind each reason a crowd moved (I491), so the paper can name one and open it. */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, ScriptedRng, attendanceModel, createDraftWorld, draftContracts, generateDraftPool, officeDraft, pairKey, tick,
  type AttendanceContext, type HouseSource,
} from '../src/index';

const c = loadPinnedConstants();
const id = { seed: 7, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
const pool = generateDraftPool(id, c), economy = { version: 1 } as const;
const world = createDraftWorld(pool, officeDraft(pool, 'booker', draftContracts(pool, c, economy)), c, { economy, finishes: true, feuds: true, settledMemory: true });

/** Every show of the week, as the engine reads it before a ticket is sold. */
const shows: AttendanceContext[] = [];
const week = tick(world, { constants: c, hooks: { ...DEFAULT_HOOKS, attendance: (x) => { shows.push(x); return DEFAULT_HOOKS.attendance(x); } } });

interface Pair { heat?: number; settled?: number; face?: number; heel?: number; same?: boolean }
/** One show again in a hall nobody can fill, with each match's pair set by hand: opposed, middling and new to each other unless told otherwise. */
function draw(x: AttendanceContext, pairs: readonly Pair[]) {
  const relationships = new Map(x.frozen.relationships), wrestlers = { ...x.frozen.wrestlers };
  x.card.forEach((m, k) => {
    const [i, j] = m.wrestlers, p = pairs[k] ?? {}, key = pairKey(i, j), side = (v: number) => ({ value: v, trend: 0 } as never);
    relationships.set(key, { ...(relationships.get(key) ?? {}), heat: p.heat ?? 1, settled: p.settled ?? 0 } as never);
    wrestlers[i] = { ...wrestlers[i]!, alignment: 'face', turnShare: 1, grades: { ...wrestlers[i]!.grades, face: side(p.face ?? 50), heel: side(p.heel ?? 50) } } as never;
    wrestlers[j] = { ...wrestlers[j]!, alignment: p.same ? 'face' : 'heel', turnShare: 1, grades: { ...wrestlers[j]!.grades, face: side(p.face ?? 50), heel: side(p.heel ?? 50) } } as never;
  });
  return attendanceModel({ ...x, compare: null, town: { ...x.town, capacity: 10_000_000, population: 40_000_000 }, frozen: { ...x.frozen, relationships, wrestlers }, rng: new ScriptedRng({ normals: [0] }) });
}
/** The answer worked out the long way: take one match's cause away, sell the show again, and see who stays home. */
function longWay(x: AttendanceContext, pairs: readonly Pair[], cause: 'heat' | 'sides' | 'settled') {
  const full = draw(x, pairs), sign = Math.sign(full.effects![cause]!);
  return pairs.map((p, k) => {
    const plain = { ...p, ...(cause === 'heat' ? { heat: 1 } : cause === 'settled' ? { settled: 0 } : { face: 50, heel: 50, same: false }) };
    return { k, moved: sign * (full.attendance - draw(x, pairs.map((q, i) => (i === k ? plain : q))).attendance) };
  }).filter((r) => r.moved > 0).sort((a, b) => b.moved - a.moved).map((r) => r.k);
}

describe('the matches behind a crowd (I491)', () => {
  const x = shows.find((s) => s.card.length >= 5)!;
  const n = x.card.length;
  const on = (at: Record<number, Pair>): Pair[] => Array.from({ length: n }, (_, k) => at[k] ?? {});

  it('ranks the feuds that sold a show, and leaves out one that kept people home', () => {
    const pairs = on({ [n - 1]: { heat: 1.6 }, [n - 2]: { heat: 3 }, [n - 3]: { heat: 0.6 } });
    const by = (draw(x, pairs) as { by?: HouseSource }).by!;
    expect(by.heat!.length).toBeGreaterThan(1);
    expect(by.heat).toEqual(longWay(x, pairs, 'heat'));
    expect(by.heat).not.toContain(n - 3);
  });

  it('names a cold feud when the feuds cost the show, never the hot one beside it', () => {
    const pairs = on({ [n - 1]: { heat: 0.35 }, [n - 2]: { heat: 1.1 } });
    const r = draw(x, pairs) as ReturnType<typeof draw> & { by?: HouseSource };
    expect(r.effects!.heat).toBeLessThan(0);
    expect(r.by!.heat).toEqual([n - 1]);
  });

  it('names the pairing on the same side when the roles cost the show', () => {
    const pairs = on({ [n - 1]: { same: true }, [n - 2]: { face: 60, heel: 60 } });
    const r = draw(x, pairs) as ReturnType<typeof draw> & { by?: HouseSource };
    expect(r.effects!.sides).toBeLessThan(0);
    expect(r.by!.sides).toEqual([n - 1]);
    expect(r.by!.sides).toEqual(longWay(x, pairs, 'sides'));
  });

  it('names the rematch the town had seen settled', () => {
    const pairs = on({ [n - 1]: { settled: 0.7 } });
    expect((draw(x, pairs) as { by?: HouseSource }).by!.settled).toEqual([n - 1]);
  });

  it('keeps a list only for a reason the night kept, and only for the page', () => {
    for (const night of week.causes) {
      for (const [cause, list] of Object.entries(night.by ?? {})) {
        expect(night.house).toHaveProperty(cause);
        expect(list!.length).toBeGreaterThan(0);
        expect(new Set(list).size).toBe(list!.length);
      }
    }
    expect(week.world).not.toHaveProperty('causes');
    expect((attendanceModel({ ...x, rng: new ScriptedRng({ normals: [0] }) }) as { by?: HouseSource }).by).toBeUndefined();
  });
});
