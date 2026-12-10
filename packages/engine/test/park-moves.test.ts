/**
 * Signature moves parked (D203, I302): a new game runs without the move rules, the wrestler's file still names his
 * move (information only), and a run without the rules is judged on the bars set for it.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  CHANNEL_SIX, DEFAULT_HOOKS, ENGINE_VERSION, FIRST_CHAMPION, MOVES, ROAD_TO_DECEMBER, RULESET_VERSION, STANDARD_SCENARIO, THREE_SATURDAYS, TV_BIDS,
  VACANT_BELT, barsOf, cents, createDraftWorld, generateDraftPool, officeDraft, signatureMoveId, startRoadToDecember, tick, worldHash, type World,
} from '../src';

const C = loadPinnedConstants();
const identity = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const play = (world: World, weeks: number, each?: (w: World) => void) => {
  for (let k = 0; k < weeks; k++) { each?.(world); world = tick(world, { constants: C, hooks: DEFAULT_HOOKS }).world; }
  return world;
};
const known = (m: string | null) => m !== null && MOVES.some((x) => x.id === m);

describe('the move named without the rules (D203)', () => {
  it('names a move for every rostered wrestler of a world without the rules', () => {
    const { world } = startRoadToDecember(identity(3), C, { economy: { version: 1 } });
    expect(world.moves).toBeUndefined();
    for (const id of world.promotion!.roster) expect(known(signatureMoveId(world, id)), id).toBe(true);
  });

  it('is the move he works under the rules', () => {
    const w = play(startRoadToDecember(identity(3), C, { economy: { version: 1 }, moves: true }).world, 1);
    for (const id of w.promotion!.roster) {
      expect(w.wrestlers[id]!.move).toBeDefined();
      expect(signatureMoveId(w, id)).toBe(w.wrestlers[id]!.move!.id);
    }
  });

  it('doesn\'t move a run', () => {
    const start = startRoadToDecember(identity(5), C, { economy: { version: 1 } }).world;
    const plain = play(start, 4);
    const read = play(start, 4, (w) => { for (const id of w.promotion!.roster) signatureMoveId(w, id); });
    expect(worldHash(read)).toBe(worldHash(plain));
  });

  it('covers every wrestler in the world: a giant, the women of a mixed draft, the pool he might sign from', () => {
    const road = startRoadToDecember(identity(3), C, { economy: { version: 1 } }).world;
    expect(Object.values(road.wrestlers).some((x) => x.attraction?.kind === 'giant')).toBe(true);
    for (const id of Object.keys(road.wrestlers)) if (road.characters[id]) expect(known(signatureMoveId(road, id)), id).toBe(true);
    const pool = generateDraftPool(identity(1), C, { recipe: 3 });
    const draft = createDraftWorld(pool, officeDraft(pool, 'booker'), C, { economy: { version: 1 } });
    expect(draft.moves).toBeUndefined();
    const women = Object.keys(draft.wrestlers).filter((id) => draft.characters[id]?.division === 'women');
    expect(women.length).toBeGreaterThan(0);
    for (const id of Object.keys(draft.wrestlers)) if (draft.characters[id]) expect(known(signatureMoveId(draft, id)), id).toBe(true);
    expect(signatureMoveId(draft, 'nobody')).toBeNull();
  });
});

describe('the bars without the move rules (I302)', () => {
  const scenarios = { ROAD_TO_DECEMBER, FIRST_CHAMPION, CHANNEL_SIX, VACANT_BELT, THREE_SATURDAYS, TV_BIDS } as const;

  it('take today\'s effective bars until a scenario\'s layer says otherwise', () => {
    for (const [name, x] of Object.entries(scenarios)) {
      const { withoutMoves: _layer, ...rest } = x as typeof x & { withoutMoves?: object };
      const bare = rest as { readonly withMoves?: object };
      expect(barsOf(bare, { halls: true, admission: true }), name).toEqual(barsOf(bare, { moves: true, halls: true, admission: true }));
    }
  });

  it('are retuned where a new game\'s win rate moved (I302): Road\'s house only', () => {
    const NEW = { halls: true, admission: true };
    expect(barsOf(ROAD_TO_DECEMBER, NEW)).toMatchObject({ blowoffStars: 4, houseShare: 0.85 });
    expect(barsOf(ROAD_TO_DECEMBER, { moves: true, halls: true, admission: true }).houseShare).toBe(1);
    expect(barsOf(FIRST_CHAMPION, NEW).defenseStars).toBe(3);
    expect(barsOf(CHANNEL_SIX, NEW).houseGate).toBe(cents(950_000));
    expect(barsOf(THREE_SATURDAYS, NEW)).toMatchObject({ money: cents(450_000), townHouse: 2_350 });
    expect(barsOf(TV_BIDS, NEW).marketHouse).toBe(1_300);
    // The Vacant Belt's goals carry no rule layers, so the move rules never moved them.
    expect(Object.keys(VACANT_BELT).filter((k) => k.startsWith('with'))).toEqual([]);
  });

  it('keep every saved run\'s bars', () => {
    expect(barsOf(FIRST_CHAMPION, {}).defenseStars).toBe(3);
    expect(barsOf(FIRST_CHAMPION, { moves: true }).defenseStars).toBe(3.25);
    expect(barsOf(FIRST_CHAMPION, { moves: true, halls: true }).defenseStars).toBe(3);
    expect(barsOf(CHANNEL_SIX, { moves: true, halls: true, admission: true }).houseGate).toBe(cents(950_000));
    expect(barsOf(ROAD_TO_DECEMBER, {}).houseShare).toBe(0.9);
    expect(barsOf(TV_BIDS, { moves: true, halls: true, admission: true }).marketHouse).toBe(1_300);
  });
});
