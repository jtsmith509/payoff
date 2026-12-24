/**
 * The feud rules in the week (D209): declarations and drops ride on the cards, a pair that meets is not a feud, a
 * departure ends one, a premise can open on a declared pair that isn't booked, and a world without the rules plays as
 * before.
 */
import { expectReplay } from './fixtures/replay';
import { describe, expect, it } from 'vitest';
import { earlierWorldJSON } from './fixtures/earlier-world';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, STANDARD_SCENARIO, createDraftWorld, generateDraftPool, greedyBooker,
  officeDraft, pairKey, tick, withPremises, worldHash,
  type SimEvent, type SimHooks, type WeekCards, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const draft = (seed = 7): World => {
  const pool = generateDraftPool(id(seed), c);
  return createDraftWorld(pool, officeDraft(pool, 'booker'), c, { halls: true, admission: true, finishes: true });
};
const ruled = (seed = 7, growHeat?: number): World => ({ ...draft(seed), feuds: { version: 1, ...(growHeat !== undefined ? { growHeat } : {}) } });
/** The booker's cards, with something added for the week. */
const hooksWith = (add: (cards: WeekCards, week: number, check?: (x: WeekCards) => void) => WeekCards): SimHooks => ({
  ...DEFAULT_HOOKS,
  bookCards: (input) => add(greedyBooker(input.view, input.constants, input.rng), input.calendar.week, input.check),
});
const step = (world: World, hooks: SimHooks = DEFAULT_HOOKS) => tick(world, { constants: c, hooks });
const relOf = (world: World, a: string, b: string) => world.relationships.find((r) => r.key === pairKey(a, b))!;
/** Two active men on the roster who aren't in the loop card's first bout together. */
const pairApart = (world: World, cards: WeekCards): [string, string] => {
  const first = cards.loop.matches[0]!.wrestlers;
  const men = world.promotion!.roster.filter((x) => world.wrestlers[x]!.status === 'active' && world.characters[x]!.division !== 'women');
  return [first[0], men.find((x) => !first.includes(x))!];
};

