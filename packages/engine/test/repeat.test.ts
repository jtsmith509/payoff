/**
 * The rotate loop (I410, sameness step 4): a pairing on consecutive weeknight cards costs the match, the streak read
 * from the pair's meetings, and only a world with the rules records the weeknight meeting.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  BLOWOFF_MIN_MEETINGS, DEFAULT_HOOKS, ENGINE_VERSION, FRESH_LIFT, REPEAT_CAP, REPEAT_COST, RULESET_VERSION, STANDARD_SCENARIO, blowoffReady, bookerViewOf,
  calendarWeek, completeCard, createDraftWorld, generateDraftPool, heatForecast, heatPath, loopStreak, matchesNeeded, officeDraft, pairKey, repeatMult, runningPrograms,
  scriptedHeatPath, syntheticBookerView, tick, weeksToward, type BookerView, type Meeting, type SimHooks, type WeekCards, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const draft = (repeatRules: boolean, seed = 7, feuds = true): World => {
  const pool = generateDraftPool(id(seed), c);
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, { halls: true, admission: true, finishes: true, feuds, promos: true, starPowerRules: 'walk-v1', ...(repeatRules ? { repeatRules: 'rotate-v1' as const } : {}) });
};
const m = (week: number, opts: { loop?: boolean; big?: boolean } = { loop: true }): Meeting => ({
  week, winner: null, finish: 'clean', minutes: 10, big: opts.big === true, blowoff: false, ...(opts.loop ? { loop: true as const } : {}),
});

describe('repeatMult', () => {
  it('costs 4% a week in a row, to the cap, and lifts a fresh pairing 10%', () => {
    expect(repeatMult(0)).toBeCloseTo(1.1, 10);
    expect(repeatMult(1)).toBeCloseTo(0.96, 10);
    expect(repeatMult(2)).toBeCloseTo(0.92, 10);
    expect(repeatMult(3)).toBeCloseTo(0.88, 10);
    expect(repeatMult(5)).toBeCloseTo(0.88, 10);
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

  it('matchesNeeded and weeksToward hold a feud back by the matches it owes, only under the rules', () => {
    const w = c.BLOWOFF_MIN_WEEKS;
    expect([matchesNeeded(prog(w, 0), 'rotate-v1'), matchesNeeded(prog(w, 1), 'rotate-v1'), matchesNeeded(prog(w, 6), 'rotate-v1'), matchesNeeded(prog(w), 'rotate-v1')]).toEqual([2, 1, 0, 2]);
    expect([matchesNeeded(prog(w, 0), undefined), matchesNeeded(null, 'rotate-v1')]).toEqual([0, 0]);
    // A pair booked every week gains a week and a match, so the matches owed are weeks still to go.
    expect(weeksToward(prog(w + 3, 0), 'rotate-v1', c)).toBe(w - 2);
    expect(weeksToward(prog(w + 3, 1), 'rotate-v1', c)).toBe(w - 1);
    expect(weeksToward(prog(w + 3, 2), 'rotate-v1', c)).toBe(w + 3);
    expect(weeksToward(prog(1, 0), 'rotate-v1', c)).toBe(1);
    expect(weeksToward(prog(w + 3, 0), undefined, c)).toBe(w + 3);
    expect(weeksToward(null, 'rotate-v1', c)).toBe(0);
  });

  it('a feud\'s projected path ends it only once it has its matches', () => {
    const big = [...Array(12).keys()].map((k) => k + 2).find((x) => calendarWeek(x).isBigShowWeek)!;
    const v = syntheticBookerView({ week: big, roster: [['face', 40, 60, 70], ['heel', 30, 60, 65]], programs: [[0, 1, 5, 1.5]] });
    const k = pairKey('W10', 'W11'), owing = (n: number) => { const p = v.pairs.get(k)!; return { ...v, pairs: new Map(v.pairs).set(k, { ...p, program: { ...p.program!, loopMeetings: n } }) }; };
    const next = [...Array(12).keys()].map((n) => n + big + 1).find((x) => calendarWeek(x).isBigShowWeek)!;
    const ends = (view: BookerView) => heatPath(view, 'W10', 'W11', big, next, 2.5, c, () => 5).filter((p) => p.canEnd).map((p) => p.week);
    const scripted = (view: BookerView) => scriptedHeatPath(view, 'W10', 'W11', [...Array(next - big + 1).keys()].map((n) => ({ week: big + n, nights: 5, finish: 'dirty' as const, blowoff: false, stars: 2.5 })), c).filter((p) => p.canEnd).map((p) => p.week);
    for (const of of [ends, scripted]) {
      expect(of(owing(1))).toEqual([big, next]);
      expect(of({ ...owing(1), repeatRules: 'rotate-v1' })).toEqual([next]);
      expect(of({ ...owing(2), repeatRules: 'rotate-v1' })).toEqual([big, next]);
    }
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

  it('keeps the program\'s last weeknight rating through a quiet week, and drops it with the program', () => {
    for (const rules of [true, false]) {
      let w = draft(rules);
      let kept = 0, quiet = 0, dropped = 0;
      for (let k = 0; k < 12; k++) {
        const before = new Map(w.relationships.map((r) => [r.key, r]));
        const out = tick(w, { constants: c, hooks: DEFAULT_HOOKS });
        w = out.world;
        const rated = new Map<string, number[]>();
        for (const e of out.events) if (e.type === 'match_result' && e.payload.cardKind === 'loop') {
          const key = pairKey(e.participants[0]!, e.participants[1]!);
          rated.set(key, [...(rated.get(key) ?? []), e.payload.starsRaw as number]);
        }
        for (const r of w.relationships) {
          const was = before.get(r.key)?.lastLoopStars;
          if (!rules || !r.program) { expect('lastLoopStars' in r).toBe(false); if (was !== undefined) dropped++; continue; }
          const stars = rated.get(r.key);
          if (stars) { expect(r.lastLoopStars).toBeCloseTo(stars.reduce((x, y) => x + y, 0) / stars.length, 12); kept++; }
          else { expect(r.lastLoopStars).toBe(was); if (was !== undefined) quiet++; }
        }
      }
      if (rules) { expect(kept).toBeGreaterThan(0); expect(quiet).toBeGreaterThan(0); expect(dropped).toBeGreaterThan(0); }
    }
  });

  it('the booker\'s heat forecast reads it for a promo-only week, as the tick does', () => {
    let w = draft(true);
    for (let k = 0; k < 4; k++) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    const view = bookerViewOf(w, c)!;
    const pair = [...view.pairs.values()].find((p) => p.program && p.lastLoopStars !== undefined)!;
    const { lastLoopStars, ...without } = pair;
    const bare = { ...view, pairs: new Map(view.pairs).set(pairKey(pair.a, pair.b), without) };
    expect(lastLoopStars).toBeGreaterThan(0);
    expect(heatForecast(view, pair.a, pair.b, [], true, c)!.after).toBeGreaterThan(heatForecast(bare, pair.a, pair.b, [], true, c)!.after);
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

describe('the owner\'s help with a card (I410, the final review)', () => {
  it('fills open bouts around his main event with fewer of last week\'s pairings than without the rules', () => {
    // The same weeks' cards filled twice, once by a booker whose view has no rules: standalone bouts that met last week.
    const again = { rules: 0, without: 0 };
    let bouts = 0;
    for (const seed of [7, 10, 11]) {
      let w = draft(true, seed);
      for (let k = 0; k < 13; k++) {
        const hooks: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => {
          const cards = DEFAULT_HOOKS.bookCards(input), main = cards.loop.matches.at(-1)!;
          if (input.view.calendar.isBigShowWeek || k === 0) return cards;
          const { repeatRules: _rules, ...plain } = input.view;
          for (const [key, view] of [['rules', input.view], ['without', plain]] as const) {
            const slots = [{ wrestlers: main.wrestlers, plannedWinner: main.plannedWinner, finish: main.finish, minutes: main.minutes, locked: true }, ...cards.loop.matches.slice(1).map(() => null)];
            const done = completeCard({ view, kind: 'loop', segments: cards.loop.segments ?? [] }, slots, c);
            expect(done.problems).toEqual([]);
            for (const s of done.slots.slice(1)) {
              const pair = view.pairs.get(pairKey(s.wrestlers![0], s.wrestlers![1]));
              if (pair?.program) continue;
              if (key === 'rules') bouts++;
              if (loopStreak(pair?.recent, view.calendar.week) > 0) again[key]++;
            }
          }
          return cards;
        } };
        w = tick(w, { constants: c, hooks }).world;
      }
    }
    expect(bouts).toBeGreaterThan(60);
    expect(again.without).toBeGreaterThan(10);
    expect(again.rules).toBeLessThan(again.without * 0.75);
  });
});
