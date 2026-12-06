/**
 * The move rules in the authored scenarios (D196, I276): each start takes them, and a run under them is judged on its
 * scenario's retuned bars; a run without them keeps the old ones.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  CHANNEL_SIX, ENGINE_VERSION, FIRST_CHAMPION, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, THREE_SATURDAYS, VACANT_BELT,
  barsOf, houseWords, judgeRoadToDecember, startChannelSix, startFirstChampion, startRoadToDecember, startThreeSaturdays,
  startVacantBelt, type SimEvent,
} from '../src';

const C = loadPinnedConstants();
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });

describe('the move rules in the authored scenarios (I276)', () => {
  it('every scenario start takes them, and only when asked', () => {
    const starts = [startRoadToDecember, startFirstChampion, startChannelSix, startVacantBelt, startThreeSaturdays] as const;
    for (const start of starts) {
      expect(!!start(identity(3), C, { economy: { version: 1 }, moves: true }).world.moves).toBe(true);
      expect(!!start(identity(3), C, { economy: { version: 1 } }).world.moves).toBe(false);
    }
  });

  it('a run under them is judged on the retuned bars; a run without keeps the old', () => {
    expect(barsOf(ROAD_TO_DECEMBER, { moves: true }).houseShare).toBe(1);
    expect(barsOf(ROAD_TO_DECEMBER, {}).houseShare).toBe(0.9);
    expect(barsOf(ROAD_TO_DECEMBER, { moves: true }).blowoffStars).toBe(4);
    expect(barsOf(FIRST_CHAMPION, { moves: true }).defenseStars).toBe(3.25);
    expect(barsOf(FIRST_CHAMPION, {}).defenseStars).toBe(3);
    // The scenarios the rules didn't move keep one set of bars.
    for (const x of [CHANNEL_SIX, VACANT_BELT, THREE_SATURDAYS]) expect('withMoves' in x).toBe(false);
    expect(houseWords(0.9)).toBe('draws 90% of the house');
    expect(houseWords(1)).toBe('sells out');
  });

  it('Road\'s judge asks a run under the rules to sell out the Classic', () => {
    const { world, scenario } = startRoadToDecember(identity(3), C, { economy: { version: 1 } });
    const show = { type: 'show', day: 1, payload: { kind: 'tentpole', attendance: 950, capacity: 1000 } } as unknown as SimEvent;
    const house = (moves: boolean) => judgeRoadToDecember(scenario, moves ? { ...world, moves: { since: 1 } as never } : world, [show]).goals.find((g) => g.id === 'house')!;
    expect(house(false)).toMatchObject({ met: true, label: 'The tentpole draws 90% of the house' });
    expect(house(true)).toMatchObject({ met: false, label: 'The tentpole sells out' });
  });
});