describe('feuds in the week', () => {
  it('a pair that meets once is not a feud', () => {
    let w = ruled(7, 99);
    for (let k = 0; k < 4; k++) w = step(w).world;
    // Growth is off (the line at 99): every feud is one the booker declared, and pairs that only met aren't feuds.
    expect(w.relationships.filter((r) => r.program).every((r) => r.program!.how === 'declared' && r.program!.by === 'booker')).toBe(true);
    expect(w.relationships.filter((r) => r.lastWorkedWeek !== null && !r.program && !r.feudEnd).length).toBeGreaterThan(3);
  });

  it('an owner declaration opens the program that week', () => {
    let w = step(ruled()).world;
    let pair: [string, string] = ['', ''];
    const r = step(w, hooksWith((cards) => {
      pair = pairApart(w, cards);
      return { ...cards, feuds: { declare: [{ a: pair[0], b: pair[1], by: 'owner' }] } };
    }));
    w = r.world;
    expect(relOf(w, ...pair).program).toMatchObject({ how: 'declared', by: 'owner', weeks: 0, unbooked: 0 });
    const start = r.events.find((e: SimEvent) => e.type === 'program_start' && (e.payload as { key: string }).key === pairKey(...pair));
    expect(start?.payload).toMatchObject({ how: 'declared', by: 'owner' });
  });

  it('a drop ends it and the pair cools', () => {
    let w = step(ruled()).world;
    let pair: [string, string] = ['', ''];
    w = step(w, hooksWith((cards) => { pair = pairApart(w, cards); return { ...cards, feuds: { declare: [{ a: pair[0], b: pair[1], by: 'owner' }] } }; })).world;
    let dropWeek = 0;
    const r = step(w, hooksWith((cards, week) => { dropWeek = week; return { ...cards, feuds: { drop: [{ a: pair[0], b: pair[1], by: 'owner' }] } }; }));
    w = r.world;
    expect(relOf(w, ...pair).program).toBeNull();
    expect(relOf(w, ...pair).feudEnd).toEqual({ week: dropWeek, reason: 'dropped' });
    expect(r.events.some((e) => e.type === 'program_end' && (e.payload as { reason: string }).reason === 'dropped')).toBe(true);
    let refused = '';
    step(w, hooksWith((cards, _wk, check) => {
      try { check!({ ...cards, feuds: { declare: [{ a: pair[0], b: pair[1], by: 'booker' }] } }); } catch (e) { refused = String(e); }
      return cards;
    }));
    expect(refused).toMatch(/cooling down/);
  });

  it('a departure ends the feud', () => {
    let w = step(ruled()).world;
    let pair: [string, string] = ['', ''];
    w = step(w, hooksWith((cards) => { pair = pairApart(w, cards); return { ...cards, feuds: { declare: [{ a: pair[0], b: pair[1], by: 'owner' }] } }; })).world;
    const gone = pair[1];
    w = { ...w, wrestlers: { ...w.wrestlers, [gone]: { ...w.wrestlers[gone]!, status: 'departed' } } };
    const r = step(w);
    expect(relOf(r.world, ...pair).program).toBeNull();
    expect(relOf(r.world, ...pair).feudEnd?.reason).toBe('left');
    expect(r.events.some((e) => e.type === 'program_end' && (e.payload as { reason: string; key: string }).reason === 'left' && (e.payload as { key: string }).key === pairKey(...pair))).toBe(true);
  });

  it('a premise can open on a declared, unbooked pair', () => {
    let w = step(withPremises(ruled())).world;
    let pair: [string, string] = ['', ''];
    w = step(w, hooksWith((cards) => {
      pair = pairApart(w, cards);
      const [a, b] = pair[0] < pair[1] ? pair : [pair[1], pair[0]];
      return { ...cards, premises: [...(cards.premises ?? []), { a, b, kind: 'lastWord' }], feuds: { declare: [{ a, b, by: 'owner' }] } };
    })).world;
    expect(relOf(w, ...pair).program?.premise?.kind).toBe('lastWord');
  });

  it('declarations replay to the same world', () => {
    const run = (roundTrip: boolean) => {
      let w = ruled(11);
      const pairs: Record<number, [string, string]> = {};
      const hooks = hooksWith((cards, week) => {
        if (week === 2) { pairs[2] = [cards.loop.matches[1]!.wrestlers[0], cards.loop.matches[1]!.wrestlers[1]]; return { ...cards, feuds: { declare: [{ a: pairs[2][0], b: pairs[2][1], by: 'owner' }] } }; }
        if (week === 3) return { ...cards, feuds: { drop: [{ a: pairs[2]![0], b: pairs[2]![1], by: 'owner' }] } };
        return cards;
      });
      for (let k = 0; k < 6; k++) {
        w = step(w, hooks).world;
        if (roundTrip && k === 2) w = JSON.parse(JSON.stringify(w)) as World;
      }
      return worldHash(w);
    };
    expect(run(true)).toBe(run(false));
  });

  it('a world without the rules hashes as before', () => {
    let w = draft(7);
    for (let k = 0; k < 10; k++) w = step(w).world;
    const { identity: _i, ...x } = w;
    const digest = 'e18ef020167fd2a6267ffddac78850a2ecb6bc4e4e8d485f41e597911886d2cd';
    const recorded = earlierWorldJSON(x);
    expectReplay(recorded, digest);
    // A one-cent price change must fail the same comparison on both platforms.
    const dearer = JSON.parse(recorded);
    dearer.promotion.ticketPrice += 1;
    expect(() => expectReplay(dearer, digest)).toThrow(/week 10 at world\.promotion\.ticketPrice: expected 100, received 101/);
  });

  it('a week one of them is hurt out for the week does not count toward the lapse', () => {
    let w = step(ruled()).world;
    let pair: [string, string] = ['', ''];
    w = step(w, hooksWith((cards) => { pair = pairApart(w, cards); return { ...cards, feuds: { declare: [{ a: pair[0], b: pair[1], by: 'owner' }] } }; })).world;
    // The next week the cards don't book the second (a stand-in works his night), and the first is
    // hurt on the first night he works, out for the rest of the week.
    const run = (hurt: boolean) => {
      let first: string | undefined;
      const hooks: SimHooks = {
        ...hooksWith((cards) => {
          const booked = new Set([cards.loop, cards.big].flatMap((cd) => (cd ? cd.matches.flatMap((m) => [...m.wrestlers]) : [])));
          const spare = w.promotion!.roster.find((x) => !booked.has(x) && w.wrestlers[x]!.status === 'active' && w.characters[x]!.division === w.characters[pair[1]]!.division)!;
          // The second's whole night goes to the stand-in, segments and all, so the card stays legal.
          const split = <T,>(cd: T): T => JSON.parse(JSON.stringify(cd).split(`"${pair[1]}"`).join(`"${spare}"`)) as T;
          return { ...cards, loop: split(cards.loop), ...(cards.big ? { big: split(cards.big) } : {}) };
        }),
        rollInjuries: ({ match, night }) => (hurt && (first ??= night.day) === night.day && match.wrestlers.includes(pair[0]) ? [{ wrestlerId: pair[0], drop: 12 }] : []),
      };
      return step(w, hooks);
    };
    // Apart and fit, the week counts; apart because he's hurt, it doesn't.
    expect(relOf(run(false).world, ...pair).program).toMatchObject({ how: 'declared', unbooked: 1 });
    const r = run(true);
    expect(r.events.some((e: SimEvent) => e.type === 'injury' && e.participants[0] === pair[0] && (e.payload as { unavailableRestOfWeek: boolean }).unavailableRestOfWeek)).toBe(true);
    expect(relOf(r.world, ...pair).program).toMatchObject({ how: 'declared', unbooked: 0 });
  });
});
