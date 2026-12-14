/** A new game's bars under the finishes rules (D207): `barsOf` lays each scenario's `withFinishes` on today's bars. */
import { describe, expect, it } from 'vitest';
import { CHANNEL_SIX, FIRST_CHAMPION, ROAD_TO_DECEMBER, THREE_SATURDAYS, TV_BIDS, VACANT_BELT, barsOf, cents } from '../src';

const NEW_GAME = { halls: true, admission: true } as const;

describe('barsOf under the finishes rules', () => {
  it('takes Road to December\'s retuned bars, and today\'s without the rules', () => {
    expect(barsOf(ROAD_TO_DECEMBER, NEW_GAME).houseShare).toBe(0.85);
    expect(barsOf(ROAD_TO_DECEMBER, { ...NEW_GAME, finishes: { version: 1 } }).houseShare).toBe(1);
    expect(barsOf(ROAD_TO_DECEMBER, { ...NEW_GAME, finishes: { version: 1 } }).blowoffStars).toBe(4);
  });

  it('asks First Champion\'s defense for 3.25★ under the rules, 3★ without', () => {
    expect(barsOf(FIRST_CHAMPION, NEW_GAME).defenseStars).toBe(3);
    expect(barsOf(FIRST_CHAMPION, { ...NEW_GAME, finishes: { version: 1 } }).defenseStars).toBe(3.25);
  });
});

describe('a new game under the feud rules (D209)', () => {
  it('every start takes the rules when asked, and none otherwise', async () => {
    const { constantsHash } = await import('@payoff/constants');
    const { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, startRoadToDecember, startFirstChampion, startChannelSix, startVacantBelt, startThreeSaturdays, startTelevisionBids } = await import('../src');
    const { C } = await import('./fixtures/territory');
    const id = { seed: 3, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) };
    for (const start of [startRoadToDecember, startFirstChampion, startChannelSix, startVacantBelt, startThreeSaturdays, startTelevisionBids]) {
      expect(start(id, C, { feuds: true }).world.feuds, start.name).toEqual({ version: 1 });
      expect(start(id, C, {}).world.feuds, start.name).toBeUndefined();
    }
  });
  it('barsOf lays withFeuds on only under the rules', () => {
    const x = { a: 1, b: 2, withFeuds: { a: 5 } };
    expect(barsOf(x, { ...NEW_GAME, finishes: { version: 1 } }).a).toBe(1);
    expect(barsOf(x, { ...NEW_GAME, finishes: { version: 1 }, feuds: { version: 1 } }).a).toBe(5);
    expect(barsOf(x, { ...NEW_GAME, finishes: { version: 1 }, feuds: { version: 1 } }).b).toBe(2);
  });
  it('moves the goals the retune found had moved, and keeps the rest', () => {
    const was = { ...NEW_GAME, finishes: { version: 1 } } as const;
    const now = { ...was, feuds: { version: 1 } } as const;
    expect(barsOf(ROAD_TO_DECEMBER, now)).toMatchObject({ blowoffStars: 3.25, houseShare: 1 });
    expect(barsOf(FIRST_CHAMPION, now).defenseStars).toBe(3);
    expect(barsOf(TV_BIDS, now).money).toBe(cents(2_600_000));
    expect(barsOf(TV_BIDS, now).marketHouse).toBe(barsOf(TV_BIDS, was).marketHouse);
    for (const x of [CHANNEL_SIX, VACANT_BELT, THREE_SATURDAYS] as readonly { readonly id: string; readonly withFeuds?: object }[]) expect(barsOf(x, now), x.id).toEqual(barsOf(x, was));
  });
});


describe('a new game under the promo rules (D211)', () => {
  it('every start takes the rules when asked, and none otherwise; the draft world too', async () => {
    const { constantsHash } = await import('@payoff/constants');
    const { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, startRoadToDecember, startFirstChampion, startChannelSix, startVacantBelt, startThreeSaturdays, startTelevisionBids, createDraftWorld, generateDraftPool, officeDraft } = await import('../src');
    const { C } = await import('./fixtures/territory');
    const id = { seed: 3, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) };
    for (const start of [startRoadToDecember, startFirstChampion, startChannelSix, startVacantBelt, startThreeSaturdays, startTelevisionBids]) {
      expect(start(id, C, { promos: true }).world.promos, start.name).toEqual({ version: 1 });
      expect(start(id, C, {}).world.promos, start.name).toBeUndefined();
    }
    const pool = generateDraftPool(id, C);
    expect(createDraftWorld(pool, officeDraft(pool, 'booker'), C, { promos: true }).promos).toEqual({ version: 1 });
    expect(createDraftWorld(pool, officeDraft(pool, 'booker'), C, {}).promos).toBeUndefined();
  });
  it('barsOf lays withPromos on only under the rules', () => {
    const was = { ...NEW_GAME, finishes: { version: 1 }, feuds: { version: 1 } } as const;
    const x = { a: 1, b: 2, withFeuds: { b: 3 }, withPromos: { a: 5 } };
    expect(barsOf(x, was)).toMatchObject({ a: 1, b: 3 });
    expect(barsOf(x, { ...was, promos: { version: 1 } })).toMatchObject({ a: 5, b: 3 });
  });
});

