/**
 * The profile catalog (D161, D164 step 4): ring style, billing and the program's lines, from its own keyed source.
 */
import { describe, expect, it } from 'vitest';
import { constantsHash, loadPinnedConstants } from '@payoff/constants';
import {
  ENGINE_VERSION, RING_STYLES, RULESET_VERSION, STANDARD_SCENARIO, billingLine, generateWorld, pronounsOf, styleLine, wrestlerProfile,
  type ProfileSubject, type World,
} from '../src';

const c = loadPinnedConstants();
const id = (seed: number) => ({ seed, scenarioId: STANDARD_SCENARIO, engineVersion: ENGINE_VERSION, rulesetVersion: RULESET_VERSION, constantsHash: constantsHash(c) });
const worlds: World[] = Array.from({ length: 12 }, (_, k) => generateWorld(id(k + 1), c));
const subject = (w: World, x: string, over: Partial<ProfileSubject> = {}): ProfileSubject => ({
  seed: w.identity.seed, character: w.characters[x]!, billedName: w.wrestlers[x]!.ringName ?? w.characters[x]!.name, alignment: w.wrestlers[x]!.alignment, ...over,
});
const everyone = worlds.flatMap((w) => Object.keys(w.wrestlers).map((x) => ({ w, x, p: wrestlerProfile(subject(w, x)) })));

describe('the profile catalog (D164 step 4)', () => {
  it('is the same wrestler every time, and draws nothing from the world', () => {
    const w = worlds[0]!, before = JSON.stringify(w);
    for (const x of Object.keys(w.wrestlers)) expect(wrestlerProfile(subject(w, x))).toEqual(wrestlerProfile(subject(w, x)));
    expect(JSON.stringify(w)).toBe(before);
    // keyed by the seed and the id: another world's wrestler with the same id reads differently
    const x = Object.keys(w.wrestlers).find((k) => worlds[1]!.characters[k])!;
    expect(wrestlerProfile(subject(worlds[1]!, x))).not.toEqual(wrestlerProfile(subject(w, x)));
  });

  it('spreads the five styles like a 1950s card, and gives a giant now and then', () => {
    const share = (f: (p: (typeof everyone)[number]['p']) => boolean) => everyone.filter((e) => f(e.p)).length / everyone.length;
    const bands = { technical: [0.15, 0.32], brawler: [0.17, 0.35], power: [0.08, 0.25], aerial: [0.04, 0.17], allRounder: [0.15, 0.33] } as const;
    for (const s of RING_STYLES) {
      expect(share((p) => p.style === s), s).toBeGreaterThan(bands[s][0]);
      expect(share((p) => p.style === s), s).toBeLessThan(bands[s][1]);
    }
    expect(share((p) => p.size === 'Giant')).toBeGreaterThan(0.005);
    expect(share((p) => p.size === 'Giant')).toBeLessThan(0.06);
    expect(share((p) => p.size === 'Light Heavyweight')).toBeGreaterThan(0.15);
    for (const { p } of everyone) {
      expect(p.heightIn).toBeGreaterThanOrEqual(66);
      expect(billingLine(p)).toMatch(/^Billed from [A-Z][^·]+ · \d′\d+″ · \d{3} lb$/);
      expect(p.blurb).toHaveLength(2);
      for (const line of p.blurb) expect(line).not.toMatch(/[{}]/);
    }
  });

  it('bills a masked man from Parts Unknown', () => {
    const masked = everyone.filter((e) => e.p.masked);
    expect(masked.length).toBeGreaterThan(3);
    for (const { p } of masked) expect(p.billedFrom).toBe('Parts Unknown');
    expect(everyone.filter((e) => !e.p.masked).every((e) => e.p.billedFrom !== 'Parts Unknown')).toBe(true);
  });

  it('follows a turn in the manner line only', () => {
    const { w, x } = everyone.find((e) => !e.p.masked)!;
    const face = wrestlerProfile(subject(w, x, { alignment: 'face' })), heel = wrestlerProfile(subject(w, x, { alignment: 'heel' }));
    expect({ ...face, blurb: face.blurb[0] }).toEqual({ ...heel, blurb: heel.blurb[0] });
    expect(face.blurb[1]).not.toBe(heel.blurb[1]);
  });

  it('leads with a role\'s line: a specialist\'s skill, or Road\'s great talker in Port Quinlan', () => {
    const { w, x, p } = everyone[3]!;
    const talker = wrestlerProfile(subject(w, x, { role: { kind: 'specialist', skill: 'storytelling' } }));
    expect(talker.role).toBe('Talker');
    expect(talker.blurb[1]).toBe(p.blurb[0]); // his style's line follows
    expect(wrestlerProfile(subject(w, x, { role: { kind: 'specialist', skill: 'physicality' } })).role).toBe('Ring general');
    expect(wrestlerProfile(subject(w, x, { role: { kind: 'specialist', skill: 'persona' } })).role).toBe('Showstopper');
    const road = wrestlerProfile(subject(w, x, { role: { kind: 'roadTalker' } }));
    expect(road.role).toBe('Talker');
    expect(road.blurb[0]).toMatch(/Port Quinlan/);
    expect({ ...road, blurb: null, role: null }).toEqual({ ...p, blurb: null, role: null });
  });

  it('bills a touring giant by his record: Giant, a giant\'s measurements, the attraction\'s label and line (D164 step 5)', () => {
    for (const { w, x, p } of everyone.slice(0, 8)) {
      const g = wrestlerProfile(subject(w, x, { role: { kind: 'giant' } }));
      expect(g.size).toBe('Giant');
      expect(g.role).toBe('Special attraction');
      expect(g.heightIn).toBeGreaterThanOrEqual(82);
      expect(g.heightIn).toBeLessThanOrEqual(88);
      expect(g.weightLb).toBeGreaterThanOrEqual(330);
      expect(g.billedFrom).toBe(p.billedFrom); // the same draws, so the rest of his card is his own
      expect(g.blurb).toHaveLength(2);
    }
  });

  it('reads the women\'s division in its own words, with no weight class', () => {
    const { w, x } = everyone[0]!;
    const ch = { ...w.characters[x]!, division: 'women' as const };
    const p = wrestlerProfile(subject(w, x, { character: ch }));
    expect(p.size).toBeNull();
    expect(p.pronouns).toEqual(pronounsOf(ch));
    expect(p.blurb.join(' ')).not.toMatch(/\b(he|him|his|He|His)\b/);
    expect(styleLine(p)).not.toMatch(/·/);
  });
});
