/**
 * TV Presence and the covered towns' shift (D178, docs/LEVERAGE-PLAN.md slice 2): Presence is derived from Look, Talk and
 * a camera term of the wrestler's own; the office reads it as a range that narrows on the air; each episode keeps the
 * Presence it aired with, so a deal's weeks replay exactly; each town's exposure grows on the air and tilts its appeal
 * toward the wrestlers it knows from the set. A world without the rules plays as before.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  CHANNEL_SIX, CROSSOVER_CAMERA, DEFAULT_HOOKS, ENGINE_VERSION, EXPOSURE, HARBOR_STYLE, OFFER, PRESENCE, RECOGNITION_APPEAL, RULESET_VERSION, SHIFT, STANDARD_SCENARIO,
  bookingAppeal, cameraOf, channelSix, freezeTv, nextExposure, offerFor, presenceMult, presenceOf, presenceRead, recognitionSeries, startChannelSix, tick,
  tvAppealMult, withPresence, worldHash, type FrozenTv, type Television, type World,
} from '../src/index';
import { cents } from '../src/core/money';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const start = (seed: number, presence: boolean) => startChannelSix(id(seed), c, { economy: { version: 1 }, style: HARBOR_STYLE, premises: true, presence });
const playTo = (world: World, week: number): World => {
  let w = world;
  while (w.week < week && w.status === 'running') w = tick(w, { constants: c, hooks: DEFAULT_HOOKS }).world;
  return w;
};

describe('TV Presence', () => {
  const { world } = start(3, true);
  const roster = world.promotion!.roster;

  it('is Look, Talk and a camera term of his own, on 0–100', () => {
    for (const x of roster) {
      const w = world.wrestlers[x]!;
      const p = presenceOf(world.identity.seed, w);
      const expected = PRESENCE.look * w.grades.persona.value + PRESENCE.talk * w.grades.storytelling.value + PRESENCE.camera * cameraOf(world.identity.seed, w);
      expect(p).toBeCloseTo(Math.min(100, Math.max(0, expected)), 1);
      // The same every time, and from no game stream.
      expect(presenceOf(world.identity.seed, w)).toBe(p);
    }
  });

  it('isn\'t Talk: a wrestler\'s Talk moves it only a tenth as much as his Look', () => {
    const w = world.wrestlers[roster[0]!]!;
    const talker = { ...w, grades: { ...w.grades, storytelling: { ...w.grades.storytelling, value: w.grades.storytelling.value + 20 } } };
    const looker = { ...w, grades: { ...w.grades, persona: { ...w.grades.persona, value: w.grades.persona.value + 20 } } };
    const p = presenceOf(1, w);
    expect(presenceOf(1, talker) - p).toBeCloseTo(20 * PRESENCE.talk, 0);
    expect(presenceOf(1, looker) - p).toBeCloseTo(20 * PRESENCE.look, 0);
  });

  it('scales an appearance from half to one and a half, an average wrestler one', () => {
    expect(presenceMult(0)).toBe(0.5);
    expect(presenceMult(50)).toBe(1);
    expect(presenceMult(100)).toBe(1.5);
  });

  it('is read as a range that narrows on the air and holds the truth', () => {
    const x = roster[1]!;
    const truth = presenceOf(world.identity.seed, world.wrestlers[x]!);
    const read0 = presenceRead(world, x)!;
    expect(read0.exact).toBe(false);
    expect(read0.high - read0.low).toBeLessThanOrEqual(2 * PRESENCE.read[0]! + 1);
    expect(read0.low).toBeLessThanOrEqual(Math.round(truth) + 1);
    expect(read0.high).toBeGreaterThanOrEqual(Math.round(truth) - 1);
    const ep = (week: number) => ({ week, day: 'Tue', townId: world.towns[0]!.id, pickedBy: 'owner' as const, bout: null, interview: { wrestlerId: x, talk: 0.5, presence: truth }, audience: 20 });
    const on = (n: number): World => ({ ...world, tv: { ...world.tv!, episodes: Array.from({ length: n }, (_, k) => ep(20 + k)) } });
    expect(presenceRead(on(1), x)!.high - presenceRead(on(1), x)!.low).toBeLessThan(read0.high - read0.low);
    expect(presenceRead(on(3), x)).toMatchObject({ exact: true, low: Math.round(truth), high: Math.round(truth), appearances: 3 });
    // Without the rules there's nothing to read.
    expect(presenceRead(start(3, false).world, x)).toBeNull();
  });
});

describe('Channel 6 under the Presence rules', () => {
  it('names a proven draw the camera doesn\'t love and an overlooked performer it does', () => {
    const { world, scenario } = start(5, true);
    expect(scenario.draw).toBeDefined();
    expect(scenario.breakout).toBeDefined();
    const d = world.wrestlers[scenario.draw!]!, b = world.wrestlers[scenario.breakout!]!;
    const active = world.promotion!.roster.filter((x) => world.wrestlers[x]!.status === 'active');
    expect(d.starPower).toBe(Math.max(...active.map((x) => world.wrestlers[x]!.starPower)));
    expect(d.camera).toBeLessThanOrEqual(CROSSOVER_CAMERA.draw);
    expect(b.camera).toBe(CROSSOVER_CAMERA.breakout);
    expect(b.starPower).toBeLessThan(d.starPower);
    expect(presenceOf(world.identity.seed, b)).toBeGreaterThan(presenceOf(world.identity.seed, d));
    expect(world.presence).toEqual({ version: 1 });
    expect(world.tv!.presence).toEqual({ exposure: {}, start: { recognition: {}, exposure: {} } });
  });

  it('starts the same territory every time', () => {
    expect(worldHash(start(5, true).world)).toBe(worldHash(start(5, true).world));
  });

  it('without the rules, has no Presence anywhere: the episodes and the deal are as before', () => {
    const { world, scenario } = start(5, false);
    expect(world.presence).toBeUndefined();
    expect(scenario.breakout).toBeUndefined();
    const w = playTo(world, CHANNEL_SIX.pilotWeek + 3);
    expect(w.tv!.presence).toBeUndefined();
    for (const e of w.tv!.episodes) {
      expect(e.bout?.presence).toBeUndefined();
      expect(e.interview?.presence).toBeUndefined();
    }
  });

  it('keeps each episode\'s Presence, and its weeks replay to the deal\'s recognition and exposure exactly', () => {
    const w = playTo(start(5, true).world, CHANNEL_SIX.pilotWeek + 8);
    const tv = w.tv!;
    expect(tv.episodes.length).toBeGreaterThan(0);
    for (const e of tv.episodes) {
      if (e.bout) expect(e.bout.presence).toHaveLength(2);
      if (e.interview) expect(e.interview.presence).toBeTypeOf('number');
    }
    const series = recognitionSeries(tv, w.week)!;
    expect(series.at(-1)!.week).toBe(w.week);
    expect(series.at(-1)!.recognition).toEqual(tv.recognition);
    expect(series.at(-1)!.exposure).toEqual(tv.presence!.exposure);
    expect(recognitionSeries({ ...tv, presence: undefined } as Television, w.week)).toBeNull();
  });

  it('builds exposure where the signal reaches, and none where it doesn\'t', () => {
    const w = playTo(start(5, true).world, CHANNEL_SIX.decideWeek);
    const reach = w.tv!.station.reach, e = w.tv!.presence!.exposure;
    const [home, , , dark] = w.towns.map((t) => t.id);
    expect(e[home!]).toBeGreaterThan(0.4);
    expect(e[dark!]).toBeUndefined();
    const covered = w.towns.map((t) => t.id).filter((t) => (reach[t] ?? 0) > 0);
    for (const t of covered) expect(e[t]).toBeGreaterThan(0);
  });
});

describe('exposure', () => {
  const station = channelSix(['A', 'B', 'C', 'D', 'E']);
  it('grows on the air by a share of what\'s left, times the reach, and fades off it', () => {
    const on = nextExposure({ station, presence: { exposure: { A: 0.5 } } }, true);
    expect(on.A).toBeCloseTo(0.5 + 0.5 * EXPOSURE.gain * 1, 4);
    expect(on.B).toBeCloseTo(EXPOSURE.gain * 0.55, 4);
    expect(on.D).toBeUndefined();
    const off = nextExposure({ station, presence: { exposure: { A: 0.5 } } }, false);
    expect(off.A).toBeCloseTo(0.5 * (1 - EXPOSURE.fade), 4);
  });

  it('carries into the sandbox\'s next deal under the rules', () => {
    const market = { station, production: cents(60_000), pilotFee: cents(40_000), fee: cents(90_000), next: OFFER.firstWeek };
    const before = { ...offerFor(market, 12, undefined, true), presence: { exposure: { A: 0.3 }, start: { recognition: {}, exposure: {} } } } as Television;
    const next = offerFor(market, 80, before, true);
    expect(next.presence!.exposure).toEqual({ A: 0.3 });
    expect(next.presence!.start.exposure).toEqual({ A: 0.3 });
    expect(offerFor(market, 80, before).presence).toBeUndefined();
  });
});

describe('the shift', () => {
  const base: FrozenTv = { reach: { A: 1, D: 0 }, recognition: { x: { A: 0.8 }, y: { A: 0.6 }, p: { A: 0.1 }, q: {} }, aired: [] };
  it('without exposure is recognition as before', () => {
    expect(tvAppealMult(base, 'x', 'y', 'A')).toBeCloseTo(1 + RECOGNITION_APPEAL * 1.4, 6);
  });

  it('tilts a long-exposed town toward the pairs it knows better than the roster\'s average, and leaves the average alone', () => {
    const tv: FrozenTv = { ...base, exposure: { A: 0.5 }, meanRecognition: { A: 0.375 } };
    const known = tvAppealMult(tv, 'x', 'y', 'A'), unknown = tvAppealMult(tv, 'p', 'q', 'A');
    expect(known).toBeCloseTo(1 + RECOGNITION_APPEAL * (1.4 + SHIFT * 0.5 * (1.4 - 0.75)), 6);
    expect(known).toBeGreaterThan(tvAppealMult(base, 'x', 'y', 'A'));
    expect(unknown).toBeLessThan(tvAppealMult(base, 'p', 'q', 'A'));
    const avg: FrozenTv = { ...tv, recognition: { a: { A: 0.375 }, b: { A: 0.375 } } };
    expect(tvAppealMult(avg, 'a', 'b', 'A')).toBeCloseTo(tvAppealMult({ ...avg, exposure: undefined, meanRecognition: undefined }, 'a', 'b', 'A'), 6);
  });

  it('reads the roster\'s mean when the week freezes', () => {
    const { world } = start(5, true);
    const tv = { ...world.tv!, recognition: { [world.promotion!.roster[0]!]: { [world.towns[0]!.id]: 0.4 } } };
    const f = freezeTv(tv, 20, world.promotion!.roster);
    expect(f.meanRecognition![world.towns[0]!.id]).toBeCloseTo(0.4 / world.promotion!.roster.length, 6);
  });
});

describe('who draws where', () => {
  it('gives a wrestler\'s best main event in a town: an opponent of his division and the match\'s appeal', () => {
    const { world, scenario } = start(5, true);
    const b = bookingAppeal(world, scenario.draw!, world.towns[0]!.id, c)!;
    expect(world.promotion!.roster).toContain(b.opponent);
    expect(b.opponent).not.toBe(scenario.draw);
    expect(b.appeal).toBeGreaterThan(0);
    expect(bookingAppeal(world, 'nobody', world.towns[0]!.id, c)).toBeNull();
  });
});

describe('the rules', () => {
  it('set on a world with a deal give the deal its opening record', () => {
    const { world } = start(7, false);
    const w = withPresence(world);
    expect(w.presence).toEqual({ version: 1 });
    expect(w.tv!.presence!.start.recognition).toBe(world.tv!.recognition);
  });
});