describe('a new game under the promo ends (D218)', () => {
  it('every start takes the ends when asked, and none otherwise; the draft world too', async () => {
    const { constantsHash } = await import('@payoff/constants');
    const { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, startRoadToDecember, startFirstChampion, startChannelSix, startVacantBelt, startThreeSaturdays, startTelevisionBids, createDraftWorld, generateDraftPool, officeDraft } = await import('../src');
    const { C } = await import('./fixtures/territory');
    const id = { seed: 3, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) };
    for (const start of [startRoadToDecember, startFirstChampion, startChannelSix, startVacantBelt, startThreeSaturdays, startTelevisionBids]) {
      expect(start(id, C, { promos: true, promoEnds: true }).world.promoEnds, start.name).toEqual({ version: 1 });
      expect(start(id, C, { promos: true }).world.promoEnds, start.name).toBeUndefined();
    }
    const pool = generateDraftPool(id, C);
    expect(createDraftWorld(pool, officeDraft(pool, 'booker'), C, { promos: true, promoEnds: true }).promoEnds).toEqual({ version: 1 });
    expect(createDraftWorld(pool, officeDraft(pool, 'booker'), C, { promos: true }).promoEnds).toBeUndefined();
  });
  it('barsOf lays withPromoEnds on only under the ends', () => {
    const was = { ...NEW_GAME, finishes: { version: 1 }, feuds: { version: 1 }, promos: { version: 1 } } as const;
    const x = { a: 1, b: 2, withPromos: { b: 3 }, withPromoEnds: { a: 5 } };
    expect(barsOf(x, was)).toMatchObject({ a: 1, b: 3 });
    expect(barsOf(x, { ...was, promoEnds: { version: 1 } })).toMatchObject({ a: 5, b: 3 });
  });
  it('moves the goal the storyline runs found had moved, and keeps the rest', () => {
    const was = { ...NEW_GAME, finishes: { version: 1 }, feuds: { version: 1 }, promos: { version: 1 } } as const;
    const now = { ...was, promoEnds: { version: 1 } } as const;
    expect(barsOf(TV_BIDS, now).money).toBe(cents(2_650_000));
    expect({ ...barsOf(TV_BIDS, now), money: 0 }).toEqual({ ...barsOf(TV_BIDS, was), money: 0 });
    for (const x of [ROAD_TO_DECEMBER, FIRST_CHAMPION, CHANNEL_SIX, VACANT_BELT, THREE_SATURDAYS] as readonly { readonly id: string; readonly withPromoEnds?: object }[]) expect(barsOf(x, now), x.id).toEqual(barsOf(x, was));
  });
});

describe('a new game with the bookable newcomer (BACKLOG 52a, I331)', () => {
  it('every start takes it when asked, and none otherwise; the draft world too; the booker sees it only under Develop', async () => {
    const { constantsHash } = await import('@payoff/constants');
    const { ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, startRoadToDecember, startFirstChampion, startChannelSix, startVacantBelt, startThreeSaturdays, startTelevisionBids, createDraftWorld, generateDraftPool, officeDraft, bookerViewOf } = await import('../src');
    const { C } = await import('./fixtures/territory');
    const id = { seed: 3, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) };
    for (const start of [startRoadToDecember, startFirstChampion, startChannelSix, startVacantBelt, startThreeSaturdays, startTelevisionBids]) {
      expect(start(id, C, { bookableNewcomer: true }).world.bookableNewcomer, start.name).toEqual({ version: 1 });
      expect(start(id, C, {}).world.bookableNewcomer, start.name).toBeUndefined();
    }
    const pool = generateDraftPool(id, C);
    const develop = { featureStyle: 'balanced', rosterStyle: 'develop' } as const;
    const drafted = createDraftWorld(pool, officeDraft(pool, 'booker'), C, { style: develop, bookableNewcomer: true });
    expect(drafted.bookableNewcomer).toEqual({ version: 1 });
    expect(createDraftWorld(pool, officeDraft(pool, 'booker'), C, {}).bookableNewcomer).toBeUndefined();
    expect(bookerViewOf(drafted, C)?.bookableNewcomer).toBe(true);
    expect(bookerViewOf(createDraftWorld(pool, officeDraft(pool, 'booker'), C, { style: { ...develop, rosterStyle: 'mixed' }, bookableNewcomer: true }), C)?.bookableNewcomer).toBeUndefined();
  });
});
