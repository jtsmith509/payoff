/**
 * The booker's forecast under the night's rules (I411): a likely length, a stipulation's lift in the centre, a wider range
 * for a gamble. The centre of a plain match and every older world stay as they were. And a squash is judged on its booking.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, RULESET_VERSION, RngStream, STANDARD_SCENARIO, boutForecast, createDraftWorld, draftContracts, generateDraftPool, greedyBooker, nightRange,
  officeDraft, seedKeyedStream, stipStarsMult, tick, type BookerView, type BoutForecastInput, type SimHooks, type World,
} from '../src/index';

const c = loadPinnedConstants();
const id = { seed: 7, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) };
const pool = generateDraftPool(id, c), economy = { version: 1 } as const;
const world: World = createDraftWorld(pool, officeDraft(pool, 'booker', draftContracts(pool, c, economy)), c, {
  title: true, economy, halls: true, admission: true, finishes: true, feuds: true, promos: true, starPowerRules: 'walk-v1', repeatRules: 'rotate-v1', nightRules: 'night-v1',
});

let view: BookerView, input: BoutForecastInput;
/** The booker's cards from a view, on a stream of their own. */
const cards = (v: BookerView) => greedyBooker(v, c, new RngStream(seedKeyedStream(7, 'cards', 'x')));
beforeAll(() => {
  const spy: SimHooks = { ...DEFAULT_HOOKS, bookCards: (i) => { view = i.view; return DEFAULT_HOOKS.bookCards(i); } };
  tick(world, { constants: c, hooks: spy });
  const main = cards(view).loop.matches.at(-1)!;
  input = { kind: 'loop', wrestlers: main.wrestlers, label: 'main', minutes: 18, matchCount: 6 };
});
const without = (v: BookerView): BookerView => { const { nightRules: _n, ...rest } = v as BookerView & { nightRules?: string }; void _n; return rest as BookerView; };
const width = (f: { stars: { low: number; high: number } }) => f.stars.high - f.stars.low;

describe('the forecast', () => {
  it('sees the rules', () => expect(view.nightRules).toBe('night-v1'));

  it('is unchanged without the rules, stipulation or not', () => {
    const v = without(view);
    expect(boutForecast(v, { ...input, bout: { stip: 'cage' } }, c)).toStrictEqual(boutForecast(v, input, c));
    expect(boutForecast(v, input, c)).not.toHaveProperty('minutes');
  });

  it('gives a likely length, wider for falls, and none for a draw', () => {
    expect(boutForecast(view, { ...input, bout: {} }, c)!.minutes).toEqual(nightRange(18, {}));
    expect(boutForecast(view, { ...input, minutes: 24, bout: { stip: 'falls' } }, c)!.minutes).toEqual(nightRange(24, { falls: true }));
    expect(boutForecast(view, { ...input, bout: { finish: 'draw' } }, c)).not.toHaveProperty('minutes');
  });

  it('counts a stipulation in the centre and widens a gamble', () => {
    const plain = boutForecast(view, { ...input, bout: {} }, c)!, cage = boutForecast(view, { ...input, bout: { stip: 'cage' } }, c)!, falls = boutForecast(view, { ...input, bout: { stip: 'falls' } }, c)!;
    expect(stipStarsMult({ stip: 'cage' }, view.stipFresh, view.finishes)).toBeGreaterThan(1);
    expect(cage.stars.mid).toBeGreaterThan(plain.stars.mid);
    expect(width(cage)).toBeGreaterThan(1.3 * width(plain));
    expect(width(falls)).toBeLessThan(1.2 * width(plain));
  });

  it('leaves the centre and the advice alone for a plain match', () => {
    const now = boutForecast(view, input, c)!, before = boutForecast(without(view), input, c)!;
    expect(now.stars.mid).toBe(before.stars.mid);
    expect([now.recommended, now.stamina, now.ideal, now.length, now.atRecommended]).toEqual([before.recommended, before.stamina, before.ideal, before.length, before.atRecommended]);
    expect(width(now)).toBeGreaterThan(width(before));
  });

  it('leaves the booker’s own cards alone', () => {
    expect(cards(view)).toEqual(cards(without(view)));
  });
});

describe('a squash', () => {
  /** Everyone's Star Power after a week whose matches are all booked for `booked` and work `worked` minutes. */
  const power = (booked: number, worked: number): number[] => {
    const hooks: SimHooks = {
      ...DEFAULT_HOOKS,
      bookCards: (i) => { const p = DEFAULT_HOOKS.bookCards(i); return { ...p, loop: { ...p.loop, matches: p.loop.matches.map(({ stip: _s, falls: _f, ...m }) => { void _s; void _f; return { ...m, finish: 'clean' as const, minutes: booked }; }) } }; },
      resolveMatch: (ctx) => ({ ...DEFAULT_HOOKS.resolveMatch({ ...ctx, match: { ...ctx.match, minutes: 9 } }), minutes: worked }),
    };
    const { nightRules: _n, ...plain } = world; void _n;
    return Object.values(tick(plain as World, { constants: c, hooks }).world.wrestlers).map((w) => w.starPower);
  };

  it('is judged on its booking: 6 that runs to 9 is one, 9 that ends at 6 is not', () => {
    const squash = power(6, 6), ordinary = power(9, 9);
    expect(squash).not.toEqual(ordinary);
    expect(power(6, 9)).toEqual(squash);
    expect(power(9, 6)).toEqual(ordinary);
  });
});
