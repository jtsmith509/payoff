/**
 * Disclosed facts [override O88] (Codex design audit): every event type has a disclosure policy; facts carry
 * only what their audience could know; the public sees the result, the office the booked finish.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, discloseFacts, factReaches, generateWorld, resolveMatchModel, tick, weekNights, calendarWeek, type Fact, type SimEvent, type World } from '../src';
import { C, card, fixtureWorld, hooks } from './fixtures/territory';

// Four years of seed 7 with the real AI, plus broken finishes forced on the first main event of weeks 30, 90 and 150
// (the booked loser double-crosses), so the disclosure invariants never depend on a rare draw or on economy tuning
// (Codex 0.11.0 review). A fold stops the run.
const FORCED_WEEKS = new Set([30, 90, 150]);
const forced = new Set<number>();
const forcing: typeof DEFAULT_HOOKS = {
  ...DEFAULT_HOOKS,
  resolveMatch: (ctx) => {
    const week = ctx.frozen.calendar.week;
    if (FORCED_WEEKS.has(week) && !forced.has(week) && ctx.position === 'main' && !ctx.forcedFinish) {
      forced.add(week);
      const loser = ctx.match.wrestlers.find((id) => id !== ctx.match.plannedWinner)!;
      return resolveMatchModel({ ...ctx, forcedFinish: { wrestlerId: loser, cooperate: false } });
    }
    return resolveMatchModel(ctx);
  },
};
let w: World = generateWorld({ seed: 7, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
const events: SimEvent[] = [];
const facts: Fact[] = [];
for (let k = 0; k < 208 && w.promotion && !events.some((e) => e.type === 'fold'); k++) {
  const r = tick(w, { constants: C, hooks: forcing });
  events.push(...r.events);
  facts.push(...r.facts);
  w = r.world;
}
const byId = new Map(events.map((e) => [e.id, e]));

/** Keys that hold simulation truth: hidden grades and relations, probabilities, private choices, model internals, game scores. */
const TRUTH = ['p', 'honest', 'stake', 'correct', 'loyalty', 'honesty', 'perf', 'mOut', 'starsRaw', 'starsDisplay', 'choices', 'booth', 'shares', 'sells', 'drop', 'longevity', 'longevityBefore', 'longevityAfter', 'retiresNextWeek', 'promoterLoyalty', 'doBusiness', 'stakes', 'appeal', 'demand', 'exponentBefore', 'exponentAfter', 'chapter', 'reset', 'grades', 'prestige', 'announcer', 'scores', 'popularity', 'doubleCross'];
const keysDeep = (x: unknown): string[] => (x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => [k, ...keysDeep(v)]) : []);

describe('events record where they happened', () => {
  it('a night\'s events carry that night\'s town and show; start- and end-of-week events carry neither', () => {
    for (const e of events) {
      if (e.day === null) { expect(e.townId).toBeNull(); expect(e.showId).toBeNull(); continue; }
      const night = weekNights(calendarWeek(e.week)).find((n) => n.day === e.day)!;
      expect(e.townId).toBe(w.towns[night.townIndex]!.id);
      expect(e.showId).toBe(`W${e.week}-${e.day}`);
      if (typeof e.payload.townId === 'string') expect(e.payload.townId).toBe(e.townId);
    }
  });
});

describe('disclosed facts', () => {
  it('every fact points back to a real event, with its time and place; IDs are unique', () => {
    expect(new Set(facts.map((f) => f.id)).size).toBe(facts.length);
    for (const f of facts) {
      const e = byId.get(f.eventRef)!;
      expect(e).toBeDefined();
      expect([f.week, f.day, f.townId, f.showId]).toEqual([e.week, e.day, e.townId, e.showId]);
    }
  });

  it('no fact carries simulation truth', () => {
    const leaked = facts.flatMap((f) => keysDeep(f.content).filter((k) => TRUTH.includes(k)).map((k) => `${f.claim}.${k}`));
    expect([...new Set(leaked)]).toEqual([]);
  });

  it('refusal rolls, double-cross decisions and heat are known to no one', () => {
    const silent = new Set(['refusal_check', 'double_cross_decision', 'heat', 'week_start']);
    expect(events.some((e) => silent.has(e.type))).toBe(true);
    expect(facts.filter((f) => silent.has(byId.get(f.eventRef)!.type))).toEqual([]);
  });

  it('the public sees each match\'s result but never its booked finish', () => {
    const results = events.filter((e) => e.type === 'match_result');
    const seen = facts.filter((f) => f.claim === 'match_result');
    expect(seen).toHaveLength(results.length);
    for (const f of seen) {
      expect(f.audience).toBe('public');
      expect(f.crowd).toBe(true);
      expect(f.inCharacter).toBe(true);
      expect(Object.keys(f.content).sort()).toEqual(['cardId', 'cardKind', 'finish', 'matchId', 'minutes', 'position', 'winnerId']);
      expect(f.matchOccurrence).toBe(`${f.showId}/${f.content.matchId}`);
    }
  });

  it('the office learns of a broken finish exactly when someone broke it, and the incident is reported once', () => {
    const broken = events.filter((e) => e.type === 'match_result' && (e.payload.offenders as string[]).length > 0);
    expect(broken.length).toBeGreaterThan(0);
    const dev = facts.filter((f) => f.claim === 'finish_deviation');
    expect(dev.map((f) => f.eventRef)).toEqual(broken.map((e) => e.id));
    for (const f of dev) {
      expect(f.audience).toBe('office');
      expect(f.inCharacter).toBe(false);
      expect(f.subjects).toEqual(byId.get(f.eventRef)!.payload.offenders);
    }
    expect(facts.filter((f) => byId.get(f.eventRef)!.type === 'blown_finish')).toEqual([]);
  });

  it('is pure and deterministic: disclosing the same events twice gives the same facts', () => {
    expect(JSON.stringify(discloseFacts(events))).toBe(JSON.stringify(facts));
  });
});

