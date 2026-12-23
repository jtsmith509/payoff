/**
 * TV Presence on the page (D178 slice 2b): who each town knows week by week, followed in a fixed order; who draws
 * where; exposure in words. From a Channel 6 run under the Presence rules played into its pilot.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  CHANNEL_SIX, DEFAULT_HOOKS, ENGINE_VERSION, HARBOR_STYLE, RULESET_VERSION, STANDARD_SCENARIO, bookingAppeal, homeTown, recognitionSeries, startChannelSix, tick, type World,
} from '@payoff/engine';
import { CHART_SERIES, appearedWeeks, chartIds, compareDraws, drawsBestIn, exposureWords, knownWord, readMid, readsFor, townDraws, townSeries } from '../src/presence';

const C = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });
const start = (presence: boolean) => startChannelSix(id(5), C, { economy: { version: 1 }, style: HARBOR_STYLE, premises: true, presence });
const playTo = (world: World, week: number): World => {
  let w = world;
  while (w.week < week && w.status === 'running') w = tick(w, { constants: C, hooks: DEFAULT_HOOKS }).world;
  return w;
};
const { world: w0, scenario } = start(true);
const w = playTo(w0, CHANNEL_SIX.pilotWeek + 6);
const tv = w.tv!, roster = w.promotion!.roster, home = homeTown(tv.station)!;

describe('who a town knows', () => {
  it('follows the scenario\'s two men first, then the town\'s best known, at most three', () => {
    const s = townSeries(tv, w.week, home, roster, [scenario.draw, scenario.breakout])!;
    expect(s.ids.length).toBeLessThanOrEqual(CHART_SERIES);
    expect(s.ids.slice(0, 2)).toEqual([scenario.draw, scenario.breakout].filter((x) => roster.includes(x!)));
    expect(new Set(s.ids).size).toBe(s.ids.length);
  });

  it('runs from the deal\'s first week to the last week played, ending on the deal\'s own recognition and exposure', () => {
    const s = townSeries(tv, w.week, home, roster)!;
    expect(s.weeks[0]!.week).toBe(tv.from);
    expect(s.weeks.at(-1)!.week).toBe(w.week);
    s.ids.forEach((x, i) => expect(s.weeks.at(-1)!.values[i]).toBeCloseTo(tv.recognition[x]?.[home] ?? 0, 9));
    expect(s.weeks.at(-1)!.exposure).toBeCloseTo(tv.presence!.exposure[home] ?? 0, 9);
  });

  it('marks the weeks each was on the air', () => {
    const s = townSeries(tv, w.week, home, roster)!;
    for (const x of s.ids) expect(s.appeared[x]).toEqual(appearedWeeks(tv, x));
    const anyone = tv.episodes[0]!;
    const onAir = anyone.interview?.wrestlerId ?? anyone.bout!.wrestlers[0];
    expect(appearedWeeks(tv, onAir)).toContain(anyone.week);
  });

  it('marks everybody an offer put on, not only a match or one voice (I439)', () => {
    let o = startChannelSix(id(5), C, { economy: { version: 1 }, style: HARBOR_STYLE, premises: true, presence: true, tvRules: 'offers-v1' }).world;
    o = playTo(o, CHANNEL_SIX.pilotWeek + 8);
    const two = o.tv!.episodes.filter((e) => !e.bout && e.offer!.names.length === 2);
    expect(two.length).toBeGreaterThan(0);
    for (const e of two) for (const x of e.offer!.names) expect(appearedWeeks(o.tv!, x)).toContain(e.week);
  });

  it('keeps a wrestler\'s place when the town\'s order changes: named first, the rest by what the town knows now', () => {
    const series = recognitionSeries(tv, w.week)!;
    const free = chartIds(series, home, roster);
    const now = series.at(-1)!.recognition;
    const vals = free.map((x) => now[x]?.[home] ?? 0);
    expect([...vals].sort((a, b) => b - a)).toEqual(vals);
    expect(chartIds(series, home, roster, [free.at(-1)])[0]).toBe(free.at(-1));
  });

  it('is nothing without the Presence rules', () => {
    const legacy = playTo(start(false).world, CHANNEL_SIX.pilotWeek + 2);
    expect(townSeries(legacy.tv!, legacy.week, home, legacy.promotion!.roster)).toBeNull();
  });
});

describe('who draws where', () => {
  const draws = townDraws(w, C);
  it('ranks each town\'s best main events, one per wrestler, best first, from the engine\'s appeal', () => {
    expect(draws.map((d) => d.townId)).toEqual(w.towns.map((t) => t.id));
    for (const d of draws) {
      expect(new Set(d.top.map((x) => x.id)).size).toBe(d.top.length);
      expect(new Set(d.top.map((x) => [x.id, x.opponent].sort().join('|'))).size).toBe(d.top.length);
      for (let k = 1; k < d.top.length; k++) expect(d.top[k - 1]!.appeal).toBeGreaterThanOrEqual(d.top[k]!.appeal);
      const first = d.top[0]!;
      expect(bookingAppeal(w, first.id, d.townId, C)!.appeal).toBeCloseTo(first.appeal, 9);
    }
    expect(draws.find((d) => d.townId === home)!.reach).toBeGreaterThan(0.9);
  });

  it('names the towns where a wrestler is the best main event', () => {
    const top = draws[0]!.top[0]!.id;
    expect(drawsBestIn(draws, top)).toContain(draws[0]!.townId);
    expect(drawsBestIn(draws, 'nobody')).toEqual([]);
  });

  it('compares the two men, town by town', () => {
    const c = compareDraws(w, C, scenario.breakout!, scenario.draw!, home);
    if (c) {
      expect(c.ahead === scenario.breakout || c.ahead === scenario.draw).toBe(true);
      expect(c.ratio >= 1).toBe(c.ahead === scenario.breakout);
    }
    expect(compareDraws(w, C, 'nobody', scenario.draw!, home)).toBeNull();
  });
});

describe('words', () => {
  it('reads recognition and exposure as the page says them', () => {
    expect(knownWord(0.6)).toBe('well known');
    expect(knownWord(0.3)).toBe('known');
    expect(knownWord(0.1)).toBe('a familiar face');
    expect(knownWord(0)).toBe('not known');
    expect(exposureWords(0)).toContain('hasn\'t reached');
    expect(exposureWords(0.7)).toContain('most of a year');
  });

  it('forecasts from the middle of the office\'s read', () => {
    const reads = readsFor(w, roster);
    expect(reads.size).toBe(roster.length);
    for (const r of reads.values()) expect(readMid(r)).toBe((r.low + r.high) / 2);
    expect(readsFor(start(false).world, roster).size).toBe(0);
  });
});
