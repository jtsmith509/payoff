/**
 * Ring styles that fit (D182 release 3): the table, the length, cooperation, the style read from the program, the
 * match and the booker's forecast under the rules, and nothing without them.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  DEFAULT_HOOKS, ENGINE_VERSION, FIT_FULL_MINUTES, FIT_MIN_MINUTES, RING_STYLES, RULESET_VERSION, STANDARD_SCENARIO, STYLE_FIT_SHARE,
  boutForecast, bookerViewOf, fitFactor, fitTime, generateWorld, ringStyleOf, styleFit, tick, withStyleFit, wrestlerProfile,
  type RingStyle, type SimEvent, type World,
} from '../src';

const C = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(C) });

describe('which styles fit', () => {
  it('three pairs, each in one phase, in either order', () => {
    expect(styleFit('brawler', 'technical')).toBe('heat');
    expect(styleFit('technical', 'brawler')).toBe('heat');
    expect(styleFit('technical', 'aerial')).toBe('comeback');
    expect(styleFit('aerial', 'power')).toBe('finish');
  });
  it('nothing else: the same style twice, an all-rounder, the rest', () => {
    const fits = RING_STYLES.flatMap((a) => RING_STYLES.map((b) => [a, b, styleFit(a, b)] as const)).filter((x) => x[2]);
    expect(fits).toHaveLength(6);
    for (const s of RING_STYLES) { expect(styleFit(s, s)).toBeNull(); expect(styleFit('allRounder', s)).toBeNull(); }
    expect(styleFit('brawler', 'power')).toBeNull();
    expect(styleFit(undefined, 'technical')).toBeNull();
  });
});

describe('what a fit is worth', () => {
  it('the same share of the match whichever phase, if both work it together', () => {
    expect(fitFactor('heat', 16, true)).toBeCloseTo(1 + STYLE_FIT_SHARE / 0.25, 12);
    expect(fitFactor('comeback', 16, true)).toBeCloseTo(1 + STYLE_FIT_SHARE / 0.25, 12);
    expect(fitFactor('finish', 16, true)).toBeCloseTo(1 + STYLE_FIT_SHARE / 0.4, 12);
    expect(fitFactor('heat', 16, false)).toBe(1);
  });
  it(`needs time: none at ${FIT_MIN_MINUTES} minutes, all of it from ${FIT_FULL_MINUTES}`, () => {
    expect(fitTime(FIT_MIN_MINUTES)).toBe(0);
    expect(fitTime(3)).toBe(0);
    expect(fitTime((FIT_MIN_MINUTES + FIT_FULL_MINUTES) / 2)).toBeCloseTo(0.5, 12);
    expect(fitTime(FIT_FULL_MINUTES)).toBe(1);
    expect(fitTime(30)).toBe(1);
  });
});

describe('a wrestler\'s style is his program\'s', () => {
  it('ringStyleOf reads the same style as the profile, and draws from no game stream', () => {
    const w = generateWorld(id(4), C);
    for (const cid of Object.keys(w.wrestlers)) {
      const ch = w.characters[cid]!;
      expect(ringStyleOf(w.identity.seed, ch, false)).toBe(wrestlerProfile({ seed: w.identity.seed, character: ch, billedName: ch.name, alignment: null }).style);
    }
  });
});

const play = (world: World, weeks: number) => {
  const events: SimEvent[] = [];
  for (let k = 0; k < weeks; k++) { const r = tick(world, { constants: C, hooks: DEFAULT_HOOKS }); events.push(...r.events); world = r.world; }
  return { world, events };
};

describe('the match under the style rules', () => {
  it('a fitted bout records its phase and factor; the first week draws the same, and only fitted bouts rise', () => {
    let checked = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const w0 = generateWorld(id(seed), C);
      const off = play(w0, 1).events.filter((e) => e.type === 'match_result');
      const on = play(withStyleFit(w0), 1).events.filter((e) => e.type === 'match_result');
      expect(on.map((e) => e.participants.join())).toEqual(off.map((e) => e.participants.join()));
      const style = (x: string): RingStyle => ringStyleOf(w0.identity.seed, w0.characters[x]!, false);
      on.forEach((e, k) => {
        const p = e.payload as Record<string, unknown>, q = off[k]!.payload as Record<string, unknown>;
        const phase = styleFit(style(e.participants[0]!), style(e.participants[1]!));
        expect(q.fit).toBeUndefined();
        if (!phase) { expect(p.fit).toBeUndefined(); expect(p.starsRaw).toBe(q.starsRaw); return; }
        const fit = p.fit as { phase: string; factor: number };
        expect(fit.phase).toBe(phase);
        expect(p.choices).toEqual(q.choices);
        if (fit.factor > 1) { expect(p.mOut as number).toBeGreaterThan(q.mOut as number); checked++; } else expect(p.mOut).toBe(q.mOut);
      });
    }
    expect(checked).toBeGreaterThan(3);
  });
  it('the booker forecasts a fitted pair higher at full length, and the same at no length', () => {
    const w = play(withStyleFit(generateWorld(id(2), C)), 2).world;
    const view = bookerViewOf(w, C)!;
    expect(view.styleFit).toBe(true);
    const { styleFit: _f, ...plain } = view;
    const pair = (() => { for (const x of view.roster) for (const y of view.roster) if (x.id < y.id && styleFit(x.ringStyle, y.ringStyle)) return [x.id, y.id] as const; return null; })()!;
    expect(pair).not.toBeNull();
    const at = (v: Parameters<typeof boutForecast>[0], minutes: number) => boutForecast(v, { kind: 'loop', wrestlers: pair, label: 'main', minutes, matchCount: 6 }, C)!.stars.mid;
    expect(at(view, 18)).toBeGreaterThan(at(plain, 18));
    expect(at(view, FIT_MIN_MINUTES)).toBeCloseTo(at(plain, FIT_MIN_MINUTES), 12);
  });
  it('without the rules nothing reads a style', () => {
    const { world, events } = play(generateWorld(id(3), C), 4);
    expect(world.styleFit).toBeUndefined();
    expect(events.some((e) => e.type === 'match_result' && 'fit' in (e.payload as object))).toBe(false);
    expect(bookerViewOf(world, C)!.roster.length).toBeGreaterThan(0);
    expect(bookerViewOf(world, C)!.roster.some((r) => r.ringStyle)).toBe(false);
  });
});
