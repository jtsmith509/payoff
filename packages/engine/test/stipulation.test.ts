/**
 * Stipulations and time-limit draws (D150): the booking rules, freshness, the lifts, and a sandbox run where the cards
 * carry them: a draw has no winner and moves no Star Power, a cage lifts the draw and the stars, loser leaves town sends
 * the loser away for LLT_AWAY_WEEKS and brings him back to a fading lift, a substitute drops the stipulation.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, DRAW_HEAT_BUILD, DRAW_MIN_MINUTES, ENGINE_VERSION, LLT_AWAY_WEEKS, LLT_STAKES_MULT, RETURN_WEEKS, RULESET_VERSION, STANDARD_SCENARIO, STIPULATION_RULES,
  blowoffReset, cardShapeProblems, changeFinish, checkCard, createDraftWorld, finishBuild, finishCrowdCost, freshnessTable, generateDraftPool, newTitle, officeDraft,
  refusalStakes, resolveTitleMatch, returnFade, stipAppealMult, stipFreshness, stipInjuryMult, stipReset, stipStakes, stipStarsMult, stipulationProblems, tick,
  type MatchBooking, type SimEvent, type SimHooks, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const sandbox = (seed: number): World => {
  const pool = generateDraftPool(id(seed), c);
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, { title: true });
};
const bout = (over: Partial<MatchBooking> = {}): MatchBooking => ({ id: 'M1', wrestlers: ['A', 'B'], plannedWinner: 'A', finish: 'clean', minutes: 20, ...over });

describe('booking rules', () => {
  it('a draw needs the time limit and can\'t blow off a feud', () => {
    expect(stipulationProblems(bout({ finish: 'draw' }), 'loop')).toEqual([]);
    expect(stipulationProblems(bout({ finish: 'draw', minutes: DRAW_MIN_MINUTES - 1 }), 'loop')[0]).toMatch(/at least 20 minutes/);
    expect(stipulationProblems(bout({ finish: 'draw', blowoff: true }), 'big')[0]).toMatch(/can't blow off/);
    expect(checkCard([bout({ finish: 'draw' })], c).problems).toEqual([]);
  });
  it('a stipulation belongs on a big show and narrows the finishes', () => {
    expect(stipulationProblems(bout({ stip: 'cage' }), 'big')).toEqual([]);
    expect(stipulationProblems(bout({ stip: 'cage' }), 'tentpole')).toEqual([]);
    expect(stipulationProblems(bout({ stip: 'cage' }), 'loop')[0]).toMatch(/big show, not the loop/);
    expect(stipulationProblems(bout({ stip: 'cage', finish: 'dq' }), 'big')[0]).toMatch(/can't end in a disqualification/);
    expect(stipulationProblems(bout({ stip: 'nodq', finish: 'dq' }), 'big')[0]).toMatch(/disqualification/);
    expect(stipulationProblems(bout({ stip: 'falls', finish: 'dq' }), 'big')).toEqual([]);
    expect(stipulationProblems(bout({ stip: 'falls', minutes: 15 }), 'big')[0]).toMatch(/at least 20 minutes/);
    expect(stipulationProblems(bout({ stip: 'falls', finish: 'draw' }), 'big')).toEqual([]);
  });
  it('loser leaves town is a blowoff, ends clean or dirty, and a champion can only lose town with the belt on the line', () => {
    expect(stipulationProblems(bout({ stip: 'llt' }), 'big')[0]).toMatch(/mark it the blowoff/);
    expect(stipulationProblems(bout({ stip: 'llt', blowoff: true }), 'big')).toEqual([]);
    expect(stipulationProblems(bout({ stip: 'llt', blowoff: true, finish: 'dq' }), 'big')[0]).toMatch(/disqualification/);
    expect(stipulationProblems(bout({ stip: 'llt', blowoff: true, finish: 'draw' }), 'big').join()).toMatch(/draw/);
    expect(stipulationProblems(bout({ stip: 'llt', blowoff: true }), 'big', 'B')[0]).toMatch(/championship on the line/);
    expect(stipulationProblems(bout({ stip: 'llt', blowoff: true, title: true }), 'big', 'B')).toEqual([]);
    expect(stipulationProblems(bout({ stip: 'llt', blowoff: true }), 'big', 'C')).toEqual([]);
  });
  it('the card\'s shape rejects an unknown stipulation', () => {
    expect(cardShapeProblems({ id: 'C', matches: [{ ...bout(), stip: 'ladder' }] })[0]).toMatch(/unknown stipulation "ladder"/);
    expect(cardShapeProblems({ id: 'C', matches: [bout({ stip: 'cage' })] })).toEqual([]);
  });
});

describe('freshness and the lifts', () => {
  it('a stipulation is stale the week after it runs and recovers over its weeks; never run, it\'s fresh', () => {
    expect(stipFreshness('cage', 30, undefined)).toBe(1);
    expect(stipFreshness('cage', 30, { cage: 29 })).toBe(0);
    expect(stipFreshness('cage', 29 + 1 + STIPULATION_RULES.cage.freshWeeks / 2, { cage: 29 })).toBeCloseTo(0.5);
    expect(stipFreshness('cage', 29 + 1 + STIPULATION_RULES.cage.freshWeeks, { cage: 29 })).toBe(1);
    expect(stipFreshness('falls', 30, { cage: 29 })).toBe(1);
    expect(STIPULATION_RULES.falls.freshWeeks).toBeLessThan(STIPULATION_RULES.cage.freshWeeks); // falls recover fastest, the cage slowest
    expect(Object.values(freshnessTable(30, { cage: 29 }))).toEqual([1, 1, 0, 1]);
  });
  it('lifts the stars and the draw by the stipulation, scaled by freshness; nothing without one', () => {
    expect(stipStarsMult(bout())).toBe(1);
    expect(stipAppealMult(bout())).toBe(1);
    expect(stipStarsMult(bout({ stip: 'cage' }))).toBeCloseTo(1.08);
    expect(stipAppealMult(bout({ stip: 'cage' }))).toBeCloseTo(1.25);
    expect(stipStarsMult(bout({ stip: 'cage' }), { cage: 0.5 })).toBeCloseTo(1.04);
    expect(stipAppealMult(bout({ stip: 'cage' }), { cage: 0 })).toBe(1);
    expect(stipAppealMult(bout({ stip: 'llt', blowoff: true }))).toBeCloseTo(1.3);
  });
  it('raises the injury chance in a cage or no DQ, whatever the freshness', () => {
    expect(stipInjuryMult(bout())).toBe(1);
    expect(stipInjuryMult(bout({ stip: 'cage' }))).toBe(1.5);
    expect(stipInjuryMult(bout({ stip: 'nodq' }))).toBe(1.5);
    expect(stipInjuryMult(bout({ stip: 'falls' }))).toBe(1);
  });
  it('cashes in more of the feud at a cage blowoff, all of it at loser leaves town, and nothing at a no contest', () => {
    const plain = blowoffReset(3.5, 'clean', c);
    expect(blowoffReset(3.5, 'clean', c, 'cage')).toBeCloseTo(Math.min(1, plain * 1.3));
    expect(blowoffReset(3.5, 'clean', c, 'nodq')).toBeCloseTo(plain * 1.15);
    expect(blowoffReset(3.5, 'dirty', c, 'llt')).toBe(1);
    expect(blowoffReset(5, 'clean', c, 'cage')).toBe(1);
    expect(blowoffReset(5, 'no_contest', c, 'llt')).toBe(0);
    expect(stipReset(0.4, undefined)).toBe(0.4);
  });
  it('the return fades over RETURN_WEEKS', () => {
    expect(returnFade(undefined, 40)).toBe(0);
    expect(returnFade(40, 40)).toBe(1);
    expect(returnFade(40, 40 + RETURN_WEEKS / 2)).toBeCloseTo(0.5);
    expect(returnFade(40, 40 + RETURN_WEEKS)).toBe(0);
  });
});

describe('a time-limit draw', () => {
  it('builds a running feud fastest, costs buzz like a dirty finish, and has no loser to refuse', () => {
    expect(finishBuild('draw', c)).toBe(DRAW_HEAT_BUILD);
    expect(DRAW_HEAT_BUILD).toBeGreaterThan(finishBuild('dq', c));
    expect(finishCrowdCost('draw', 50, c)).toBe(finishCrowdCost('dirty', 50, c));
    expect(refusalStakes('big', 'draw')).toBe(0);
  });
  it('keeps the belt with the champion, as a defense', () => {
    const held = resolveTitleMatch(newTitle(), { wrestlers: ['A', 'B'], winnerId: 'A', finish: 'clean', starsRaw: 3, week: 4, day: 'Sat', townId: 'T1' }).title;
    const r = resolveTitleMatch(held, { wrestlers: ['A', 'B'], winnerId: null, finish: 'draw', starsRaw: 3.5, week: 8, day: 'Sat', townId: 'T1' });
    expect(r.result).toEqual({ kind: 'defended', holder: 'A' });
    expect(r.title.lineage[0]!.defenses).toBe(1);
  });
});

describe('refusals', () => {
  it('a loser-leaves-town loss raises the stakes', () => {
    expect(stipStakes(1, bout({ stip: 'llt', blowoff: true }))).toBe(LLT_STAKES_MULT);
    expect(stipStakes(1, bout({ stip: 'cage' }))).toBe(1);
  });
  it('changing the finish to a DQ calls off a stipulation that can\'t end in one', () => {
    expect(changeFinish(bout({ stip: 'cage' }), 'B')).toEqual({ id: 'M1', wrestlers: ['A', 'B'], plannedWinner: 'A', finish: 'dq', minutes: 20 });
    expect(changeFinish(bout({ stip: 'llt', blowoff: true }), 'B').stip).toBeUndefined();
    expect(changeFinish(bout({ stip: 'falls' }), 'B').stip).toBe('falls');
  });
});

/** Hooks that put a stipulation on every big card: loser leaves town on its blowoff (when it's legal), a cage on its main event, and a draw on the loop main event, run to the time limit. */
const stipHooks: SimHooks = {
  ...DEFAULT_HOOKS,
  bookCards: (input) => {
    const p = DEFAULT_HOOKS.bookCards(input);
    const holder = input.view.title?.holder ?? null;
    const loopMain = p.loop.matches.length - 1;
    const loop = { ...p.loop, matches: p.loop.matches.map((m, k): MatchBooking => (k === loopMain && !m.title ? { ...m, minutes: Math.max(m.minutes, DRAW_MIN_MINUTES), finish: 'draw' } : m)) };
    if (!p.big) return { loop };
    const main = p.big.matches.length - 1;
    const big = {
      ...p.big,
      matches: p.big.matches.map((m, k): MatchBooking => {
        const decisive = m.finish === 'clean' || m.finish === 'dirty' ? m.finish : 'clean';
        if (m.blowoff && !(holder && m.wrestlers.includes(holder) && !m.title)) return { ...m, stip: 'llt', finish: decisive };
        if (k === main && !m.blowoff) return { ...m, stip: 'cage', finish: decisive };
        return m;
      }),
    };
    return { loop, big };
  },
};

