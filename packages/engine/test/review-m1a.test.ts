/**
 * Regression tests for the M1a external review (Codex, 2026-11-28).
 * Each case reproduced the reported failure before its fix.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, validateConstants } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, generateWorld, openStreams, snapshotStreams, tick, worldHash, type World } from '../src';
import { C, WRESTLERS, card, fixtureWorld, hooks } from './fixtures/territory';
import type { SimHooks } from '../src';

const gen = (seed: number): World => generateWorld({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) }, C);
const step = (w: World) => tick(w, { constants: C, hooks: DEFAULT_HOOKS });

describe('#1 a world reloaded from JSON evolves identically', () => {
  it('seed 7: weeks 2–12 from the original and from a JSON round-trip give the same closing state, events and ledger', () => {
    let w = step(gen(7)).world;
    let reloaded = JSON.parse(JSON.stringify(w)) as World;
    expect(worldHash(reloaded)).toBe(worldHash(w));
    for (let k = 2; k <= 12; k++) {
      const a = step(w), b = step(reloaded);
      expect(JSON.stringify(b.events)).toBe(JSON.stringify(a.events));
      expect(JSON.stringify(b.ledger)).toBe(JSON.stringify(a.ledger));
      expect(worldHash(b.world)).toBe(worldHash(a.world));
      w = a.world;
      reloaded = JSON.parse(JSON.stringify(b.world)) as World;
    }
  });
});

describe('#2 an unsuccessful substitution does not use up a spare', () => {
  // Four matches, nine wrestlers (one spare, W12). Monday: both wrestlers of the opener and one of the second match
  // are hurt badly enough to miss the week. One spare can save the second match but not the opener.
  const nine = WRESTLERS.filter((x) => ['W01', 'W02', 'W03', 'W04', 'W08', 'W09', 'W10', 'W11', 'W12'].includes(x.id));
  const rows = [['W01', 'W08', 'W01', 'clean', 8], ['W02', 'W09', 'W02', 'clean', 10], ['W03', 'W10', 'W03', 'clean', 12], ['W04', 'W11', 'W04', 'dq', 14]] as const;
  const hurt = new Set(['W01', 'W08', 'W02']);
  const injuries: SimHooks['rollInjuries'] = ({ match, night }) => (night.day === 'Mon' ? match.wrestlers.filter((id) => hurt.has(id)).map((wrestlerId) => ({ wrestlerId, drop: 12 })) : []);
  const r = tick(fixtureWorld({ wrestlers: nine }), { constants: C, hooks: hooks({ bookCards: () => ({ loop: card('C23-L', 'loop', rows) }), rollInjuries: injuries }) });
  const of = (t: string) => r.events.filter((e) => e.type === t);

  it('the opener is dropped, the second match keeps the spare, three matches run Tuesday to Friday', () => {
    expect(of('match_dropped').map((e) => e.payload.matchId)).toEqual(['C23-L-1']);
    const subs = of('substitution');
    expect(subs.map((e) => [e.day, e.payload.matchId, e.payload.out, e.payload.in])).toEqual(
      ['Tue', 'Wed', 'Thu', 'Fri'].map((d) => [d, 'C23-L-2', 'W02', 'W12']),
    );
    for (const day of ['Tue', 'Wed', 'Thu', 'Fri']) expect(of('match_result').filter((e) => e.day === day)).toHaveLength(3);
  });

  it('no substitution event is emitted for the match that could not be filled', () => {
    expect(of('substitution').some((e) => e.payload.matchId === 'C23-L-1')).toBe(false);
  });
});

describe('#7 a pending retirement takes no departure draw (O71)', () => {
  // W05 drops below the retirement line in this week's Longevity drift, so he is pending retirement when departures roll.
  const retire: SimHooks['weeklyLongevityDrift'] = (ctx) => (ctx.wrestler.id === 'W05' ? -100 : 0);
  const control = tick(fixtureWorld(), { constants: C, hooks: hooks({ weeklyLongevityDrift: () => 0 }) });
  const retiring = tick(fixtureWorld(), { constants: C, hooks: hooks({ weeklyLongevityDrift: retire }) });

  it('the retiring wrestler is pending retirement at the departure roll', () => {
    expect(retiring.world.wrestlers.W05!.pendingRetirement).toBe(true);
    expect(control.world.wrestlers.W05!.pendingRetirement).toBe(false);
  });

  it('the talent stream ends exactly one float behind the control', () => {
    expect(retiring.world.rng.talent).not.toEqual(control.world.rng.talent);
    const s = openStreams(retiring.world.rng);
    s.talent.nextFloat();
    expect(snapshotStreams(s).talent).toEqual(control.world.rng.talent);
  });
});

describe('#5 the veteran warm-up books a legal card from a lopsided roster', () => {
  it('seed 32 with a 10-wrestler starting roster generates (it crashed in warm-up week 4 with a 3-match card)', () => {
    const c10 = validateConstants({ ...C, STARTING_ROSTER_SIZE: 10 });
    const w = generateWorld({ seed: 32, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c10) }, c10);
    expect(w.promotion!.roster).toHaveLength(10);
  });

});
