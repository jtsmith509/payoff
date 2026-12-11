/**
 * The stock booker's cards fit their show's running time (D116, I116): an invariant over many territories and weeks, for
 * every card size and show kind the booker actually produces, with the margin he leaves. Since the length range (D165)
 * he fits a card that would run past its show (I233).
 */
import { describe, expect, it } from 'vitest';
import { constantsHash } from '@payoff/constants';
import { DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, cardMinutes, fitToShow, generateWorld, showMinutes, startRoadToDecember, tick, type MatchBooking, type SimHooks } from '@payoff/engine';
import { C } from './fixtures/territory';

const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });

describe('the stock booker plans within the running time (I116)', () => {
  it('every card he books, of every size and kind, fits its show', () => {
    const seen = new Map<string, number>(); // "kind/size" -> the least minutes to spare
    const watching: SimHooks = {
      ...DEFAULT_HOOKS,
      bookCards: (input) => {
        const wc = DEFAULT_HOOKS.bookCards(input);
        for (const card of [wc.loop, wc.big]) {
          if (!card) continue;
          const spare = showMinutes(card.kind, C) - cardMinutes(card, C);
          const key = `${card.kind}/${card.matches.length}`;
          seen.set(key, Math.min(seen.get(key) ?? Infinity, spare));
        }
        return wc;
      },
    };
    for (let seed = 1; seed <= 12; seed++) {
      let w = generateWorld(identity(seed), C);
      for (let k = 0; k < 104 && w.status === 'running'; k++) w = tick(w, { constants: C, hooks: watching }).world;
    }
    for (const [key, spare] of seen) expect(spare, key).toBeGreaterThanOrEqual(0);
    const kinds = new Set([...seen.keys()].map((k) => k.split('/')[0]));
    expect([...kinds].sort()).toEqual(['big', 'loop', 'tentpole']);
  });
});

describe('the booker fits a card that would run past its show (I233)', () => {
  const bouts = (minutes: number[], finish: MatchBooking['finish'] = 'clean'): MatchBooking[] =>
    minutes.map((m, k) => ({ id: `M${k + 1}`, wrestlers: [`A${k}`, `B${k}`], plannedWinner: `A${k}`, finish, minutes: m }));
  const lengths = (ms: readonly MatchBooking[]) => ms.map((m) => m.minutes);

  it('takes the minute over off the longest bout below the main event, the lower one on a tie', () => {
    // Seed 975's week-10 loop card: 92 match minutes and three promos, one past the show's 100.
    expect(lengths(fitToShow(bouts([13, 15, 16, 16, 15, 17]), 3, 'loop', C))).toEqual([13, 15, 15, 16, 15, 17]);
    // Seed 1406's week-23 loop card.
    expect(lengths(fitToShow(bouts([14, 14, 15, 15, 17, 17]), 3, 'loop', C))).toEqual([14, 14, 15, 15, 16, 17]);
    // Several minutes over: spread from the longest down.
    expect(lengths(fitToShow(bouts([17, 17, 17, 17, 17, 17]), 3, 'loop', C))).toEqual([14, 15, 15, 15, 15, 17]);
  });
  it('leaves a card that fits as it is, and reaches the main event only when the undercard is at its shortest', () => {
    const fits = bouts([8, 10, 12, 15, 18, 20]);
    const out = fitToShow(fits, 3, 'loop', C);
    expect(out).toEqual(fits);
    expect(out.every((m, k) => m === fits[k])).toBe(true);
    expect(lengths(fitToShow(bouts([1, 1, 1, 1, 1, 99]), 3, 'loop', C))).toEqual([1, 1, 1, 1, 1, 86]);
    // A draw keeps its time limit (D207; D150 kept twenty minutes): the minutes come off the main event instead.
    expect(lengths(fitToShow([...bouts([30], 'draw'), ...bouts([75])], 0, 'loop', C))).toEqual([30, 70]);
  });
  it.each([975, 1406])('seed %i sets up Road to December under the legacy economy and personal deals', (seed) => {
    for (const economy of [undefined, { version: 1 } as const]) {
      const { world } = startRoadToDecember(identity(seed), C, economy ? { economy } : {});
      expect(world.week).toBe(39);
      expect(world.status).toBe('running');
    }
  });
});