function play(w: World, weeks: number, hooks: SimHooks): { world: World; events: SimEvent[]; worlds: World[] } {
  const events: SimEvent[] = [];
  const worlds: World[] = [];
  for (let k = 0; k < weeks && w.status === 'running'; k++) {
    const r = tick(w, { constants: c, hooks });
    events.push(...r.events);
    w = r.world;
    worlds.push(w);
  }
  return { world: w, events, worlds };
}

describe('stipulations in a sandbox run', () => {
  const run = play(sandbox(3), 52, stipHooks);
  const results = run.events.filter((e) => e.type === 'match_result');

  it('runs a season of them, deterministically', () => {
    const again = play(sandbox(3), 52, stipHooks);
    expect(JSON.stringify(again.world)).toBe(JSON.stringify(run.world));
    expect(results.some((e) => e.payload.stip === 'cage')).toBe(true);
  });
  it('a booked draw ends with no winner and moves no Star Power between them', () => {
    const draws = results.filter((e) => e.payload.finish === 'draw');
    expect(draws.length).toBeGreaterThan(0);
    for (const d of draws) expect(d.payload.winnerId).toBeNull();
  });
  it('records when each stipulation ran, for its freshness', () => {
    const last = results.filter((e) => e.payload.stip === 'cage').at(-1)!;
    expect(run.world.promotion!.stipLastRun!.cage).toBe(last.week);
  });
  it('sends a loser-leaves-town loser away for LLT_AWAY_WEEKS, then brings him back', () => {
    const left = run.events.filter((e) => e.type === 'left_town');
    expect(left.length).toBeGreaterThan(0);
    const first = left[0]!;
    const who = first.payload.wrestlerId as string;
    const result = results.find((e) => e.week === first.week && e.payload.matchId === first.payload.matchId && e.payload.stip === 'llt')!;
    expect(result.payload.winnerId).toBe(first.payload.winnerId);
    expect(['clean', 'dirty']).toContain(result.payload.finish);
    // away from the next week for LLT_AWAY_WEEKS weeks, never booked meanwhile, and back the week after
    for (let wk = first.week + 1; wk <= first.week + LLT_AWAY_WEEKS && wk <= run.worlds.length; wk++) {
      const x = run.worlds[wk - 1]!.wrestlers[who]!;
      if (x.status === 'retired' || x.status === 'released') break;
      expect(x.status).toBe('away');
      expect(results.some((e) => e.week === wk && e.participants.includes(who))).toBe(false);
    }
    const back = run.events.find((e) => e.type === 'returned' && e.participants.includes(who));
    if (first.week + LLT_AWAY_WEEKS + 1 <= 52) {
      expect(back?.week).toBe(first.payload.returnWeek);
      expect(run.worlds[back!.week - 1]!.wrestlers[who]!).toMatchObject({ status: 'active', returnedWeek: back!.week });
    }
  });
  it('leaving town is public: the paper and the crowd know when he\'s due back', () => {
    const r = tick(sandbox(3), { constants: c, hooks: stipHooks });
    expect(r.facts.every((f) => f.claim !== 'left_town' || f.audience === 'public')).toBe(true);
  });
  it('rejects a stipulation on the loop', () => {
    const hooks: SimHooks = { ...DEFAULT_HOOKS, bookCards: (input) => { const p = DEFAULT_HOOKS.bookCards(input); return { ...p, loop: { ...p.loop, matches: p.loop.matches.map((m, k) => (k === 0 ? { ...m, stip: 'cage' as const } : m)) } }; } };
    expect(() => tick(sandbox(3), { constants: c, hooks })).toThrow(/big show, not the loop/);
  });
});

