/**
 * The sandbox's station (D174): it writes when the home town draws and the cash can carry a season; the owner accepts or
 * declines at the Office in the letter's week, may take the show off the air after any episode, and a renewed show runs
 * in rolling 13-week seasons. A world without a station never hears from one.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  CHANNEL_SIX, DEFAULT_HOOKS, DecisionRejected, ENGINE_VERSION, OFFER, RULESET_VERSION, SEASON_WEEKS, STANDARD_SCENARIO,
  channelSix, generateWorld, homeShare, homeTown, offerDue, offerFor, onAir, seasonEpisodes, tick, tvActive, withTvMarket, worldHash,
  type OwnerDecisions, type SimEvent, type SimHooks, type TvMarket, type World,
} from '../src/index';
import { cents } from '../src/core/money';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const station = channelSix(['A', 'B', 'C', 'D', 'E']);
const market = (next: number = OFFER.firstWeek): TvMarket => ({ station, production: cents(60_000), pilotFee: cents(40_000), fee: cents(90_000), next });
const week = (shows: Array<[string, number, number]>) => ({ shows: shows.map(([townId, attendance, capacity]) => ({ townId, attendance, capacity })) });

type Answer = OwnerDecisions['television'];
const hooksFor = (answer: (week: number) => Answer): SimHooks => ({
  ...DEFAULT_HOOKS,
  ownerDecisions: (input) => {
    const d = DEFAULT_HOOKS.ownerDecisions(input);
    const a = answer(input.view.calendar.week);
    return a ? { ...d, television: a } : d;
  },
});
const run = (world: World, weeks: number, answer: (week: number) => Answer = () => null) => {
  const events: SimEvent[][] = [];
  const hooks = hooksFor(answer);
  for (let k = 0; k < weeks; k++) { const r = tick(world, { constants: c, hooks }); events.push([...r.events]); world = r.world; }
  return { world, events };
};
const tvEvents = (events: SimEvent[][]) => events.flatMap((es) => es.filter((e) => e.type.startsWith('tv_')).map((e) => `${e.week}:${e.type}`));
const sandbox = (seed = 2) => withTvMarket(generateWorld(id(seed), c));

describe('the offer\'s terms', () => {
  it('is Channel 6 on the scenario\'s money, at home in the territory\'s first town, from week 12', () => {
    const w = sandbox();
    expect(w.tvMarket).toEqual({ station: channelSix(w.towns.map((t) => t.id)), production: CHANNEL_SIX.production, pilotFee: CHANNEL_SIX.pilotFee, fee: CHANNEL_SIX.fee, next: 12 });
    expect(homeTown(station)).toBe('A');
  });

  it('wants the home town 60% full over its shows, at least two of them, and cash for 13 weeks of production', () => {
    const m = market(1);
    expect(homeShare([week([['A', 60, 100], ['B', 10, 100]]), week([['A', 70, 100]])], station)).toEqual({ share: 0.65, shows: 2 });
    const good = [week([['A', 60, 100]]), week([['A', 61, 100]])];
    expect(offerDue(m, undefined, 5, good, 13 * 60_000)).toBe(true);
    expect(offerDue(m, undefined, 5, good, 13 * 60_000 - 1)).toBe(false);
    expect(offerDue(m, undefined, 5, [week([['A', 90, 100]])], 1e9)).toBe(false);
    expect(offerDue(m, undefined, 5, [week([['A', 50, 100]]), week([['A', 60, 100]])], 1e9)).toBe(false);
    expect(offerDue(market(6), undefined, 5, good, 1e9)).toBe(false);
  });

  it('dates the letter\'s week, a two-week lead, a review at six, a verdict at twelve, a 13-week season after', () => {
    const tv = offerFor(market(), 12);
    expect(tv).toMatchObject({ status: 'offered', rolling: true, offered: 12, from: 14, review: 20, decide: 26, until: 39 });
    expect(onAir(tv, 14)).toBe(false);
    expect(tvActive(tv, 12)).toBe(true);
    expect(offerDue(market(1), tv, 13, [week([['A', 90, 100]]), week([['A', 90, 100]])], 1e9)).toBe(false);
    expect(onAir({ ...tv, status: 'declined' }, 14)).toBe(false);
    expect(onAir({ ...tv, status: 'cancelled' }, 14)).toBe(false);
  });

  it('judges a renewed season on what aired since the last verdict', () => {
    const tv = { ...offerFor(market(), 12), episodes: [20, 26, 27, 39, 40].map((wk) => ({ week: wk, day: 'Mon' as const, townId: 'A', pickedBy: 'booker' as const, bout: null, interview: null, audience: wk })), reviews: [{ week: 26, kind: 'renewal' as const, episodes: 12, score: 30, early: 30, late: 30, bar: 20.5, ok: true }] };
    expect(seasonEpisodes(tv).map((e) => e.week)).toEqual([27, 39, 40]);
    expect(seasonEpisodes({ ...tv, reviews: [...tv.reviews, { ...tv.reviews[0]!, week: 39 }] }).map((e) => e.week)).toEqual([40]);
  });
});

describe('a sandbox run with a station', () => {
  it('gets the letter after week 11 for week 12\'s Office; no answer declines, and the next offer waits a year', () => {
    const { world, events } = run(sandbox(), 14);
    expect(tvEvents(events)).toEqual(['11:tv_offer', '12:tv_answer']);
    const offer = events[10]!.find((e) => e.type === 'tv_offer')!;
    expect(offer.payload).toMatchObject({ offered: 12, from: 14, decide: 26 });
    expect(events[11]!.find((e) => e.type === 'tv_answer')!.payload).toMatchObject({ accepted: false, answered: false });
    expect(world.tv?.status).toBe('declined');
    expect(world.tvMarket?.next).toBe(12 + OFFER.retryWeeks);
    expect(world.tv?.episodes).toEqual([]);
  });

  it('airs the pilot once accepted: weekly from week 14, reviewed at 20, renewed or passed at 26', () => {
    const { world, events } = run(sandbox(), 26, (wk) => (wk === 12 ? 'accept' : null));
    expect(events[11]!.find((e) => e.type === 'tv_answer')!.payload).toMatchObject({ accepted: true, answered: true });
    expect(world.tv!.episodes.map((e) => e.week)).toEqual([14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26]);
    const types = tvEvents(events);
    expect(types).toContain('20:tv_review');
    expect(types).toContain('26:tv_renewal');
    const renewed = world.tv!.status === 'renewed';
    expect(world.tv!.status).toBe(renewed ? 'renewed' : 'passed');
    expect(world.tvMarket!.next).toBe(renewed ? 12 : 26 + OFFER.retryWeeks);
  });

  it('takes the show off the air after that week\'s episode, with no fee, and the station stays away a year', () => {
    const { world, events } = run(sandbox(), 18, (wk) => (wk === 12 ? 'accept' : wk === 16 ? 'off' : null));
    expect(world.tv!.status).toBe('cancelled');
    expect(world.tv!.episodes.map((e) => e.week)).toEqual([14, 15, 16]);
    expect(tvEvents(events).filter((t) => !t.endsWith('tv_episode'))).toEqual(['11:tv_offer', '12:tv_answer', '16:tv_cancelled']);
    expect(events[15]!.find((e) => e.type === 'tv_cancelled')!.payload).toMatchObject({ episodes: 3 });
    expect(world.tvMarket!.next).toBe(16 + OFFER.retryWeeks);
  });

  it('takes it off in the station\'s review week without the station\'s letter', () => {
    const { world, events } = run(sandbox(), 20, (wk) => (wk === 12 ? 'accept' : wk === 20 ? 'off' : null));
    expect(world.tv!.status).toBe('cancelled');
    expect(world.tv!.reviews).toEqual([]);
    expect(tvEvents(events).filter((t) => !t.endsWith('tv_episode'))).toEqual(['11:tv_offer', '12:tv_answer', '20:tv_cancelled']);
  });

  it('refuses an answer with no offer, in the wrong week, or taking off a show that isn\'t on', () => {
    const w = sandbox();
    expect(() => run(w, 1, () => 'accept')).toThrow(DecisionRejected);
    expect(() => run(w, 1, () => 'off')).toThrow(DecisionRejected);
    const offered = run(w, 11).world;
    expect(() => run(offered, 1, () => 'off')).toThrow(DecisionRejected);
    const pilot = run(offered, 1, () => 'accept').world;
    expect(() => run(pilot, 1, () => 'decline')).toThrow(DecisionRejected);
    // Week 13, before the first broadcast: the show isn't on the air yet.
    expect(() => run(pilot, 1, () => 'off')).toThrow(DecisionRejected);
  });

  it('rolls a renewed show on in 13-week seasons, each judged on its own episodes', () => {
    const base = run(sandbox(), 30).world;
    const tv = { ...offerFor(base.tvMarket!, 10), status: 'renewed' as const, from: 12, review: 18, decide: 24, until: 32, reviews: [{ week: 24, kind: 'renewal' as const, episodes: 12, score: 25, early: 20, late: 25, bar: 20.5, ok: true }] };
    const { world, events } = run(Object.freeze({ ...base, tv }), 3);
    expect(world.tv!.episodes.map((e) => e.week)).toEqual([31, 32]);
    const verdict = events[1]!.find((e) => e.type === 'tv_renewal')!.payload as { renewed: boolean; until: number | null; episodes: number };
    expect(verdict.episodes).toBe(2);
    if (verdict.renewed) {
      expect(world.tv).toMatchObject({ status: 'renewed', until: 32 + SEASON_WEEKS });
      expect(onAir(world.tv, 33)).toBe(true);
      expect(verdict.until).toBe(45);
    } else {
      expect(world.tv!.status).toBe('passed');
      expect(world.tvMarket!.next).toBe(32 + OFFER.retryWeeks);
    }
  });

  it('runs the same twice', () => {
    const a = run(sandbox(6), 20, (wk) => (wk === 12 ? 'accept' : null)).world;
    const b = run(sandbox(6), 20, (wk) => (wk === 12 ? 'accept' : null)).world;
    expect(worldHash(a)).toBe(worldHash(b));
  });
});

describe('a world without a station', () => {
  it('never hears from one', () => {
    const { world, events } = run(generateWorld(id(2), c), 14);
    expect(world.tvMarket).toBeUndefined();
    expect(world.tv).toBeUndefined();
    expect(tvEvents(events)).toEqual([]);
  });
});