describe('who a fact reaches', () => {
  const f = (audience: Fact['audience'], o: Partial<Fact> = {}): Fact => ({ id: 'E1.0', eventRef: 'E1', week: 1, day: null, phase: 'start_of_week', townId: null, showId: null, matchOccurrence: null, claim: 'refusal', subjects: [], witnesses: [], roles: [], recipients: [], basis: 'records', crowd: false, audience, source: null, inCharacter: false, content: {}, ...o });
  const fan = { id: 'X', roles: [] as const }, owner = { id: 'O', roles: ['owner'] as const }, announcer = { id: 'A', roles: ['announcer'] as const }, wrestler = { id: 'W', roles: [] as const };
  it('public reaches everyone', () => {
    expect([fan, owner, announcer, wrestler].map((x) => factReaches(f('public'), x))).toEqual([true, true, true, true]);
  });
  it('office reaches only the staff in its roles, and its witnesses: the announcer sees the finishes, not the books (Codex review)', () => {
    expect([fan, owner, announcer, wrestler].map((x) => factReaches(f('office', { roles: ['owner', 'booker'], witnesses: ['W'] }), x))).toEqual([false, true, false, true]);
    expect([fan, owner, announcer, wrestler].map((x) => factReaches(f('office', { roles: ['owner', 'booker', 'announcer'] }), x))).toEqual([false, true, true, false]);
  });
  it('a private fact reaches exactly its recipients: not its witnesses, not the office', () => {
    const call = f('involved', { recipients: ['O'], witnesses: ['W'], source: 'X1' });
    expect([fan, owner, announcer, wrestler].map((x) => factReaches(call, x))).toEqual([false, true, false, false]);
    expect(factReaches(f('involved', { recipients: ['Z'] }), owner)).toBe(false); // the wrong recipient is rejected
  });
  it('every office fact names its roles; the books are the owner\'s alone; every private fact names recipients', () => {
    for (const x of facts) {
      if (x.audience === 'office') expect(x.roles.length).toBeGreaterThan(0);
      if (x.audience === 'involved') expect(x.recipients.length).toBeGreaterThan(0);
      if (x.claim === 'night_books' || x.claim === 'week_books' || x.claim === 'year_books') expect(x.roles).toEqual(['owner']);
    }
  });
  it('public facts say how they became known: a result is seen, attendance is announced', () => {
    expect(facts.find((x) => x.claim === 'match_result')!.basis).toBe('observed');
    const show = facts.find((x) => x.claim === 'show')!;
    expect(show.basis).toBe('announced');
    expect(show.content).toHaveProperty('announcedAttendance');
    expect(show.content).not.toHaveProperty('attendance');
  });
});

describe('forced cases', () => {
  it('an injury tells the crowd someone was hurt and the office he\'s out, never how badly', () => {
    const r = tick(fixtureWorld(), { constants: C, hooks: hooks({ bookCards: () => ({ loop: card('C23-L', 'loop', [['W01', 'W08', 'W01', 'clean', 8], ['W02', 'W09', 'W02', 'clean', 10], ['W03', 'W10', 'W03', 'clean', 12], ['W04', 'W11', 'W04', 'dq', 14]]) }), rollInjuries: ({ match, night }) => (night.day === 'Mon' && match.wrestlers.includes('W01') ? [{ wrestlerId: 'W01', drop: 12 }] : []) }) });
    const inj = r.facts.filter((x) => x.claim === 'injured_in_match' || x.claim === 'injury_report');
    expect(inj.map((x) => [x.claim, x.audience, x.content])).toEqual([
      ['injured_in_match', 'public', { matchId: 'C23-L-1' }],
      ['injury_report', 'office', { matchId: 'C23-L-1', unavailableRestOfWeek: true }],
    ]);
  });
});