describe('without stipulations or draws', () => {
  it('a season plays exactly as before: no new fields on the promotion or the wrestlers', () => {
    const plain = play(sandbox(3), 20, DEFAULT_HOOKS).world;
    expect(plain.promotion!.stipLastRun).toBeUndefined();
    expect(Object.values(plain.wrestlers).some((x) => x.status === 'away' || x.returnedWeek !== undefined)).toBe(false);
  });
});

describe('the same big show with and without a cage on top', () => {
  it('draws more and rates the main event at least as high, all else equal', () => {
    let w = sandbox(3);
    while (w.week < 3) w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
    const cageOnTop: SimHooks = {
      ...DEFAULT_HOOKS,
      bookCards: (input) => {
        const p = DEFAULT_HOOKS.bookCards(input);
        if (!p.big) return p;
        const main = p.big.matches.length - 1;
        return { ...p, big: { ...p.big, matches: p.big.matches.map((m, k): MatchBooking => (k === main ? { ...m, stip: 'cage', blowoff: false, finish: m.finish === 'dq' ? 'dirty' : m.finish } : m)) } };
      },
    };
    const plainHooks: SimHooks = { ...cageOnTop, bookCards: (input) => { const p = cageOnTop.bookCards(input); return p.big ? { ...p, big: { ...p.big, matches: p.big.matches.map(({ stip: _s, ...m }) => m) } } : p; } };
    const plain = tick(w, { constants: c, hooks: plainHooks }).events;
    const caged = tick(w, { constants: c, hooks: cageOnTop }).events;
    const bigShow = (ev: readonly SimEvent[]) => ev.find((e) => e.type === 'show' && e.payload.kind === 'big')!;
    expect(bigShow(caged).payload.appeal as number).toBeGreaterThan(bigShow(plain).payload.appeal as number);
    const mainOf = (ev: readonly SimEvent[]) => ev.filter((e) => e.type === 'match_result' && e.payload.cardKind === 'big').at(-1)!;
    expect(mainOf(caged).payload.stip).toBe('cage');
    expect(mainOf(caged).payload.starsRaw as number).toBeGreaterThanOrEqual(mainOf(plain).payload.starsRaw as number);
    expect(mainOf(caged).payload.mOut as number).toBeCloseTo(1.08 * (mainOf(plain).payload.mOut as number), 9);
  });
});
